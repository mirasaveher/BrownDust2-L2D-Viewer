const appBaseUrl = new URL(import.meta.env?.BASE_URL || '/', document.baseURI)
const appBasePath = appBaseUrl.pathname
const appBasePrefix = appBasePath.endsWith('/') ? appBasePath : appBasePath + '/'
const externalAssetBase = import.meta.env?.VITE_ASSET_BASE_URL || ''

function validateRelativeAssetPath(value) {
  if (typeof value !== 'string' || !value.trim()) {
    throw new Error('A public_final asset path is required.')
  }
  if (/^[a-z][a-z\d+.-]*:/i.test(value) || value.startsWith('//') ||
      value.includes('\\') || value.includes('?') || value.includes('#')) {
    throw new Error('External or unsafe asset URL blocked: ' + value)
  }

  let decodedPath
  try {
    decodedPath = decodeURIComponent(value)
  } catch {
    throw new Error('Invalid encoded public_final asset path: ' + value)
  }
  if (decodedPath.split('/').some(segment => segment === '..' || segment === '.')) {
    throw new Error('Path traversal blocked for public_final asset: ' + value)
  }

  let relativePath = value.replace(/^\/+/, '')
  const deploymentPrefix = appBasePath.replace(/^\/+|\/+$/g, '')
  if (deploymentPrefix &&
      (relativePath === deploymentPrefix || relativePath.startsWith(deploymentPrefix + '/'))) {
    relativePath = relativePath.slice(deploymentPrefix.length).replace(/^\/+/, '')
  }
  return relativePath
}

/**
 * Resolve public_final assets locally in development, or from the exact
 * GitHub Raw revision during the Public Pages build.
 */
export function resolvePublicFinalUrl(value, base = document.baseURI) {
  const relativePath = validateRelativeAssetPath(value)

  if (externalAssetBase) {
    const assetRoot = new URL(externalAssetBase.endsWith('/') ? externalAssetBase : externalAssetBase + '/')
    if (assetRoot.origin !== 'https://raw.githubusercontent.com' ||
        !assetRoot.pathname.startsWith('/mirasaveher/BrownDust2-L2D-Viewer/') ||
        !assetRoot.pathname.includes('/public_final/')) {
      throw new Error('Untrusted external asset base blocked: ' + assetRoot.href)
    }

    const resolved = new URL(relativePath, assetRoot)
    if (resolved.origin !== assetRoot.origin || !resolved.pathname.startsWith(assetRoot.pathname)) {
      throw new Error('Asset URL escaped the configured GitHub Raw directory: ' + value)
    }
    return resolved.href
  }

  const resolved = new URL(value, base)
  if (resolved.origin !== window.location.origin ||
      (resolved.protocol !== 'http:' && resolved.protocol !== 'https:')) {
    throw new Error('External asset URL blocked; resources must come from this site: ' + value)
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
