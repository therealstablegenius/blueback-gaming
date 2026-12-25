// Network boundary for the standalone booth. No media or third-party URLs.
export const QUEUE_TIMEOUT_MS = 8000;
export async function radioApi(path, options = {}, {fetchImpl = globalThis.fetch, timeoutMs = QUEUE_TIMEOUT_MS} = {}) {
  if (path !== '/api/radio/queue' && path !== '/api/admin/radio/queue') throw Error('Invalid station endpoint.');
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const write = (options.method || 'GET').toUpperCase() !== 'GET';
  try {
    const response = await fetchImpl(path, {...options, cache:'no-store', credentials:'same-origin', signal:controller.signal});
    let data;
    try { data = await response.json(); }
    catch {
      if (controller.signal.aborted) throw Error('Timed out');
      throw Error(write ? 'Station response unavailable. The submission may have been received; check before retrying.' : 'Station service unavailable. Please retry.');
    }
    if (!response.ok) throw Error(typeof data?.error === 'string' ? data.error : 'Station service unavailable.');
    return data;
  } catch (error) {
    if (controller.signal.aborted || error instanceof TypeError) {
      throw Error(write ? 'Connection interrupted. The submission may have been received; check before retrying.' : 'Station connection interrupted. Please retry.');
    }
    throw error;
  } finally { clearTimeout(timeout); }
}

const record = value => !!value && typeof value === 'object' && !Array.isArray(value);
const text = (value, limit) => typeof value === 'string' && value.length > 0 && value.length <= limit;
const time = value => Number.isSafeInteger(value) && value >= 0;
const id = value => text(value, 80);
const shout = row => record(row) && id(row.id) && text(row.name, 48) && text(row.message, 200)
  && time(row.starts_at) && time(row.ends_at) && row.starts_at < row.ends_at;
const request = row => record(row) && id(row.id) && text(row.message, 160) && time(row.created);
export function validatePublicQueue(data) {
  if (!record(data) || !time(data.serverTime) || !(data.active === null || shout(data.active))
      || !Array.isArray(data.upcoming) || data.upcoming.length > 30 || !data.upcoming.every(shout)
      || !Array.isArray(data.requests) || data.requests.length > 30 || !data.requests.every(request)) {
    throw Error('Station returned an invalid queue. Please retry.');
  }
  const projectShout = ({id,name,message,starts_at,ends_at}) => ({id,name,message,starts_at,ends_at});
  return {
    serverTime:data.serverTime,
    active:data.active && projectShout(data.active),
    upcoming:data.upcoming.map(projectShout),
    requests:data.requests.map(({id,message,created}) => ({id,message,created}))
  };
}
