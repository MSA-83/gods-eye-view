# Shared UI primitives

Vue 3 SFC, script setup, Composition API. Project-owned UI kit; styles in src/ui/styles.

### src/ui/kit/ContextListCard.vue

```vue
<script>
import { reactive } from 'vue';

// The card's per-card memory for the session and the split of its items
// into groups for the bar under its heading.

/** Rows on a page of every Context list. */
export const LIST_PAGE_SIZE = 5;

/** How many groups the bar names before "Other". */
export const GROUPS_NAMED = 3;

// Each card's page, by its id, for the session (never saved):
// a card that leaves the page and comes back is where it was.
const memory = reactive({});

/**
 * A card's memory, made on first use.
 * @param {string} id
 * @param {number} size The page size.
 * @returns {{page: number, size: number}}
 */
export function listCardMemory(id, size = LIST_PAGE_SIZE) {
  if (!memory[id]) memory[id] = { page: 0, size };
  return memory[id];
}

/** For tests: forget every card's page. */
export function resetListCardMemory() {
  for (const id of Object.keys(memory)) delete memory[id];
}

/**
 * Items split into groups by `groupBy`, the largest first: the first `named`
 * groups, then the rest together as one `other` part. Groups of the same
 * size keep the order their first item has.
 * @template T
 * @param {T[]} items
 * @param {(item: T) => string} groupBy
 * @param {number} [named]
 * @returns {{label: string, count: number, share: number, other: boolean}[]}
 */
export function groupSplit(items, groupBy, named = GROUPS_NAMED) {
  const list = items || [];
  const counts = new Map();
  for (const item of list) {
    const label = groupBy(item);
    counts.set(label, (counts.get(label) || 0) + 1);
  }
  const part = (label, count, other) => ({
    label,
    count,
    share: count / list.length,
    other,
  });
  const ranked = [...counts].sort((a, b) => b[1] - a[1]);
  const parts = ranked
    .slice(0, named)
    .map(([label, count]) => part(label, count, false));
  const rest = ranked.slice(named).reduce((sum, [, count]) => sum + count, 0);
  if (rest) parts.push(part('', rest, true));
  return parts;
}
</script>

<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onBeforeUpdate,
  onMounted,
  onUpdated,
  ref,
  shallowRef,
  watch,
} from 'vue';
import { formatNumber, t } from '../../i18n/index.js';
import UiButton from './UiButton.vue';
import UiCloseButton from './UiCloseButton.vue';
import UiIcon from './UiIcon.vue';

// A list card in Context: a layer block's head (feed dot, icon, title and
// how many), an optional bar of what those are made of (the largest groups
// named, the rest as Other), then the items five at a time, with caret
// arrows either side of the current range. A row emits `select`;
// with `selected` set, the item's detail (the `detail` slot) shows in the
// list's place with a return control that emits `back`; Escape does the same.
// Focus follows: onto Back, then back onto the item's row. The card keeps
// its page for the session by `id`, and reports the order it
// lists in (`order`), for a caller that walks it. It knows nothing of what
// it lists: the caller's `sort`, `filter`, `groupBy`, `filter` slot (its
// controls, above the list), `row` and `footer` slots do.
const props = defineProps({
  /** Names the card's memory for the session, and its heading's id. */
  id: { type: String, required: true },
  title: { type: String, required: true },
  /** A Material Symbols name. */
  icon: { type: String, default: '' },
  /** The feed dot: `nominal`, `loading`, `stale`, …, with its words. */
  tone: { type: String, default: 'nominal' },
  toneText: { type: String, default: '' },
  items: { type: Array, default: () => [] },
  pageWindow: { type: Object, default: null },
  pageSize: { type: Number, default: LIST_PAGE_SIZE },
  /** An item's key, unique in `items`. */
  itemKey: { type: Function, default: (item) => item.id },
  /** The items in list order; their own order when not given. */
  sort: { type: Function, default: null },
  /** Which items show (a search); every one when not given. */
  filter: { type: Function, default: null },
  /** What the filter matches; a change starts the list at page one. */
  query: { type: String, default: '' },
  /** An item's group for the bar; no bar when not given. */
  groupBy: { type: Function, default: null },
  /** Which listed items belong to the headline count and breakdown. */
  summaryFilter: { type: Function, default: null },
  /** Let this roster fold away its filters, rows and pager. */
  collapsible: Boolean,
  /** Keep matching rows open during search. */
  forceOpen: Boolean,
  /** The key of the item whose detail shows, or null for the list. */
  selected: { type: [String, Number], default: null },
  /** An item whose detail stays mounted, hidden, while the list shows (a camera's enlarged view outlives Inspect's overview). */
  heldKey: { type: [String, Number], default: null },
  /** `ready`, or `loading`, `empty` or `failed` with nothing to list. */
  state: { type: String, default: 'ready' },
  /** Each row a button; false for rows that hold controls of their own,
   * which get `select` in the row slot instead. */
  rowButton: { type: Boolean, default: true },
  /** Close the detail from the header in place of its total. */
  headerClose: Boolean,
  /** The detail supplies its own Close control using the slot callback. */
  detailClose: Boolean,
  /** A selected camera can move outside the current radius. */
  allowUnlisted: Boolean,
  /** Accessible return-to-list label. */
  backTitle: { type: String, default: '' },
  /** A line under the head: what the count is of (Cameras: "In view · 7,350 loaded"). */
  scopeText: { type: String, default: '' },
  /** A caller-supplied revision opts into holding row order after a pick. */
  returnRevision: { type: [Number, String], default: null },
});
const emit = defineEmits([
  'select',
  'back',
  'order',
  'row-pointer',
  'row-focus',
  'row-blur',
]);

const headId = computed(() => `context-list-card-${props.id}`);
const memory = listCardMemory(props.id, props.pageSize);
// A folded card with no matching rows has no toggle, so it opens to keep its
// filters reachable; the stored fold comes back with the rows.
const rowsOpen = computed(
  () =>
    !props.collapsible ||
    props.forceOpen ||
    (memory.open ?? true) ||
    (['ready', 'empty'].includes(presentationState.value) &&
      !order.value.length),
);
// Working inside a card opened by its empty filter keeps it open when rows return.
function keepSelfOpened(event) {
  if (
    memory.open !== false ||
    props.forceOpen ||
    order.value.length ||
    !rowsOpen.value
  )
    return;
  if (event.target?.closest?.('.context-list-card__head')) return;
  memory.open = true;
}
function toggleRows() {
  memory.open = !rowsOpen.value;
}

const shown = computed(() =>
  props.filter ? props.items.filter((item) => props.filter(item)) : props.items,
);
// Keep positions by key so a refresh can still update or remove its rows.
const returnOrder = shallowRef(null);
const orderedItems = computed(() => {
  const sorted = props.sort ? props.sort(shown.value) : shown.value;
  const remembered = returnOrder.value?.positions;
  if (!remembered) return sorted;
  const position = (item) =>
    remembered.get(props.itemKey(item)) ?? remembered.size;
  return [...sorted].sort((a, b) => position(a) - position(b));
});
function releaseOrder() {
  if (!returnOrder.value) return;
  returnOrder.value = null;
}
watch(
  [() => props.query, () => props.returnRevision],
  ([query], [previous]) => {
    releaseOrder();
    if (query !== previous) memory.page = 0;
  },
);

const summaryItems = computed(() =>
  props.summaryFilter
    ? orderedItems.value.filter(props.summaryFilter)
    : orderedItems.value,
);
const providerGroups = computed(() => {
  if (!props.groupBy && !props.pageWindow?.groups) return [];
  const parts =
    props.pageWindow?.groups ?? groupSplit(summaryItems.value, props.groupBy);
  const other = t('Other');
  const aggregate = parts.some((part) => !part.other && part.label === other)
    ? t('Remaining groups')
    : other;
  return parts.map((part, index) => ({
    ...part,
    key: part.other ? 'aggregate' : `group:${part.label}`,
    label: part.other ? aggregate : part.label,
    tone: part.other ? 4 : index,
  }));
});

const pageView = computed(() => {
  const { pageWindow, state } = props;
  const order = orderedItems.value;
  const total = pageWindow?.total ?? order.length;
  const size = memory.size;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(memory.page, pages - 1);
  const first = page * size;
  return {
    state,
    hasItems: props.items.length > 0,
    order,
    rows: pageWindow ? order : order.slice(first, first + size),
    groups: state === 'ready' ? providerGroups.value : [],
    total,
    size,
    pages,
    page,
    first,
  };
});
const order = computed(() => pageView.value.order);
watch(
  () => order.value.map((item) => props.itemKey(item)),
  (keys, before) => {
    if (!before || keys.join('\u0000') !== before.join('\u0000'))
      emit('order', keys);
  },
  { immediate: true },
);
const total = computed(() => pageView.value.total);
const headlineTotal = computed(() =>
  props.summaryFilter ? summaryItems.value.length : total.value,
);
const first = computed(() => pageView.value.first);
const rows = computed(() => pageView.value.rows);
const groups = computed(() => pageView.value.groups);
const presentationState = computed(() => pageView.value.state);
const atStart = computed(() => pageView.value.page === 0);
const atEnd = computed(() => pageView.value.page === pageView.value.pages - 1);
// Paged: more than the smallest page holds, so the range is a control.
const paged = computed(() => total.value > pageView.value.size);
const rangeText = computed(() =>
  t('{from}–{to} of {total}', {
    from: formatNumber(first.value + 1),
    to: formatNumber(Math.min(first.value + pageView.value.size, total.value)),
    total: formatNumber(total.value),
  }),
);
// At either end its button stays focusable (aria-disabled), so a key held
// on Next never drops focus to the page.
function turn(step) {
  if (step < 0 ? atStart.value : atEnd.value) return;
  const nextPage = pageView.value.page + step;
  releaseOrder();
  memory.page = nextPage;
}

const selectedItem = computed(() =>
  props.selected === null
    ? null
    : (props.items.find((item) => props.itemKey(item) === props.selected) ??
      null),
);
const detailShown = computed(
  () =>
    Boolean(selectedItem.value) ||
    (props.allowUnlisted && props.selected !== null),
);
// The page's rows as shown: none behind a detail, a closed list or a state.
const pageRows = computed(() =>
  !detailShown.value && rowsOpen.value && presentationState.value === 'ready'
    ? rows.value
    : [],
);
// Folded or not and the page shown, for a caller that reports what the card shows.
const shownPage = computed(() => ({
  folded: !rowsOpen.value,
  page: pageView.value.page,
  pages: pageView.value.pages,
}));
defineExpose({ visiblePageRows: pageRows, shownPage });
const detailMounted = computed(
  () => detailShown.value || props.heldKey !== null,
);
// A pick or Back made with the card's own controls moves focus with it,
// also when the click left focus on the page (Safari does not focus a
// clicked button). One made elsewhere (the globe, voice, a walk from the
// layer row) leaves focus where it is.
// The flag is set before the emit, as a listener may render at once, and
// cleared after the flush the emit queued, once the focus watcher has read it.
let actedHere = false;
function actHere(act) {
  actedHere = true;
  act();
  void nextTick(() => {
    actedHere = false;
  });
}
function select(item, event) {
  if (props.returnRevision !== null) {
    returnOrder.value = {
      positions: new Map(
        order.value.map((row, index) => [props.itemKey(row), index]),
      ),
      key: props.itemKey(item),
      index: rows.value.indexOf(item),
    };
  }
  actHere(() => emit('select', item, event));
}
function back() {
  actHere(() => emit('back'));
}
function onDetailKey(event) {
  if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing)
    return;
  // On a phone, Esc (back) closes the sheet first, as for every card; the
  // detail is still open when the sheet comes back.
  if (globalThis.document?.body?.classList.contains('mobile-shell')) return;
  event.preventDefault();
  back();
}

// Row events for a caller's preview: the pointer on a row (once more on the
// first movement after the rows change, as a refresh resets a preview), and
// keyboard focus.
const root = ref(null);
const itemOf = (element) => {
  const key = element?.closest?.('[data-list-key]')?.dataset.listKey;
  return key === undefined || !root.value?.contains(element)
    ? null
    : (rows.value.find((item) => String(props.itemKey(item)) === key) ?? null);
};
let pointerStale = false;
function pointerEnter(item) {
  pointerStale = false;
  emit('row-pointer', item);
}
function pointerMove(item) {
  if (!pointerStale) return;
  pointerStale = false;
  emit('row-pointer', item);
}

// The open item's page is the list's page: a walk to the next item (Next or
// Previous on its layer row) or an item opened elsewhere moves the page with
// it, and Back lands on that item's row. An item the list does not show
// (filtered out, or not listed) leaves the page where it is.
watch(
  () => (detailShown.value ? props.selected : null),
  (key, before) => {
    const open = key ?? before;
    if (open === null || open === undefined) return;
    const index = orderedItems.value.findIndex(
      (item) => String(props.itemKey(item)) === String(open),
    );
    if (index < 0) return;
    memory.page = Math.floor(index / memory.size);
    if (returnOrder.value) {
      returnOrder.value.key = open;
      returnOrder.value.index = index % memory.size;
    }
  },
  { immediate: true },
);

// Focus is never sent back to the page. Opening a detail moves it onto
// Back and Back moves it onto the item's row (else the heading), when focus
// was in the card or its own control was used. A focused row that the rows
// leave (or move) hands it to the same item's row, else the row now in its
// place, else the pager or the heading; any other control that goes hands
// it to the last row. A card leaving the page hands it to the panel's body.
const scrollerOf = () => root.value?.closest('[data-rail-scroller]') ?? null;
const focusInCard = () => {
  const active = globalThis.document?.activeElement;
  return actedHere || Boolean(active && root.value?.contains(active));
};
const rowOf = (key) =>
  [...(root.value?.querySelectorAll('[data-list-key]') ?? [])].find(
    (button) => button.dataset.listKey === String(key),
  );
const rowFocusTarget = (row) =>
  row?.querySelector('[data-list-primary]') ?? row;
watch(
  () => (detailShown.value ? props.selected : null),
  async (key, before) => {
    if (!focusInCard()) return;
    await nextTick();
    const returned = returnOrder.value;
    const buttons = root.value?.querySelectorAll('[data-list-key]');
    const rowIndex = returned?.index ?? -1;
    const neighbor =
      rowIndex >= 0 && buttons?.length
        ? buttons[Math.min(rowIndex, buttons.length - 1)]
        : null;
    const target =
      key !== null
        ? root.value?.querySelector('[data-list-back]')
        : (rowFocusTarget(
            rowOf(before) ??
              (returned ? rowOf(returned.key) : null) ??
              neighbor,
          ) ?? root.value?.querySelector(`#${headId.value}`));
    // Focus without the browser's own scroll, then only as far as it takes
    // to bring the control into view in its scroller.
    target?.focus({ preventScroll: true });
    target?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
  },
);
let held = null;
onBeforeUpdate(() => {
  const active = globalThis.document?.activeElement;
  if (!active || !root.value?.contains(active)) {
    held = null;
    return;
  }
  const row = active.closest('[data-list-key]');
  held = {
    key: row?.dataset.listKey ?? null,
    index: row ? Number(row.dataset.listIndex) : Infinity,
  };
});
onUpdated(() => {
  pointerStale = true;
  const was = held;
  held = null;
  if (!was) return;
  const active = globalThis.document?.activeElement;
  if (active && active !== globalThis.document.body) return;
  const card = root.value;
  const buttons = [...(card?.querySelectorAll('[data-list-key]') ?? [])];
  const row =
    (was.key !== null &&
      buttons.find((button) => button.dataset.listKey === was.key)) ||
    buttons[Math.min(was.index, buttons.length - 1)];
  const next =
    rowFocusTarget(row) ||
    card?.querySelector('.context-list-card__pager button') ||
    card?.querySelector(`#${headId.value}`);
  next?.focus({ preventScroll: true });
});
onMounted(() => {
  root.value.addEventListener('pointerdown', keepSelfOpened);
  root.value.addEventListener('focusin', keepSelfOpened);
});
onBeforeUnmount(() => {
  root.value.removeEventListener('pointerdown', keepSelfOpened);
  root.value.removeEventListener('focusin', keepSelfOpened);
  const active = globalThis.document?.activeElement;
  if (!active || !root.value?.contains(active)) return;
  const scroller = scrollerOf();
  void nextTick(() => {
    const now = globalThis.document?.activeElement;
    if (scroller?.isConnected && (!now || now === globalThis.document.body))
      scroller.focus({ preventScroll: true });
  });
});
</script>

<template>
  <section
    ref="root"
    class="view-context__block nearby-lists context-list-card"
    :data-list-card="id"
    :aria-labelledby="headId"
  >
    <h4
      :id="headId"
      class="view-context__block-head context-list-card__head"
      tabindex="-1"
    >
      <i
        class="view-context__dot"
        :class="`view-context__dot--${tone}`"
        :role="toneText ? 'img' : undefined"
        :aria-hidden="toneText ? undefined : true"
        :aria-label="toneText || undefined"
        :title="toneText || undefined"
      ></i>
      <UiIcon
        v-if="icon"
        class="entity-mark entity-mark--glyph"
        :name="icon"
        :size="null"
      />
      <span class="view-context__block-name">{{ title }}</span>
      <UiCloseButton
        v-if="headerClose && detailShown"
        class="context-list-card__close"
        data-list-back
        data-owns-escape
        :label="backTitle || t('Close card')"
        :title="backTitle || t('Close card')"
        @keydown="onDetailKey"
        @click="back"
      />
      <strong
        v-else-if="
          presentationState === 'ready' && !(detailClose && detailShown)
        "
        >{{ formatNumber(headlineTotal) }}</strong
      >
      <UiButton
        v-if="
          collapsible &&
          !forceOpen &&
          !detailShown &&
          presentationState === 'ready' &&
          order.length
        "
        class="layer-card__toggle"
        :aria-expanded="String(rowsOpen)"
        :label="
          rowsOpen
            ? t('Hide {layer} rows', { layer: title })
            : t('Show {layer} rows', { layer: title })
        "
        @click="toggleRows"
        ><UiIcon name="chevron_right" :size="null"
      /></UiButton>
    </h4>
    <p
      v-if="scopeText && !detailShown && presentationState === 'ready'"
      class="view-context__tile-age context-list-card__scope"
      data-list-scope
    >
      {{ scopeText }}
    </p>
    <!-- The detail in the list's place: Esc here is the card's (Back). -->
    <div
      v-if="detailMounted"
      v-show="detailShown"
      class="context-list-card__detail"
      data-owns-escape
      @keydown="onDetailKey"
    >
      <UiButton
        v-if="!headerClose && !detailClose"
        class="context-list-card__back"
        data-list-back
        :title="backTitle || undefined"
        @click="back"
        ><span aria-hidden="true">‹</span> {{ t('Back') }}</UiButton
      >
      <slot name="detail" :item="selectedItem" :close="back" />
    </div>
    <template v-if="!detailShown">
      <slot v-if="rowsOpen" name="filter" :page-items="pageRows" />
      <p
        v-if="presentationState === 'loading'"
        class="context-list-card__state"
      >
        <slot name="loading">{{ t('Loading') }}</slot>
      </p>
      <p
        v-else-if="presentationState === 'failed'"
        class="context-list-card__state"
      >
        <slot name="failed">{{ t('Unavailable') }}</slot>
      </p>
      <div
        v-else-if="presentationState === 'empty' || !pageView.hasItems"
        class="context-list-card__state"
      >
        <slot name="empty" />
      </div>
      <p v-else-if="!order.length" class="context-list-card__state">
        <slot name="no-matches" />
      </p>
      <template v-else>
        <template v-if="groups.length">
          <!-- What the count is made of; its legend says it in words. -->
          <div class="view-context__bar" aria-hidden="true">
            <span
              v-for="part in groups"
              :key="part.key"
              :data-tone="part.tone"
              :style="{ flexGrow: part.share }"
            ></span>
          </div>
          <p class="view-context__bar-key">
            <span v-for="part in groups" :key="part.key" :data-tone="part.tone"
              >{{ part.label }} {{ formatNumber(part.count) }}</span
            >
          </p>
        </template>
        <div v-if="rowsOpen" class="nearby-lists__layer">
          <ul>
            <li v-for="(item, index) in pageRows" :key="itemKey(item)">
              <div
                v-if="!rowButton"
                class="context-list-card__row"
                :data-list-key="itemKey(item)"
                :data-list-index="index"
                tabindex="-1"
              >
                <slot
                  name="row"
                  :item="item"
                  :index="first + index"
                  :select="() => select(item)"
                />
              </div>
              <UiButton
                v-else
                :data-list-key="itemKey(item)"
                :data-list-index="index"
                @click="select(item, $event)"
                @mouseenter="pointerEnter(item)"
                @mousemove="pointerMove(item)"
                @mouseleave="emit('row-pointer', null)"
                @focus="emit('row-focus', item)"
                @blur="emit('row-blur', itemOf($event.relatedTarget))"
              >
                <slot name="row" :item="item" :index="first + index" />
              </UiButton>
            </li>
          </ul>
          <!-- Previous, where the page is, Next: carets only. -->
          <nav
            class="context-list-card__pager"
            :class="{ 'context-list-card__pager--paged': paged }"
            :aria-label="t('Pages')"
          >
            <UiButton
              v-if="paged"
              class="context-list-card__page-button"
              data-list-previous
              :label="t('Previous')"
              :aria-disabled="String(atStart)"
              @click="turn(-1)"
              ><UiIcon name="chevron_left" :size="null"
            /></UiButton>
            <span class="context-list-card__range" data-list-range>{{
              rangeText
            }}</span>
            <UiButton
              v-if="paged"
              class="context-list-card__page-button"
              data-list-next
              :label="t('Next')"
              :aria-disabled="String(atEnd)"
              @click="turn(1)"
              ><UiIcon name="chevron_right" :size="null"
            /></UiButton>
          </nav>
        </div>
      </template>
      <slot v-if="rowsOpen" name="footer" />
    </template>
  </section>
</template>

```

### src/ui/kit/UiBadge.vue

```vue
<script setup>
// Core's read-only badge, with a `tone` and the kit's classes. `ui-badge`
// wears Core's badge (status-badge.css) beside Core's `gev-status-badge`
// class; callers add its density variants (`gev-status-badge--box`,
// `--plain`) and the feature classes that colour it. The tone classes carry
// no style yet. Not mirrored yet: pulse, busy, the tone glyphs and the
// clipped title.
defineProps({
  tone: { type: String, default: 'neutral' },
});
</script>

<template>
  <span class="ui-badge gev-status-badge" :class="`ui-badge--${tone}`"
    ><slot
  /></span>
</template>

```

### src/ui/kit/UiButton.vue

```vue
<script setup>
import { computed } from 'vue';
import { vClassToggle } from '../rail/classToggle.js';

// Core's button and its attribute contract: the button is always the root,
// attributes passed in win over its own (a `title` replaces the label's), and
// `pressed` renders aria-pressed only when it is passed. The variant picks
// the look:
// - `ghost` (the default) carries no style; the caller's classes style it.
// - `action` wears Core's action surface (action-button.css), with
//   `tone="danger"` for a red hover and `size="compact"` for the smaller
//   shot-row footprint.
// - `primary` is that surface with the accent emphasis of a group's one main
//   action (action-button.css).
// - `icon` is the 22px square glyph button of a panel's collapse toggle
//   (controls.css).
// A pressed action, primary or icon button looks as a hovered regular one
// does (a compact action's quieter hover is for an unpressed button); a
// disabled one dims and ignores hover and press. `size` styles the action
// variant only. Each
// resting rule selects one kit class, so a feature class loaded later still
// wins. Core adds `pressedClass`, its class on a pressed button (most
// toggles use `active`). The pressed classes toggle through `classList`, so
// classes other code adds to the button (a voice highlight) survive a press.
// Not mirrored yet: icon, loading, disabledReason and the missing-label
// warning.
defineOptions({ inheritAttrs: false });

const props = defineProps({
  variant: {
    type: String,
    default: 'ghost',
    validator: (value) =>
      ['ghost', 'action', 'primary', 'icon'].includes(value),
  },
  /** `accent`, or `danger` for an action that destroys or stops. */
  tone: {
    type: String,
    default: 'accent',
    validator: (value) => ['accent', 'danger'].includes(value),
  },
  /** `compact` for an action's smaller footprint. */
  size: {
    type: String,
    default: 'regular',
    validator: (value) => ['regular', 'compact'].includes(value),
  },
  /** The accessible name (aria-label) and, with nativeTitle, the tip. */
  label: { type: String, default: undefined },
  pressed: { type: Boolean, default: undefined },
  /** Core's class on the button while it is pressed. */
  pressedClass: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  type: { type: String, default: 'button' },
  /** The id of the form a submit button belongs to, where it sits outside it. */
  form: { type: String, default: undefined },
  nativeTitle: { type: Boolean, default: true },
});
const emit = defineEmits(['click']);

// A pressedClass that changes keeps its old name, switched off, so the class
// leaves the button with it.
const pressedClasses = computed((previous) => {
  const on = Boolean(props.pressed);
  const classes = { 'ui-button--pressed': on };
  for (const name of Object.keys(previous || {}))
    if (name !== 'ui-button--pressed') classes[name] = false;
  if (props.pressedClass) classes[props.pressedClass] = on;
  return classes;
});
// Server-rendered markup carries the pressed classes in its class attribute.
const vPressedClasses = {
  ...vClassToggle,
  getSSRProps: ({ value }) => ({
    class: Object.keys(value).filter((name) => value[name]),
  }),
};
</script>

<template>
  <button
    :type="props.type"
    :form="props.form"
    class="ui-button ui-focus"
    :class="[
      `ui-button--${props.variant}`,
      `ui-button--${props.tone}`,
      { 'ui-button--compact': props.size === 'compact' },
    ]"
    :aria-label="props.label"
    :title="props.nativeTitle ? props.label : undefined"
    :aria-pressed="
      props.pressed === undefined ? undefined : props.pressed ? 'true' : 'false'
    "
    :disabled="props.disabled"
    v-bind="$attrs"
    v-pressed-classes="pressedClasses"
    @click="emit('click', $event)"
  >
    <slot />
  </button>
</template>

```

### src/ui/kit/UiCheckbox.vue

```vue
<script setup>
import { nextTick, ref } from 'vue';

// Core's checkbox: a `<label>` wrapping a native `<input type="checkbox">`
// and the default slot, which names it. The box comes first, or after the
// slot with `trailing`. Attributes and classes pass through to the label, so
// each site keeps its feature class and tip; the input takes `inputId` and
// `inputAttrs` (other attributes it needs, such as aria-describedby or a
// data hook). With v-model the box shows `modelValue` and a change emits the
// checked state; `change` is emitted with the event too. Without a
// modelValue the box is the browser's own and keeps whatever is ticked.
// `restore` puts the box back to `modelValue` after a change its owner did
// not take, so a refused preference shows the applied value again. The kit
// classes `ui-checkbox` and `ui-checkbox__input` (checkbox.css) are the
// label's centred flex row and the box, which keeps each skin's look.
const props = defineProps({
  modelValue: { type: Boolean, default: undefined },
  inputId: { type: String, default: undefined },
  inputAttrs: { type: Object, default: undefined },
  trailing: { type: Boolean, default: false },
  restore: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue', 'change']);
const input = ref(null);

function onChange(event) {
  emit('update:modelValue', event.target.checked);
  emit('change', event);
  if (!props.restore) return;
  // The owner has answered once the update it caused has rendered.
  nextTick(() => {
    const box = input.value;
    if (
      box &&
      props.modelValue !== undefined &&
      box.checked !== props.modelValue
    )
      box.checked = props.modelValue;
  });
}
</script>

<template>
  <label class="ui-checkbox">
    <slot v-if="props.trailing" />
    <input
      ref="input"
      type="checkbox"
      :id="props.inputId"
      class="ui-checkbox__input"
      v-bind="props.inputAttrs"
      :checked="props.modelValue"
      @change="onChange"
    />
    <slot v-if="!props.trailing" />
  </label>
</template>

```

### src/ui/kit/UiChip.vue

```vue
<script setup>
// Core's chip: a label that says what something is, never a control. It
// wears Core's read-only chip (chip.css: a pill of small uppercase mono
// text), and `selected` its accent; feature classes the caller passes
// restyle it. A chip that presses is a UiButton with pressedClass.
defineProps({
  selected: { type: Boolean, default: false },
  mono: { type: Boolean, default: false },
});
</script>

<template>
  <span
    class="ui-chip"
    :class="{ 'ui-chip--selected': selected, 'ui-mono': mono }"
  >
    <slot />
  </span>
</template>

```

### src/ui/kit/UiCloseButton.vue

```vue
<script setup>
import UiButton from './UiButton.vue';
import UiIcon from './UiIcon.vue';

// Core's close, dismiss and clear button: a UiButton with a fixed glyph and
// a required accessible name. `glyph` is `times` (the × character) or `icon`
// (the Material `close` symbol, sized by the caller's stylesheet). Attributes
// and classes pass through to the button, so each site keeps its id, its
// feature class and its look; a `title` passed in is its tip, and without
// one it has none. The kit class `ui-close-button` (close-button.css) is
// Core's common look, a bare glyph: no padding, border or background of its
// own, and a pointer. Its rule selects one class and loads before the
// feature stylesheets, so a feature rule still sets the size, colour, hover
// and any surface. `bare` leaves the kit look off, for a button whose own
// skin sets its padding and border.
const props = defineProps({
  /** The accessible name (aria-label). */
  label: { type: String, required: true },
  glyph: {
    type: String,
    default: 'times',
    validator: (value) => ['times', 'icon'].includes(value),
  },
  bare: { type: Boolean, default: false },
});
const emit = defineEmits(['click']);
</script>

<template>
  <UiButton
    :class="{ 'ui-close-button': !props.bare }"
    :label="props.label"
    :native-title="false"
    @click="emit('click', $event)"
    ><UiIcon v-if="props.glyph === 'icon'" name="close" :size="null" /><template
      v-else
      >×</template
    ></UiButton
  >
</template>

```

### src/ui/kit/UiDialog.vue

```vue
<script setup>
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from 'vue';

// Core's modal dialog: a native `<dialog>` the owner opens and closes with
// `open`. True opens it with showModal() (once mounted, so a dialog mounted
// open opens straight away), false closes it, and unmounting closes it.
// Each change is applied after the content has rendered and is then emitted
// (`opened`, `closed`), so the owner can move focus into the content it
// shows or back to the control that opened it. Escape's `cancel` is
// prevented and emitted as `dismiss`, so the owner decides; with
// `backdropDismiss`, a click on the backdrop (the dialog element itself,
// outside its content) is a `dismiss` too. When the browser closes the
// dialog on its own while `open` is still true (an Escape it does not let
// the page cancel), `browserClose` tells the owner. A DOM without
// showModal() (a test's) leaves the dialog closed rather than failing.
// Attributes, classes, styles and listeners pass through to the dialog; the
// content is the default slot. `element` is the dialog element.
const props = defineProps({
  open: { type: Boolean, default: false },
  backdropDismiss: { type: Boolean, default: false },
});
const emit = defineEmits(['dismiss', 'browserClose', 'opened', 'closed']);
const element = useTemplateRef('element');
let unmounting = false;

function show() {
  const dialog = element.value;
  if (!dialog) return;
  if (!dialog.open) dialog.showModal?.();
  emit('opened');
}

onMounted(() => {
  if (props.open) show();
});
watch(
  () => props.open,
  (open) => {
    if (open) return show();
    const dialog = element.value;
    if (!dialog) return;
    // The browser may already have closed it.
    if (dialog.open) dialog.close();
    emit('closed');
  },
  { flush: 'post' },
);
onBeforeUnmount(() => {
  unmounting = true;
  if (element.value?.open) element.value.close();
});

function onCancel(event) {
  event.preventDefault();
  emit('dismiss');
}
// The browser queues its close event, so one from an earlier close can land
// after the dialog has been opened again; only a dialog still shut reports it.
function onClose() {
  if (!unmounting && props.open && !element.value?.open) emit('browserClose');
}
function onClick(event) {
  if (props.backdropDismiss && event.target === event.currentTarget)
    emit('dismiss');
}

defineExpose({ element });
</script>

<template>
  <dialog ref="element" @cancel="onCancel" @close="onClose" @click="onClick">
    <slot />
  </dialog>
</template>

```

### src/ui/kit/UiEmpty.vue

```vue
<script setup>
// Core's empty state, with a `title` and `hint`. Core's empty states are one
// line, so the title is the text itself rather than a bold heading; a hint
// follows it on a line of its own. It wears Core's empty line
// (empty-state.css: dim 10px mono text); feature classes the caller passes
// restyle it. Not mirrored yet: icon.
defineProps({
  title: { type: String, required: true },
  hint: { type: String, default: undefined },
});
</script>

<template>
  <div class="ui-empty">
    {{ title }}<span v-if="hint" class="ui-empty__hint">{{ hint }}</span>
  </div>
</template>

```

### src/ui/kit/UiIcon.vue

```vue
<script setup>
/**
 * A Material Symbols glyph; the name must be in index.html's `icon_names`.
 * `size` is its font size in pixels; null leaves the size to the stylesheet.
 */
defineProps({
  name: { type: String, required: true },
  size: { type: Number, default: 18 },
});
</script>

<template>
  <span
    class="ui-icon material-symbols-outlined"
    :style="size == null ? undefined : { fontSize: `${size}px` }"
    aria-hidden="true"
    >{{ name }}</span
  >
</template>

```

### src/ui/kit/UiPanel.vue

```vue
<script setup>
import { vClassToggle } from '../rail/classToggle.js';
import UiPanelEdge from './UiPanelEdge.vue';
import UiPanelToggle from './UiPanelToggle.vue';

// Core's panel, with a name, title, slots and v-model:collapsed. It draws Core's panel markup
// (glow, inner, a header with the title, badges, divider, actions and the
// collapse button, then the body) and keeps Core's classes beside the kit's.
// `collapsed` does not hide the body: the root's classes
// stay as rendered, and whatever owns the panel's state writes its
// `collapsed` class at once (PanelChrome, through vPanelState), because the
// rails measure a panel in the task that opens it. `collapsed` drives the
// button and the kit's `ui-panel--collapsed`, toggled without a re-render.
// There is no Close: Core's panels collapse.
const props = defineProps({
  /** The root's id, its inner's class (`{id}-inner`) and the button's target. */
  id: { type: String, required: true },
  /** The heading, already translated; also the button's "Expand {name}". */
  title: { type: String, required: true },
  /** The heading's tip. */
  hint: { type: String, default: undefined },
  tag: { type: String, default: 'div' },
  collapsible: { type: Boolean, default: false },
  collapsed: { type: Boolean, default: false },
  /** A right-rail panel opens and closes sideways: ◀ / ▶, not + / −. */
  sideways: { type: Boolean, default: false },
  /** Words that replace "Expand/Collapse {title}" on the button. */
  toggleWords: { type: Object, default: null },
  glow: { type: Boolean, default: true },
  /** The inner scrolls with Core's scroll bar. */
  scroll: { type: Boolean, default: false },
  /** The inner is a scroller the right rail keeps in view. */
  railScroller: { type: Boolean, default: false },
});
const emit = defineEmits(['update:collapsed']);
</script>

<template>
  <component
    :is="props.tag"
    :id="props.id"
    v-class-toggle="{
      'ui-panel--collapsed': props.collapsible && props.collapsed,
    }"
    class="ui-panel panel-collapsible"
  >
    <div v-if="props.glow" class="panel-glow"></div>
    <div
      :class="[`${props.id}-inner`, { 'ui-scroll': props.scroll }]"
      :data-rail-scroller="props.railScroller ? '' : undefined"
    >
      <div class="ui-panel__head panel-header">
        <slot name="title">
          <span class="ui-panel__title panel-title" :title="props.hint">{{
            props.title
          }}</span>
        </slot>
        <slot name="badge" />
        <span class="panel-divider"></span>
        <slot name="actions" />
        <UiPanelEdge v-if="props.collapsible" />
        <UiPanelToggle
          v-if="props.collapsible"
          :target="props.id"
          :name="props.title"
          :collapsed="props.collapsed"
          :sideways="props.sideways"
          :words="props.toggleWords"
          @update:collapsed="emit('update:collapsed', $event)"
        />
      </div>
      <slot />
    </div>
  </component>
</template>

```

### src/ui/kit/UiPanelEdge.vue

```vue
<script setup>
import { computed, onMounted, ref } from 'vue';
import { t } from '../../i18n/index.js';
import { panelEdge, panelSide, togglePanelEdge } from '../panelEdge.js';

// A panel header's edge switch: it slides this side's panels over their rail
// to the screen edge, and back. The side comes from the column the panel is in.
const button = ref(null);
const side = ref('left');
const on = computed(() => panelEdge.value[side.value]);
function toggle() {
  side.value = panelSide(button.value);
  togglePanelEdge(side.value);
}
function sync() {
  side.value = panelSide(button.value);
}
// The layout moves some panels to the right column after they mount, so the
// side is read again once that has happened.
onMounted(() => {
  sync();
  globalThis.requestAnimationFrame?.(sync);
});
const icon = computed(() =>
  side.value === 'right' ? 'align_horizontal_right' : 'align_horizontal_left',
);
const label = computed(() =>
  on.value
    ? t('Move panels back beside the rail')
    : t('Move panels over the rail, to the edge'),
);
</script>

<template>
  <button
    ref="button"
    type="button"
    class="ui-panel-edge panel-edge-btn"
    :aria-pressed="String(on)"
    :aria-label="label"
    :title="label"
    @pointerenter="sync"
    @focus="sync"
    @click="toggle"
  >
    <span class="material-symbols-outlined" aria-hidden="true">{{ icon }}</span>
  </button>
</template>

```

### src/ui/kit/UiPanelToggle.vue

```vue
<script setup>
import { computed } from 'vue';
import { msg, t } from '../../i18n/index.js';
import UiButton from './UiButton.vue';

// A panel's collapse button, internal to the kit: UiPanel draws it, and so
// does PanelCollapseButton for the panels not built on UiPanel. Its glyph and
// words follow `collapsed`; a click asks for the other state.
const props = defineProps({
  /** The panel's id, which PanelChrome finds the button by. */
  target: { type: String, required: true },
  /** The panel's name in "Expand {name}", already translated; "panel" when unset. */
  name: { type: String, default: null },
  collapsed: { type: Boolean, required: true },
  /** A right-rail panel opens and closes sideways: ◀ / ▶, not + / −. */
  sideways: { type: Boolean, default: false },
  /** Words that replace "Expand/Collapse {name}" (Radio's own wording). */
  words: { type: Object, default: null },
});
const emit = defineEmits(['update:collapsed']);

const glyph = computed(() => {
  if (props.sideways) return props.collapsed ? '◀' : '▶';
  return props.collapsed ? '+' : '−';
});
const label = computed(() => {
  if (props.words)
    return props.collapsed
      ? props.words.expandLabel
      : props.words.collapseLabel;
  const key = props.collapsed ? msg('Expand {name}') : msg('Collapse {name}');
  return t(key, { name: props.name ?? t('panel') });
});
const title = computed(() => {
  if (props.words)
    return props.collapsed
      ? props.words.expandTitle
      : props.words.collapseTitle;
  return label.value;
});
</script>

<template>
  <UiButton
    variant="icon"
    class="panel-collapse-btn"
    :data-collapse-target="target"
    :label="label"
    :title="title"
    :aria-expanded="String(!collapsed)"
    @click="emit('update:collapsed', !collapsed)"
    >{{ glyph }}</UiButton
  >
</template>

```

### src/ui/kit/UiRail.vue

```vue
<script setup>
import { computed, onBeforeUnmount, reactive } from 'vue';
import UiIcon from './UiIcon.vue';
import UiTooltip from './UiTooltip.vue';
import { RAIL_PANEL_OPEN_TOOLTIP_DELAY_MS } from './rail.js';

const props = defineProps({
  /** @type {import('vue').PropType<import('./rail.js').UiRailItem[]>} */
  items: { type: Array, required: true },
  /** The selected item's id, or null. */
  active: { type: String, default: null },
  /** `left` or `right`: the screen edge the rail sits on. */
  side: { type: String, required: true },
  /** The nav's accessible name. */
  label: { type: String, required: true },
  /**
   * A panel is open beside the rail: the open item's tip is redundant with the
   * panel's title, and the other tips wait for the pointer to rest.
   */
  panelOpen: { type: Boolean, default: false },
  /**
   * Show each item as a labelled pill while no panel is open, and collapse to
   * icons once one is, making room for the panel.
   */
  collapsible: { type: Boolean, default: false },
});
const emit = defineEmits(['select']);
const expanded = computed(() => props.collapsible && !props.panelOpen);

// A label cut short by the pill's width keeps its tip, so the full name can
// still be read. Each label is measured whenever its box changes size, which
// includes the moment it settles after expanding.
const truncated = reactive(new Set());
const labelIds = new WeakMap();
const labelElements = new Map();
const labelObserver =
  typeof ResizeObserver === 'function'
    ? new ResizeObserver((entries) => {
        for (const { target } of entries) {
          const id = labelIds.get(target);
          if (target.scrollWidth > target.clientWidth) truncated.add(id);
          else truncated.delete(id);
        }
      })
    : null;
function trackLabel(id, element) {
  const previous = labelElements.get(id);
  if (previous === element) return;
  if (previous) {
    labelObserver?.unobserve(previous);
    labelElements.delete(id);
    truncated.delete(id);
  }
  if (!element) return;
  labelElements.set(id, element);
  labelIds.set(element, id);
  labelObserver?.observe(element);
}
onBeforeUnmount(() => labelObserver?.disconnect());
const tipHidden = (item) =>
  (expanded.value && !truncated.has(item.id)) ||
  (props.panelOpen && item.id === props.active);
</script>

<template>
  <nav
    class="ui-rail"
    :class="[
      `ui-rail--${side}`,
      { 'ui-rail--collapsible': collapsible, 'ui-rail--expanded': expanded },
    ]"
    :aria-label="label"
  >
    <template v-for="item in items" :key="item.id">
      <i v-if="item.separatorBefore" class="ui-rail__sep" aria-hidden="true" />
      <UiTooltip
        :text="item.label"
        :side="side === 'left' ? 'right' : 'left'"
        :disabled="tipHidden(item)"
        :delay="panelOpen ? RAIL_PANEL_OPEN_TOOLTIP_DELAY_MS : 0"
      >
        <button
          type="button"
          class="ui-rail__item"
          :class="{ 'ui-rail__item--on': item.id === active }"
          :data-rail-item="item.id"
          :aria-label="item.label"
          :aria-pressed="item.id === active"
          :disabled="item.disabled"
          @click="emit('select', item.id)"
        >
          <UiIcon :name="item.icon" />
          <span
            v-if="collapsible"
            :ref="(element) => trackLabel(item.id, element)"
            class="ui-rail__label"
            aria-hidden="true"
            >{{ item.label }}</span
          >
          <span v-if="item.badge !== undefined" class="ui-rail__badge">{{
            item.badge
          }}</span>
        </button>
      </UiTooltip>
    </template>
  </nav>
</template>

```

### src/ui/kit/UiSearchField.vue

```vue
<script setup>
import { computed, ref } from 'vue';
import UiCloseButton from './UiCloseButton.vue';

// Core's search field: the Material `search` glyph, then an
// `<input type="search">` bound with v-model, and, when `clearLabel` is set,
// a UiCloseButton (the `close` symbol, its label as its tip) shown while
// text is typed, which empties the field and focuses the input again. `tag`
// is the frame: a `div` (give it role="search") or a `label`, which names
// the input by wrapping it. Attributes and classes pass through to the frame,
// so each site keeps its feature class; the input takes `inputId`,
// `inputClass`, `autocomplete` and `spellcheck`, and the clear button
// `clearClass`. Escape, pressed in the input, stops there and is emitted
// with its event, so a caller that also prevents the browser's own Escape
// does so. `focus()` focuses the input. The kit classes `ui-search-field`
// and `ui-search-field__input` (search-field.css) are the frame's flex row
// and the bare input; the browser's own cancel button is left as it is.
const props = defineProps({
  modelValue: { type: String, default: '' },
  /** The input's accessible name (aria-label). */
  label: { type: String, required: true },
  placeholder: { type: String, default: undefined },
  tag: {
    type: String,
    default: 'div',
    validator: (value) => ['div', 'label'].includes(value),
  },
  inputId: { type: String, default: undefined },
  inputClass: { type: String, default: undefined },
  autocomplete: { type: String, default: undefined },
  spellcheck: { type: String, default: undefined },
  /** The clear button's accessible name and tip; none without it. */
  clearLabel: { type: String, default: undefined },
  clearClass: { type: String, default: undefined },
});
const emit = defineEmits(['update:modelValue', 'escape']);
const input = ref(null);
// The input keeps Vue's native v-model, as both fields had.
const text = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value),
});

function focus() {
  input.value?.focus();
}

function clear() {
  emit('update:modelValue', '');
  focus();
}

defineExpose({ focus });
</script>

<template>
  <component :is="props.tag" class="ui-search-field">
    <span class="material-symbols-outlined" aria-hidden="true">search</span>
    <input
      :id="props.inputId"
      ref="input"
      v-model="text"
      type="search"
      class="ui-search-field__input"
      :class="props.inputClass"
      :placeholder="props.placeholder"
      :aria-label="props.label"
      :autocomplete="props.autocomplete"
      :spellcheck="props.spellcheck"
      @keydown.esc.stop="emit('escape', $event)"
    />
    <UiCloseButton
      v-if="props.clearLabel && props.modelValue"
      :class="props.clearClass"
      glyph="icon"
      :label="props.clearLabel"
      :title="props.clearLabel"
      @click="clear"
    />
  </component>
</template>

```

### src/ui/kit/UiSegmented.vue

```vue
<script setup>
import { computed } from 'vue';

// Core's segmented control, with v-model, options, label, stacked and
// disabled. It adds `keyboard`, because its groups keep their own policy: `none`
// (Tab reaches every option and arrows do nothing), `arrows` (a roving tab
// stop that arrows move) or `radio` (arrows plus Home and
// End). Each option may carry `attrs` (an id, data attributes, a tip), and
// Core's classes sit beside the kit's: `gev-segmented`, `gev-segment` and the
// selected option's `activeClass`. The kit's classes wear Core's segmented
// skin (segmented-control.css) as Core's do; `stacked` carries no style yet.
// An option with an `icon` shows the glyph,
// and its label becomes the button's accessible name and tooltip, unless its
// `attrs` carry a tip of their own.
const props = defineProps({
  modelValue: { type: String, default: undefined },
  /** `{value, label, icon?, disabled?, attrs?}`, labels already translated. */
  options: { type: Array, required: true },
  /** The group's accessible name, already translated. */
  label: { type: String, required: true },
  stacked: { type: Boolean, default: false },
  /** The whole group is off: no option is in the tab order or answers. */
  disabled: { type: Boolean, default: false },
  keyboard: {
    type: String,
    default: 'arrows',
    validator: (value) => ['none', 'arrows', 'radio'].includes(value),
  },
  /** Core's class on every option, beside `gev-segment`. */
  itemClass: { type: String, default: undefined },
  /** Core's class on the selected option. */
  activeClass: { type: String, default: 'active' },
});
const emit = defineEmits(['update:modelValue']);
// The option buttons, by index, for focus; not reactive state.
const items = [];

const selectedIndex = computed(() =>
  props.options.findIndex((option) => option.value === props.modelValue),
);
const optionOff = (option) => props.disabled || !!option.disabled;
/** The roving tab stop; with no selection, the first option. */
const tabStop = computed(() =>
  props.disabled ? -1 : Math.max(0, selectedIndex.value),
);
function tabindex(index) {
  if (props.keyboard === 'none') return undefined;
  return index === tabStop.value ? 0 : -1;
}

function choose(index) {
  const option = props.options[index];
  if (!option || optionOff(option)) return;
  emit('update:modelValue', option.value);
}
/**
 * Select the option `delta` away from `from`, wrapping past disabled ones, or
 * `to` an end. A key that lands where it started (Home on the first) only
 * moves focus.
 */
function move({ delta = 0, to = null, from }) {
  const count = props.options.length;
  if (!count || props.disabled) return;
  const enabled = props.options
    .map((option, index) => (option.disabled ? -1 : index))
    .filter((index) => index >= 0);
  if (!enabled.length) return;
  let target;
  if (to === 'first') target = enabled[0];
  else if (to === 'last') target = enabled.at(-1);
  else {
    target = from < 0 ? (delta > 0 ? -1 : count) : from;
    do target = (((target + delta) % count) + count) % count;
    while (props.options[target].disabled);
  }
  if (target !== from) choose(target);
  // Focus moves at once, as a radio group's does; the option is already there.
  items[target]?.focus();
}
const STEPS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
function onKey(event) {
  if (props.keyboard === 'none') return;
  // A radio group moves from the option holding focus, `arrows` from the
  // selection.
  const from =
    props.keyboard === 'radio'
      ? items.indexOf(event.target)
      : selectedIndex.value;
  if (STEPS[event.key]) move({ delta: STEPS[event.key], from });
  else if (props.keyboard === 'radio' && event.key === 'Home')
    move({ to: 'first', from });
  else if (props.keyboard === 'radio' && event.key === 'End')
    move({ to: 'last', from });
  else return;
  event.preventDefault();
}
</script>

<template>
  <div
    role="radiogroup"
    class="ui-segmented gev-segmented"
    :class="{ 'ui-segmented--stacked': props.stacked }"
    :aria-label="props.label"
    :aria-disabled="props.disabled ? 'true' : undefined"
    @keydown="onKey"
  >
    <button
      v-for="(option, index) in props.options"
      :key="option.value"
      v-bind="option.attrs"
      :ref="(el) => (items[index] = el)"
      type="button"
      role="radio"
      class="ui-segmented__item ui-focus gev-segment"
      :class="[
        props.itemClass,
        {
          'ui-segmented__item--on': option.value === props.modelValue,
          [props.activeClass]: option.value === props.modelValue,
        },
      ]"
      :aria-checked="String(option.value === props.modelValue)"
      :aria-label="option.icon ? option.label : undefined"
      :title="option.attrs?.title ?? (option.icon ? option.label : undefined)"
      :disabled="optionOff(option)"
      :tabindex="tabindex(index)"
      @click="choose(index)"
      ><span
        v-if="option.icon"
        class="ui-segmented__icon material-symbols-outlined"
        aria-hidden="true"
        >{{ option.icon }}</span
      ><template v-else>{{ option.label }}</template></button
    >
  </div>
</template>

```

### src/ui/kit/UiSwitch.vue

```vue
<script setup>
import { computed } from 'vue';

// The kit's on/off switch: a `role="switch"` button whose `aria-checked`
// shows the state and whose knob slides across a pill track. The state is
// `modelValue` (v-model) or `checked`, so an owner that applies the change
// itself, as a rail card does through its params, passes `checked` and
// listens for `change`. A click emits `update:modelValue` and `change` with
// the state asked for; the switch keeps showing the prop until its owner
// passes the new one, so a refused change never shows. `label` is the
// accessible name, already translated, which a visible label beside the
// switch repeats. Attributes and classes pass through to the button, so a
// site keeps its data hooks. The kit classes `ui-switch` and
// `ui-switch__knob` (switch.css) draw the track and knob.
const props = defineProps({
  modelValue: { type: Boolean, default: undefined },
  checked: { type: Boolean, default: undefined },
  /** The accessible name, already translated. */
  label: { type: String, required: true },
  disabled: { type: Boolean, default: false },
});
const emit = defineEmits(['update:modelValue', 'change']);

const on = computed(() => Boolean(props.modelValue ?? props.checked));

function toggle() {
  if (props.disabled) return;
  emit('update:modelValue', !on.value);
  emit('change', !on.value);
}
</script>

<template>
  <button
    type="button"
    role="switch"
    class="ui-switch ui-focus"
    :aria-checked="on ? 'true' : 'false'"
    :aria-label="props.label"
    :disabled="props.disabled"
    @click="toggle"
  >
    <i class="ui-switch__knob" aria-hidden="true"></i>
  </button>
</template>

```

### src/ui/kit/UiTooltip.vue

```vue
<script setup>
import { onBeforeUnmount, ref } from 'vue';

const props = defineProps({
  text: { type: String, required: true },
  /** Which side of the trigger the tip opens on. */
  side: { type: String, default: 'right' },
  disabled: { type: Boolean, default: false },
  /** Milliseconds the pointer rests before the tip shows. */
  delay: { type: Number, default: 0 },
});

const open = ref(false);
let timer = null;

function show() {
  if (props.disabled) return;
  clearTimeout(timer);
  if (props.delay > 0)
    timer = setTimeout(() => (open.value = true), props.delay);
  else open.value = true;
}

function hide() {
  clearTimeout(timer);
  timer = null;
  open.value = false;
}

onBeforeUnmount(hide);
</script>

<template>
  <span
    class="ui-tooltip"
    @pointerenter="show"
    @pointerleave="hide"
    @focusin="show"
    @focusout="hide"
  >
    <slot />
    <span
      v-if="open && !disabled"
      class="ui-tooltip__tip"
      :class="`ui-tooltip__tip--${side}`"
      role="tooltip"
      >{{ text }}</span
    >
  </span>
</template>

```
