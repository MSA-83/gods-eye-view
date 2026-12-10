# Shared application shell and views

### src/ui/views/index.js

```js
import { createApp } from 'vue';
import { applicationPinia } from '../vueRuntime.js';
import { applicationI18n } from '../i18n.js';
import WelcomeView from './WelcomeView.vue';
import ContextView from './ContextView.vue';
import LayerPanelsView from './LayerPanelsView.vue';
import CommandDockView from './CommandDockView.vue';
import DisplayControlsView from './DisplayControlsView.vue';
import CockpitView from './CockpitView.vue';
import SceneChromeView from './SceneChromeView.vue';
import ProviderSettingsView from './ProviderSettingsView.vue';
import IntelHudView from './IntelHudView.vue';
import StoriesView from './StoriesView.vue';

/**
 * Application views by name. A page places each one with a host element,
 * `<div class="gev-view" data-gev-view="NAME"></div>` (`display: contents`),
 * where the view's markup belongs.
 */
export const APPLICATION_VIEWS = Object.freeze({
  'provider-settings': ProviderSettingsView,
  'scene-chrome': SceneChromeView,
  cockpit: CockpitView,
  'display-controls': DisplayControlsView,
  'command-dock': CommandDockView,
  'layer-panels': LayerPanelsView,
  context: ContextView,
  welcome: WelcomeView,
  'intel-hud': IntelHudView,
  stories: StoriesView,
});

const mounted = new WeakMap();

/**
 * Render every application view into its host. Views belong to the page, as
 * their static markup did, so they are unmounted only when a later call omits
 * them; omit views before any control code is wired to them. Call before anything
 * reads or translates the page; repeated calls are harmless.
 * @param {Document} [doc] Page document.
 * @param {{omit?: string[]}} [options] Views this page leaves out; their
 *   hosts are removed, unmounting a view an earlier call rendered.
 */
export function mountApplicationViews(
  doc = globalThis.document,
  { omit = [] } = {},
) {
  for (const name of omit) {
    if (!Object.hasOwn(APPLICATION_VIEWS, name))
      throw new Error(`Unknown application view: ${name}`);
  }
  for (const host of doc?.querySelectorAll?.('[data-gev-view]') ?? []) {
    const name = host.getAttribute('data-gev-view');
    if (omit.includes(name)) {
      mounted.get(host)?.unmount();
      mounted.delete(host);
      host.remove();
      continue;
    }
    if (mounted.has(host)) continue;
    if (!Object.hasOwn(APPLICATION_VIEWS, name))
      throw new Error(`Unknown application view: ${name}`);
    const app = createApp(APPLICATION_VIEWS[name])
      .use(applicationPinia())
      .use(applicationI18n());
    app.mount(host);
    mounted.set(host, app);
  }
}

```

### src/ui/views/WelcomeView.vue

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { onBeforeUnmount, onMounted } from 'vue';
import { t } from '../../i18n/index.js';
import UiButton from '../kit/UiButton.vue';
import UiCheckbox from '../kit/UiCheckbox.vue';
import UiIcon from '../kit/UiIcon.vue';
import { followSelectorRootClass } from '../rail/rootClass.js';
import { useFirstRunStore } from '../stores/firstRun.js';

// While the launcher is on the page, `launcher-shown` is on the page root
// (src/ui/rail/rootClass.js; first-run.css reads it). It follows the element
// itself, so a launcher removed by anything, not only this view, clears it.
let stopLauncherClass = null;
onMounted(() => {
  stopLauncherClass = followSelectorRootClass(
    document,
    'launcher-shown',
    '#first-run-launcher',
    '#first-run-launcher',
  );
});
onBeforeUnmount(() => stopLauncherClass?.());

// The launcher initFirstRunExperience presents, and the controls it connects.
const { launcher, controls } = storeToRefs(useFirstRunStore());

// The suppress box's hook, as one object, so the box is not rendered again
// with every render of the welcome.
const suppressBoxAttrs = { 'data-first-run-suppress': '' };

function onPrimary(event) {
  if (launcher.value?.busy === 'true' || launcher.value?.closing) return;
  if (event?.detail > 1) return;
  controls.value?.choose('explore');
}

function onPrimaryKeydown(event) {
  if (event.repeat) event.preventDefault();
}

// A refused save puts the box back where the stored preference is.
function onSuppress(event) {
  const box = event.currentTarget;
  if (controls.value?.suppress(box.checked) === false) box.checked = !box.checked;
}
</script>

<template>
  <!-- Compact, non-modal first launch for open-source Core. Live feeds are not
       auto-enabled until the visitor asks; shared links skip this surface
       entirely. It returns every session until "Don't show this again" is
       ticked — see src/firstRunExperience.js for the full show policy. -->
  <!-- Tints the globe behind the card; click-through, so the card stays non-modal. -->
  <div v-if="!launcher?.removed && launcher?.shown" class="first-run-backdrop" :class="{ visible: launcher?.visible }" aria-hidden="true"></div>
  <aside
    v-if="!launcher?.removed"
    id="first-run-launcher"
    role="dialog"
    aria-labelledby="first-run-title"
    aria-describedby="first-run-description"
    tabindex="-1"
    :class="{ visible: launcher?.visible }"
    :hidden="!launcher?.shown"
    :aria-hidden="launcher?.closing ? 'true' : undefined"
    :aria-busy="launcher?.busy ?? undefined"
    :data-state="launcher?.state ?? undefined"
  >
    <div class="first-run-scanline" aria-hidden="true"></div>
    <header class="first-run-header">
      <span class="first-run-kicker">{{ t('MISSION CONTROL · FIRST LAUNCH') }}</span>
      <!-- A button, not just a hint: phones and tablets have no ESC key. It
           closes exactly as ESC does, for this session only. Touch screens
           see SKIP; a keyboard sees SKIP · ESC (first-run.css). -->
      <UiButton class="first-run-dismiss" data-first-run-dismiss @click="controls?.dismiss()">
        <span class="first-run-dismiss-key">{{ t('SKIP · ESC') }}</span>
        <span class="first-run-dismiss-touch">{{ t('SKIP') }}</span>
      </UiButton>
    </header>
    <h2 id="first-run-title">{{ t('Your window to the world') }}</h2>
    <p id="first-run-description">{{ t('It feels like a forbidden cockpit—then you realize the sources are public and the data is real.') }}</p>
    <div class="first-run-choices ui-scroll" :data-scrollable="launcher?.scrollable ?? undefined">
      <div class="first-run-hero" data-first-run-mode="god">
        <div class="first-run-preview first-run-preview--god" aria-hidden="true">
          <i>
            <svg class="first-run-globe" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1">
              <circle cx="32" cy="32" r="26" />
              <path d="M6 32h52M10 19h44M10 45h44" />
              <g class="first-run-meridians">
                <ellipse cx="32" cy="32" rx="26" ry="26" style="--m: 0" />
                <ellipse cx="32" cy="32" rx="26" ry="26" style="--m: 0.38" />
                <ellipse cx="32" cy="32" rx="26" ry="26" style="--m: 0.71" />
                <ellipse cx="32" cy="32" rx="26" ry="26" style="--m: 0.92" />
              </g>
            </svg>
          </i>
          <svg class="first-run-callouts" viewBox="0 0 360 150" preserveAspectRatio="xMidYMid meet" fill="none" stroke="currentColor" stroke-width="1">
            <path class="first-run-brackets" d="M12 24V12h12M336 12h12v12M348 126v12h-12M24 138H12v-12" />
            <circle class="first-run-orbit" cx="180" cy="68" r="46" />
            <g class="first-run-callout first-run-callout--a">
              <circle class="first-run-blip" cx="198" cy="52" r="2" />
              <circle class="first-run-ping" cx="198" cy="52" r="2" />
              <polyline class="first-run-leader" points="198,52 224,28 290,28" pathLength="1" />
              <path class="first-run-label" d="M228 23h36M228 33h22" />
            </g>
            <g class="first-run-callout first-run-callout--b">
              <circle class="first-run-blip" cx="162" cy="84" r="2" />
              <circle class="first-run-ping" cx="162" cy="84" r="2" />
              <polyline class="first-run-leader" points="162,84 136,106 70,106" pathLength="1" />
              <path class="first-run-label" d="M76 101h36M76 111h22" />
            </g>
            <g class="first-run-time">
              <line class="first-run-time-track" x1="112" y1="132" x2="248" y2="132" />
              <path class="first-run-time-ticks" d="M112 130v4 M129 131v2 M146 130v4 M163 131v2 M180 130v4 M197 131v2 M214 130v4 M231 131v2 M248 130v4" />
              <line class="first-run-time-played" x1="112" y1="132" x2="248" y2="132" />
              <g class="first-run-time-head">
                <line x1="112" y1="127" x2="112" y2="137" />
                <path d="M110 126h4l-2 2.5z" />
              </g>
            </g>
          </svg>
        </div>
        <div class="first-run-hero-caption">
          <p class="first-run-mode-title">
            <strong>{{ t('KEYHOLE') }}</strong>
            <span class="first-run-tag">{{ t('CINEMATIC') }}</span>
          </p>
          <p class="first-run-hero-meta">{{ t('spy-satellite scope, tactical HUD, FLIR · NVG · CRT') }}</p>
        </div>
      </div>

      <ul class="first-run-tips">
        <li class="first-run-tip first-run-tip--search">
          <span class="first-run-tip-art" aria-hidden="true"><UiIcon name="search" :size="null" /><i class="first-run-tip-caret"></i></span>
          <span class="first-run-tip-copy">
            <strong>{{ t('Fly anywhere') }}</strong>
            <small>{{ t('Press / to search places, live flights, ships or > commands.') }}</small>
          </span>
        </li>
        <li class="first-run-tip first-run-tip--layers">
          <span class="first-run-tip-art" aria-hidden="true"><UiIcon name="layers" :size="null" /><i class="first-run-tip-dot"></i></span>
          <span class="first-run-tip-copy">
            <strong>{{ t('Smart layers') }}</strong>
            <small>{{ t('AUTO adapts feeds as you zoom. Pin or toggle any feed in DATA LAYERS.') }}</small>
          </span>
        </li>
        <li class="first-run-tip first-run-tip--context">
          <span class="first-run-tip-art" aria-hidden="true"><UiIcon name="my_location" :size="null" /><i class="first-run-tip-ring"></i></span>
          <span class="first-run-tip-copy">
            <strong>{{ t('Inspect & looks') }}</strong>
            <small>{{ t('Click anything for details, or press 1–6 for CRT, NVG and FLIR looks.') }}</small>
          </span>
        </li>
      </ul>
    </div>
    <div class="first-run-footer">
      <UiCheckbox class="first-run-suppress" :input-attrs="suppressBoxAttrs" @change="onSuppress">
        <span>{{ t("Don't show this again") }}</span>
      </UiCheckbox>
      <!-- The status line: empty until a mission or storage refusal reports a
           note. It sits in the footer row, so it never changes the card's
           height. -->
      <p class="first-run-note" data-first-run-status role="status" aria-live="polite">{{ launcher?.status ?? '' }}</p>
      <UiButton
        class="first-run-enter"
        data-first-run-choice="explore"
        data-first-run-primary
        aria-describedby="first-run-title first-run-description"
        :aria-disabled="String(launcher?.busy === 'true')"
        @keydown.enter="onPrimaryKeydown"
        @click="onPrimary"
      >
        {{ t('ENTER KEYHOLE') }} <UiIcon name="arrow_forward" :size="null" />
      </UiButton>
    </div>
  </aside>
</template>

```

### src/ui/views/SceneChromeView.vue

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { t } from '../../i18n/index.js';
import { useDisplayStore } from '../stores/display.js';
import { useLocationStore } from '../stores/location.js';
import { useRecordingStore } from '../stores/recording.js';
import { useStatusStore } from '../stores/status.js';
import { useWorldOverlayActionsStore } from '../stores/worldOverlayActions.js';
import { vClassToggle } from '../rail/classToggle.js';
import ImagerySplitView from './panels/ImagerySplitView.vue';
import MissionReplayOverlay from './panels/MissionReplayOverlay.vue';
import DataPacks from './panels/DataPacks.vue';
import SceneInteractions from './panels/SceneInteractions.vue';
import SplitFlapText from './panels/SplitFlapText.vue';
import WindInspectionMarker from './panels/WindInspectionMarker.vue';
import CelestialRing from './panels/CelestialRing.vue';
import ScreenAnnotations from './panels/ScreenAnnotations.vue';
import AwarenessDirection from './panels/AwarenessDirection.vue';
import UiButton from '../kit/UiButton.vue';
import GlobeActions from './panels/GlobeActions.vue';
import { useGlobeActionsStore } from '../stores/globeActions.js';
import Omnibar from './panels/Omnibar.vue';
import RenderFailure from './panels/RenderFailure.vue';
import WorldTimeline from './panels/WorldTimeline.vue';

// The title's logo goes back to live at the start view, as the shell answers it.
const globeActions = useGlobeActionsStore();
// The ACTIVE STYLE corner shows the style VisualSettings publishes.
const { style } = storeToRefs(useDisplayStore());
// The status chips, toast and FPS readout show what ShellFeedback,
// CctvControls, createToast() and createFrameRateMonitor() publish.
const { loading, traffic, cctv, toast, fps } = storeToRefs(useStatusStore());
// The safe frame a recording composes in, as RecordingControls publishes it.
const { safeFrame } = storeToRefs(useRecordingStore());
// The ORBIT indicator LocationControls offers.
const { view: location } = storeToRefs(useLocationStore());
// The focusable mirror of the overlay cards the world overlay painted.
const { actions: targets, controls: overlayControls } = storeToRefs(
  useWorldOverlayActionsStore(),
);
// Each button activates the target of the list it was rendered for.
const onOverlayAction = (owner, key) => () =>
  overlayControls.value?.activate(owner, key);
// Every accepted focus rewrites the status, so the live region announces a
// repeated focus again.
const vOverlayStatus = {
  mounted(el, { value }) {
    el.textContent = value?.status ?? '';
  },
  updated(el, { value, oldValue }) {
    if (value?.announced !== oldValue?.announced || !value)
      el.textContent = value?.status ?? '';
  },
};
// Every show rewrites the toast's text, so the live region announces a
// repeated message again; hiding leaves it as it fades.
const vToastText = {
  mounted(el, { value }) {
    el.textContent = value?.text ?? '';
  },
  updated(el, { value, oldValue }) {
    if (value?.shown !== oldValue?.shown) el.textContent = value?.text ?? '';
  },
};
// Keep an action toast on screen while hovered or focused, releasing only once
// neither pointer nor focus remains inside.
let toastPointerInside = false;
let toastFocusInside = false;
function onToastEnter(kind) {
  if (kind === 'pointer') toastPointerInside = true;
  else toastFocusInside = true;
  if (toast.value?.visible && toast.value?.action) toast.value.hold?.();
}
function onToastLeave(kind, event) {
  if (kind === 'pointer') toastPointerInside = false;
  else if (
    event?.relatedTarget &&
    event?.currentTarget?.contains?.(event.relatedTarget)
  )
    return;
  else toastFocusInside = false;
  if (!toastPointerInside && !toastFocusInside) toast.value?.release?.();
}
</script>

<template>
  <div id="cesiumContainer"></div>
  <RenderFailure />
  <div id="world-overlay-root" aria-hidden="true">
    <canvas id="world-overlay-canvas"></canvas>
  </div>
  <div id="world-overlay-actions" class="world-overlay-accessibility" role="region" :aria-label="t('Visible map targets')">
    <div id="world-overlay-action-list"><UiButton v-for="item in targets?.items ?? []" :key="item.key" :aria-label="item.label" :pressed="Boolean(item.selected)" :data-overlay-action-key="item.key" :onClick="onOverlayAction(targets.owner, item.key)">{{ item.label }}</UiButton></div>
    <div id="world-overlay-status" v-overlay-status="targets" role="status" aria-live="polite" aria-atomic="true"></div>
  </div>

  <!-- Title -->
  <div id="title-bar">
    <div class="title-glow"></div>
    <h1 aria-labelledby="title-wordmark"><UiButton class="title-logo brand-logo" data-logo-gaze data-logo-src="/logo.svg" :aria-label="t('Back to live at the starting view')" :title="t('Back to live at the starting view')" @click="globeActions.act('home')"><img src="/logo.svg" alt="" /></UiButton> <span id="title-wordmark" translate="no">GOD'S EYE <span class="title-accent">VIEW</span></span></h1>
    <p class="subtitle scene-text-holdout">{{ t('YOUR WINDOW TO THE WORLD') }}</p>
    <div v-if="fps" class="frame-rate-readout scene-text-holdout" :hidden="!fps.visible" :title="t('Rendered globe frames per second · toggle with `')">{{ fps.text }}</div>
  </div>

  <!-- Style indicator -->
  <div id="style-indicator">
    <span class="indicator-label scene-text-holdout">{{ t('ACTIVE STYLE') }}</span>
    <span class="indicator-value scene-text-holdout" id="active-style-name">{{ style ? style.label : t('NORMAL') }}</span>
  </div>

  <!-- Top-center camera and share actions -->
  <GlobeActions />
  <Omnibar />
  <div id="global-loading-status" role="status" aria-live="polite" aria-atomic="true" :hidden="loading ? loading.hidden : true" :data-state="loading?.state ?? undefined">
    <SplitFlapText id="global-loading-label" :text="loading ? loading.label : t('LOADING LIVE DATA')" :stopped="!!loading?.stopped" />
    <span id="global-loading-detail">{{ loading ? loading.detail : '' }}</span>
  </div>
  <div id="traffic-sync-chip" aria-live="polite" v-class-toggle="{ visible: !!traffic?.visible }">
    <SplitFlapText id="traffic-sync-label" :text="traffic ? traffic.label : t('syncing road network')" :immediate="!!traffic?.immediate" :stopped="!!traffic?.stopped" />
    <span id="traffic-sync-progress">{{ traffic ? traffic.progress : '0%' }}</span>
  </div>
  <div id="cctv-sync-chip" aria-live="polite" v-class-toggle="{ visible: !!cctv?.visible }">
    <SplitFlapText id="cctv-sync-label" :text="cctv ? cctv.label : t('loading frames')" :immediate="!!cctv?.immediate" :stopped="!!cctv?.stopped" />
    <span id="cctv-sync-progress">{{ cctv ? cctv.progress : '0/0' }}</span>
  </div>

  <!-- Toast notification -->
  <div id="toast" role="status" aria-live="polite" aria-atomic="true" v-class-toggle="{ visible: !!toast?.visible, 'has-action': !!toast?.action }" @pointerenter="onToastEnter('pointer')" @pointerleave="onToastLeave('pointer')" @focusin="onToastEnter('focus')" @focusout="onToastLeave('focus', $event)"><span class="toast-text" v-toast-text="toast"></span><UiButton v-if="toast?.action" class="toast-action" :disabled="!toast.visible" @click="toast.action.run()">{{ toast.action.label }}</UiButton></div>

  <!-- Safe frame guides for recording composition -->
  <div id="safe-frame-overlay" v-class-toggle="{ active: !!safeFrame, 'ratio-16-9': safeFrame === '16:9', 'ratio-9-16': safeFrame === '9:16' }">
    <div id="safe-frame-box"></div>
  </div>

  <Teleport to="body">
    <div v-if="location?.orbit" id="orbit-indicator" v-class-toggle="{ active: location.orbit.active }"><span class="orbit-icon">↻</span> {{ t('ORBIT') }}</div>
  </Teleport>

  <ImagerySplitView />
  <DataPacks />
  <CelestialRing />
  <SceneInteractions />
  <WindInspectionMarker />
  <MissionReplayOverlay />
  <ScreenAnnotations />
  <AwarenessDirection />
  <WorldTimeline />
</template>

```

### src/ui/views/CommandDockView.vue

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { t } from '../../i18n/index.js';
import { vRootClass } from '../rail/rootClass.js';
import { usePointerReticleStore } from '../stores/pointerReticle.js';
import { useVoiceStore } from '../stores/voice.js';
import PhoneTabBar from './panels/PhoneTabBar.vue';
import VoiceControl from './panels/VoiceControl.vue';

// The voice control, while a voice session presents one. The Omnibar sits
// in its row between the microphone and chat (omnibar-dock.css).
const { view: voice } = storeToRefs(useVoiceStore());

// Where the user pointed while a voice turn is live (PointerReticle).
const { reticles } = storeToRefs(usePointerReticleStore());
</script>

<template>
  <!-- The command dock: the voice control, with the Omnibar in its row -->
  <div id="command-dock" class="ui-scroll" :aria-label="t('Voice and search controls')">
  <!-- The Omnibar's stylesheet selects on the voice control in the dock, and on voice being live, through classes on the page root (src/ui/rail/rootClass.js). -->
  <VoiceControl v-if="voice" :key="voice.id" :view="voice" v-root-class="{ 'dock-has-voice': true, 'assistant-voice-mode': voice.root.assistantMode === 'voice' }" />
  <PhoneTabBar />
  <Teleport to="body">
    <div v-for="reticle in reticles" :key="reticle.owner.key" class="gev-pointer-reticle" aria-hidden="true" :hidden="!reticle.visible" :data-target="reticle.target" :style="{ left: `${reticle.left}px`, top: `${reticle.top}px` }"></div>
  </Teleport>
  </div>
</template>

```

### src/ui/views/DisplayControlsView.vue

```vue
<script setup>
import { t } from '../../i18n/index.js';
import { useDisplayStore } from '../stores/display.js';
import DisplayPanel from './panels/DisplayPanel.vue';
import UiButton from '../kit/UiButton.vue';

const display = useDisplayStore();
</script>

<template>
  <DisplayPanel />
  <UiButton id="clean-view-exit" @click="display.act('exitCleanView')" :title="t('Return UI controls')">{{ t('EXIT CLEAN VIEW') }}</UiButton>
</template>

```

### src/ui/views/ContextView.vue

```vue
<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch, watchEffect } from 'vue';
import { placeStreetLevelViewer, registerStreetLevelViewerHome, returnStreetLevelViewerHome } from '../streetLevelViewerPlacement.js';
import StreetLevelPhotoViewer from './panels/StreetLevelPhotoViewer.vue';
import { isContextRailModeCovered } from '../mobileSheets.js';
import { STREET_LEVEL_LAYER } from '../streetLevelEvents.js';
import StreetLevelViewer from './panels/StreetLevelViewer.vue';
import { storeToRefs } from 'pinia';
import { formatNumber, t } from '../../i18n/index.js';
import RailPanel from '../rail/RailPanel.vue';
import { vClassToggle } from '../rail/classToggle.js';
import { useBhoteKoshiPanelStore } from '../stores/bhoteKoshiPanel.js';
import { usePanelChromeStore } from '../stores/panelChrome.js';
import { missionCardKey, sayWords, useEntityCardStore } from '../stores/entityCard.js';
import { useSceneStore } from '../stores/scenes.js';
import { usePinnedStore } from '../stores/pinned.js';
import { useCctvStore } from '../stores/cctv.js';
import { useContextStore } from '../stores/context.js';
import { useDisplayStore } from '../stores/display.js';
import { useCockpitStore } from '../stores/cockpit.js';
import { useRadioStore } from '../stores/radio.js';
import { useRunsStore } from '../stores/runs.js';
import BhoteKoshiPanel from './panels/BhoteKoshiPanel.vue';
import EntityCard from './panels/EntityCard.vue';
import ViewContext from './panels/ViewContext.vue';
import MissionDetail from './panels/MissionDetail.vue';
import PinnedGrid from './panels/PinnedGrid.vue';
import RunsPanel from './panels/RunsPanel.vue';
import PinUndoNotice from './panels/PinUndoNotice.vue';
import RadioStations from './panels/RadioStations.vue';
import RadioMiniPlayer from './panels/RadioMiniPlayer.vue';
import LocalReceiverPlayer from './panels/LocalReceiverPlayer.vue';
import DockedView from './panels/DockedView.vue';
import CctvTools from './panels/CctvTools.vue';
import { placeCctvTools, registerCctvToolsHome, returnCctvToolsHome } from '../cctvToolsPlacement.js';
import { CAMERA_SETTINGS_EVENT, CONTEXT_MISSIONS_EVENT, CONTEXT_SHOW_VIEW_EVENT, CONTEXT_NEARBY_EVENT, ESCAPE_OWNING_DIALOGS } from '../contextEvents.js';
import { missionCardControl } from '../cardFocus.js';
import { useStreetLevelStore } from '../stores/streetLevel.js';
import { useDockedStore } from '../stores/docked.js';
import { stickyTeleportTarget, useRadioLayer } from '../radioContext.js';
import { cockpitLauncherFocusTarget } from '../cockpitLauncherFocus.js';
import { useSpaceMissionsStore } from '../stores/spaceMissions.js';
import {
  CONTEXT_LISTS,
  contextListChoice,
  contextListPresence,
  leaveContextLists,
  listForLayer,
  listsOn,
  showContextList,
  shownContextList,
  shownList,
} from '../contextLists.js';
import RadioFold from './panels/RadioFold.vue';
import SdrCard from './panels/SdrCard.vue';
import CameraList from './panels/CameraList.vue';
import LivePanel from './panels/LivePanel.vue';
import StationPanel from './panels/StationPanel.vue';
import UiButton from '../kit/UiButton.vue';
import UiIcon from '../kit/UiIcon.vue';
import UiSearchField from '../kit/UiSearchField.vue';
import { closeContextSearch, contextNeedle, contextSearchOpen, contextSearchText } from '../contextSearch.js';

// While the Bhote Koshi event is on, its panel is the rail's only content.
const { visiblePanel: bhotePanel } = storeToRefs(useBhoteKoshiPanelStore());
// The Scene runtime chip SceneControls presents while a scene plays.
const { panel: scenePanel } = storeToRefs(useSceneStore());
const sceneRuntime = computed(() => scenePanel.value?.runtime ?? '');
// Context shows what is picked, led by its hero; with nothing picked, it
// summarises the layers that are on around the view.
const entityCards = useEntityCardStore();
const { card: entityCard } = storeToRefs(entityCards);
const cameraListHost = ref(null);
// Recent Imagery's readout shows in Inspect's section while it is mounted.
const imageryListHost = ref(null);
const cameraListMatches = ref(false);
const radioListMatches = ref(false);
const radioStations = ref(null);
const cockpitRadioStations = ref(null);
const cameraListHome = ref(null);
const inlineCameraId = computed(() =>
  entityCard.value?.layerId === 'cctv' && !entityCards.fromPin && !entityCards.layerOff('cctv')
    ? entityCard.value.identity?.id ?? null
    : null,
);
const context = useContextStore();
const { phoneShell } = storeToRefs(useDisplayStore());
onMounted(() => {
  const body = globalThis.document?.body;
  if (body && globalThis.MutationObserver) {
    // Keep rail visibility current and undock when phone layout or Cockpit starts.
    bodyWatch = new MutationObserver(() => {
      railCovered.value = isContextRailModeCovered();
      if (docked.value && (body.classList.contains('mobile-shell') || body.classList.contains('cockpit-mode'))) setDocked(false);
    });
    bodyWatch.observe(body, { attributeFilter: ['class'] });
    railCovered.value = isContextRailModeCovered();
  }
  globalThis.document?.addEventListener('visibilitychange', updatePageVisibility);
  updatePageVisibility();
});
onBeforeUnmount(() => {
  bodyWatch?.disconnect();
  globalThis.document?.removeEventListener('visibilitychange', updatePageVisibility);
});
const missions = useSpaceMissionsStore();
// Keep the selected follow alive while Inspect shows Missions. A later pick
// or the end of the follow removes the temporary route back to that card.
const missionFollowGeneration = ref(null);
const missionsOverFollow = computed(() =>
  missions.enabled &&
  missionFollowGeneration.value === entityCards.selectionGeneration(),
);
// A request for Inspect's weather or imagery shows Inspect over the open
// card, with Back to it, until another pick.
const overviewGeneration = ref(null);
const overviewMissionId = ref(null);
const overviewOverCard = computed(() =>
  overviewGeneration.value !== null &&
  overviewGeneration.value === entityCards.selectionGeneration(),
);
const cardSetAside = computed(() => missionsOverFollow.value || overviewOverCard.value);
// A picked mission stands alone, as a picked flight does.
const missionShown = computed(() => Boolean(missions.enabled && missions.mission));
const missionSetAside = computed(() =>
  overviewMissionId.value !== null && missionShown.value && String(missions.mission.id) === overviewMissionId.value,
);
const missionVisible = computed(() => missionShown.value && !missionSetAside.value);
// An overview over a camera card shows the view's lists.
const shownCameraId = computed(() => cardSetAside.value || missionSetAside.value ? null : inlineCameraId.value);
// A mission's pin opens its place card, which carries the mission: the
// mission's own card opens over it once the layer is on and its index has
// the mission, once per opening, so a mission closed after that stays closed.
const pendingMissionPin = ref(null);
function openPinnedMission() {
  const id = pendingMissionPin.value;
  if (!id || !missions.enabled) return false;
  if (String(missions.mission?.id ?? '') === id) {
    // Its pin brings the mission forward from an overview over it.
    overviewMissionId.value = null;
    pendingMissionPin.value = null;
    return true;
  }
  if (!missions.selectMissionById(id, { keepView: true })) return false;
  pendingMissionPin.value = null;
  return true;
}
watch(
  () => (pendingMissionPin.value && missions.enabled
    ? missions.missionEntry(pendingMissionPin.value)?.index ?? null
    : null),
  (index) => {
    if (index !== null) openPinnedMission();
  },
);
watch(() => missions.mission?.id ?? null, (id) => {
  if (id !== null && pendingMissionPin.value && String(id) !== pendingMissionPin.value) pendingMissionPin.value = null;
});
// With a card open, turning Space Missions on keeps the view on its item
// instead of flying out to the whole globe.
watch(() => missions.layer, (layer, previous) => {
  if (previous && previous !== layer) previous.holdEntryFlight?.(null);
  layer?.holdEntryFlight?.(() => Boolean(entityCard.value));
}, { immediate: true });
onBeforeUnmount(() => missions.layer?.holdEntryFlight?.(null));
// Picking another item (a row, a marker) leaves the mission for its card;
// a mission's pin brings its own mission, in place of any other.
watch(() => entityCards.selectionGeneration(), () => {
  if (entityCards.missionKeptOver()) {
    pendingMissionPin.value = null;
    return;
  }
  pendingMissionPin.value = entityCard.value?.place?.missionId ?? null;
  if (openPinnedMission()) return;
  const layerId = entityCard.value?.layerId;
  if (missions.mission && layerId && layerId !== 'rocket-launches') missions.layer?.deselectMission?.();
});
// Focus goes with the mission card: to its Back or close when a list row
// opened it, and back to that row when the card closes.
let missionRow = null;
// The pick the mission card opened over: another pick takes focus itself.
let missionGeneration = null;
function focusMissionCard() {
  return nextTick(() =>
    missionCardControl(contextScroller.value)?.focus({ preventScroll: true }),
  );
}
// The list row a focused element is, as the close finds it again.
function listRowOf(element) {
  const row = element?.closest?.('#global-context-panel :is([data-list-key], [data-row-key])');
  if (!row) return null;
  return row.dataset.listKey !== undefined ? { field: 'listKey', key: row.dataset.listKey } : { field: 'rowKey', key: row.dataset.rowKey };
}
watch(
  () => missionShown.value && missions.mission?.id,
  (id, previous) => {
    const doc = globalThis.document;
    if (id && !previous) {
      const active = doc?.activeElement;
      const row = listRowOf(active);
      missionRow = row;
      missionGeneration = entityCards.selectionGeneration();
      if (!row && !active?.closest?.('#global-context-panel #entity-card')) return;
      void focusMissionCard();
    } else if (id && previous && id !== previous) {
      // A hop from Nearby or Back moves focus inside the replacement card; a
      // row of the list shown over the first mission becomes the row the
      // new one's close returns to.
      const active = doc?.activeElement;
      const inCard = active?.closest?.('#space-mission-panel');
      const row = !inCard && listRowOf(active);
      if (row) {
        missionRow = row;
        missionGeneration = entityCards.selectionGeneration();
      } else if (!inCard) return;
      void focusMissionCard();
    } else if (!id && previous) {
      const row = missionRow;
      missionRow = null;
      if (missionGeneration !== entityCards.selectionGeneration()) return;
      // This runs before the card leaves the page, so focus is still in it.
      const focused = doc?.activeElement;
      if (!focused?.closest?.('#space-mission-panel')) return;
      // Opened over a pick (no row): focus goes to that card's close.
      if (row === null) {
        void nextTick(() =>
          (contextScroller.value?.querySelector('.entity-card__close') ?? contextScroller.value)?.focus({ preventScroll: true }),
        );
        return;
      }
      // The list mounts and finds its page over a few frames.
      const selector = row.field === 'listKey' ? '[data-list-key]' : '[data-row-key]';
      const findRow = () => [...doc.querySelectorAll(`#global-context-panel ${selector}`)].find((button) => button.dataset[row.field] === row.key);
      void (async () => {
        await nextTick();
        if (missions.mission) return;
        // Keep focus on a control the user chose before the card left.
        const active = doc.activeElement;
        if (active && active !== doc.body && active.isConnected) return;
        // Focus lands at once on the row, the list or the panel. A row that
        // moved off the page (rescheduled) leaves focus on the list.
        const fallback = row.field === 'listKey' ? '#global-context-panel .nearby-missions li button' : '#entity-card .entity-card__close';
        const placed = findRow() ?? doc.querySelector(fallback) ?? contextScroller.value;
        placed?.focus({ preventScroll: true });
        // Brought into view: the card left the panel scrolled to its top.
        placed?.scrollIntoView?.({ block: 'nearest' });
        if (findRow()) return;
        for (let frame = 0; frame < 10 && !findRow(); frame += 1) await new Promise((done) => setTimeout(done, 16));
        // It moves on to the row once the list finds its page, unless the
        // person moved it meanwhile.
        if (missions.mission || doc.activeElement !== placed) return;
        const better = findRow() ?? doc.querySelector(fallback);
        if (better && better !== placed) {
          better.focus({ preventScroll: true });
          better.scrollIntoView?.({ block: 'nearest' });
        }
      })();
    }
  },
);
const viewContextShown = computed(() => !missionVisible.value && (!entityCard.value || Boolean(inlineCameraId.value) || cardSetAside.value || missionSetAside.value));
watch(missionsOverFollow, (showing) => {
  if (!showing) missionFollowGeneration.value = null;
});
watch(missionSetAside, (showing) => {
  if (!showing) overviewMissionId.value = null;
});
// An explicit mission replay can take the camera. Keep its controls on
// screen once there is no longer a followed card to return to.
watch(() => entityCards.isFollowing(), (following) => {
  if (!following && missionsOverFollow.value) entityCards.clear();
});
// A nonempty grid adds the Pinned tab.
const pinned = usePinnedStore();
const { pins, tab: pinnedTab } = storeToRefs(pinned);
// Weather, News, Recent Imagery add a list while they are on.
// Their bodies stay mounted while another tab shows. Space Missions
// has its roster in Inspect.
const lists = computed(() => listsOn(contextListPresence));
const listShown = shownContextList;
// A camera card adds a Camera settings tab while the Cameras layer is on.
const cameraSettingsAvailable = computed(() =>
  entityCard.value?.layerId === 'cctv' && Boolean(entityCard.value.identity?.id) && !entityCards.layerOff('cctv'),
);
const cctvState = useCctvStore();
// The enlarged view belongs to the camera card set aside by the overview.
const heldCameraId = computed(() =>
  shownCameraId.value === null && inlineCameraId.value && cctvState.previewPopups.includes(inlineCameraId.value)
    ? inlineCameraId.value : null,
);
const { settingsCameraId } = storeToRefs(cctvState);
const cameraSettingsShown = computed(() => cameraSettingsAvailable.value &&
  Boolean(settingsCameraId.value) && settingsCameraId.value === entityCard.value.identity.id &&
  settingsCameraId.value === cctvState.view?.activeCameraId);
// Analysis runs (src/workflows/): their tab shows while the session has
// runs, and is the active one from a run started or a press on it until
// something else is shown.
const runsStore = useRunsStore();
const { runs: workflowRuns, shown: runsWanted, revealRevision: runsRevealRevision } = storeToRefs(runsStore);
const runsShown = computed(() => runsWanted.value && workflowRuns.value.length > 0);
const tab = computed(() =>
  runsShown.value ? 'runs' : listShown.value ? 'lists' : cameraSettingsShown.value ? 'camera' : pins.value.length ? pinnedTab.value : 'inspect',
);
const showInspect = computed(() => tab.value === 'inspect');
const searchAvailable = computed(() => showInspect.value || tab.value === 'camera');
const searchShown = computed(() => searchAvailable.value && contextSearchOpen.value);
watch(tab, (next) => context.setInspectorTab(next), { immediate: true, flush: 'sync' });
onBeforeUnmount(() => context.setInspectorTab('inspect'));
const tabIds = computed(() => [
  'inspect',
  ...(cameraSettingsAvailable.value ? ['camera'] : []),
  ...(lists.value.length ? ['lists'] : []),
  ...(workflowRuns.value.length ? ['runs'] : []),
  ...(pins.value.length ? ['pinned'] : []),
]);
// One rule for every list tab: its name and how many it holds, or, with
// nothing to count, why (as a tile says why it holds none).
const listLabel = (list) =>
  list.count !== null
    ? t('{name} · {count}', { name: t(list.label), count: formatNumber(list.count) })
    : list.reason
      ? t('{name} · {reason}', { name: t(list.label), reason: list.reason })
      : t(list.label);
const listTabLabel = computed(() => (lists.value.length > 1 ? t('Lists') : lists.value[0] ? listLabel(lists.value[0]) : ''));
function selectTab(id) {
  if (id === 'runs') return showRuns();
  runsStore.leave();
  if (id === 'camera') return showCameraSettings();
  settingsCameraId.value = null;
  if (id === 'lists') showContextList(shownList(lists.value, contextListChoice.value));
  else pinned.show(id);
}
// The tools act on the active camera, so showing them for a camera card that
// is not the active camera's makes it active first.
async function showCameraSettings() {
  if (!cameraSettingsAvailable.value) return;
  const card = entityCard.value;
  if (cctvState.view?.activeCameraId !== card.identity.id) {
    entityCards.open(card.identity, { fromPin: entityCards.fromPin });
    await nextTick();
    if (!cameraSettingsAvailable.value || entityCard.value.key !== card.key || cctvState.view?.activeCameraId !== card.identity.id) return;
  }
  pinned.show('inspect');
  leaveContextLists();
  runsStore.leave();
  settingsCameraId.value = card.identity.id;
}
function showRuns() {
  settingsCameraId.value = null;
  leaveContextLists();
  runsStore.show();
}
function revealCameraSettings() {
  if (!cameraSettingsAvailable.value) return;
  // On phones the Context sheet opens the panel as part of its normal reveal.
  chrome.act('reveal', 'global-context-panel');
  openContext();
  return showCameraSettings();
}
watch(cameraSettingsShown, (shown) => { if (!shown) settingsCameraId.value = null; });
onBeforeUnmount(() => { settingsCameraId.value = null; });
// Anything that shows Inspect or Pinned (a new pick, a station, a pin's
// tile) leaves the list tab.
onBeforeUnmount(
  pinned.$onAction(({ name }) => {
    if (name !== 'show') return;
    leaveContextLists();
    runsStore.leave();
    settingsCameraId.value = null;
  }),
);
// A list shown (a layer turned on, voice) leaves Camera settings too.
watch(listShown, (shown, previous) => {
  if (shown) {
    settingsCameraId.value = null;
    runsStore.leave();
  }
  else if (previous && !lists.value.length) pinned.show('inspect');
});
// A list layer a person turned on directly shows its list; one a link or a
// restore turned on does not take Context over.
const DIRECT_ON_MS = 15_000;
watch(
  () => entityCards.lastDirectOn,
  (direct, _, onCleanup) => {
    const list = listForLayer(direct?.layerId);
    if (!list) return;
    const open = () => {
      if (Date.now() - direct.at < DIRECT_ON_MS) showContextList(list);
    };
    if (contextListPresence[list]) open();
    else onCleanup(watch(() => Boolean(contextListPresence[list]), open, { once: true }));
  },
);
// Any list going while focus is on its sub-tab or in its list hands focus to
// the list that shows then: its sub-tab, or the Lists tab when it is the
// only one left. The Lists tab going is handled with the other tabs below.
watch(
  () => lists.value.map((list) => list.id),
  (ids, before) => {
    const doc = globalThis.document;
    const focused = doc?.activeElement;
    const gone = before.filter((id) => !ids.includes(id));
    const stripGone = ids.length === 1 && before.length > 1 && focused?.closest?.('.context-list-tabs');
    if (!ids.length || !(stripGone || gone.some((id) => focused?.closest?.(`#context-list-tab-${id}, #context-list-${id}`)))) return;
    void nextTick(() =>
      (doc.getElementById(`context-list-tab-${listShown.value}`) ?? doc.getElementById('context-tab-lists'))?.focus({ preventScroll: true }),
    );
  },
);
// A tab that goes while it has focus (Lists, when its last list
// layer goes off; Camera settings, when Cameras go off) hands focus to the
// tab that shows then, else Inspect, else Context's body.
watch(tabIds, (ids, before) => {
  const doc = globalThis.document;
  const gone = before.filter((id) => !ids.includes(id));
  const focused = doc?.activeElement;
  const stripGone = before.length > 1 && ids.length === 1 && focused?.closest('.context-pin-tabs--main');
  const focusLeaving = gone.some((id) => {
    if (focused?.closest(`#context-tab-${id}`)) return true;
    if (id === 'camera') return focused?.closest('#cctv-tools-slot');
    if (id === 'lists') return focused?.closest('#context-lists');
    if (id === 'runs') return focused?.closest('.workflow-runs');
    return false;
  });
  if (!stripGone && !focusLeaving) return;
  void nextTick(() =>
    (doc.getElementById(`context-tab-${tab.value}`) ?? doc.getElementById('context-tab-inspect') ?? contextScroller.value)?.focus({ preventScroll: true }),
  );
});
// Radio: with the layer on, its stations show in Context while nothing is
// picked; the station selected or heard is in the mini player as well,
// whatever Context shows. Tapping a pinned station plays it and leaves
// Radio as it is (pinnedStation.js).
const { module: radioModule, ui: radioUi } = useRadioLayer();
// Whether Context is showing the station list right now.
// On a phone Context is on screen only while its sheet is open; the phone
// shell publishes whether it is on and its open sheet.
const contextOnScreen = computed(() => !phoneShell.value?.enabled || phoneShell.value.sheet === 'context');
const radioListShown = computed(() =>
  Boolean(!cockpit.value?.active && contextOpen.value && showInspect.value && viewContextShown.value && !shownCameraId.value && radioUi.value?.enabled && contextOnScreen.value),
);
function showNearby(event) {
  if (event?.detail?.explicit) {
    showView({ detail: { inspect: true, overview: true } });
    event.detail.shown = contextViewShown.value && viewContextPresent.value && !shownCameraId.value;
    return;
  }
  entityCards.clear();
  // A mission standing alone goes with the pick, so the lists show.
  if (missionShown.value) missions.layer?.deselectMission?.();
  pinned.show('inspect');
}
// A globe station pick reveals its list only while Cockpit does not own the camera.
function showStations() {
  if (!cockpit.value?.active) showNearby();
}
// Radio turned on only brings Inspect forward: a picked (or followed) item
// stays, and its stations show once it is let go.
const showInspectTab = () => pinned.show('inspect');
function showMissions(event) {
  if (!missions.enabled) return;
  if (event?.detail?.explicit) {
    showNearby(event);
    return;
  }
  if (event?.detail?.keepFollow === false) overviewMissionId.value = null;
  const focusWasOnCard = globalThis.document?.activeElement?.closest('#entity-card');
  // A globe pick has already released the camera; the card's follow report can lag.
  missionFollowGeneration.value = event?.detail?.keepFollow !== false && entityCards.isFollowing()
    ? entityCards.selectionGeneration()
    : null;
  // The open card stays, as it does when any other layer turns on; its
  // nearby lists carry the missions.
  pinned.show('inspect');
  if (missionsOverFollow.value && focusWasOnCard)
    void nextTick(() => contextScroller.value?.querySelector('[data-missions-back]')?.focus());
}
watch(() => missions.enabled, (enabled) => {
  if (enabled || !globalThis.document?.activeElement?.closest('.nearby-missions, [data-missions-back]')) return;
  void nextTick(() => {
    const scroller = contextScroller.value;
    const target = scroller?.querySelector('.entity-card__close') ?? scroller?.querySelector('#context-tab-inspect') ?? scroller;
    target?.focus({ preventScroll: true });
  });
});
const missionBack = computed(() => {
  const to = entityCards.backTo;
  return to && missions.mission && to.key === missionCardKey(missions.mission.id) ? to : null;
});
function missionDetailBack() {
  if (missionBack.value) entityCards.back();
  else returnToFollowedCard();
}
function returnToMission() {
  overviewMissionId.value = null;
  void focusMissionCard();
}
function returnToFollowedCard() {
  overviewMissionId.value = null;
  missionFollowGeneration.value = null;
  overviewGeneration.value = null;
  // A mission picked over the follow goes with the list: once the followed
  // card is back, its replay and isolation would have no controls. The
  // layer keeps the follow (selection.js releases the camera only when
  // nothing is followed).
  // The close watcher restores a focused mission's originating row.
  const restoreRow = missionRow && globalThis.document?.activeElement?.closest?.('#space-mission-panel');
  if (missions.mission) missions.layer?.deselectMission?.();
  if (!restoreRow) void nextTick(() => contextScroller.value?.querySelector('.entity-card__close')?.focus({ preventScroll: true }));
}
onMounted(() => {
  globalThis.document?.addEventListener('gev:radio-selected', showStations);
  globalThis.document?.addEventListener('gev:radio-show-stations', showInspectTab);
  globalThis.document?.addEventListener(CONTEXT_NEARBY_EVENT, showNearby);
  globalThis.document?.addEventListener(CONTEXT_MISSIONS_EVENT, showMissions);
  globalThis.document?.addEventListener(CAMERA_SETTINGS_EVENT, revealCameraSettings);
});
onBeforeUnmount(() => {
  globalThis.document?.removeEventListener('gev:radio-selected', showStations);
  globalThis.document?.removeEventListener('gev:radio-show-stations', showInspectTab);
  globalThis.document?.removeEventListener(CONTEXT_NEARBY_EVENT, showNearby);
  globalThis.document?.removeEventListener(CONTEXT_MISSIONS_EVENT, showMissions);
  globalThis.document?.removeEventListener(CAMERA_SETTINGS_EVENT, revealCameraSettings);
});
// Arrow keys move between the tabs, as on any tab list: the next or the
// previous one, without wrapping; Home and End go to the first and the last.
function stepTab(event, ids, current) {
  if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return null;
  event.preventDefault();
  // The first tab comes first in reading order: left in left-to-right, right in RTL.
  const rtl = globalThis.getComputedStyle?.(event.currentTarget)?.direction === 'rtl';
  if (event.key === 'Home') return ids[0];
  if (event.key === 'End') return ids.at(-1);
  const step = event.key === (rtl ? 'ArrowRight' : 'ArrowLeft') ? -1 : 1;
  const at = Math.max(0, ids.indexOf(current));
  return ids[Math.min(ids.length - 1, Math.max(0, at + step))];
}
// The scrolling part of the tab row: its end fades while tabs are out of
// view there, and the selected tab is scrolled into view.
const tabStrip = ref(null);
const tabsClipped = ref(false);
function measureTabStrip() {
  const strip = tabStrip.value;
  // Right to left, scrollLeft runs from 0 down to negative values.
  tabsClipped.value = Boolean(strip && Math.abs(strip.scrollLeft) + strip.clientWidth < strip.scrollWidth - 1);
}
function onTabKey(event) {
  const next = stepTab(event, tabIds.value, tab.value);
  if (!next) return;
  selectTab(next);
  void nextTick(() => globalThis.document?.getElementById(`context-tab-${next}`)?.focus());
}
function onListKey(event) {
  const next = stepTab(event, lists.value.map((list) => list.id), listShown.value);
  if (!next) return;
  showContextList(next);
  void nextTick(() => globalThis.document?.getElementById(`context-list-tab-${next}`)?.focus());
}

// Desktop Esc clears the Inspect pick, then closes search, then reaches the
// panel's collapse handler. Each press handles one step.
const contextScroller = ref(null);
// On a phone the search field's own Esc closes the search: the field stops
// the key, so the sheet never sees it.
function onSearchEscape() {
  if (!globalThis.document?.body?.classList.contains('mobile-shell')) return;
  closeContextSearch();
  contextScroller.value?.focus({ preventScroll: true });
}
function onEscape(event) {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) return;
  if (!event.target?.closest?.('#global-context-panel')) return;
  // Folded, Context shows no pick and no search: Esc leaves them.
  if (!contextOpen.value) return;
  // Capture runs before the tuner or a control with its own Escape handler.
  if (event.target.closest('.radio-tuner, [data-owns-escape]')) return;
  // A full-screen street-level photo shrinks first (StreetLevelControls).
  if (streetLevel.expanded) return;
  // An open dialog keeps its Esc. A camera's enlarged view (CctvPreview)
  // takes it at the document, before this handler, and stops it; one still
  // open here is left alone all the same.
  if (globalThis.document?.querySelector(ESCAPE_OWNING_DIALOGS)) return;
  // On a phone, Esc (back) closes the sheet first, as every sheet does.
  if (globalThis.document?.body?.classList.contains('mobile-shell')) return;
  // Focus inside the card or the search goes with them; it moves to the
  // panel first, so the next Esc still reaches Context.
  if (showInspect.value && missionSetAside.value) {
    event.preventDefault();
    returnToMission();
    return;
  }
  // A mission opened from another mission's Nearby goes Back to that
  // mission first (it closes when that one cannot open).
  if (showInspect.value && missionVisible.value && missionBack.value) {
    event.preventDefault();
    entityCards.escapeMission();
    return;
  }
  if (showInspect.value && cardSetAside.value) {
    event.preventDefault();
    returnToFollowedCard();
    return;
  }
  // A mission card standing alone closes back to the list or pick under it.
  if (showInspect.value && missionVisible.value) {
    event.preventDefault();
    missions.layer?.deselectMission?.();
    return;
  }
  const leaving = event.target.closest('#entity-card, .context-search');
  if (entityCard.value && showInspect.value) entityCards.clear();
  else if (searchShown.value) closeContextSearch();
  else return;
  event.preventDefault();
  if (leaving || !event.target.isConnected) contextScroller.value?.focus({ preventScroll: true });
}

// A new pick starts at the top of the panel, not wherever the last one was
// scrolled to, and shows on Inspect.
watch(
  [() => entityCard.value?.key, () => entityCards.selectionGeneration()],
  async ([key, generation], [previous, previousGeneration]) => {
    if (!key || generation === previousGeneration) return;
    pinned.show('inspect');
    // Back hands its saved scroll back instead.
    if (key === previous || entityCards.restoreView?.key === key) return;
    await nextTick();
    const card = globalThis.document?.getElementById('entity-card');
    const sheet = card?.closest('body.mobile-shell #right-context-rail');
    const scroller = sheet ?? card?.closest('.global-context-panel-inner');
    // At once: a smooth scroll is cut short when the new card's height
    // changes as it fills in, leaving the panel where the last one was.
    scroller?.scrollTo({ top: 0, behavior: 'instant' });
  },
);

// Search in the header: a field that narrows what Context is showing, the
// selected item's details and every list of what is nearby or in view.
const searchInput = ref(null);
watch(searchAvailable, (available) => {
  const doc = globalThis.document;
  const focused = doc?.activeElement;
  if (available || !focused?.closest('#global-context-panel :is(.context-search, .context-search-toggle)')) return;
  void nextTick(() => {
    if (searchAvailable.value || (doc.activeElement !== focused && doc.activeElement !== doc.body)) return;
    (doc.getElementById(`context-tab-${tab.value}`) ?? contextScroller.value)?.focus({ preventScroll: true });
  });
});
function toggleSearch() {
  if (contextSearchOpen.value) return closeContextSearch();
  contextSearchOpen.value = true;
  void nextTick(() => searchInput.value?.focus());
}
const searchHint = computed(() =>
  missionVisible.value && showInspect.value ? t('Search {name} and nearby', { name: missions.mission.title }) :
  entityCard.value && !missionSetAside.value && !cardSetAside.value && (!inlineCameraId.value || showInspect.value) ? t('Search {name} and nearby', { name: sayWords(entityCard.value.titleWords, entityCard.value.title) }) : t('Search what is in view'),
);

// Expanded, Context becomes a full-height column over the right edge of the
// screen, with the globe left as it is underneath. It shrinks back when the
// panel closes.
const docked = ref(false);
const dockedViews = useDockedStore();
const chrome = usePanelChromeStore();
const { panels: chromePanels } = storeToRefs(chrome);
let bodyWatch = null;
function setDocked(next) {
  docked.value = next;
  // The column covers the corner: the docked view hides and pauses meanwhile.
  dockedViews.setStowed(next);
  const body = globalThis.document?.body;
  body?.classList.toggle('context-docked', next);
}
const railCovered = ref(isContextRailModeCovered());
const pageVisible = ref(globalThis.document?.visibilityState !== 'hidden');
function showView(event) {
  if (event?.detail?.list === 'news') {
    showContextList('news');
    if (chromePanels.value['global-context-panel']?.collapsed) chrome.act('toggle', 'global-context-panel');
    chrome.act('reveal', 'global-context-panel');
  } else if (event?.detail?.inspect === true) {
    if (event.detail.overview === true) {
      const doc = globalThis.document;
      const focused = doc?.activeElement;
      const inPanel = focused?.closest?.('#global-context-panel');
      const searchFocused = focused?.closest?.('#global-context-panel .context-search');
      if (missionShown.value) overviewMissionId.value = String(missions.mission.id);
      else if (entityCard.value) overviewGeneration.value = entityCards.selectionGeneration();
      closeContextSearch();
      if (inPanel) void nextTick(() => {
        const active = doc.activeElement;
        if (active && active !== doc.body && active.isConnected) return;
        const target = searchFocused
          ? doc.querySelector('#global-context-panel .context-search-toggle')
          : contextScroller.value?.querySelector('#context-tab-view > [data-missions-back]');
        (target ?? contextScroller.value)?.focus({ preventScroll: true });
      });
    }
    // An explicit request for the card brings it back from the overview.
    if (event.detail.card === true) {
      overviewMissionId.value = null;
      overviewGeneration.value = null;
      missionFollowGeneration.value = null;
    }
    selectTab('inspect');
    if (event.detail.overview === true) event.detail.shown = viewContextPresent.value;
    if (event.detail.overview === true && event.detail.section)
      event.detail.sectionShown = nextTick().then(() => revealSection(event.detail.section));
  }
}
// A section asked for by name, scrolled into the panel once Inspect has rendered.
function revealSection(section) {
  const target = contextScroller.value?.querySelector(`[data-context-section="${section}"]`);
  if (!target) return false;
  target.scrollIntoView?.({ block: 'nearest' });
  return true;
}
onMounted(() => globalThis.addEventListener?.(CONTEXT_SHOW_VIEW_EVENT, showView));
onBeforeUnmount(() => globalThis.removeEventListener?.(CONTEXT_SHOW_VIEW_EVENT, showView));
function updatePageVisibility() {
  pageVisible.value = globalThis.document?.visibilityState !== 'hidden';
}
// A reply can arrive before the observer or visibility event updates Vue.
const readInspectorVisibility = () =>
  !isContextRailModeCovered() && !bhotePanel.value && globalThis.document?.visibilityState !== 'hidden';
// Only an open panel reads what is picked and in view; closed, it does no work.
const contextOpen = computed(() => chromePanels.value['global-context-panel']?.collapsed === false);
const { presence: cockpit } = storeToRefs(useCockpitStore());
const { utility: cockpitUtility } = storeToRefs(useRadioStore());
const cockpitRadioOpen = computed(() => Boolean(cockpit.value?.active && cockpitUtility.value?.radio));
const miniPlayerOff = computed(() => !cockpitRadioOpen.value && !docked.value);
const miniPlayerTo = stickyTeleportTarget(
  () => (cockpitRadioOpen.value ? '#cockpit-radio-mini' : '#context-mini-foot'),
  () => miniPlayerOff.value,
);
const inspectorMount = ref(null);
const viewContextPresent = computed(() => showInspect.value && viewContextShown.value);
const contextSurfaceShown = computed(() =>
  contextOpen.value &&
  pageVisible.value &&
  !railCovered.value &&
  !bhotePanel.value &&
  contextOnScreen.value &&
  !cockpit.value?.active,
);
const contextViewShown = computed(() => contextSurfaceShown.value && showInspect.value);
provide('contextViewShown', contextViewShown);
provide('missionSetAside', missionSetAside);
provide('returnToSetAsideMission', returnToMission);
watchEffect(() => entityCards.coverRadiusRing(railCovered.value));
const inspectorShown = computed(() =>
  inspectorMount.value !== null && viewContextPresent.value && contextViewShown.value,
);
const inspectorTab = ref(null);
let keyboardOrigin = null;
// Keep keyboard focus with the selected card, then return it to the originating row.
async function focusKeyboardSelection(rowKey) {
  const generation = entityCards.selectionGeneration();
  await nextTick();
  const cardKey = entityCard.value?.key;
  const close = inspectorTab.value?.querySelector('.entity-card__close');
  if (!cardKey || entityCards.selectionGeneration() !== generation || !close) return;
  keyboardOrigin = { rowKey, cardKey, generation };
  close.focus();
}
watch(() => entityCard.value?.key, async (key, previous) => {
  const origin = keyboardOrigin;
  if (!origin || key === origin.cardKey) return;
  if (key && origin.generation === entityCards.selectionGeneration()) {
    origin.cardKey = key;
    return;
  }
  keyboardOrigin = null;
  if (key || previous !== origin.cardKey || !inspectorTab.value?.contains(document.activeElement)) return;
  await nextTick();
  if (!inspectorShown.value || entityCard.value) return;
  const inspector = inspectorTab.value?.querySelector('.view-context');
  const row = [...(inspector?.querySelectorAll('[data-row-key]') || [])]
    .find((candidate) => candidate.dataset.rowKey === origin.rowKey);
  (row || inspector)?.focus();
});
watch(
  [inspectorShown, inspectorMount],
  ([shown, mountId]) => entityCards.setViewContextShown(shown, mountId, readInspectorVisibility),
  { immediate: true, flush: 'sync' },
);
// A later mount starts as the button says: not expanded.
onBeforeUnmount(() => setDocked(false));
onBeforeUnmount(() => entityCards.setViewContextShown(false, null));
const panelSurface = computed(() =>
  !contextViewShown.value ? 'hidden' :
  missionVisible.value ? 'mission' :
  entityCard.value && !cardSetAside.value && !missionSetAside.value ? 'item' : 'view');
watch(panelSurface, (surface) => { entityCards.panelSurface = surface; }, { immediate: true, flush: 'sync' });
onBeforeUnmount(() => { entityCards.panelSurface = null; });
const panelChrome = usePanelChromeStore();
// The folded name goes as the panel opens: opened from the keyboard, focus
// moves to the expanded header's fold button.
function openContext(event) {
  if (contextOpen.value) return;
  panelChrome.act('toggle', 'global-context-panel');
  if (event?.detail !== 0 || !contextOpen.value) return;
  void nextTick(() => globalThis.document?.querySelector('#global-context-panel .panel-collapse-btn')?.focus({ preventScroll: true }));
}
// A run started anywhere (TOOLS, the omnibar, voice) brings Context forward
// on its detail; on phones the Context sheet opens.
watch(runsRevealRevision, () => {
  panelChrome.act('reveal', 'global-context-panel');
  openContext();
  showRuns();
});
// Keyboard Close returns to Context when visible, or to the phone tab bar.
function onMiniPlayerClosed(event) {
  if (event?.detail !== 0) return;
  void nextTick(() => {
    const doc = globalThis.document;
    if (cockpitRadioOpen.value) {
      cockpitLauncherFocusTarget(doc, 'radio')?.focus({ preventScroll: true });
      return;
    }
    if (!contextOnScreen.value) {
      const tabs = doc?.getElementById('mobile-tab-bar');
      (tabs?.querySelector('button[aria-expanded="true"]') ?? tabs?.querySelector('button'))?.focus({ preventScroll: true });
      return;
    }
    (contextOpen.value ? contextScroller.value : doc?.querySelector('#global-context-panel .context-title-open'))?.focus({ preventScroll: true });
  });
}
watch(
  () => chromePanels.value['global-context-panel']?.collapsed,
  (collapsed) => {
    if (collapsed && docked.value) setDocked(false);
  },
);
const radioFoldHome = ref(null);

// The camera tools move into the Camera settings slot when it mounts and
// back home before it unmounts (its vnode hooks in the template). A post
// watcher cannot do it: any render() of another root inside the same flush
// (the Québec overlay's repaint) runs post watchers before this panel has
// rendered.
const cctvToolsHome = ref(null);
onMounted(() => registerCctvToolsHome(cctvToolsHome.value));
const cctvToolsSlotShown = computed(() => contextOpen.value && contextOnScreen.value && tab.value === 'camera' && !contextNeedle.value);
watch(() => cctvToolsSlotShown.value && contextSurfaceShown.value, (shown) => {
  cctvState.settingsVisible = shown;
}, { immediate: true });
onBeforeUnmount(() => { cctvState.settingsVisible = false; });
watch(cctvToolsSlotShown, (shown) => {
  if (shown) return;
  const doc = globalThis.document;
  const restore = contextOnScreen.value && tab.value !== 'camera' && doc?.activeElement?.closest('#cctv-tools-slot');
  if (restore) void nextTick(() =>
    (doc.getElementById(`context-tab-${tab.value}`) ?? contextScroller.value)?.focus({ preventScroll: true }),
  );
}, { flush: 'pre' });
onBeforeUnmount(() => {
  returnCctvToolsHome();
  registerCctvToolsHome(null);
});

const streetLevel = useStreetLevelStore();
// Card maps use non-Google imagery. Keep other previews and pin controls
// available while a Google panorama can be seen alongside them.
const contextMapsAllowed = computed(() => {
  const street = streetLevel.view;
  const viewer = street?.viewer;
  const owner = dockedViews.view;
  const dockVisible = owner?.kind === 'street' && !dockedViews.stowed;
  const lifted = streetLevel.expanded || streetLevel.embedOverlay;
  if (!dockVisible && !lifted) return true;
  if (street?.dockPhotoLoading && dockVisible &&
    (viewer?.openingPaidPhoto || owner.identity.id.startsWith('google:'))) return false;
  const photo = viewer?.photo;
  return !(viewer?.open && photo?.id?.startsWith('google:') &&
    (lifted || (!street.dockPhotoUnavailable && owner.identity.id === photo.id)));
});
provide('contextMapsAllowed', contextMapsAllowed);
watch(
  [() => entityCard.value?.key, tab, contextOpen, () => streetLevel.expanded, () => streetLevel.view?.viewer?.openingPaidPhoto],
  placeStreetLevelViewer,
  { flush: 'post' },
);
// Picking a different item (not another photo's card) closes the photo,
// whether it shows on a card, waits in its home with no card, or is still
// loading, so a late load cannot open after the pick. It runs inside the
// pick, before anything else reacts to it.
const pickClosesPhoto = (card) => card != null && card.layerId !== STREET_LEVEL_LAYER;
watch(
  [() => entityCard.value?.key, () => Boolean(streetLevel.expanded || streetLevel.embedOverlay)],
  ([key, lifted], [previousKey]) => {
    if (!pickClosesPhoto(entityCard.value)) return;
    if (dockedViews.view?.kind === 'street') return;
    const photo = streetLevel.view?.viewer.photo;
    if (photo && pinned.isPinned(`street-level:${photo.id}`)) {
      const street = entityCards.layerModule(STREET_LEVEL_LAYER)?.getUIState?.()?.street;
      if (!street?.loading && !street?.opening) {
        // Keep the accepted photo available, but pause its offscreen sequence.
        if (!lifted) streetLevel.act('stopPlayback');
        return;
      }
    }
    if (key !== previousKey) streetLevel.act('withdrawPhoto');
  },
  { flush: 'sync' },
);
// The photo card's × closes the photo. Another photo's card, a click on open
// ground or map Escape cancels only a photo still loading for that card; a
// photo already showing goes back to its offscreen home and stays open.
watch(entityCard, (next, previous) => {
  if (previous?.layerId !== STREET_LEVEL_LAYER || next?.key === previous.key || pickClosesPhoto(next)) return;
  const dismissed = entityCards.wasDismissed(previous.key);
  if (dockedViews.isDocked(previous.key)) {
    if (dismissed) dockedViews.close();
    return;
  }
  streetLevel.act('closePhoto', previous.identity?.id, { pendingOnly: !dismissed });
  // Escape or open ground leaves the photo open in its offscreen home: its
  // sequence stops there. A photo still visible (EXPAND, the embed overlay)
  // or a street dock (the one viewer is the dock's) plays on; × already closed it.
  if (!next && !dismissed && !streetLevel.expanded && !streetLevel.embedOverlay &&
      dockedViews.view?.kind !== 'street') streetLevel.act('stopPlayback');
});
// The same when its card goes out of sight with it still selected: Context
// folded, another tab, a phone sheet closed, a mission or Inspect's overview over it.
watch(() => contextOpen.value && contextOnScreen.value && showInspect.value && !missionShown.value && !cardSetAside.value, (shown) => {
  if (shown || entityCard.value?.layerId !== STREET_LEVEL_LAYER) return;
  if (!streetLevel.expanded && !streetLevel.embedOverlay && dockedViews.view?.kind !== 'street')
    streetLevel.act('stopPlayback');
});
// The docked view and the radio mini player are part of the right column:
// at its foot under an open Context, with the panel's edges and width; the
// column's layout keeps room for them (data-corner-reserve,
// rightPanelRail.js), so Context gives up that height and the whole column
// stays clear of the corner buttons and the HUD readouts. Folded, they sit
// under Context's tab, across the column.
const contextCorner = ref(null);
let cornerObserver = null;
/** The longest the dock and the mini player wait unseen for room. */
const SETTLING_MAX_MS = 600;
let settlingTimer = 0;
let liftFrame = 0;
function setCornerReserve(stack, pixels = 0) {
  if (!stack) return;
  if (!pixels) {
    if (stack.dataset.cornerReserve !== undefined) delete stack.dataset.cornerReserve;
  } else if (stack.dataset.cornerReserve !== String(pixels)) {
    stack.dataset.cornerReserve = String(pixels);
  }
}
function clearColumn(corner, stack) {
  corner.classList.remove('context-corner--column', 'context-corner--mini-first', 'context-corner--settling');
  for (const prop of ['inset-inline-end', 'width', 'top', 'bottom']) corner.style.removeProperty(prop);
  setCornerReserve(stack);
}
function placeInColumn(corner, stack, across) {
  const gap = parseFloat(globalThis.getComputedStyle?.(stack)?.rowGap) || 8;
  const rtl = globalThis.getComputedStyle?.(corner)?.direction === 'rtl';
  const end = rtl ? across.left : globalThis.innerWidth - across.right;
  corner.classList.add('context-corner--column');
  corner.style.setProperty('inset-inline-end', `${Math.round(end)}px`);
  corner.style.setProperty('width', `${Math.round(across.width)}px`);
  return gap;
}
// With Context closed and no docked view, the radio mini player stands in
// the clear space above the bottom-right HUD readout: the column's width
// and right edge, one gap above the readout, so it covers neither the
// readout nor the corner buttons below it. False when there is no readout
// to stand on.
function aboveHudReadout(corner, stack) {
  const hud = globalThis.document.querySelector('#intel-hud .hud-bottom-right')?.getBoundingClientRect();
  const across = stack.getBoundingClientRect();
  if (!hud?.height || !across.width) return false;
  const gap = placeInColumn(corner, stack, across);
  corner.style.setProperty('top', 'auto');
  corner.style.setProperty('bottom', `${Math.round(globalThis.innerHeight - hud.top + gap)}px`);
  setCornerReserve(stack);
  return true;
}
// With Context closed and a docked view, the dock keeps its own place (the
// corner's usual spot) and the mini player fits around it, the same width,
// one gap away: under the dock while that leaves it clear of the HUD
// readout, otherwise above the dock.
function besideDock(corner, dock, mini) {
  const style = globalThis.getComputedStyle?.(corner);
  const gap = parseFloat(style?.rowGap) || 6;
  const dockBottom = globalThis.innerHeight - (parseFloat(style?.bottom) || 0);
  const dockTop = dockBottom - dock.offsetHeight;
  const hud = globalThis.document.querySelector('#intel-hud .hud-bottom-right')?.getBoundingClientRect();
  const limit = hud?.height ? hud.top - gap : globalThis.innerHeight;
  if (dockBottom + gap + mini.offsetHeight <= limit) {
    corner.style.setProperty('top', `${Math.round(dockTop)}px`);
    corner.style.setProperty('bottom', 'auto');
  } else corner.classList.add('context-corner--mini-first');
}
function alignCorner() {
  const doc = globalThis.document;
  const corner = contextCorner.value;
  if (!corner || !doc) return;
  const panel = doc.getElementById('global-context-panel');
  const stack = doc.getElementById('right-context-rail');
  // A phone: a smaller tile just above the voice bar and the tab bar
  // (entity-card.css reads --phone-dock-bottom), clear of the rail and the
  // timeline.
  if (doc.body.classList.contains('mobile-shell')) {
    clearColumn(corner, stack);
    const bar = doc.getElementById('command-dock')?.getBoundingClientRect();
    if (bar?.height) corner.style.setProperty('--phone-dock-bottom', `${Math.round(globalThis.innerHeight - bar.top + 8)}px`);
    else corner.style.removeProperty('--phone-dock-bottom');
    return;
  }
  const panelBox = panel?.getBoundingClientRect();
  const open = Boolean(panelBox?.height) && !panel.classList.contains('collapsed');
  const mini = corner.querySelector('.radio-mini');
  const dock = corner.querySelector('.docked-view');
  if (stack && !open && mini) {
    if (!dock && aboveHudReadout(corner, stack)) return;
    if (dock) {
      clearColumn(corner, stack);
      return besideDock(corner, dock, mini);
    }
  }
  if (!stack || !panelBox?.height) return clearColumn(corner, stack);
  corner.classList.remove('context-corner--mini-first');
  const across = open ? panelBox : stack.getBoundingClientRect();
  const gap = placeInColumn(corner, stack, across);
  // The dock and mini player sit at the column's foot. The open panel
  // reserves their measured height in one layout pass.
  const foot = parseFloat(stack.dataset.columnBottom);
  if (open && !docked.value && Number.isFinite(foot)) {
    corner.style.setProperty('top', 'auto');
    corner.style.setProperty('bottom', `${Math.round(globalThis.innerHeight - foot)}px`);
  } else {
    corner.style.setProperty('top', `${Math.round(panelBox.bottom + gap)}px`);
    corner.style.setProperty('bottom', 'auto');
  }
  const reserve = open && corner.offsetHeight ? Math.round(corner.offsetHeight + gap) : 0;
  // Until the column has given up their room, the panel still runs down
  // over them: they wait unseen for that one layout instead of showing over
  // the panel's last rows (the column's style change measures again).
  // A panel that cannot shrink that far (a very short window) shows them
  // anyway after a moment, so they never stay hidden.
  const over = open && corner.offsetHeight && panelBox.bottom > corner.getBoundingClientRect().top;
  if (!over) {
    clearTimeout(settlingTimer);
    settlingTimer = 0;
    corner.classList.remove('context-corner--settling');
  } else if (!settlingTimer) {
    corner.classList.add('context-corner--settling');
    settlingTimer = setTimeout(() => contextCorner.value?.classList.remove('context-corner--settling'), SETTLING_MAX_MS);
  }
  setCornerReserve(stack, reserve);
}
function liftHudCorner() {
  liftFrame = 0;
  alignCorner();
}
// After the layout settles; a timer, not a frame, so a background tab
// measures too.
// Measured once more after the column's top has eased into place, so the
// dock follows a move that settles after the first look.
const SETTLE_MS = 400;
let settleTimer = 0;
const queueLift = () => {
  liftFrame ||= setTimeout(liftHudCorner, 0);
  clearTimeout(settleTimer);
  settleTimer = setTimeout(liftHudCorner, SETTLE_MS);
};
// Docking, undocking and the mini player coming or going re-measure at once.
watch([() => dockedViews.view?.key, () => radioUi.value?.selected?.id, () => radioUi.value?.audioState, radioListShown, contextOpen, docked], () => nextTick(queueLift));
// A HUD style or a layout change (cockpit, a timeline, a narrower window)
// moves the readouts without resizing anything: the body's and the HUD's
// attributes are watched too.
let layoutObserver = null;
onMounted(() => {
  queueLift();
  globalThis.addEventListener?.('resize', queueLift);
  if (typeof ResizeObserver === 'function' && contextCorner.value) {
    cornerObserver = new ResizeObserver(queueLift);
    cornerObserver.observe(contextCorner.value);
    const hud = globalThis.document?.querySelector('#intel-hud .hud-bottom-right');
    if (hud) cornerObserver.observe(hud);
    const panel = globalThis.document?.getElementById('global-context-panel');
    if (panel) cornerObserver.observe(panel);
    const voiceBar = globalThis.document?.getElementById('command-dock');
    if (voiceBar) cornerObserver.observe(voiceBar);
  }
  if (typeof MutationObserver === 'function' && globalThis.document?.body) {
    layoutObserver = new MutationObserver(queueLift);
    layoutObserver.observe(globalThis.document.body, { attributes: true, attributeFilter: ['class'] });
    // The World Timeline lifts the voice bar without resizing it, and marks <html>.
    layoutObserver.observe(globalThis.document.documentElement, { attributes: true, attributeFilter: ['class'] });
    const hudRoot = globalThis.document.getElementById('intel-hud');
    if (hudRoot) layoutObserver.observe(hudRoot, { attributes: true });
    // The column moves Context without resizing it (its top rises or
    // settles): its own style changes say so, and the dock follows.
    const column = globalThis.document.getElementById('right-context-rail');
    if (column) {
      layoutObserver.observe(column, { attributes: true, attributeFilter: ['style', 'class'] });
      // Its top eases into place: measure again once it has arrived.
      column.addEventListener('transitionend', queueLift);
    }
  }
});
onBeforeUnmount(() => {
  cornerObserver?.disconnect();
  layoutObserver?.disconnect();
  globalThis.document?.getElementById('right-context-rail')?.removeEventListener('transitionend', queueLift);
  globalThis.removeEventListener?.('resize', queueLift);
  clearTimeout(liftFrame);
  clearTimeout(settleTimer);
  clearTimeout(settlingTimer);
  if (contextCorner.value) clearColumn(contextCorner.value, globalThis.document?.getElementById('right-context-rail'));
});

// The selected tab is scrolled into view, and the row's fade measured again,
// whenever the tabs or the panel change.
watch([tab, () => tabIds.value.length, contextOpen], async () => {
  await nextTick();
  const selected = globalThis.document?.getElementById(`context-tab-${tab.value}`);
  if (selected && tabStrip.value?.contains(selected)) selected.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  measureTabStrip();
});

// A notice held under the pointer or focus is let go when Context closes.
watch(contextOpen, (open) => open || pinned.releaseNotice());
</script>

<template>
  <!-- Global Context is deliberately independent from the left layer accordion. -->
  <aside id="right-context-rail" class="ui-scroll" v-class-toggle="{ 'bhote-event-active': !!bhotePanel }" @keydown.capture="onEscape">
    <RailPanel id="global-context-panel" :title="t('CONTEXT')" :data-context-moving="contextOpen && showInspect && entityCards.viewMoving ? 'true' : undefined" sideways scroll rail-scroller>
        <!-- Folded, the name opens the panel too, not only the ◀ button. -->
        <template #title>
          <UiButton v-if="!contextOpen" class="ui-panel__title panel-title context-title-open" :label="t('Expand {name}', { name: t('CONTEXT') })" :native-title="false" @click="openContext">{{ t('CONTEXT') }}</UiButton>
          <span v-else class="ui-panel__title panel-title">{{ t('CONTEXT') }}</span>
        </template>
        <template #actions>
          <UiButton v-if="searchAvailable" class="context-dock-btn context-search-toggle" :pressed="searchShown" :aria-label="t('Search in Context')" :title="contextSearchOpen ? t('Close search') : t('Search in Context')" @click="toggleSearch">
            <UiIcon name="search" :size="null" />
          </UiButton>
          <UiButton class="context-dock-btn" :pressed="Boolean(docked)" :aria-label="t('Expand Context to a full-height column')" :title="docked ? t('Shrink') : t('Expand')" @click="setDocked(!docked)">
            <UiIcon :name="docked ? 'close_fullscreen' : 'open_in_full'" :size="null" />
          </UiButton>
        </template>
        <div ref="contextScroller" class="cyber-panel-body ui-scroll" data-rail-scroller tabindex="-1">
        <UiSearchField v-if="searchShown" ref="searchInput" v-model="contextSearchText" class="context-search" @escape="onSearchEscape" role="search" input-class="context-search__input" :label="searchHint" :placeholder="searchHint" autocomplete="off" spellcheck="false" :clear-label="t('Clear search')" clear-class="context-search__clear" />
        <div v-if="contextOpen" id="context-body" ref="inspectorTab" :class="{ 'context-searching': searchShown && contextSearchText.trim() }">
          <div v-if="tabIds.length > 1" class="context-pin-tabs context-pin-tabs--main" role="tablist" :aria-label="t('Context')" @keydown="onTabKey">
            <!-- Inspect holds the start of the row; the other tabs scroll
                 beside it on one line, the row's end fading while more are
                 out of view. -->
            <UiButton id="context-tab-inspect" role="tab" :aria-selected="String(tab === 'inspect')" :tabindex="tab === 'inspect' ? 0 : -1" aria-controls="context-tab-panel" @click="selectTab('inspect')">{{ t('Inspect') }}</UiButton>
            <div ref="tabStrip" class="context-pin-tabs__strip" :class="{ 'is-clipped': tabsClipped }" role="presentation" @scroll.passive="measureTabStrip">
            <UiButton v-if="cameraSettingsAvailable" id="context-tab-camera" role="tab" :aria-selected="String(tab === 'camera')" :tabindex="tab === 'camera' ? 0 : -1" aria-controls="context-tab-panel" @click="selectTab('camera')">{{ t('Camera settings') }}</UiButton>
            <UiButton v-if="lists.length" id="context-tab-lists" role="tab" :aria-selected="String(tab === 'lists')" :tabindex="tab === 'lists' ? 0 : -1" aria-controls="context-lists" @click="selectTab('lists')">{{ listTabLabel }}</UiButton>
            <UiButton v-if="workflowRuns.length" id="context-tab-runs" role="tab" :aria-selected="String(tab === 'runs')" :tabindex="tab === 'runs' ? 0 : -1" aria-controls="context-tab-panel" @click="selectTab('runs')">{{ t('Runs · {n}', { n: formatNumber(workflowRuns.length) }) }}</UiButton>
            <UiButton v-if="pins.length" id="context-tab-pinned" role="tab" :aria-selected="String(tab === 'pinned')" :tabindex="tab === 'pinned' ? 0 : -1" aria-controls="context-tab-panel" @click="selectTab('pinned')">
              {{ t('Pinned · {n}', { n: formatNumber(pins.length) }) }}
            </UiButton>
            </div>
          </div>
          <!-- Unpinning offers Undo here, above the tabs, so it stays when the
               last pin (and the Pinned tab) goes. -->
          <PinUndoNotice />
          <!-- Kept in the page, hidden, while a list shows: the other tabs
               control it. -->
          <div id="context-tab-panel" :hidden="tab === 'lists'" :role="tabIds.length > 1 ? 'tabpanel' : undefined" :aria-labelledby="tabIds.length > 1 ? `context-tab-${tab === 'lists' ? 'inspect' : tab}` : undefined">
            <template v-if="tab === 'lists'"></template>
            <div v-else-if="showInspect" id="context-tab-view">
              <!-- Keep the viewer attached until placement can move it to the accepted card. -->
              <div
                v-show="streetLevel.view?.viewer?.openingPaidPhoto"
                id="sl-viewer-loading-slot"
                class="sl-hero__slot"
                @vue:before-unmount="returnStreetLevelViewerHome('sl-viewer-loading-slot')"
              ></div>
              <UiButton v-if="missionSetAside" data-missions-back variant="action" size="compact" @click="returnToMission">
                <UiIcon name="chevron_left" :size="null" />{{ t('Back to {name}', { name: missions.mission.title }) }}
              </UiButton>
              <UiButton v-if="entityCard && cardSetAside && !missionShown" data-missions-back variant="action" size="compact" @click="returnToFollowedCard">
                <UiIcon name="chevron_left" :size="null" />{{ t('Back to {name}', { name: entityCard.title }) }}
              </UiButton>
              <MissionDetail v-if="missionVisible" standalone :back-name="missionBack ? missionBack.title : entityCard && entityCard.layerId !== 'rocket-launches' && entityCard.place?.missionId !== missions.mission?.id ? entityCard.title : ''" @back="missionDetailBack" />
              <EntityCard v-else-if="!inlineCameraId && !cardSetAside && !missionSetAside" />
              <ViewContext v-if="viewContextPresent" :inline-camera="Boolean(shownCameraId)" :inline-spatial-card="Boolean(shownCameraId && Number.isFinite(entityCard?.lat) && Number.isFinite(entityCard?.lon))" :list-search-matches="cameraListMatches || (radioListShown && radioListMatches)" @vue:mounted="inspectorMount = Symbol()" @vue:before-unmount="inspectorMount = null" @keyboard-selection="focusKeyboardSelection">
                <!-- Radio shows only the source chosen on its row: the
                     internet stations, or the local receiver. -->
                <template #cameras><div ref="cameraListHost"></div></template>
                <template #imagery><div ref="imageryListHost" class="view-context__imagery-host"></div></template>
                <template #lead><RadioStations v-if="!cockpit?.active" ref="radioStations" :module="radioModule" :ui="radioUi" @has-matches="radioListMatches = $event" /><LocalReceiverPlayer v-if="radioUi?.localReceiver" /></template>
              </ViewContext>
            </div>
            <!-- The camera's tools, moved in while this tab shows. -->
            <div v-else-if="tab === 'camera'" class="context-camera-settings">
              <div v-if="cctvToolsSlotShown" id="cctv-tools-slot" @vue:mounted="({ el }) => placeCctvTools(el)" @vue:before-unmount="returnCctvToolsHome"></div>
              <p v-else class="context-camera-settings__hint">{{ t('Clear the search to see the camera tools.') }}</p>
            </div>
            <RunsPanel v-else-if="tab === 'runs'" />
            <PinnedGrid v-else :radio-on="Boolean(radioUi?.enabled)" />
          </div>
        </div>
        <!-- The lists stay in the page while Context is closed or on another
             tab: each readout renders into its own body. -->
        <div v-show="contextOpen && tab === 'lists'" id="context-lists" role="tabpanel" aria-labelledby="context-tab-lists">
          <div v-if="lists.length > 1" class="context-pin-tabs context-list-tabs" role="tablist" :aria-label="t('Lists')" @keydown="onListKey">
            <UiButton v-for="list in lists" :id="`context-list-tab-${list.id}`" :key="list.id" role="tab" :aria-selected="String(listShown === list.id)" :tabindex="listShown === list.id ? 0 : -1" :aria-controls="`context-list-${list.id}`" @click="showContextList(list.id)">{{ listLabel(list) }}</UiButton>
          </div>
          <div v-for="{ id } in CONTEXT_LISTS" :key="id" v-show="listShown === id" :id="`context-list-${id}`" class="context-list" :role="lists.length > 1 ? 'tabpanel' : undefined" :aria-labelledby="lists.length > 1 ? `context-list-tab-${id}` : undefined">
            <!-- Recent Imagery's body moves into Inspect's section while it
                 shows (the selector is only the page markup's target). -->
            <Teleport v-if="id === 'recent-imagery'" :to="imageryListHost ?? `#context-list-${id}`" :disabled="!imageryListHost"><div id="recent-imagery-panel-body" class="context-list__body ui-scroll"></div></Teleport>
            <div v-else :id="`${id}-panel-body`" class="context-list__body ui-scroll" :data-news-hidden="id === 'news' && !(listShown === id && contextSurfaceShown) ? '' : null"></div>
          </div>
        </div>
        <!-- Keep these sections registered with PanelChrome while Inspect is hidden. -->
        <StationPanel :shown="showInspect" />
        <LivePanel :shown="showInspect" />
        </div>
        <!-- Expanded, the radio mini player stands here, at the column's
             foot, while what is above it scrolls. -->
        <div v-show="docked" id="context-mini-foot" class="context-mini-foot"></div>
    </RailPanel>
    <BhoteKoshiPanel />
  </aside>

  <div :ref="registerStreetLevelViewerHome" class="sl-viewer-home" aria-hidden="true" inert>
    <StreetLevelViewer />
    <StreetLevelPhotoViewer />
  </div>

  <!-- alignCorner places the dock and mini player around the panel and HUD. -->
  <div ref="contextCorner" class="context-corner">
    <DockedView />
    <Teleport :to="miniPlayerTo" :disabled="miniPlayerOff" defer>
      <RadioMiniPlayer :module="radioModule" :ui="radioUi" :list-stations="cockpitRadioOpen ? (radioUi?.enabled ? cockpitRadioStations?.stations : null) : radioListShown ? radioStations?.stations : null" :cockpit="Boolean(cockpit?.active)" @closed="onMiniPlayerClosed" />
    </Teleport>
  </div>
  <Teleport v-if="cockpitRadioOpen" to="#cockpit-radio-stations" defer>
    <RadioStations ref="cockpitRadioStations" :module="radioModule" :ui="radioUi" cockpit />
  </Teleport>
  <!-- Radio's own controls are always in the page (RadioControls reads their
       elements once); they move under the station list while it shows. -->
  <div ref="radioFoldHome" class="radio-fold-home" hidden>
    <Teleport :to="(cockpitRadioOpen && cockpitRadioStations?.foldSlot) || (radioListShown && radioStations?.foldSlot) || radioFoldHome || '.radio-fold-home'" :disabled="!radioFoldHome">
      <RadioFold />
    </Teleport>
  </div>
  <!-- The local receiver's card likewise (LocalSdrControls reads it once);
       Radio's Data Layers row borrows it while the local receiver is chosen
       (RowPanel.vue). -->
  <div class="sdr-card-home" hidden>
    <SdrCard />
  </div>
  <!-- The camera tools likewise (CctvControls reads their elements once);
       they move into the Camera settings tab while it shows. -->
  <div ref="cctvToolsHome" class="cctv-tools-home" hidden>
    <CctvTools />
  </div>
  <div id="scene-runtime" :class="{ active: !!sceneRuntime }">{{ sceneRuntime }}</div>
  <!-- Keep the camera walk connected and release the previous Inspector host. -->
  <div ref="cameraListHome" hidden>
    <Teleport :to="cameraListHost ?? cameraListHome" :disabled="!cameraListHome">
      <CameraList :shown="Boolean(cameraListHost && inspectorShown)" :selected="shownCameraId" :held="heldCameraId" @has-matches="cameraListMatches = $event" />
    </Teleport>
  </div>
</template>

```

### src/ui/views/LayerPanelsView.vue

```vue
<script setup>
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useLayerFinderStore } from '../stores/layerFinder.js';
import { storeToRefs } from 'pinia';
import { t } from '../../i18n/index.js';
import UiButton from '../kit/UiButton.vue';
import RailPanel from '../rail/RailPanel.vue';
import { useSceneSharingStore } from '../stores/sceneSharing.js';
import { useSceneStore } from '../stores/scenes.js';
import { STORY_TAG_LIMIT, STORY_TAGS } from '../../scenes/storyTags.js';
import { vClassToggle } from '../rail/classToggle.js';
import { followRootClass } from '../rail/rootClass.js';
import SceneDialog from './panels/SceneDialog.vue';
import SceneOptions from './SceneOptions.vue';
import SceneShotList from './SceneShotList.vue';
import DrawControls from './panels/DrawControls.vue';
import GeoImport from './panels/GeoImport.vue';
import WorkflowsSection from './panels/WorkflowsSection.vue';
import UiSelect from '../kit/UiSelect.js';
import LayerSectionIndex from './panels/LayerSectionIndex.vue';
import LayerFinder from './panels/LayerFinder.vue';
import SmartLayersSwitch from './panels/SmartLayersSwitch.vue';
import DataLibraryBrowse from './panels/DataLibraryBrowse.vue';

const finder = useLayerFinderStore();
const toggleList = ref(null);
let detachFinderControls;
onMounted(() => {
  detachFinderControls = finder.attachControls(toggleList.value);
});
onBeforeUnmount(() => detachFinderControls?.());

// Scene sharing (src/scenes/sharing.js) offers its authoring bar and presents
// its dialog through this store; without this view, neither is drawn.
const { toolbar, dialog } = storeToRefs(useSceneSharingStore());
// SceneControls presents the Scene panel's buttons, status and progress and
// answers the buttons through the store.
const scenes = useSceneStore();
const { panel: scene, currentScene } = storeToRefs(scenes);
const off = (name) => scene.value?.disabled[name] ?? false;
// The current scene's Stories tags; a chip not yet on is off at the limit.
const tagOn = (tag) => currentScene.value?.storyTags?.includes(tag) ?? false;
const tagOff = (tag) =>
  off('tags') ||
  (!tagOn(tag) &&
    (currentScene.value?.storyTags?.length ?? 0) >= STORY_TAG_LIMIT);
// The hidden file input is the IMPORT button's chooser, open only while an
// owner presents the panel. It is cleared once the import settles, so the same
// file can be chosen again, unless the owner went away meanwhile.
function chooseImport(input) {
  if (scenes.attached) input.click();
}
async function importChosen(event) {
  const input = event.currentTarget;
  const file = input.files?.[0];
  if (!file || !scenes.attached) return;
  await scenes.act('importFile', file);
  if (scenes.attached) input.value = '';
}
// The Cockpit's pitch ladder gives way while a panel in the stack is open
// (cockpit.css), through a class on the page root (src/ui/rail/rootClass.js).
// Panels move in and out of the stack at run time, so its children are
// followed as they come and go.
const stack = ref(null);
let stopOpenClass = null;
onMounted(() => {
  const el = stack.value;
  stopOpenClass = followRootClass(
    el.ownerDocument,
    'left-panel-open',
    () =>
      el.isConnected &&
      [...el.children].some((child) =>
        child.matches('.panel-collapsible:not(.collapsed)'),
      ),
    (observer) => {
      observer.observe(el, { childList: true });
      for (const child of el.children)
        observer.observe(child, { attributes: true, attributeFilter: ['class'] });
    },
  );
});
onBeforeUnmount(() => stopOpenClass?.());
</script>

<template>
  <div id="left-panel-stack" ref="stack" class="ui-scroll">
  <!-- Data Layer Toggle Panel -->
  <RailPanel id="data-panel" start-collapsed class="active" :title="t('DATA LAYERS')">
    <template #actions><LayerFinder part="buttons" /></template>
    <SmartLayersSwitch />
    <LayerFinder part="bar" />
    <div id="data-toggles" ref="toggleList" class="data-toggle-list ui-scroll"></div>
    <LayerSectionIndex />
    <!-- Data Library: Browse and its dialog (src/ui/libraryBrowser.js). -->
    <DataLibraryBrowse />
  </RailPanel>

  <!-- TOOLS (id kept from its old name, Utilities): Directions (LayerPanel
       renders its row here), Draw, Import, Workflows -->
  <RailPanel id="utilities-panel" start-collapsed :title="t('TOOLS')" :hint="t('Directions, drawing, your own files and workflows')" scroll>
    <div id="utilities-toggles" class="data-toggle-list utilities-list"></div>
    <div class="utilities-tools"><DrawControls /><GeoImport /><WorkflowsSection /></div>
  </RailPanel>


  <!-- Scene Director Panel -->
  <RailPanel id="scene-panel" start-collapsed v-class-toggle="{ running: scene?.running, 'has-shots': scene?.hasShots }" :title="t('AUTHORING')" :hint="t('Create and edit scenes')" scroll>
      <p class="scene-step-heading">{{ t('SCENE') }}</p>
      <div class="scene-controls">
        <UiSelect class="gev-field" id="scene-select" :aria-label="t('Scene')" :disabled="off('select')" @update:model-value="scenes.act('selectScene', $event)"><SceneOptions /></UiSelect>
        <UiButton id="scene-new-btn" type="button" :disabled="off('new')" @click="scenes.act('create')" class="gev-action-button scene-btn" :title="t('Start a new, empty scene')">{{ t('NEW SCENE') }}</UiButton>
        <UiButton tone="danger" id="scene-delete-btn" type="button" :disabled="off('delete')" @click="scenes.act('deleteScene')" class="gev-action-button gev-action-button--danger scene-btn scene-btn-danger" :title="t('Delete this scene and all of its shots')">{{ t('DELETE') }}</UiButton>
      </div>
      <p class="scene-step-heading">{{ t('SHOTS') }}</p>
      <div class="scene-controls">
        <UiButton variant="primary" id="scene-capture-btn" type="button" :disabled="off('capture')" @click="scenes.act('capture')" class="gev-action-button scene-btn scene-btn-primary" :title="t('Add the current view, style and layers as the next shot')">{{ t('+ CAPTURE SHOT') }}</UiButton>
        <UiButton id="scene-update-shot-btn" type="button" :disabled="off('update')" @click="scenes.act('update')" class="gev-action-button scene-btn" :title="t('Replace the selected shot with the current view')">{{ t('UPDATE SHOT') }}</UiButton>
      </div>
      <SceneShotList />
      <p class="scene-shot-hint">{{ t('Click a shot to go to it, double-click to rename.') }}</p>
      <p class="scene-step-heading">{{ t('PREVIEW') }}</p>
      <div class="scene-controls">
        <UiButton variant="primary" id="scene-start-btn" type="button" class="gev-action-button scene-btn scene-btn-primary" :title="t('Play from this scene through the rest of the project')" :disabled="off('start')" @click="scenes.act('start')">{{ scene?.playLabel ?? t('PLAY', { context: 'scene' }) }}</UiButton>
        <UiButton tone="danger" id="scene-stop-btn" type="button" :disabled="off('stop')" @click="scenes.act('stop')" class="gev-action-button gev-action-button--danger scene-btn scene-btn-danger" :title="t('Stop playback (Esc)')">{{ t('STOP') }}</UiButton>
        <UiButton id="scene-next-btn" type="button" :disabled="off('next')" @click="scenes.act('next')" class="gev-action-button scene-btn" :title="t('Play the shot after the selected one, moving on to the next scene when needed')">{{ t('NEXT') }}</UiButton>
      </div>
      <p class="scene-step-heading">{{ t('SAVE & SHARE') }}</p>
      <div class="scene-controls scene-tag-chips" role="group" :aria-label="t('Stories tags')">
        <UiButton v-for="tag in STORY_TAGS" :key="tag" type="button" class="scene-tag-chip" :pressed="tagOn(tag)" pressed-class="active" :disabled="tagOff(tag)" @click="scenes.act('tag', tag)">{{ t(tag) }}</UiButton>
      </div>
      <div class="scene-controls scene-story-controls">
        <img v-if="currentScene?.storyThumb" id="scene-thumb-preview" class="scene-thumb-preview" :src="currentScene.storyThumb" :alt="t('Story thumbnail')" width="64" height="36" />
        <span v-else class="scene-thumb-preview scene-thumb-empty" aria-hidden="true"></span>
        <UiButton id="scene-thumb-btn" type="button" :disabled="off('thumb')" @click="scenes.act('thumb')" class="gev-action-button scene-btn" :title="t('Use the current view as the Stories card image')">{{ t('THUMBNAIL') }}</UiButton>
        <UiButton id="scene-stories-btn" type="button" :disabled="off('stories')" @click="scenes.act('stories')" class="gev-action-button scene-btn" :title="scene?.inStories ? t('Take this scene off the Stories page') : t('Show this scene on the Stories page')">{{ scene?.inStories ? t('REMOVE FROM STORIES') : t('SAVE TO STORIES') }}</UiButton>
      </div>
      <div class="scene-controls scene-file-controls">
        <UiButton id="scene-export-btn" type="button" :disabled="off('export')" @click="scenes.act('export')" class="gev-action-button scene-btn" :title="t('Download every scene as a JSON file you can import later')">{{ t('EXPORT') }}</UiButton>
        <UiButton id="scene-import-btn" type="button" :disabled="off('import')" @click="chooseImport($refs.sceneFile)" class="gev-action-button scene-btn" :title="t('Load scenes from an exported JSON file')">{{ t('IMPORT') }}</UiButton>
        <UiButton id="scene-download-btn" type="button" :disabled="off('download')" @click="scenes.act('download')" class="gev-action-button scene-btn" :title="t('Download the timing log of the last play')">{{ t('RUN LOG') }}</UiButton>
        <input ref="sceneFile" type="file" id="scene-import-file" accept="application/json,.json" hidden @change="importChosen" />
      </div>
      <div v-if="toolbar" data-director-authoring class="scene-controls">
        <UiButton type="button" class="gev-action-button scene-btn" :disabled="off('details')" :title="t('Edit anchors, data packs and shot details')" @click="toolbar.edit()">{{ t('EDIT DETAILS') }}</UiButton>
        <UiButton type="button" class="gev-action-button scene-btn" :disabled="off('share')" :title="t('Download this scene as JSON or an asset bundle')" @click="toolbar.share()">{{ t('SHARE SCENE') }}</UiButton>
      </div>
      <div class="scene-progress">
        <div id="scene-progress-fill" :style="scene ? { width: `${scene.progress}%` } : undefined">{{ scene?.progress ?? 0 }}%</div>
      </div>
      <div id="scene-status" role="status" aria-live="polite">{{ scene?.status ?? t('Ready') }}</div>
  </RailPanel>

  </div>
  <Teleport to="body">
    <SceneDialog v-if="dialog" :key="dialog.id" :view="dialog" />
  </Teleport>
</template>

```

### src/ui/views/CockpitView.vue

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { t } from '../../i18n/index.js';
import {
  createInstrumentState,
  createRouteState,
  createVisionState,
} from '../cockpitInstrumentState.js';
import { vClassToggle } from '../rail/classToggle.js';
import { useCockpitStore } from '../stores/cockpit.js';
import { useGlobeActionsStore } from '../stores/globeActions.js';
import CockpitBriefing from './panels/CockpitBriefing.vue';
import CockpitContext from './panels/CockpitContext.vue';
import CockpitOrbital from './panels/CockpitOrbital.vue';
import CockpitProgress from './panels/CockpitProgress.vue';
import CockpitRadar from './panels/CockpitRadar.vue';
import CockpitRollingValue from './panels/CockpitRollingValue.vue';
import CockpitUtilityControls from './panels/CockpitUtilityControls.vue';
import UiButton from '../kit/UiButton.vue';
import UiIcon from '../kit/UiIcon.vue';

// The Cockpit HUD. The Cockpit controller presents the instruments, the
// destination arrow and the vision selector on every HUD update; until it
// does, they show the state they start in. The controller also publishes
// which surfaces are shown and the utility strip's measured layout; the
// layout pass stays with it, and the controls keep its listeners.
const {
  presence,
  instruments,
  route,
  vision,
  utilityLayout,
  orbital: orbitalView,
} = storeToRefs(useCockpitStore());
const active = computed(() => Boolean(presence.value?.active));
// A vessel subject swaps the aviation readouts for bridge ones.
const bridge = computed(() => presence.value?.subjectKind === 'vessel');
// A satellite subject keeps only its orbital HUD over the nadir picture.
const orbital = computed(() => presence.value?.subjectKind === 'satellite');
// An application provider's subject (src/cockpitSubjectProviders.js): a
// window view whose readouts, labels and texts the provider words.
const generic = computed(() => presence.value?.subjectGeneric === true);
const labels = computed(() => presence.value?.subjectLabels ?? null);
// The station is ridden from a mount on its 3D model: the arrows look about
// it and Home returns to it, where the nadir picture tilts and returns to nadir.
const stationView = computed(() => (orbitalView.value?.mount ?? null) !== null);
const subject = computed(() =>
  generic.value
    ? presence.value.subjectKind
    : bridge.value
      ? 'vessel'
      : orbital.value
        ? 'satellite'
        : 'aircraft',
);
const hudLabel = computed(() =>
  generic.value
    ? labels.value?.view
    : bridge.value
      ? t('Ship bridge view')
      : orbital.value
        ? t('Satellite orbital view')
        : t('Aircraft cockpit view'),
);
const exitLabel = computed(() =>
  generic.value
    ? labels.value?.exit
    : bridge.value
      ? t('Exit bridge view')
      : orbital.value
        ? t('Exit orbital view')
        : t('Exit cockpit view'),
);
const exitText = computed(() =>
  generic.value
    ? labels.value?.exitText
    : bridge.value
      ? t('EXIT BRIDGE')
      : orbital.value
        ? t('EXIT ORBIT')
        : t('EXIT COCKPIT'),
);
// Look-around: on a bridge, or in a provider's view that has it.
const looks = computed(
  () => bridge.value || (generic.value && Boolean(presence.value?.subjectLook)),
);
const aheadLabel = computed(() =>
  generic.value
    ? presence.value?.subjectLook?.aheadLabel
    : t('Look ahead: turn the bridge view back to the bow'),
);
const veilStyle = computed(() => ({
  opacity: String(hud.value.veil?.level ?? 0),
}));
const globe = useGlobeActionsStore();
const { resetBusy } = storeToRefs(globe);
const initialInstruments = createInstrumentState();
const initialRoute = createRouteState();
const initialVision = createVisionState();
const hud = computed(() => instruments.value ?? initialInstruments);
// The bridge tape scrolls continuously: its minor ticks shift with the
// division nearest the caret.
const tapeShift = computed(
  () => hud.value.compass?.find((division) => division.active)?.slot ?? 0,
);
const direction = computed(() => (route.value ?? initialRoute).direction);
// Where a bridge view is turned; an aircraft's always rests.
const look = computed(() => hud.value.look ?? initialInstruments.look);
const v = computed(() => vision.value ?? initialVision);
const visionLabel = computed(() =>
  t('Current cockpit vision style: {style}. Activate for next style.', {
    style: v.value.name,
  }),
);
const visionTitle = computed(() =>
  t('Current style: {style} — click for next', { style: v.value.name }),
);
// The utility strip's measured anchor and height limits; a null value leaves
// the stylesheet's fallback.
const utilityStyle = computed(() => ({
  '--cockpit-utility-top': utilityLayout.value?.top ?? null,
  '--cockpit-utility-max-height': utilityLayout.value?.maxHeight ?? null,
  '--cockpit-utility-expanded-max-height':
    utilityLayout.value?.expandedMaxHeight ?? null,
}));
const tickStyle = (tick) =>
  tick.slot === null
    ? undefined
    : { '--slot': tick.slot, '--depth': tick.depth, '--curve': tick.curve };
</script>

<template>
  <!-- Aircraft first-person view, a vessel's bridge or a satellite's nadir view. It can be entered from the visible view switcher. -->
  <section id="cockpit-hud" :aria-label="hudLabel" :hidden="!active" :data-subject="subject" :data-generic="generic ? '' : undefined" :data-progress="generic && hud.progress ? '' : undefined" :style="utilityStyle" v-class-toggle="{ 'signals-active': active, 'context-active': Boolean(presence?.context) }" :data-layer="orbital ? 'satellites' : hud.layer ?? undefined">
    <!-- A provider's view may darken the picture (a veil), the HUD above it. -->
    <div v-if="generic && hud.veil" class="cockpit-veil" :class="{ streaks: hud.veil.streaks }" :style="veilStyle" aria-hidden="true"></div>
    <!-- In orbit the picture keeps only the nadir reticle, readout and zoom. -->
    <CockpitOrbital v-if="orbital" />
    <div v-if="!orbital" class="cockpit-visor-shell" aria-hidden="true">
      <!-- A ship's bridge keeps no roll arc or pitch ladder. -->
      <div v-if="!bridge && !generic" class="cockpit-roll-arc">
        <span style="--slot:-3;--depth:3">−30</span>
        <span style="--slot:-2;--depth:2">−20</span>
        <span style="--slot:-1;--depth:1">−10</span>
        <span class="active" style="--slot:0;--depth:0">0</span>
        <span style="--slot:1;--depth:1">+10</span>
        <span style="--slot:2;--depth:2">+20</span>
        <span style="--slot:3;--depth:3">+30</span>
      </div>
      <div v-if="!bridge && !generic" class="cockpit-pitch-rail cockpit-pitch-rail-left">
        <span>+20</span><span>+10</span><span class="active">00</span><span>−10</span><span>−20</span>
      </div>
      <div v-if="!bridge && !generic" class="cockpit-pitch-rail cockpit-pitch-rail-right">
        <span>+20</span><span>+10</span><span class="active">00</span><span>−10</span><span>−20</span>
      </div>
      <div class="cockpit-horizon-guide">
        <span></span><small>{{ t('LEVEL') }}</small><span></span>
      </div>
      <div id="cockpit-route-direction" class="cockpit-route-direction" :hidden="!direction.visible" :aria-label="t('Estimated destination direction')" :style="direction.angle === null ? undefined : { '--route-angle': direction.angle }">
        <svg class="cockpit-route-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 2 4.58 19.93c-.34.83.51 1.63 1.31 1.27L12 18.47l6.11 2.73c.8.36 1.65-.44 1.31-1.27L12 2Z" />
        </svg>
        <small id="cockpit-route-direction-label">{{ direction.label }}</small>
      </div>
      <div v-if="!generic && !bridge" class="cockpit-visor-status cockpit-visor-status-left">{{ t('OPTICAL PLANE · 01') }}</div>
      <div v-if="!generic" class="cockpit-visor-status cockpit-visor-status-right">{{ bridge ? (hud.trackSource === 'course' ? t('COURSE HOLD · AIS') : hud.trackSource === 'heading' ? t('HEADING HOLD · AIS') : t('NO HEADING · AIS')) : t('VISOR LOCK · ACTIVE') }}</div>
    </div>
    <div v-if="!orbital && !generic" id="cockpit-speed-rim" class="cockpit-altitude-rim cockpit-speed-rim" v-class-toggle="{ unavailable: hud.speedRim.unavailable }">
      <span class="cockpit-altitude-rim-label">{{ bridge ? t('SPEED OVER GROUND · KTS') : t('GROUND SPEED · KTS') }}</span>
      <div class="cockpit-altitude-rim-rail"></div>
      <div class="cockpit-altitude-rim-scale">
        <span v-for="(tick, index) in hud.speedRim.ticks" :key="index" data-speed-rim-tick :hidden="tick.hidden" :class="{ major: tick.major }" :style="tickStyle(tick)"><b>{{ tick.label }}</b><i></i></span>
      </div>
      <div class="cockpit-altitude-rim-pointer">
        <UiIcon name="arrow_right" :size="null" />
        <strong id="cockpit-speed-rim-value">{{ hud.speedRim.value }}</strong>
      </div>
    </div>
    <div v-if="!orbital && !generic" id="cockpit-altitude-rim" class="cockpit-altitude-rim" :hidden="bridge" v-class-toggle="{ unavailable: hud.altitudeRim.unavailable }">
      <span class="cockpit-altitude-rim-label">{{ t('ALTITUDE · FT') }}</span>
      <div class="cockpit-altitude-rim-rail"></div>
      <div class="cockpit-altitude-rim-scale">
        <span v-for="(tick, index) in hud.altitudeRim.ticks" :key="index" data-altitude-rim-tick :hidden="tick.hidden" :class="{ major: tick.major }" :style="tickStyle(tick)"><b>{{ tick.label }}</b><i></i></span>
      </div>
      <div class="cockpit-altitude-rim-pointer">
        <strong id="cockpit-altitude-rim-value">{{ hud.altitudeRim.value }}</strong>
        <UiIcon name="arrow_left" :size="null" />
      </div>
    </div>
    <div class="cockpit-topline">
      <div>
        <span class="cockpit-kicker">{{ generic ? hud.kicker : bridge ? t('BRIDGE VIEW') : t('FIRST PERSON') }}</span>
        <strong id="cockpit-callsign">{{ hud.callsign }}</strong>
        <span id="cockpit-aircraft-meta" v-class-toggle="{ emergency: hud.meta.emergency }" class="cockpit-aircraft-meta" :data-tone="generic ? hud.meta.tone : undefined">{{ hud.meta.text }}</span>
      </div>
      <div class="cockpit-vision-controls" role="group" :aria-label="t('Cockpit vision style')">
        <UiButton id="cockpit-vision-previous" class="cockpit-vision-nav" :aria-label="t('Previous cockpit vision style')" :title="t('Previous vision style')">
          <UiIcon name="chevron_left" :size="null" />
          <small>{{ t('PREV') }}</small>
        </UiButton>
        <UiButton id="cockpit-vision-current" class="cockpit-vision-current" :data-cockpit-vision="v.mode" :aria-label="visionLabel" :title="visionTitle">
          <small>{{ t('CURRENT') }}</small>
          <strong id="cockpit-vision-current-label" aria-live="polite">{{ v.label }}</strong>
        </UiButton>
        <UiButton id="cockpit-vision-next" class="cockpit-vision-nav" :aria-label="t('Next cockpit vision style')" :title="t('Next vision style')">
          <small>{{ t('NEXT') }}</small>
          <UiIcon name="chevron_right" :size="null" />
        </UiButton>
      </div>
    </div>
    <UiIcon v-if="!orbital && !generic" name="my_location" class="cockpit-reticle" :size="null" />
    <!-- A provider's banner: a status that names where the subject is. -->
    <div v-if="generic && hud.banner" class="cockpit-banner" role="status" :data-tone="hud.banner.tone">
      <strong>{{ hud.banner.title }}</strong>
      <small v-if="hud.banner.detail">{{ hud.banner.detail }}</small>
    </div>
    <!-- A view turned off its rest says where it looks and offers the way back. -->
    <div v-if="looks" class="cockpit-look" :hidden="!look.offset">
      <span id="cockpit-look-readout" class="cockpit-look-readout" aria-live="polite">{{ look.readout }}</span>
      <UiButton id="cockpit-look-ahead" class="cockpit-look-ahead" :aria-label="aheadLabel" :title="t('Look ahead (Home or 0)')" aria-keyshortcuts="Home 0">
        <span>{{ t('LOOK AHEAD') }}</span>
      </UiButton>
    </div>
    <div v-if="!orbital" class="cockpit-compass" :aria-label="generic ? hudLabel : bridge ? t('Current vessel heading') : t('Current aircraft heading')">
      <div class="cockpit-instrument-row">
        <!-- A provider's HUD view without a speed has no speed readout. -->
        <div v-if="!generic || hud.speed" class="cockpit-readout cockpit-speed">
          <span v-if="!generic" class="cockpit-readout-label">{{ bridge ? t('SPEED OVER GROUND') : t('GROUND SPEED') }}</span>
          <span v-else-if="hud.speedTag" class="cockpit-readout-label cockpit-speed-tag" :data-tone="hud.speedTone">{{ hud.speedTag }}</span>
          <CockpitRollingValue id="cockpit-speed-value" tag="strong" :reading="hud.speed" placeholder="---" />
          <span class="cockpit-readout-unit">{{ generic ? hud.speedUnit : t('KTS') }}</span>
        </div>
        <div class="cockpit-heading-value"><CockpitRollingValue id="cockpit-heading-value" :reading="hud.heading" placeholder="---" :circular-range="360" /><small>°</small></div>
        <div v-if="bridge" class="cockpit-readout cockpit-altitude cockpit-course">
          <span class="cockpit-readout-label">{{ t('COURSE OVER GROUND') }}</span>
          <CockpitRollingValue id="cockpit-course-value" tag="strong" :reading="hud.course" placeholder="---" :circular-range="360" />
          <span class="cockpit-readout-unit">°</span>
        </div>
        <div v-else-if="!generic" class="cockpit-readout cockpit-altitude">
          <span class="cockpit-readout-label">{{ t('ALTITUDE') }}</span>
          <CockpitRollingValue id="cockpit-altitude-value" tag="strong" :reading="hud.altitude" placeholder="-----" />
          <span class="cockpit-readout-unit">{{ t('FT') }}</span>
        </div>
      </div>
      <UiIcon name="arrow_drop_down" class="cockpit-heading-caret" :size="null" />
      <div class="cockpit-compass-tape" id="cockpit-compass-tape" aria-hidden="true" :style="bridge ? { '--tape-shift': tapeShift } : undefined"><span v-for="division in hud.compass" :key="division.heading ?? division.slot" :class="(division.active ?? division.slot === 0) ? 'active' : ''" :style="{ '--slot': division.slot, '--depth': Math.abs(division.slot) }">{{ division.label }}</span><template v-if="bridge"><i v-if="hud.compassMarkers?.prograde != null" class="cockpit-compass-marker cockpit-compass-prograde" aria-hidden="true" :style="{ '--slot': hud.compassMarkers.prograde }"></i><i v-if="hud.compassMarkers?.retrograde != null" class="cockpit-compass-marker cockpit-compass-retrograde" aria-hidden="true" :style="{ '--slot': hud.compassMarkers.retrograde }"></i></template></div>
    </div>
    <div v-if="!orbital" class="cockpit-position-readout">
      <span id="cockpit-clock">{{ hud.clock }}</span>
      <span id="cockpit-position">{{ hud.position }}</span>
    </div>
    <!-- A provider's board: its readout cards, then the sources of what they show. -->
    <div v-if="generic && (hud.readouts.length || hud.sources.length)" class="cockpit-board">
      <div v-for="row in hud.readouts" :key="row.id" class="cockpit-board-card" :data-readout="row.id" :data-tone="row.tone">
        <small v-if="row.label">{{ row.label }}</small>
        <strong v-if="row.value">{{ row.value }}</strong>
        <span v-if="row.detail">{{ row.detail }}</span>
      </div>
      <dl v-if="hud.sources.length" class="cockpit-sources">
        <div v-for="row in hud.sources" :key="row.id" :data-source="row.id" :data-tone="row.tone">
          <dt v-if="row.label">{{ row.label }}</dt>
          <dd>{{ row.text }}</dd>
        </div>
      </dl>
    </div>
    <CockpitProgress v-if="generic && hud.progress" :progress="hud.progress" />
    <CockpitContext />
    <CockpitBriefing />
    <!-- The bridge radar's console: bottom right, below the briefing card. -->
    <div v-if="bridge" class="cockpit-radar-console">
      <CockpitRadar />
    </div>
    <CockpitUtilityControls />
    <div class="cockpit-help"><bdi>{{ t('ESC EXIT') }}</bdi><template v-if="looks"> <span>·</span> <bdi>{{ t('ARROWS LOOK') }}</bdi> <span>·</span> <bdi>{{ t('HOME RESET') }}</bdi></template><template v-if="orbital"> <span>·</span> <bdi>{{ t('+/− ZOOM') }}</bdi> <span>·</span> <template v-if="stationView"><bdi>{{ t('ARROWS LOOK') }}</bdi> <span>·</span> <bdi>{{ t('HOME RESET') }}</bdi></template><template v-else><bdi>{{ t('ARROWS TILT') }}</bdi> <span>·</span> <bdi>{{ t('HOME NADIR') }}</bdi></template></template></div>
  </section>

  <nav id="view-switcher" :aria-label="t('View switcher')">
    <UiButton id="cockpit-reset-globe" :aria-label="resetBusy ? t('Resetting cockpit to full globe view') : t('Reset cockpit to full globe view')" :title="t('Exit cockpit and return to full globe view')" :hidden="!active" @click="globe.act('reset')">
      <UiIcon name="public" :size="null" />
      <span>{{ t('RESET') }}</span>
    </UiButton>
    <UiButton id="map-view-switch" :aria-label="exitLabel" aria-keyshortcuts="Escape" :title="exitLabel" :hidden="!active">
      <UiIcon name="close_fullscreen" :size="null" />
      <span>{{ exitText }}</span>
    </UiButton>
  </nav>
</template>

```

### src/ui/views/IntelHudView.vue

```vue
<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import { storeToRefs } from 'pinia';
import { useHudStore } from '../stores/hud.js';
import { vRootClass } from '../rail/rootClass.js';
import { vTextData } from '../rail/textData.js';

// The readouts, visibility, layout variant and colors IntelHUD publishes.
const hudStore = useHudStore();
const { hud } = storeToRefs(hudStore);
// The corners and edges render from mount, before IntelHUD presents them:
// the panel layout controllers register them as obstacles synchronously,
// right after IntelHUD is built. The cursor line sits over the camera's
// lines and keeps its place and width while the mouse is off the ground,
// hidden, so the corner does not change size.
const EMPTY = Object.freeze({ vessel: {}, sensor: [], recShown: null });
const view = computed(() => hud.value ?? EMPTY);
// Whether the HUD is on screen: a stylesheet can give #intel-hud or a parent
// `display: none` (the Cockpit does). IntelHUD does no readout work while it
// is not, and shows current readouts as soon as it is again. A resize
// observer reports the box appearing and going; it runs after layout, so
// asking for the box costs no extra layout.
const root = ref(null);
let observer = null;
onMounted(() => {
  const el = root.value;
  const Observer = el?.ownerDocument?.defaultView?.ResizeObserver;
  // Without one there is no telling: the HUD works as if displayed.
  if (!Observer) {
    hudStore.setDisplayed(true);
    return;
  }
  observer = new Observer(() =>
    hudStore.setDisplayed(el.getClientRects().length > 0),
  );
  observer.observe(el);
});
// A view that goes leaves the HUD at rest until a mounted view reports it
// displayed.
onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
  hudStore.setDisplayed(false);
});
</script>

<template>
  <div
    id="intel-hud"
    ref="root"
    :class="{ active: hud?.active }"
    v-root-class="{
      'hud-minimal-active': Boolean(hud?.active) && hud?.variant === 'minimal',
      'hud-tactical-active':
        Boolean(hud?.active) && hud?.variant === 'tactical',
    }"
    :data-variant="hud?.variant"
    :data-hud-style="hud?.style"
    :data-time-state="hud?.timeState"
    :data-caret="hud?.caret"
    :data-recording="hud?.recording ? 'on' : undefined"
    :data-identity-accent="hud?.identityAccent ? 'on' : undefined"
    :style="hud?.colors ?? undefined"
  >
    <div class="hud-sonar" aria-hidden="true"></div>
    <div class="hud-corner hud-top-left">
      <div class="hud-bracket">┌</div>
      <div class="hud-content">
        <div class="hud-readout">
          <div class="hud-classification">
            <span class="hud-clearance-tier">{{ view.classification }}</span><template v-if="view.system">{{ ' ' }}<span class="hud-clearance-sep" aria-hidden="true">//</span>{{ ' ' }}<span class="hud-clearance-handle">{{ view.system }}</span></template>
          </div>
        </div>
        <div class="hud-summary-wrap">
          <div v-if="view.wherePrimary" class="hud-readout">
            <div class="hud-where" id="hud-where">
              <span class="hud-where-primary">{{ view.wherePrimary }}</span><span v-if="view.whereSecondary" class="hud-where-secondary">{{ ' · ' }}{{ view.whereSecondary }}</span>
            </div>
          </div>
          <div class="hud-readout"><div class="hud-summary" id="hud-summary" v-text-data="view.summary"></div></div>
        </div>
      </div>
    </div>
    <div class="hud-corner hud-top-right">
      <div class="hud-content" style="text-align: right">
        <div class="hud-readout"><div class="hud-rec"><span id="hud-rec-dot" :style="view.recShown === null ? undefined : { visibility: view.recShown ? 'visible' : 'hidden' }">●</span><template v-if="view.rec">{{ ' ' }}<span class="hud-rec-label">{{ view.rec }}</span>{{ '  ' }}</template><span id="hud-timestamp" v-text-data="view.timestamp"></span></div></div>
        <div v-if="view.orbital" class="hud-readout"><div class="hud-orbital">{{ view.orbital }}</div></div>
      </div>
      <div class="hud-bracket">┐</div>
    </div>
    <div class="hud-corner hud-bottom-left">
      <div class="hud-bracket">└</div>
      <div class="hud-content">
        <div class="hud-readout" :class="{ 'hud-cursor-off': !view.cursorOn }"><div id="hud-cursor" v-text-data="view.cursor"></div></div>
        <div class="hud-readout"><div id="hud-mgrs" v-text-data="view.mgrs"></div></div>
        <div class="hud-readout"><div id="hud-latlon" v-text-data="view.latlon"></div></div>
      </div>
    </div>
    <div class="hud-corner hud-bottom-right">
      <div class="hud-content" style="text-align: right">
        <div class="hud-readout"><div id="hud-gsd" v-text-data="view.gsd"></div></div>
        <div class="hud-readout"><div id="hud-alt" v-text-data="view.alt"></div></div>
        <div class="hud-readout"><div id="hud-ais-vessel" :class="['hud-ais-vessel', { active: view.vessel.active }]" v-text-data="view.vessel.text"></div></div>
      </div>
      <div class="hud-bracket">┘</div>
    </div>
    <div class="hud-edge hud-left-edge">
      <div class="hud-readout"><div id="hud-coll" v-text-data="view.coll"></div></div>
      <div class="hud-readout"><div id="hud-ona" v-text-data="view.ona"></div></div>
    </div>
    <div class="hud-edge hud-right-edge">
      <div v-for="line in view.sensor" :key="line" class="hud-readout"><div>{{ line }}</div></div>
    </div>
    <div class="hud-bottom-bar">
      <span class="hud-readout"><span id="hud-bottom-line" v-text-data="view.bottom"></span></span>
    </div>
  </div>
</template>

```

### src/ui/views/StoriesView.vue

```vue
<script setup>
import {
  computed,
  defineAsyncComponent,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue';
import { storeToRefs } from 'pinia';
import { t } from '../../i18n/index.js';
import { useStoriesStore } from '../stores/stories.js';
import { GEV_LOGO_SYMBOL } from '../../stories/gevLogo.js';
import {
  cornerControls,
  creditPlacement,
  entryPlacement,
} from '../../stories/format.js';
import { guardStoriesKeyboard } from '../../stories/keyboard.js';
import UiButton from '../kit/UiButton.vue';
import { followSelectorRootClass } from '../rail/rootClass.js';

// The screens, their styles and the story data load with Stories (see
// src/stories/boot.js); only the button, popup and toast load with GEV.
const ExploreScreen = defineAsyncComponent(
  () => import('./stories/ExploreScreen.vue'),
);
const StoryScreen = defineAsyncComponent(
  () => import('./stories/StoryScreen.vue'),
);

/**
 * GEV Stories, as the Stories prototype lays it out: a Stories button in
 * GEV's top-right row, Explore (the globe beside the story feed) and the
 * Story page. Both show GEV's own Cesium globe through their map areas.
 */
const store = useStoriesStore();
const { mode, storyId, toast, openedToast } = storeToRefs(store);
const story = computed(() => (storyId.value ? store.byId(storyId.value) : null));
const reduceMotion = () =>
  globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

// ── Entry: in GEV's top-right row, left of what sits in the corner ──
// GEV has its ACTIVE STYLE readout there; an element marked with
// data-stories-corner (with or beside the readout) can come after Stories
// mounts (cornerControls).
// GEV's phone layout shows neither; the button then sits under this column.
const COLUMN = 'corner-actions';
const entry = ref({ top: 14, right: 14 });
function placeEntry() {
  entry.value = entryPlacement(
    cornerControls(document).map((el) => el.getBoundingClientRect()),
    innerWidth,
    document.getElementById(COLUMN)?.getBoundingClientRect() ?? null,
  );
}
let entryTries = 0;
let entryTimer = 0;
let cornerObserver = null;
const observed = new Set();
// A body class can move the corner without resizing it, which a
// ResizeObserver does not see.
let bodyObserver = null;
function watchCorner() {
  placeEntry();
  if (!bodyObserver && globalThis.MutationObserver) {
    bodyObserver = new MutationObserver(placeEntry);
    bodyObserver.observe(document.body, {
      attributes: true,
      attributeFilter: ['class'],
    });
  }
  if (globalThis.ResizeObserver) cornerObserver ??= new ResizeObserver(placeEntry);
  for (const el of [
    ...cornerControls(document),
    document.getElementById(COLUMN),
  ]) {
    if (el && cornerObserver && !observed.has(el)) {
      cornerObserver.observe(el);
      observed.add(el);
    }
  }
  // Keep looking for a while for a control that mounts late.
  if (++entryTries < 20)
    entryTimer = setTimeout(watchCorner, 1000);
}

// ── GEV's required credit line: bottom left of the map, at every size ──
// A playing GEV scene turns on GEV's recording mode, whose rule drops the
// credit to the window's bottom edge, under the Stories timeline. Measure
// the map instead and pin the credit just inside it, playing or not.
let creditSlot = null;
let creditObserver = null;
let creditFrame = 0;
let creditTries = 0;
function placeCredit() {
  const root = document.documentElement.style;
  const at = creditPlacement({
    map: creditSlot?.getBoundingClientRect(),
    feed: document.querySelector('#gev-stories .ex-feed')?.getBoundingClientRect(),
    width: innerWidth,
    height: innerHeight,
  });
  if (!at) {
    root.removeProperty('--gs-credit-bottom');
    root.removeProperty('--gs-credit-left');
    return;
  }
  root.setProperty('--gs-credit-bottom', `${at.bottom}px`);
  root.setProperty('--gs-credit-left', `${at.left}px`);
}
function watchCredit() {
  cancelAnimationFrame(creditFrame);
  creditObserver?.disconnect();
  creditSlot = null;
  if (mode.value === 'closed') {
    creditTries = 0;
    placeCredit();
    return;
  }
  creditSlot = document.querySelector('#gev-stories .map-slot');
  if (!creditSlot) {
    if (++creditTries < 120) creditFrame = requestAnimationFrame(watchCredit);
    return;
  }
  creditTries = 0;
  placeCredit();
  if (globalThis.ResizeObserver) {
    creditObserver = new ResizeObserver(placeCredit);
    creditObserver.observe(creditSlot);
    const feed = document.querySelector('#gev-stories .ex-feed');
    if (feed) creditObserver.observe(feed);
  }
}

// ── One onboarding popup in GEV ──
const POP_KEY = 'gevStoriesPopSeen';
const popOpen = ref(false);
function readPopSeen() {
  try {
    return localStorage.getItem(POP_KEY) === '1';
  } catch {
    return store.popSeen;
  }
}
function markPopSeen() {
  store.popSeen = true;
  popOpen.value = false;
  try {
    localStorage.setItem(POP_KEY, '1');
  } catch {
    /* storage off: the popup comes back next visit */
  }
}
// Tab can reach Context's header under the first-visit card (it overlays the rail): the card gives way.
// While onboarding hides the card it keeps its unseen state (first-run.css).
function onFocusIn(event) {
  if (!popOpen.value) return;
  const pop = rootEl.value?.querySelector('#hPop');
  const target = event.target;
  if (!pop || !(target instanceof Element) || pop.contains(target)) return;
  if (target.closest('#first-run-launcher')) return;
  const shown = pop.checkVisibility
    ? pop.checkVisibility({ visibilityProperty: true })
    : getComputedStyle(pop).visibility !== 'hidden';
  if (!shown) return;
  const a = pop.getBoundingClientRect();
  const b = target.getBoundingClientRect();
  if (
    b.left < a.right &&
    b.right > a.left &&
    b.top < a.bottom &&
    b.bottom > a.top
  )
    markPopSeen();
}
function dismissPop() {
  markPopSeen();
  rootEl.value?.querySelector('#hStories')?.focus({ preventScroll: true });
}
async function openExplore() {
  // A refused open (Cockpit) leaves the announcement unread.
  if (await store.controller.open()) markPopSeen();
}

// ── Opened in GEV: a toast that leads back to the story ──
let openedTimer = 0;
watch(openedToast, (v) => {
  clearTimeout(openedTimer);
  if (v) openedTimer = setTimeout(() => (openedToast.value = null), 6000);
});
function backToStory() {
  const v = openedToast.value;
  openedToast.value = null;
  if (v) store.controller.openStory(v.id, { atMs: v.atMs });
}
const openedWhen = computed(() => openedToast.value?.when ?? '');

// ── Card-to-map morph: Play grows the card into the story; Back folds it home ──
const appEl = ref(null);
const rootEl = ref(null);
let unguardKeys = null;
function ghost(id, rect) {
  const g = document.createElement('div');
  g.className = 'morph';
  // Without a picture the ghost keeps the cards' placeholder look (CSS).
  const thumb = store.thumbs?.[id] || '';
  if (thumb) g.style.background = `#04070a url("${thumb}") center / cover no-repeat`;
  Object.assign(g.style, rect);
  appEl.value?.appendChild(g);
  return g;
}
const rectOf = (el) => {
  const r = el.getBoundingClientRect();
  return { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` };
};
async function playFromExplore({ id, from }) {
  if (reduceMotion() || !from?.offsetWidth) {
    store.controller.openStory(id, { autoplay: true });
    return;
  }
  const a = rectOf(from);
  const g = ghost(id, a);
  store.controller.openStory(id, { autoplay: true });
  await nextTick();
  const map = document.getElementById('stMap');
  if (!map) {
    g.remove();
    return;
  }
  const b = rectOf(map);
  g.animate(
    [
      { ...a, borderRadius: '9px', opacity: 1 },
      { ...b, borderRadius: '0px', opacity: 1, offset: 0.8 },
      { ...b, borderRadius: '0px', opacity: 0 },
    ],
    { duration: 640, easing: 'cubic-bezier(.2,.9,.2,1)' },
  ).onfinish = () => g.remove();
}
async function backFromStory() {
  const id = storyId.value;
  const map = document.getElementById('stMap');
  if (reduceMotion() || !map?.offsetWidth) {
    store.controller.backToExplore();
    return;
  }
  const a = rectOf(map);
  const g = ghost(id, a);
  store.picked = id;
  store.controller.backToExplore();
  await nextTick();
  await new Promise((r) => requestAnimationFrame(r));
  const card = document.querySelector(`#gev-stories .card[data-id="${CSS.escape(id)}"]`);
  card?.scrollIntoView({ block: 'nearest' });
  const dst = card?.querySelector('.thumb');
  if (!dst?.offsetWidth) {
    g.remove();
    return;
  }
  g.animate(
    [
      { ...a, borderRadius: '0px', opacity: 1 },
      { ...rectOf(dst), borderRadius: '9px', opacity: 1 },
    ],
    { duration: 560, easing: 'cubic-bezier(.2,.9,.2,1)' },
  ).onfinish = () => {
    g.remove();
    card.classList.remove('flash');
    void card.offsetWidth;
    card.classList.add('flash');
  };
}

// ── Escape closes the topmost open layer, then steps back ──
function onKey(e) {
  if (e.key !== 'Escape' || mode.value === 'closed' || e.defaultPrevented) return;
  const target = e.target;
  if (target?.type === 'search' && target.value) return;
  const q = (sel) => document.querySelector(`#gev-stories ${sel}`);
  e.preventDefault();
  if (q('#exFilter')) q('#exFilterBtn')?.click();
  else if (store.ctxOpen) store.ctxOpen = false;
  else if (store.expanded) {
    store.expanded = false;
    store.controller.reframe();
  } else if (mode.value === 'story') backFromStory();
  else store.controller.close();
}

// The entry and its popup wait while the page's loading screen shows
// (stories-entry.css), through a class on the page root
// (src/ui/rail/rootClass.js). The page owns the loading screen, so it is
// followed wherever and whenever it comes and goes.
let stopLoadingClass = null;
onMounted(() => {
  stopLoadingClass = followSelectorRootClass(
    document,
    'loading-screen-shown',
    '#loading-screen:not(.hidden)',
    '#loading-screen',
  );
  watchCorner();
  addEventListener('resize', placeEntry);
  addEventListener('resize', placeCredit);
  addEventListener('keydown', onKey, true);
  addEventListener('focusin', onFocusIn, true);
  unguardKeys = guardStoriesKeyboard({
    root: rootEl.value,
    // Until Close has put the view back, too (stories-mode stays till then).
    isOpen: () =>
      mode.value !== 'closed' ||
      document.body.classList.contains('stories-mode'),
  });
  popOpen.value = !readPopSeen();
  watchCredit();
});
onBeforeUnmount(() => {
  stopLoadingClass?.();
  clearTimeout(entryTimer);
  clearTimeout(openedTimer);
  cancelAnimationFrame(creditFrame);
  cornerObserver?.disconnect();
  bodyObserver?.disconnect();
  creditObserver?.disconnect();
  creditSlot = null;
  placeCredit();
  removeEventListener('resize', placeEntry);
  removeEventListener('resize', placeCredit);
  removeEventListener('keydown', onKey, true);
  removeEventListener('focusin', onFocusIn, true);
  unguardKeys?.();
});
let returnFocus = null;
watch(mode, (m, previous) => {
  if (m === 'closed') {
    requestAnimationFrame(placeEntry);
    nextTick(() => {
      if (mode.value !== 'closed') return;
      const entry = rootEl.value?.querySelector('#hStories');
      const target = returnFocus?.isConnected && returnFocus !== document.body
        ? returnFocus
        : entry;
      target?.focus({ preventScroll: true });
      returnFocus = null;
    });
  } else {
    if (previous === 'closed') returnFocus = document.activeElement;
    popOpen.value = false;
  }
});
// Each screen (and each story, keyed) mounts its own map slot.
watch([mode, storyId], () => nextTick(watchCredit));
</script>

<template>
  <div id="gev-stories" ref="rootEl">
    <svg width="0" height="0" style="position: absolute" aria-hidden="true" v-html="GEV_LOGO_SYMBOL"></svg>

    <!-- GEV: the Stories entry, its first-visit popup and the Opened-in-GEV toast -->
    <template v-if="mode === 'closed' && store.available">
      <UiButton
        id="hStories"
        class="tbtn accent gs-entry"
        :class="{ 'gs-entry-compact': entry.compact }"
        :aria-label="entry.compact ? t('Stories') : undefined"
        :style="{ top: `${entry.top}px`, right: `${entry.right}px` }"
        @click="openExplore"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9.5v5l4.5-2.5z" fill="currentColor" /></svg>
        <span>{{ t('Stories') }}</span>
      </UiButton>
      <div
        v-if="popOpen"
        id="hPop"
        class="h-pop gs-pop"
        role="region"
        aria-labelledby="hPopT"
        :style="{ top: `${entry.top + 52}px`, '--stories-pop-right': `${Math.max(12, entry.right - 40)}px` }"
        @keydown.esc.stop.prevent="dismissPop"
      >
        <span class="k">{{ t('NEW') }}</span>
        <h2 id="hPopT">{{ t('GEV Stories') }}</h2>
        <p>{{ t('Curated, interactive views of what is happening on Earth. Play one, take over the map whenever you like, then pick the story back up.') }}</p>
        <div class="row">
          <UiButton class="tbtn solid" @click="openExplore">{{ t('Browse stories') }}</UiButton>
          <UiButton class="tbtn" @click="dismissPop">{{ t('Not now') }}</UiButton>
        </div>
      </div>
      <div v-if="openedToast" id="hToast" class="h-toast glass gs-opened-toast" role="status">
        <b>{{ t('Opened in GEV') }}</b>
        <span>{{ openedToast.title }} · {{ openedWhen }}</span>
        <UiButton class="tbtn" @click="backToStory">{{ t('Back to story') }}</UiButton>
      </div>
    </template>

    <div v-if="mode !== 'closed'" ref="appEl" class="app">
      <ExploreScreen v-if="mode === 'explore'" @play="playFromExplore" />
      <StoryScreen v-if="mode === 'story' && story" :key="story.id" :story="story" @back="backFromStory" />
      <div v-if="toast" id="uxToast" class="ux-toast" role="status" aria-live="polite">{{ toast }}</div>
    </div>
  </div>
</template>

```

### src/ui/views/ProviderSettingsView.vue

```vue
<script setup>
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { t } from '../../i18n/index.js';
import { vClassToggle } from '../rail/classToggle.js';
import { vFieldValue } from '../rail/fieldValue.js';
import { vStatusText } from '../rail/statusText.js';
import { useLocaleStore } from '../stores/locale.js';
import { useProviderSettingsStore } from '../stores/providerSettings.js';
import LocalePicker from './panels/LocalePicker.vue';
import UiButton from '../kit/UiButton.vue';
import UiCloseButton from '../kit/UiCloseButton.vue';
import UiIcon from '../kit/UiIcon.vue';

const { picker } = storeToRefs(useLocaleStore());
// The key setup owner (src/keySetup.js) presents the chip, the dialog and its
// rows; until it does, the chip stays hidden and the dialog closed. When the
// setup endpoint is not there, the owner reports it unavailable and both go.
const { view, controls } = storeToRefs(useProviderSettingsStore());
const available = computed(() => view.value?.available !== false);
const chip = computed(() => view.value?.chip ?? null);
const dialog = computed(() => view.value?.dialog ?? { hidden: true, visible: false });

// The status line is a live region; vStatusText re-announces repeats.
const statusText = computed(() => ({
  text:
    view.value?.status ??
    t('The Google Maps key buys the photorealistic planet — everything else stacks on top.'),
  seq: view.value?.statusSeq ?? 0,
}));
const removeTitle = (title) =>
  t("Remove {title} from this app's saved keys", { title });
</script>

<template>
  <!-- POWER UP — in-app key setup. Dev-server only: src/keySetup.js reports
       it unavailable, removing both the chip and this dialog, when
       /api/setup/status is not there to answer (prod builds, LAN visitors).
       Rows are rendered from that payload, so the key registry lives in
       src/keySetupCore.mjs alone. -->
  <!-- Bottom-right HUD row: the POWER UP chip (while keys are missing) and
       the language picker, once the shell publishes it. -->
  <div id="corner-actions">
    <UiButton v-if="available" id="key-setup-chip" :hidden="!chip || chip.hidden" aria-haspopup="dialog" aria-controls="key-setup" :title="chip?.title" :aria-label="chip?.title" @click="controls?.open()">
      <UiIcon name="bolt" :size="null" />
      <span data-key-setup-chip-label>{{ chip ? chip.label : t('POWER UP') }}</span>
    </UiButton>
    <LocalePicker v-if="picker" :key="picker.current" :current="picker.current" :on-select="picker.onSelect" :focus="picker.focus" />
  </div>
  <aside v-if="available" id="key-setup" role="dialog" aria-labelledby="key-setup-title" aria-describedby="key-setup-description" :hidden="dialog.hidden" v-class-toggle="{ visible: dialog.visible }" :data-ready="view?.ready ? 'true' : undefined" @transitionend="controls?.transitionEnd()">
    <div class="key-setup-scanline" aria-hidden="true"></div>
    <header class="key-setup-header">
      <span class="key-setup-kicker">{{ t('GROUND STATION · PROVIDER SETTINGS') }}</span>
      <UiCloseButton class="key-setup-close" glyph="icon" data-key-setup-close :label="t('Close key setup')" @click="controls?.close()" />
    </header>
    <h2 id="key-setup-title">{{ t('Power up the globe') }}</h2>
    <p id="key-setup-description">{{ t('The globe already flies keyless. Every key below switches on another real feed — paste one and it\'s saved into this app\'s local configuration, then the server restarts itself. Server-side keys stay on this machine; Google Maps and Cesium ion run in the browser and must be provider-restricted. Keys you configured elsewhere are shown but never touched.') }}</p>
    <div class="key-setup-rows ui-scroll" data-key-setup-rows>
      <section v-for="key in view?.rows ?? []" :key="`${key.id}:${view.generation}`" class="key-setup-row" :data-key-id="key.id" :data-set="String(key.set)" :data-managed="key.managed || undefined">
        <div class="key-setup-row-head">
          <span class="key-setup-led" aria-hidden="true"></span>
          <strong>{{ key.title }}</strong>
          <span class="key-setup-tier" :title="key.tierTitle">{{ key.tierDot }}</span>
          <span v-if="key.clientExposed" class="key-setup-exposed" :title="t('This key runs in the browser by design — restrict it at the provider (see SECURITY.md)')">{{ t('browser-side') }}</span>
          <span v-if="key.external" class="key-setup-external" :title="t('Supplied by your environment, Keychain, or launcher — change it where it was set')">{{ t('configured externally') }}</span>
          <a class="key-setup-get" :href="key.getUrl" target="_blank" rel="noopener noreferrer">{{ key.set ? t('MANAGE ↗') : t('GET KEY ↗') }}</a>
        </div>
        <p class="key-setup-unlocks">{{ key.unlocks }}</p>
        <div v-if="!key.external" class="key-setup-fields">
          <input v-for="envVar in key.envVars" :key="envVar" type="password" autocomplete="off" spellcheck="false" :data-env-var="envVar" :aria-label="envVar" :placeholder="key.set ? t('{envVar} saved — paste to replace', { envVar }) : t('paste {envVar}', { envVar })" v-field-value="view.fields[envVar] ?? ''" @input="controls?.setField(envVar, $event.target.value)" />
          <UiButton v-if="key.managed === 'file'" class="key-setup-remove" :data-key-setup-remove="JSON.stringify(key.envVars)" :title="removeTitle(key.title)" @click="controls?.remove(key.envVars)">{{ t('REMOVE') }}</UiButton>
        </div>
        <div v-if="key.id === 'openai'" class="key-setup-cloud-auth">
          <span class="key-setup-cloud-auth-state">{{ view.auth.mode === 'oauth' ? t('VOICE AUTH · CHATGPT OAUTH') : t('VOICE AUTH · API KEY') }}</span>
          <UiButton class="key-setup-cloud-auth-toggle" data-cloud-voice-auth-toggle="true" :title="view.auth.mode === 'oauth' ? t('Use OPENAI_API_KEY for the next cloud voice session') : t('Use the signed-in local ChatGPT/Codex OAuth session for the next cloud voice session')" :aria-disabled="String(view.auth.busy)" @click="controls?.toggleAuth()">{{ view.auth.mode === 'oauth' ? t('USE API KEY') : t('USE CHATGPT OAUTH') }}</UiButton>
        </div>
      </section>
    </div>
    <div class="key-setup-footer">
      <UiButton class="key-setup-apply" data-key-setup-apply :aria-disabled="view?.saving == null ? undefined : String(view.saving)" @click="controls?.apply()">{{ t('SAVE KEYS') }}</UiButton>
      <span class="key-setup-hint">{{ t('ESC to close') }}</span>
    </div>
    <p class="key-setup-note" data-key-setup-status role="status" aria-live="polite" v-status-text="statusText"></p>
  </aside>
</template>

```
