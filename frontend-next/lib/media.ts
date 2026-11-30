import { getServerEnv } from './env';

export { mediaUrl, type MediaVariant } from './media-url';

function getServerApiBase(): string {
  return getServerEnv().apiBaseUrl;
}

/**
 * Browser requests go through the same-origin Next BFF so httpOnly session
 * cookies never need to be exposed to JavaScript. Server components talk to
 * the backend's private service URL directly.
 */
export function getApiUrl(): string {
  return typeof window === 'undefined' ? getServerApiBase() : '/api/backend';
}
