const BASE = import.meta.env.VITE_API_URL || '/api';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function api(path, { method = 'GET', body } = {}) {
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (method !== 'GET') headers['X-Requested-With'] = 'kanaka-admin';
  // A sleeping free server answers 502/503/504 while it wakes up: retry GETs a couple of times.
  const attempts = method === 'GET' ? 3 : 1;
  let res;
  for (let i = 0; i < attempts; i++) {
    try {
      res = await fetch(BASE + path, { method, headers, credentials: 'include', body: body ? JSON.stringify(body) : undefined });
    } catch {
      if (i === attempts - 1) throw new Error('Could not reach the server. Check your connection and try again.');
      await sleep(4000); continue;
    }
    if ([502, 503, 504].includes(res.status) && i < attempts - 1) { await sleep(4000); continue; }
    break;
  }
  const isJson = (res.headers.get('content-type') || '').includes('application/json');
  if (!isJson) {
    throw Object.assign(new Error(res.ok
      ? 'Setup problem: the website received a web page instead of API data. The /api rewrite (vercel.json or _redirects) is not active.'
      : `The server did not respond properly (error ${res.status}). It may be waking up; please try again in a minute.`), { status: res.status });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || 'Request failed'), { status: res.status, details: data.details });
  return data;
}

export async function uploadImage(file) {
  const fd = new FormData();
  fd.append('image', file);
  const res = await fetch(BASE + '/admin/upload', { method: 'POST', credentials: 'include', headers: { 'X-Requested-With': 'kanaka-admin' }, body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || 'Upload failed');
  return data.url;
}

export async function downloadFile(path, filename) {
  const res = await fetch(BASE + path, { credentials: 'include' });
  if (!res.ok) throw new Error('Download failed');
  const url = URL.createObjectURL(await res.blob());
  const a = Object.assign(document.createElement('a'), { href: url, download: filename });
  a.click();
  URL.revokeObjectURL(url);
}
