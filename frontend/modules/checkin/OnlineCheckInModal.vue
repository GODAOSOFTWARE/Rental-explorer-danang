<script setup lang="ts">
import { reactive, ref } from 'vue';
import { CheckCircle2, KeyRound, X } from 'lucide-vue-next';
import { useAppI18n } from '@frontend/i18n';
import { useResidenceStore, type CheckInEntry } from '@frontend/stores/useResidenceStore';
import { checkInClasses } from '@frontend/modules/checkin/checkInClasses';

defineProps<{
  open: boolean;
}>();

const emit = defineEmits<{
  (e: 'close'): void;
}>();

const { t } = useAppI18n();
const { apartments, createCheckIn } = useResidenceStore();

const form = reactive({
  apartmentCode: apartments.value[0]?.code || '101',
  fullName: '',
  passportNumber: '',
  nationality: 'Russia / International',
  arrivalDate: new Date().toISOString().slice(0, 10),
  contact: '',
});

const created = ref<CheckInEntry | null>(null);
const submitting = ref(false);

async function handleSubmit(): Promise<void> {
  if (!form.fullName.trim() || !form.passportNumber.trim()) return;
  submitting.value = true;
  try {
    created.value = await createCheckIn({
      apartmentCode: form.apartmentCode,
      fullName: form.fullName.trim(),
      passportNumber: form.passportNumber.trim(),
      nationality: form.nationality.trim(),
      arrivalDate: form.arrivalDate,
      contact: form.contact.trim(),
    });
  } finally {
    submitting.value = false;
  }
}

function resetAndClose(): void {
  created.value = null;
  emit('close');
}
</script>

<template>
  <Teleport to="body">
    <div v-if="open" :class="checkInClasses.backdrop" @click.self="resetAndClose">
      <div :class="checkInClasses.panel">
        <div :class="checkInClasses.header">
          <div>
            <h2 :class="checkInClasses.title">{{ t('checkin.title') }}</h2>
            <p :class="checkInClasses.subtitle">{{ t('checkin.subtitle') }}</p>
          </div>
          <button type="button" :class="checkInClasses.closeBtn" @click="resetAndClose">
            <X class="size-4" />
          </button>
        </div>

        <div v-if="created" class="p-5">
          <div :class="checkInClasses.successBox">
            <CheckCircle2 class="size-10 text-emerald-400" />
            <div class="text-sm font-semibold text-[var(--t-ink)]">{{ t('checkin.success') }}</div>
            <div :class="checkInClasses.pinBadge">{{ created.pinCode }}</div>
            <div class="text-xs text-[var(--t-muted)]">
              UNIT {{ created.apartmentCode }} · {{ created.fullName }} · {{ created.arrivalDate }}
            </div>
            <button type="button" :class="checkInClasses.submitBtn" @click="resetAndClose">
              OK
            </button>
          </div>
        </div>

        <form v-else :class="checkInClasses.form" @submit.prevent="handleSubmit">
          <div :class="checkInClasses.row2">
            <div>
              <label :class="checkInClasses.label">Apartment</label>
              <select v-model="form.apartmentCode" :class="checkInClasses.input">
                <option v-for="apt in apartments" :key="apt.id" :value="apt.code">
                  Unit {{ apt.code }} — {{ apt.title }}
                </option>
              </select>
            </div>
            <div>
              <label :class="checkInClasses.label">{{ t('apt.checkIn') }}</label>
              <input v-model="form.arrivalDate" type="date" required :class="checkInClasses.input" />
            </div>
          </div>

          <div>
            <label :class="checkInClasses.label">{{ t('apt.fullName') }}</label>
            <input v-model="form.fullName" type="text" required placeholder="Ivan Petrov" :class="checkInClasses.input" />
          </div>

          <div :class="checkInClasses.row2">
            <div>
              <label :class="checkInClasses.label">Passport / ID</label>
              <input v-model="form.passportNumber" type="text" required placeholder="75 1234567" :class="checkInClasses.input" />
            </div>
            <div>
              <label :class="checkInClasses.label">{{ t('apt.phone') }}</label>
              <input v-model="form.contact" type="text" placeholder="@username / +84..." :class="checkInClasses.input" />
            </div>
          </div>

          <button type="submit" :disabled="submitting" :class="checkInClasses.submitBtn">
            <KeyRound class="size-4" />
            <span>{{ t('checkin.submit') }}</span>
          </button>
        </form>
      </div>
    </div>
  </Teleport>
</template>
