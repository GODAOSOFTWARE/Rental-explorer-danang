<script setup lang="ts">
import { reactive, ref, watch } from 'vue';
import { CheckCircle2, Eye, Heart, X } from 'lucide-vue-next';
import type { ApartmentRecord } from '@frontend/entities/apartment';
import { useAppI18n } from '@frontend/i18n';
import { useCurrencyStore } from '@frontend/stores/useCurrencyStore';
import { useResidenceStore } from '@frontend/stores/useResidenceStore';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import { explorerClasses } from '@frontend/modules/explorer/explorerClasses';

const props = defineProps<{
  apartment: ApartmentRecord | null;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'openFpsTour', apartmentId: string): void;
}>();

const { t } = useAppI18n();
const { formatUsd } = useCurrencyStore();
const { createBooking } = useResidenceStore();
const { isFavorite, toggleFavorite } = useAccountStore();

const booked = ref(false);
const form = reactive({
  guestName: '',
  email: '',
  contact: '',
  checkIn: new Date().toISOString().slice(0, 10),
  checkOut: new Date(Date.now() + 30 * 86_400_000).toISOString().slice(0, 10),
  guests: 2,
});

watch(
  () => props.apartment?.id,
  () => {
    booked.value = false;
  },
);

async function handleBook(): Promise<void> {
  if (!props.apartment || !form.guestName.trim()) return;
  await createBooking({
    apartmentId: props.apartment.id,
    apartmentCode: props.apartment.code,
    guestName: form.guestName.trim(),
    email: form.email.trim(),
    contact: form.contact.trim(),
    checkIn: form.checkIn,
    checkOut: form.checkOut,
    guests: form.guests,
    totalUsd: props.apartment.priceMonthlyUsd,
  });
  booked.value = true;
}
</script>

<template>
  <Teleport to="body">
    <template v-if="apartment">
      <div :class="explorerClasses.sheetBackdrop" @click="emit('close')" />
      <aside :class="explorerClasses.sheetPanel">
        <div :class="explorerClasses.sheetHeader">
          <div>
            <div class="font-mono text-xs font-semibold text-[var(--t-accent)]">
              UNIT {{ apartment.code }} · {{ t('dock.floor') }} {{ apartment.floor }}
            </div>
            <h2 :class="explorerClasses.sheetTitle">{{ apartment.title }}</h2>
            <p :class="explorerClasses.sheetSub">{{ apartment.viewLabel }}</p>
          </div>
          <button type="button" :class="explorerClasses.sheetClose" @click="emit('close')">
            <X class="size-4" />
          </button>
        </div>

        <div :class="explorerClasses.sheetBody">
          <img :src="apartment.photos[0]" :alt="apartment.title" :class="explorerClasses.sheetHeroImg" />

          <div class="flex items-center gap-2">
            <button
              type="button"
              :class="explorerClasses.outlineBtn"
              @click="emit('openFpsTour', apartment.id)"
            >
              <Eye class="size-4" />
              <span>{{ t('apt.fpsTour') }}</span>
            </button>
            <button
              type="button"
              :class="explorerClasses.outlineBtn"
              @click="toggleFavorite(apartment.id)"
            >
              <Heart
                class="size-4"
                :class="isFavorite(apartment.id) ? 'fill-rose-500 text-rose-500' : ''"
              />
              <span>{{ isFavorite(apartment.id) ? 'Saved' : 'Save' }}</span>
            </button>
          </div>

          <div :class="explorerClasses.specGrid">
            <div :class="explorerClasses.specCard">
              <div :class="explorerClasses.specVal">{{ apartment.areaSqm }} m²</div>
              <div :class="explorerClasses.specLbl">{{ t('apt.area') }}</div>
            </div>
            <div :class="explorerClasses.specCard">
              <div :class="explorerClasses.specVal">{{ formatUsd(apartment.priceMonthlyUsd) }}</div>
              <div :class="explorerClasses.specLbl">{{ t('apt.perMonth') }}</div>
            </div>
            <div :class="explorerClasses.specCard">
              <div :class="explorerClasses.specVal">{{ formatUsd(apartment.priceNightlyUsd) }}</div>
              <div :class="explorerClasses.specLbl">{{ t('apt.perNight') }}</div>
            </div>
          </div>

          <p class="text-xs leading-relaxed text-[var(--t-muted)]">
            {{ apartment.description }}
          </p>

          <div>
            <div class="mb-2 text-xs font-semibold text-[var(--t-ink)]">{{ t('apt.amenities') }}</div>
            <div :class="explorerClasses.amenityRow">
              <span v-for="item in apartment.amenities" :key="item" :class="explorerClasses.amenityTag">
                {{ item }}
              </span>
            </div>
          </div>

          <!-- Booking Form -->
          <div :class="explorerClasses.bookingBox">
            <div :class="explorerClasses.bookingTitle">{{ t('apt.bookingTitle') }}</div>

            <div v-if="booked" class="flex items-center gap-2 rounded-xl bg-emerald-500/15 p-3 text-xs text-emerald-300">
              <CheckCircle2 class="size-4 shrink-0" />
              <span>Бронирование Unit {{ apartment.code }} сохранено в личном кабинете!</span>
            </div>

            <form v-else class="space-y-2.5" @submit.prevent="handleBook">
              <div class="grid grid-cols-2 gap-2">
                <input v-model="form.checkIn" type="date" required :class="explorerClasses.input" />
                <input v-model="form.checkOut" type="date" required :class="explorerClasses.input" />
              </div>
              <input v-model="form.guestName" type="text" required :placeholder="t('apt.fullName')" :class="explorerClasses.input" />
              <input v-model="form.contact" type="text" :placeholder="t('apt.phone')" :class="explorerClasses.input" />
              <button
                type="submit"
                :disabled="apartment.status === 'occupied'"
                :class="explorerClasses.primaryBtn"
              >
                {{ apartment.status === 'occupied' ? t('apt.occupiedBtn') : t('apt.bookBtn') }}
              </button>
            </form>
          </div>
        </div>
      </aside>
    </template>
  </Teleport>
</template>
