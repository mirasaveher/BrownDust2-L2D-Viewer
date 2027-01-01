<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue'
import SpinePreview from './components/SpinePreview.vue'
import FullUltimatePreview from './components/FullUltimatePreview.vue'
import { resolvePublicFinalUrl } from './src/utils/public-final-url.js'
import characterRegistry from './src/data/character-list.json'
import characterIcons from './src/utils/charIcons.js'
import cutsceneMappings from './src/data/cutscene-mappings.json'
import illustSpecialRegistry from './src/data/illust-special-list.json'

const accessoryRegistry = [
  { id: '1006', asset: 'avatarbodyaccessory_1006' },
  { id: '1007', asset: 'avatarbodyaccessory_1007' },
  { id: '1013', asset: 'avatarbodyaccessory_1013' },
  { id: '1014', asset: 'avatarbodyaccessory_1014' },
]
import {
  Activity, AudioLines, Languages, BookOpen, Camera, Video, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, MousePointer2,
  CloudUpload, Command, Download, Expand, Eye, EyeOff, Film, FolderOpen, Gem, Heart, FileText, Image, Layers3, Minimize2, Undo2,
  Pause, Play, Plus, Palette, RotateCcw, Search, Settings2, SlidersHorizontal,
  Sparkles, TicketPercent, Volume2, VolumeX, WandSparkles, Clapperboard, X
} from 'lucide-vue-next'

const uiRu = {
'Return to start':'На главную','Changelog':'Список изменений','Open changelog':'Открыть список изменений','Change language':'Сменить язык','Choose interface language':'Выбрать язык интерфейса','Interface language':'ЯЗЫК ИНТЕРФЕЙСА','Open Telegram channel':'Открыть Telegram-канал','Open Brown Dust 2 Telegram channel':'Открыть Telegram-канал Brown Dust 2','Open GitHub repository':'Открыть репозиторий GitHub','Coupon codes':'Промокоды','Open coupon center':'Открыть список промокодов','COUPON CENTER':'ЦЕНТР ПРОМОКОДОВ','Enter your in-game nickname':'Введите игровой ник','CLAIM ALL':'АКТИВИРОВАТЬ ВСЕ','3 Draw Tickets':'3 билета призыва','Expires':'Действует до','Not claimed':'Не активирован','Claimed':'Активирован','Already claimed':'Уже активирован','Expired':'Истёк срок действия','Invalid code':'Недействительный промокод','Nickname not found':'Никнейм не найден','Usage limit reached':'Лимит активаций исчерпан','Connection error':'Ошибка соединения','Request failed':'Ошибка запроса','Claiming...':'Активация...','Enter your nickname to continue':'Введите игровой ник, чтобы продолжить','Rewards are sent to your in-game mailbox.':'Награды отправляются во внутриигровую почту.',
'Import assets':'Импортировать ассеты','Filters':'Фильтры','Filters & sorting':'Фильтры и сортировка','Fated Guest':'Судьбоносный гость','Gluring':'Gluring','Animation Set':'НАБОР АНИМАЦИЙ','Ultimate':'Ультимейт','Full Ultimate':'Полная кат-сцена','Playable Characters':'Игровые персонажи','NPCs':'NPC','Special Illustrations':'Специальные иллюстрации','Accessories':'Аксессуары','Accessory':'Accessory','Accessories · Spine animation':'Аксессуары · Spine-анимация','ACCESSORIES':'АКСЕССУАРЫ','ACCESSORY LAB':'ЛАБОРАТОРИЯ АКСЕССУАРОВ','CATALOG':'КАТАЛОГ','No accessories found.':'Аксессуары не найдены.','No matching items.':'Подходящие элементы не найдены.','Reset':'Сбросить','Apply filters':'Применить фильтры','CHARACTER LIST':'СПИСОК ПЕРСОНАЖЕЙ','ANIMATION SET':'НАБОР АНИМАЦИЙ','LAYERS':'СЛОИ','Standard':'Стандарт','SKINS':'СКИНЫ','Select skin':'Выбрать скин','Loading animations…':'Загрузка анимаций…','Search layers...':'Поиск слоёв...','Show all':'Показать все','Hide all':'Скрыть все','Undo':'Назад','Redo':'Вперёд','Undo layer change':'Отменить изменение слоёв','Redo layer change':'Повторить изменение слоёв','No characters found.':'Персонажи не найдены.','No illustrations found.':'Иллюстрации не найдены.','No matching layers.':'Подходящие слои не найдены.','Layers appear after the Spine model loads.':'Слои появятся после загрузки Spine-модели.','Select layer':'Выбрать слой','Click a part to hide it; click again to restore.':'Наведите курсор для подсветки и нажмите, чтобы скрыть или вернуть слой.','Layer selection mode':'Режим выбора слоёв',
'CHARACTER PREVIEW':'ПРЕДПРОСМОТР ПЕРСОНАЖА','Animation preview will appear here':'Здесь будет отображаться анимация','when a compatible asset is loaded.':'после загрузки совместимых ассетов.','Add character files':'Добавить файлы персонажа','Previous animation':'Предыдущая анимация','Play or pause':'Воспроизвести или приостановить','Next animation':'Следующая анимация','No animation selected':'Анимация не выбрана','Seek animation':'Перемотка анимации','Voice language':'Язык озвучки','Selected':'Выбрано','Playback speed':'Скорость воспроизведения','Save screenshot':'Сохранить скриншот','Screenshot settings':'Настройки скриншота','Screenshot':'Скриншот','Close screenshot':'Закрыть скриншот','Increase width':'Увеличить ширину','Decrease width':'Уменьшить ширину','Increase height':'Увеличить высоту','Decrease height':'Уменьшить высоту','PREVIEW':'ПРЕДПРОСМОТР','OUTPUT RESOLUTION':'РАЗРЕШЕНИЕ','Width':'Ширина','Height':'Высота','Enter the exact output dimensions in pixels.':'Введите точные размеры итогового изображения в пикселях.','SCREENSHOT SETTINGS':'НАСТРОЙКИ СКРИНШОТА','Preparing preview…':'Подготовка предпросмотра…','Preview unavailable':'Предпросмотр недоступен','Screenshot preview':'Предпросмотр скриншота','Drag across the preview to select the area to capture.':'Выделите мышью область на изображении, чтобы выбрать область скриншота.','Saving…':'Сохранение…','Loading...':'Загрузка...','Transparent background':'Прозрачный фон','On':'Вкл.','Off':'Выкл.','Use current camera':'Использовать текущее положение камеры','Export animation':'Экспортировать анимацию','Export frames (ZIP)':'Экспорт кадров (ZIP)','Export WebM':'Экспорт WebM','Export GIF':'Экспорт GIF','FORMAT':'ФОРМАТ','EXPORT SETTINGS':'НАСТРОЙКИ ЭКСПОРТА','OUTPUT RESOLUTION':'РАЗРЕШЕНИЕ','EXPORT OPTIONS':'ПАРАМЕТРЫ ЭКСПОРТА','Frame rate':'Частота кадров','Export':'Экспортировать','Close':'Закрыть','Full Screen':'Полноэкранный режим','Exit Full Screen':'Выйти из полноэкранного режима','Asset library':'Библиотека ассетов','Collections':'Коллекции','Import character files':'Импорт файлов персонажа','Choose files to import':'Выбрать файлы для импорта','Drop files here or browse your device':'Перетащите файлы сюда или выберите их на устройстве','Done':'Готово','Close changelog':'Закрыть список изменений','Search...':'Поиск...','Search illustrations...':'Поиск иллюстраций...','Search characters':'Поиск персонажей','Search illustrations':'Поиск иллюстраций','Open filters':'Открыть фильтры','NPCs':'Неигровые персонажи','ITEMS':'ЭЛЕМЕНТОВ','ANIMATIONS':'АНИМАЦИЙ','NEW':'НОВОЕ','Layers':'Слои','Characters':'Персонажи','Animations':'Анимации','Clear search':'Очистить поиск','Search layers...':'Поиск слоёв...','Search layers':'Поиск слоёв','Clear layer search':'Очистить поиск слоёв','Choose model skin':'Выбрать скин модели','Available skins':'Доступные скины','Add character files':'Добавить файлы персонажа','Transparent background':'Прозрачный фон','Use current camera':'Использовать текущее положение камеры','Reset position and zoom':'Сбросить положение и масштаб','Exporting animation':'Экспорт анимации…','ILLUSTRATION LAB':'ЛАБОРАТОРИЯ ИЛЛЮСТРАЦИЙ','CHARACTER LAB':'ЛАБОРАТОРИЯ ПЕРСОНАЖЕЙ','Special illustrations · Spine animation':'Специальные иллюстрации · Spine-анимация','Standard animations':'Стандартные анимации','Ultimate animation':'Анимация ультимейта','ILLUSTRATIONS':'ИЛЛЮСТРАЦИЙ','CHARACTERS':'ПЕРСОНАЖЕЙ','ASSET MANAGER':'УПРАВЛЕНИЕ АССЕТАМИ','Select the .atlas, .skel/.json file and all associated .png/.webp textures.':'Выберите .atlas, .skel/.json и все связанные текстуры .png/.webp.','Files are ready to preview':'Файлы готовы к просмотру','Select a complete set of Spine files':'Выберите полный комплект Spine-файлов','All special illustrations have been added and are now available under the Filters section.':'Добавлены все специальные иллюстрации — теперь они доступны в разделе «Фильтры».','Added animations and cutscenes for Night of Betrayal Valze.':'Добавлены анимации и кат-сцены Night of Betrayal Valze.','Added animations and cutscenes for Liatris Sweet Temptation special skin.':'Добавлены анимации и кат-сцены специального костюма Liatris Sweet Temptation.','Various UI improvements and minor bug fixes.':'Улучшения интерфейса и небольшие исправления.','Added Cheers to Victory Venaka, including animations, cutscenes, and JP/KR voice lines.':'Добавлены анимации, кат-сцены и озвучка JP/KR для Venaka — Cheers to Victory.',
'Add new costume: Pure Santa Sacred Justia, Miracle Santa Mamonir, Override Santa Luvencia, Magical Winter Olivier.':'Добавлены новые костюмы: Pure Santa Sacred Justia, Miracle Santa Mamonir, Override Santa Luvencia и Magical Winter Olivier.',
'Added voice lines for Sacred Justia, Miracle Santa Mamonir, Override Santa Luvencia, Forever Mascot Yuri, Stranger Bunny Zenith, and Magical Winter Olivier, with JP/KR options and additional Japanese voice support for eligible costumes.':'Добавлена озвучка для Sacred Justia, Miracle Santa Mamonir, Override Santa Luvencia, Forever Mascot Yuri, Stranger Bunny Zenith и Magical Winter Olivier: доступны JP/KR, а для поддерживаемых костюмов — дополнительная японская озвучка.',
'Added a shared volume control for Standard, Ultimate, and Fated Guest, with saved volume and mute settings.':'Добавлено общее управление громкостью для Standard, Ultimate и Fated Guest с сохранением уровня громкости и состояния отключения звука.',
'Improved screenshot capture with high-resolution rendering and a cropping feature for animations and cutscenes, including Ultimate and Fated Guest scenes.':'Улучшено создание скриншотов: рендеринг в высоком разрешении и кадрирование анимаций и кат-сцен, включая Ultimate и Fated Guest.',
'Added a Justia loading animation and accurate, localized asset-loading progress.':'Добавлена анимация загрузки с Justia и точное отображение прогресса загрузки ассетов с локализованными статусами.',
'Improved fullscreen controls, mobile navigation, and direct links to characters, animations, layers, and screenshots.':'Улучшены элементы управления в полноэкранном режиме и мобильная навигация; добавлены прямые ссылки на персонажей, анимации, слои и скриншоты.',
'Improved fullscreen controls and mobile navigation, and added direct links to characters, animations, layers, and screenshots.': 'Улучшены элементы управления в полноэкранном режиме и мобильная навигация; добавлены прямые ссылки на персонажей, анимации, слои и скриншоты.',
'Updated layer removal with mouse-hover interaction, Ctrl + Z undo support, and Wireframe visualization of the 3D model\'s polygon mesh over its texture.':'Обновлено снятие слоёв наведением курсора мыши, поддержка отмены последнего действия через Ctrl + Z и каркасное отображение (Wireframe) полигональной сетки 3D-модели поверх её текстуры.',
'Fixed Full Ultimate scene rendering, colors, overlays, screenshot capture, and audio switching.':'Исправлены рендеринг сцен Full Ultimate, цвета, наложения, создание скриншотов и переключение аудио.',
'Refined the top bar, voice-language selector, and overall interface details.':'Доработаны верхняя панель, выбор языка озвучки и другие элементы интерфейса.',
'Added support for accessory animations and a dedicated Accessories category.':'Добавлена поддержка анимаций аксессуаров и отдельная категория Accessories.','Completely redesigned layer display and visibility controls.':'Полностью переработана система отображения слоёв и управления их видимостью.','Introduced a fully responsive mobile version with touch gestures, streamlined navigation, and a dedicated fullscreen mode.':'Добавлена полноценная мобильная версия с адаптированным интерфейсом, управлением жестами, удобной навигацией и полноэкранным режимом.','Added a coupon center for redeeming available codes, including one-click activation of all listed coupons.':'Добавлен центр активации промокодов с возможностью активировать все доступные коды одним нажатием.','Added Russian interface localization.':'Добавлена русская локализация интерфейса.','Improved the interface, filters, navigation, and animation browsing experience.':'Улучшены интерфейс, фильтры, навигация и просмотр анимаций.','Show':'Показать','Hide':'Скрыть','This workspace is ready for your character and animation assets.':'Здесь будут храниться ассеты персонажей и анимаций.','Your library starts here':'Ваша библиотека начинается здесь','Your collections starts here':'Ваши коллекции начинаются здесь','Import compatible files and they will appear in this workspace.':'Импортируйте совместимые файлы — они появятся здесь.'
};
uiRu['Improved client-side routing for more reliable navigation between viewer sections.'] = 'Улучшена клиентская маршрутизация для более стабильной навигации между разделами просмотрщика.';
uiRu['Added the new GluRing system.'] = 'Добавлена новая система GluRing.';
uiRu['Added the new Wistful Heart Nebris GluRing skin.'] = 'Добавлен новый GluRing-скин Wistful Heart Nebris.';
uiRu['Added GluRing video calls for Nebris.'] = 'Добавлены видеозвонки Nebris из новой системы GluRing.';
uiRu['Added GluRing video calls for Veila.'] = 'Добавлены видеозвонки Veila из новой системы GluRing.';
uiRu['Added the new Geared Patroller Rafina costume.'] = 'Добавлен новый костюм Geared Patroller Rafina.';
uiRu['Updated the Hedonist Liberta Prestige Skin.'] = 'Обновлена версия престиж-скина Hedonist Liberta.';
uiRu['Added new animations for New Hire Nebris Fated Guest.'] = 'Добавлены новые анимации для Fated Guest New Hire Nebris.';
uiRu['Updated the Rising Star Helena Special Skin.'] = 'Обновлена версия спешл-скина Rising Star Helena.';
uiRu['Added a new costume: Dominant Santa Valze.'] = 'Добавлен новый костюм: Dominant Santa Valze.';
uiRu['Added new special skins: Ace Hunter Valze, Miracle Present Palette.'] = 'Добавлены новые специальные образы: Ace Hunter Valze и Miracle Present Palette.';
uiRu['Added a new Fated Guest: Shadow Bunny Eleaneer.'] = 'Добавлен новый Судьбоносный гость: Shadow Bunny Eleaneer.';
uiRu['Reworked GIF export with an improved preview, adjustable output resolution, and frame rate options.'] = 'Переработан экспорт GIF: улучшены предпросмотр, настройка разрешения и выбор частоты кадров.';
uiRu['Improved the skin variant switching system for Fated Guest scenes that support multiple skins.'] = 'Улучшена система переключения вариантов скинов в сценах Fated Guest, поддерживающих несколько скинов.';
uiRu['Added an export trimmer that lets you select the exact section of an animation to export.'] = 'Добавлен триммер экспорта, позволяющий выбрать точный фрагмент анимации для экспорта.';
const locale = ref((() => { try { return window.localStorage.getItem('browndust2-l2d-viewer-locale') === 'ru' ? 'ru' : 'en' } catch { return 'en' } })());
const t = (key) => key === 'Interface language' ? (locale.value === 'ru' ? (uiRu[key] || 'ЯЗЫК ИНТЕРФЕЙСА') : 'INTERFACE LANGUAGE') : locale.value === 'ru' ? (uiRu[key] || key) : key;
const russianCountForms = {
  ITEMS: ['ЭЛЕМЕНТ', 'ЭЛЕМЕНТА', 'ЭЛЕМЕНТОВ'],
  ANIMATIONS: ['АНИМАЦИЯ', 'АНИМАЦИИ', 'АНИМАЦИЙ'],
  LAYERS: ['СЛОЙ', 'СЛОЯ', 'СЛОЁВ'],
  ILLUSTRATIONS: ['ИЛЛЮСТРАЦИЯ', 'ИЛЛЮСТРАЦИИ', 'ИЛЛЮСТРАЦИЙ'],
  CHARACTERS: ['ПЕРСОНАЖ', 'ПЕРСОНАЖА', 'ПЕРСОНАЖЕЙ'],
};
function countLabel(count, key) {
  if (locale.value !== 'ru') return `${count} ${t(key)}`;
  const value = Math.abs(Number(count)) % 100;
  const lastDigit = value % 10;
  const form = value > 10 && value < 20 ? 2 : lastDigit === 1 ? 0 : lastDigit >= 2 && lastDigit <= 4 ? 1 : 2;
  return `${count} ${russianCountForms[key]?.[form] || t(key)}`;
}
provide('appLocale', locale);
const languageMenuOpen = ref(false);
const desktopLanguageMenuRef = ref(null);
function setLocale(value) { locale.value = value === 'ru' ? 'ru' : 'en'; document.documentElement.lang = locale.value; try { window.localStorage.setItem('browndust2-l2d-viewer-locale', locale.value) } catch {  } languageMenuOpen.value = false; }

const assetLoading = ref(false)
const assetLoadingProgress = ref(null)

const activeTab = ref('viewer')
const activePreviewMode = ref('spine')
const selectedAnimationVersion = ref('uncensored')
const fullUltimatePreviewRef = ref(null)
const fatedGuestPreviewRef = ref(null)
const selectedFatedGuestVersion = ref('uncensored')
const fatedGuestAnimations = ref([])
const fatedGuestAnimationsLoaded = ref(false)
const selectedFatedGuestAnimation = ref('')
const fatedGuestAnimationOptions = computed(() => {
  const version = selectedFatedGuestVersion.value
  const available = fatedGuestAnimations.value
  const stageFor = name => {
    const idle = /^idle(\d+)(?:_v[23])?$/i.exec(name)
    if (idle) return Number(idle[1])
    const mix = /^(?:mix|motion)(\d+)_/i.exec(name)
    if (mix) return Number(mix[1])
    return null
  }
  const suffix = version === 'one-store' ? '_v2' : version === 'uncensored' ? '_v3' : ''
  const animationsByName = new Map()

  // One selected scene version supplies the complete animation list.
  // Several Spine components may expose the same animation name; show that
  // name once and play it on every component that contains the selected variant.
  for (const item of available) {
    const rawName = String(item.name || '')
    const displayName = rawName.replace(/_v[23]$/i, '')
    if (!/^(?:idle\d+|mix\d+_.+|motion\d+_.+|loop)$/i.test(displayName)) continue
    if (!animationsByName.has(displayName)) animationsByName.set(displayName, [])
    animationsByName.get(displayName).push(item)
  }

  const options = []
  for (const [displayName, candidates] of animationsByName) {
    const selectedByComponent = new Map()
    for (const candidate of candidates) {
      const componentId = String(candidate.componentId || 'spine-0')
      const current = selectedByComponent.get(componentId)
      if (!current || candidate.name === `${displayName}${suffix}`) selectedByComponent.set(componentId, candidate)
    }
    const selected = [...selectedByComponent.entries()]
      .filter(([, candidate]) => candidate.name === `${displayName}${suffix}` || candidate.name === displayName)
      .sort(([a], [b]) => a.localeCompare(b, undefined, { numeric: true }))
    if (!selected.length) continue

    const stage = stageFor(displayName)
    const componentIds = []
    const animationNames = {}
    const idleNames = {}
    const stageIdleNames = {}
    for (const [componentId] of selected) {
      const idleName = stage
        ? [`idle${stage}${suffix}`, `idle${stage}`].find(name =>
            available.some(candidate => String(candidate.componentId || 'spine-0') === componentId && candidate.name === name)
          ) || ''
        : ''
      if (stage && !idleName) continue
      componentIds.push(componentId)
      animationNames[componentId] = selected.find(([id]) => id === componentId)[1].name
      idleNames[componentId] = displayName.startsWith('mix') ? idleName : ''
      stageIdleNames[componentId] = idleName
    }
    if (!componentIds.length) continue

    const primary = selected.find(([componentId]) => componentIds.includes(componentId))?.[1]
    options.push({
      id: displayName,
      name: primary.name,
      label: displayName,
      stage,
      componentIds,
      animationNames,
      idleNames,
      stageIdleNames,
    })
  }
  return options.sort((a, b) =>
    (a.stage ?? 99) - (b.stage ?? 99) ||
    a.id.localeCompare(b.id, undefined, { numeric: true })
  )
})
const selectedFatedGuestAnimationOption = computed(() => fatedGuestAnimationOptions.value.find(item => item.id === selectedFatedGuestAnimation.value) || null)
const selectedFatedGuestAnimationIndex = computed(() => fatedGuestAnimationOptions.value.findIndex(item => item.id === selectedFatedGuestAnimation.value))
const canSelectPreviousFatedGuestAnimation = computed(() => selectedFatedGuestAnimationIndex.value > 0)
const canSelectNextFatedGuestAnimation = computed(() => selectedFatedGuestAnimationIndex.value >= 0 && selectedFatedGuestAnimationIndex.value < fatedGuestAnimationOptions.value.length - 1)
const mobilePanel = ref('')
const changelogOpen = ref(false)
const couponModalOpen = ref(false)
const appBasePath = import.meta.env.BASE_URL.endsWith('/') ? import.meta.env.BASE_URL : `${import.meta.env.BASE_URL}/`
const appBasePrefix = appBasePath === '/' ? '' : appBasePath.replace(/\/+$/, '')
const couponRoutePath = `${appBasePath}coupon`
let routeSyncing = false
let routeUpdateQueued = false
let replaceRouteOnNextUpdate = false
let pendingScreenshotRoute = false
let pendingRouteAnimation = ''
function routeSegmentsFromLocation() {
  const pathname = window.location.pathname
  const localPath = appBasePrefix && pathname.startsWith(appBasePrefix) ? pathname.slice(appBasePrefix.length) : pathname
  return localPath.split('/').filter(Boolean).map(part => { try { return decodeURIComponent(part) } catch { return part } })
}
function currentAppRoutePath() {
  if (couponModalOpen.value) return couponRoutePath
  if (changelogOpen.value) return `${appBasePath}changelog`
  const parts = []
  if (activeTab.value !== 'viewer') parts.push(activeTab.value)
  else if (!characterOpened.value) return appBasePath
  else if (activeSpineSet.value === 'illustration') {
    parts.push('illustration', selectedIllustration.value)
    if (selectedAnimation.value) parts.push(selectedAnimation.value)
  } else if (activeSpineSet.value === 'accessories') {
    parts.push('accessory', selectedAccessory.value)
    if (selectedAnimation.value) parts.push(selectedAnimation.value)
  } else {
    parts.push('character', selectedCharacter.value)
    parts.push(activeSpineSet.value === 'dating' ? 'fated-guest' : activeSpineSet.value === 'ultimate' ? 'ultimate' : 'standard')
    if (activePreviewMode.value === 'fullUltimate') parts.push('full', selectedAnimationVersion.value)
    else if (activePreviewMode.value === 'fullFatedGuest') parts.push('full', selectedFatedGuestVersion.value, selectedFatedGuestAnimation.value || 'default')
    else if (selectedAnimation.value) parts.push(selectedAnimation.value)
  }
  if (activeCatalogMode.value === 'layers') parts.push('layers')
  if (screenshotModalOpen.value) parts.push('screenshot')
  return `${appBasePath}${parts.map(part => encodeURIComponent(String(part))).join('/')}`
}
function updateAppRoute() {
  if (routeSyncing || routeUpdateQueued) return
  routeUpdateQueued = true
  queueMicrotask(() => {
    routeUpdateQueued = false
    if (routeSyncing) return
    const nextPath = currentAppRoutePath()
    if (window.location.pathname === nextPath) { replaceRouteOnNextUpdate = false; return }
    if (replaceRouteOnNextUpdate) {
      window.history.replaceState({ viewerRoute: true }, '', nextPath)
      replaceRouteOnNextUpdate = false
    } else window.history.pushState({ viewerRoute: true }, '', nextPath)
  })
}
function openCouponCenter() { couponModalOpen.value = true }
function closeCouponCenter() {
  replaceRouteOnNextUpdate = true
  couponModalOpen.value = false
}
function syncAppRoute() {
  const rawParts = routeSegmentsFromLocation()
  const screenshotRequested = rawParts.at(-1) === 'screenshot'
  const parts = screenshotRequested ? rawParts.slice(0, -1) : rawParts
  const layersRequested = parts.at(-1) === 'layers'
  if (layersRequested) parts.pop()
  routeSyncing = true
  activeCatalogMode.value = layersRequested ? 'layers' : 'animations'
  pendingScreenshotRoute = screenshotRequested
  if (screenshotModalOpen.value && !screenshotRequested) {
    screenshotPreviewRequest++
    screenshotPreviewBusy.value = false
    revokeScreenshotPreview()
  }
  couponModalOpen.value = parts[0] === 'coupon'
  changelogOpen.value = parts[0] === 'changelog'
  if (couponModalOpen.value || changelogOpen.value) {
    screenshotModalOpen.value = false
    routeSyncing = false
    return
  }
  screenshotModalOpen.value = false
  if (parts[0] === 'library' || parts[0] === 'collections') {
    activeTab.value = parts[0]
    characterOpened.value = false
  } else if (parts[0] === 'character' && parts[1] && characterRegistry[parts[1]]) {
    activeTab.value = 'viewer'
    characterOpened.value = true
    selectedCharacter.value = parts[1]
    const set = parts[2] || 'standard'
    activeSpineSet.value = set === 'ultimate' ? 'ultimate' : set === 'fated-guest' ? 'dating' : 'character'
    activePreviewMode.value = 'spine'
    selectedAnimation.value = ''
    selectedFatedGuestAnimation.value = ''
    pendingRouteAnimation = ''
    if (set === 'ultimate' && parts[3] === 'full') {
      activePreviewMode.value = 'fullUltimate'
      selectedAnimationVersion.value = parts[4] || 'uncensored'
    } else if (set === 'fated-guest' && parts[3] === 'full') {
      activePreviewMode.value = 'fullFatedGuest'
      selectedFatedGuestVersion.value = parts[4] || 'uncensored'
      selectedFatedGuestAnimation.value = parts[5] && parts[5] !== 'default' ? parts[5] : ''
    } else {
      pendingRouteAnimation = parts[3] || ''
      selectedAnimation.value = pendingRouteAnimation
    }
    availableAnimations.value = []
    ultimateAnimationsLoaded.value = false
    fatedGuestAnimations.value = []
    fatedGuestAnimationsLoaded.value = false
  } else if (parts[0] === 'illustration' && parts[1]) {
    activeTab.value = 'viewer'
    characterOpened.value = true
    activeSpineSet.value = 'illustration'
    activePreviewMode.value = 'spine'
    selectedIllustration.value = parts[1]
    pendingRouteAnimation = parts[2] || ''
    selectedAnimation.value = pendingRouteAnimation
  } else if (parts[0] === 'accessory' && parts[1]) {
    activeTab.value = 'viewer'
    characterOpened.value = true
    activeSpineSet.value = 'accessories'
    activePreviewMode.value = 'spine'
    selectedAccessory.value = parts[1]
    pendingRouteAnimation = parts[2] || ''
    selectedAnimation.value = pendingRouteAnimation
  } else {
    activeTab.value = 'viewer'
    characterOpened.value = false
    activeSpineSet.value = 'character'
    activePreviewMode.value = 'spine'
  }
  routeSyncing = false
}
const couponClaiming = ref(false)
const couponNicknameStorageKey = 'browndust2-l2d-viewer-coupon-nickname'
const couponResultsStorageKey = 'browndust2-l2d-viewer-coupon-results'
const couponNickname = ref((() => { try { return window.localStorage.getItem(couponNicknameStorageKey) || '' } catch { return '' } })())
const couponResultStore = ref((() => { try { const value = JSON.parse(window.localStorage.getItem(couponResultsStorageKey) || '{}'); return value && typeof value === 'object' ? value : {} } catch { return {} } })())
const couponList = [
  { code: 'BURAJORADILABO26', reward: '3 Draw Tickets', rewardRu: '3 Draw Tickets', expires: '30/12/2026', expiresAt: '2026-12-30T17:59:00+03:00' },
  { code: '2026BD2DEC', reward: '3 Draw Tickets', rewardRu: '3 Draw Tickets', expires: '31/12/2026', expiresAt: '2026-12-31T17:59:00+03:00' },
  { code: 'BD2RADIOWOLF', reward: '3 Draw Tickets', rewardRu: '3 Draw Tickets', expires: '31/12/2026', expiresAt: '2026-12-31T17:59:00+03:00' },
  { code: 'BD2RADIOSANTA', reward: '3 Draw Tickets', rewardRu: '3 Draw Tickets', expires: '31/01/2027', expiresAt: '2027-01-31T17:59:00+03:00' },
  { code: '2701BD2TYR', reward: '3 Draw Tickets', rewardRu: '3 Draw Tickets', expires: '31/01/2027', expiresAt: '2027-01-31T17:59:00+03:00' },
  { code: '2027HNYMASTER', reward: '10 Draw Tickets', rewardRu: '10 Draw Tickets', expires: '04/01/2027', expiresAt: '2027-01-04T17:59:00+03:00' },
  { code: 'BD2RADIOHNY27', reward: '3 Draw Tickets', rewardRu: '3 Draw Tickets', expires: '28/02/2027', expiresAt: '2027-02-28T17:59:00+03:00' },
  { code: 'COFFEEWITHMASTER', reward: '600 Dias + Coffee & Churros', rewardRu: '600 Dias + Coffee & Churros', expires: 'Permanent', expiresRu: 'Бессрочный' },
  { code: 'BD22026SUMMER', reward: 'Refining Powder x100k', rewardRu: 'Refining Powder x100k', expires: 'Permanent', expiresRu: 'Бессрочный' },
  { code: 'SQUARE1000DEKO', reward: 'Deco Coin x1000', rewardRu: 'Deco Coin x1000', expires: 'Permanent', expiresRu: 'Бессрочный' },
  { code: 'BD2025SUMMER', reward: '5* Contract x1', rewardRu: '5* Contract x1', expires: 'Permanent', expiresRu: 'Бессрочный' },
  { code: 'Waiting4legend', reward: 'Venomous Touch III x1', rewardRu: 'Venomous Touch III x1', expires: 'Permanent', expiresRu: 'Бессрочный' },
]
const couponNow = ref(Date.now())
const activeCouponList = computed(() => {
  const now = couponNow.value
  return couponList.filter(coupon => {
    const startsAt = coupon.startsAt ? Date.parse(coupon.startsAt) : 0
    const expiresAt = coupon.expiresAt ? Date.parse(coupon.expiresAt) : Infinity
    return startsAt <= now && expiresAt > now
  })
})
let couponExpiryTimer
function refreshCouponNow() { couponNow.value = Date.now() }
onMounted(() => {
  refreshCouponNow()
  document.addEventListener('pointerdown', closeExportFpsMenuOnOutside)
  couponExpiryTimer = window.setInterval(refreshCouponNow, 5000)
  window.addEventListener('focus', refreshCouponNow)
  document.addEventListener('visibilitychange', refreshCouponNow)
})
onBeforeUnmount(() => {
  stopExportTimelineDrag()
  document.removeEventListener('pointerdown', closeExportFpsMenuOnOutside)
  closeExportFpsMenu()
  if (couponExpiryTimer) window.clearInterval(couponExpiryTimer)
  window.removeEventListener('focus', refreshCouponNow)
  document.removeEventListener('visibilitychange', refreshCouponNow)
})
const couponRedeemApi = 'https://bd2-coupon-proxy.bd2viewer.workers.dev/'
function couponResultKey(nickname, code) { return `${nickname.trim()}::${code}` }
function couponStatus(code) { return couponResultStore.value[couponResultKey(couponNickname.value, code)]?.status || '' }
function couponStatusDetail(code) { return couponResultStore.value[couponResultKey(couponNickname.value, code)]?.detail || '' }
function couponStatusLabel(code) {
  const labels = { success: 'Claimed', already: 'Already claimed', expired: 'Expired', invalid: 'Invalid code', nickname: 'Nickname not found', limit: 'Usage limit reached', network: 'Connection error', error: 'Connection error', claiming: 'Claiming...' }
  return t(labels[couponStatus(code)] || 'Not claimed')
}
function saveCouponNickname() {
  try { window.localStorage.setItem(couponNicknameStorageKey, couponNickname.value.trim()) } catch {  }
}
function saveCouponResult(nickname, code, status, detail = '') {
  couponResultStore.value = { ...couponResultStore.value, [couponResultKey(nickname, code)]: { status, detail: String(detail || '').slice(0, 180) } }
  try { window.localStorage.setItem(couponResultsStorageKey, JSON.stringify(couponResultStore.value)) } catch {  }
}
function getCouponResultStatus(response, httpOk) {
  if (httpOk && response?.success === true) return 'success'
  const error = String(response?.error || response?.code || response?.message || '').toLowerCase().replace(/[^a-z0-9]/g, '')
  if (error.includes('alreadyused') || error.includes('alreadyredeemed') || error.includes('alreadyclaimed')) return 'already'
  if (error.includes('expired')) return 'expired'
  if (error.includes('incorrectuser') || error.includes('nickname') || error.includes('usernotfound')) return 'nickname'
  if (error.includes('exceededuses') || error.includes('limit')) return 'limit'
  if (error.includes('invalidcode') || error.includes('validationfailed') || error.includes('unavailablecode')) return 'invalid'
  return 'error'
}
async function claimAllCoupons() {
  const nickname = couponNickname.value.trim()
  if (!nickname || couponClaiming.value) return
  saveCouponNickname()
  couponClaiming.value = true
  try {
    const couponsToClaim = activeCouponList.value
    for (let index = 0; index < couponsToClaim.length; index += 1) {
      const coupon = couponsToClaim[index]
      const now = Date.now()
      if ((coupon.startsAt && Date.parse(coupon.startsAt) > now) || (coupon.expiresAt && Date.parse(coupon.expiresAt) <= now)) continue
      const previous = couponResultStore.value[couponResultKey(nickname, coupon.code)]?.status
      if (previous === 'success' || previous === 'already') continue
      saveCouponResult(nickname, coupon.code, 'claiming')
      try {
        const response = await fetch(couponRedeemApi, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ appId: 'bd2-live', userId: nickname, code: coupon.code }),
        })
        const raw = await response.text()
        let payload = {}
        try { payload = raw ? JSON.parse(raw) : {} } catch { payload = { error: raw } }
        const detail = String(payload?.error || payload?.code || payload?.message || (!response.ok ? `HTTP ${response.status}` : payload?.success === false ? JSON.stringify(payload) : '') || '').trim()
        saveCouponResult(nickname, coupon.code, getCouponResultStatus(payload, response.ok), detail)
      } catch (error) {
        console.error('Coupon redemption failed:', error)
        saveCouponResult(nickname, coupon.code, 'network', error?.message || 'Fetch failed')
      }
      if (index < couponsToClaim.length - 1) await new Promise(resolve => window.setTimeout(resolve, 900))
    }
  } finally {
    couponClaiming.value = false
  }
}
const assetBaseUrl = import.meta.env.BASE_URL
const siteLogoUrl = resolvePublicFinalUrl('site-logo.jpg')
function getCharacterFolderName(character, id) {
  if (id === 'ellin') return 'Ellin'
  if (character.assetFolder) return character.assetFolder
  return [character.charName, character.costumeName].filter(Boolean).join(' ').replace(/\s*\(Npc\)\s*/gi, ' ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/['’]/g, '').replace(/&/g, ' And ').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_+|_+$/g, '').replace(/_+/g, '_')
}
function returnToStart() {
  window.location.reload()
}
const jp18VoiceIds = ['003502', '003694', '004292', '061103', '061492', '065193', '067592', '067804', '068002', '068092']
const audioLanguage = ref(typeof window !== 'undefined' && ['JP', 'KR', 'JP_R18'].includes(window.localStorage.getItem('browndust2-l2d-viewer-audio-language')) ? window.localStorage.getItem('browndust2-l2d-viewer-audio-language') : 'JP')
const search = ref('')
const caseSensitive = ref(false)
const activeFilters = ref([])
const pendingFilters = ref([])
const filtersOpen = ref(false)
const filtersAreaRef = ref(null)
const activeCatalogMode = ref('animations')
const availableLayers = ref([])
const layerVisibility = ref({})
const layerUndoStack = ref([])
const desktopUndoLayerButtonRef = ref(null)
const mobileUndoLayerButtonRef = ref(null)
const layerPickMode = ref(false)
const sortBy = ref('name-asc')
const selectedCharacter = ref('003393')
const characterOpened = ref(false)
const activeSpineSet = ref('character')
const selectedGluringAsset = ref('')
const datingAnimationSets = ref({})
const selectedIllustration = ref(illustSpecialRegistry[0]?.id || '')
const selectedIllustrationData = computed(() => illustSpecialRegistry.find(item => item.id === selectedIllustration.value) || illustSpecialRegistry[0] || null)
const selectedAccessory = ref(accessoryRegistry[0]?.id || '')
const selectedAccessoryData = computed(() => accessoryRegistry.find(item => item.id === selectedAccessory.value) || accessoryRegistry[0] || null)
const selectedCharacterData = computed(() => characterRegistry[selectedCharacter.value] || characterRegistry['000101'])
const availableVoiceLanguages = computed(() => (activePreviewMode.value === 'fullFatedGuest' || jp18VoiceIds.includes(selectedCharacter.value)) ? ['JP', 'KR', 'JP_R18'] : ['JP', 'KR'])
const hasFullUltimate = computed(() => selectedCharacterData.value.cutsceneRuntimeVersion === '4.2' && Boolean(selectedCharacterData.value.cutscene) && String(selectedCharacterData.value.cutsceneFolder || '').includes('full_ultimate_'))
const hasAnimationVersions = computed(() => Array.isArray(selectedCharacterData.value.animationVersions) && selectedCharacterData.value.animationVersions.length > 0)
const hasFatedGuestSceneVersions = computed(() => Array.isArray(selectedCharacterData.value.fatedGuestVersions) && selectedCharacterData.value.fatedGuestVersions.length > 0)
const hasGluringAssets = computed(() => Array.isArray(selectedCharacterData.value.gluringAssets) && selectedCharacterData.value.gluringAssets.length > 0)
const gluringAssets = computed(() => selectedCharacterData.value.gluringAssets || [])
const orderedFatedGuestVersions = computed(() => [...(selectedCharacterData.value.fatedGuestVersions || [])].sort((a, b) => {
  const order = { uncensored: 0, 'one-store': 1, original: 2 }
  return (order[a.id] ?? 99) - (order[b.id] ?? 99)
}))
const fatedGuestScenePaths = computed(() => {
  const characterId = selectedCharacter.value
  const character = selectedCharacterData.value
  const folderName = getCharacterFolderName(character, characterId)
  const fileName = character.fatedGuestSceneFile || `fg${characterId}.json`
  return Object.fromEntries((character.fatedGuestVersions || []).map(version => [version.id, `${characterId}/${folderName}/dating/versions/${version.id}/${fileName}`]))
})
const selectedCharacterName = computed(() => activeSpineSet.value === 'illustration' ? (selectedIllustrationData.value?.label || 'Special Illustrations') : activeSpineSet.value === 'accessories' ? `${t('Accessory')} ${selectedAccessoryData.value?.id || ''}`.trim() : selectedCharacterData.value.charName)
const activeCostumeTitle = computed(() => activeSpineSet.value === 'illustration' ? (selectedIllustrationData.value?.label || 'Special Illustrations') : activeSpineSet.value === 'accessories' ? `${t('Accessory')} ${selectedAccessoryData.value?.id || ''}`.trim() : [selectedCharacterData.value.costumeName, selectedCharacterData.value.charName.replace(/\s*\(npc\)$/i, '')].filter(Boolean).join(' '))
const timelineHoverProgress = ref(0)
const activeComposites = computed(() => activeSpineSet.value === 'ultimate' ? (cutsceneMappings[selectedCharacter.value] || []) : [])
const characterAssetRoot = computed(() => {
  const character = selectedCharacterData.value
  const folderName = getCharacterFolderName(character, selectedCharacter.value)
  return `${assetBaseUrl}${selectedCharacter.value}/${folderName}/`
})
const fullUltimateScenePath = computed(() => {
  const characterId = selectedCharacter.value
  const sceneId = selectedCharacterData.value.cutsceneSceneId || characterId
  const folderName = getCharacterFolderName(selectedCharacterData.value, characterId)
  return `${characterId}/${folderName}/cutscene/cutscene${sceneId}.json`
})
const multiDatingVariants = computed(() => selectedCharacterData.value.datingVariants || [])
const activeDatingVariant = computed(() => {
  if (activeSpineSet.value !== 'dating') return ''
  const keyVariant = selectedAnimation.value.includes('::') ? selectedAnimation.value.split('::')[0] : ''
  return keyVariant || multiDatingVariants.value[0] || selectedCharacterData.value.dating || ''
})
const activeAssetBase = computed(() => {
  if (activeSpineSet.value === 'accessories') {
    const item = selectedAccessoryData.value
    return item ? `${assetBaseUrl}avatarbodyaccessory/${item.asset}` : ''
  }
  if (activeSpineSet.value === 'illustration') {
    const item = selectedIllustrationData.value
    return item ? `${assetBaseUrl}illust_special/${item.folder}/${item.asset}` : ''
  }
  const character = selectedCharacterData.value
  const root = characterAssetRoot.value
  if (activeSpineSet.value === 'ultimate') {
    const cutsceneFolder = character.cutsceneFolder || 'cutscene'
    return character.cutscene ? root + `${cutsceneFolder}/${character.cutscene}` : ''
  }
  if (activeSpineSet.value === 'gluring') {
    const item = (character.gluringAssets || []).find(asset => asset.id === selectedGluringAsset.value) || character.gluringAssets?.[0]
    return item?.asset ? root + item.asset : ''
  }
  if (activeSpineSet.value === 'dating') { const datingAsset = activeDatingVariant.value || character.dating; return datingAsset ? root + `dating/${datingAsset}` : '' }
  return root + character.spine
})
const previewAnimation = computed(() => activeSpineSet.value === 'dating' && selectedAnimation.value.includes('::') ? selectedAnimation.value.slice(selectedAnimation.value.indexOf('::') + 2) : selectedAnimation.value)
const datingAnimationCatalog = computed(() => multiDatingVariants.value.flatMap(variant => (datingAnimationSets.value[variant] || []).map(name => ({ key: `${variant}::${name}`, label: name }))))
const selectedAudioBase = computed(() => {
  const character = selectedCharacterData.value
  if (!character.audio || !/^\d+(?:_c)?$/i.test(selectedCharacter.value)) return ''
  const folderName = getCharacterFolderName(character, selectedCharacter.value)
  const language = audioLanguage.value === 'JP_R18'
    ? (jp18VoiceIds.includes(selectedCharacter.value) ? 'JP_18' : 'JP')
    : audioLanguage.value
  return `${assetBaseUrl}${selectedCharacter.value}/${folderName}/${language}/${character.audio}`
})
const selectedMotion = ref('Idle')
const playing = ref(true)
const showImport = ref(false)
const importedFiles = ref([])
const spineFiles = ref([])
const availableAnimations = ref([])
const ultimateAnimationsLoaded = ref(false)
const selectedAnimation = ref('')
const availableSkins = ref([])
const selectedSkin = ref('')
const skinMenuOpen = ref(false)
const layerSearch = ref('')
const filteredLayers = computed(() => {
  const query = layerSearch.value.trim().toLocaleLowerCase()
  return query ? availableLayers.value.filter((name) => name.toLocaleLowerCase().includes(query)) : availableLayers.value
})
const importError = ref('')
const loopPlayback = ref(true)
const previewScale = ref(100)
const playbackSpeed = ref(1)
const isFavorite = ref(false)
const stageRef = ref(null)
const spinePreviewRef = ref(null)
const isScreenshotting = ref(false)
const isFullscreen = ref(false)
const fullscreenControlsHidden = ref(false)
const fullscreenFallback = ref(false)
let previousBodyOverflow = ''
const transparentScreenshot = ref(false)
const useCurrentCameraForExport = ref(false)
const screenshotModalOpen = ref(false)
const screenshotWidth = ref(3000)
const screenshotHeight = ref(3000)
// Keep the full-frame render size separate from the displayed cropped output size.
const screenshotBaseWidth = ref(3000)
const screenshotBaseHeight = ref(3000)
const screenshotPreviewUrl = ref('')
const screenshotOriginalPreviewUrl = ref('')
const screenshotOriginalWidth = ref(3000)
const screenshotOriginalHeight = ref(3000)
const screenshotCrop = ref({ x: 0, y: 0, width: 1, height: 1 })
const screenshotCropApplied = ref(false)
const screenshotPreviewBusy = ref(false)
const screenshotError = ref('')
const screenshotPreviewImage = ref(null)
const screenshotCropDragging = ref(false)
const screenshotCropPointer = ref({ x: 0, y: 0 })
const screenshotSelectionResolution = computed(() => {
  const crop = screenshotCrop.value
  const left = Math.max(0, Math.min(screenshotBaseWidth.value - 1, Math.round(crop.x * screenshotBaseWidth.value)))
  const top = Math.max(0, Math.min(screenshotBaseHeight.value - 1, Math.round(crop.y * screenshotBaseHeight.value)))
  const right = Math.max(left + 1, Math.min(screenshotBaseWidth.value, Math.round((crop.x + crop.width) * screenshotBaseWidth.value)))
  const bottom = Math.max(top + 1, Math.min(screenshotBaseHeight.value, Math.round((crop.y + crop.height) * screenshotBaseHeight.value)))
  return { width: right - left, height: bottom - top }
})
let screenshotPreviewRequest = 0
let screenshotCropStart = null
const isExportingAnimation = ref(false)
const exportMenuOpen = ref(false)
const exportMenuRef = ref(null)
const exportModalOpen = ref(false)
const exportFormat = ref('webm')
const exportTransparent = ref(false)
const exportWidth = ref(1280)
const exportHeight = ref(720)
const exportFpsOptions = computed(() => exportFormat.value === 'gif' ? [24, 30, 50] : [24, 30, 60])
const exportFps = ref(60)
function setExportFormat(format) {
  if (!['webm', 'gif', 'frames'].includes(format)) return
  exportFormat.value = format
  if (!exportFpsOptions.value.includes(exportFps.value)) {
    exportFps.value = format === 'gif' ? 30 : 60
  }
}
const exportFpsMenuOpen = ref(false)
const exportFpsMenuRef = ref(null)
const exportFpsMenuPosition = ref({ top: 0, left: 0 })
function updateExportFpsMenuPosition(menuHeight = 168) {
  const trigger = exportFpsMenuRef.value?.querySelector('.animation-export-fps-trigger')
  if (!trigger) return
  const rect = trigger.getBoundingClientRect()
  const gap = 6
  const belowTop = rect.bottom + gap
  const top = belowTop + menuHeight <= window.innerHeight - 8
    ? belowTop
    : Math.max(8, rect.top - menuHeight - gap)
  const maxLeft = Math.max(8, window.innerWidth - 124)
  const left = Math.max(8, Math.min(maxLeft, rect.right - 116))
  exportFpsMenuPosition.value = {
    top: Math.round(top),
    left: Math.round(left),
  }
}
function handleExportFpsMenuViewportChange() {
  const popover = document.querySelector('.animation-export-fps-popover')
  updateExportFpsMenuPosition(popover?.getBoundingClientRect().height || 168)
}
function closeExportFpsMenu() {
  if (!exportFpsMenuOpen.value) return
  exportFpsMenuOpen.value = false
  window.removeEventListener('resize', handleExportFpsMenuViewportChange)
  window.removeEventListener('scroll', handleExportFpsMenuViewportChange, true)
}
function selectExportFps(rate) {
  const selectedRate = Number(rate)
  if (!exportFpsOptions.value.includes(selectedRate)) return
  exportFps.value = selectedRate
  closeExportFpsMenu()
}
async function toggleExportFpsMenu() {
  if (exportFpsMenuOpen.value) {
    closeExportFpsMenu()
    return
  }
  exportFpsMenuOpen.value = true
  updateExportFpsMenuPosition()
  window.addEventListener('resize', handleExportFpsMenuViewportChange)
  window.addEventListener('scroll', handleExportFpsMenuViewportChange, true)
  await nextTick()
  const popover = document.querySelector('.animation-export-fps-popover')
  if (popover) updateExportFpsMenuPosition(popover.getBoundingClientRect().height)
}
const exportError = ref('')
const exportProgress = ref(0)
const exportPreviewUrl = ref('')
const exportPreviewLoading = ref(false)
const exportPreviewCanvas = ref(null)
let exportPreviewSourceCanvas = null
let exportPreviewCaptureToken = 0
let exportPreviewFrame = 0
const exportPreviewProgress = ref(0)
const exportPreviewDuration = ref(0)
const exportRangeStart = ref(0)
const exportRangeEnd = ref(0)
const audioMenuOpen = ref(false)
const audioMenuRef = ref(null)
const voiceLanguageMenuOpen = ref(false)
const voiceLanguageMenuRef = ref(null)
const volumeSliderOpen = ref(false)
const volumeLevel = ref(Number(window.localStorage.getItem('browndust2-l2d-viewer-volume') ?? 0.8))
const volumeMuted = ref(window.localStorage.getItem('browndust2-l2d-viewer-muted') === 'true')
const effectiveVolume = computed(() => volumeMuted.value ? 0 : volumeLevel.value)
function setVolume(value) { const next = Math.max(0, Math.min(1, Number(value))); if (next > 0) volumeLevel.value = next; volumeMuted.value = next === 0; try { window.localStorage.setItem('browndust2-l2d-viewer-volume', String(volumeLevel.value)); window.localStorage.setItem('browndust2-l2d-viewer-muted', String(volumeMuted.value)) } catch {} }
function toggleMute() { volumeMuted.value = !volumeMuted.value; try { window.localStorage.setItem('browndust2-l2d-viewer-muted', String(volumeMuted.value)) } catch {} }
let fullscreenHideTimer = 0
const playbackProgress = ref(0)
const animationDuration = ref(0)
function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  const minutes = Math.floor(seconds / 60)
  const remainder = Math.floor(seconds % 60).toString().padStart(2, '0')
  return `${minutes}:${remainder}`
}
const characters = Object.entries(characterRegistry).map(([id, item]) => ({
  id, charName: item.charName, displayName: item.charName.replace(/\s*\(npc\)$/i, ''), costumeName: item.costumeName === '???' ? '' : item.costumeName,
  icon: characterIcons[item.icon || id] || characterIcons.unknown, code: id, gluringAssets: item.gluringAssets || [], hasGluring: Boolean(item.gluringAssets?.length), hasUltimate: Boolean(item.cutscene), hasDating: Boolean(item.dating), isNpc: /\(npc\)$/i.test(item.charName) || /^npc_/i.test(item.spine || ''),
  initials: item.charName.replace(/\s*\(Npc\)$/i, '').split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase(),
}))
const motions = [
  { name: 'Idle', detail: 'Default loop', icon: Activity },
  { name: 'Attack', detail: 'Combat sequence', icon: WandSparkles },
  { name: 'Skill', detail: 'Special ability', icon: Sparkles },
  { name: 'Victory', detail: 'End animation', icon: Clapperboard },
]
const filteredCharacters = computed(() => {
  const query = caseSensitive.value ? search.value.trim() : search.value.trim().toLocaleLowerCase()
  const characterFilters = activeFilters.value.filter((filter) => ['FG', 'U', 'GL', 'PC', 'NPC'].includes(filter))
  const filtered = characters.filter((item) => {
    const haystack = `${item.charName} ${item.costumeName} ${item.id}`
    const searchable = caseSensitive.value ? haystack : haystack.toLocaleLowerCase()
    const matchesSearch = !query || searchable.includes(query)
    const isNpc = item.isNpc
    const matchesFilters = activeFilters.value.length === 0 || characterFilters.some((filter) => {
      if (filter === 'FG') return item.hasDating
      if (filter === 'U') return item.hasUltimate
      if (filter === 'GL') return item.hasGluring
      if (filter === 'PC') return !isNpc
      if (filter === 'NPC') return isNpc
      return false
    })
    return matchesSearch && matchesFilters
  })
  return filtered.sort((a, b) => {
    const priority = ['003393', '060707', '003303', '003892', '061092', '300701']
    const priorityDifference = priority.indexOf(a.id) - priority.indexOf(b.id)
    if (priorityDifference !== 0 && (priority.includes(a.id) || priority.includes(b.id))) {
      return priority.indexOf(a.id) === -1 ? 1 : priority.indexOf(b.id) === -1 ? -1 : priorityDifference
    }
    if (sortBy.value === 'name-desc') return b.charName.localeCompare(a.charName)
    if (sortBy.value === 'id-asc') return a.id.localeCompare(b.id, undefined, { numeric: true })
    if (sortBy.value === 'id-desc') return b.id.localeCompare(a.id, undefined, { numeric: true })
    return a.charName.localeCompare(b.charName)
  })
})
const filteredIllustrations = computed(() => {
  const query = caseSensitive.value ? search.value.trim() : search.value.trim().toLocaleLowerCase()
  return illustSpecialRegistry.filter(item => {
    const value = `${item.label} ${item.id}`
    return !query || (caseSensitive.value ? value : value.toLocaleLowerCase()).includes(query)
  }).sort((a, b) => a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' }))
})
const filteredAccessories = computed(() => {
  const query = caseSensitive.value ? search.value.trim() : search.value.trim().toLocaleLowerCase()
  return accessoryRegistry.filter(item => {
    const value = `${t('Accessory')} ${item.id} ${item.asset}`
    return !query || (caseSensitive.value ? value : value.toLocaleLowerCase()).includes(query)
  }).sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
})
const filteredCatalogItems = computed(() => {
  if (!activeFilters.value.length) return filteredCharacters.value.map(item => ({ type: 'character', item }))
  const entries = []
  if (activeFilters.value.some(filter => ['FG', 'U', 'GL', 'PC', 'NPC'].includes(filter))) {
    entries.push(...filteredCharacters.value.map(item => ({ type: 'character', item })))
  }
  if (activeFilters.value.includes('AC')) entries.push(...filteredAccessories.value.map(item => ({ type: 'accessory', item })))
  if (activeFilters.value.includes('SI')) entries.push(...filteredIllustrations.value.map(item => ({ type: 'illustration', item })))
  return entries
})
const catalogHeading = computed(() => {
  const filters = activeFilters.value
  if (!filters.length) return t('CHARACTER LIST')
  const hasCharacters = filters.some(filter => ['FG', 'U', 'PC', 'NPC'].includes(filter))
  const categoryCount = [hasCharacters, filters.includes('AC'), filters.includes('SI')].filter(Boolean).length
  if (categoryCount > 1) return t('CATALOG')
  if (filters.includes('AC')) return t('ACCESSORIES')
  if (filters.includes('SI')) return t('Special Illustrations').toUpperCase()
  if (filters.includes('NPC') && !filters.includes('PC')) return t('NPCs').toUpperCase()
  if (filters.includes('PC') && !filters.includes('NPC')) return t('Playable Characters').toUpperCase()
  if (filters.includes('FG')) return t('Fated Guest').toUpperCase()
  if (filters.includes('U')) return t('Ultimate').toUpperCase()
  if (filters.includes('GL')) return t('Gluring').toUpperCase()
  return t('CHARACTER LIST')
})
function closeExportFpsMenuOnOutside(event) {
  const inTrigger = exportFpsMenuRef.value?.contains(event.target)
  const inPopover = event.target?.closest?.('.animation-export-fps-popover')
  if (!inTrigger && !inPopover) closeExportFpsMenu()
}
function setAudioLanguage(language) {
  audioLanguage.value = ['JP', 'KR', 'JP_R18'].includes(language) ? language : 'JP'
  try { window.localStorage.setItem('browndust2-l2d-viewer-audio-language', audioLanguage.value) } catch {  }
}
function openFilters() {
  pendingFilters.value = [...activeFilters.value]
  filtersOpen.value = !filtersOpen.value
}
function toggleFilter(filter) {
  pendingFilters.value = pendingFilters.value.includes(filter)
    ? pendingFilters.value.filter((item) => item !== filter)
    : [...pendingFilters.value, filter]
}
function toggleCatalogFilter(filter) {
  toggleFilter(filter)
}
function applyFilters() {
  activeFilters.value = [...pendingFilters.value]
  filtersOpen.value = false
}
function resetFilters() {
  activeFilters.value = []
  pendingFilters.value = []
  search.value = ''
  caseSensitive.value = false
  sortBy.value = 'name-asc'
  filtersOpen.value = false
}
function chooseCharacter(item) {
  layerPickMode.value = false
  activePreviewMode.value = 'spine'
  mobilePanel.value = ''
  skinMenuOpen.value = false
  layerSearch.value = ''
  availableLayers.value = []
  layerVisibility.value = {}
  selectedCharacter.value = item.id
  selectedGluringAsset.value = item.gluringAssets?.[0]?.id || ''
  selectedAnimationVersion.value = 'uncensored'
  selectedFatedGuestVersion.value = 'uncensored'
  fatedGuestAnimations.value = []
   fatedGuestAnimationsLoaded.value = false
   
  selectedFatedGuestAnimation.value = ''
  datingAnimationSets.value = {}
  characterOpened.value = true
  activeSpineSet.value = 'character'
  activeCatalogMode.value = 'animations'
  loopPlayback.value = true
  availableAnimations.value = []
  ultimateAnimationsLoaded.value = false
  selectedAnimation.value = ''
  availableSkins.value = []
  selectedSkin.value = ''
  importError.value = ''
}
function backToCharacters() {
  layerPickMode.value = false
  activePreviewMode.value = 'spine'
  characterOpened.value = false
  availableLayers.value = []
  layerVisibility.value = {}
  activeSpineSet.value = 'character'
  availableAnimations.value = []
  selectedAnimation.value = ''
  availableSkins.value = []
  selectedSkin.value = ''
  importError.value = ''
}
function selectAccessory(item) {
  mobilePanel.value = ''
  const changed = selectedAccessory.value !== item.id || activeSpineSet.value !== 'accessories'
  if (changed) layerPickMode.value = false
  selectedAccessory.value = item.id
  if (!changed) return
  if (activeSpineSet.value !== 'accessories') {
    selectSpineSet('accessories')
    return
  }
  availableAnimations.value = []
  selectedAnimation.value = ''
  availableSkins.value = []
  selectedSkin.value = ''
  availableLayers.value = []
  layerVisibility.value = {}
  importError.value = ''
}
function selectIllustration(item) {
  layerPickMode.value = false
  activePreviewMode.value = 'spine'
  mobilePanel.value = ''
  selectedIllustration.value = item.id
  activeSpineSet.value = 'illustration'
  activeCatalogMode.value = 'animations'
  skinMenuOpen.value = false
  loopPlayback.value = true
  playing.value = true
  spineFiles.value = []
  availableAnimations.value = []
  selectedAnimation.value = ''
  availableSkins.value = []
  selectedSkin.value = ''
  availableLayers.value = []
  layerVisibility.value = {}
  importError.value = ''
}
function selectSpineSet(set) {
  if (activeSpineSet.value !== set) layerPickMode.value = false
  activePreviewMode.value = set === 'ultimate' && hasFullUltimate.value ? 'fullUltimate' : set === 'dating' && hasFatedGuestSceneVersions.value ? 'fullFatedGuest' : 'spine'
  if (set === 'gluring' && !hasGluringAssets.value) return
  if (set === 'gluring' && !gluringAssets.value.some(asset => asset.id === selectedGluringAsset.value)) selectedGluringAsset.value = gluringAssets.value[0]?.id || ''
  if (set === 'dating' && hasFatedGuestSceneVersions.value) {
    selectedFatedGuestVersion.value = 'uncensored'
    fatedGuestAnimations.value = []
   fatedGuestAnimationsLoaded.value = false
   
    selectedFatedGuestAnimation.value = ''
  }
  skinMenuOpen.value = false
  if (set === 'illustration' || set === 'accessories') {
    filtersOpen.value = false
    if (activeSpineSet.value === set) { activeCatalogMode.value = 'animations'; return }
    activeSpineSet.value = set
    activeCatalogMode.value = 'animations'
    loopPlayback.value = true
    spineFiles.value = []
    availableAnimations.value = []
    selectedAnimation.value = ''
    availableSkins.value = []
    selectedSkin.value = ''
    availableLayers.value = []
    layerVisibility.value = {}
    importError.value = ''
    return
  }
  if (set === 'ultimate' && !selectedCharacterData.value.cutscene) return
  if (set === 'dating' && !selectedCharacterData.value.dating) return
  if (set === 'gluring' && !hasGluringAssets.value) return
  if (activeSpineSet.value === set) return
  filtersOpen.value = false
  if (set === 'ultimate') ultimateAnimationsLoaded.value = false
  activeSpineSet.value = set
  availableLayers.value = []
  layerVisibility.value = {}
  if (set === 'dating') datingAnimationSets.value = {}
  activeCatalogMode.value = 'animations'
  loopPlayback.value = true
  availableAnimations.value = []
  selectedAnimation.value = ''
  availableSkins.value = []
  selectedSkin.value = ''
  importError.value = ''
}
function onFiles(event) {
  const files = Array.from(event.target?.files || event.dataTransfer?.files || [])
  if (event.target?.value) event.target.value = ''
  const atlas = files.find((file) => file.name.toLowerCase().endsWith('.atlas'))
  const skeleton = files.find((file) => /\.(skel|json)$/i.test(file.name))
  const textures = files.filter((file) => /\.(png|webp)$/i.test(file.name))
  if (!atlas || !skeleton || !textures.length) {
    importError.value = 'Нужны .atlas, .skel (или .json) и все текстуры .png/.webp.'
    return
  }
  importError.value = ''
  spineFiles.value = files
  importedFiles.value = files.map((file) => file.name)
  selectedAnimation.value = ''
}
function onAnimations(names) {
  if (activeSpineSet.value === 'illustration') {
    availableAnimations.value = [...new Set((names || []).filter(Boolean))]
    selectedAnimation.value = pendingRouteAnimation && availableAnimations.value.includes(pendingRouteAnimation) ? pendingRouteAnimation : availableAnimations.value[0] || ''
    if (pendingRouteAnimation && availableAnimations.value.includes(pendingRouteAnimation)) pendingRouteAnimation = ''
    if (pendingScreenshotRoute) { pendingScreenshotRoute = false; void openScreenshotModal() }
    return
  }
  if (activeSpineSet.value === 'dating' && multiDatingVariants.value.length > 1) {
    const variant = activeDatingVariant.value || multiDatingVariants.value[0]
    setDatingVariantAnimations(variant, names)
    return
  }
  if (activeSpineSet.value === 'ultimate') ultimateAnimationsLoaded.value = true
  const compositeNames = activeComposites.value.map((entry) => entry.name).filter(Boolean)
  availableAnimations.value = [...new Set([...names, ...compositeNames])]
  names = availableAnimations.value
  selectedAnimation.value = pendingRouteAnimation && names.includes(pendingRouteAnimation)
    ? pendingRouteAnimation
    : activeSpineSet.value === 'ultimate'
      ? names[0] || ''
      : activeSpineSet.value === 'dating'
        ? names.find((name) => /^mix\d+$/i.test(name)) || names.find((name) => /idle/i.test(name)) || names[0] || ''
        : names.find((name) => /idle/i.test(name)) || names[0] || ''
  if (pendingRouteAnimation && names.includes(pendingRouteAnimation)) pendingRouteAnimation = ''
  if (pendingScreenshotRoute) { pendingScreenshotRoute = false; void openScreenshotModal() }
}
function setDatingVariantAnimations(variant, names) {
  datingAnimationSets.value = { ...datingAnimationSets.value, [variant]: [...new Set((names || []).filter(Boolean))] }
  availableAnimations.value = datingAnimationCatalog.value.map(item => item.key)
  const firstVariant = multiDatingVariants.value[0]
  if (!selectedAnimation.value && datingAnimationSets.value[firstVariant]?.length) {
    const firstNames = datingAnimationSets.value[firstVariant]
    const initial = firstNames.find(name => /^mix\d+$/i.test(name)) || firstNames.find(name => /idle/i.test(name)) || firstNames[0]
    selectedAnimation.value = `${firstVariant}::${initial}`
  }
}
function onDatingPreloadAnimations(variant, names) {
  if (activeSpineSet.value !== 'dating' || !multiDatingVariants.value.includes(variant)) return
  setDatingVariantAnimations(variant, names)
}
function onSkins(names, initialSkin = '') {
  const supportsSkinSelection = activeSpineSet.value === 'dating' || activeSpineSet.value === 'illustration'
  const selectableSkins = supportsSkinSelection ? [...new Set((names || []).filter(Boolean))] : []
  availableSkins.value = selectableSkins.length > 1 ? selectableSkins : []
  selectedSkin.value = selectableSkins.includes(initialSkin) ? initialSkin : selectableSkins[0] || initialSkin || ''
}
function activeLayerPreview() {
  if (activePreviewMode.value === 'fullUltimate') return fullUltimatePreviewRef.value
  if (activePreviewMode.value === 'fullFatedGuest') return fatedGuestPreviewRef.value
  return activePreviewMode.value === 'spine' ? spinePreviewRef.value : null
}
function onLayers(names) {
  const previous = layerVisibility.value
  availableLayers.value = [...new Set((names || []).filter(Boolean))].sort((a, b) => a.localeCompare(b))
  layerVisibility.value = Object.fromEntries(availableLayers.value.map((name) => [name, previous[name] !== false]))
  layerUndoStack.value = []
  availableLayers.value.forEach((name) => {
    if (layerVisibility.value[name] === false) activeLayerPreview()?.setLayerVisible(name, false)
  })
}
function onFatedGuestAnimations(items) {
  fatedGuestAnimations.value = Array.isArray(items) ? items : []
  fatedGuestAnimationsLoaded.value = true
  
  if (!fatedGuestAnimationOptions.value.some(item => item.id === selectedFatedGuestAnimation.value)) {
    selectedFatedGuestAnimation.value = fatedGuestAnimationOptions.value[0]?.id || ''
  }
}
function selectFatedGuestAnimation(id) {
  selectedFatedGuestAnimation.value = id || fatedGuestAnimationOptions.value[0]?.id || ''
}
function navigateFatedGuestAnimation(direction) {
  const nextIndex = selectedFatedGuestAnimationIndex.value + direction
  const next = fatedGuestAnimationOptions.value[nextIndex]
  if (!next) return
  selectFatedGuestAnimation(next.id)
}
function toggleLayerPickMode() { layerPickMode.value = !layerPickMode.value }
function saveLayerHistory() {
  layerUndoStack.value.push({ ...layerVisibility.value })
  if (layerUndoStack.value.length > 100) layerUndoStack.value.shift()
}
function applyLayerVisibility(snapshot) {
  layerVisibility.value = { ...snapshot }
  activeLayerPreview()?.setLayerVisibilitySnapshot?.(snapshot, availableLayers.value)
}
function resetViewerPositionAndLayers() {
  const preview = activeLayerPreview()
  preview?.resetView?.()
  const defaults = Object.fromEntries(availableLayers.value.map(name => [name, true]))
  layerVisibility.value = defaults
  layerUndoStack.value = []
  preview?.setLayerVisibilitySnapshot?.(defaults, availableLayers.value)
}
function undoLayerChange() {
  if (!layerUndoStack.value.length || !activeLayerPreview()) return
  applyLayerVisibility(layerUndoStack.value.pop())
}
function activateUndoLayerButton() {
  const buttons = [desktopUndoLayerButtonRef.value, mobileUndoLayerButtonRef.value]
    .filter((button) => button && !button.disabled)
  const button = buttons.find((candidate) => candidate.getClientRects().length > 0) || buttons[0]
  button?.click()
}
function toggleLayer(name) {
  if (!availableLayers.value.includes(name) || !activeLayerPreview()) return
  saveLayerHistory()
  const visible = layerVisibility.value[name] === false
  layerVisibility.value = { ...layerVisibility.value, [name]: visible }
  activeLayerPreview().setLayerVisible(name, visible)
}
function removeLayer(name) {
  if (!availableLayers.value.includes(name) || !activeLayerPreview()) return
  if (layerVisibility.value[name] === false) return
  saveLayerHistory()
  layerVisibility.value = { ...layerVisibility.value, [name]: false }
  activeLayerPreview().setLayerVisible(name, false)
}
function setAllLayers(visible) {
  if (!activeLayerPreview() || !availableLayers.value.length) return
  if (availableLayers.value.every((name) => (layerVisibility.value[name] !== false) === visible)) return
  saveLayerHistory()
  const next = { ...layerVisibility.value }
  availableLayers.value.forEach((name) => { next[name] = visible })
  layerVisibility.value = next
  activeLayerPreview().setAllLayersVisible?.(visible, availableLayers.value)
}
function onSpineError(message) {
  assetLoading.value = false
  importError.value = message
}
function selectRelativeAnimation(direction) {
  if (!availableAnimations.value.length) return
  const current = availableAnimations.value.indexOf(selectedAnimation.value)
  const next = current < 0 ? 0 : (current + direction + availableAnimations.value.length) % availableAnimations.value.length
  selectedAnimation.value = availableAnimations.value[next]
}
function activeScreenshotPreview() {
  if (activePreviewMode.value === 'fullUltimate') return fullUltimatePreviewRef.value
  if (activePreviewMode.value === 'fullFatedGuest') return fatedGuestPreviewRef.value
  return spinePreviewRef.value
}
function revokeScreenshotPreview() {
  const urls = new Set([screenshotPreviewUrl.value, screenshotOriginalPreviewUrl.value].filter(Boolean))
  urls.forEach((url) => URL.revokeObjectURL(url))
  screenshotPreviewUrl.value = ''
  screenshotOriginalPreviewUrl.value = ''
}
async function refreshScreenshotPreview() {
  const preview = activeScreenshotPreview()
  if (!preview?.saveScreenshot || screenshotPreviewBusy.value) return
  const request = ++screenshotPreviewRequest
  screenshotPreviewBusy.value = true
  screenshotError.value = ''
  try {
    const blob = await preview.saveScreenshot({
      transparent: transparentScreenshot.value,
      useCurrentCamera: useCurrentCameraForExport.value,
      width: screenshotBaseWidth.value,
      height: screenshotBaseHeight.value,
      crop: { x: 0, y: 0, width: 1, height: 1 },
    })
    if (request !== screenshotPreviewRequest || !screenshotModalOpen.value) return
    revokeScreenshotPreview()
    screenshotPreviewUrl.value = URL.createObjectURL(blob)
    screenshotOriginalPreviewUrl.value = screenshotPreviewUrl.value
    screenshotOriginalWidth.value = screenshotBaseWidth.value
    screenshotOriginalHeight.value = screenshotBaseHeight.value
  } catch (error) {
    screenshotError.value = error?.message || 'Could not create screenshot preview.'
  } finally {
    if (request === screenshotPreviewRequest) screenshotPreviewBusy.value = false
  }
}
async function openScreenshotModal() {
  if (!activeScreenshotPreview()?.saveScreenshot || isScreenshotting.value) return
  screenshotCrop.value = { x: 0, y: 0, width: 1, height: 1 }
  screenshotCropApplied.value = false
  screenshotWidth.value = screenshotBaseWidth.value
  screenshotHeight.value = screenshotBaseHeight.value
  screenshotModalOpen.value = true
  await refreshScreenshotPreview()
}
function closeScreenshotModal() {
  replaceRouteOnNextUpdate = true
  screenshotModalOpen.value = false
  screenshotPreviewRequest++
  screenshotPreviewBusy.value = false
  revokeScreenshotPreview()
}
function getScreenshotImageContentRect() {
  const image = screenshotPreviewImage.value
  if (!image) return null
  const rect = image.getBoundingClientRect()
  const naturalWidth = image.naturalWidth
  const naturalHeight = image.naturalHeight
  if (!rect.width || !rect.height || !naturalWidth || !naturalHeight) return null

  // The preview uses object-fit: contain. Pointer coordinates must be measured
  // against the actually painted image, not the larger <img> element box,
  // otherwise letterbox margins shift and shrink the selected crop.
  const scale = Math.min(rect.width / naturalWidth, rect.height / naturalHeight)
  const width = naturalWidth * scale
  const height = naturalHeight * scale
  return {
    left: rect.left + (rect.width - width) / 2,
    top: rect.top + (rect.height - height) / 2,
    width,
    height,
  }
}
function screenshotCropSelectionStyle() {
  const content = getScreenshotImageContentRect()
  const frame = screenshotPreviewImage.value?.parentElement
  const frameRect = frame?.getBoundingClientRect()
  if (!content || !frameRect?.width || !frameRect?.height) return {}

  return {
    left: `${((content.left - frameRect.left + screenshotCrop.value.x * content.width) / frameRect.width) * 100}%`,
    top: `${((content.top - frameRect.top + screenshotCrop.value.y * content.height) / frameRect.height) * 100}%`,
    width: `${(screenshotCrop.value.width * content.width / frameRect.width) * 100}%`,
    height: `${(screenshotCrop.value.height * content.height / frameRect.height) * 100}%`,
  }
}
function startScreenshotCrop(event) {
  const rect = getScreenshotImageContentRect()
  if (!rect) return
  // Ignore pointer-downs in the letterboxed area outside the visible image.
  if (event.clientX < rect.left || event.clientX > rect.left + rect.width ||
      event.clientY < rect.top || event.clientY > rect.top + rect.height) return
  const x = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  const y = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
  screenshotCropStart = { x, y, rect }
  screenshotCropApplied.value = false
  screenshotCropDragging.value = true
  const frameRect = screenshotPreviewImage.value?.parentElement?.getBoundingClientRect()
  if (frameRect) screenshotCropPointer.value = { x: event.clientX - frameRect.left, y: event.clientY - frameRect.top }
  screenshotCrop.value = { x, y, width: 0, height: 0 }
  event.currentTarget.setPointerCapture?.(event.pointerId)
}
function moveScreenshotCrop(event) {
  if (!screenshotCropStart) return
  const frameRect = screenshotPreviewImage.value?.parentElement?.getBoundingClientRect()
  if (frameRect) screenshotCropPointer.value = { x: event.clientX - frameRect.left, y: event.clientY - frameRect.top }
  const { rect, x, y } = screenshotCropStart
  const endX = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  const endY = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height))
  screenshotCrop.value = { x: Math.min(x, endX), y: Math.min(y, endY), width: Math.abs(endX - x), height: Math.abs(endY - y) }
  screenshotWidth.value = screenshotSelectionResolution.value.width
  screenshotHeight.value = screenshotSelectionResolution.value.height
}
async function endScreenshotCrop() {
  if (!screenshotCropStart) return
  screenshotCropStart = null
  screenshotCropDragging.value = false
  const crop = { ...screenshotCrop.value }
  if (crop.width < .01 || crop.height < .01) {
    screenshotCropApplied.value = false
    screenshotCrop.value = { x: 0, y: 0, width: 1, height: 1 }
    screenshotWidth.value = screenshotBaseWidth.value
    screenshotHeight.value = screenshotBaseHeight.value
    return
  }

  // Crop the exact bitmap currently shown in the preview. Re-rendering the
  // original Spine scene here would make subsequent crops use the wrong frame
  // of reference after the first crop has already changed the preview.
  const image = screenshotPreviewImage.value
  if (!image?.complete || !image.naturalWidth || !image.naturalHeight) {
    screenshotError.value = 'Screenshot preview is not ready for cropping.'
    return
  }
  const sourceWidth = image.naturalWidth
  const sourceHeight = image.naturalHeight
  const left = Math.max(0, Math.min(sourceWidth - 1, Math.round(crop.x * sourceWidth)))
  const top = Math.max(0, Math.min(sourceHeight - 1, Math.round(crop.y * sourceHeight)))
  const right = Math.max(left + 1, Math.min(sourceWidth, Math.round((crop.x + crop.width) * sourceWidth)))
  const bottom = Math.max(top + 1, Math.min(sourceHeight, Math.round((crop.y + crop.height) * sourceHeight)))
  const outputWidth = right - left
  const outputHeight = bottom - top
  const canvas = document.createElement('canvas')
  canvas.width = outputWidth
  canvas.height = outputHeight
  const context = canvas.getContext('2d')
  if (!context) {
    screenshotError.value = 'Could not create the cropped screenshot preview.'
    return
  }

  const request = ++screenshotPreviewRequest
  screenshotPreviewBusy.value = true
  screenshotError.value = ''
  try {
    context.drawImage(image, left, top, outputWidth, outputHeight, 0, 0, outputWidth, outputHeight)
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error('Could not encode the cropped screenshot preview.')), 'image/png')
    })
    if (request !== screenshotPreviewRequest || !screenshotModalOpen.value) return
    const nextUrl = URL.createObjectURL(blob)
    if (screenshotPreviewUrl.value && screenshotPreviewUrl.value !== screenshotOriginalPreviewUrl.value) {
      URL.revokeObjectURL(screenshotPreviewUrl.value)
    }
    screenshotPreviewUrl.value = nextUrl
    screenshotBaseWidth.value = outputWidth
    screenshotBaseHeight.value = outputHeight
    screenshotWidth.value = outputWidth
    screenshotHeight.value = outputHeight
    screenshotCrop.value = { x: 0, y: 0, width: 1, height: 1 }
    screenshotCropApplied.value = false
  } catch (error) {
    screenshotError.value = error?.message || 'Could not apply screenshot crop.'
    screenshotCrop.value = { x: 0, y: 0, width: 1, height: 1 }
    screenshotCropApplied.value = false
  } finally {
    canvas.width = 0
    canvas.height = 0
    if (request === screenshotPreviewRequest) screenshotPreviewBusy.value = false
  }
}
function applyScreenshotResolution() {
  const normalize = (value, fallback) => {
    const parsed = Math.round(Number(value))
    return Number.isFinite(parsed) ? Math.max(1, Math.min(12000, parsed)) : fallback
  }
  const width = normalize(screenshotWidth.value, screenshotBaseWidth.value)
  const height = normalize(screenshotHeight.value, screenshotBaseHeight.value)
  screenshotBaseWidth.value = width
  screenshotBaseHeight.value = height
  screenshotWidth.value = width
  screenshotHeight.value = height
  screenshotCrop.value = { x: 0, y: 0, width: 1, height: 1 }
  screenshotCropApplied.value = false
  void refreshScreenshotPreview()
}
function stepScreenshotDimension(axis, direction) {
  const current = axis === 'width' ? screenshotWidth.value : screenshotHeight.value
  const next = Math.max(1, Math.min(12000, Math.round(Number(current) || 1) + direction))
  if (axis === 'width') screenshotWidth.value = next
  else screenshotHeight.value = next
  applyScreenshotResolution()
}
async function resetScreenshotCrop() {
  screenshotCropStart = null
  screenshotCropDragging.value = false
  screenshotCrop.value = { x: 0, y: 0, width: 1, height: 1 }
  screenshotCropApplied.value = false
  screenshotError.value = ''

  // Reset always means the full, uncropped 3000 × 3000 preview, regardless
  // of how many crops or manual resolution changes were applied beforehand.
  const preview = activeScreenshotPreview()
  if (!preview?.saveScreenshot || screenshotPreviewBusy.value) return
  const request = ++screenshotPreviewRequest
  screenshotPreviewBusy.value = true
  try {
    const blob = await preview.saveScreenshot({
      transparent: transparentScreenshot.value,
      useCurrentCamera: useCurrentCameraForExport.value,
      width: 3000,
      height: 3000,
      crop: { x: 0, y: 0, width: 1, height: 1 },
    })
    if (request !== screenshotPreviewRequest || !screenshotModalOpen.value) return
    revokeScreenshotPreview()
    const url = URL.createObjectURL(blob)
    screenshotPreviewUrl.value = url
    screenshotOriginalPreviewUrl.value = url
    screenshotOriginalWidth.value = 3000
    screenshotOriginalHeight.value = 3000
    screenshotBaseWidth.value = 3000
    screenshotBaseHeight.value = 3000
    screenshotWidth.value = 3000
    screenshotHeight.value = 3000
  } catch (error) {
    screenshotError.value = error?.message || 'Could not reset screenshot preview.'
  } finally {
    if (request === screenshotPreviewRequest) screenshotPreviewBusy.value = false
  }
}
function screenshotCropDimensionsStyle() {
  const frameRect = screenshotPreviewImage.value?.parentElement?.getBoundingClientRect()
  if (!frameRect?.width || !frameRect?.height) return {}
  return { left: `${screenshotCropPointer.value.x}px`, top: `${screenshotCropPointer.value.y}px` }
}
async function takeScreenshot() {
  if (isScreenshotting.value) return
  const image = screenshotPreviewImage.value
  const width = Math.round(Number(screenshotBaseWidth.value)), height = Math.round(Number(screenshotBaseHeight.value))
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1 || width > 12000 || height > 12000 || width * height > 40000000) {
    screenshotError.value = 'Resolution must be between 1×1 and 12000×12000 (maximum 40 megapixels).'
    return
  }
  if (!image?.complete || image.naturalWidth !== width || image.naturalHeight !== height) {
    screenshotError.value = 'Screenshot preview is not ready to save.'
    return
  }
  isScreenshotting.value = true
  screenshotError.value = ''
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  try {
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Could not create the screenshot image.')
    // Save exactly what is visible in the preview, including every applied crop.
    context.drawImage(image, 0, 0, width, height)
    const blob = await new Promise((resolve, reject) => {
      canvas.toBlob(result => result ? resolve(result) : reject(new Error('Could not encode the PNG screenshot.')), 'image/png')
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `BD2_Screenshot_${selectedCharacter.value || 'character'}_${previewAnimation.value || 'preview'}.png`
    link.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    closeScreenshotModal()
  } catch (error) {
    screenshotError.value = error?.message || 'Could not save screenshot.'
  } finally {
    canvas.width = 0
    canvas.height = 0
    isScreenshotting.value = false
  }
}
function activeAnimationExporter() {
  if (activePreviewMode.value === 'fullUltimate') return fullUltimatePreviewRef.value
  if (activePreviewMode.value === 'fullFatedGuest') return fatedGuestPreviewRef.value
  return spinePreviewRef.value
}
function drawExportPreview() {
  if (!exportModalOpen.value) {
    exportPreviewFrame = 0
    return
  }
  const target = exportPreviewCanvas.value
  const source = exportPreviewSourceCanvas
  const previewElement = target?.parentElement
  const previewParentBounds = previewElement?.parentElement?.getBoundingClientRect()
  const outputAspect = Math.max(1, Number(exportWidth.value) || 1280) / Math.max(1, Number(exportHeight.value) || 720)
  const compactPreview = window.innerWidth <= 680
  const maxPreviewHeight = Math.min(window.innerHeight * (compactPreview ? 0.42 : 0.56), compactPreview ? 340 : 520)
  if (previewElement && previewParentBounds?.width) {
    // Keep the checkerboard surface itself at the selected output aspect ratio.
    // Important inline dimensions prevent older modal CSS rules (width:100% /
    // fixed aspect-ratio) from stretching a square or portrait export preview.
    const previewWidth = Math.min(previewParentBounds.width, maxPreviewHeight * outputAspect)
    const previewHeight = previewWidth / outputAspect
    previewElement.style.setProperty('width', `${previewWidth}px`, 'important')
    previewElement.style.setProperty('height', `${previewHeight}px`, 'important')
    previewElement.style.setProperty('max-width', '100%', 'important')
    previewElement.style.setProperty('max-height', 'none', 'important')
    previewElement.style.setProperty('flex', '0 0 auto', 'important')
    previewElement.style.setProperty('aspect-ratio', `${exportWidth.value} / ${exportHeight.value}`, 'important')
  }
  const bounds = target?.getBoundingClientRect()
  const previewScale = Math.min(1.5, window.devicePixelRatio || 1)
  const maxWidth = Math.max(1, Math.round((bounds?.width || 640) * previewScale))
  const maxHeight = Math.max(1, Math.round((bounds?.height || 360) * previewScale))
  let width = maxWidth
  let height = maxHeight
  if (width / height > outputAspect) width = Math.max(1, Math.round(height * outputAspect))
  else height = Math.max(1, Math.round(width / outputAspect))
  if (target && (target.width !== width || target.height !== height)) {
    target.width = width
    target.height = height
  }
  if (target) {
    target.style.setProperty('width', '100%', 'important')
    target.style.setProperty('height', '100%', 'important')
    target.style.setProperty('max-width', '100%', 'important')
    target.style.setProperty('max-height', '100%', 'important')
  }
  const context = target?.getContext('2d')
  if (context && target) {
    context.clearRect(0, 0, width, height)
    if (exportTransparent.value) {
      context.clearRect(0, 0, width, height)
    } else {
      context.fillStyle = '#171720'
      context.fillRect(0, 0, width, height)
    }
    if (source?.width && source?.height) {
      // The preview source is rendered by the same mode-specific export
      // renderer at the selected output aspect ratio, not stretched from
      // the live viewer canvas.
      context.imageSmoothingEnabled = true
      context.imageSmoothingQuality = 'high'
      context.drawImage(source, 0, 0, width, height)
      exportPreviewLoading.value = false
    } else {
      exportPreviewLoading.value = true
    }
  }
  exportPreviewFrame = requestAnimationFrame(drawExportPreview)
}
async function refreshExportPreview() {
  if (!exportModalOpen.value) return
  const preview = activeAnimationExporter()
  if (typeof preview?.renderExportPreview !== 'function') {
    exportPreviewLoading.value = true
    return
  }
  const token = ++exportPreviewCaptureToken
  exportPreviewLoading.value = true
  // Let seek/layout updates settle before asking the export renderer for a
  // frame. This capture is event-driven (open, seek, or settings change),
  // never called from the animation/render loop.
  await new Promise(resolve => requestAnimationFrame(resolve))
  if (!exportModalOpen.value || token !== exportPreviewCaptureToken) return
  const outputWidth = Math.max(1, Math.round(Number(exportWidth.value) || 1280))
  const outputHeight = Math.max(1, Math.round(Number(exportHeight.value) || 720))
  const scale = Math.min(1, 1280 / outputWidth, 1280 / outputHeight)
  const width = Math.max(1, Math.round(outputWidth * scale))
  const height = Math.max(1, Math.round(outputHeight * scale))
  try {
    const rendered = await preview.renderExportPreview({
      width,
      height,
      transparent: exportTransparent.value,
      useCurrentCamera: useCurrentCameraForExport.value
    })
    if (!exportModalOpen.value || token !== exportPreviewCaptureToken) {
      if (rendered && rendered !== exportPreviewSourceCanvas) { rendered.width = 0; rendered.height = 0 }
      return
    }
    if (!rendered?.width || !rendered?.height) throw new Error('The export renderer returned an empty preview frame.')
    if (exportPreviewSourceCanvas && exportPreviewSourceCanvas !== rendered) {
      exportPreviewSourceCanvas.width = 0
      exportPreviewSourceCanvas.height = 0
    }
    exportPreviewSourceCanvas = rendered
    exportPreviewLoading.value = false
  } catch (error) {
    if (token === exportPreviewCaptureToken) {
      exportPreviewLoading.value = true
      console.error('Could not render export preview:', error)
    }
  }
}
function getExportPreviewDuration() {
  const preview = activeAnimationExporter()
  const value = typeof preview?.getExportDuration === 'function'
    ? preview.getExportDuration()
    : animationDuration.value
  return Math.max(0, Number(value) || 0)
}
const exportTimelineTrack = ref(null)
let exportTimelineDrag = ''
let exportTimelinePointerId = null
function seekExportPreview(value) {
  const progress = Math.max(0, Math.min(1, Number(value) / 1000))
  exportPreviewProgress.value = progress
  const preview = activeAnimationExporter()
  if (typeof preview?.seek === 'function') preview.seek(progress)
  else if (typeof preview?.seekExportProgress === 'function') preview.seekExportProgress(progress)
  void refreshExportPreview()
}
let seekingExportTimeline = false
function seekExportTimelineAtPointer(event) {
  if (exportTimelineDrag || event.button !== 0 && event.type === 'pointerdown') return
  if (event.type === 'pointerdown') {
    seekingExportTimeline = true
    event.currentTarget?.setPointerCapture?.(event.pointerId)
  } else if (!seekingExportTimeline) {
    return
  }
  const rect = exportTimelineTrack.value?.getBoundingClientRect()
  if (!rect || !rect.width) return
  const progress = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  seekExportPreview(progress * 1000)
  event.preventDefault?.()
}
function endExportTimelineSeek() {
  seekingExportTimeline = false
}
function updateExportTimelineFromPointer(event) {
  if (!exportTimelineDrag || (exportTimelinePointerId !== null && event.pointerId !== exportTimelinePointerId)) return
  const rect = exportTimelineTrack.value?.getBoundingClientRect()
  if (!rect || !rect.width || !exportPreviewDuration.value) return
  const progress = Math.max(0, Math.min(1, (event.clientX - rect.left) / rect.width))
  const time = progress * exportPreviewDuration.value
  if (exportTimelineDrag === 'start') {
    exportRangeStart.value = Math.min(time, exportRangeEnd.value)
    seekExportPreview(exportRangeStart.value / exportPreviewDuration.value * 1000)
  } else if (exportTimelineDrag === 'end') {
    exportRangeEnd.value = Math.max(time, exportRangeStart.value)
    seekExportPreview(exportRangeEnd.value / exportPreviewDuration.value * 1000)
  } else {
    seekExportPreview(progress * 1000)
  }
  event.preventDefault?.()
}
function startExportTimelineDrag(event, target) {
  if (event.button !== 0) return
  seekingExportTimeline = false
  exportTimelineDrag = target
  exportTimelinePointerId = event.pointerId
  window.addEventListener('pointermove', updateExportTimelineFromPointer, { passive: false })
  window.addEventListener('pointerup', stopExportTimelineDrag)
  window.addEventListener('pointercancel', stopExportTimelineDrag)
  updateExportTimelineFromPointer(event)
}
function stopExportTimelineDrag() {
  exportTimelineDrag = ''
  exportTimelinePointerId = null
  window.removeEventListener('pointermove', updateExportTimelineFromPointer)
  window.removeEventListener('pointerup', stopExportTimelineDrag)
  window.removeEventListener('pointercancel', stopExportTimelineDrag)
}
function nudgeExportRange(target, direction) {
  const step = 1 / Math.max(1, exportFps.value)
  if (target === 'start') exportRangeStart.value = Math.max(0, Math.min(exportRangeEnd.value, exportRangeStart.value + direction * step))
  else exportRangeEnd.value = Math.min(exportPreviewDuration.value, Math.max(exportRangeStart.value, exportRangeEnd.value + direction * step))
}
function nudgeExportPlayhead(direction) {
  seekExportPreview(Math.max(0, Math.min(1000, exportPreviewProgress.value * 1000 + direction * 1000 / Math.max(1, exportPreviewDuration.value * exportFps.value))))
}
function setExportRangeStart() {
  exportRangeStart.value = Math.min(exportRangeEnd.value, exportPreviewProgress.value * exportPreviewDuration.value)
}
function setExportRangeEnd() {
  exportRangeEnd.value = Math.max(exportRangeStart.value, exportPreviewProgress.value * exportPreviewDuration.value)
}
function resetExportRange() {
  exportRangeStart.value = 0
  exportRangeEnd.value = exportPreviewDuration.value
}
async function openExportModal() {
  closeExportFpsMenu()
  const preview = activeAnimationExporter()
  if (!preview?.exportAnimation || !preview?.saveScreenshot || isExportingAnimation.value) return
  exportMenuOpen.value = false
  exportError.value = ''
  exportProgress.value = 0
  preview.beginExportPreview?.()
  exportPreviewProgress.value = typeof preview?.getExportProgress === 'function'
    ? preview.getExportProgress()
    : playbackProgress.value
  exportPreviewDuration.value = getExportPreviewDuration()
  exportRangeStart.value = 0
  exportRangeEnd.value = exportPreviewDuration.value
  exportModalOpen.value = true
  refreshExportPreview()
  if (exportPreviewFrame) cancelAnimationFrame(exportPreviewFrame)
  exportPreviewFrame = requestAnimationFrame(drawExportPreview)
}
function closeExportModal() {
  closeExportFpsMenu()
  exportModalOpen.value = false
  if (exportPreviewFrame) cancelAnimationFrame(exportPreviewFrame)
  exportPreviewFrame = 0
  exportError.value = ''
  exportPreviewLoading.value = false
  ++exportPreviewCaptureToken
  if (exportPreviewSourceCanvas) {
    exportPreviewSourceCanvas.width = 0
    exportPreviewSourceCanvas.height = 0
    exportPreviewSourceCanvas = null
  }

  activeAnimationExporter()?.endExportPreview?.()
  exportPreviewDuration.value = 0
  exportPreviewProgress.value = 0
  if (exportPreviewUrl.value) URL.revokeObjectURL(exportPreviewUrl.value)
  exportPreviewUrl.value = ''
}
async function exportAnimation() {
  const preview = activeAnimationExporter()
  if (!preview?.exportAnimation || isExportingAnimation.value) return
  const outputWidth = Math.round(Number(exportWidth.value))
  const outputHeight = Math.round(Number(exportHeight.value))
  if (!Number.isFinite(outputWidth) || !Number.isFinite(outputHeight) || outputWidth < 1 || outputHeight < 1 || outputWidth > 12000 || outputHeight > 12000 || outputWidth * outputHeight > 40000000) {
    exportError.value = 'Export resolution must not exceed 12000 px per side or 40 megapixels.'
    return
  }
  isExportingAnimation.value = true
  exportError.value = ''
  exportProgress.value = 0
  try {
    await preview.exportAnimation({
      format: exportFormat.value, transparent: exportTransparent.value,
      width: exportWidth.value, height: exportHeight.value, fps: exportFps.value,
      startTime: exportRangeStart.value, endTime: exportRangeEnd.value,
      useCurrentCamera: useCurrentCameraForExport.value
    })
    closeExportModal()
  } catch (error) {
    exportError.value = error?.message || 'Animation export failed.'
    console.error('Failed to export animation:', error)
  } finally {
    isExportingAnimation.value = false
  }
}
function applyExportResolution() {
  const normalize = (value, fallback) => {
    const parsed = Math.round(Number(value))
    return Number.isFinite(parsed) ? Math.max(1, Math.min(12000, parsed)) : fallback
  }
  exportWidth.value = normalize(exportWidth.value, 1280)
  exportHeight.value = normalize(exportHeight.value, 720)
  scheduleExportPreview()
}
function stepExportDimension(axis, direction) {
  const current = axis === 'width' ? exportWidth.value : exportHeight.value
  const next = Math.max(1, Math.min(12000, Math.round(Number(current) || 1) + direction))
  if (axis === 'width') exportWidth.value = next
  else exportHeight.value = next
  applyExportResolution()
}
function scheduleExportPreview() {
  if (!exportModalOpen.value) return
  void refreshExportPreview()
}
watch(() => [exportWidth.value, exportHeight.value, exportTransparent.value, useCurrentCameraForExport.value], scheduleExportPreview)
function handleExportMenuOutside(event) {
  if (filtersOpen.value && !filtersAreaRef.value?.contains(event.target)) filtersOpen.value = false
  if (!exportMenuRef.value?.contains(event.target)) exportMenuOpen.value = false
  if (!audioMenuRef.value?.contains(event.target)) audioMenuOpen.value = false
  if (!voiceLanguageMenuRef.value?.contains(event.target)) voiceLanguageMenuOpen.value = false
  if (!desktopLanguageMenuRef.value?.contains(event.target)) languageMenuOpen.value = false
}
function cycleSpeed() {
  const speeds = [0.5, 1, 1.5, 2]
  playbackSpeed.value = speeds[(speeds.indexOf(playbackSpeed.value) + 1) % speeds.length]
}
function activateFullscreenFallback() {
  if (!fullscreenFallback.value) previousBodyOverflow = document.body.style.overflow
  fullscreenFallback.value = true
  isFullscreen.value = true
  fullscreenControlsHidden.value = false
  document.body.style.overflow = 'hidden'
  document.documentElement.classList.add('mobile-viewer-fullscreen')
  document.removeEventListener('pointerdown', scheduleFullscreenControlsHide)
  document.removeEventListener('pointermove', scheduleFullscreenControlsHide)
  document.addEventListener('pointerdown', scheduleFullscreenControlsHide, { passive: true })
  document.addEventListener('pointermove', scheduleFullscreenControlsHide, { passive: true })
  scheduleFullscreenControlsHide()
}
function exitMobileFullscreen() {
  if (!fullscreenFallback.value) return
  fullscreenFallback.value = false
  isFullscreen.value = false
  fullscreenControlsHidden.value = false
  clearFullscreenHideTimer()
  document.removeEventListener('pointerdown', scheduleFullscreenControlsHide)
  document.removeEventListener('pointermove', scheduleFullscreenControlsHide)
  document.body.style.overflow = previousBodyOverflow
  document.documentElement.classList.remove('mobile-viewer-fullscreen')
}
function toggleFullscreen() {
  if (fullscreenFallback.value) {
    exitMobileFullscreen()
    return
  }
  if (isFullscreen.value && document.fullscreenElement) {
    document.exitFullscreen?.()
    return
  }
  if (window.matchMedia('(max-width: 820px)').matches || !stageRef.value?.requestFullscreen) {
    activateFullscreenFallback()
    return
  }
  try {
    const request = stageRef.value.requestFullscreen()
    request?.catch?.(() => activateFullscreenFallback())
  } catch {
    activateFullscreenFallback()
  }
}
function clearFullscreenHideTimer() {
  if (fullscreenHideTimer) window.clearTimeout(fullscreenHideTimer)
  fullscreenHideTimer = 0
}
function scheduleFullscreenControlsHide() {
  if (!isFullscreen.value) return
  fullscreenControlsHidden.value = false
  clearFullscreenHideTimer()
  fullscreenHideTimer = window.setTimeout(() => {
    fullscreenControlsHidden.value = true
    fullscreenHideTimer = 0
  }, 3000)
}
function syncFullscreenState() {
  const nativeFullscreen = document.fullscreenElement === stageRef.value
  if (nativeFullscreen) fullscreenFallback.value = false
  else if (fullscreenFallback.value) return
  isFullscreen.value = nativeFullscreen
  fullscreenControlsHidden.value = false
  clearFullscreenHideTimer()
  document.removeEventListener('pointerdown', scheduleFullscreenControlsHide)
  document.removeEventListener('pointermove', scheduleFullscreenControlsHide)
  if (isFullscreen.value) {
    document.addEventListener('pointerdown', scheduleFullscreenControlsHide, { passive: true })
    document.addEventListener('pointermove', scheduleFullscreenControlsHide, { passive: true })
    scheduleFullscreenControlsHide()
  }
}
function handleGlobalKeydown(event) {
  const isCtrlZ = event.ctrlKey
    && !event.altKey
    && !event.metaKey
    && (event.code === 'KeyZ' || String(event.key || '').toLowerCase() === 'z')
  if (isCtrlZ) {
    const target = event.target
    const isEditing = target?.isContentEditable
      || target?.closest?.('input, textarea, select, [contenteditable="true"], [role="textbox"]')
    if (!isEditing) {
      event.preventDefault()
      event.stopImmediatePropagation()
      activateUndoLayerButton()
      return
    }
  }
  if (event.key === 'Escape' && fullscreenFallback.value) return
  if (event.key === 'Escape' && languageMenuOpen.value) { languageMenuOpen.value = false; return }
  if (event.key === 'Escape' && languageMenuOpen.value) { languageMenuOpen.value = false; return }
  if (event.code !== 'Space' || activeTab.value !== 'viewer' || showImport.value) return
  const target = event.target
  if (target?.isContentEditable || target?.closest?.('input, textarea, select')) return
  event.preventDefault()
  playing.value = !playing.value
}
let seekingTimeline = false
function seekTimeline(event) {
  if (event.type === 'pointerdown') seekingTimeline = true
  else if (!seekingTimeline) return
  const rect = event.currentTarget.getBoundingClientRect()
  const progress = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
  playbackProgress.value = progress
  if (event.type === 'pointerdown') event.currentTarget.setPointerCapture?.(event.pointerId)
  spinePreviewRef.value?.seek?.(progress)
}
function endTimelineSeek() { seekingTimeline = false }
function updateTimelineHover(event) {
  const rect = event.currentTarget.getBoundingClientRect()
  timelineHoverProgress.value = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
}
watch([activeTab, characterOpened, selectedCharacter, activeSpineSet, activePreviewMode, selectedAnimationVersion, selectedFatedGuestVersion, selectedFatedGuestAnimation, selectedAnimation, selectedIllustration, selectedAccessory, activeCatalogMode, screenshotModalOpen, exportModalOpen, couponModalOpen, changelogOpen], updateAppRoute, { flush: 'sync' })
onMounted(() => {
  document.documentElement.lang = locale.value
  document.addEventListener('keydown', handleGlobalKeydown, true)
  window.addEventListener('popstate', syncAppRoute)
  syncAppRoute()
  document.addEventListener('pointerdown', handleExportMenuOutside)
  document.addEventListener('fullscreenchange', syncFullscreenState)
})
onBeforeUnmount(() => {
  document.removeEventListener('keydown', handleGlobalKeydown, true)
  window.removeEventListener('popstate', syncAppRoute)
  document.removeEventListener('pointerdown', handleExportMenuOutside)
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  document.removeEventListener('pointerdown', scheduleFullscreenControlsHide)
  document.removeEventListener('pointermove', scheduleFullscreenControlsHide)
  clearFullscreenHideTimer()
  if (fullscreenFallback.value) {
    document.body.style.overflow = previousBodyOverflow
    document.documentElement.classList.remove('mobile-viewer-fullscreen')
  }
})
</script>

<template>
  <div class="app-shell">
    <main class="main-content">
      <header class="topbar">
        <a class="topbar-brand" :href="appBasePath" :aria-label="t('Return to start')" @click.prevent="returnToStart"><img class="topbar-brand-avatar" :src="siteLogoUrl" alt="" /><span class="topbar-brand-copy"><span class="topbar-brand-game">BROWN DUST 2</span><span class="topbar-brand-viewer">L2D VIEWER</span></span></a>
        <nav class="top-actions" :aria-label="locale === 'ru' ? 'Сообщество' : 'Community'">
          <a class="topbar-action topbar-action-telegram" href="https://t.me/browndust_2" target="_blank" rel="noopener noreferrer"  :data-tooltip="t('Open Telegram channel')" :aria-label="t('Open Brown Dust 2 Telegram channel')"><img class="topbar-brand-icon topbar-brand-icon-telegram" src="https://telegram.org/img/t_logo.png" alt="" /></a>
          <a class="topbar-action" href="https://github.com/mirasaveher/BrownDust2-L2D-Viewer" target="_blank" rel="noopener noreferrer"  :data-tooltip="t('Open GitHub repository')" :aria-label="t('Open GitHub repository')"><img class="topbar-brand-icon topbar-brand-icon-github" src="https://cdn.simpleicons.org/github/FFFFFF" alt="" /></a>
          <div class="desktop-topbar-tools"><div ref="desktopLanguageMenuRef" class="language-menu-wrap" :class="{ open: languageMenuOpen }"><button type="button" class="topbar-action language-trigger" :data-tooltip="t('Change language')" :aria-label="t('Choose interface language')" :aria-expanded="languageMenuOpen" aria-haspopup="true" @click="languageMenuOpen = !languageMenuOpen"><Languages :size="18" :stroke-width="2" /></button><div v-if="languageMenuOpen" class="player-menu-popover language-popover" role="menu" :aria-label="t('Interface language')"><button type="button" class="language-option" :class="{ selected: locale === 'en' }" role="menuitemradio" :aria-checked="locale === 'en'" @click="setLocale('en')">English<span v-if="locale === 'en'">✓</span></button><button type="button" class="language-option" :class="{ selected: locale === 'ru' }" role="menuitemradio" :aria-checked="locale === 'ru'" @click="setLocale('ru')">Русский<span v-if="locale === 'ru'">✓</span></button></div></div><button type="button" class="topbar-action coupon-center-action" :data-tooltip="t('Coupon codes')" :aria-label="t('Open coupon center')" :aria-expanded="couponModalOpen" @click="openCouponCenter"><TicketPercent :size="18" color="#ffffff" /></button><button type="button" class="topbar-action topbar-changelog-action" :data-tooltip="t('Changelog')" :aria-label="t('Open changelog')" :aria-expanded="changelogOpen" @click="changelogOpen = true"><FileText :size="20" :stroke-width="2.2" /></button></div><div class="mobile-topbar-tools"><button type="button" class="topbar-action mobile-language-toggle" :aria-label="t('Change language')" @click="setLocale(locale === 'en' ? 'ru' : 'en')"><span>{{ locale === 'en' ? 'EN' : 'RU' }}</span></button><button type="button" class="topbar-action coupon-center-action" :aria-label="t('Open coupon center')" @click="openCouponCenter"><TicketPercent :size="18" /></button><button type="button" class="topbar-action topbar-changelog-action" :aria-label="t('Open changelog')" @click="changelogOpen = true"><FileText :size="19" /></button></div>
        </nav>
      </header>

      <section v-if="activeTab === 'viewer'" class="page viewer-page">
        <div class="viewer-heading">
          <div><div class="eyebrow">BROWN DUST II · {{ activeSpineSet === 'illustration' ? t('ILLUSTRATION LAB') : activeSpineSet === 'accessories' ? t('ACCESSORY LAB') : t('CHARACTER LAB') }}</div><h1>{{ selectedCharacterName }}<span class="heading-period">.</span></h1><p>{{ activeSpineSet === 'illustration' ? t('Special illustrations · Spine animation') : activeSpineSet === 'accessories' ? t('Accessories · Spine animation') : (selectedCharacterData.costumeName ? selectedCharacterData.costumeName + ' · ' : '') + (/^\d+$/.test(selectedCharacter) ? selectedCharacter + ' · ' : '') + (activeSpineSet === 'character' ? t('Standard animations') : activeSpineSet === 'ultimate' ? t('Ultimate animation') : activeSpineSet === 'gluring' ? t('Gluring') : t('Fated Guest')) }}</p></div>
          <div class="viewer-heading-actions"><span class="gallery-count">{{ activeSpineSet === 'illustration' ? countLabel(illustSpecialRegistry.length, 'ILLUSTRATIONS') : activeSpineSet === 'accessories' ? countLabel(accessoryRegistry.length, 'ITEMS') : countLabel(characters.length, 'CHARACTERS') }}</span><button class="button-secondary" @click="showImport = true"><Plus :size="15" /> {{ t('Import assets') }}</button></div>
        </div>
        <div class="studio-layout">
          <button v-if="mobilePanel" type="button" class="mobile-panel-backdrop" aria-label="Close panel" @click="mobilePanel = false"></button>
          <aside class="catalog-panel" :class="{ 'mobile-panel-open': mobilePanel, 'mobile-show-characters': mobilePanel === 'characters', 'mobile-show-animations': mobilePanel === 'animations', 'mobile-show-layers': mobilePanel === 'layers' }">
            <div class="mobile-catalog-header"><strong>{{ mobilePanel === 'characters' ? t('CHARACTER LIST') : mobilePanel === 'layers' ? t('LAYERS') : t('ANIMATION SET') }}</strong><button type="button" class="mobile-catalog-close" aria-label="Close" @click="mobilePanel = ''"><X :size="18" /></button></div>
            <div ref="filtersAreaRef" class="catalog-search-row"><div class="catalog-search catalog-search-compact"><Search :size="16" /><input v-model="search" :placeholder="t(activeSpineSet === 'illustration' ? 'Search illustrations...' : 'Search...')" :aria-label="t(activeSpineSet === 'illustration' ? 'Search illustrations' : 'Search characters')" /><button v-if="search" class="clear-search" :data-tooltip="t('Clear search')" @click="search = ''"><X :size="14" /></button></div>
            <button class="catalog-filter-trigger" :class="{ active: filtersOpen || activeFilters.length }"  :aria-label="t('Open filters')" :aria-expanded="filtersOpen" @click="openFilters"><SlidersHorizontal :size="15" /><span>{{ t('Filters') }}</span><i v-if="activeFilters.length">{{ activeFilters.length }}</i></button>
            
            <div v-if="filtersOpen" class="catalog-filter-popover">
              <div class="catalog-filter-popover-head"><strong>{{ t('Filters & sorting') }}</strong></div>
              <div class="filter-chips filter-chips-vertical">
                <button v-for="filter in [{ id: 'FG', label: t('Fated Guest') }, { id: 'U', label: t('Ultimate') }, { id: 'GL', label: t('Gluring') }, { id: 'PC', label: t('Playable Characters') }, { id: 'NPC', label: t('NPCs') }]" :key="filter.id" class="filter-chip" :class="{ active: pendingFilters.includes(filter.id), ['filter-' + filter.id.toLowerCase()]: true }" :aria-pressed="pendingFilters.includes(filter.id)" @click="toggleCatalogFilter(filter.id)"><span v-if="filter.id === 'GL'" class="tag-gluring">G</span><span v-else>{{ filter.id }}</span>{{ filter.label }}</button>
                <button type="button" class="filter-chip special-illustration-filter" :class="{ active: pendingFilters.includes('SI') }" :aria-pressed="pendingFilters.includes('SI')" @click="toggleCatalogFilter('SI')"><span class="special-illustration-icon" aria-hidden="true">SI</span>{{ t('Special Illustrations') }}</button>
                <button type="button" class="filter-chip accessories-filter" :class="{ active: pendingFilters.includes('AC') }" :aria-pressed="pendingFilters.includes('AC')" @click="toggleCatalogFilter('AC')"><span class="accessories-filter-icon" aria-hidden="true">AC</span>{{ t('Accessories') }}</button>
              </div>
              <div class="filter-popover-footer"><button type="button" class="filter-reset-button" :disabled="!activeFilters.length && !pendingFilters.length && !search && !caseSensitive && sortBy === 'name-asc'" @pointerdown.stop @click.stop.prevent="resetFilters"><RotateCcw :size="14" /><span>{{ t('Reset') }}</span></button><button class="filter-apply-button" @click="applyFilters">{{ t('Apply filters') }}</button></div>
            </div></div>
             <div class="catalog-list-heading"><span>{{ catalogHeading }}</span><span>{{ countLabel(filteredCatalogItems.length, 'ITEMS') }}</span></div>
             <div class="catalog-character-list">
               <template v-for="entry in filteredCatalogItems" :key="`${entry.type}-${entry.item.id}`">
                 <button v-if="entry.type === 'character'" class="catalog-character" :class="{ selected: selectedCharacter === entry.item.id }" @click="chooseCharacter(entry.item)">
                   <span class="catalog-avatar"><img :src="entry.item.icon" :alt="`${entry.item.displayName} icon`" loading="lazy" /></span><span class="catalog-character-info"><strong>{{ entry.item.displayName }}</strong><small>{{ entry.item.costumeName ? entry.item.costumeName + (/^\d+$/.test(entry.item.id) ? " · " : "") : "" }}{{ /^\d+$/.test(entry.item.id) ? entry.item.id : "" }}</small><span class="catalog-tags"><i v-if="entry.item.hasDating" class="tag-fg">FG</i><i v-if="entry.item.hasUltimate" class="tag-ultimate">U</i><i v-if="entry.item.isNpc" class="tag-npc">NPC</i><i v-if="entry.item.hasGluring" class="tag-gluring">G</i></span></span><span class="catalog-character-end"><span v-if="selectedCharacter === entry.item.id" class="selected-dot"></span><span v-if="['003393', '060707', '003303', '003892', '061092', '300701'].includes(entry.item.id)" class="catalog-new-badge">{{ t('NEW') }}</span></span>
                 </button>
                 <button v-else-if="entry.type === 'accessory'" class="catalog-character" :class="{ selected: selectedAccessory === entry.item.id }" @click="selectAccessory(entry.item)">
                   <span class="catalog-avatar accessory-avatar"><Gem :size="18" /></span><span class="catalog-character-info"><strong>{{ t('Accessory') }} {{ entry.item.id }}</strong></span><span v-if="selectedAccessory === entry.item.id" class="selected-dot"></span>
                 </button>
                 <button v-else class="catalog-character" :class="{ selected: selectedIllustration === entry.item.id }" @click="selectIllustration(entry.item)">
                   <span class="catalog-avatar special-illustration-avatar"><Image :size="18" /></span><span class="catalog-character-info"><strong>{{ entry.item.label }}</strong></span><span v-if="selectedIllustration === entry.item.id" class="selected-dot"></span>
                 </button>
               </template>
               <div v-if="!filteredCatalogItems.length" class="gallery-empty">{{ t('No matching items.') }}</div>
             </div>
            <div class="catalog-animation-section">
              <div class="catalog-list-heading"><span>{{ activeCatalogMode === 'animations' ? t('ANIMATION SET') : t('LAYERS') }}</span><span>{{ activeCatalogMode === 'animations' ? countLabel(activeSpineSet === 'dating' && hasFatedGuestSceneVersions ? fatedGuestAnimationOptions.length : availableAnimations.length, 'ANIMATIONS') : countLabel(availableLayers.length, 'LAYERS') }}</span></div>
              <div class="catalog-category-row">
                <div class="catalog-category-list">
                  <button class="category-option set-standard" :class="{ selected: activeSpineSet === 'character' }" @click="activeCatalogMode = 'animations'; selectSpineSet('character')"><Activity :size="15" /><span>{{ t('Standard') }}</span><i v-if="activeSpineSet === 'character'"></i></button>
                  <button v-if="selectedCharacterData.cutscene && activeSpineSet !== 'illustration' && activeSpineSet !== 'accessories'" class="category-option set-ultimate" :class="{ selected: activeSpineSet === 'ultimate' }" @click="activeCatalogMode = 'animations'; selectSpineSet('ultimate')"><Film :size="15" /><span>{{ t('Ultimate') }}</span><i v-if="activeSpineSet === 'ultimate'"></i></button>
                  <button v-if="hasGluringAssets && activeSpineSet !== 'illustration' && activeSpineSet !== 'accessories'" class="category-option set-gluring" :class="{ selected: activeSpineSet === 'gluring' }" @click="activeCatalogMode = 'animations'; selectSpineSet('gluring')"><Video :size="15" /><span>{{ t('Gluring') }}</span><i v-if="activeSpineSet === 'gluring'"></i></button>
                  <button v-if="selectedCharacterData.dating && activeSpineSet !== 'illustration' && activeSpineSet !== 'accessories'" class="category-option set-fg" :class="{ selected: activeSpineSet === 'dating' }" @click="activeCatalogMode = 'animations'; selectSpineSet('dating')"><BookOpen :size="15" /><span>{{ t('Fated Guest') }}</span><i v-if="activeSpineSet === 'dating'"></i></button>
                </div>
                <button class="category-option layers-tab set-layers" :class="{ selected: activeCatalogMode === 'layers' }" :aria-pressed="activeCatalogMode === 'layers'" @click="activeCatalogMode = activeCatalogMode === 'layers' ? 'animations' : 'layers'"><Layers3 :size="16" /><span>{{ t('Layers') }}</span><i v-if="activeCatalogMode === 'layers'"></i></button>
              </div>
              <div v-if="activeCatalogMode === 'animations' && activeSpineSet === 'gluring' && gluringAssets.length > 1" class="catalog-scene-list gluring-scene-list"><button v-for="asset in gluringAssets" :key="asset.id" type="button" class="catalog-animation" :class="{ selected: selectedGluringAsset === asset.id }" :aria-pressed="selectedGluringAsset === asset.id" @click="selectedGluringAsset = asset.id; selectedAnimation = ''; availableAnimations = []; availableSkins = []; selectedSkin = ''"><span>{{ asset.label }}</span><i v-if="selectedGluringAsset === asset.id"></i></button></div>
              <div v-if="activeCatalogMode === 'animations'" class="catalog-animation-list">
                <template v-if="activeSpineSet === 'dating' && hasFatedGuestSceneVersions">
                  <button v-for="version in orderedFatedGuestVersions" :key="version.id" type="button" class="catalog-animation full-ultimate-slot" :class="{ selected: activePreviewMode === 'fullFatedGuest' && selectedFatedGuestVersion === version.id }" :aria-pressed="activePreviewMode === 'fullFatedGuest' && selectedFatedGuestVersion === version.id" @click="selectedFatedGuestVersion = version.id; activePreviewMode = 'fullFatedGuest'; fatedGuestAnimations = []; fatedGuestAnimationsLoaded = false;  selectedFatedGuestAnimation = ''"><span>{{ version.label }}</span><i v-if="activePreviewMode === 'fullFatedGuest' && selectedFatedGuestVersion === version.id"></i></button>
                  <div v-if="activePreviewMode === 'fullFatedGuest'" class="catalog-scene-list">
                    <button v-for="animation in fatedGuestAnimationOptions" :key="animation.id" type="button" class="catalog-animation" :class="{ selected: selectedFatedGuestAnimation === animation.id }" :aria-pressed="selectedFatedGuestAnimation === animation.id" @click="selectFatedGuestAnimation(animation.id)"><span>{{ animation.label }}</span><i v-if="selectedFatedGuestAnimation === animation.id"></i></button>
                    <div v-if="!fatedGuestAnimationsLoaded" class="animation-empty">{{ t('Loading animations…') }}</div>
                     <div v-else-if="!fatedGuestAnimationOptions.length" class="animation-empty">No Fated Guest animations found in this version.</div>
                                       </div>
                </template>
                <template v-else-if="activeSpineSet === 'ultimate' && hasFullUltimate && ultimateAnimationsLoaded && hasAnimationVersions">
                  <button v-for="version in selectedCharacterData.animationVersions" :key="version.id" type="button" class="catalog-animation full-ultimate-slot" :class="{ selected: activePreviewMode === 'fullUltimate' && selectedAnimationVersion === version.id }" :aria-pressed="activePreviewMode === 'fullUltimate' && selectedAnimationVersion === version.id" @click="selectedAnimationVersion = version.id; activePreviewMode = 'fullUltimate'"><span>{{ version.label }}</span><i v-if="activePreviewMode === 'fullUltimate' && selectedAnimationVersion === version.id"></i></button>
                </template>
                <button v-else-if="activeSpineSet === 'ultimate' && hasFullUltimate && ultimateAnimationsLoaded" type="button" class="catalog-animation full-ultimate-slot" :class="{ selected: activePreviewMode === 'fullUltimate' }" :aria-pressed="activePreviewMode === 'fullUltimate'" @click="activePreviewMode = 'fullUltimate'"><span>{{ t('Full Ultimate') }}</span><i v-if="activePreviewMode === 'fullUltimate'"></i></button>
                <template v-if="!(activeSpineSet === 'dating' && hasFatedGuestSceneVersions)">
                  <button v-for="name in availableAnimations" :key="name" class="catalog-animation" :class="{ selected: activePreviewMode === 'spine' && selectedAnimation === name }" @click="activePreviewMode = 'spine'; selectedAnimation = name"><span>{{ datingAnimationCatalog.find(item => item.key === name)?.label || name }}</span><i v-if="activePreviewMode === 'spine' && selectedAnimation === name"></i></button>
                </template>
                <div v-if="!availableAnimations.length && !(activeSpineSet === 'dating' && hasFatedGuestSceneVersions)" class="animation-empty">{{ t('Loading animations…') }}</div>
              </div>
              <div v-else class="catalog-layers-view">
                <div class="layers-search">
                  <Search :size="15" />
                  <input v-model="layerSearch" type="search" :placeholder="t('Search layers...')" :aria-label="t('Search layers')" />
                  <button v-if="layerSearch" type="button" class="layers-search-clear" :aria-label="t('Clear layer search')" @click="layerSearch = ''"><X :size="13" /></button>
                </div>
                <div class="layers-actions">
                  <button type="button" @click="setAllLayers(true)">{{ t('Show all') }}</button>
                  <button type="button" @click="setAllLayers(false)">{{ t('Hide all') }}</button>
                </div>
                <div v-if="availableLayers.length" class="layers-list">
                  <label v-for="name in filteredLayers" :key="name" class="layer-item">
                    <span class="layer-name">{{ name }}</span>
                    <input class="layer-checkbox" type="checkbox" :checked="layerVisibility[name] !== false" :aria-label="`${layerVisibility[name] === false ? t('Show') : t('Hide')} ${name}`" @change="toggleLayer(name)" />
                    <span class="layer-visibility-indicator" :class="{ hidden: layerVisibility[name] === false }" aria-hidden="true">
                      <Eye v-if="layerVisibility[name] !== false" :size="15" />
                      <EyeOff v-else :size="15" />
                    </span>
                  </label>
                  <div v-if="!filteredLayers.length" class="animation-empty">{{ t('No matching layers.') }}</div>
                </div>
                <div v-else class="animation-empty">{{ t('Layers appear after the Spine model loads.') }}</div>
              </div>
            </div>
          </aside>
          <section ref="stageRef" class="stage-panel" :class="{ 'controls-hidden': isFullscreen && fullscreenControlsHidden, 'mobile-fullscreen': fullscreenFallback }">
            <div class="panel-topline"><div class="panel-label"><span class="live-indicator"></span><span class="panel-costume-title">{{ activeCostumeTitle }}</span><span class="muted-tag" :class="activePreviewMode === 'fullUltimate' ? 'tag-ultimate' : activeSpineSet === 'character' ? 'tag-standard' : activeSpineSet === 'ultimate' ? 'tag-ultimate' : activeSpineSet === 'dating' ? 'tag-fg' : activeSpineSet === 'gluring' ? 'tag-gluring' : activeSpineSet === 'accessories' ? 'tag-accessory' : 'tag-standard'" :style="activePreviewMode !== 'fullUltimate' && activeSpineSet === 'illustration' ? { color: '#f3d18a', borderColor: '#9d7b3f', background: '#3a2e19' } : null">{{ activePreviewMode === 'fullUltimate' ? 'FULL ULTIMATE' : activePreviewMode === 'fullFatedGuest' ? 'FATED GUEST' : activeSpineSet === 'character' ? t('Standard').toUpperCase() : activeSpineSet === 'ultimate' ? t('Ultimate').toUpperCase() : activeSpineSet === 'dating' ? t('Fated Guest').toUpperCase() : activeSpineSet === 'gluring' ? t('Gluring').toUpperCase() : activeSpineSet === 'accessories' ? t('Accessories').toUpperCase() : t('Special Illustrations').toUpperCase() }}</span></div><div class="stage-actions"><span class="zoom-readout desktop-zoom-readout">{{ previewScale }}%</span><div v-if="activePreviewMode === 'spine' && (activeSpineSet === 'dating' || activeSpineSet === 'illustration') && availableSkins.length > 1" class="language-menu-wrap stage-language-menu" :class="{ open: skinMenuOpen }"><button type="button" class="icon-button skin-menu-trigger" data-tooltip="Skin Variants" aria-label="Skin Variants" :aria-expanded="skinMenuOpen" @click="skinMenuOpen = !skinMenuOpen"><Palette :size="17" /></button><div v-if="skinMenuOpen" class="player-menu-popover language-popover"><button v-for="skin in availableSkins" :key="skin" type="button" class="language-option" :class="{ selected: selectedSkin === skin }" @click="selectedSkin = skin; skinMenuOpen = false">{{ skin }}<span v-if="selectedSkin === skin">✓</span></button></div></div><div v-if="availableLayers.length || activePreviewMode === 'fullFatedGuest' || activePreviewMode === 'fullUltimate'" class="stage-layer-tools desktop-layer-tools"><button ref="desktopUndoLayerButtonRef" type="button" class="icon-button layer-pick-stage-button" :data-tooltip="t('Undo layer change')" :aria-label="t('Undo layer change')" :disabled="!layerUndoStack.length" @click="undoLayerChange"><Undo2 :size="15" /></button><div v-if="activePreviewMode === 'fullFatedGuest' || activePreviewMode === 'fullUltimate'" class="fated-guest-skin-toolbar-slot"></div><div ref="voiceLanguageMenuRef" class="language-menu-wrap stage-language-menu" :class="{ open: voiceLanguageMenuOpen }"><button type="button" class="icon-button language-trigger" :data-tooltip="t('Voice language')" :aria-label="t('Voice language')" :aria-expanded="voiceLanguageMenuOpen" @click="voiceLanguageMenuOpen = !voiceLanguageMenuOpen"><AudioLines :size="15" /></button><div v-if="voiceLanguageMenuOpen" class="player-menu-popover language-popover"><button v-for="language in availableVoiceLanguages" :key="language" type="button" class="language-option" :class="{ selected: audioLanguage === language }" @click="setAudioLanguage(language); voiceLanguageMenuOpen = false">{{ language === 'JP_R18' ? 'JP18' : language }}<span v-if="audioLanguage === language">✓</span></button></div></div><button type="button" class="icon-button layer-pick-stage-button" :class="{ active: layerPickMode }" :data-tooltip="t('Select layer')" :aria-label="t('Select layer')" :aria-pressed="layerPickMode" @click="toggleLayerPickMode"><MousePointer2 :size="15" /></button></div><button class="icon-button desktop-zoom-button" :data-tooltip="t('Reset position and zoom')" :aria-label="t('Reset position and zoom')" @click="resetViewerPositionAndLayers()"><RotateCcw :size="15" /></button><div v-if="availableLayers.length" class="stage-layer-tools mobile-layer-tools"><button ref="mobileUndoLayerButtonRef" type="button" class="icon-button layer-pick-stage-button" :data-tooltip="t('Undo layer change')" :aria-label="t('Undo layer change')" :disabled="!layerUndoStack.length" @click="undoLayerChange"><Undo2 :size="15" /></button><button type="button" class="icon-button layer-pick-stage-button" :data-tooltip="t('Voice language')" :aria-label="t('Voice language')" @click="setAudioLanguage(availableVoiceLanguages[(availableVoiceLanguages.indexOf(audioLanguage) + 1) % availableVoiceLanguages.length])"><AudioLines :size="15" /></button><button type="button" class="icon-button layer-pick-stage-button" :class="{ active: layerPickMode }" :data-tooltip="t('Select layer')" :aria-label="t('Select layer')" :aria-pressed="layerPickMode" @click="toggleLayerPickMode"><MousePointer2 :size="15" /></button></div><button class="icon-button mobile-camera-reset" :aria-label="t('Reset position and zoom')" @click="resetViewerPositionAndLayers()"><RotateCcw :size="15" /></button><button v-if="fullscreenFallback" type="button" class="icon-button mobile-fullscreen-exit" :aria-label="t('Exit Full Screen')" :title="t('Exit Full Screen')" @click="exitMobileFullscreen"><X :size="20" /></button></div></div>
            <div class="stage stage-large" :class="selectedCharacterName.toLowerCase()" >
              <div class="stage-grid"></div><div class="orb orb-one"></div><div class="orb orb-two"></div>
              <div class="stage-watermark"><Sparkles :size="15" /> BROWNDUST2 L2D VIEWER</div>
              <SpinePreview v-if="activePreviewMode === 'spine'" ref="spinePreviewRef" :files="spineFiles" :asset-base="activeAssetBase" :runtime-version="activeSpineSet === 'dating' && selectedCharacterData.datingRuntimeVersion ? selectedCharacterData.datingRuntimeVersion : activeSpineSet === 'gluring' && selectedCharacterData.gluringRuntimeVersion ? selectedCharacterData.gluringRuntimeVersion : activeSpineSet === 'ultimate' && selectedCharacterData.cutsceneRuntimeVersion ? selectedCharacterData.cutsceneRuntimeVersion : (['067203', '003502', '067804', '067592', '003694', '061492', '065193', '068002', '068092', '004292', '003393', '060707', '061092'].includes(selectedCharacter) ? '4.2' : '4.1')" :first-animation="activeSpineSet === 'illustration'" :animation="previewAnimation" :skin="selectedSkin" :composites="activeComposites" :dating-tracks="activeSpineSet === 'dating' && selectedCharacterData.datingUsesTracks" :playing="playing" :loop="loopPlayback" :scale="previewScale" :speed="playbackSpeed" :use-current-camera="useCurrentCameraForExport" :audio-base="activeSpineSet === 'character' ? selectedAudioBase : ''" :volume="effectiveVolume" :show-loading="false" @loading="assetLoading = true; assetLoadingProgress = null" @loading-progress="assetLoadingProgress = $event" @ready="assetLoading = false; assetLoadingProgress = null; if (pendingScreenshotRoute) { pendingScreenshotRoute = false; openScreenshotModal() }" @animations="onAnimations" @skins="onSkins"  :layer-pick-mode="layerPickMode" @layers="onLayers" @pick-layer="removeLayer" @error="onSpineError" @progress="playbackProgress = $event" @export-progress="exportProgress = $event" @duration="animationDuration = $event" @zoom="previewScale = $event" />
              <FullUltimatePreview v-if="activePreviewMode === 'fullUltimate'" ref="fullUltimatePreviewRef" @loading-progress="assetLoadingProgress = $event" :key="selectedCharacter + ':' + activeSpineSet" :character-id="selectedCharacter" :cutscene-id="selectedCharacterData.cutscene" :scene-id="selectedCharacterData.cutsceneSceneId || selectedCharacter" :scene-path="fullUltimateScenePath" :asset-base-url="assetBaseUrl" :scene-label="'Full Ultimate'" :supports-animation-versions="hasAnimationVersions" :animation-version="selectedAnimationVersion" :initial-audio-language="audioLanguage" :volume="effectiveVolume" :layer-pick-mode="layerPickMode" @loading="assetLoading = true; assetLoadingProgress = null" @ready="assetLoading = false; assetLoadingProgress = null; if (pendingScreenshotRoute) { pendingScreenshotRoute = false; openScreenshotModal() }" @error="assetLoading = false; assetLoadingProgress = null" @layers="onLayers" @pick-layer="removeLayer" @zoom="previewScale = $event" @screenshot-request="openScreenshotModal" @export-request="openExportModal" @export-progress="exportProgress = $event" @volume-change="setVolume" @mute-toggle="toggleMute" />
              <FullUltimatePreview v-else-if="activePreviewMode === 'fullFatedGuest'" ref="fatedGuestPreviewRef" @loading-progress="assetLoadingProgress = $event" :key="selectedCharacter + ':' + selectedFatedGuestVersion" :scene-document-id="selectedCharacterData.fatedGuestSceneId" :scene-path="fatedGuestScenePaths[selectedFatedGuestVersion]" :asset-base-url="assetBaseUrl" :scene-label="'Fated Guest'" :supports-animation-versions="true" :animation-version="selectedFatedGuestVersion" :initial-audio-language="audioLanguage" :volume="effectiveVolume" @loading="assetLoading = true; assetLoadingProgress = 0" @ready="assetLoading = false; assetLoadingProgress = null; if (pendingScreenshotRoute) { pendingScreenshotRoute = false; openScreenshotModal() }" @error="assetLoading = false; assetLoadingProgress = null" @zoom="previewScale = $event" :fated-guest-mode="true" :fated-guest-animation="selectedFatedGuestAnimationOption" :animation-navigation-enabled="true" :previous-animation-available="canSelectPreviousFatedGuestAnimation" :next-animation-available="canSelectNextFatedGuestAnimation" @previous-animation="navigateFatedGuestAnimation(-1)" @next-animation="navigateFatedGuestAnimation(1)" @animations="onFatedGuestAnimations" :layer-pick-mode="layerPickMode" @layers="onLayers" @pick-layer="removeLayer" @audio-language="setAudioLanguage" @screenshot-request="openScreenshotModal" @export-request="openExportModal" @export-progress="exportProgress = $event" @volume-change="setVolume" @mute-toggle="toggleMute" />
              <div v-if="activePreviewMode === 'fullUltimate' && activeSpineSet === 'ultimate' && hasFullUltimate" style="position:fixed;left:-10000px;top:0;width:640px;height:480px;opacity:0;pointer-events:none;z-index:-1" aria-hidden="true">
                <SpinePreview :files="spineFiles" :asset-base="activeAssetBase" :runtime-version="selectedCharacterData.cutsceneRuntimeVersion" :animation="previewAnimation" :skin="selectedSkin" :composites="activeComposites" :playing="false" :loop="true" :scale="100" :speed="1" :show-loading="false" @animations="onAnimations" @skins="onSkins" @error="onSpineError" />
              </div>
              <div v-if="activePreviewMode === 'spine' && activeSpineSet === 'dating' && multiDatingVariants.length > 1" style="position:fixed;left:-10000px;top:0;width:640px;height:480px;opacity:0;pointer-events:none;z-index:-1" aria-hidden="true">
                <SpinePreview v-for="variant in multiDatingVariants.slice(1)" :key="variant" :asset-base="characterAssetRoot + 'dating/' + variant" :runtime-version="selectedCharacterData.datingRuntimeVersion || selectedCharacterData.cutsceneRuntimeVersion" animation="" :dating-tracks="true" :playing="false" :loop="true" :scale="100" :speed="1" @animations="onDatingPreloadAnimations(variant, $event)" />
              </div>
              <div v-if="assetLoading" class="stage-loading-indicator" :class="{ 'is-indeterminate': assetLoadingProgress == null }">
                <span class="stage-loading-label">{{ t('Loading...') }}</span>
                <div class="stage-loading-bar" role="progressbar" :aria-label="t('Loading...')" :aria-valuemin="0" :aria-valuemax="100" :aria-valuenow="assetLoadingProgress == null ? undefined : Math.round(assetLoadingProgress * 100)" :aria-valuetext="assetLoadingProgress == null ? t('Loading...') : Math.round(assetLoadingProgress * 100) + '%'">
                  <span class="stage-loading-bar-track"><span class="stage-loading-bar-fill" :style="assetLoadingProgress == null ? {} : { width: (assetLoadingProgress * 100) + '%', transform: 'none' }"></span></span>
                </div>
                <span v-if="assetLoadingProgress != null" class="stage-loading-percent">{{ Math.round(assetLoadingProgress * 100) }}%</span>
              </div>
              <div v-if="activePreviewMode === 'spine' && importError" class="spine-error">{{ importError }}</div>
              <div v-if="activePreviewMode === 'spine' && !activeAssetBase && !spineFiles.length" class="stage-placeholder"><div class="placeholder-emblem"><Image :size="31" /></div><div class="placeholder-title">{{ selectedCharacterName }}</div><div class="placeholder-subtitle">{{ t('CHARACTER PREVIEW') }}</div><div class="placeholder-rule"></div><p>{{ t('Animation preview will appear here') }}<br />{{ t('when a compatible asset is loaded.') }}</p><button class="button-primary small" @click="showImport = true"><Plus :size="15" /> {{ t('Add character files') }}</button></div>
              
            </div>
            <div v-if="activePreviewMode === 'spine'" class="player-bar">
              <div class="player-controls"><button class="icon-button" :aria-label="t('Previous animation')" @click="selectRelativeAnimation(-1)" :disabled="!availableAnimations.length"><ChevronLeft :size="17" /></button><button class="play-button" :aria-label="t('Play or pause')" @click="playing = !playing"><Pause v-if="playing" :size="17" /><Play v-else :size="17" /></button><button class="icon-button" :aria-label="t('Next animation')" @click="selectRelativeAnimation(1)" :disabled="!availableAnimations.length"><ChevronRight :size="17" /></button><span class="timecode">{{ previewAnimation || t('No animation selected') }}</span></div>
              <div class="timeline-group"><div class="timeline timeline-seek" :style="{ '--timeline-hover-x': (timelineHoverProgress * 100) + '%' }" role="slider" :aria-label="t('Seek animation')" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(playbackProgress * 100)" @pointerdown="seekTimeline" @pointermove="seekTimeline" @pointerup="endTimelineSeek" @pointercancel="endTimelineSeek" @lostpointercapture="endTimelineSeek" @mousemove="updateTimelineHover" @mouseleave="timelineHoverProgress = 0"><span class="timeline-played" :style="{ width: (playbackProgress * 100) + '%' }"></span><span class="timeline-hover" :style="{ width: (timelineHoverProgress * 100) + '%' }"></span></div><span class="timeline-time">{{ formatTime(playbackProgress * animationDuration) }} / {{ formatTime(animationDuration) }}</span></div>
              <div class="player-options"><div class="volume-control" @mouseenter="volumeSliderOpen = true" @mouseleave="volumeSliderOpen = false"><div class="volume-slider-popover" :class="{ visible: volumeSliderOpen }"><input type="range" min="0" max="1" step="0.01" :value="volumeMuted ? 0 : volumeLevel" :aria-label="t('Volume')" @input="setVolume($event.target.value)" /></div><button type="button" class="icon-button volume-trigger" :aria-label="volumeMuted ? t('Unmute') : t('Mute')" @click="toggleMute"><VolumeX v-if="volumeMuted || volumeLevel === 0" :size="17" /><Volume2 v-else :size="17" /></button></div><button v-if="isFullscreen" class="icon-button fullscreen-reset-button" :data-tooltip="t('Reset position and zoom')" :aria-label="t('Reset position and zoom')" @click="spinePreviewRef?.resetView?.()"><RotateCcw :size="15" /></button><button class="speed-button" :data-tooltip="t('Playback speed')" :aria-label="t('Playback speed')" @click="cycleSpeed">{{ playbackSpeed }}×</button><button class="icon-button export-icon-button screenshot-button" :data-tooltip="t('Save screenshot')" :aria-label="t('Save screenshot')" :disabled="isScreenshotting" @click="openScreenshotModal"><Camera :size="17" /></button><div ref="exportMenuRef" class="export-menu-wrap"><button class="icon-button export-icon-button animation-export-button" :class="{ active: exportMenuOpen }" :data-tooltip="isExportingAnimation ? t('Exporting animation') : t('Export animation')" :aria-label="t('Export animation')" :aria-expanded="exportMenuOpen" :disabled="isExportingAnimation || !selectedAnimation" @click="openExportModal"><Download :size="16" /></button><div v-if="exportMenuOpen" class="export-menu-popover"><button type="button" @click="exportAnimation('frames')">{{ t('Export frames (ZIP)') }}</button><button type="button" @click="exportAnimation('webm')">{{ t('Export WebM') }}</button><button type="button" @click="exportAnimation('gif')">{{ t('Export GIF') }}</button></div></div><button class="icon-button fullscreen-toggle-button" :data-tooltip="isFullscreen ? t('Exit Full Screen') : t('Full Screen')" :aria-label="isFullscreen ? t('Exit Full Screen') : t('Full Screen')" @click="toggleFullscreen"><Minimize2 v-if="isFullscreen" :size="16" /><Expand v-else :size="16" /></button></div>
            </div>
            <nav class="mobile-workspace-nav" aria-label="Viewer controls">
              <button type="button" :class="{ active: mobilePanel === 'characters' }" @click="mobilePanel = mobilePanel === 'characters' ? '' : 'characters'"><Search :size="17" /><span>{{ t('Characters') }}</span></button>
              <button type="button" :class="{ active: mobilePanel === 'animations' }" @click="mobilePanel = mobilePanel === 'animations' ? '' : 'animations'; activeCatalogMode = 'animations'"><Film :size="17" /><span>{{ t('Animations') }}</span></button>
              <button type="button" :class="{ active: mobilePanel === 'layers' }" @click="mobilePanel = mobilePanel === 'layers' ? '' : 'layers'; activeCatalogMode = 'layers'"><Layers3 :size="17" /><span>{{ t('Layers') }}</span></button>
            </nav>
          </section>
        </div>
      </section>

      <section v-else class="page simple-page">
        <div class="page-heading"><div><div class="eyebrow">BROWNDUST2 L2D VIEWER</div><h1>{{ activeTab === 'library' ? t('Asset library') : t('Collections') }}<span class="heading-period">.</span></h1><p>{{ t('This workspace is ready for your character and animation assets.') }}</p></div><button class="button-secondary" @click="showImport = true"><CloudUpload :size="16" /> {{ t('Import assets') }}</button></div>
        <div class="empty-state-large"><div class="empty-icon"><BookOpen :size="23" /></div><h2>{{ activeTab === 'library' ? t('Your library starts here') : t('Your collections starts here') }}</h2><p>{{ t('Import compatible files and they will appear in this workspace.') }}</p><button class="button-primary" @click="showImport = true"><Plus :size="16" /> {{ t('Import assets') }}</button></div>
      </section>
    </main>

    <div v-if="couponModalOpen" class="modal-backdrop coupon-backdrop" @click.self="closeCouponCenter">
      <section class="coupon-modal" role="dialog" aria-modal="true" aria-labelledby="coupon-title">
        <div class="modal-heading">
          <div><div class="eyebrow">BROWN DUST 2</div><h2 id="coupon-title">{{ t('COUPON CENTER') }}</h2></div>
          <button type="button" class="icon-button" :aria-label="t('Close changelog')" @click="closeCouponCenter"><X :size="18" /></button>
        </div>
        <label class="coupon-nickname-label" for="coupon-nickname">{{ t('Enter your in-game nickname') }}</label>
        <input id="coupon-nickname" v-model="couponNickname" class="coupon-nickname-input" type="text" autocomplete="nickname" maxlength="40" :placeholder="t('Enter your in-game nickname')" @input="saveCouponNickname" />
        <div class="coupon-list">
          <article v-for="coupon in activeCouponList" :key="coupon.code" class="coupon-card">
            <div class="coupon-card-main">
              <div class="coupon-card-code">{{ coupon.code }}</div>
              <div class="coupon-card-reward">{{ locale === 'ru' ? coupon.rewardRu : coupon.reward }}</div>
              <div class="coupon-card-expiry">{{ t('Expires') }}: {{ locale === 'ru' ? (coupon.expiresRu || coupon.expires) : coupon.expires }}</div>
            </div>
            <span class="coupon-status" :class="'status-' + (couponStatus(coupon.code) || 'idle')" :title="couponStatusDetail(coupon.code)">{{ couponStatusLabel(coupon.code) }}</span>
          </article>
        </div>
        <button type="button" class="button-primary coupon-claim-button" :disabled="!couponNickname.trim() || couponClaiming" @click="claimAllCoupons">
          <TicketPercent v-if="!couponClaiming" :size="16" /><span>{{ couponClaiming ? t('Claiming...') : t('CLAIM ALL') }}</span>
        </button>
        <p v-if="!couponNickname.trim()" class="coupon-helper">{{ t('Enter your nickname to continue') }}</p>
        <p class="coupon-footnote">{{ t('Rewards are sent to your in-game mailbox.') }}</p>
      </section>
    </div>
    <div v-if="screenshotModalOpen" class="modal-backdrop screenshot-backdrop" @click.self="closeScreenshotModal">
      <section class="changelog-modal screenshot-modal" role="dialog" aria-modal="true" aria-labelledby="screenshot-title">
        <div class="modal-heading"><div><div class="eyebrow">BROWN DUST 2 · L2D VIEWER</div><h2 id="screenshot-title">{{ t('Screenshot') }}</h2></div><button type="button" class="icon-button" :aria-label="t('Close screenshot')" @click="closeScreenshotModal"><X :size="18" /></button></div>
        <div class="screenshot-workspace">
          <div class="screenshot-preview-panel">
            <div class="screenshot-preview-frame" :class="{ transparent: transparentScreenshot }" :style="{ aspectRatio: screenshotBaseWidth + ' / ' + screenshotBaseHeight }">
              <img v-if="screenshotPreviewUrl" ref="screenshotPreviewImage" :src="screenshotPreviewUrl" :alt="t('Screenshot preview')" draggable="false" />
              <div v-if="screenshotPreviewUrl" class="screenshot-crop-surface" @pointerdown="startScreenshotCrop" @pointermove="moveScreenshotCrop" @pointerup="endScreenshotCrop" @pointercancel="endScreenshotCrop">
                <div v-if="(screenshotCropApplied || screenshotCropDragging) && screenshotCrop.width > 0 && screenshotCrop.height > 0" class="screenshot-crop-selection" :style="screenshotCropSelectionStyle()"></div>
                <div v-if="screenshotCropDragging" class="screenshot-crop-dimensions" :style="screenshotCropDimensionsStyle()">{{ screenshotSelectionResolution.width }} × {{ screenshotSelectionResolution.height }} px</div>
              </div>
              <div v-if="screenshotPreviewBusy" class="screenshot-preview-loading">{{ t('Preparing preview…') }}</div><div v-else-if="!screenshotPreviewUrl" class="screenshot-preview-loading">{{ t('Preview unavailable') }}</div>
            </div>
          </div>
          <div class="screenshot-settings-panel">
            <article class="changelog-entry"><div class="changelog-entry-meta">{{ t('OUTPUT RESOLUTION') }}</div><div class="screenshot-resolution-fields"><label>{{ t('Width') }}<div class="screenshot-number-control"><input type="number" min="1" max="12000" step="1" v-model.number="screenshotWidth" @change="applyScreenshotResolution" /><div class="screenshot-number-arrows"><button type="button" :aria-label="t('Increase width')" @click="stepScreenshotDimension('width', 1)"><ChevronUp :size="11" /></button><button type="button" :aria-label="t('Decrease width')" @click="stepScreenshotDimension('width', -1)"><ChevronDown :size="11" /></button></div></div></label><span>×</span><label>{{ t('Height') }}<div class="screenshot-number-control"><input type="number" min="1" max="12000" step="1" v-model.number="screenshotHeight" @change="applyScreenshotResolution" /><div class="screenshot-number-arrows"><button type="button" :aria-label="t('Increase height')" @click="stepScreenshotDimension('height', 1)"><ChevronUp :size="11" /></button><button type="button" :aria-label="t('Decrease height')" @click="stepScreenshotDimension('height', -1)"><ChevronDown :size="11" /></button></div></div></label></div><small class="screenshot-muted">{{ t('Enter the exact output dimensions in pixels.') }}</small></article>
            <article class="changelog-entry"><div class="changelog-entry-meta">{{ t('SCREENSHOT SETTINGS') }}</div><button type="button" class="screenshot-setting-row" :class="{ selected: transparentScreenshot }" @click="transparentScreenshot = !transparentScreenshot; refreshScreenshotPreview()">{{ t('Transparent background') }}<span>{{ transparentScreenshot ? t('On') : t('Off') }}</span></button><button type="button" class="screenshot-setting-row" :class="{ selected: useCurrentCameraForExport }" @click="useCurrentCameraForExport = !useCurrentCameraForExport; refreshScreenshotPreview()">{{ t('Use current camera') }}<span>{{ useCurrentCameraForExport ? t('On') : t('Off') }}</span></button></article>
          </div>
        </div>
        <p v-if="screenshotError" class="screenshot-error">{{ screenshotError }}</p>
        <div class="screenshot-modal-footer"><div><button type="button" class="button-secondary" @click="resetScreenshotCrop" :disabled="screenshotPreviewBusy">{{ t('Reset') }}</button><button type="button" class="button-primary" @click="takeScreenshot" :disabled="isScreenshotting || !screenshotPreviewUrl"><Camera :size="15" />{{ isScreenshotting ? t('Saving…') : t('Save screenshot') }}</button></div></div>
      </section>
    </div>
    <div v-if="exportModalOpen" class="modal-backdrop screenshot-backdrop" @click.self="closeExportModal">
      <section class="changelog-modal screenshot-modal animation-export-modal" role="dialog" aria-modal="true" aria-labelledby="animation-export-title">
        <div class="modal-heading"><div><div class="eyebrow">BROWN DUST 2 · L2D VIEWER</div><h2 id="animation-export-title">{{ t('Export animation') }}</h2></div><button type="button" class="icon-button" aria-label="Close export" @click="closeExportModal" :disabled="isExportingAnimation"><X :size="18" /></button></div>
        <div class="screenshot-workspace">
          <div class="screenshot-preview-panel">
            <div class="animation-export-summary">
              <div class="animation-export-preview" :class="{ 'is-transparent': exportTransparent }" :style="{ aspectRatio: `${exportWidth} / ${exportHeight}` }">
                <canvas ref="exportPreviewCanvas" :aria-label="previewAnimation || selectedCharacterName"></canvas>
                <span v-if="exportPreviewLoading" class="animation-export-preview-status">{{ t('Preparing preview…') }}</span>
              </div>
              <div v-if="exportPreviewDuration > 0" class="animation-export-timeline">
                <div class="timeline-group animation-export-timeline-group">
                  <span class="animation-export-timecode">{{ formatTime(exportPreviewProgress * exportPreviewDuration) }} / {{ formatTime(exportPreviewDuration) }}</span>
                  <div ref="exportTimelineTrack" class="timeline timeline-seek" :style="{ '--timeline-hover-x': (exportPreviewProgress * 100) + '%' }" role="slider" aria-label="Seek animation preview" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="Math.round(exportPreviewProgress * 100)" @pointerdown="seekExportTimelineAtPointer" @pointermove="seekExportTimelineAtPointer" @pointerup="endExportTimelineSeek" @pointercancel="endExportTimelineSeek" @lostpointercapture="endExportTimelineSeek">
                    <span class="timeline-played" :style="{ width: (exportPreviewProgress * 100) + '%' }"></span>
                    <div class="export-timeline-outside export-timeline-before" :style="{ width: (exportRangeStart / exportPreviewDuration * 100) + '%' }"></div>
                    <div class="export-timeline-outside export-timeline-after" :style="{ left: (exportRangeEnd / exportPreviewDuration * 100) + '%', width: (100 - exportRangeEnd / exportPreviewDuration * 100) + '%' }"></div>
                    <div class="export-timeline-handle export-timeline-in" :style="{ left: (exportRangeStart / exportPreviewDuration * 100) + '%' }" role="slider" tabindex="0" :aria-valuemin="0" :aria-valuemax="Math.round(exportRangeEnd * 1000 / exportPreviewDuration)" :aria-valuenow="Math.round(exportRangeStart * 1000 / exportPreviewDuration)" aria-label="Trim start" @pointerdown.prevent.stop="startExportTimelineDrag($event, 'start')" @keydown.left.prevent="nudgeExportRange('start', -1)" @keydown.right.prevent="nudgeExportRange('start', 1)"></div>
                    <div class="export-timeline-handle export-timeline-out" :style="{ left: (exportRangeEnd / exportPreviewDuration * 100) + '%' }" role="slider" tabindex="0" :aria-valuemin="Math.round(exportRangeStart * 1000 / exportPreviewDuration)" :aria-valuemax="1000" :aria-valuenow="Math.round(exportRangeEnd * 1000 / exportPreviewDuration)" aria-label="Trim end" @pointerdown.prevent.stop="startExportTimelineDrag($event, 'end')" @keydown.left.prevent="nudgeExportRange('end', -1)" @keydown.right.prevent="nudgeExportRange('end', 1)"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div class="screenshot-settings-panel">
            <article class="changelog-entry"><div class="changelog-entry-meta">{{ t('FORMAT') }}</div>
              <div class="animation-export-formats">
                <button type="button" :class="{ selected: exportFormat === 'webm' }" @click="setExportFormat('webm')">WEBM</button>
                <button type="button" :class="{ selected: exportFormat === 'gif' }" @click="setExportFormat('gif')">GIF</button>
                <button type="button" :class="{ selected: exportFormat === 'frames' }" @click="setExportFormat('frames')">PNG ZIP</button>
              </div>
            </article>
            <article class="changelog-entry"><div class="changelog-entry-meta">{{ t('OUTPUT RESOLUTION') }}</div>
              <div class="screenshot-resolution-fields"><label>{{ t('Width') }}<div class="screenshot-number-control"><input type="number" min="1" max="12000" step="1" v-model.number="exportWidth" @change="applyExportResolution" /><div class="screenshot-number-arrows"><button type="button" :aria-label="t('Increase width')" @click="stepExportDimension('width', 1)"><ChevronUp :size="11" /></button><button type="button" :aria-label="t('Decrease width')" @click="stepExportDimension('width', -1)"><ChevronDown :size="11" /></button></div></div></label><span>×</span><label>{{ t('Height') }}<div class="screenshot-number-control"><input type="number" min="1" max="12000" step="1" v-model.number="exportHeight" @change="applyExportResolution" /><div class="screenshot-number-arrows"><button type="button" :aria-label="t('Increase height')" @click="stepExportDimension('height', 1)"><ChevronUp :size="11" /></button><button type="button" :aria-label="t('Decrease height')" @click="stepExportDimension('height', -1)"><ChevronDown :size="11" /></button></div></div></label></div>
              <p v-if="exportWidth * exportHeight > 40000000" class="screenshot-error export-resolution-error">Maximum output size is 40 megapixels.</p>
              <div class="animation-export-fps">
                <span class="animation-export-fps-label">{{ t('Frame rate') }}</span>
                <div ref="exportFpsMenuRef" class="language-menu-wrap animation-export-fps-menu" :class="{ open: exportFpsMenuOpen }">
                  <button id="animation-export-frame-rate" class="animation-export-fps-trigger" type="button" :aria-label="t('Frame rate')" :aria-expanded="exportFpsMenuOpen" aria-haspopup="listbox" @click="toggleExportFpsMenu" @keydown.escape.prevent="closeExportFpsMenu">
                    <span>{{ exportFps }} FPS</span><ChevronDown :size="14" aria-hidden="true" />
                  </button>
                  <Teleport to="body">
                    <div v-if="exportFpsMenuOpen" class="animation-export-fps-popover" :style="{ top: `${exportFpsMenuPosition.top}px`, left: `${exportFpsMenuPosition.left}px` }" role="listbox" :aria-label="t('Frame rate')">
                      <button v-for="rate in exportFpsOptions" :key="rate" type="button" class="language-option" :class="{ selected: exportFps === rate }" role="option" :aria-selected="exportFps === rate" @click="selectExportFps(rate)">{{ rate }} FPS<span v-if="exportFps === rate">✓</span></button>
                    </div>
                  </Teleport>
                </div>
              </div>
            </article>
            <article class="changelog-entry"><div class="changelog-entry-meta">{{ t('EXPORT OPTIONS') }}</div>
              <button type="button" class="screenshot-setting-row" :class="{ selected: exportTransparent }" @click="exportTransparent = !exportTransparent">{{ t('Transparent background') }}<span>{{ exportTransparent ? t('On') : t('Off') }}</span></button>
              <button type="button" class="screenshot-setting-row" :class="{ selected: useCurrentCameraForExport }" @click="useCurrentCameraForExport = !useCurrentCameraForExport">{{ t('Use current camera') }}<span>{{ useCurrentCameraForExport ? t('On') : t('Off') }}</span></button>
            </article>
          </div>
        </div>
        <p v-if="exportError" class="screenshot-error">{{ exportError }}</p>
        <div class="screenshot-modal-footer"><div><span v-if="isExportingAnimation" class="animation-export-progress-label" role="status">{{ Math.round(exportProgress * 100) }}%</span><button class="button-primary" type="button" @click="exportAnimation" :disabled="isExportingAnimation || exportWidth < 1 || exportHeight < 1 || exportWidth > 12000 || exportHeight > 12000 || exportWidth * exportHeight > 40000000">{{ isExportingAnimation ? t('Exporting animation') : t('Export') }} <Download :size="15" /></button></div></div>
      </section>
    </div>
    <div v-if="changelogOpen" class="modal-backdrop changelog-backdrop" @click.self="changelogOpen = false">
      <section class="changelog-modal" role="dialog" aria-modal="true" aria-labelledby="changelog-title">
        <div class="modal-heading">
          <div><div class="eyebrow">BROWN DUST 2 · L2D VIEWER</div><h2 id="changelog-title">{{ t('Changelog') }}</h2></div>
          <button type="button" class="icon-button" :aria-label="t('Close changelog')" @click="changelogOpen = false"><X :size="18" /></button>
        </div>
        <div class="changelog-content">
          <div class="changelog-scroll-area">
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-12-31">31/12/2026</time><span class="changelog-new-badge">NEW</span></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Added the new GluRing system.') }}</p>
                <p>{{ t('Added the new Wistful Heart Nebris GluRing skin.') }}</p>
                <p>{{ t('Added GluRing video calls for Nebris.') }}</p>
                <p>{{ t('Added GluRing video calls for Veila.') }}</p>
                <p>{{ t('Added the new Geared Patroller Rafina costume.') }}</p>
                <p>{{ t('Updated the Hedonist Liberta Prestige Skin.') }}</p>
                <p>{{ t('Added new animations for New Hire Nebris Fated Guest.') }}</p>
                <p>{{ t('Updated the Rising Star Helena Special Skin.') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-12-28">28/12/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Reworked GIF export with an improved preview, adjustable output resolution, and frame rate options.') }}</p>
                <p>{{ t('Improved the skin variant switching system for Fated Guest scenes that support multiple skins.') }}</p>
                <p>{{ t('Added an export trimmer that lets you select the exact section of an animation to export.') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-12-17">17/12/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Added a new costume: Dominant Santa Valze.') }}</p>
                <p>{{ t('Added new special skins: Ace Hunter Valze, Miracle Present Palette.') }}</p>
                <p>{{ t('Added a new Fated Guest: Shadow Bunny Eleaneer.') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-12-12">12/12/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Added voice lines for Sacred Justia, Miracle Santa Mamonir, Override Santa Luvencia, Forever Mascot Yuri, Stranger Bunny Zenith, and Magical Winter Olivier, with JP/KR options and additional Japanese voice support for eligible costumes.') }}</p>
                <p>{{ t('Fixed Full Ultimate scene rendering, colors, overlays, screenshot capture, and audio switching.') }}</p>
                <p>{{ t('Added a shared volume control for Standard, Ultimate, and Fated Guest, with saved volume and mute settings.') }}</p>
                <p>{{ t('Improved screenshot capture with high-resolution rendering and a cropping feature for animations and cutscenes, including Ultimate and Fated Guest scenes.') }}</p>
                <p>{{ t('Updated layer removal with mouse-hover interaction, Ctrl + Z undo support, and Wireframe visualization of the 3D model\'s polygon mesh over its texture.') }}</p>
                <p>{{ t('Improved fullscreen controls and mobile navigation, and added direct links to characters, animations, layers, and screenshots.') }}</p>
                <p>{{ t('Improved client-side routing for more reliable navigation between viewer sections.') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-12-03">03/12/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Add new costume: Pure Santa Sacred Justia, Miracle Santa Mamonir, Override Santa Luvencia, Magical Winter Olivier.') }}</p>
                <p>{{ t('Update/Add prestige skin: Stranger Bunny Zenith, Forever Mascot Yuri, Override Santa Luvencia') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-11-19">19/11/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Added Cheers to Victory Venaka, including animations, cutscenes, and JP/KR voice lines.') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-11-18">18/11/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('Added support for accessory animations and a dedicated Accessories category.') }}</p>
                <p>{{ t('Completely redesigned layer display and visibility controls.') }}</p>
                <p>{{ t('Introduced a fully responsive mobile version with touch gestures, streamlined navigation, and a dedicated fullscreen mode.') }}</p>
                <p>{{ t('Added a coupon center for redeeming available codes, including one-click activation of all listed coupons.') }}</p>
                <p>{{ t('Added Russian interface localization.') }}</p>
                <p>{{ t('Improved the interface, filters, navigation, and animation browsing experience.') }}</p>
              </div>
            </article>
            <article class="changelog-entry">
              <div class="changelog-entry-meta"><time datetime="2026-11-05">05/11/2026</time></div>
              <div class="changelog-entry-copy">
                <p>{{ t('All special illustrations have been added and are now available under the Filters section.') }}</p>
                <p>{{ t('Added animations and cutscenes for Night of Betrayal Valze.') }}</p>
                <p>{{ t('Added animations and cutscenes for Liatris Sweet Temptation special skin.') }}</p>
                <p>{{ t('Various UI improvements and minor bug fixes.') }}</p>
              </div>
            </article>
          </div>
        </div>
      </section>
    </div>
    <div v-if="showImport" class="modal-backdrop" @click.self="showImport = false">
      <div class="import-modal"><div class="modal-heading"><div><div class="eyebrow">{{ t('ASSET MANAGER') }}</div><h2>{{ t('Import character files') }}</h2></div><button class="icon-button" @click="showImport = false"><X :size="18" /></button></div>
        <label class="drop-zone" @dragover.prevent @drop.prevent="onFiles"><input type="file" multiple accept=".skel,.json,.atlas,.png,.webp" @change="onFiles" /><span class="upload-icon"><CloudUpload :size="23" /></span><strong>{{ t('Choose files to import') }}</strong><small>{{ t('Drop files here or browse your device') }}</small><em>{{ t('Select the .atlas, .skel/.json file and all associated .png/.webp textures.') }}</em></label>
        <p v-if="importError" class="import-error">{{ importError }}</p>
        <div class="modal-footer"><span>{{ spineFiles.length ? t('Files are ready to preview') : t('Select a complete set of Spine files') }}</span><button class="button-primary" @click="showImport = false">{{ t('Done') }} <ChevronRight :size="15" /></button></div>
      </div>
    </div>
  </div>
</template>
<style>

.catalog-group-label{padding:7px 9px 3px;color:#8f879b;font:700 9px 'IBM Plex Mono',monospace;letter-spacing:1px;text-transform:uppercase}
.catalog-scene-list{display:flex;flex-direction:column;gap:4px;margin-top:8px;padding-top:7px;border-top:1px solid #ffffff12}

.language-trigger{ color:#fff !important; }
.language-trigger svg{ color:#fff !important; stroke:#fff !important; }
.language-trigger:hover{ color:#fff !important; }
.language-menu-wrap { position:relative; display:inline-flex; flex:0 0 34px; width:34px; height:34px; }
.language-menu-wrap.open { z-index:500; }
.stage-language-menu { flex:0 0 32px; width:32px; height:32px; }
.language-menu-wrap .language-popover { top:calc(100% + 8px); right:0; bottom:auto; z-index:500; width:150px; min-width:150px; }
.language-popover .language-option { min-height:32px; padding:8px 10px; border:0; border-radius:5px; background:transparent; color:#d8d4e0; font:inherit; font-size:10px; text-align:left; }
.language-popover .language-option:hover,
.language-popover .language-option.selected { background:#302b3d; color:#fff; }
.language-popover .language-option span { color:#c9b2ed; font-size:9px; }
.language-popover .language-option:focus-visible { outline:none; }
@media(max-width:600px) { .language-menu-wrap .language-popover { position:absolute; top:calc(100% + 8px); right:0; width:150px; max-width:calc(100vw - 16px); } }

.accessories-filter .accessories-filter-icon {
  box-sizing: border-box; display: grid; place-items: center;
  width: 23px; min-width: 23px; height: 19px; padding: 0;
  border: 1px solid #a94463; border-radius: 4px;
  background: #5b2036; color: #ff8ba8;
  font: 700 9px 'IBM Plex Mono', monospace; letter-spacing: -.4px; line-height: 1;
}
.accessories-filter:hover .accessories-filter-icon { border-color:#ef7998; background:#713047; color:#ffd0dc; }
.accessories-filter.active { border-color:#a94463; background:#3b1d2a; color:#ffd0dc; }
.accessories-filter.active .accessories-filter-icon { border-color:#ef7998; background:#713047; color:#fff0f4; }
.catalog-avatar.accessory-avatar { display:flex; align-items:center; justify-content:center; border-color:transparent; background:linear-gradient(145deg,#5b2036,#2d1721); color:#ff8ba8; box-shadow:none; }
.catalog-character.selected .catalog-avatar.accessory-avatar { border-color:#ef7998; box-shadow:0 0 0 2px #ef79982b,0 4px 14px #09070f88; }
.tag-accessory { color:#ff8ba8; border-color:#a94463; background:#5b2036; }
.panel-label .muted-tag.tag-accessory { color:#ff8ba8; border-color:#a94463; background:#5b2036; }
.panel-label .muted-tag.tag-accessory::before { background:#ff8ba8; box-shadow:0 0 5px #ff8ba866; }
.coupon-status { white-space: normal; overflow-wrap: anywhere; text-align: right; }
.layer-pick-toggle { display:inline-flex; align-items:center; justify-content:center; gap:6px; min-height:28px; padding:0 9px; border:1px solid #477b62; border-radius:6px; background:#172a22; color:#b9f4d0; font:inherit; font-size:10px; cursor:pointer; transition:background .16s ease,border-color .16s ease,color .16s ease,box-shadow .16s ease; }
.layer-pick-toggle:hover { border-color:#70e5a5; background:#1d3b2d; color:#fff; }
.layer-pick-toggle.active { border-color:#54f59a; background:linear-gradient(135deg,#176b43,#17412f); color:#fff; box-shadow:0 0 0 1px #54f59a33,0 0 14px #35d98144; }
.layer-pick-toggle:focus-visible { outline:2px solid #54f59a; outline-offset:2px; }
@media(max-width:600px) { .layer-pick-toggle { flex:1 1 100%; } }

.animation-export-modal{font-family:inherit}.animation-export-summary{display:flex;min-height:0;align-items:center;justify-content:center;flex-direction:column;gap:16px;border:0;border-radius:0;background:transparent;color:#d8d4e0;text-align:center;padding:0}.animation-export-preview{display:flex;align-items:center;justify-content:center;width:100%;min-height:0;flex:0 1 auto;overflow:hidden;border:0;border-radius:0;background:#111016}.animation-export-preview img{display:block;width:100%;height:auto;max-height:430px;object-fit:contain}.animation-export-preview-status{padding:24px;color:#a99bb8;font-size:10px}.animation-export-summary strong{max-width:100%;overflow-wrap:anywhere;color:#fff;font-size:12px;font-weight:600}.animation-export-summary span{color:#c9bfd4;font-size:10px}.animation-export-formats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px}.animation-export-formats button{min-height:38px;border:1px solid #ffffff20;border-radius:5px;background:#211e2a;color:#d8d4e0;font:inherit;font-size:10px;font-weight:600;cursor:pointer}.animation-export-formats button.selected{border-color:#a98ae8;background:#302b3d;color:#fff;box-shadow:0 0 0 1px #a98ae833}.animation-export-fps{display:flex;align-items:center;justify-content:space-between;gap:14px;margin-top:14px;color:#d8d4e0;font-size:10px}.animation-export-fps-label{flex:1;min-width:0}.animation-export-fps-menu{position:relative;flex:0 0 116px;width:116px}.animation-export-fps-trigger{display:flex;width:100%;min-height:34px;align-items:center;justify-content:space-between;gap:12px;padding:8px 10px;border:1px solid #ffffff20;border-radius:5px;background:#211e2a;color:#d8d4e0;font:inherit;font-size:10px;font-weight:600;text-align:left;cursor:pointer;transition:border-color .16s ease,background .16s ease}.animation-export-fps-trigger:hover,.animation-export-fps-menu.open .animation-export-fps-trigger{border-color:#a98ae866;background:#302b3d}.animation-export-fps-trigger:focus-visible{outline:none;border-color:#a98ae8;box-shadow:0 0 0 2px #a98ae833}.animation-export-fps-trigger svg{flex:0 0 auto;color:#c9bfd4;transition:transform .16s ease}.animation-export-fps-menu.open .animation-export-fps-trigger svg{transform:rotate(180deg)}.animation-export-fps-popover{position:fixed;top:0;left:0;right:auto;bottom:auto;z-index:10000;display:grid;gap:2px;box-sizing:border-box;width:116px;min-width:116px;max-height:calc(100dvh - 16px);overflow-y:auto;padding:4px;border:1px solid #ffffff20;border-radius:6px;background:#211e2a;box-shadow:0 10px 28px #0008}.animation-export-fps-popover .language-option{display:flex;width:100%;align-items:center;justify-content:space-between;min-height:30px;padding:7px 9px;border:0;border-radius:5px;background:transparent;color:#d8d4e0;font:inherit;font-size:10px;text-align:left;cursor:pointer}.animation-export-fps-popover .language-option:hover,.animation-export-fps-popover .language-option.selected{background:#302b3d;color:#fff}.animation-export-fps-popover .language-option span{color:#c9b2ed;font-size:9px}.animation-export-progress-label{display:inline-flex;align-items:center;justify-content:center;min-width:42px;margin-right:10px;color:#cbb6ec;font:inherit;font-size:10px;font-weight:600;font-variant-numeric:tabular-nums}
@media(max-width:700px){.animation-export-modal .screenshot-workspace{grid-template-columns:1fr}.animation-export-summary{min-height:0}.animation-export-preview img{max-height:260px}.animation-export-formats{gap:5px}}
</style>

<style>
/* Keep the live crop-size badge attached to the pointer, like the layer-hover tooltip. */
.screenshot-crop-dimensions {
  min-width: 132px;
  border-color: #705b91;
  background: rgba(25, 21, 34, .96);
  color: #eee5ff;
  box-shadow: 0 5px 18px rgba(0, 0, 0, .38), 0 0 10px rgba(169, 138, 232, .18);
  transform: translate(12px, 12px);
}
</style>


<style>
.stage-loading-indicator{position:absolute;z-index:30;left:50%;top:50%;display:flex;flex-direction:column;align-items:center;gap:9px;width:min(240px,54vw);transform:translate(-50%,-50%);pointer-events:none;color:#e9defa;text-shadow:0 1px 8px #09070f}
.stage-loading-label{font:600 11px 'Manrope',sans-serif;letter-spacing:.08em}
.stage-loading-bar{width:100%;height:6px;padding:1px;overflow:hidden;border:1px solid rgba(177,145,224,.42);border-radius:999px;background:rgba(15,13,21,.86);box-shadow:0 0 18px rgba(151,111,211,.22),inset 0 1px 2px #0008}
.stage-loading-bar-track{position:relative;display:block;width:100%;height:100%;overflow:hidden;border-radius:inherit;background:rgba(171,144,211,.16)}
.stage-loading-bar-fill{position:absolute;inset:0 auto 0 0;width:0;border-radius:inherit;background:linear-gradient(90deg,#7654ad,#b99ae9 55%,#f0e2ff);box-shadow:0 0 10px rgba(185,145,242,.72);transition:width .18s ease-out}
.stage-loading-percent{font:500 9px 'IBM Plex Mono',monospace;color:#bba8d5;font-variant-numeric:tabular-nums}
.stage-loading-indicator.is-indeterminate .stage-loading-bar-fill{left:-38%;width:38%;animation:stage-loading-sweep 1.2s ease-in-out infinite}
@keyframes stage-loading-sweep{from{transform:translateX(0)}to{transform:translateX(365%)}}
@media(prefers-reduced-motion:reduce){.stage-loading-bar-fill{transition:none;animation-duration:2.8s}}
</style>

<style>
/* Keep the preview canvas independent from output dimensions; only its inner frame changes aspect ratio. */
.export-resolution-error { margin: 8px 0 0; }
</style>
