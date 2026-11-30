export const IS_DEMO = import.meta.env.VITE_DEMO === '1';

// Small wrapper around fetch. The session lives in an httpOnly cookie, so no token handling is needed here.
// In the GitHub Pages demo build the same calls are answered by an in-browser mock (src/demo/mockApi.js).
async function request(method, url, body) {
  if (IS_DEMO) {
    const mock = await import('./demo/mockApi.js');
    return mock.handle(method, url, body);
  }
  const options = { method, credentials: 'same-origin', headers: {} };
  if (body instanceof FormData) {
    options.body = body;
  } else if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }
  const res = await fetch(`/api${url}`, options);
  if (res.status === 204) return null;
  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : await res.text();
  if (!res.ok) {
    const err = new Error((isJson && data?.error) || `Request failed (${res.status})`);
    err.status = res.status;
    throw err;
  }
  return data;
}

export const api = {
  get: (url) => request('GET', url),
  post: (url, body = {}) => request('POST', url, body),
  patch: (url, body = {}) => request('PATCH', url, body),
  put: (url, body = {}) => request('PUT', url, body),
  del: (url) => request('DELETE', url),
};

// Downloads a CSV export (works with the real server and the demo)
export async function downloadCsv(url) {
  let text;
  let filename = 'responses.csv';
  if (IS_DEMO) {
    const r = await request('GET', url);
    text = r.__csv;
    filename = r.filename;
  } else {
    const res = await fetch(`/api${url}`, { credentials: 'same-origin' });
    if (!res.ok) throw new Error('Download failed');
    text = await res.text();
    filename = res.headers.get('content-disposition')?.match(/filename="(.+)"/)?.[1] || filename;
  }
  const href = URL.createObjectURL(new Blob([text], { type: 'text/csv' }));
  const a = Object.assign(document.createElement('a'), { href, download: filename });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

export function formatDate(iso, opts = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) {
  if (!iso) return '';
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString(undefined, opts);
}

export function formatTime(hhmm) {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export const CATEGORY_LABEL = {
  wedding: 'Wedding',
  birthday: 'Birthday',
  engagement: 'Engagement',
  anniversary: 'Anniversary',
  corporate: 'Corporate',
};
