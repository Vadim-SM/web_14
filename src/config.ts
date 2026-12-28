export const API_BASE_URL = 'http://localhost:3000/';
export const REQUEST_TIMEOUT_MS = 5000;
export type DataSource = 'api' | 'mock';

export function readDataSource(url: URL): DataSource {
  const source = url.searchParams.get('source');
  if (source === 'mock' || source === 'api') return source;
  return ['localhost', '127.0.0.1'].includes(url.hostname) ? 'api' : 'mock';
}
