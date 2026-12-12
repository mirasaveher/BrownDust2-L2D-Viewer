const appBaseUrl = new URL(import.meta.env?.BASE_URL || '/', document.baseURI)
const appBasePath = appBaseUrl.pathname
const appBasePrefix = appBasePath.endsWith('/') ? appBasePath : appBasePath + '/'

/**
 * Resolve an asset URL that must be served from this application's public
 * directory (Vite maps that directory to public_final in this repository).
 */
export function resolvePublicFinalUrl(value, base = document.baseURI) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('A local public_final asset path is required.')
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith('//') ||
      value.includes('\\') || value.includes('?') || value.includes('#')) {
    throw new Error('External or unsafe asset URL blocked; resources must come from public_final: ' + value)
  }

  let decodedPath
  try {
    decodedPath = decodeURIComponent(value).split(/[?#]/, 1)[0]
  } catch {
    throw new Error('Invalid encoded public_final asset path: ' + value)
  }
  if (decodedPath.split('/').some(segment => segment === '..' || segment === '.')) {
    throw new Error('Path traversal blocked for public_final asset: ' + value)
  }

  const resolved = new URL(value, base)
  if (resolved.origin !== window.location.origin ||
      (resolved.protocol !== 'http:' && resolved.protocol !== 'https:')) {
    throw new Error('External asset URL blocked; resources must come from this site public_final: ' + value)
  }

  let resolvedPath
  try {
    resolvedPath = decodeURIComponent(resolved.pathname)
  } catch {
    throw new Error('Invalid encoded public_final asset URL: ' + value)
  }
  const insideApplicationBase = appBasePath === '/'
    ? resolvedPath.startsWith('/')
    : resolvedPath === appBasePath.replace(/\/$/, '') || resolvedPath.startsWith(appBasePrefix)
  if (!insideApplicationBase || resolvedPath.split('/').some(segment => segment === '..' || segment === '.')) {
    throw new Error('Asset URL is outside the application public_final directory: ' + value)
  }
  return resolved.href
}
