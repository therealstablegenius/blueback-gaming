// Blueback Gaming on Azure: the same engine, pages and SQLite ledger as the AWS pilot,
// plus live multiplayer (azure/sockets.mjs). Play credits only.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {attachSockets, createHubs} from './sockets.mjs';
import {createAwsApp as createTenantApp} from '../aws/server.mjs';

export function createAzureApp({deployment = 'azure-dev', trustProxy = false, ...config}) {
 if (!['azure-dev', 'azure-pilot'].includes(deployment)) throw Error('Explicit Azure deployment identifier required');
 const app = createTenantApp({...config, deployment, trustAlb: trustProxy}), {server} = app;
 const live = new Map(app.tenants.map((t) => [t.id, createHubs(t.store)]));
 const resolve = (host) => { const t = app.resolveTenant(host); return t && {origin: t.origin, live: live.get(t.id)}; };
 const sockets = attachSockets(server, resolve);
 // Pedestrian talk needs Cloudflare's AI. Without it, the route says so and the game uses its scripted lines.
 const [pages] = server.listeners('request');
 server.removeAllListeners('request');
 server.on('request', (req, res) => {
  if (req.url?.split('?')[0] !== '/api/street-talk' || !resolve(req.headers.host)) return pages(req, res);
  req.resume(); res.writeHead(503, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
  res.end('{"ok":false,"error":"ai not configured on this host"}');
 });
 return {
  server, live,
  async close() { for (const l of live.values()) l.stop(); sockets.close(); await app.close(); },
 };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
 if (process.env.MODE !== 'DEMO_ONLY') throw Error('Only DEMO_ONLY mode is supported');
 let registry = process.env.TENANT_HOSTS, secrets = process.env.TENANT_SECRETS;
 if (process.env.RUNTIME_CONFIG_FILE) {
  const c = JSON.parse(fs.readFileSync(process.env.RUNTIME_CONFIG_FILE, 'utf8'));
  registry = JSON.stringify(c.tenants); secrets = JSON.stringify(c.secrets || {});
 }
 const {DATA_DIR: dataDir, CASINO_ASSETS_DIR: assetsDir, DEPLOYMENT_ID: deployment} = process.env;
 if (!dataDir || !assetsDir || !registry || !deployment) throw Error('Required Azure environment settings missing');
 process.umask(0o077);
 const app = createAzureApp({registry, secrets, dataDir, assetsDir, deployment, trustProxy: process.env.TRUST_PROXY === 'true'});
 app.server.listen(Number(process.env.PORT) || 3000, process.env.BIND_HOST || '0.0.0.0', () => console.log('Blueback Gaming play-credit service ready'));
 let closing = false;
 const shutdown = async () => { if (closing) return; closing = true; try { await app.close(); process.exitCode = 0; } catch (e) { console.error(e); process.exitCode = 1; } };
 process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
}
