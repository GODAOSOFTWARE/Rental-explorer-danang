<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue';
import {
  Anchor,
  ArrowUpRight,
  Building2,
  ChevronDown,
  ChevronUp,
  Coffee,
  Compass,
  Cpu,
  Eye,
  Home,
  Hospital,
  KeyRound,
  Landmark,
  Map as MapIcon,
  MapPin,
  Mountain,
  Plane,
  Search,
  ShoppingBag,
  ShoppingCart,
  User,
  Utensils,
  X,
} from 'lucide-vue-next';
import { useAppI18n } from '@frontend/i18n';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { useCurrencyStore } from '@frontend/stores/useCurrencyStore';
import {
  buildOmniSearchCorpus,
  runOmniSearch,
  SEARCH_FILTER_TABS,
  type OmniSearchItem,
  type SearchFilterTabId,
  type SearchIconKind,
  type SearchSectionId,
} from '@frontend/modules/search/omniSearchIndex';
import { omniSearchClasses } from '@frontend/modules/search/omniSearchClasses';

const props = defineProps<{
  open: boolean;
  query: string;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'update:query', value: string): void;
  (e: 'select', item: OmniSearchItem): void;
  (e: 'submitSearch', query: string): void;
}>();

const { lang } = useAppI18n();
const { apartments, building } = useResidenceStore();
const { formatUsd } = useCurrencyStore();

const inputEl = ref<HTMLInputElement | null>(null);
const activeFilter = ref<SearchFilterTabId>('all');
const expandedSections = ref<Record<SearchSectionId, boolean>>({
  apartments: false,
  dining: false,
  shopping: false,
  medical: false,
  places: false,
  pages: false,
});
const activeFlatIndex = ref(0);

const SECTION_PREVIEW_LIMIT = 3;

const localQuery = computed({
  get: () => props.query,
  set: (val: string) => emit('update:query', val),
});

const corpus = computed(() =>
  buildOmniSearchCorpus(apartments.value, building, lang.value, formatUsd),
);

const resultSet = computed(() =>
  runOmniSearch(corpus.value, localQuery.value, activeFilter.value, lang.value),
);

const topResultsTitle = computed(() => {
  if (lang.value === 'en') return 'Top results';
  if (lang.value === 'vi') return 'Kết quả hàng đầu';
  return 'Лучшие совпадения';
});

const placeholderText = computed(() => {
  if (lang.value === 'en') {
    return 'Search apartments, restaurants, cafes, shops, hospitals, landmarks, districts...';
  }
  if (lang.value === 'vi') {
    return 'Tìm căn hộ, nhà hàng, quán cà phê, siêu thị, bệnh viện, danh thắng, quận...';
  }
  return 'Поиск: квартиры, рестораны, кафе, магазины, больницы, достопримечательности, районы...';
});

const searchBtnText = computed(() => (lang.value === 'vi' ? 'Tìm kiếm' : lang.value === 'en' ? 'Search' : 'Поиск'));

function visibleSectionItems(secId: SearchSectionId, items: OmniSearchItem[]): OmniSearchItem[] {
  if (expandedSections.value[secId] || activeFilter.value !== 'all') return items;
  return items.slice(0, SECTION_PREVIEW_LIMIT);
}

function toggleSection(secId: SearchSectionId): void {
  expandedSections.value = {
    ...expandedSections.value,
    [secId]: !expandedSections.value[secId],
  };
}

const flatSelectableItems = computed<Array<{ key: string; item: OmniSearchItem }>>(() => {
  const list: Array<{ key: string; item: OmniSearchItem }> = [];
  for (const item of resultSet.value.topResults) {
    list.push({ key: `top-${item.id}`, item });
  }
  for (const sec of resultSet.value.sections) {
    for (const item of visibleSectionItems(sec.id, sec.items)) {
      list.push({ key: `sec-${sec.id}-${item.id}`, item });
    }
  }
  return list;
});

function flatIndexOf(key: string): number {
  return flatSelectableItems.value.findIndex((entry) => entry.key === key);
}

function selectItem(item: OmniSearchItem): void {
  emit('select', item);
  emit('close');
}

function handleSubmit(): void {
  const picked = flatSelectableItems.value[activeFlatIndex.value]?.item;
  if (picked) {
    selectItem(picked);
    return;
  }
  emit('submitSearch', localQuery.value.trim());
  emit('close');
}

function clearQuery(): void {
  localQuery.value = '';
  activeFilter.value = 'all';
  activeFlatIndex.value = 0;
  nextTick(() => inputEl.value?.focus());
}

function iconComponent(kind: SearchIconKind) {
  switch (kind) {
    case 'apartment':
      return Home;
    case 'building':
      return Building2;
    case 'restaurant':
      return Utensils;
    case 'cafe':
      return Coffee;
    case 'supermarket':
      return ShoppingCart;
    case 'shop':
      return ShoppingBag;
    case 'hospital':
      return Hospital;
    case 'landmark':
      return Landmark;
    case 'mountain':
      return Mountain;
    case 'port':
      return Anchor;
    case 'airport':
      return Plane;
    case 'district':
      return MapPin;
    case 'map':
      return MapIcon;
    case 'fps':
      return Eye;
    case 'checkin':
      return KeyRound;
    case 'account':
      return User;
    case 'admin':
      return Cpu;
    default:
      return Compass;
  }
}

function iconAccentClass(kind: SearchIconKind): string {
  switch (kind) {
    case 'apartment':
    case 'building':
      return 'text-[#E5C169]';
    case 'restaurant':
      return 'text-orange-400';
    case 'cafe':
      return 'text-amber-300';
    case 'supermarket':
    case 'shop':
      return 'text-sky-400';
    case 'hospital':
      return 'text-rose-400';
    case 'mountain':
      return 'text-emerald-400';
    case 'port':
      return 'text-cyan-300';
    case 'airport':
      return 'text-indigo-300';
    case 'landmark':
    case 'district':
      return 'text-[#8AB4F8]';
    default:
      return 'text-zinc-200';
  }
}

function onKeyDown(e: KeyboardEvent): void {
  if (!props.open) return;
  if (e.key === 'Escape') {
    e.preventDefault();
    emit('close');
    return;
  }
  const len = flatSelectableItems.value.length;
  if (len === 0) return;

  if (e.key === 'ArrowDown') {
    e.preventDefault();
    activeFlatIndex.value = (activeFlatIndex.value + 1) % len;
  } else if (e.key === 'ArrowUp') {
    e.preventDefault();
    activeFlatIndex.value = (activeFlatIndex.value - 1 + len) % len;
  } else if (e.key === 'Enter') {
    e.preventDefault();
    handleSubmit();
  }
}

watch(
  () => props.open,
  (isOpen) => {
    if (isOpen) {
      activeFlatIndex.value = 0;
      nextTick(() => {
        inputEl.value?.focus();
        inputEl.value?.select();
      });
    }
  },
);

watch([localQuery, activeFilter], () => {
  activeFlatIndex.value = 0;
});

onMounted(() => {
  window.addEventListener('keydown', onKeyDown);
});

onUnmounted(() => {
  window.removeEventListener('keydown', onKeyDown);
});
</script>

<template>
  <Teleport to="body">
    <div
      v-if="open"
      :class="omniSearchClasses.backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Global Omni-Search"
      @mousedown.self="emit('close')"
    >
      <div :class="omniSearchClasses.panel">
        <!-- Top Search Bar (Input + Clear × + Attached Search CTA, matching reference screenshot) -->
        <form :class="omniSearchClasses.topBar" @submit.prevent="handleSubmit">
          <div :class="omniSearchClasses.inputWrap">
            <input
              ref="inputEl"
              v-model="localQuery"
              type="text"
              :placeholder="placeholderText"
              :class="omniSearchClasses.input"
              autocomplete="off"
              spellcheck="false"
            />
            <button
              v-if="localQuery || activeFilter !== 'all'"
              type="button"
              :class="omniSearchClasses.clearBtn"
              aria-label="Clear search"
              @click="clearQuery"
            >
              <X class="size-4" />
            </button>
          </div>
          <button type="submit" :class="omniSearchClasses.searchSubmitBtn">
            <Search class="size-4" />
            <span>{{ searchBtnText }}</span>
          </button>
        </form>

        <!-- Functional Category Filter Tabs -->
        <div :class="omniSearchClasses.filterRow" role="tablist" aria-label="Search categories">
          <button
            v-for="tab in SEARCH_FILTER_TABS"
            :key="tab.id"
            type="button"
            role="tab"
            :aria-selected="activeFilter === tab.id"
            :class="activeFilter === tab.id ? omniSearchClasses.filterTabActive : omniSearchClasses.filterTab"
            @click="activeFilter = tab.id"
          >
            {{ tab.label[lang] }}
          </button>
        </div>

        <!-- Grouped Results List -->
        <div v-if="resultSet.totalMatches > 0" :class="omniSearchClasses.resultsScroll">
          <!-- Section 1: Top Results -->
          <section :class="omniSearchClasses.sectionBlock">
            <div :class="omniSearchClasses.sectionHeader">
              <span :class="omniSearchClasses.sectionTitle">{{ topResultsTitle }}</span>
            </div>
            <div>
              <button
                v-for="item in resultSet.topResults"
                :key="`top-${item.id}`"
                type="button"
                :class="
                  activeFlatIndex === flatIndexOf(`top-${item.id}`)
                    ? omniSearchClasses.rowBtnActive
                    : omniSearchClasses.rowBtn
                "
                @mouseenter="activeFlatIndex = flatIndexOf(`top-${item.id}`)"
                @click="selectItem(item)"
              >
                <span :class="[omniSearchClasses.iconSlot, iconAccentClass(item.icon)]">
                  <component :is="iconComponent(item.icon)" class="size-4" />
                </span>
                <div :class="omniSearchClasses.textCol">
                  <div
                    :class="
                      activeFlatIndex === flatIndexOf(`top-${item.id}`)
                        ? omniSearchClasses.rowTitleActive
                        : omniSearchClasses.rowTitle
                    "
                  >
                    {{ item.title }}
                  </div>
                  <div :class="omniSearchClasses.rowMeta">
                    {{ item.categoryLabel }} · {{ item.meta }}
                  </div>
                </div>
                <span :class="omniSearchClasses.rowHint">
                  <span>{{ item.actionHint }}</span>
                  <ArrowUpRight class="size-3.5" />
                </span>
              </button>
            </div>
          </section>

          <!-- Grouped Domain Sections (Apartments, Dining, Shops, Hospitals, Places, Pages) -->
          <section
            v-for="sec in resultSet.sections"
            :key="sec.id"
            :class="omniSearchClasses.sectionBlock"
          >
            <div :class="omniSearchClasses.sectionHeader">
              <span :class="omniSearchClasses.sectionTitle">
                {{ sec.title }} ({{ sec.items.length }})
              </span>
              <button
                v-if="sec.items.length > SECTION_PREVIEW_LIMIT && activeFilter === 'all'"
                type="button"
                :class="omniSearchClasses.showMoreBtn"
                @click="toggleSection(sec.id)"
              >
                <ChevronUp v-if="expandedSections[sec.id]" class="size-3.5" />
                <ChevronDown v-else class="size-3.5" />
                <span>
                  {{
                    expandedSections[sec.id]
                      ? lang === 'en'
                        ? 'Show less'
                        : lang === 'vi'
                          ? 'Thu gọn'
                          : 'Свернуть'
                      : lang === 'en'
                        ? 'Show more'
                        : lang === 'vi'
                          ? 'Xem thêm'
                          : 'Показать ещё'
                  }}
                </span>
              </button>
            </div>

            <div>
              <button
                v-for="item in visibleSectionItems(sec.id, sec.items)"
                :key="`sec-${sec.id}-${item.id}`"
                type="button"
                :class="
                  activeFlatIndex === flatIndexOf(`sec-${sec.id}-${item.id}`)
                    ? omniSearchClasses.rowBtnActive
                    : omniSearchClasses.rowBtn
                "
                @mouseenter="activeFlatIndex = flatIndexOf(`sec-${sec.id}-${item.id}`)"
                @click="selectItem(item)"
              >
                <span :class="[omniSearchClasses.iconSlot, iconAccentClass(item.icon)]">
                  <component :is="iconComponent(item.icon)" class="size-4" />
                </span>
                <div :class="omniSearchClasses.textCol">
                  <div
                    :class="
                      activeFlatIndex === flatIndexOf(`sec-${sec.id}-${item.id}`)
                        ? omniSearchClasses.rowTitleActive
                        : omniSearchClasses.rowTitle
                    "
                  >
                    {{ item.title }}
                  </div>
                  <div :class="omniSearchClasses.rowMeta">
                    {{ item.categoryLabel }} · {{ item.meta }}
                  </div>
                </div>
                <span :class="omniSearchClasses.rowHint">
                  <span>{{ item.actionHint }}</span>
                  <ArrowUpRight class="size-3.5" />
                </span>
              </button>
            </div>
          </section>
        </div>

        <!-- Empty State -->
        <div v-else :class="omniSearchClasses.emptyBox">
          <Search class="size-6 text-zinc-500" />
          <div :class="omniSearchClasses.emptyTitle">
            {{
              lang === 'en'
                ? 'Nothing matched your query'
                : lang === 'vi'
                  ? 'Không tìm thấy kết quả phù hợp'
                  : 'По этому запросу ничего не найдено'
            }}
          </div>
          <p :class="omniSearchClasses.emptySub">
            {{
              lang === 'en'
                ? 'Try searching for "Vinmec", "Lotte Mart", "An Thuong", "Dragon Bridge", "penthouse", or "coffee".'
                : lang === 'vi'
                  ? 'Thử tìm "Vinmec", "Lotte Mart", "An Thượng", "Cầu Rồng", "penthouse" hoặc "cà phê".'
                  : 'Попробуйте ввести «ресторан», «кафе», «больница», «Lotte», «Мост Дракона», «Мраморные горы», «аэропорт» или «пентхаус».'
            }}
          </p>
          <button type="button" :class="omniSearchClasses.emptyResetBtn" @click="clearQuery">
            {{ lang === 'en' ? 'Reset search' : lang === 'vi' ? 'Đặt lại tìm kiếm' : 'Сбросить поиск' }}
          </button>
        </div>

        <!-- Compact Keyboard Navigation Footer -->
        <div :class="omniSearchClasses.footerBar">
          <div class="flex items-center gap-3">
            <span><kbd :class="omniSearchClasses.kbd">↑</kbd> <kbd :class="omniSearchClasses.kbd">↓</kbd> выбор</span>
            <span><kbd :class="omniSearchClasses.kbd">Enter</kbd> открыть</span>
            <span><kbd :class="omniSearchClasses.kbd">Esc</kbd> закрыть</span>
          </div>
          <span class="tabular-nums">
            {{ resultSet.totalMatches }}
            {{ lang === 'en' ? 'objects indexed' : lang === 'vi' ? 'địa điểm' : 'объектов на карте и в каталоге' }}
          </span>
        </div>
      </div>
    </div>
  </Teleport>
</template>
