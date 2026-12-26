<script setup lang="ts">
import { ref } from 'vue';
import {
  ArrowRight,
  BookOpen,
  Building2,
  Car,
  KeyRound,
  MapPin,
  MessageSquare,
  Phone,
  Send,
  Shield,
  Sparkles,
  Waves,
  Wifi,
  X,
} from 'lucide-vue-next';
import { MEDIA_ASSETS } from '@frontend/lib/media';
import type { AppRouteId } from '@frontend/modules/layout/TopBar.vue';

const emit = defineEmits<{
  (e: 'openMap'): void;
  (e: 'openBuilding'): void;
  (e: 'openCheckIn'): void;
  (e: 'openSupportChat'): void;
  (e: 'navigate', route: AppRouteId): void;
  (e: 'scrollToCatalog'): void;
  (e: 'filterAvailableOnly'): void;
}>();

interface DistrictCard {
  id: string;
  name: string;
  streets: string;
  unitsLabel: string;
  active: boolean;
}

const districts: DistrictCard[] = [
  {
    id: 'all',
    name: 'Дананг · Все районы',
    streets: 'Hải Châu · Thanh Khê · Liên Chiểu',
    unitsLabel: '10 кв.',
    active: true,
  },
  {
    id: 'hoa-xuan',
    name: 'Hòa Xuân (квартал 178)',
    streets: 'Lê Ấm · Nguyễn Phước Lan · Đường 29/3',
    unitsLabel: '10 кв.',
    active: true,
  },
  {
    id: 'cam-le',
    name: 'Cẩm Lệ (Юг)',
    streets: 'Cách Mạng Tháng 8 · Nguyễn Hữu Thọ · Lê Ấm',
    unitsLabel: '10 кв.',
    active: true,
  },
  {
    id: 'ngu-hanh-son',
    name: 'Ngũ Hành Sơn (пляж)',
    streets: 'Võ Nguyên Giáp · Hồ Xuân Hương · Châu Thị Vĩnh Tế',
    unitsLabel: 'Скоро открытие',
    active: false,
  },
  {
    id: 'son-tra',
    name: 'Sơn Trà (Мост Дракона)',
    streets: 'Phạm Văn Đồng · Võ Văn Kiệt · Trần Hưng Đạo',
    unitsLabel: 'Скоро открытие',
    active: false,
  },
  {
    id: 'hai-chau',
    name: 'Hải Châu (Центр)',
    streets: 'Bạch Đằng · Nguyễn Văn Linh · Lê Duẩn',
    unitsLabel: 'Скоро открытие',
    active: false,
  },
  {
    id: 'thanh-khe',
    name: 'Thanh Khê (Запад)',
    streets: 'Điện Biên Phủ · Nguyễn Tất Thành · Hàm Nghi',
    unitsLabel: 'Скоро открытие',
    active: false,
  },
  {
    id: 'lien-chieu',
    name: 'Liên Chiểu (Север)',
    streets: 'Nguyễn Lương Bằng · Tôn Đức Thắng · Âu Cơ',
    unitsLabel: 'Скоро открытие',
    active: false,
  },
];

const amenities = [
  { icon: Waves, label: 'Бассейн на крыше', sub: 'Панорамная терраса и зона отдыха' },
  { icon: KeyRound, label: 'Смарт-замок 24/7', sub: 'Личный PIN-код в Check-in Online' },
  { icon: Wifi, label: 'Выделенный оптоволоконный Wi-Fi', sub: 'Стабильно 250 Mbps для созвонов' },
  { icon: Car, label: 'Парковка байков и авто', sub: 'Крытая стоянка на 1 этаже' },
  { icon: Shield, label: 'Охрана и камеры 24/7', sub: 'Спокойный семейный квартал' },
  { icon: Sparkles, label: 'Регулярная уборка', sub: 'Смена белья и клининг по графику' },
];

interface BlogPost {
  id: string;
  tag: string;
  title: string;
  excerpt: string;
  body: string;
  image: string;
}

const blogPosts: BlogPost[] = [
  {
    id: 'hoa-xuan',
    tag: 'Район',
    title: 'Почему Хоа Сюань — лучший тихий район для жизни и удалёнки',
    excerpt: 'Широкие улицы без шума туристических баров, новые дома и быстрый выезд в центр Хай Тяу и к морю.',
    body: 'Хоа Сюань (Hòa Xuân) — современный зелёный островной квартал между реками Cẩm Lệ и Cổ Cò. До центра Hải Châu и аэропорта DAD всего 10–12 минут, до пляжей Mỹ Khê и Non Nước — 7–10 минут на байке, при этом вечером здесь тихо, нет ночных караоке и плотного туристического трафика.',
    image: MEDIA_ASSETS.exterior,
  },
  {
    id: 'vnd-fx',
    tag: 'Финансы',
    title: 'Как устроена цена в донгах (VND) и пересчёт в рубли по курсу ЦБ',
    excerpt: 'Собственник фиксирует ставку в VND, а вы видите честный эквивалент в рублях и долларах прямо в карточке.',
    body: 'Все договоры в Lê Am Residence фиксируются в национальной валюте Вьетнама (VND), чтобы исключить скрытые курсовые наценки. Портал автоматически показывает эквивалент в RUB, USD и EUR и прозрачный расчёт «Итого при заезде» (первый месяц + депозит + фиксированные тарифы света и воды).',
    image: MEDIA_ASSETS.studioRiver,
  },
  {
    id: 'checkin-3d',
    tag: 'Технологии',
    title: 'Как работает Check-in Online и осмотр квартиры в 3D до прилёта',
    excerpt: 'Пройдитесь по планировке от первого лица заранее — без сюрпризов при заселении.',
    body: 'Перед бронированием вы можете открыть 3D-здание 178 Lê Am, снять крышу, выбрать этаж и пройтись по квартире от первого лица. После подтверждения дат заполните Check-in Online за 3 шага и получите персональный PIN-код смарт-замка ещё до посадки в Дананге.',
    image: MEDIA_ASSETS.penthouseSky,
  },
];

const activePost = ref<BlogPost | null>(null);
</script>

<template>
  <div class="flex flex-col gap-14">
    <!-- SECTION 3: DA NANG DISTRICTS GRID -->
    <section id="section-districts" class="flex flex-col gap-5">
      <div>
        <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
          Районы и локации
        </div>
        <h2 class="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
          Карта районов Дананга
        </h2>
        <p class="mt-1.5 text-sm text-[var(--t-muted)]">
          Кликабельны и открыты для бронирования только районы с нашими объектами (Хоа Сюань).
        </p>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article
          v-for="d in districts"
          :key="d.id"
          class="flex flex-col justify-between gap-4 rounded-2xl border p-5 transition"
          :class="
            d.active
              ? 'cursor-pointer border-[var(--t-accent)]/45 bg-[var(--t-surface)] hover:border-[var(--t-accent)]'
              : 'border-[var(--t-border)] bg-[var(--t-surface)]/55 opacity-75'
          "
          @click="d.active ? emit('openMap') : undefined"
        >
          <div>
            <div class="flex items-center justify-between gap-2">
              <span
                class="rounded-lg px-2.5 py-0.5 text-[11px] font-bold"
                :class="
                  d.active
                    ? 'bg-[var(--t-accent)]/15 text-[var(--t-accent)]'
                    : 'border border-[var(--t-border)] bg-[var(--t-elevated)] text-[var(--t-muted)]'
                "
              >
                {{ d.unitsLabel }}
              </span>
              <MapPin
                class="size-4"
                :class="d.active ? 'text-[var(--t-accent)]' : 'text-[var(--t-muted)]/60'"
              />
            </div>
            <h3 class="mt-3 text-base font-bold text-[var(--t-ink)]">{{ d.name }}</h3>
            <p class="mt-1 text-xs leading-relaxed text-[var(--t-muted)]">{{ d.streets }}</p>
          </div>

          <div
            v-if="d.active"
            class="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--t-accent)]"
          >
            <span>Открыть на спутниковой карте</span>
            <ArrowRight class="size-3.5" />
          </div>
          <div v-else class="text-[11px] font-medium text-[var(--t-muted)]">
            Скоро открытие
          </div>
        </article>
      </div>
    </section>

    <!-- SECTION 4: LONG-TERM PRICING TIERS -->
    <section id="section-longterm" class="flex flex-col gap-5">
      <div>
        <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
          Долгосрочная аренда (Lưu trú dài hạn)
        </div>
        <h2 class="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
          Тарифы для жизни, удалёнки и компаний
        </h2>
        <p class="mt-1.5 text-sm text-[var(--t-muted)]">
          Понятный договор, регистрация проживания во Вьетнаме, прозрачная коммуналка.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <!-- Short Term -->
        <article class="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6">
          <div>
            <span class="rounded-lg bg-[var(--t-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--t-muted)]">
              Краткосрочно
            </span>
            <h3 class="mt-3 text-lg font-bold text-[var(--t-ink)]">Посуточно и от недели</h3>
            <div class="mt-1 text-sm font-bold text-[var(--t-accent)]">Скидка 10% от 7 ночей</div>
            <p class="mt-2.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Подойдёт для отпуска и командировок. Уборка, быстрый Wi-Fi и самостоятельный заезд Check-in Online.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] text-xs font-bold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
            @click="emit('filterAvailableOnly')"
          >
            <span>Выбрать свободную</span>
            <ArrowRight class="size-3.5" />
          </button>
        </article>

        <!-- Medium Term (Highlighted) -->
        <article class="flex flex-col justify-between gap-5 rounded-2xl border-2 border-[var(--t-accent)] bg-[var(--t-surface)] p-6 shadow-lg">
          <div>
            <span class="rounded-lg bg-[var(--t-accent)] px-2.5 py-1 text-[11px] font-bold text-[#0B0D12]">
              Популярный выбор
            </span>
            <h3 class="mt-3 text-lg font-bold text-[var(--t-ink)]">Долгосрочно 1–3 месяца</h3>
            <div class="mt-1 text-sm font-bold text-[var(--t-accent)]">Скидка 8% при аренде на месяц</div>
            <p class="mt-2.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Фиксированная цена в донгах (VND) на весь срок договора. Бронирование напрямую у собственника.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] text-xs font-bold text-[var(--t-btn-ink)] transition hover:brightness-110"
            @click="emit('scrollToCatalog')"
          >
            <span>Смотреть цены VND</span>
            <ArrowRight class="size-3.5" />
          </button>
        </article>

        <!-- Business / 6-12 Months -->
        <article class="flex flex-col justify-between gap-5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6">
          <div>
            <span class="rounded-lg bg-[var(--t-elevated)] px-2.5 py-1 text-[11px] font-bold text-[var(--t-muted)]">
              Для бизнеса
            </span>
            <h3 class="mt-3 text-lg font-bold text-[var(--t-ink)]">Команды и 6–12 месяцев</h3>
            <div class="mt-1 text-sm font-bold text-[var(--t-accent)]">Индивидуальные условия и счета</div>
            <p class="mt-2.5 text-xs leading-relaxed text-[var(--t-muted)]">
              Корпоративное размещение сотрудников и долгосрочные контракты на несколько квартир в одном здании.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] text-xs font-bold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
            @click="emit('openSupportChat')"
          >
            <MessageSquare class="size-3.5" />
            <span>Написать собственнику</span>
          </button>
        </article>
      </div>
    </section>

    <!-- SECTION 5: SERVICE & 3D DIGITAL TWIN + ROOFTOP POOL -->
    <section class="flex flex-col gap-5">
      <div>
        <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
          Сервис и технологии
        </div>
        <h2 class="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
          Онлайн-заселение и 3D-двойник здания
        </h2>
        <p class="mt-1.5 text-sm text-[var(--t-muted)]">
          Всё управление поездкой со смартфона — до и после приезда в Дананг.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <article class="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6">
          <div>
            <span class="inline-flex size-10 items-center justify-center rounded-xl bg-[var(--t-accent)]/15 text-[var(--t-accent)]">
              <KeyRound class="size-5" />
            </span>
            <h3 class="mt-3 text-lg font-bold text-[var(--t-ink)]">Check-in Online за 3 шага</h3>
            <p class="mt-2 text-xs leading-relaxed text-[var(--t-muted)]">
              Укажите имя, номер квартиры и время заезда — и мгновенно получите PIN-код от смарт-замка без ожидания менеджера и очередей.
            </p>
          </div>
          <button
            type="button"
            class="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[image:var(--t-btn-bg)] bg-[color:var(--t-btn-bg)] px-4 text-xs font-bold text-[var(--t-btn-ink)] transition hover:brightness-110"
            @click="emit('openCheckIn')"
          >
            <span>Попробовать Check-in Online</span>
            <ArrowRight class="size-3.5" />
          </button>
        </article>

        <article class="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6">
          <div>
            <span class="inline-flex size-10 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <Building2 class="size-5" />
            </span>
            <h3 class="mt-3 text-lg font-bold text-[var(--t-ink)]">Спутниковая карта и 3D-дом 178 Lê Am</h3>
            <p class="mt-2 text-xs leading-relaxed text-[var(--t-muted)]">
              Настоящий спутник с фильтрами районов и радиусом «Около меня», раздвижная крыша с бассейном, разрез по этажам и прогулка внутри квартир от 1-го лица.
            </p>
          </div>
          <div class="flex flex-wrap gap-2">
            <button
              type="button"
              class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--t-accent)]/60 bg-[var(--t-elevated)] px-3 text-xs font-bold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
              @click="emit('openMap')"
            >
              <span>Открыть 3D-карту</span>
            </button>
            <button
              type="button"
              class="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-[var(--t-border)] bg-[var(--t-elevated)] px-3 text-xs font-bold text-[var(--t-ink)] transition hover:border-[var(--t-accent)]"
              @click="emit('openBuilding')"
            >
              <span>Открыть 3D-модель</span>
            </button>
          </div>
        </article>

        <article class="relative min-h-[220px] overflow-hidden rounded-2xl border border-[var(--t-border)] bg-black/30">
          <img
            :src="MEDIA_ASSETS.roofDeck"
            alt="Rooftop pool — Lê Am Residence 178"
            class="h-full w-full object-cover transition duration-500 hover:scale-105"
          />
          <div class="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent p-4">
            <div class="text-xs font-bold text-white">Rooftop pool · 5 этаж</div>
            <div class="text-[11px] text-slate-300">Терраса, солнечные панели и вид на закат</div>
          </div>
        </article>
      </div>
    </section>

    <!-- SECTION 6: ABOUT & BUILDING AMENITIES -->
    <section id="section-about" class="flex flex-col gap-5">
      <div class="max-w-3xl">
        <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
          О нас (Về chúng tôi)
        </div>
        <h2 class="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
          Оснащение и стандарты дома Lê Am 178
        </h2>
        <p class="mt-1.5 text-sm leading-relaxed text-[var(--t-muted)]">
          Бутик-резиденция на 5 этажей в спокойном районе Хоа Сюань: зелёные широкие улицы, 10 минут до аэропорта и центра Дананга, прямое управление без посредников.
        </p>
      </div>

      <div class="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        <div
          v-for="item in amenities"
          :key="item.label"
          class="flex items-center gap-3.5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-4"
        >
          <span class="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[var(--t-accent)]/30 bg-[var(--t-accent)]/12 text-[var(--t-accent)]">
            <component :is="item.icon" class="size-5" />
          </span>
          <div>
            <div class="text-sm font-bold text-[var(--t-ink)]">{{ item.label }}</div>
            <div class="text-xs text-[var(--t-muted)]">{{ item.sub }}</div>
          </div>
        </div>
      </div>
    </section>

    <!-- SECTION 7: BLOG & GUIDE -->
    <section id="section-blog" class="flex flex-col gap-5">
      <div>
        <div class="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--t-accent)]">
          Блог и гид (Blog)
        </div>
        <h2 class="mt-1 font-serif text-2xl font-bold tracking-tight text-[var(--t-ink)] sm:text-3xl">
          Полезное о жизни и аренде в Дананге
        </h2>
      </div>

      <div class="grid grid-cols-1 gap-5 md:grid-cols-3">
        <article
          v-for="post in blogPosts"
          :key="post.id"
          class="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] transition hover:border-[var(--t-accent)]/65"
          @click="activePost = post"
        >
          <div class="relative h-44 w-full overflow-hidden bg-black/25">
            <img :src="post.image" :alt="post.title" class="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
            <span class="absolute left-3 top-3 rounded-lg bg-black/70 px-2.5 py-1 text-[11px] font-bold text-[var(--t-accent)] backdrop-blur">
              {{ post.tag }}
            </span>
          </div>
          <div class="flex flex-1 flex-col gap-2 p-5">
            <h3 class="text-sm font-bold leading-snug text-[var(--t-ink)]">{{ post.title }}</h3>
            <p class="text-xs leading-relaxed text-[var(--t-muted)]">{{ post.excerpt }}</p>
            <div class="mt-auto inline-flex items-center gap-1.5 pt-2 text-xs font-bold text-[var(--t-accent)]">
              <BookOpen class="size-3.5" />
              <span>Читать полностью</span>
            </div>
          </div>
        </article>
      </div>
    </section>

    <!-- FOOTER: Lê Am Residence -->
    <footer class="mt-2 rounded-3xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 sm:p-8">
      <div class="grid grid-cols-1 gap-8 md:grid-cols-4">
        <div class="md:col-span-1">
          <div class="font-serif text-lg font-bold text-[var(--t-ink)]">Lê Am Residence</div>
          <p class="mt-2 text-xs leading-relaxed text-[var(--t-muted)]">
            Портал прямой аренды апартаментов в Хоа Сюань, Дананг. Построен по структуре современного вьетнамского сервиса аренды с добавлением реальной 3D-карты и кабинета собственника.
          </p>
        </div>

        <div>
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--t-accent)]">Навигация</div>
          <ul class="mt-3 space-y-2 text-xs text-[var(--t-muted)]">
            <li><button type="button" class="hover:text-[var(--t-ink)]" @click="emit('scrollToCatalog')">Бронирование (Đặt phòng)</button></li>
            <li><a href="#section-districts" class="hover:text-[var(--t-ink)]">Районы и локации</a></li>
            <li><a href="#section-longterm" class="hover:text-[var(--t-ink)]">Долгосрочная аренда (Lưu trú dài hạn)</a></li>
            <li><a href="#section-blog" class="hover:text-[var(--t-ink)]">Блог и гид (Blog)</a></li>
            <li><a href="#section-about" class="hover:text-[var(--t-ink)]">О нас (Về chúng tôi)</a></li>
          </ul>
        </div>

        <div>
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--t-accent)]">Разделы</div>
          <ul class="mt-3 space-y-2 text-xs text-[var(--t-muted)]">
            <li><button type="button" class="hover:text-[var(--t-ink)]" @click="emit('openMap')">Открыть 3D-карту</button></li>
            <li><button type="button" class="hover:text-[var(--t-ink)]" @click="emit('openBuilding')">Квартиры и этажи 3D</button></li>
            <li><button type="button" class="hover:text-[var(--t-ink)]" @click="emit('openCheckIn')">Check-in Online</button></li>
            <li><button type="button" class="hover:text-[var(--t-ink)]" @click="emit('navigate', 'crm')">Собственнику (CRM)</button></li>
            <li><button type="button" class="hover:text-[var(--t-ink)]" @click="emit('navigate', 'settings')">Настройки игры · VND / RUB / USD</button></li>
          </ul>
        </div>

        <div>
          <div class="text-xs font-bold uppercase tracking-wider text-[var(--t-accent)]">Контакты</div>
          <ul class="mt-3 space-y-2 text-xs text-[var(--t-muted)]">
            <li class="flex items-start gap-2">
              <MapPin class="mt-0.5 size-3.5 shrink-0 text-[var(--t-accent)]" />
              <span>178 Lê Am, Хоа Сюань, Кам Ле, Дананг</span>
            </li>
            <li class="flex items-center gap-2">
              <Phone class="size-3.5 shrink-0 text-[var(--t-accent)]" />
              <span>+84 236 390 1780</span>
            </li>
            <li class="flex items-center gap-2">
              <Send class="size-3.5 shrink-0 text-[var(--t-accent)]" />
              <span>@leam178_danang</span>
            </li>
          </ul>
        </div>
      </div>
    </footer>

    <!-- Blog Reader Modal -->
    <Teleport to="body">
      <div
        v-if="activePost"
        class="fixed inset-0 z-[260] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        @click.self="activePost = null"
      >
        <div class="w-full max-w-lg overflow-hidden rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] text-[var(--t-ink)] shadow-2xl">
          <div class="relative h-48 w-full">
            <img :src="activePost.image" :alt="activePost.title" class="h-full w-full object-cover" />
            <button
              type="button"
              class="absolute right-3 top-3 inline-flex size-8 items-center justify-center rounded-full bg-black/65 text-white transition hover:bg-black"
              @click="activePost = null"
            >
              <X class="size-4" />
            </button>
          </div>
          <div class="p-6">
            <span class="rounded-md bg-[var(--t-accent)]/15 px-2 py-0.5 text-[11px] font-bold text-[var(--t-accent)]">
              {{ activePost.tag }}
            </span>
            <h3 class="mt-2 font-serif text-xl font-bold">{{ activePost.title }}</h3>
            <p class="mt-3 text-sm leading-relaxed text-[var(--t-muted)]">{{ activePost.body }}</p>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>
