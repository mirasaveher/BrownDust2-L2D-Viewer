const appBaseUrl = new URL(import.meta.env?.BASE_URL || '/', document.baseURI)
const appBasePath = appBaseUrl.pathname
const appBasePrefix = appBasePath.endsWith('/') ? appBasePath : appBasePath + '/'
const configuredAssetBase = import.meta.env?.VITE_ASSET_BASE_URL || ''
const configuredAssetUrl = configuredAssetBase
  ? new URL(configuredAssetBase, document.baseURI)
  : null

/**
 * Resolve a public_final asset from the local Vite public directory in
 * development, or from the commit-pinned raw GitHub asset directory in
 * production. No other external host or path is accepted.
 */
export function resolvePublicFinalUrl(value, base = configuredAssetBase || document.baseURI) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('A public_final asset path is required.')
  }
  if (value.startsWith('//') || value.includes('\\') || value.includes('?') || value.includes('#')) {
    throw new Error('External or unsafe asset URL blocked: ' + value)
  }

  let rawPath = value
  if (/^[a-z][a-z\d+.-]*:/i.test(value)) {
    try {
      rawPath = new URL(value).pathname
    } catch {
      throw new Error('Invalid public_final asset URL: ' + value)
    }
  }

  let decodedPath
  try {
    decodedPath = decodeURIComponent(rawPath).split(/[?#]/, 1)[0]
  } catch {
    throw new Error('Invalid encoded public_final asset path: ' + value)
  }
  if (decodedPath.split('/').some(segment => segment === '..' || segment === '.')) {
    throw new Error('Path traversal blocked for public_final asset: ' + value)
  }

  let resolved
  try {
    resolved = new URL(value, new URL(base, document.baseURI))
  } catch {
    throw new Error('Invalid public_final asset URL: ' + value)
  }

  const insideApplicationBase = appBasePath === '/'
    ? resolved.pathname.startsWith('/')
    : resolved.pathname === appBasePath.replace(/\/$/, '') || resolved.pathname.startsWith(appBasePrefix)
  const isLocalAsset = resolved.origin === window.location.origin &&
    (resolved.protocol === 'http:' || resolved.protocol === 'https:') &&
    insideApplicationBase

  const externalBasePath = configuredAssetUrl?.pathname || ''
  const isConfiguredExternalAsset = Boolean(configuredAssetUrl) &&
    resolved.protocol === 'https:' &&
    resolved.origin === configuredAssetUrl.origin &&
    (resolved.pathname === externalBasePath.replace(/\/$/, '') || resolved.pathname.startsWith(externalBasePath))

  if (!isLocalAsset && !isConfiguredExternalAsset) {
    throw new Error('Asset URL is outside the configured public_final directory: ' + value)
  }
  return resolved.href
}
