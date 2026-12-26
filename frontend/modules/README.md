# `/frontend/modules` — Продуктовые модули интерфейса

Каждый модуль самодостаточен и содержит Vue-компоненты (`<script setup lang="ts">`) + собственный словарь Tailwind-классов (`*Classes.ts`).

| Папка | Файлы | За что отвечает |
| :--- | :--- | :--- |
| `layout/` | `TopBar.vue`, `topBarClasses.ts` | Верхняя панель навигации, переключатели языка/темы/музыки, вход и кнопка `Check-in` справа |
| `home/` | `HomePortalPage.vue`, `homePortalClasses.ts` | Главный портал Дананга: Hero, метрики, переключатель валют (USD/VND/RUB/EUR), каталог квартир |
| `map/` | `SatelliteDistrictMap.vue`, `MapControlSidebar.vue`, `mapClasses.ts` | Интерактивная 3D-карта MapLibre GL: 12 GTA-биомов, бесконечная метрическая сетка, ВПП DAD, WASD-полёт, рисование зон |
| `explorer/` | `ExplorerPage.vue`, `SceneViewport.vue`, `ApartmentSheet.vue`, `explorerClasses.ts` | 3D-осмотр дома и улицы `198 Lê Ấm` (Three.js), выбор этажей, открытие крыши, карточка квартиры и бронирование |
| `fps-tour/` | `FirstPersonTourModal.vue`, `fpsTourClasses.ts` | Полноэкранный 3D-тур от 1-го лица по квартире с телепортами по комнатам |
| `auth/` | `AuthModal.vue`, `authModalClasses.ts` | Классический ID-вход: Google ID (Firebase popup), Яндекс ID, Facebook, Telegram, EU IDs |
| `checkin/` | `OnlineCheckInModal.vue`, `checkInClasses.ts` | Цифровой Online Check-in с сохранением в Firestore и генерацией PIN-кода смарт-замка |
| `account/` | `AccountPage.vue`, `accountClasses.ts` | Личный кабинет: профиль, избранные квартиры, активные бронирования и история Check-in |
| `admin/` | `AdminConsolePage.vue`, `adminClasses.ts` | Архитектурная диагностика 3 слоёв, таблица 12 биомов из `/api/v1/engine/config` и управление статусами квартир |
