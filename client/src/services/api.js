// Small fetch wrapper. The API base can be pointed at a separately hosted backend with VITE_API_URL.
const BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
const TOKEN_KEY = 'tripnexa_admin_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(message, status, errors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

/** Resolves /uploads paths against the API host when it is hosted elsewhere. */
export const assetUrl = (url) => (url && url.startsWith('/uploads/') ? `${BASE}${url}` : url || '');

export async function request(path, { method = 'GET', body, auth = false, signal, raw = false } = {}) {
  const headers = {};
  const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';
  if (auth) {
    const t = tokenStore.get();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  let res;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: isForm ? body : body ? JSON.stringify(body) : undefined, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0);
  }
  if (raw && res.ok) return res;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && auth) {
      tokenStore.clear();
      window.dispatchEvent(new Event('tripnexa:logout'));
    }
    throw new ApiError(data.message || 'Something went wrong', res.status, data.errors);
  }
  return data;
}

export const api = {
  get: (p, o) => request(p, o),
  post: (p, body, o) => request(p, { ...o, method: 'POST', body }),
  put: (p, body, o) => request(p, { ...o, method: 'PUT', body }),
  patch: (p, body, o) => request(p, { ...o, method: 'PATCH', body }),
  del: (p, o) => request(p, { ...o, method: 'DELETE' }),
};

// Admin helpers always send the token.
export const adminApi = {
  get: (p) => request(`/admin${p}`, { auth: true }),
  post: (p, body) => request(`/admin${p}`, { method: 'POST', body, auth: true }),
  put: (p, body) => request(`/admin${p}`, { method: 'PUT', body, auth: true }),
  patch: (p, body) => request(`/admin${p}`, { method: 'PATCH', body, auth: true }),
  del: (p) => request(`/admin${p}`, { method: 'DELETE', auth: true }),
};
