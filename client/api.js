// Provisional contract. Keep HTTP and response-shape decisions here.
const collection = '/api/burgers';

async function request(method, id, burger, search) {
  const path = id == null ? collection : collection + '/' + encodeURIComponent(id);
  const query = search ? '?' + new URLSearchParams({ search }) : '';
  const options = { method, headers: { Accept: 'application/json' } };
  if (burger) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(burger);
  }

  let response;
  try {
    response = await fetch(path + query, { ...options, signal: AbortSignal.timeout(12000) });
  } catch {
    throw new Error('Could not reach the kitchen. Check your connection and try again.');
  }
  if (response.status === 204) return;

  const raw = await response.text();
  let body;
  try {
    body = JSON.parse(raw);
  } catch {
    if (response.ok) throw new Error('Expected JSON from the menu API.');
    if (response.headers.get('content-type')?.includes('text/plain')) body = raw;
  }
  if (!response.ok) {
    const message = body?.message ?? body?.error?.message ?? body?.error ?? body;
    const detail =
      typeof message === 'string' && message.trim() && response.status < 500
        ? message
        : 'Could not complete this request.';
    const error = new Error(`${response.status} · ${detail}`);
    error.status = response.status;
    throw error;
  }
  return body?.data ?? body;
}

export const api = {
  list: (search) => request('GET', null, null, search),
  get: (id) => request('GET', id),
  create: (burger) => request('POST', null, burger),
  update: (id, burger) => request('PUT', id, burger),
  remove: (id) => request('DELETE', id),
};
