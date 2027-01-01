<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { Play, Pause, RotateCcw, ChevronLeft, ChevronRight, Volume2, VolumeX, Camera, Settings2, Download, Minimize2, Expand, Palette } from 'lucide-vue-next'
import { createNativeFullUltimateRuntime } from '../src/animation-runtime/full-ultimate-runtime.js'
import { createNativeFatedGuestRuntime } from '../src/animation-runtime/fated-guest-runtime.js'
import { resolvePublicFinalUrl } from '../src/utils/public-final-url.js'
import { exportRenderedAnimation } from '../src/utils/animation-export.js'

const props = defineProps({ characterId: { type: String, default: '' }, cutsceneId: { type: String, default: '' }, sceneId: { type: String, default: '' }, scenePath: { type: String, default: '' }, sceneDocumentId: { type: String, default: '' }, sceneLabel: { type: String, default: '' }, versionScenePaths: { type: Object, default: () => ({}) }, assetBaseUrl: { type: String, default: '' }, supportsAnimationVersions: { type: Boolean, default: false }, animationVersion: { type: String, default: 'uncensored' }, initialAudioLanguage: { type: String, default: 'JP' }, volume: { type: Number, default: 1 }, fatedGuestMode: { type: Boolean, default: false }, fatedGuestAnimation: { type: Object, default: null }, animationNavigationEnabled: { type: Boolean, default: false }, previousAnimationAvailable: { type: Boolean, default: false }, nextAnimationAvailable: { type: Boolean, default: false }, layerPickMode: { type: Boolean, default: false } })
const emit = defineEmits(['layers', 'animations', 'audio-language', 'zoom', 'pick-layer', 'screenshot-request', 'export-request', 'export-progress', 'volume-change', 'mute-toggle', 'previous-animation', 'next-animation', 'loading', 'loading-progress', 'ready', 'error'])
const catalog = ref([])
const selectedId = ref('')
const scene = ref(null)
const runtime = ref(null)
const canvasHost = ref(null)
const loading = ref(true)
const error = ref('')
const status = ref('')
const currentTime = ref(0)
const duration = ref(0)
const timelineHoverProgress = ref(0)
let seekingTimeline = false
let fatedGuestInitialAnimationApplied = false
const playing = ref(false)
const speed = ref(1)
const looping = ref(true)
const audioMenuOpen = ref(false)
const volumeSliderOpen = ref(false)
const audioLanguage = ref(['JP', 'KR', 'JP_R18'].includes(props.initialAudioLanguage) ? props.initialAudioLanguage : 'JP')
const animationVersion = ref(props.animationVersion)
const cameraMenuOpen = ref(false)
const exportMenuOpen = ref(false)
const transparentScreenshot = ref(false)
const useCurrentCameraForExport = ref(false)
const isFullscreen = ref(false)
const isScreenshotting = ref(false)
const playbackSpeeds = [0.5, 1, 1.5, 2]
const missing = ref([])
const availableSkins = ref([])
const skinMenuOpen = ref(false)
const hoveredLayer = ref(null)
function updateHoveredLayer(value) {
  const next = value || null
  const previous = hoveredLayer.value
  if (next && previous && next.name === previous.name && next.x === previous.x && next.y === previous.y) return
  hoveredLayer.value = next
}
const pendingAnimationVersion = ref('')
const switchingVersion = ref(false)
const missingDetails = computed(() => missing.value.map(item => `${item.type}: ${item.src || item.id || 'unknown'}${item.error ? ` — ${item.error}` : ''}`).join('\n'))
const selected = computed(() => catalog.value.find(item => item.id === selectedId.value))
const hasVoiceAudio = computed(() => Object.values(scene.value?.media || {}).some(media => media.kind === 'audio' && media.role === 'voice'))
let catalogBase = ''
let runtimeOperationToken = 0
let componentDisposed = false
const fatedGuestAudioIndexCache = new Map()

function loadFatedGuestAudioIndex(path) {
  if (!fatedGuestAudioIndexCache.has(path)) {
    const request = readJson(path).catch(error => {
      fatedGuestAudioIndexCache.delete(path)
      throw error
    })
    fatedGuestAudioIndexCache.set(path, request)
  }
  return fatedGuestAudioIndexCache.get(path)
}

async function readJson(path, base = catalogBase) {
  const url = new URL(resolvePublicFinalUrl(path, base))
  const response = await fetch(url.href)
  if (!response.ok) {
    if (response.status === 404) throw new Error(`Required Full Ultimate data file is missing: ${path}`)
    throw new Error(`Could not load ${path} (HTTP ${response.status}).`)
  }

  const body = await response.text()
  if (/^\s*</.test(body) || /text\/html/i.test(response.headers.get('content-type') || '')) {
    throw new Error(`The server returned an HTML page instead of JSON for ${path}. The Full Ultimate data package is not installed at this path.`)
  }

  try {
    return JSON.parse(body)
  } catch {
    throw new Error(`The Full Ultimate data file contains invalid JSON: ${path}`)
  }
}

function sceneFileForVersion(version = animationVersion.value) {
  if (props.fatedGuestMode) return props.scenePath
  if (props.versionScenePaths?.[version]) return props.versionScenePaths[version]
  if (!props.supportsAnimationVersions) return props.scenePath || `${props.characterId}/cutscene/cutscene${props.sceneId || props.characterId}.json`
  const sceneKey = props.sceneId || props.characterId
  const sceneRoot = (props.scenePath || `${props.characterId}/cutscene/cutscene${sceneKey}.json`).replace(/\/cutscene\/[^/]+$/, '')
  return `${sceneRoot}/cutscene/versions/${version}/cutscene${sceneKey}.json`
}

function validateScene(loadedScene, sceneId) {
  const nativeFormat = [1, 2].includes(loadedScene?.schemaVersion) &&
    loadedScene?.timeline && Array.isArray(loadedScene.nodes) &&
    loadedScene.nodes.some(node => Array.isArray(node.components))
  if (!nativeFormat || loadedScene.id !== `${sceneId}:cutscene:prototype`) {
    throw new Error(`${sceneId} scene JSON is missing or has an unexpected schema.`)
  }

}

async function createRuntimeForScene(loadedScene, time = 0, resumePlayback = true, runtimeHost = canvasHost.value, deferMount = false) {
  await new Promise(resolve => requestAnimationFrame(resolve))
  const createRuntime = props.fatedGuestMode ? createNativeFatedGuestRuntime : createNativeFullUltimateRuntime
  let audioIndex = null
  let audioIndexBaseUrl = ''
  if (props.fatedGuestMode) {
    const audioIndexPath = props.scenePath.replace(
      /\/versions\/(?:original|one-store|uncensored)\/[^/]+$/,
      '/versions/assets/audio/audio-index.json'
    )
    audioIndex = await loadFatedGuestAudioIndex(audioIndexPath)
    audioIndexBaseUrl = audioIndexPath.replace(/audio-index\.json$/, '')
  }
  const createdRuntime = await createRuntime(runtimeHost, loadedScene, {
    baseUrl: catalogBase,
    audioEnabled: true,
    audioLanguage: audioLanguage.value,
    audioIndex,
    audioVersion: animationVersion.value,
    audioIndexBaseUrl,
    onZoom: value => emit('zoom', Math.round(value * 100)),
    onLayerPick: name => emit('pick-layer', name),
    onLayerHover: updateHoveredLayer,
    onTime: value => { currentTime.value = value },
    onState: value => { playing.value = value.playing },
    onProgress: value => emit('loading-progress', Math.max(0, Math.min(1, Number(value) || 0))),
  })
  if (componentDisposed) {
    createdRuntime.dispose()
    return null
  }
  if (!deferMount) {
    runtime.value = createdRuntime
    availableSkins.value = createdRuntime.skins || []
    skinMenuOpen.value = false
  }
  createdRuntime.setVolume?.(props.volume)
  createdRuntime.setLoop(looping.value)
  createdRuntime.setLayerPickMode?.(props.layerPickMode)
  createdRuntime.setSpeed(speed.value)
  missing.value = createdRuntime.missing
  if (!deferMount) emit('layers', createdRuntime.layers || [])
  if (props.fatedGuestMode) {
    emit('animations', createdRuntime.animations || [])
    if (props.fatedGuestAnimation) {
      createdRuntime.playAnimation(props.fatedGuestAnimation.name, props.fatedGuestAnimation.componentIds || [props.fatedGuestAnimation.componentId], props.fatedGuestAnimation.idleNames || {}, props.fatedGuestAnimation.stageIdleNames || {}, props.fatedGuestAnimation.animationNames || {})
      fatedGuestInitialAnimationApplied = true
      duration.value = createdRuntime.duration
      currentTime.value = 0
    } else {
      // Fated Guest has no playable master Complete timeline in the UI.
      // Keep the timeline empty until App.vue selects a real Spine animation.
      duration.value = 0
      currentTime.value = 0
    }
  }
  if (missing.value.length) console.warn(props.fatedGuestMode ? '[Fated Guest] unavailable assets:' : '[Full Ultimate] unavailable visual assets:', missing.value)
  if (missing.value.length) status.value = `Loaded with ${missing.value.length} unavailable visual asset(s).`
  if (time > 0 && !props.fatedGuestAnimation) createdRuntime.seek(Math.min(time, duration.value))
  if (resumePlayback && (!props.fatedGuestMode || props.fatedGuestAnimation)) await createdRuntime.play()
  return createdRuntime
}

async function loadCatalog() {
  const operationToken = ++runtimeOperationToken
  loading.value = true
  error.value = ''
  emit('loading')
  emit('loading-progress', 0)
  const base = props.assetBaseUrl || import.meta.env.BASE_URL || '/'

  try {
    const resolvedBase = new URL(base, window.location.origin)
    catalogBase = resolvedBase.href
    const sceneKey = props.sceneId || props.characterId
    const sceneId = props.sceneDocumentId || `CutScene${sceneKey}`
    const loadedScene = await readJson(sceneFileForVersion())
    if (componentDisposed || operationToken !== runtimeOperationToken) return
    validateScene(loadedScene, sceneId)
    scene.value = loadedScene
    catalog.value = [{ id: sceneId, label: props.sceneLabel || sceneId, variant: 'cutscene', catalogUrl: '' }]
    selectedId.value = sceneId
    duration.value = props.fatedGuestMode ? 0 : (Number(loadedScene.timeline.durationSeconds) || 0)
    currentTime.value = 0
    status.value = `${props.sceneLabel || sceneId} · local Spine, backgrounds, effects and audio`
    await createRuntimeForScene(loadedScene, 0, true)
  } catch (e) {
    error.value = e?.message || `Unable to load scene data for ${props.sceneLabel || props.characterId}.`
  } finally {
    if (componentDisposed || operationToken !== runtimeOperationToken) return
    loading.value = false
    if (error.value) emit('error', error.value)
    else emit('ready')
    const pendingVersion = pendingAnimationVersion.value
    pendingAnimationVersion.value = ''
    if (scene.value && pendingVersion && pendingVersion !== animationVersion.value) {
      void switchAnimationVersion(pendingVersion)
    }
  }
}

async function switchAnimationVersion(version) {
  if (!props.supportsAnimationVersions) return
  if (loading.value || !scene.value) {
    pendingAnimationVersion.value = version
    return
  }
  if (version === animationVersion.value) return
  const previousVersion = animationVersion.value
  const previousRuntime = runtime.value
  const operationToken = ++runtimeOperationToken
  const shouldResumePlayback = playing.value
  previousRuntime?.pause()
  playing.value = shouldResumePlayback
  const time = currentTime.value
  const sceneKey = props.sceneId || props.characterId
  const sceneId = props.sceneDocumentId || `CutScene${sceneKey}`
  const bounds = canvasHost.value?.getBoundingClientRect()
  const stagingHost = document.createElement('div')
  Object.assign(stagingHost.style, {
    position: 'fixed',
    left: '-100000px',
    top: '0',
    width: `${Math.max(1, bounds?.width || 1)}px`,
    height: `${Math.max(1, bounds?.height || 1)}px`,
    overflow: 'hidden',
    pointerEvents: 'none'
  })
  document.body.appendChild(stagingHost)
  let nextRuntime = null
  loading.value = true
  switchingVersion.value = true
  error.value = ''
  emit('loading')
  emit('loading-progress', 0)
  try {
    const loadedScene = await readJson(sceneFileForVersion(version))
    if (componentDisposed || operationToken !== runtimeOperationToken) return
    validateScene(loadedScene, sceneId)
    animationVersion.value = version
    // Build the replacement runtime paused. Playback is resumed only if the
    // user's current play state is still active after the version has loaded.
    nextRuntime = await createRuntimeForScene(loadedScene, time, false, stagingHost, true)
    if (!nextRuntime || componentDisposed || operationToken !== runtimeOperationToken) {
      nextRuntime?.dispose()
      return
    }
    previousRuntime?.dispose()
    nextRuntime.mount(canvasHost.value)
    runtime.value = nextRuntime
    availableSkins.value = nextRuntime.skins || []
    skinMenuOpen.value = false
    emit('layers', nextRuntime.layers || [])
    scene.value = loadedScene
    duration.value = props.fatedGuestMode ? 0 : (Number(loadedScene.timeline.durationSeconds) || 0)
    status.value = `${props.sceneLabel || sceneId} · ${version}`
    if (playing.value) await nextRuntime.play()
  } catch (e) {
    nextRuntime?.dispose()
    animationVersion.value = previousVersion
    error.value = e?.message || `Unable to load the ${version} animation version.`
  } finally {
    stagingHost.remove()
    if (componentDisposed || operationToken !== runtimeOperationToken) return
    loading.value = false
    switchingVersion.value = false
    if (error.value) emit('error', error.value)
    else emit('ready')
    const pendingVersion = pendingAnimationVersion.value
    pendingAnimationVersion.value = ''
    if (pendingVersion && pendingVersion !== animationVersion.value) {
      void switchAnimationVersion(pendingVersion)
    }
  }
}

async function stopRuntime() {
  runtime.value?.dispose()
  runtime.value = null
  availableSkins.value = []
  skinMenuOpen.value = false
  playing.value = false
}

async function setAudioLanguage(language) {
  if (language === audioLanguage.value || !scene.value || !runtime.value) return
  audioLanguage.value = language
  if (props.fatedGuestMode) emit('audio-language', language)
  await runtime.value.setAudioLanguage?.(language)
}


function chooseSkin(componentId, skinName) {
  const instance = runtime.value
  if (!instance?.setSkin?.(componentId, skinName)) return
  availableSkins.value = (instance.skins || []).map(item => ({ ...item, skins: [...item.skins] }))
  skinMenuOpen.value = false
}

function skinLabel(name) {
  return String(name || '')
}

function togglePlayback() {
  if (playing.value) runtime.value?.pause()
  else runtime.value?.play()
}
function seekTimeline(event) {
  if (event.type === 'pointerdown') seekingTimeline = true
  else if (!seekingTimeline) return
  const rect = event.currentTarget.getBoundingClientRect()
  if (!rect.width || !duration.value) return
  const progress = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  currentTime.value = duration.value * progress
  if (event.type === 'pointerdown') event.currentTarget.setPointerCapture?.(event.pointerId)
  runtime.value?.seek(currentTime.value)
}
function endTimelineSeek() { seekingTimeline = false }
function updateTimelineHover(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  timelineHoverProgress.value = rect.width ? Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)) : 0
}
function resetView() { runtime.value?.resetView() }
function getExportCameraTransform() { return runtime.value?.getExportCameraTransform?.() || null }
function setLayerVisible(name, visible) { runtime.value?.setLayerVisible(name, visible) }
function setAllLayersVisible(visible, names = []) { runtime.value?.setAllLayersVisible(visible, names) }
function setLayerVisibilitySnapshot(snapshot, names = []) { runtime.value?.setLayerVisibilitySnapshot(snapshot, names) }
function setLayerPickMode(enabled) { runtime.value?.setLayerPickMode?.(enabled); updateHoveredLayer(null) }
async function applyFatedGuestAnimation() {
  if (!props.fatedGuestMode || !runtime.value) return
  // The first real animation is selected asynchronously after the runtime emits its animation list.
  // Start that initial selection automatically, but preserve an intentional paused state thereafter.
  const resume = playing.value || !fatedGuestInitialAnimationApplied
  fatedGuestInitialAnimationApplied = true
  if (props.fatedGuestAnimation) {
    runtime.value.playAnimation(props.fatedGuestAnimation.name, props.fatedGuestAnimation.componentIds || [props.fatedGuestAnimation.componentId], props.fatedGuestAnimation.idleNames || {}, props.fatedGuestAnimation.stageIdleNames || {}, props.fatedGuestAnimation.animationNames || {})
  } else {
    runtime.value.resetToTimeline?.()
  }
  duration.value = props.fatedGuestMode && !props.fatedGuestAnimation ? 0 : (runtime.value.duration || Number(scene.value?.timeline?.durationSeconds) || 0)
  currentTime.value = 0
  if (resume) await runtime.value.play()
}
let exportPreviewWasPlaying = false
function beginExportPreview() {
  exportPreviewWasPlaying = Boolean(playing.value && runtime.value)
  if (exportPreviewWasPlaying) {
    runtime.value.pause()
    playing.value = false
  }
}
function endExportPreview() {
  if (exportPreviewWasPlaying && runtime.value && !componentDisposed) {
    playing.value = true
    void runtime.value.play()
  }
  exportPreviewWasPlaying = false
}
function seekExportProgress(progress) {
  if (!runtime.value || !duration.value) return
  const normalized = Math.max(0, Math.min(1, Number(progress) || 0))
  currentTime.value = normalized * duration.value
  runtime.value.seek(currentTime.value)
}
function getExportDuration() { return duration.value }
function getExportProgress() { return duration.value > 0 ? currentTime.value / duration.value : 0 }
defineExpose({ resetView, renderExportPreview, getExportCameraTransform, setLayerVisible, setAllLayersVisible, setLayerVisibilitySnapshot, setLayerPickMode, saveScreenshot, exportAnimation, seek: seekExportProgress, getExportDuration, getExportProgress, beginExportPreview, endExportPreview })
watch(() => props.volume, value => runtime.value?.setVolume?.(value))
watch(() => props.layerPickMode, setLayerPickMode)
watch(() => props.fatedGuestAnimation, () => { void applyFatedGuestAnimation() })
watch(() => props.animationVersion, version => {
  if (props.supportsAnimationVersions && version !== animationVersion.value) switchAnimationVersion(version)
})
watch(() => props.initialAudioLanguage, language => {
  if (['JP', 'KR', 'JP_R18'].includes(language) && language !== audioLanguage.value) setAudioLanguage(language)
})
function cycleSpeed() {
  const index = playbackSpeeds.indexOf(speed.value)
  speed.value = playbackSpeeds[(index + 1) % playbackSpeeds.length]
  runtime.value?.setSpeed(speed.value)
}
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  return `${minutes}:${Math.floor(seconds % 60).toString().padStart(2, '0')}`
}
function toggleFullscreen() {
  const panel = canvasHost.value?.closest('.stage-panel')
  if (document.fullscreenElement) document.exitFullscreen?.()
  else panel?.requestFullscreen?.()
}
function syncFullscreen() { isFullscreen.value = Boolean(document.fullscreenElement) }
function renderExportPreview({ width = 1280, height = 720, useCurrentCamera = false } = {}) {
  const instance = runtime.value
  if (!instance || componentDisposed) throw new Error('The animation renderer is not ready for export preview.')
  return instance.captureCanvas({
    width: Math.max(1, Math.round(Number(width) || 1280)),
    height: Math.max(1, Math.round(Number(height) || 720)),
    useCurrentCamera: Boolean(useCurrentCamera)
  })
}

async function exportAnimation(options = {}) {
  const instance = runtime.value
  if (!instance || !duration.value) throw new Error('The animation renderer is not ready for export.')
  const wasPlaying = playing.value
  const previousTime = currentTime.value
  const width = Math.round(Number(options.width) || 1280)
  const height = Math.round(Number(options.height) || 720)
  const safe = value => String(value || '').trim().replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '')
  const animationName = props.fatedGuestAnimation?.name || props.sceneLabel || props.sceneId || props.characterId
  const filename = 'BD2_Studio_' + (safe(props.characterId) || 'scene') + '_' + (safe(animationName) || 'animation')
  instance.pause()
  playing.value = false
  let capture = null
  try {
    capture = instance.beginExportCapture({ width, height, useCurrentCamera: Boolean(options.useCurrentCamera) })
    const format = options.format || 'webm'
    const requestedStart = Number(options.startTime)
    const requestedEnd = Number(options.endTime)
    const exportStart = Math.max(0, Math.min(instance.duration, Number.isFinite(requestedStart) ? requestedStart : 0))
    const exportEnd = Math.max(exportStart, Math.min(instance.duration, Number.isFinite(requestedEnd) ? requestedEnd : instance.duration))
    const audioBuffer = format === 'webm'
      ? await instance.createExportAudioBuffer(exportStart, exportEnd)
      : null
    await exportRenderedAnimation({
      ...options, width, height, duration: instance.duration, filename, audioBuffer, directCanvas: format === 'webm',
      onProgress: value => emit('export-progress', value),
      renderFrame: time => {
        if (runtime.value !== instance || componentDisposed) throw new Error('The selected scene changed during export.')
        return capture.render(time)
      }
    })
  } finally {
    capture?.dispose()
    if (runtime.value === instance && !componentDisposed) {
      instance.seek(Math.min(previousTime, Math.max(0, instance.duration - 0.0001)))
      if (wasPlaying) await instance.play()
    }
  }
}

async function saveScreenshot(options = {}) {
  const width = Math.round(Number(options.width) || 1600)
  const height = Math.round(Number(options.height) || 1600)
  if (width < 1 || height < 1 || width > 12000 || height > 12000 || width * height > 40000000) {
    throw new Error('Screenshot resolution must not exceed 12000 px per side or 40 megapixels.')
  }

  const canvas = runtime.value?.captureCanvas?.({
    width,
    height,
    useCurrentCamera: Boolean(options.useCurrentCamera)
  })
  if (!canvas || !canvas.width || !canvas.height) throw new Error('The scene renderer is not ready for screenshot export.')

  const crop = options.crop || { x: 0, y: 0, width: 1, height: 1 }
  const x = Math.max(0, Math.min(1, Number(crop.x) || 0))
  const y = Math.max(0, Math.min(1, Number(crop.y) || 0))
  const w = Math.max(.01, Math.min(1 - x, Number(crop.width) || 1))
  const h = Math.max(.01, Math.min(1 - y, Number(crop.height) || 1))
  const transparent = Boolean(options.transparent)

  // The runtime has already rendered a fresh scene at the requested
  // resolution. Keep the complete scene frame; never infer crop bounds
  // from alpha pixels or upscale the low-resolution display canvas.
  const sourceX = x * canvas.width
  const sourceY = y * canvas.height
  const sourceWidth = w * canvas.width
  const sourceHeight = h * canvas.height
  const output = document.createElement('canvas')
  output.width = width
  output.height = height
  const context = output.getContext('2d')
  if (!context) {
    canvas.width = 0
    canvas.height = 0
    throw new Error('Could not create the final screenshot canvas.')
  }
  if (!transparent) {
    context.fillStyle = '#111116'
    context.fillRect(0, 0, width, height)
  }
  const fit = Math.min(width / sourceWidth, height / sourceHeight)
  const drawWidth = sourceWidth * fit
  const drawHeight = sourceHeight * fit
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(canvas, sourceX, sourceY, sourceWidth, sourceHeight,
    (width - drawWidth) / 2, (height - drawHeight) / 2, drawWidth, drawHeight)
  canvas.width = 0
  canvas.height = 0

  return await new Promise((resolve, reject) => {
    output.toBlob(blob => {
      output.width = 0
      output.height = 0
      blob ? resolve(blob) : reject(new Error('Screenshot export failed.'))
    }, 'image/png')
  })
}
onMounted(() => { loadCatalog(); document.addEventListener('fullscreenchange', syncFullscreen) })
onBeforeUnmount(() => {
  componentDisposed = true
  ++runtimeOperationToken
  document.removeEventListener('fullscreenchange', syncFullscreen)
  stopRuntime()
  emit('ready')
})
</script>

<template>
  <section class="fu-inline" :aria-label="(props.sceneLabel || 'Full Ultimate') + ' player'">
    <div class="fu-stage">
      <div ref="canvasHost" class="fu-canvas"></div>
      <svg v-if="hoveredLayer?.polygons?.length && props.layerPickMode" class="fu-layer-hover" :viewBox="`0 0 ${hoveredLayer.width} ${hoveredLayer.height}`" preserveAspectRatio="none" aria-hidden="true"><polygon v-for="(points, index) in hoveredLayer.polygons" :key="index" :points="points" fill="#a98ae8" fill-opacity=".16" stroke="#d4c2ff" stroke-width="1.5" stroke-linejoin="round" vector-effect="non-scaling-stroke" /></svg>
      <div v-if="hoveredLayer && props.layerPickMode" class="layer-hover-tooltip" :style="{ left: hoveredLayer.x + 'px', top: hoveredLayer.y + 'px' }">{{ hoveredLayer.name }}</div>
      
      <div v-else-if="error && !props.fatedGuestMode" class="fu-overlay fu-message"><strong>Scene data not available</strong><span>{{ error }}</span><small>The local scene JSON and all referenced character-folder assets must be present.</small></div>
      <div v-else-if="!loading && !catalog.length && !props.fatedGuestMode" class="fu-overlay fu-message"><strong>No scene data installed</strong><span>{{ props.sceneLabel || 'Scene preview' }} data is not available.</span></div>
      <div v-if="missing.length" class="fu-missing" :title="missingDetails">{{ missing.length }} unavailable visual asset(s)</div>
    </div>
    <Teleport to=".fated-guest-skin-toolbar-slot">
      <div v-if="availableSkins.some(item => item.skins.length > 1)" class="skin-menu-wrap skin-menu-wrap-toolbar">
        <button type="button" class="icon-button skin-menu-trigger" :class="{ active: skinMenuOpen }" data-tooltip="Skin variants" aria-label="Skin variants" :aria-expanded="skinMenuOpen" @click="skinMenuOpen = !skinMenuOpen"><Palette :size="17" /></button>
        <div v-if="skinMenuOpen" class="skin-menu-popover skin-menu-popover-toolbar">
          <div v-for="entry in availableSkins.filter(item => item.skins.length > 1)" :key="entry.componentId" class="skin-menu-group">
            <button v-for="skin in entry.skins" :key="skin" type="button" class="skin-menu-option" :class="{ selected: entry.selected === skin }" @click="chooseSkin(entry.componentId, skin)">{{ skinLabel(skin) }}<span v-if="entry.selected === skin">✓</span></button>
          </div>
        </div>
      </div>
    </Teleport>
    <div class="player-bar">
      <div class="player-controls">
        <button class="icon-button" :aria-label="'Previous animation'" title="Previous animation" :disabled="!props.animationNavigationEnabled || !props.previousAnimationAvailable" @click="emit('previous-animation')"><ChevronLeft :size="17" /></button>
        <button class="play-button" :aria-label="playing ? 'Pause' : 'Play'" :disabled="!runtime" @click="togglePlayback"><Pause v-if="playing" :size="17" /><Play v-else :size="17" /></button>
        <button class="icon-button" :aria-label="'Next animation'" title="Next animation" :disabled="!props.animationNavigationEnabled || !props.nextAnimationAvailable" @click="emit('next-animation')"><ChevronRight :size="17" /></button>
        <span class="timecode">{{ props.fatedGuestMode ? (props.fatedGuestAnimation?.label || '') : (selected?.label || props.sceneLabel || 'Full Ultimate') }}</span>
      </div>
      <div class="timeline-group">
        <div class="timeline timeline-seek" :style="{ '--timeline-hover-x': (timelineHoverProgress * 100) + '%' }" role="slider" tabindex="0" aria-label="Seek animation" :aria-valuemin="0" :aria-valuemax="100" :aria-valuenow="duration ? Math.round(currentTime / duration * 100) : 0" :aria-disabled="!runtime || !duration" @pointerdown="seekTimeline" @pointermove="seekTimeline" @pointerup="endTimelineSeek" @pointercancel="endTimelineSeek" @lostpointercapture="endTimelineSeek" @mousemove="updateTimelineHover" @mouseleave="timelineHoverProgress = 0"><span class="timeline-played" :style="{ width: (duration ? currentTime / duration * 100 : 0) + '%' }"></span><span class="timeline-hover" :style="{ width: (timelineHoverProgress * 100) + '%' }"></span></div>
        <span class="timeline-time">{{ formatTime(currentTime) }} / {{ formatTime(duration) }}</span>
      </div>
      <div class="player-options">
<div class="volume-control" @mouseenter="volumeSliderOpen = true" @mouseleave="volumeSliderOpen = false"><div class="volume-slider-popover" :class="{ visible: volumeSliderOpen }"><input type="range" min="0" max="1" step="0.01" :value="props.volume" aria-label="Volume" @input="emit('volume-change', Number($event.target.value))" /></div><button type="button" class="icon-button volume-trigger" :aria-label="props.volume === 0 ? 'Unmute' : 'Mute'" @click="emit('mute-toggle')"><VolumeX v-if="props.volume === 0" :size="17" /><Volume2 v-else :size="17" /></button></div>
        <button v-if="isFullscreen" class="icon-button fullscreen-reset-button" data-tooltip="Reset position and zoom" aria-label="Reset position and zoom" @click="resetView"><RotateCcw :size="15" /></button>
        <button class="speed-button" data-tooltip="Playback speed" aria-label="Playback speed" :disabled="!runtime" @click="cycleSpeed">{{ speed }}×</button>
        <button class="icon-button export-icon-button screenshot-button" data-tooltip="Save screenshot" aria-label="Save screenshot" :disabled="!runtime" @click="emit('screenshot-request')"><Camera :size="17" /></button>
        <div class="export-menu-wrap">
          <button class="icon-button export-icon-button animation-export-button" data-tooltip="Export animation" aria-label="Export animation" :disabled="!runtime || (props.fatedGuestMode && !props.fatedGuestAnimation)" @click="emit('export-request')"><Download :size="16" /></button>
        </div>
        <button class="icon-button fullscreen-toggle-button" :data-tooltip="isFullscreen ? 'Exit Full Screen' : 'Full Screen'" :aria-label="isFullscreen ? 'Exit Full Screen' : 'Full Screen'" @click="toggleFullscreen"><Minimize2 v-if="isFullscreen" :size="16" /><Expand v-else :size="16" /></button>
      </div>
    </div>
  </section>
</template>
<style scoped>
.fu-inline{position:absolute;inset:0;z-index:5;display:flex;flex-direction:column;min-width:0;min-height:0;overflow:hidden;background:transparent;color:#f5f0fa}
.fu-layer-hover{position:absolute;inset:0;z-index:5;width:100%;height:100%;pointer-events:none;overflow:visible}.fu-stage{position:relative;flex:1 1 auto;min-height:120px;overflow:hidden;background:#171720}
.fu-canvas{position:absolute;inset:0}.fu-layer-tooltip{position:absolute;z-index:8;max-width:min(260px,70%);padding:5px 8px;border:1px solid #55f39a;border-radius:6px;background:#082417ef;color:#baffd4;font:11px/1.35 ui-monospace,monospace;box-shadow:0 0 12px #38e88a66;pointer-events:none;transform:translate(12px,12px);white-space:normal}.fu-overlay{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:10px;padding:22px;text-align:center;background:transparent;color:#eee;font-size:12px}.fu-message strong{font-size:16px}.fu-message span{max-width:620px;color:#d5cbdc}.fu-message small{max-width:600px;color:#a89bad;line-height:1.5}
.fu-missing{position:absolute;left:9px;bottom:9px;padding:6px 8px;border-radius:6px;background:#382b1e;color:#f1c98a;font:10px monospace}
.fu-inline .timeline-group{display:flex;flex:1 1 auto;min-width:100px;align-items:center;gap:10px}
.fu-inline .timeline-seek{position:relative;display:block;flex:1 1 auto;min-width:40px;height:5px;padding:0;overflow:visible;border-radius:99px;background:#48434f;cursor:pointer;touch-action:pan-y;transition:height .14s ease,background-color .14s ease}
.fu-inline .timeline-seek:hover,.fu-inline .timeline-seek:active{height:7px;background:#62596d}
.fu-inline .timeline-seek>.timeline-played,.fu-inline .timeline-seek>.timeline-hover{position:absolute;left:0;top:0;height:100%;border-radius:inherit;pointer-events:none}
.fu-inline .timeline-seek>.timeline-played{z-index:2;background:linear-gradient(90deg,#8f70c4,#c5a7ff);box-shadow:0 0 8px #a987e966}
.fu-inline .timeline-seek>.timeline-hover{z-index:1;background:#c7b2e8;opacity:.5;transition:width .08s linear}
.fu-inline .timeline-seek:hover>.timeline-hover{opacity:.8}
.skin-menu-wrap{position:relative;display:inline-flex;flex:0 0 32px;width:32px;height:32px;align-items:center}.skin-menu-trigger.active{color:#d7c0ff;border-color:#9474c4}.skin-menu-popover{position:absolute;right:0;bottom:calc(100% + 8px);z-index:500;width:150px;min-width:150px;max-width:calc(100vw - 16px);max-height:min(55vh,360px);overflow:auto;padding:5px;border:1px solid #554b65;border-radius:7px;background:#211d29;box-shadow:0 10px 30px #0009}.skin-menu-popover-toolbar{top:calc(100% + 8px);bottom:auto}.skin-menu-group{display:flex;flex-direction:column;gap:0}.skin-menu-option{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;min-height:32px;padding:8px 10px;border:0;border-radius:5px;background:transparent;color:#d8d4e0;font:inherit;font-size:10px;text-align:left;cursor:pointer}.skin-menu-option:hover,.skin-menu-option.selected{background:#302b3d;color:#fff}.skin-menu-option span{color:#c9b2ed;font-size:9px}.skin-menu-option:focus-visible{outline:none}
.fu-inline .player-options button:disabled,.fu-inline .player-controls button:disabled{opacity:.35;cursor:not-allowed}

</style>