import * as PIXI from 'pixi.js'
import { Bone, Inherit, MathUtils, Spine, SpineTexture, TextureAtlas, AtlasAttachmentLoader, BinaryInput, SkeletonBinary, SkeletonJson } from '@esotericsoftware/spine-pixi-v7'
import { resolvePublicFinalUrl } from '../utils/public-final-url.js'

const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const tint = color => color ? ((Math.round(color.r * 255) << 16) | (Math.round(color.g * 255) << 8) | Math.round(color.b * 255)) : 0xffffff
const lerp = (a, b, t) => a + (b - a) * t
const resolveUrl = (url, base) => resolvePublicFinalUrl(url, base)

// Match the Spine 4.2 applied-transform correction used by the working Nebris
// implementation. It is required for NoScale bones when the Unity parent node
// applies a non-unit scale to the whole skeleton.
const originalBoneUpdateAppliedTransform = Bone.prototype.updateAppliedTransform
function updateNebrisAppliedTransform() {
  const parent = this.parent
  const skeleton = this.skeleton
  if (
    !parent ||
    (this.inherit !== Inherit.NoScale && this.inherit !== Inherit.NoScaleOrReflection) ||
    (skeleton.scaleX === 1 && skeleton.scaleY === 1)
  ) {
    originalBoneUpdateAppliedTransform.call(this)
    return
  }
  const parentDeterminant = parent.a * parent.d - parent.b * parent.c
  const dx = this.worldX - parent.worldX
  const dy = this.worldY - parent.worldY
  this.ax = (parent.d * dx - parent.b * dy) / parentDeterminant
  this.ay = (parent.a * dy - parent.c * dx) / parentDeterminant
  const cosine = MathUtils.cosDeg(this.rotation)
  const sine = MathUtils.sinDeg(this.rotation)
  let axisX = (parent.a * cosine + parent.b * sine) / skeleton.scaleX
  let axisY = (parent.c * cosine + parent.d * sine) / skeleton.scaleY
  const length = Math.sqrt(axisX * axisX + axisY * axisY)
  const inverseLength = length > 0.00001 ? 1 / length : length
  axisX *= inverseLength
  axisY *= inverseLength
  let perpendicularLength = Math.sqrt(axisX * axisX + axisY * axisY)
  if (this.inherit === Inherit.NoScale && (parentDeterminant < 0) !== ((skeleton.scaleX < 0) !== (skeleton.scaleY < 0)))
    perpendicularLength = -perpendicularLength
  const perpendicularAngle = Math.PI / 2 + Math.atan2(axisY, axisX)
  const a = axisX * skeleton.scaleX
  const b = Math.cos(perpendicularAngle) * perpendicularLength * skeleton.scaleX
  const c = axisY * skeleton.scaleY
  const d = Math.sin(perpendicularAngle) * perpendicularLength * skeleton.scaleY
  const determinant = a * d - b * c
  const localA = (d * this.a - b * this.c) / determinant
  const localB = (d * this.b - b * this.d) / determinant
  const localC = (a * this.c - c * this.a) / determinant
  const localD = (a * this.d - c * this.b) / determinant
  this.ashearX = 0
  this.ascaleX = Math.sqrt(localA * localA + localC * localC)
  if (this.ascaleX > 0.0001) {
    const localDeterminant = localA * localD - localB * localC
    this.ascaleY = localDeterminant / this.ascaleX
    this.ashearY = -Math.atan2(localA * localB + localC * localD, localDeterminant) * MathUtils.radDeg
    this.arotation = Math.atan2(localC, localA) * MathUtils.radDeg
  } else {
    this.ascaleX = 0
    this.ascaleY = Math.sqrt(localB * localB + localD * localD)
    this.ashearY = 0
    this.arotation = 90 - Math.atan2(localD, localB) * MathUtils.radDeg
  }
}
function applyNebrisAppliedTransformCorrection(skeleton) {
  for (const bone of skeleton.bones) bone.updateAppliedTransform = updateNebrisAppliedTransform
}

// Share decoded audio between animation/version switches with a bounded LRU.
const sharedAudioBuffers = new Map()
const pendingSharedAudioBuffers = new Map()
let sharedAudioBufferBytes = 0
const MAX_SHARED_AUDIO_BUFFER_BYTES = 32 * 1024 * 1024

async function loadSharedAudioBuffer(file, url, audio) {
  const cacheKey = file.sha256 || url
  const cached = sharedAudioBuffers.get(cacheKey)
  if (cached) {
    sharedAudioBuffers.delete(cacheKey)
    sharedAudioBuffers.set(cacheKey, cached)
    return cached.buffer
  }
  if (pendingSharedAudioBuffers.has(cacheKey)) return pendingSharedAudioBuffers.get(cacheKey)
  const task = (async () => {
    // `url` is already resolved and validated by resolveUrl() at the call site.
    // Passing that absolute same-origin URL through resolvePublicFinalUrl again
    // rejects it by design (the resolver accepts local paths, not absolute URLs).
    const response = await fetch(url)
    if (!response.ok) throw new Error(String(response.status))
    const buffer = await audio.decodeAudioData(await response.arrayBuffer())
    const bytes = buffer.length * buffer.numberOfChannels * 4
    if (bytes <= MAX_SHARED_AUDIO_BUFFER_BYTES) {
      sharedAudioBuffers.set(cacheKey, { buffer, bytes })
      sharedAudioBufferBytes += bytes
      while (sharedAudioBufferBytes > MAX_SHARED_AUDIO_BUFFER_BYTES && sharedAudioBuffers.size) {
        const oldestKey = sharedAudioBuffers.keys().next().value
        const oldest = sharedAudioBuffers.get(oldestKey)
        sharedAudioBuffers.delete(oldestKey)
        sharedAudioBufferBytes -= oldest.bytes
      }
    }
    return buffer
  })()
  pendingSharedAudioBuffers.set(cacheKey, task)
  try { return await task } finally { pendingSharedAudioBuffers.delete(cacheKey) }
}

function rectLayout(layout, parentSize, parentPivot = { x: .5, y: .5 }) {
  const min = layout.anchorMin || { x: 0, y: 0 }
  const max = layout.anchorMax || min
  const pivot = layout.pivot || { x: .5, y: .5 }
  const pos = layout.anchoredPosition || { x: 0, y: 0 }
  const delta = layout.sizeDelta || { x: 0, y: 0 }
  const sx = max.x - min.x, sy = max.y - min.y
  return {
    size: { x: parentSize.x * sx + delta.x, y: parentSize.y * sy + delta.y },
    position: {
      x: parentSize.x * (min.x + sx * pivot.x - parentPivot.x) + pos.x,
      y: parentSize.y * (min.y + sy * pivot.y - parentPivot.y) + pos.y
    }
  }
}

function sampleKeys(keys, time) {
  if (!keys?.length) return 0
  if (time <= keys[0].time) return keys[0].value
  for (let i = 0; i < keys.length - 1; i++) {
    const a = keys[i], b = keys[i + 1]
    if (time > b.time) continue
    if (a.interpolation === 'step') return a.value
    const t = clamp((time - a.time) / Math.max(1e-9, b.time - a.time), 0, 1)
    if (a.interpolation === 'cubic' && a.coefficients) {
      // Cubic coefficients are expressed in seconds relative to this key,
      // not in normalized 0..1 segment time.
      const elapsed = time - a.time
      const [c, q, l] = a.coefficients
      return ((c * elapsed + q) * elapsed + l) * elapsed + a.value
    }
    return lerp(a.value, b.value, t)
  }
  return keys[keys.length - 1].value
}

export async function createNativeFatedGuestRuntime(host, scene, options = {}) {
  let runtimeHost = host
  const layout = scene.layout || {}
  const reference = layout.referenceSize || { x: 1920, y: 1080 }
  const timelineDuration = scene.timeline?.durationSeconds ?? null
  let duration = timelineDuration
  let animationOverride = null
  const baseUrl = options.baseUrl || document.baseURI
  const app = new PIXI.Application({
    width: Math.max(1, host.clientWidth || reference.x),
    height: Math.max(1, host.clientHeight || reference.y),
    backgroundAlpha: 0, antialias: true, autoDensity: true,
    resolution: Math.min(window.devicePixelRatio || 1, 2),
    autoStart: false, sharedTicker: false
  })
  host.replaceChildren(app.view)
  Object.assign(app.view.style, { width: '100%', height: '100%', display: 'block', touchAction: 'none' })

  const camera = new PIXI.Container()
  const world = new PIXI.Container()
  world.sortableChildren = true
  camera.addChild(world)
  app.stage.addChild(camera)

  const nodes = new Map()
  const componentMap = new Map()
  const skinOverrides = new Map()
  const mediaMap = scene.media || {}
  const progressMediaIds = new Set((scene.nodes || []).flatMap(node => (node.components || []).map(component => component.mediaId).filter(id => id && mediaMap[id])))
  const completedProgressMedia = new Set()
  const reportLoadProgress = id => {
    if (!progressMediaIds.has(id) || completedProgressMedia.has(id)) return
    completedProgressMedia.add(id)
    options.onProgress?.(progressMediaIds.size ? completedProgressMedia.size / progressMediaIds.size : 1)
  }
  options.onProgress?.(progressMediaIds.size ? 0 : 1)
  const missing = []
  const audioContext = window.AudioContext || window.webkitAudioContext
  const audio = options.audioEnabled === false ? null : (audioContext ? new audioContext() : null)
  const audioBuffers = new Map()
  const audioSources = new Set()
  let currentTime = 0, playing = false, disposed = false, speed = 1, volume = 1, looping = false
  let frame = 0, last = 0, zoom = 1, panX = 0, panY = 0, observer, exportCaptureActive = false
  const activeClip = new Map()
  const activeClipData = new Map()
  const activeLayouts = new Map()
  let activeLayoutProfileId = null
  let activeLayoutOrientation = null

  function refreshActiveLayouts(orientationOverride = null) {
    // A square export has no meaningful orientation. Keep the scene's current
    // profile instead of silently switching portrait scenes to landscape.
    const orientation = orientationOverride ||
      (app.renderer.width === app.renderer.height && activeLayoutOrientation
        ? activeLayoutOrientation
        : app.renderer.width > app.renderer.height ? 'landscape' : 'portrait')
    const profile = scene.layoutProfiles?.find(item => item.orientation === orientation)
    const profileId = profile?.id || orientation + '-default'
    if (profileId === activeLayoutProfileId) return
    activeLayoutOrientation = orientation
    activeLayoutProfileId = profileId
    activeLayouts.clear()
    const overrides = profile?.nodeLayouts || {}
    for (const node of scene.nodes || []) {
      activeLayouts.set(node.id, { ...(node.layout || {}), ...(overrides[node.id] || {}) })
    }
  }
  const rendered = []
  const hiddenLayers = new Set()
  // Keep the exact slot identifier authored in the loaded Spine skeleton.
  // The same raw name is used by the layer list, hover picker and visibility state.
  const layerLabel = (_item, slot) => slot.data?.name || ''
  function applyHiddenLayers(item) {
    for (const slot of item.display.skeleton?.slots || []) {
      if (!hiddenLayers.has(layerLabel(item, slot))) continue
      if (slot.color) slot.color.a = 0
      if (slot.darkColor) slot.darkColor.a = 0
    }
  }
  function applySelectedSkin(item, fallback = '') {
    const skeleton = item?.display?.skeleton
    if (!skeleton) return
    const name = skinOverrides.get(item.component.id) || fallback || item.component.skin || ''
    if (name && (skeleton.data?.skins || []).some(skin => skin?.name === name)) skeleton.setSkinByName(name)
  }
  function restoreSpinePose(item) {
    const skeleton = item.display?.skeleton
    if (!skeleton) return
    // Restore setup values, then reapply the current animation at its existing
    // track times so a manually-zeroed slot alpha can become visible again.
    skeleton.setToSetupPose()
    item.display.state?.apply?.(skeleton)
    item.display.update(0)
  }
  function getLayerNames() {
    return [...new Set(rendered
      .filter(item => item.component.kind === 'spine')
      .flatMap(item => (item.display.skeleton?.slots || []).map(slot => layerLabel(item, slot))))]
  }
  const spineAtlases = new Set()
  const spineBaseTextures = new Set()
  let drag = null
  let layerPickMode = false
  let layerPickPointer = null
  let hoveredLayer = null
  let hoverPointer = null
  const onWheel = event => { event.preventDefault(); zoom = clamp(zoom * Math.exp(-event.deltaY * 0.001), .25, 4); updateCamera() }

  function pointInTriangle(px, py, ax, ay, bx, by, cx, cy) {
    const v0x = cx - ax, v0y = cy - ay, v1x = bx - ax, v1y = by - ay, v2x = px - ax, v2y = py - ay
    const dot00 = v0x * v0x + v0y * v0y, dot01 = v0x * v1x + v0y * v1y, dot02 = v0x * v2x + v0y * v2y
    const dot11 = v1x * v1x + v1y * v1y, dot12 = v1x * v2x + v1y * v2y
    const denominator = dot00 * dot11 - dot01 * dot01
    if (Math.abs(denominator) < 1e-8) return false
    const inverse = 1 / denominator
    const u = (dot11 * dot02 - dot01 * dot12) * inverse
    const v = (dot00 * dot12 - dot01 * dot02) * inverse
    return u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001
  }


  const layerAlphaCache = new WeakMap()
  function getLayerAlphaMask(attachment) {
    const image = attachment?.region?.texture?.getImage?.()
    if (!image) return null
    const cached = layerAlphaCache.get(image)
    if (cached) return cached
    try {
      const width = image.naturalWidth || image.videoWidth || image.width
      const height = image.naturalHeight || image.videoHeight || image.height
      if (!width || !height) return null
      const canvas = document.createElement('canvas')
      canvas.width = width
      canvas.height = height
      const context = canvas.getContext('2d', { willReadFrequently: true })
      if (!context) return null
      context.drawImage(image, 0, 0, width, height)
      const mask = { width, height, data: context.getImageData(0, 0, width, height).data }
      layerAlphaCache.set(image, mask)
      return mask
    } catch { return null }
  }
  function getTriangleWeights(px, py, ax, ay, bx, by, cx, cy) {
    const denominator = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy)
    if (Math.abs(denominator) < 1e-8) return null
    const a = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / denominator
    const b = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / denominator
    const c = 1 - a - b
    return a >= -1e-5 && b >= -1e-5 && c >= -1e-5 ? [a, b, c] : null
  }
  function isLayerTexturePixelVisible(geometry, indices, weights) {
    const mask = geometry.alphaMask
    const uvs = geometry.uvs
    if (!mask || !uvs || indices.some(index => index * 2 + 1 >= uvs.length)) return true
    const u = indices.reduce((sum, index, i) => sum + uvs[index * 2] * weights[i], 0)
    const v = indices.reduce((sum, index, i) => sum + uvs[index * 2 + 1] * weights[i], 0)
    const x = Math.max(0, Math.min(mask.width - 1, Math.floor(u * mask.width)))
    const y = Math.max(0, Math.min(mask.height - 1, Math.floor(v * mask.height)))
    return mask.data[(y * mask.width + x) * 4 + 3] > 12
  }

  function getSlotGeometry(slot) {
    const attachment = slot.getAttachment?.()
    if (!attachment?.region || typeof attachment.computeWorldVertices !== 'function' || attachment.color?.a <= 0) return null
    const isMesh = Number.isFinite(attachment.worldVerticesLength) && attachment.worldVerticesLength > 0
    const vertices = new Float32Array(isMesh ? attachment.worldVerticesLength : 8)
    try {
      if (isMesh) attachment.computeWorldVertices(slot, 0, attachment.worldVerticesLength, vertices, 0, 2)
      else attachment.computeWorldVertices(slot, vertices, 0, 2)
    } catch { return null }
    return { vertices, triangles: isMesh && attachment.triangles?.length ? attachment.triangles : [0, 1, 2, 0, 2, 3], uvs: attachment.uvs, alphaMask: getLayerAlphaMask(attachment) }
  }

  function skeletonPointToPixiWorld(display, x, y) {
    if (typeof display.skeletonToPixiWorldCoordinates !== 'function') return null
    const point = new PIXI.Point(x, y)
    display.skeletonToPixiWorldCoordinates(point)
    return Number.isFinite(point.x) && Number.isFinite(point.y) ? point : null
  }

  function slotContainsPoint(item, x, y, geometry) {
    const { vertices, triangles } = geometry
    for (let i = 0; i + 2 < triangles.length; i += 3) {
      const indices = [triangles[i], triangles[i + 1], triangles[i + 2]]
      if (indices.some(index => index * 2 + 1 >= vertices.length)) continue
      const points = indices.map(index => skeletonPointToPixiWorld(item.display, vertices[index * 2], vertices[index * 2 + 1]))
      if (points.some(point => !point)) continue
      const weights = getTriangleWeights(x, y, points[0].x, points[0].y, points[1].x, points[1].y, points[2].x, points[2].y)
      if (weights && isLayerTexturePixelVisible(geometry, indices, weights)) return true
    }
    return false
  }

  function getLayerAtPoint(event) {
    const rect = app.view.getBoundingClientRect()
    if (!rect.width || !rect.height) return null
    const global = new PIXI.Point((event.clientX - rect.left) * app.renderer.width / rect.width, (event.clientY - rect.top) * app.renderer.height / rect.height)
    for (let itemIndex = rendered.length - 1; itemIndex >= 0; itemIndex--) {
      const item = rendered[itemIndex]
      if (item.component.kind !== 'spine' || !item.display.visible || item.node.active === false || item.component.enabled === false) continue
      if (typeof item.display.skeletonToPixiWorldCoordinates !== 'function') continue
      const slots = item.display.skeleton?.drawOrder || item.display.skeleton?.slots || []
      for (let slotIndex = slots.length - 1; slotIndex >= 0; slotIndex--) {
        const slot = slots[slotIndex]
        if (!slot.data?.name || !slot.bone?.active) continue
        const name = layerLabel(item, slot)
        if (hiddenLayers.has(name)) continue
        if (slot.color?.a <= 0 || item.display.skeleton?.color?.a <= 0 || item.display.worldAlpha <= 0) continue
        const geometry = getSlotGeometry(slot)
        if (!geometry) continue
        if (slotContainsPoint(item, global.x, global.y, geometry)) return { item, slot, name, geometry }
      }
    }
    return null
  }

  function clearLayerHover() {
    const hadHover = Boolean(hoveredLayer)
    hoveredLayer = null
    if (app.view) app.view.style.cursor = layerPickMode ? 'default' : ''
    if (hadHover) options.onLayerHover?.(null)
  }

  function updateLayerHover(event) {
    if (!layerPickMode || event?.pointerType === 'touch') return
    if (event) hoverPointer = { clientX: event.clientX, clientY: event.clientY }
    const pointer = event || hoverPointer
    if (!pointer) return
    const hit = getLayerAtPoint(pointer)
    if (!hit) {
      clearLayerHover()
      if (layerPickMode) app.view.style.cursor = 'default'
      return
    }
    app.view.style.cursor = 'default'
    const rect = app.view.getBoundingClientRect()
    const polygons = []
    const { vertices, triangles } = hit.geometry
    for (let i = 0; i + 2 < triangles.length; i += 3) {
      const indices = [triangles[i], triangles[i + 1], triangles[i + 2]]
      if (indices.some(index => index * 2 + 1 >= vertices.length)) continue
      const points = indices.map(index => {
        const world = skeletonPointToPixiWorld(hit.item.display, vertices[index * 2], vertices[index * 2 + 1])
        return world ? `${(world.x / app.renderer.width * rect.width).toFixed(1)},${(world.y / app.renderer.height * rect.height).toFixed(1)}` : null
      })
      if (points.every(Boolean)) polygons.push(points.join(' '))
    }
    hoveredLayer = { item: hit.item, slot: hit.slot, name: hit.name }
    options.onLayerHover?.({
      name: hit.name,
      x: pointer.clientX - rect.left,
      y: pointer.clientY - rect.top,
      width: rect.width,
      height: rect.height,
      polygons,
    })
  }

  const onPointerDown = event => {
    if (layerPickMode && event.button === 0 && event.isPrimary && event.pointerType !== 'touch') {
      event.preventDefault()
      event.stopPropagation()
      layerPickPointer = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false }
      app.view.setPointerCapture?.(event.pointerId)
      updateLayerHover(event)
      return
    }
    if (layerPickMode && event.pointerType !== 'touch' && event.button !== 2) return
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, panX, panY }
    if (layerPickMode && event.button === 2) app.view.style.cursor = 'grabbing'
    app.view.setPointerCapture?.(event.pointerId)
  }
  const onPointerMove = event => {
    if (layerPickMode && event.pointerType !== 'touch') {
      if (drag?.id === event.pointerId && event.buttons === 2) app.view.style.cursor = 'grabbing'
      if (layerPickPointer?.id === event.pointerId && Math.hypot(event.clientX - layerPickPointer.x, event.clientY - layerPickPointer.y) > 8) layerPickPointer.moved = true
      updateLayerHover(event)
    }
    if (!drag || drag.id !== event.pointerId) return
    panX = drag.panX + event.clientX - drag.x
    panY = drag.panY + event.clientY - drag.y
    updateCamera()
  }
  const onPointerUp = event => {
    if (layerPickPointer?.id === event.pointerId) {
      hoverPointer = { clientX: event.clientX, clientY: event.clientY }
      const pointer = layerPickPointer
      layerPickPointer = null
      if (!pointer.moved) {
        const hit = getLayerAtPoint(event)
        if (hit?.name) options.onLayerPick?.(hit.name)
      }
      clearLayerHover()
      return
    }
    if (drag?.id === event.pointerId) { drag = null; app.view.style.cursor = layerPickMode ? 'default' : '' }
  }
  const onPointerLeave = () => { if (!layerPickPointer) { hoverPointer = null; clearLayerHover() } }
  const onContextMenu = event => { if (layerPickMode) event.preventDefault() }
  app.view.addEventListener('wheel', onWheel, { passive: false })
  app.view.addEventListener('pointerdown', onPointerDown)
  app.view.addEventListener('pointermove', onPointerMove)
  app.view.addEventListener('pointerup', onPointerUp)
  app.view.addEventListener('pointercancel', onPointerUp)
  app.view.addEventListener('pointerleave', onPointerLeave)
  app.view.addEventListener('contextmenu', onContextMenu)

  const loadImage = async (media) => {
    const file = media.file
    const url = options.resolveAssetUrl ? options.resolveAssetUrl(file.url, media) : resolveUrl(file.url, baseUrl)
    const texture = await PIXI.Assets.load(url)
    return texture
  }

  const getFitScale = () => {
    const w = app.renderer.width, h = app.renderer.height
    // Square screenshot exports must retain the scene's selected layout
    // orientation. Treating every square render as landscape can apply the
    // wrong reference dimensions and move portrait-scene content out of frame.
    const orientation = w === h && activeLayoutOrientation
      ? activeLayoutOrientation
      : w > h ? 'landscape' : 'portrait'
    const design = orientation === 'landscape' ? (layout.landscapeReferenceSize || reference) : reference
    if (layout.scaleMode !== 'scale-with-screen-size') return 1
    const x = w / Math.max(1, design.x)
    const y = h / Math.max(1, design.y)
    return layout.screenMatch?.mode === 'shrink' ? Math.max(x, y) : Math.min(x, y)
  }
  const rootSize = () => {
    const fit = getFitScale()
    return { x: app.renderer.width / fit, y: app.renderer.height / fit }
  }
  function updateCamera() {
    const w = app.renderer.width, h = app.renderer.height
    const fit = getFitScale()
    camera.position.set(w / 2 + panX, h / 2 + panY)
    camera.scale.set(fit * zoom)
    world.position.set(0, 0)
    options.onZoom?.(zoom)
  }

  try {
    for (const raw of scene.nodes || []) {
      const container = new PIXI.Container()
      container.sortableChildren = true
      container.zIndex = Number(raw.order) || 0
      container.alpha = clamp(Number(raw.opacity ?? 1), 0, 1)
      container.visible = raw.active !== false
      const parent = raw.parentId == null ? world : nodes.get(raw.parentId)?.container
      if (!parent) throw new Error(`Scene node parent is missing: ${raw.parentId}`)
      parent.addChild(container)
      const record = { raw, container, components: [] }
      nodes.set(raw.id, record)
      for (const component of raw.components || []) {
        const media = mediaMap[component.mediaId]
        if (!media) { missing.push({ type: 'media', id: component.mediaId }); reportLoadProgress(component.mediaId); continue }
        const backgroundHint = [raw.name, raw.label, raw.role, component.name, component.role, media.role, media.layer]
          .filter(Boolean).join(' ').toLowerCase()
        const isBackground = raw.background === true || component.background === true ||
          media.background === true || /(^|[\\s_-])(background|backdrop|bg)([\\s_-]|$)/i.test(backgroundHint)
        const excluded = options.excludeMediaIds?.includes(component.mediaId) ||
          (options.excludeBackgrounds === true && isBackground)
        if (excluded) { reportLoadProgress(component.mediaId); continue }
        let display
        if (component.kind === 'image' && media.kind === 'image') {
          try {
            const texture = await loadImage(media)
            const tiled = media.wrapMode === 'repeat'
            display = tiled
              ? new PIXI.TilingSprite(texture, texture.width, texture.height)
              : new PIXI.Sprite(texture)
            display.anchor?.set(0)
            if (component.uvRect && !tiled) {
              const u = component.uvRect
              display.texture = new PIXI.Texture(texture.baseTexture, new PIXI.Rectangle(u.x * texture.width, (1-u.y-u.height) * texture.height, u.width * texture.width, u.height * texture.height))
            }
            const blend = component.blendMode
            if (blend === 'additive') display.blendMode = PIXI.BLEND_MODES.ADD
            else if (blend === 'multiply') display.blendMode = PIXI.BLEND_MODES.MULTIPLY
            else if (blend === 'screen') display.blendMode = PIXI.BLEND_MODES.SCREEN
            container.addChild(display)
          } catch (e) { missing.push({ type: 'image', src: media.file?.url, error: e.message }) }
        } else if (component.kind === 'spine' && media.kind === 'spine') {
          try {
            const [skeletonResponse, atlasResponse] = await Promise.all([
              fetch(resolveUrl(options.resolveAssetUrl ? options.resolveAssetUrl(media.skeleton.url, media) : media.skeleton.url, baseUrl)),
              fetch(resolveUrl(options.resolveAssetUrl ? options.resolveAssetUrl(media.atlas.url, media) : media.atlas.url, baseUrl))
            ])
            if (!skeletonResponse.ok || !atlasResponse.ok) throw new Error('Spine skeleton or atlas request failed')
            const [skeletonBytes, atlasText] = await Promise.all([skeletonResponse.arrayBuffer(), atlasResponse.text()])
            const atlas = new TextureAtlas(atlasText)
            spineAtlases.add(atlas)
            const pageNames = new Set(atlas.pages.map(page => page.name))
            if (!pageNames.size) throw new Error('Spine atlas has no texture pages')
            await Promise.all(atlas.pages.map(async page => {
              const pageFile = media.pages?.[page.name]
              const pageUrl = pageFile?.url
                ? (options.resolveAssetUrl ? options.resolveAssetUrl(pageFile.url, media) : resolveUrl(pageFile.url, baseUrl))
                : (options.resolveAssetUrl ? options.resolveAssetUrl(page.name, media) : '')
              if (!pageUrl) throw new Error(`Spine atlas page is not declared or resolvable: ${page.name}`)
              const image = new Image()
              image.crossOrigin = 'anonymous'
              image.src = pageUrl
              await image.decode()
              if (!image.naturalWidth || !image.naturalHeight) throw new Error(`Invalid Spine atlas page: ${page.name}`)
              const baseTexture = new PIXI.BaseTexture(image, { alphaMode: page.pma ? PIXI.ALPHA_MODES.PMA : PIXI.ALPHA_MODES.UNPACK })
              spineBaseTextures.add(baseTexture)
              page.setTexture(SpineTexture.from(baseTexture))
            }))
            let skeletonData
            if (media.format === 'json') {
              const parser = new SkeletonJson(new AtlasAttachmentLoader(atlas))
              parser.scale = media.parseScale || 1
              skeletonData = parser.readSkeletonData(JSON.parse(new TextDecoder().decode(skeletonBytes)))
            } else {
              const header = new BinaryInput(new Uint8Array(skeletonBytes))
              header.readInt32(); header.readInt32()
              const version = header.readString()
              if (typeof version !== 'string' || !/^4\.2\.\d+$/.test(version)) throw new Error(`Unsupported Spine version: ${version || 'unknown'}`)
              const parser = new SkeletonBinary(new AtlasAttachmentLoader(atlas))
              parser.scale = media.parseScale || 1
              skeletonData = parser.readSkeletonData(new Uint8Array(skeletonBytes))
            }
            if (media.version && skeletonData.version !== media.version) throw new Error(`Spine version mismatch: ${skeletonData.version}`)
            for (const track of scene.timeline?.spineTracks || []) {
              if (track.targetComponentId !== component.id) continue
              for (const clip of track.clips || []) {
                if (!skeletonData.findAnimation(clip.animation)) {
                  throw new Error(`Spine animation not found for ${component.id}: ${clip.animation}`)
                }
              }
            }
            display = new Spine(skeletonData, { autoUpdate: false })
            const baseDisplayScale = (layout.referencePixelsPerUnit || 1) * (component.renderScale || 1)
            // Unity scales the child Spine skeleton through its parent transform.
            // Keep that scale in the Spine skeleton as well, so NoScale bones are
            // evaluated in the same coordinate space; compensate the Pixi display
            // scale to preserve the original on-screen size.
            let inheritedScaleX = 1, inheritedScaleY = 1
            let ancestor = raw
            while (ancestor) {
              const ancestorLayout = activeLayouts.get(ancestor.id) || ancestor.layout
              inheritedScaleX *= ancestorLayout?.scale?.x ?? 1
              inheritedScaleY *= ancestorLayout?.scale?.y ?? 1
              ancestor = ancestor.parentId == null ? null : nodes.get(ancestor.parentId)?.raw
            }
            if (!Number.isFinite(inheritedScaleX) || Math.abs(inheritedScaleX) < 1e-8) inheritedScaleX = 1
            if (!Number.isFinite(inheritedScaleY) || Math.abs(inheritedScaleY) < 1e-8) inheritedScaleY = 1
            display.scale.set(baseDisplayScale / inheritedScaleX, baseDisplayScale / inheritedScaleY)
            if (component.skin) display.skeleton.setSkinByName(component.skin)
            display.skeleton.setSlotsToSetupPose()
            display.skeleton.scaleX = inheritedScaleX * (component.flipX ? -1 : 1)
            display.skeleton.scaleY = inheritedScaleY * (component.flipY ? -1 : 1)
            applyNebrisAppliedTransformCorrection(display.skeleton)
            display.state.timeScale = component.timeScale ?? 1
            display.state.data.defaultMix = media.defaultMixSeconds || 0
            for (const mix of media.mixes || []) display.state.data.setMix(mix.from, mix.to, mix.seconds)
            if (component.initialAnimation) display.state.setAnimation(0, component.initialAnimation, !!component.initialLoop)
            for (const entry of component.initialTracks || []) display.state.setAnimation(entry.trackIndex, entry.animation, !!entry.loop)
            container.addChild(display)
          } catch (e) { missing.push({ type: 'spine', src: media.skeleton?.url, error: e.message }) }
        }
        if (display) {
          if (component.kind === 'spine') display.skeleton.color.set(component.color?.r ?? 1, component.color?.g ?? 1, component.color?.b ?? 1, component.color?.a ?? 1)
          else { display.alpha = component.color?.a ?? 1; display.tint = tint(component.color) }
          const item = { node: raw, component, display, media }
          record.components.push(item)
          componentMap.set(component.id, item)
          rendered.push(item)
        }
        reportLoadProgress(component.mediaId)
      }
    }

    const indexedAudioScenes = (options.audioIndex?.scenes || [])
      .filter(record => record.version === options.audioVersion)
    const completeAudioRecord = indexedAudioScenes.find(record => record.animation == null && /_complete$/.test(record.id))
    const indexedAudioByAnimation = new Map(
      indexedAudioScenes.filter(record => record.animation).map(record => [
        String(record.animation).replace(/_v[23]$/i, ''),
        record
      ])
    )
    const audioCues = options.audioEnabled === false ? [] :
      (completeAudioRecord?.audioCues || scene.timeline?.audioCues || [])
    // Audio-index paths are resolved from the checked-out local public_final assets.
    const indexedAudioBasePath = String(options.audioIndexBaseUrl || '').replace(/^\/+|\/+$/g, '')
    const audioBufferLoads = new Map()
    let activeAudioRecord = completeAudioRecord
    let activeAudioCues = audioCues
    let audioSelectionToken = 0
    // Keep one selected take per cue for the whole playback pass. Seeking and
    // pause/resume reuse it; only replay and loop boundaries request a reroll.
    const audioChoiceSelections = new Map()
    let audioLanguageResumePlayback = false
    const indexedAudioBufferKey = (record, file) => `${record.id}:${file.language}:${file.mediaId}`

    async function loadIndexedAudioRecord(record) {
      if (!audio || !record || options.audioEnabled === false) return
      const language = options.audioLanguage || 'JP'
      const selectedFiles = (record.audio || []).filter(file =>
        file.role === 'voice' ? file.language === language : file.language === 'default'
      )
      await Promise.all(selectedFiles.map(async file => {
        const bufferKey = indexedAudioBufferKey(record, file)
        if (audioBuffers.has(bufferKey)) return
        const audioPath = indexedAudioBasePath
          ? `${indexedAudioBasePath}/${String(file.file || '').replace(/^\/+/, '')}`
          : file.file
        const url = resolveUrl(audioPath, baseUrl)
        if (audioBufferLoads.has(url)) {
          try {
            const buffer = await audioBufferLoads.get(url)
            if (activeAudioRecord === record && options.audioLanguage === language) audioBuffers.set(bufferKey, buffer)
          } catch {}
          return
        }
        const task = loadSharedAudioBuffer(file, url, audio)
          .catch(error => {
            missing.push({ type: 'audio', src: file.file, error: error.message })
            throw error
          })
        audioBufferLoads.set(url, task)
        try {
          const buffer = await task
          if (activeAudioRecord === record && options.audioLanguage === language) audioBuffers.set(bufferKey, buffer)
        } catch {}
        finally { audioBufferLoads.delete(url) }
      }))
    }

    // Indexed audio is lazy: only the selected animation (or Complete playback)
    // is fetched. The non-indexed fallback retains its existing behavior.
    if (audio && !options.audioIndex && options.audioEnabled !== false) {
      await Promise.all(Object.entries(mediaMap).map(async ([id, media]) => {
        if (media.kind !== 'audio') return
        const voiceLanguage = options.audioLanguage || 'JP'
        const variant = media.role === 'voice'
          ? media.variants?.[voiceLanguage]
          : (media.variants?.default || media.variants?.JP || media.variants?.KR)
        if (variant?.state !== 'ready') { reportLoadProgress(id); return }
        try {
          const response = await fetch(resolveUrl(variant.file.url, baseUrl))
          if (!response.ok) throw new Error(String(response.status))
          audioBuffers.set(id, await audio.decodeAudioData(await response.arrayBuffer()))
        } catch { missing.push({ type: 'audio', src: variant.file?.url }) }
        finally { reportLoadProgress(id) }
      }))
    }

    function resetSpines() {
      animationOverride = null
      duration = timelineDuration
      for (const node of nodes.values()) node.raw.active = node.initialActive
      for (const item of rendered) {
        if (item.component.kind === 'spine') item.component.enabled = item.initialEnabled
        if (item.component.kind !== 'spine') continue
        const spine = item.display
        spine.state.clearTracks()
        spine.skeleton.setToSetupPose()
        const c = item.component
        applySelectedSkin(item, c.skin)
        spine.skeleton.setSlotsToSetupPose()
        if (c.initialAnimation) spine.state.setAnimation(0, c.initialAnimation, !!c.initialLoop)
        for (const entry of c.initialTracks || []) spine.state.setAnimation(entry.trackIndex, entry.animation, !!entry.loop)
      }
      activeClip.clear()
      activeClipData.clear()
    }

    function applyProperties(time) {
      refreshActiveLayouts()
      for (const track of scene.timeline?.propertyTracks || []) {
        const value = track.kind === 'scalar' ? sampleKeys(track.keys, time) :
          track.kind === 'boolean' ? [...(track.keys || [])].reverse().find(k => k.time <= time)?.value :
          sampleKeys(track.keys, time) >= 0.5
        const target = track.target
        if (target.kind === 'node') {
          const node = nodes.get(target.id)
          if (!node) continue
          const path = target.property.split('.')
          const isLayoutProperty = path[0] === 'layout'
          let obj = isLayoutProperty ? (activeLayouts.get(node.raw.id) || node.raw.layout) : node.raw
          const pathStart = isLayoutProperty ? 1 : 0
          for (let i=pathStart;i<path.length-1;i++) obj = obj?.[path[i]]
          if (obj && value !== undefined) obj[path[path.length-1]] = value
        } else {
          const item = componentMap.get(target.id)
          if (!item || value === undefined) continue
          const path = target.property.split('.')
          let obj = item.component
          for (let i=0;i<path.length-1;i++) obj = obj?.[path[i]]
          if (obj) obj[path[path.length-1]] = value
        }
      }
    }

    function updateLayout() {
      refreshActiveLayouts()
      const host = rootSize()
      for (const node of scene.nodes || []) {
        const record = nodes.get(node.id)
        const nodeLayout = activeLayouts.get(node.id) || node.layout
        const parentRecord = node.parentId == null ? null : nodes.get(node.parentId)
        const parentLayout = parentRecord
          ? (activeLayouts.get(parentRecord.raw.id) || parentRecord.raw.layout)
          : null
        const parentSize = node.parentId == null
          ? (layout.rootMode === 'stretch-to-host' ? host : { x: 0, y: 0 })
          : parentLayout?.kind === 'rect' ? (parentRecord._size || reference) : { x: 0, y: 0 }
        const resolved = nodeLayout?.kind === 'rect'
          ? rectLayout(nodeLayout, parentSize, parentLayout?.kind === 'rect' ? (parentLayout.pivot || { x: .5, y: .5 }) : { x: .5, y: .5 })
          : { position: nodeLayout?.position || { x: 0, y: 0 }, size: reference }
        record._size = resolved.size
        record.container.position.set(resolved.position.x, -resolved.position.y)
        record.container.scale.set(nodeLayout?.scale?.x ?? 1, nodeLayout?.scale?.y ?? 1)
        record.container.rotation = -(nodeLayout?.rotationDegrees || 0) * Math.PI / 180
        record.container.alpha = clamp(Number(node.opacity ?? 1), 0, 1)
        record.container.visible = node.active !== false
        for (const item of record.components) {
          const c = item.component, d = item.display
          d.visible = c.enabled !== false
          if (c.kind === 'image') {
            d.alpha = c.color?.a ?? 1
            d.width = Math.max(0, resolved.size.x)
            d.height = Math.max(0, resolved.size.y)
            if (d instanceof PIXI.TilingSprite) {
              const u = c.uvRect || { x: 0, y: 0, width: 1, height: 1 }
              const tileScaleX = resolved.size.x / Math.max(1, d.texture.width * u.width)
              const tileScaleY = resolved.size.y / Math.max(1, d.texture.height * u.height)
              d.tileScale.set(tileScaleX, tileScaleY)
              d.tilePosition.set(
                -u.x * d.texture.width * tileScaleX,
                (1 - u.y - u.height) * d.texture.height * tileScaleY
              )
            }
            d.position.set(-resolved.size.x * (nodeLayout?.pivot?.x ?? .5), -resolved.size.y * (nodeLayout?.pivot?.y ?? .5))
            d.tint = tint(c.color)
          } else {
            d.position.set(0, 0)
            d.tint = tint(c.color)
            d.alpha = c.color?.a ?? 1
            d.skeleton?.color?.set(c.color?.r ?? 1, c.color?.g ?? 1, c.color?.b ?? 1, c.color?.a ?? 1)
          }
        }
      }
      updateCamera()
    }


    async function createExportAudioBuffer(startTime = 0, endTime = duration) {
      if (!audio || options.audioEnabled === false) return null
      if (animationOverride?.audioLoad) await animationOverride.audioLoad
      if (activeAudioRecord) await loadIndexedAudioRecord(activeAudioRecord)
      const OfflineContext = window.OfflineAudioContext || window.webkitOfflineAudioContext
      if (!OfflineContext) throw new Error('This browser does not support audio rendering for WebM export.')
      const totalDuration = Math.max(0, Number(duration) || 0)
      const start = clamp(Number(startTime) || 0, 0, totalDuration)
      const requestedEnd = Number(endTime)
      const end = clamp(Number.isFinite(requestedEnd) ? requestedEnd : totalDuration, start, totalDuration)
      const sampleRate = audio.sampleRate || 48000
      const frameCount = Math.max(1, Math.ceil((end - start) * sampleRate))
      const offline = new OfflineContext(2, frameCount, sampleRate)
      const cues = selectAudioChoices(animationOverride ? animationOverride.audioCues : activeAudioCues)
      for (const cue of cues) {
        const language = cue.mediaId.split(':')[1] === 'KR' ? 'KR'
          : cue.mediaId.split(':')[1] === 'JP' ? (options.audioLanguage || 'JP') : 'default'
        const bufferKey = activeAudioRecord
          ? `${activeAudioRecord.id}:${language}:${cue.mediaId}`
          : cue.mediaId
        const buffer = audioBuffers.get(bufferKey)
        if (!buffer) continue
        const period = Number(cue.repeatEverySeconds) > 0 ? Number(cue.repeatEverySeconds) : 0
        const first = period ? Math.max(0, Math.floor((start - cue.start) / period)) : 0
        for (let occurrence = first; occurrence < 512; occurrence++) {
          const cueStart = cue.start + occurrence * period
          if (cueStart >= end) break
          const windowSeconds = cue.sourceWindowSeconds || buffer.duration
          const cueEnd = cueStart + windowSeconds
          if (cueEnd <= start) { if (!period) break; continue }
          const elapsed = Math.max(0, start - cueStart)
          const offset = Math.max(0, cue.offsetSeconds || 0) + elapsed
          if (offset >= buffer.duration) { if (!period) break; continue }
          const startAt = Math.max(0, cueStart - start)
          const windowRemaining = Math.min(buffer.duration - offset, cueEnd - Math.max(start, cueStart))
          const endMode = cue.clipEndPolicy?.mode || 'stop'
          const remaining = endMode === 'let-finish' ? buffer.duration - offset : windowRemaining
          if (remaining <= 0) { if (!period) break; continue }
          const source = offline.createBufferSource()
          const gain = offline.createGain()
          source.buffer = buffer
          source.playbackRate.value = 1
          const baseGain = clamp((cue.gain ?? 1) * volume, 0, 2)
          gain.gain.setValueAtTime(baseGain, startAt)
          const fade = endMode === 'fade' ? Math.min(Number(cue.clipEndPolicy.seconds) || 0, windowRemaining) : 0
          if (fade > 0) {
            gain.gain.setValueAtTime(baseGain, Math.max(startAt, startAt + (remaining - fade)))
            gain.gain.linearRampToValueAtTime(0, startAt + remaining)
          }
          source.connect(gain).connect(offline.destination)
          source.start(startAt, offset, remaining)
          if (!period) break
        }
      }
      return await offline.startRendering()
    }

    function stopAudio() {
      for (const voice of audioSources) {
        audioSources.delete(voice)
        try { voice.source.onended = null; voice.source.stop() } catch {}
        try { voice.source.disconnect() } catch {}
        try { voice.gain.disconnect() } catch {}
      }
    }
    function selectAudioChoices(cues, reroll = false) {
      return cues.map(cue => {
        const choices = cue.choices
        if (!Array.isArray(choices) || choices.length < 2) return cue
        const key = `${cue.id || cue.mediaId}:${cue.mediaId}`
        let selectedIndex = audioChoiceSelections.get(key)
        const previousIndex = selectedIndex
        if (reroll || !Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= choices.length) {
          if (reroll && Number.isInteger(previousIndex) && previousIndex >= 0 && previousIndex < choices.length) {
            // Pick uniformly from every choice except the one used last time.
            selectedIndex = Math.floor(Math.random() * (choices.length - 1))
            if (selectedIndex >= previousIndex) selectedIndex++
          } else {
            selectedIndex = Math.floor(Math.random() * choices.length)
          }
          audioChoiceSelections.set(key, selectedIndex)
        }
        const { choices: _choices, ...baseCue } = cue
        const choice = choices[selectedIndex]
        return {
          ...baseCue,
          offsetSeconds: choice.offsetSeconds,
          sourceWindowSeconds: choice.durationSeconds
        }
      })
    }

    function playAudioFrom(time, cues = audioCues, rerollChoices = false) {
      stopAudio()
      if (!audio || audio.state === 'closed') return
      for (const cue of selectAudioChoices(cues, rerollChoices)) {
        const cueLanguage = cue.mediaId.split(':')[1] === 'KR'
          ? 'KR'
          : cue.mediaId.split(':')[1] === 'JP'
            ? (options.audioLanguage || 'JP')
            : 'default'
        const bufferKey = activeAudioRecord
          ? `${activeAudioRecord.id}:${cueLanguage}:${cue.mediaId}`
          : cue.mediaId
        const buffer = audioBuffers.get(bufferKey)
        if (!buffer) continue
        const period = Number(cue.repeatEverySeconds) > 0 ? Number(cue.repeatEverySeconds) : 0
        const first = period ? Math.max(0, Math.floor((time - cue.start) / period)) : 0
        const countLimit = duration == null ? 128 : Math.min(512, Math.ceil(Math.max(0, duration - cue.start) / (period || Math.max(1, duration + 1))) + 1)
        for (let occurrence = first; occurrence < countLimit; occurrence++) {
          const cueStart = cue.start + occurrence * period
          const windowSeconds = cue.sourceWindowSeconds || buffer.duration
          const cueEnd = cueStart + windowSeconds
          if (cueEnd <= time) continue
          const elapsed = Math.max(0, time - cueStart)
          const offset = Math.max(0, cue.offsetSeconds || 0) + elapsed
          if (offset >= buffer.duration) continue
          const source = audio.createBufferSource(), gain = audio.createGain()
          source.buffer = buffer
          source.playbackRate.value = speed
          const startAt = audio.currentTime + Math.max(0, cueStart - time) / speed
          const windowRemaining = Math.min(buffer.duration - offset, cueEnd - Math.max(time, cueStart))
          const endMode = cue.clipEndPolicy?.mode || 'stop'
          const remaining = endMode === 'let-finish' ? buffer.duration - offset : windowRemaining
          const fade = endMode === 'fade' ? Math.min(Number(cue.clipEndPolicy.seconds) || 0, windowRemaining) : 0
          gain.gain.setValueAtTime(clamp((cue.gain ?? 1) * volume, 0, 2), startAt)
          if (fade > 0) {
            gain.gain.setValueAtTime(clamp((cue.gain ?? 1) * volume, 0, 2), Math.max(startAt, startAt + (remaining - fade) / speed))
            gain.gain.linearRampToValueAtTime(0, startAt + remaining / speed)
          }
          source.connect(gain).connect(audio.destination)
          source.start(startAt, offset, remaining)
          const voice = { source, gain, baseGain: clamp((cue.gain ?? 1), 0, 2) }
          audioSources.add(voice)
          source.onended = () => audioSources.delete(voice)
          if (!period) break
        }
      }
    }

    // Layer previews receive only cues attached to that exact Spine animation
    // at its own timeline position. Stage-wide routing incorrectly leaked audio
    // into idle and neighboring motion layers.
    const animationAudioCues = new Map()
    for (const track of scene.timeline?.spineTracks || []) {
      for (const clip of track.clips || []) {
        const key = `${track.targetComponentId}:${clip.animation}`
        const matchingCues = audioCues.filter(cue => Math.abs(Number(cue.start) - Number(clip.start)) < 0.02)
        if (!matchingCues.length) continue
        const origin = Math.min(...matchingCues.map(cue => Number(cue.start) || 0))
        animationAudioCues.set(key, matchingCues.map(cue => ({
          ...cue,
          start: Math.max(0, (Number(cue.start) || 0) - origin)
        })))
      }
    }

    function evaluateActivation(time) {
      for (const track of scene.timeline?.activationTracks || []) {
        const node = nodes.get(track.targetNodeId)
        if (!node) continue
        const ranges = track.ranges || []
        const activeRange = ranges.some(range => time >= range.start && time < range.start + range.duration)
        const ended = ranges.length > 0 && ranges.every(range => time >= range.start + range.duration)
        // Activation clips are inactive before their first range and between ranges.
        // Without this branch, initially-active nodes (such as CutScene003801's
        // second background plate) remain visible before their scheduled entrance.
        if (activeRange) node.raw.active = true
        else if (ended && track.postPlaybackState === 'active') node.raw.active = true
        else if (ended && track.postPlaybackState === 'inactive') node.raw.active = false
        else if (ended && track.postPlaybackState === 'restore') node.raw.active = node.initialActive
        else node.raw.active = false
      }
    }

    // A standalone Fated Guest animation is rendered over the scene state at
    // its source Stage clip, not at the animation's local playback time (which
    // starts at zero). Reapplying timeline properties at currentTime here would
    // reset Stage visibility, opacity and layout and can produce a blank export.
    function applyAnimationOverrideSceneState() {
      const override = animationOverride
      if (!override) return false
      applyProperties(override.sceneTime)
      evaluateActivation(override.sceneTime)
      for (const entry of override.entries) {
        entry.animationEntry.trackTime = currentTime
        if (entry.baseEntry) entry.baseEntry.trackTime = currentTime
        entry.item.display.update(0)
        applyHiddenLayers(entry.item)
      }
      return true
    }

    for (const record of nodes.values()) record.initialActive = record.raw.active !== false
    for (const item of rendered) item.initialEnabled = item.component.enabled !== false

    function evaluateSpine(time) {
      for (const [trackPosition, track] of (scene.timeline?.spineTracks || []).entries()) {
        const trackKey = `${track.targetComponentId}:${Number.isInteger(track.trackIndex) ? track.trackIndex : trackPosition}`;
        const item = componentMap.get(track.targetComponentId)
        if (!item) continue
        const spine = item.display
        const clips = track.clips || []
        const clip = clips.find(c => time >= c.start && time < c.start + c.duration)
        const ended = !clip ? [...clips].reverse().find(c => time >= c.start + c.duration && (c.end?.mode !== 'continue' || c.holdPrevious)) : null
        const continuing = !clip ? [...clips].reverse().find(c => time >= c.start + c.duration && c.end?.mode === 'continue') : null
        const selected = clip || ended || continuing
        const frozen = ended && (ended.end?.mode === 'freeze' || ended.holdPrevious) ? ended : null
        const mixingOut = ended?.end?.mode === 'mix-out' && !ended.holdPrevious ? ended : null
        const signature = selected ? (mixingOut ? selected.id + ':mix-out' : selected.id) : ''
        const previous = activeClip.get(trackKey)
        const previousData = activeClipData.get(trackKey)
        if (signature !== previous) {
          const mixMode = selected?.mix?.mode
          const mixSeconds = Number(selected?.mix?.seconds)
          const shouldMix = !!(selected && previousData && previousData.id !== selected.id &&
            mixMode === 'explicit' && Number.isFinite(mixSeconds) && mixSeconds > 0)
          if (shouldMix) {
            spine.state.data.setMix(previousData.animation, selected.animation, mixSeconds)
          } else {
            spine.state.clearTrack(track.trackIndex)
            // Reset the skeleton when no clip-to-clip blend was requested.
            spine.skeleton.setToSetupPose()
            applySelectedSkin(item, item.component.skin)
            spine.skeleton.setSlotsToSetupPose()
          }
          if (selected?.skin || skinOverrides.has(item.component.id)) {
            applySelectedSkin(item, selected?.skin || item.component.skin)
            spine.skeleton.setSlotsToSetupPose()
          }
          if (selected) {
            const entry = spine.state.setAnimation(track.trackIndex, selected.animation, !!selected.loop)
            entry.trackTime = Math.max(0, Math.min(selected.duration, time - selected.start) * (selected.speed || 1) + (selected.clipIn || 0))
            entry.alpha = selected.alpha ?? 1
            entry.timeScale = Number.isFinite(Number(selected.speed)) ? Number(selected.speed) : 1
            if (selected.thresholds) {
              entry.mixAttachmentThreshold = selected.thresholds.attachment ?? 0
              entry.eventThreshold = selected.thresholds.event ?? 0
              entry.mixDrawOrderThreshold = selected.thresholds.drawOrder ?? 0
            }
            if (shouldMix && Number.isFinite(mixSeconds)) entry.mixTime = Math.min(mixSeconds, Math.max(0, time - selected.start))
            if (frozen) { entry.trackTime = Math.max(0, frozen.duration * (frozen.speed || 1) + (frozen.clipIn || 0)); entry.timeScale = 0 }
            if (mixingOut) spine.state.setEmptyAnimation(track.trackIndex, Math.max(0, mixingOut.end.seconds || 0))
          }
          activeClip.set(trackKey, signature)
          activeClipData.set(trackKey, selected || null)
        }
      }
    }

    function seek(time) {
      if (animationOverride) {
        currentTime = clamp(time, 0, duration ?? Math.max(time, 0))
        stopAudio()
        if (playing) {
          playAudioFrom(currentTime, animationOverride.audioCues)
          const selectionToken = audioSelectionToken
          if (activeAudioRecord) void loadIndexedAudioRecord(activeAudioRecord).then(() => {
            if (!disposed && playing && selectionToken === audioSelectionToken) {
              playAudioFrom(currentTime, animationOverride.audioCues)
            }
          })
        }
        for (const entry of animationOverride.entries) {
          entry.animationEntry.trackTime = currentTime
          if (entry.baseEntry) entry.baseEntry.trackTime = currentTime
          entry.item.display.update(0)
          applyHiddenLayers(entry.item)
        }
        updateLayout()
        app.render()
        options.onTime?.(currentTime)
        return
      }
      currentTime = clamp(time, 0, duration ?? Math.max(time, 0))
      stopAudio()
      resetSpines()
      applyProperties(currentTime)
      evaluateActivation(currentTime)
      evaluateSpine(currentTime)
      for (const item of rendered) if (item.component.kind === 'spine') {
        item.display.update(0)
        applyHiddenLayers(item)
      }
      updateLayout()
      if (playing) playAudioFrom(currentTime)
      app.render()
      options.onTime?.(currentTime)
    }

    function tick() {
      if (disposed) return
      if (exportCaptureActive) { frame = requestAnimationFrame(tick); return }
      const now = performance.now()
      const delta = last ? Math.min(.1, (now - last) / 1000) * speed : 0
      last = now
      if (playing) {
        const previous = currentTime
        currentTime += delta
        if (duration != null && currentTime >= duration) {
          if (looping && duration > 0) currentTime %= duration
          else { currentTime = duration; playing = false; stopAudio() }
        }
        if (currentTime < previous) {
          if (animationOverride) playAudioFrom(0, animationOverride.audioCues, true)
          else { resetSpines(); playAudioFrom(0, audioCues, true) }
        }
        if (animationOverride) {
          for (const entry of animationOverride.entries) {
            entry.item.display.update(delta)
            applyHiddenLayers(entry.item)
          }
        } else {
          applyProperties(currentTime)
          evaluateActivation(currentTime)
          evaluateSpine(currentTime)
        }
        for (const item of rendered) if (!animationOverride && item.component.kind === 'spine' && item.display.visible) {
          item.display.update(delta)
          applyHiddenLayers(item)
        }
        updateLayout()
        options.onTime?.(currentTime)
        if (!playing) options.onState?.({ time: currentTime, playing })
      } else if (delta > 0) {
        // Clips marked pauseWithScene=false keep animating while the scene timeline is paused.
        const independent = new Set()
        for (const [trackPosition, track] of (scene.timeline?.spineTracks || []).entries()) {
          const trackKey = `${track.targetComponentId}:${Number.isInteger(track.trackIndex) ? track.trackIndex : trackPosition}`
          const clip = activeClipData.get(trackKey)
          if (!clip || clip.pauseWithScene !== false) continue
          const item = componentMap.get(track.targetComponentId)
          if (item?.display?.visible) independent.add(item.display)
        }
        for (const display of independent) display.update(delta)
      }
      if (layerPickMode && hoverPointer) updateLayerHover()
      app.render()
      if (!disposed) frame = requestAnimationFrame(tick)
    }

    // Initialize every timeline-driven node and Spine track at t=0 before
    // the first visible frame. Merely laying out the scene leaves activation
    // and Spine tracks in their authored setup state.
    seek(0)
    const resize = () => {
      if (disposed) return
      app.renderer.resize(Math.max(1, runtimeHost.clientWidth), Math.max(1, runtimeHost.clientHeight))
      refreshActiveLayouts()
      if (animationOverride) applyAnimationOverrideSceneState()
      else applyProperties(currentTime)
      updateLayout()
      app.render()
    }
    if (typeof ResizeObserver !== 'undefined') { observer = new ResizeObserver(resize); observer.observe(runtimeHost) }
    else window.addEventListener('resize', resize)
    frame = requestAnimationFrame(tick)

    const api = {
      mount(targetHost) {
        if (disposed || !targetHost) return
        observer?.disconnect()
        runtimeHost = targetHost
        runtimeHost.replaceChildren(app.view)
        observer?.observe(runtimeHost)
        resize()
      },
      beginExportCapture({ width, height, useCurrentCamera = false } = {}) {
        if (disposed) throw new Error('The scene renderer has been disposed.')
        if (exportCaptureActive) throw new Error('An export capture is already active.')
        const renderer = app.renderer
        const outputWidth = Math.round(Number(width) || renderer.width)
        const outputHeight = Math.round(Number(height) || renderer.height)
        if (!Number.isInteger(outputWidth) || !Number.isInteger(outputHeight) ||
            outputWidth < 1 || outputHeight < 1 || outputWidth > 12000 || outputHeight > 12000 ||
            outputWidth * outputHeight > 40000000) {
          throw new Error('Animation resolution must not exceed 12000 px per side or 40 megapixels.')
        }
        const gl = renderer.gl
        const viewportLimit = gl.getParameter(gl.MAX_VIEWPORT_DIMS)
        const limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), viewportLimit[0], viewportLimit[1])
        if (outputWidth > limit || outputHeight > limit) throw new Error(`This device supports exports up to ${limit} pixels per side.`)
        const previousOrientation = activeLayoutOrientation ||
          (renderer.width >= renderer.height ? 'landscape' : 'portrait')
        const captureOrientation = outputWidth === outputHeight ? previousOrientation :
          outputWidth > outputHeight ? 'landscape' : 'portrait'
        const previous = { width: renderer.width, height: renderer.height, resolution: renderer.resolution, zoom, panX, panY, orientation: previousOrientation, visibility: app.view.style.visibility }
        exportCaptureActive = true
        try {
          app.view.style.visibility = 'hidden'
          renderer.resolution = 1
          renderer.resize(outputWidth, outputHeight)
          refreshActiveLayouts(captureOrientation)
          if (animationOverride) applyAnimationOverrideSceneState()
          else {
            applyProperties(currentTime)
            evaluateActivation(currentTime)
            evaluateSpine(currentTime)
            for (const item of rendered) if (item.component.kind === 'spine') {
              item.display.update(0)
              applyHiddenLayers(item)
            }
          }
          updateLayout()
          if (!useCurrentCamera) { zoom = 1; panX = 0; panY = 0 }
          updateCamera()
          app.render()
        } catch (error) {
          renderer.resolution = previous.resolution
          renderer.resize(previous.width, previous.height)
          zoom = previous.zoom; panX = previous.panX; panY = previous.panY
          refreshActiveLayouts(previous.orientation)
          if (animationOverride) applyAnimationOverrideSceneState()
          else applyProperties(currentTime)
          updateLayout(); updateCamera(); app.render()
          app.view.style.visibility = previous.visibility
          exportCaptureActive = false
          throw error
        }
        let ended = false
        return {
          canvas: app.view,
          render(time) {
            if (ended || disposed) throw new Error('The export capture session is no longer active.')
            seek(time)
            return app.view
          },
          dispose() {
            if (ended) return
            ended = true
            if (!disposed) {
              renderer.resolution = previous.resolution
              renderer.resize(previous.width, previous.height)
              zoom = previous.zoom; panX = previous.panX; panY = previous.panY
              refreshActiveLayouts(previous.orientation)
              if (animationOverride) applyAnimationOverrideSceneState()
              else applyProperties(currentTime)
              updateLayout(); updateCamera(); app.render()
              app.view.style.visibility = previous.visibility
            }
            exportCaptureActive = false
          }
        }
      },
      captureCanvas({ width, height, useCurrentCamera = false } = {}) {
        if (disposed) throw new Error('The scene renderer has been disposed.')
        const renderer = app.renderer
        const extract = renderer.extract
        if (!extract?.canvas) throw new Error('PixiJS canvas extraction is unavailable.')
        const outputWidth = Math.round(Number(width) || renderer.width)
        const outputHeight = Math.round(Number(height) || renderer.height)
        if (!Number.isInteger(outputWidth) || !Number.isInteger(outputHeight) ||
            outputWidth < 1 || outputHeight < 1 || outputWidth > 12000 || outputHeight > 12000 ||
            outputWidth * outputHeight > 40000000) {
          throw new Error('Screenshot resolution must not exceed 12000 px per side or 40 megapixels.')
        }
        const previousOrientation = activeLayoutOrientation ||
          (renderer.width >= renderer.height ? 'landscape' : 'portrait')
        const captureOrientation = outputWidth === outputHeight
          ? previousOrientation
          : outputWidth > outputHeight ? 'landscape' : 'portrait'
        const previous = { width: renderer.width, height: renderer.height, zoom, panX, panY, orientation: previousOrientation }
        let target
        try {
          renderer.resize(outputWidth, outputHeight)
          refreshActiveLayouts(captureOrientation)
          if (animationOverride) {
            applyAnimationOverrideSceneState()
          } else {
            applyProperties(currentTime)
            evaluateActivation(currentTime)
            evaluateSpine(currentTime)
            for (const item of rendered) if (item.component.kind === 'spine') {
              item.display.update(0)
              applyHiddenLayers(item)
            }
          }
          updateLayout()
          if (!useCurrentCamera) { zoom = 1; panX = 0; panY = 0 }
          updateCamera()
          target = PIXI.RenderTexture.create({ width: outputWidth, height: outputHeight, resolution: 1 })
          renderer.render(app.stage, { renderTexture: target, clear: true })
          const pixels = extract.pixels?.(target)
          if (pixels) {
            let hasVisiblePixel = false
            for (let i = 3; i < pixels.length; i += 4) {
              if (pixels[i] > 0) { hasVisiblePixel = true; break }
            }
            if (!hasVisiblePixel) {
              throw new Error('Screenshot capture produced an empty frame. The selected Fated Guest scene or animation has no visible rendered content.')
            }
          }
          const canvas = extract.canvas(target)
          if (!(canvas instanceof HTMLCanvasElement) || !canvas.width || !canvas.height) {
            throw new Error('PixiJS could not create the screenshot image.')
          }
          return canvas
        } finally {
          target?.destroy(true)
          renderer.resize(previous.width, previous.height)
          zoom = previous.zoom; panX = previous.panX; panY = previous.panY
          refreshActiveLayouts(previous.orientation)
          if (animationOverride) applyAnimationOverrideSceneState()
          else applyProperties(currentTime)
          updateLayout()
          updateCamera()
          app.render()
        }
      },
      createExportAudioBuffer,
      get time() { return currentTime },
      get duration() { return duration ?? 0 },
      get playing() { return playing },
      get missing() { return missing.slice() },
      get animations() {
        return rendered.filter(item => item.component.kind === 'spine').flatMap(item =>
          (item.display.skeleton?.data?.animations || []).filter(animation => String(animation.name).toLowerCase() !== 'complete').map(animation => ({
            name: animation.name,
            componentId: item.component.id,
            duration: animation.duration
          }))
        )
      },
      playAnimation(name, componentIds, idleNames = {}, stageIdleNames = {}, animationNames = {}) {
        if (disposed) throw new Error('Fated Guest player has been disposed.')
        const targets = (Array.isArray(componentIds) ? componentIds : [componentIds])
          .map(componentId => ({ componentId, item: componentMap.get(componentId), animationName: animationNames?.[componentId] || name }))
          .filter(target => target.item?.component.kind === 'spine' && target.item.display.skeleton.data.findAnimation(target.animationName))
        if (!targets.length) throw new Error(`Fated Guest animation is missing: ${name}`)
        stopAudio()
        resetSpines()

        const stageClips = targets.flatMap(({ componentId, animationName }) => {
          const stageIdleName = stageIdleNames?.[componentId] || ''
          const clips = (scene.timeline?.spineTracks || [])
            .filter(track => track.targetComponentId === componentId)
            .flatMap(track => track.clips || [])
          return clips.filter(clip => clip.animation === animationName || (stageIdleName && clip.animation === stageIdleName))
        })
        const stageTime = Number(stageClips[0]?.start) || 0
        applyProperties(stageTime)
        evaluateActivation(stageTime)
        evaluateSpine(stageTime)

        const entries = targets.map(({ componentId, item, animationName }) => {
          const skeleton = item.display.skeleton
          const idleName = idleNames?.[componentId] || ''
          const idle = idleName ? skeleton.data.findAnimation(idleName) : null
          item.display.state.clearTracks()
          skeleton.setToSetupPose()
          applySelectedSkin(item, item.component.skin)
          skeleton.setSlotsToSetupPose()
          if (idle) {
            item.display.state.setAnimation(0, idleName, true)
            const baseEntry = item.display.state.getCurrent(0)
            const animationEntry = item.display.state.setAnimation(1, animationName, true)
            return { item, animationEntry, baseEntry, animation: skeleton.data.findAnimation(animationName) }
          }
          const animationEntry = item.display.state.setAnimation(0, animationName, true)
          return { item, animationEntry, baseEntry: null, animation: skeleton.data.findAnimation(animationName) }
        })
        const normalizedAnimationName = String(name).replace(/_v[23]$/i, '')
        const indexedAudioRecord = indexedAudioByAnimation.get(normalizedAnimationName)
        // Older Fated Guest indexes keep the audio files on the Complete record,
        // while per-animation records provide cue timing only.
        const audioSourceRecord = indexedAudioRecord?.audio?.length ? indexedAudioRecord : completeAudioRecord
        const layerAudioCues = indexedAudioRecord?.audioCues?.length
          ? indexedAudioRecord.audioCues
          : [...new Map(targets.flatMap(({ componentId, animationName }) =>
              animationAudioCues.get(`${componentId}:${animationName}`) || []
            ).map(cue => [`${cue.mediaId}:${cue.start}`, cue])).values()]
        activeAudioRecord = audioSourceRecord || null
        activeAudioCues = layerAudioCues
        // Choose at animation-source creation, then keep the take stable while
        // seeking or pausing. A later source selection rerolls against this one.
        selectAudioChoices(layerAudioCues, true)
        audioBuffers.clear()
        audioLanguageResumePlayback = false
        const selectionToken = ++audioSelectionToken
        const audioLoad = audioSourceRecord ? loadIndexedAudioRecord(audioSourceRecord) : Promise.resolve()
        audioLoad.then(() => {
          if (!disposed && playing && selectionToken === audioSelectionToken) playAudioFrom(currentTime, layerAudioCues)
        })
        animationOverride = { entries, name, componentIds: targets.map(target => target.componentId), audioCues: layerAudioCues, audioLoad, sceneTime: stageTime }
        duration = Math.max(0.001, ...entries.map(entry => Number(entry.animation.duration) || 0.001))
        currentTime = 0
        playing = false
        for (const entry of entries) {
          entry.item.display.update(0)
          applyHiddenLayers(entry.item)
        }
        updateLayout()
        app.render()
        options.onTime?.(0)
        options.onState?.({ time: 0, playing })
        return duration
      },
      resetToTimeline() {
        if (disposed) return
        playing = false
        audioLanguageResumePlayback = false
        ++audioSelectionToken
        stopAudio()
        animationOverride = null
        activeAudioRecord = completeAudioRecord
        activeAudioCues = audioCues
        selectAudioChoices(audioCues, true)
        audioBuffers.clear()
        duration = timelineDuration
        seek(0)
        options.onState?.({ time: currentTime, playing })
      },
      async play(rerollChoices = false) {
        if (disposed) return
        const selectionToken = ++audioSelectionToken
        stopAudio()
        const cues = animationOverride ? animationOverride.audioCues : audioCues
        const record = animationOverride ? activeAudioRecord : completeAudioRecord
        // Expose the pending play intent immediately. pause() invalidates the
        // token below, preventing a late audio load from restarting playback.
        options.onState?.({ time: currentTime, playing: true })
        // Resume immediately from the user gesture, but do not advance a short
        // animation until its selected audio buffers are ready. Otherwise a
        // slow request can finish after the cue window has already elapsed.
        const resumeAudio = audio?.state === 'suspended' ? audio.resume() : Promise.resolve()
        const loadAudio = record ? loadIndexedAudioRecord(record) : Promise.resolve()
        await Promise.all([resumeAudio, loadAudio])
        if (disposed || selectionToken !== audioSelectionToken) return
        if (duration != null && currentTime >= duration) {
          seek(0)
          rerollChoices = true
        }
        audioLanguageResumePlayback = false
        playing = true
        last = performance.now()
        playAudioFrom(currentTime, cues, rerollChoices)
        options.onState?.({ time: currentTime, playing })
      },
      async setAudioLanguage(language) {
        if (disposed || !['JP', 'KR', 'JP_R18'].includes(language) || language === options.audioLanguage) return
        options.audioLanguage = language
        const selectionToken = ++audioSelectionToken
        audioLanguageResumePlayback = audioLanguageResumePlayback || playing
        playing = false
        stopAudio()
        options.onState?.({ time: currentTime, playing })
        audioBuffers.clear()
        const record = activeAudioRecord
        if (record) await loadIndexedAudioRecord(record)
        if (!disposed && selectionToken === audioSelectionToken) {
          const resumePlayback = audioLanguageResumePlayback
          audioLanguageResumePlayback = false
          if (resumePlayback) {
            playing = true
            last = performance.now()
            playAudioFrom(currentTime, activeAudioCues)
          }
          options.onState?.({ time: currentTime, playing })
        }
      },
      pause() { playing = false; audioLanguageResumePlayback = false; ++audioSelectionToken; stopAudio(); options.onState?.({ time: currentTime, playing }) },
      replay() { api.pause(); seek(0); return api.play(true) },
      seek,
      setSpeed(v) { speed = clamp(Number(v) || 1, .25, 2); for (const voice of audioSources) voice.source.playbackRate.value = speed },
      setLoop(v) { looping = !!v },
      setVolume(v) { volume = clamp(Number(v) || 0, 0, 1); for (const voice of audioSources) voice.gain.gain.value = clamp(voice.baseGain * volume, 0, 2) },
      zoomBy(v) { zoom = clamp(zoom * v, .25, 4); updateCamera() },
      resetView() { zoom = 1; panX = 0; panY = 0; updateCamera() },
      getExportCameraTransform() {
        const width = app.renderer.width
        const height = app.renderer.height
        const scale = 1 / zoom
        return {
          scale,
          pixelRatio: app.renderer.resolution || 1,
          translateX: (1 - scale) * width / 2 - panX * scale,
          translateY: (1 - scale) * height / 2 - panY * scale,
        }
      },
      get layers() { return getLayerNames() },
      get skins() {
        return rendered.filter(item => item.component.kind === 'spine').map(item => {
          const names = (item.display.skeleton?.data?.skins || []).map(skin => skin?.name).filter(Boolean)
          return {
            componentId: item.component.id,
            label: item.component.name || item.node?.raw?.name || item.component.id,
            skins: names,
            selected: skinOverrides.get(item.component.id) || item.display.skeleton?.skin?.name || item.component.skin || names[0] || ''
          }
        })
      },
      setSkin(componentId, skinName) {
        if (disposed) return false
        const item = componentMap.get(componentId)
        const skeleton = item?.display?.skeleton
        const name = String(skinName || '')
        if (!skeleton || !(skeleton.data?.skins || []).some(skin => skin?.name === name)) return false
        skinOverrides.set(componentId, name)
        skeleton.setSkinByName(name)
        skeleton.setSlotsToSetupPose()
        item.display.state?.apply?.(skeleton)
        item.display.update(0)
        applyHiddenLayers(item)
        app.render()
        return true
      },
      setLayerPickMode(enabled) { layerPickMode = !!enabled; layerPickPointer = null; drag = null; app.view.style.cursor = layerPickMode ? 'default' : ''; if (!layerPickMode) { hoverPointer = null; clearLayerHover() } },
      setLayerVisible(name, visible) {
        if (visible) hiddenLayers.delete(name)
        else hiddenLayers.add(name)
        for (const item of rendered) if (item.component.kind === 'spine') {
          if (visible) restoreSpinePose(item)
          else item.display.update(0)
          applyHiddenLayers(item)
        }
        app.render()
      },
      setLayerVisibilitySnapshot(snapshot, names = []) {
        hiddenLayers.clear()
        for (const name of names) if (snapshot[name] === false) hiddenLayers.add(name)
        for (const item of rendered) if (item.component.kind === 'spine') {
          restoreSpinePose(item)
          applyHiddenLayers(item)
        }
        app.render()
      },
      setAllLayersVisible(visible, names = []) {
        for (const name of names) {
          if (visible) hiddenLayers.delete(name)
          else hiddenLayers.add(name)
        }
        for (const item of rendered) if (item.component.kind === 'spine') {
          if (visible) restoreSpinePose(item)
          else item.display.update(0)
          applyHiddenLayers(item)
        }
        app.render()
      },
      dispose() {
        if (disposed) return
        disposed = true; playing = false; cancelAnimationFrame(frame); observer?.disconnect()
        window.removeEventListener('resize', resize); stopAudio()
        app.view.removeEventListener('wheel', onWheel)
        app.view.removeEventListener('pointerdown', onPointerDown)
        app.view.removeEventListener('pointermove', onPointerMove)
        app.view.removeEventListener('pointerup', onPointerUp)
        app.view.removeEventListener('pointercancel', onPointerUp)
        app.view.removeEventListener('pointerleave', onPointerLeave)
        app.view.removeEventListener('contextmenu', onContextMenu)
        clearLayerHover()
        for (const item of rendered) { try { item.display.destroy({ children: true }) } catch {} }
        for (const atlas of spineAtlases) { try { atlas.dispose() } catch {} }
        for (const texture of spineBaseTextures) { try { texture.destroy() } catch {} }
        app.destroy(true, { children: true, texture: false, textureSource: false })
        audio?.close().catch(() => {})
        runtimeHost.replaceChildren()
      }
    }
    return api
  } catch (error) {
    for (const item of rendered) { try { item.display.destroy({ children: true }) } catch {} }
    for (const atlas of spineAtlases) { try { atlas.dispose() } catch {} }
    for (const texture of spineBaseTextures) { try { texture.destroy() } catch {} }
    app.destroy(true, { children: true, texture: false, textureSource: false })
    audio?.close().catch(() => {})
    throw error
  }
}
