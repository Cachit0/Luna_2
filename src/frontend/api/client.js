/*The panel's HTTP client.
 Identity travels in `X-User-Id`. The active id is kept at module scope and synced by `SessionContext`: this way the data hooks don't need to receive
 it as a parameter, and no cache key gets contaminated with the user, which gets fully invalidated whenever the person switches.
 */
let currentUserId = null;

export function setCurrentUserId(userId) {
  currentUserId = userId;
}

export function getCurrentUserId() {
  return currentUserId;
}

/** API error with the backend's business code already extracted. */
export class ApiError extends Error {
  constructor({ message, code, status, details, requestId }) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
    this.details = details;
    this.requestId = requestId;
  }
}

async function request(method, path, body) {
  const response = await fetch(`/api/v1${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(currentUserId ? { 'X-User-Id': currentUserId } : {}),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });

  const payload = await response.json().catch(() => ({}));

  if (!response.ok) {
    // `message` is written by the backend to be shown as-is: domain errors
    // are product copy, not stack traces.
    throw new ApiError({
      message: payload?.error?.message ?? `Error ${response.status}`,
      code: payload?.error?.code ?? 'UNKNOWN',
      status: response.status,
      details: payload?.error?.details,
      requestId: payload?.error?.request_id,
    });
  }

  return payload;
}

//Builds a query string, skipping empty values and empty arrays.
export function qs(params) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    if (Array.isArray(value)) {
      if (value.length) search.set(key, value.join(','));
    } else {
      search.set(key, String(value));
    }
  }
  const texto = search.toString();
  return texto ? `?${texto}` : '';
}

export const api = {
  session: () => request('GET', '/session'),
  markets: () => request('GET', '/markets'),
  workflow: () => request('GET', '/workflow'),

  listLaunches: (filters) => request('GET', `/launches${qs(filters)}`),
  getLaunch: (id) => request('GET', `/launches/${id}`),
  createLaunch: (data) => request('POST', '/launches', data),
  updateLaunch: (id, data) => request('PATCH', `/launches/${id}`, data),
  deleteLaunch: (id) => request('DELETE', `/launches/${id}`),

  transition: (id, action, comment) => request('POST', `/launches/${id}/transitions`, { action, comment }),

  addAsset: (id, data) => request('POST', `/launches/${id}/assets`, data),
  removeAsset: (id, assetId) => request('DELETE', `/launches/${id}/assets/${assetId}`),

  calendar: (filters) => request('GET', `/calendar${qs(filters)}`),
};
