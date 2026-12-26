<script setup lang="ts">
import { X, ShieldCheck, Loader2 } from 'lucide-vue-next';
import { useAppI18n } from '@frontend/i18n';
import { useAccountStore } from '@frontend/stores/useAccountStore';
import { authModalClasses } from '@frontend/modules/auth/authModalClasses';

const emit = defineEmits<{
  (e: 'success'): void;
}>();

const { t } = useAppI18n();
const {
  authModalOpen,
  authLoading,
  authError,
  providerStatus,
  closeAuthModal,
  loginWithGoogle,
  loginWithOAuthProvider,
  loginWithTelegram,
} = useAccountStore();

async function handleGoogle(): Promise<void> {
  const ok = await loginWithGoogle();
  if (ok) emit('success');
}

async function handleOAuth(provider: 'yandex' | 'facebook'): Promise<void> {
  const ok = await loginWithOAuthProvider(provider);
  if (ok) emit('success');
}

async function handleTelegram(): Promise<void> {
  const ok = await loginWithTelegram();
  if (ok) emit('success');
}

const otherProviders: Array<{
  id: 'yandex' | 'facebook';
  label: string;
}> = [
  { id: 'yandex', label: 'Яндекс ID' },
  { id: 'facebook', label: 'Facebook' },
];
</script>

<template>
  <Teleport to="body">
    <div v-if="authModalOpen" :class="authModalClasses.backdrop" @click.self="closeAuthModal">
      <div :class="authModalClasses.panel">
        <div :class="authModalClasses.header">
          <div>
            <h2 :class="authModalClasses.title">{{ t('auth.title') }}</h2>
            <p :class="authModalClasses.subtitle">{{ t('auth.subtitle') }}</p>
          </div>
          <button type="button" :class="authModalClasses.closeBtn" @click="closeAuthModal">
            <X class="size-4" />
          </button>
        </div>

        <div :class="authModalClasses.body">
          <button
            type="button"
            :disabled="authLoading"
            :class="authModalClasses.googleBtn"
            @click="handleGoogle"
          >
            <Loader2 v-if="authLoading" class="size-4 animate-spin" />
            <ShieldCheck v-else class="size-4 text-emerald-600" />
            <span>{{ t('auth.googleBtn') }}</span>
          </button>

          <div :class="authModalClasses.dividerRow">
            <div :class="authModalClasses.dividerLine" />
            <span :class="authModalClasses.dividerText">{{ t('auth.otherIds') }}</span>
            <div :class="authModalClasses.dividerLine" />
          </div>

          <div :class="authModalClasses.providerGrid">
            <button
              v-for="p in otherProviders"
              :key="p.id"
              type="button"
              :disabled="authLoading"
              :class="authModalClasses.providerBtn"
              @click="handleOAuth(p.id)"
            >
              <span>{{ p.label }}</span>
            </button>
            <button
              type="button"
              :disabled="authLoading"
              :class="authModalClasses.providerBtn"
              @click="handleTelegram"
            >
              <span>Telegram</span>
            </button>
          </div>

          <div v-if="authError" :class="authModalClasses.errorBox">
            {{ authError }}
          </div>

          <div :class="authModalClasses.euBox">
            <div :class="authModalClasses.euTitle">{{ t('auth.euIds') }}</div>
            <div :class="authModalClasses.euList">
              <span
                v-for="eu in providerStatus.euIds"
                :key="eu.id"
                :class="authModalClasses.euChip"
              >
                {{ eu.name }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>
