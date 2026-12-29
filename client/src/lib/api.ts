const API_URL = '/api';

export function getToken(): string {
  return localStorage.getItem('event_token') || '';
}

export async function apiRequest<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const headers = new Headers(options.headers);

  if (getToken()) {
    headers.set('Authorization', `Bearer ${getToken()}`);
  }

  if (!(options.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`${API_URL}${endpoint}`, {
    ...options,
    headers,
  });

  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.message || 'Something went wrong. Please try again.');
  }

  return result as T;
}

export function clearLogin(): void {
  localStorage.removeItem('event_token');
}
