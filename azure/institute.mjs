// Blueback Institute registrar inside the Azure server. Requests to
// /api/institute/* reach the registrar worker with "/api/institute" swapped
// for "/api"; its records live in <dataDir>/institute.sqlite, separate from
// the casino ledger, and are backed up with it (backup.mjs copies every .sqlite).
import {studyExports} from './study-exports.mjs';
import path from 'node:path';
import {openCampus} from '../institute/coursework/campus.mjs';
import registrar from '../institute/src/worker.mjs';
import { openRegistrarDb } from '../institute/src/sqlite-d1.mjs';

export const PREFIX = '/api/institute';

export function mountInstitute({ dataDir, env = process.env, origin }) {
  const DB = openRegistrarDb(path.join(dataDir, 'institute.sqlite'));
  const workerEnv = {
    DB,
    REGISTRAR_TOKEN_SHA256: env.REGISTRAR_TOKEN_SHA256 || '',
    STATE_CERTIFICATE_ID: env.STATE_CERTIFICATE_ID || '',
    LOANS_ENABLED: env.LOANS_ENABLED || 'false',
    LENDER_LICENSE_ID: env.LENDER_LICENSE_ID || '',
    ASSETS: { fetch: async () => new Response('Not found', { status: 404 }) },
  };

  const study = studyExports(env);
  let campus;
  async function handle(req, res) {
    try {
      if (await study(req,res)) return;
      const chunks = [];
      let size = 0;
      for await (const c of req) {
        size += c.length;
        if (size > 32768) { res.writeHead(413, { 'Content-Type': 'application/json' }); res.end('{"error":"Request too large."}'); return; }
        chunks.push(c);
      }
      const host = req.headers.host || 'localhost';
      const url = new URL(req.url.replace(PREFIX, '/api'), origin || `https://${host}`);
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v);
      const hasBody = !['GET', 'HEAD'].includes(req.method);
      const request = new Request(url, { method: req.method, headers, body: hasBody ? Buffer.concat(chunks) : undefined });
      let out;
      if (new URL(url).pathname.startsWith('/api/campus/')) {
        campus ??= openCampus({dataDir, registrar:DB, env});
        const client = headers.get('x-forwarded-for')?.split(',').at(-1).trim() || req.socket.remoteAddress;
        out = await campus.handle(request, client);
      } else {
        out = await registrar.fetch(request, workerEnv);
      }
      const head = {};
      out.headers.forEach((v, k) => { head[k] = v; });
      const cookie = out.headers.get('set-cookie');
      if (cookie) head['set-cookie'] = cookie;
      res.writeHead(out.status, head);
      res.end(Buffer.from(await out.arrayBuffer()));
    } catch (err) {
      console.error('institute', err);
      if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
      res.end('{"error":"Something went wrong."}');
    }
  }

  return { handle, matches: url => url === PREFIX || url.startsWith(PREFIX + '/'), close: () => { campus?.close(); DB.close(); } };
}
