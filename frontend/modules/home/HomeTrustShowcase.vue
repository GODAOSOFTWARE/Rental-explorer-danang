<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  ArrowDown,
  Building2,
  CalendarClock,
  Camera,
  CheckCircle2,
  Coins,
  FileCheck2,
  Gauge,
  Headphones,
  Home,
  KeyRound,
  Minus,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-vue-next';
import { MEDIA_ASSETS } from '@frontend/lib/media';

const props = defineProps<{
  totalUnits: number;
  availableUnits: number;
}>();

const emit = defineEmits<{
  (e: 'scrollToCatalog'): void;
  (e: 'openCheckIn'): void;
  (e: 'openSupportChat'): void;
}>();

// Scene 01 interactive frame flip (1/2 -> 2/2 on hover or tap)
const signingFrame = ref<1 | 2>(1);
// Scene 02 subtle 3D parallax tilt on mousemove
const tiltStyle = ref<string>('transform: perspective(900px) rotateX(0deg) rotateY(0deg);');

function handleHandoverMove(e: MouseEvent): void {
  const target = e.currentTarget as HTMLElement | null;
  if (!target) return;
  const rect = target.getBoundingClientRect();
  const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -8;
  const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 10;
  tiltStyle.value = `transform: perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(1.02);`;
}

function resetHandoverTilt(): void {
  tiltStyle.value = 'transform: perspective(900px) rotateX(0deg) rotateY(0deg) scale(1);';
}

const rentalFormats = [
  {
    icon: CalendarClock,
    title: 'Посуточно и на неделю',
    desc: 'Чтобы спокойно прилететь, выспаться и присмотреться к району без спешки.',
  },
  {
    icon: Sparkles,
    title: 'Среднесрочно (1–3 мес.)',
    desc: 'Гибкий формат для зимовки и удалённой работы с прозрачными счетами.',
  },
  {
    icon: ShieldCheck,
    title: 'Долгосрочно (6–12+ мес.)',
    desc: 'Лучшие прямые ставки от собственников, фиксация условий и регистрация.',
  },
  {
    icon: Home,
    title: 'Любой тип жилья',
    desc: 'Комнаты, студии, квартиры с 1–2 спальнями, пентхаусы и частные дома.',
  },
];

const kpiCards = computed(() => [
  { value: String(props.totalUnits), label: 'Квартир в доме', sub: `${props.availableUnits} свободны сейчас` },
  { value: '0%', label: 'Комиссия', sub: 'Прямой контакт с владельцем' },
  { value: '24/7', label: 'Check-in Online', sub: 'Умный замок Smart Lock' },
  { value: '5 этажей', label: 'Бассейн на крыше', sub: 'Терраса и солнечные панели' },
]);

const trustPillars = [
  {
    icon: FileCheck2,
    title: 'Двуязычный договор без мелкого шрифта',
    desc: 'VI / RU или VI / EN с простым пояснением ключевых пунктов: когда возвращают депозит, что считается поломкой, за сколько дней съезжать и как продлить.',
  },
  {
    icon: Gauge,
    title: 'Честные счётчики и тарифы',
    desc: 'Стоимость кВт·ч и м³ указана заранее прямо в карточке квартиры. Фотофиксация счётчиков при заезде и выезде — без «золотых» счетов.',
  },
  {
    icon: Camera,
    title: 'Реальная съёмка и акт с фото',
    desc: 'Дата последней проверки, честная отметка о шуме и стройке рядом, плюс акт приёма-передачи с фото прямо в Check-in Online.',
  },
  {
    icon: Wrench,
    title: 'Ремонт без переписок в Google Translate',
    desc: 'В кабинете жильца — готовые шаблоны (кондиционер, интернет, кран) с автопереводом на вьетнамский для мастера и статусом «Принято → Мастер едет → Готово».',
  },
  {
    icon: Coins,
    title: '«Итого при заезде» без сюрпризов',
    desc: 'Прозрачный расчёт в карточке: первый месяц + депозит + уборка + коммуналка в понятной валюте (₽ / ₫ / $) по честному курсу.',
  },
  {
    icon: Headphones,
    title: 'Сопровождение в 1 клик (RU · EN · VI)',
    desc: 'Живая поддержка с понятным языком ответа — вы не остаётесь один на один с чатами в чужой стране после передачи денег.',
  },
];

const chatPainPoints = [
  'Тратят полдня на просмотр, а потом слышат «извините, иностранцам не сдаём».',
  'Условия, цена или требования к депозиту меняются прямо перед заселением.',
  'После оплаты менеджер отвечает через раз, а объяснить поломку в Zalo невозможно.',
];

const directBenefits = [
  'Собственники изначально настроены на долгосрочное сотрудничество с гостями из России и Европы.',
  'Ставки, депозит, тарифы света и воды зафиксированы понятно — ещё до перевода денег.',
  'Поддержка на RU · EN · VI ведёт заявку от просмотра в 3D до выезда и возврата депозита.',
];
</script>

<template>
  <div class="flex flex-col gap-12">
    <!-- SECTION 1: ALL DIRECT RENTAL FORMATS + 4 KPI STRIP -->
    <section class="flex flex-col gap-6">
      <div class="flex flex-wrap items-end justify-between gap-4">
        <div class="max-w-3xl">
          <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
            Все форматы прямой аренды от частных лиц
          </div>
          <h2 class="mt-1.5 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
            От нескольких дней до года — напрямую у собственников, заинтересованных в долгих жильцах
          </h2>
          <p class="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
            Здесь собраны все виды аренды напрямую от частных владельцев: комнаты, студии, квартиры с 1–2 спальнями и дома. Без наценки посредников, отказов «иностранцам не сдаём» и потери времени на пустые просмотры.
          </p>
        </div>

        <button
          type="button"
          class="inline-flex h-10 shrink-0 items-center gap-2 rounded-full bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-5 text-xs font-bold text-[var(--t-btn-ink)] shadow-md transition hover:brightness-110"
          @click="emit('scrollToCatalog')"
        >
          <span>Смотреть доступные варианты</span>
          <ArrowDown class="size-3.5" />
        </button>
      </div>

      <!-- 4 Rental Formats Grid -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="item in rentalFormats"
          :key="item.title"
          class="flex flex-col gap-2.5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 transition hover:border-[var(--t-accent)]/60"
        >
          <span class="inline-flex size-10 items-center justify-center rounded-xl border border-[var(--t-accent)]/35 bg-[var(--t-accent)]/12 text-[var(--t-accent)]">
            <component :is="item.icon" class="size-5" />
          </span>
          <h3 class="text-sm font-bold text-[var(--t-ink)]">{{ item.title }}</h3>
          <p class="text-xs leading-relaxed text-[var(--t-muted)]">{{ item.desc }}</p>
        </article>
      </div>

      <!-- 4 KPI Stats Bar -->
      <div class="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div
          v-for="kpi in kpiCards"
          :key="kpi.label"
          class="rounded-2xl border border-[var(--t-border)] bg-[var(--t-elevated)]/75 px-5 py-4"
        >
          <div class="font-serif text-2xl font-bold text-[var(--t-accent)] sm:text-3xl">{{ kpi.value }}</div>
          <div class="mt-1 text-xs font-bold text-[var(--t-ink)]">{{ kpi.label }}</div>
          <div class="mt-0.5 text-[11px] text-[var(--t-muted)]">{{ kpi.sub }}</div>
        </div>
      </div>
    </section>

    <!-- SECTION 2: EXPAT SUPPORT & 4 INTERACTIVE SCENES -->
    <section class="flex flex-col gap-6">
      <div class="max-w-3xl">
        <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
          Поддержка экспатов · Спокойный быт без сюрпризов
        </div>
        <h2 class="mt-1.5 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
          Не просто каталог квартир, а понятные правила до оплаты, при заезде и когда быт уже начался
        </h2>
        <p class="mt-2 text-sm leading-relaxed text-[var(--t-muted)]">
          Сюда приходят владельцы, которые сами предпочитают надёжных долгосрочных жильцов из России и Европы. Поэтому условия обсуждаются честно на берегу, а после передачи денег вы не остаётесь с переводчиком один на один.
        </p>
      </div>

      <!-- 4 Visual Interactive Scenes Grid -->
      <div class="grid grid-cols-1 gap-5 md:grid-cols-2">
        <!-- Scene 01: Bilingual Contract Frame Animation (1/2 <-> 2/2 on hover/click) -->
        <article
          class="group overflow-hidden rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] transition hover:border-[var(--t-accent)]/60"
          @mouseenter="signingFrame = 2"
          @mouseleave="signingFrame = 1"
          @click="signingFrame = signingFrame === 1 ? 2 : 1"
        >
          <div class="relative h-56 w-full cursor-pointer overflow-hidden bg-black/30">
            <img
              :src="signingFrame === 1 ? MEDIA_ASSETS.sceneSigningF1 : MEDIA_ASSETS.sceneSigningF2"
              alt="Russian expat and Vietnamese property owner signing bilingual lease contract"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
            />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
            <div class="absolute left-3 top-3 flex items-center gap-2">
              <span class="rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
                Сцена 01 · Наведите, чтобы оживить · {{ signingFrame }}/2
              </span>
            </div>
            <button
              type="button"
              class="absolute right-3 top-3 rounded-lg border border-white/25 bg-black/65 px-2.5 py-1 text-[10px] font-bold text-amber-300 backdrop-blur"
              @click.stop="signingFrame = signingFrame === 1 ? 2 : 1"
            >
              Кадры {{ signingFrame }}/2
            </button>
          </div>
          <div class="p-4">
            <h3 class="text-base font-bold text-[var(--t-ink)]">
              Подписание двуязычного договора с представителем собственника
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Покадровая сцена: сначала подписание прозрачных пунктов VI/RU/EN, затем рукопожатие и ключи без скрытых комиссий.
            </p>
          </div>
        </article>

        <!-- Scene 02: Key Handover with 3D Hover Parallax -->
        <article
          class="group overflow-hidden rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] transition hover:border-[var(--t-accent)]/60"
          @mousemove="handleHandoverMove"
          @mouseleave="resetHandoverTilt"
        >
          <div class="relative h-56 w-full overflow-hidden bg-black/30">
            <img
              :src="MEDIA_ASSETS.sceneHandover"
              alt="Key handover on sunny Da Nang apartment balcony"
              class="h-full w-full object-cover transition-transform duration-200 ease-out"
              :style="tiltStyle"
            />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
            <span class="absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              Сцена 02 · 3D-параллакс при наведении
            </span>
          </div>
          <div class="p-4">
            <h3 class="text-base font-bold text-[var(--t-ink)]">
              Передача ключей и акт приёма-передачи на балконе
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Фиксация состояния квартиры и смарт-ключа вместе с официальным представителем юрлица прямо в Check-in Online.
            </p>
          </div>
        </article>

        <!-- Scene 03: Transparent Meters -->
        <article class="group overflow-hidden rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] transition hover:border-[var(--t-accent)]/60">
          <div class="relative h-56 w-full overflow-hidden bg-black/30">
            <img
              :src="MEDIA_ASSETS.sceneMeters"
              alt="Checking electric and water utility meters together"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
            <span class="absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              Сцена 03 · Прозрачные счётчики
            </span>
          </div>
          <div class="p-4">
            <h3 class="text-base font-bold text-[var(--t-ink)]">
              Фотофиксация электро- и водосчётчика при заезде
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Фиксированные тарифы за кВт·ч и м³ заранее прописаны в карточке и публичном API — без накрутки на выезде.
            </p>
          </div>
        </article>

        <!-- Scene 04: Calm Daily Living & Support -->
        <article class="group overflow-hidden rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] transition hover:border-[var(--t-accent)]/60">
          <div class="relative h-56 w-full overflow-hidden bg-black/30">
            <img
              :src="MEDIA_ASSETS.sceneSupport"
              alt="Calm expat working while Vietnamese owner representative handles support"
              class="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div class="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/75 to-transparent" />
            <span class="absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-semibold text-white backdrop-blur">
              Сцена 04 · Спокойный быт
            </span>
          </div>
          <div class="p-4">
            <h3 class="text-base font-bold text-[var(--t-ink)]">
              Быт и ремонт на стороне представителя собственника
            </h3>
            <p class="mt-1.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Вы оставляете заявку на русском или английском — система автоматически переводит её мастеру на вьетнамский.
            </p>
          </div>
        </article>
      </div>

      <!-- 6 Trust Pillars -->
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <article
          v-for="pillar in trustPillars"
          :key="pillar.title"
          class="flex flex-col gap-2 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5"
        >
          <div class="flex items-center gap-2.5">
            <span class="inline-flex size-8 shrink-0 items-center justify-center rounded-lg border border-[var(--t-accent)]/30 bg-[var(--t-accent)]/12 text-[var(--t-accent)]">
              <component :is="pillar.icon" class="size-4" />
            </span>
            <h3 class="text-sm font-bold text-[var(--t-ink)]">{{ pillar.title }}</h3>
          </div>
          <p class="text-xs leading-relaxed text-[var(--t-muted)]">{{ pillar.desc }}</p>
        </article>
      </div>

      <!-- Comparison Block: Random Chats vs Here -->
      <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div class="rounded-2xl border border-rose-500/25 bg-[var(--t-surface)] p-5">
          <div class="text-xs font-bold uppercase tracking-wider text-rose-400">
            С чем обычно сталкиваются в случайных чатах
          </div>
          <ul class="mt-3 space-y-2.5">
            <li
              v-for="pain in chatPainPoints"
              :key="pain"
              class="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--t-muted)]"
            >
              <Minus class="mt-0.5 size-4 shrink-0 text-rose-400" />
              <span>{{ pain }}</span>
            </li>
          </ul>
        </div>

        <div class="rounded-2xl border border-emerald-500/35 bg-[var(--t-surface)] p-5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold uppercase tracking-wider text-emerald-400">
              Как это устроено здесь
            </span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg border border-[var(--t-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
                @click="emit('openCheckIn')"
              >
                <KeyRound class="size-3 text-[var(--t-accent)]" />
                <span>Check-in</span>
              </button>
              <button
                type="button"
                class="inline-flex items-center gap-1 rounded-lg border border-[var(--t-border)] px-2.5 py-1 text-[11px] font-semibold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
                @click="emit('openSupportChat')"
              >
                <Building2 class="size-3 text-sky-400" />
                <span>Чат 24/7</span>
              </button>
            </div>
          </div>
          <ul class="mt-3 space-y-2.5">
            <li
              v-for="ok in directBenefits"
              :key="ok"
              class="flex items-start gap-2.5 text-xs leading-relaxed text-[var(--t-ink)]"
            >
              <CheckCircle2 class="mt-0.5 size-4 shrink-0 text-emerald-400" />
              <span>{{ ok }}</span>
            </li>
          </ul>
        </div>
      </div>
    </section>
  </div>
</template>
