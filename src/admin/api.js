// Talks to the backend's /api/admin (backend/app/admin_api.py).
import { notifications } from '@mantine/notifications';

export class ApiError extends Error {
  constructor(status, detail) {
    let message = `Request failed (${status})`;
    if (typeof detail === 'string') message = detail;
    else if (Array.isArray(detail)) message = detail.map((d) => d.msg).join(', ');
    else if (detail?.message) message = detail.message;
    super(message);
    this.status = status;
    // Field name -> message, for showing errors next to the inputs.
    this.fields = (detail && !Array.isArray(detail) && detail.fields) || {};
  }
}

let onUnauthorized = null;
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

async function request(method, path, body) {
  // The backend refuses changes without this header, which a cross-site form can't send.
  const headers = { 'X-Requested-With': 'admin' };
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  let res;
  try {
    res = await fetch(`/api/admin${path}`, { method, headers, body: payload, credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'Could not reach the server. Check your connection.');
  }
  if (!res.ok) {
    let detail;
    try {
      detail = (await res.json()).detail;
    } catch {
      /* not JSON */
    }
    if (res.status === 401 && path !== '/login') onUnauthorized?.();
    throw new ApiError(res.status, detail);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  get: (path) => request('GET', path),
  post: (path, body) => request('POST', path, body ?? {}),
  put: (path, body) => request('PUT', path, body),
  patch: (path, body) => request('PATCH', path, body),
  del: (path) => request('DELETE', path),
};

export function notifyError(error, title = 'Something went wrong') {
  notifications.show({ color: 'red', title, message: error?.message || String(error), autoClose: 6000 });
}

export function notifySaved(message = 'Saved') {
  notifications.show({ color: 'teal', message, autoClose: 1800 });
}
