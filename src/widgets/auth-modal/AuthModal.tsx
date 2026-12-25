import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Loader2,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import { useFirebaseAuth } from '@/src/app/providers/FirebaseAuthProvider';
import { useAccount, type AuthProviderKind } from '@/src/app/providers/AccountProvider';
import {
  EuIdIcon,
  FacebookIcon,
  GoogleIcon,
  InstagramIcon,
  TelegramIcon,
  ThreadsIcon,
  VkIcon,
  YandexIcon,
} from './ProviderIcons';

interface AuthModalProps {
  onSuccess?: () => void;
}

function mapFirebaseError(err: unknown, lang: 'ru' | 'vi' | 'en'): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('auth/popup-closed-by-user')) {
    return lang === 'vi'
      ? 'Cửa sổ đăng nhập đã bị đóng.'
      : lang === 'en'
        ? 'Sign-in popup was closed.'
        : 'Окно авторизации было закрыто.';
  }
  if (raw.includes('auth/too-many-requests')) {
    return lang === 'vi'
      ? 'Quá nhiều lần thử. Vui lòng thử lại sau ít phút.'
      : lang === 'en'
        ? 'Too many attempts. Please try again shortly.'
        : 'Слишком много попыток. Попробуйте через пару минут.';
  }
  return raw;
}

export function AuthModal({ onSuccess }: AuthModalProps) {
  const { lang } = useI18n();
  const { signInGoogle } = useFirebaseAuth();
  const {
    authModalOpen,
    closeAuthModal,
    refreshExternalSession,
  } = useAccount();

  const [busyProvider, setBusyProvider] = useState<AuthProviderKind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [setupHint, setSetupHint] = useState<string | null>(null);
  const [tgState, setTgState] = useState<{ token: string; botUrl: string } | null>(null);

  const popupRef = useRef<Window | null>(null);
  const popupPollRef = useRef<number | null>(null);
  const tgPollRef = useRef<number | null>(null);

  const stopPopupPoll = () => {
    if (popupPollRef.current !== null) {
      window.clearInterval(popupPollRef.current);
      popupPollRef.current = null;
    }
  };

  const stopTgPoll = () => {
    if (tgPollRef.current !== null) {
      window.clearInterval(tgPollRef.current);
      tgPollRef.current = null;
    }
  };

  useEffect(() => {
    if (!authModalOpen) {
      stopPopupPoll();
      stopTgPoll();
      setTgState(null);
      setError(null);
      setNotice(null);
      setSetupHint(null);
      setBusyProvider(null);
    }
  }, [authModalOpen]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!popupRef.current || event.source !== popupRef.current) return;
      const data = event.data as { type?: string; error?: string } | null;
      if (data?.type === 'OAUTH_AUTH_SUCCESS') {
        stopPopupPoll();
        popupRef.current = null;
        setBusyProvider(null);
        setError(null);
        void refreshExternalSession().then((u) => {
          if (u) {
            closeAuthModal();
            onSuccess?.();
          }
        });
      } else if (data?.type === 'OAUTH_AUTH_ERROR') {
        stopPopupPoll();
        popupRef.current = null;
        setBusyProvider(null);
        setError(data.error || 'OAuth failed');
      }
    };
    window.addEventListener('message', handleMessage);
    return () => {
      window.removeEventListener('message', handleMessage);
      stopPopupPoll();
      stopTgPoll();
    };
  }, [closeAuthModal, onSuccess, refreshExternalSession]);

  if (!authModalOpen) return null;

  const c =
    lang === 'vi'
      ? {
          titleLogin: 'Đăng nhập qua tài khoản ID',
          subtitle: 'Quản lý đặt phòng, căn hộ yêu thích, hồ sơ cư dân và Check-in Online',
          primaryCta: 'Tiếp tục với Google ID',
          primaryTag: 'Sẵn sàng ngay',
          otherIds: 'Hoặc đăng nhập qua mạng xã hội & ID',
          tgWaiting: 'Mở bot Telegram, nhấn Start để xác nhận đăng nhập — cửa sổ này sẽ tự cập nhật.',
          tgOpenBtn: 'Mở bot Telegram',
          tgCancel: 'Hủy',
          secureNote: 'Đăng nhập trực tiếp qua trang xác nhận chính thức của tài khoản. Chúng tôi không lưu mật khẩu của bạn.',
          popupBlocked: 'Trình duyệt đã chặn cửa sổ popup. Vui lòng cho phép popup cho trang web này.',
        }
      : lang === 'en'
        ? {
            titleLogin: 'Sign in with your ID',
            subtitle: 'Manage bookings, favorites, resident profile, and Online Check-in',
            primaryCta: 'Continue with Google ID',
            primaryTag: 'Instant',
            otherIds: 'Social & Digital ID accounts',
            tgWaiting: 'Open our Telegram bot and press Start to confirm — this window updates automatically.',
            tgOpenBtn: 'Open Telegram Bot',
            tgCancel: 'Cancel',
            secureNote: 'Classic account authorization via official provider consent screen. We never see or store your passwords.',
            popupBlocked: 'Popup was blocked by your browser. Please allow popups for this site.',
          }
        : {
            titleLogin: 'Вход по ID аккаунта',
            subtitle: 'Бронирования, избранные квартиры, личный кабинет и Check-in Online',
            primaryCta: 'Войти через Google ID',
            primaryTag: 'Мгновенно',
            otherIds: 'Соцсети и цифровые ID',
            tgWaiting: 'Откройте бота в Telegram и нажмите Start для подтверждения — кабинет откроется автоматически.',
            tgOpenBtn: 'Открыть Telegram-бота',
            tgCancel: 'Отмена',
            secureNote: 'Классический вход через официальную страницу разрешения вашего аккаунта. Пароли не передаются и не хранятся.',
            popupBlocked: 'Браузер заблокировал всплывающее окно. Разрешите popup для этого сайта.',
          };

  const handleGoogleLogin = async () => {
    setError(null);
    setNotice(null);
    setSetupHint(null);
    setBusyProvider('google');
    try {
      await signInGoogle();
      closeAuthModal();
      onSuccess?.();
    } catch (err) {
      setError(mapFirebaseError(err, lang));
    } finally {
      setBusyProvider(null);
    }
  };

  const handleOAuthPopup = async (
    provider: 'yandex' | 'vk' | 'facebook' | 'instagram' | 'threads',
  ) => {
    setError(null);
    setNotice(null);
    setSetupHint(null);
    setBusyProvider(provider);
    try {
      const resp = await fetch(`/api/auth/url/${provider}`, { credentials: 'include' });
      const data = (await resp.json()) as {
        url?: string;
        error?: string;
        setupRequired?: boolean;
        callbackUrl?: string;
      };
      if (!resp.ok || !data.url) {
        if (data.setupRequired) {
          const cbUrl = data.callbackUrl || `${window.location.origin}/auth/callback/${provider}`;
          setSetupHint(
            lang === 'en'
              ? `To let ${provider.toUpperCase()} open its official "Allow access" page, link its OAuth App ID once in AI Studio Secrets with Callback URL: ${cbUrl}`
              : `Чтобы ${provider.toUpperCase()} открывал официальную страницу «Разрешить доступ» (как Google), подключите OAuth App ID приложения один раз с Callback URL: ${cbUrl}`,
          );
        } else {
          setError(data.error || 'OAuth unavailable');
        }
        setBusyProvider(null);
        return;
      }

      const popup = window.open(data.url, 'oauth_popup', 'width=560,height=680');
      if (!popup) {
        setBusyProvider(null);
        setError(c.popupBlocked);
        return;
      }
      popupRef.current = popup;
      stopPopupPoll();
      popupPollRef.current = window.setInterval(() => {
        if (!popup.closed) return;
        stopPopupPoll();
        popupRef.current = null;
        setBusyProvider(null);
        void refreshExternalSession().then((u) => {
          if (u) {
            closeAuthModal();
            onSuccess?.();
          }
        });
      }, 500);
    } catch (err) {
      setBusyProvider(null);
      setError(err instanceof Error ? err.message : 'OAuth error');
    }
  };

  const handleTelegramStart = async () => {
    setError(null);
    setNotice(null);
    setSetupHint(null);
    setBusyProvider('telegram');
    try {
      const resp = await fetch('/api/auth/telegram/start', {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = (await resp.json()) as {
        token?: string;
        botUrl?: string;
        error?: string;
        setupRequired?: boolean;
      };
      if (!resp.ok || !data.token || !data.botUrl) {
        if (data.setupRequired) {
          setSetupHint(
            lang === 'en'
              ? `Connect your Telegram Bot in AI Studio Secrets to enable instant Telegram authorization. Webhook: ${window.location.origin}/api/auth/telegram/webhook`
              : `Для авторизации через Telegram подключите Telegram-бота в настройках окружения. Webhook: ${window.location.origin}/api/auth/telegram/webhook`,
          );
        } else {
          setError(data.error || 'Telegram login unavailable');
        }
        setBusyProvider(null);
        return;
      }

      setTgState({ token: data.token, botUrl: data.botUrl });
      stopTgPoll();
      tgPollRef.current = window.setInterval(async () => {
        try {
          const poll = await fetch(`/api/auth/telegram/poll?token=${encodeURIComponent(data.token!)}`, {
            credentials: 'include',
          });
          if (!poll.ok) return;
          const p = (await poll.json()) as { status?: string };
          if (p.status === 'verified') {
            stopTgPoll();
            setTgState(null);
            setBusyProvider(null);
            await refreshExternalSession();
            closeAuthModal();
            onSuccess?.();
          } else if (p.status === 'expired') {
            stopTgPoll();
            setTgState(null);
            setBusyProvider(null);
            setError(
              lang === 'vi'
                ? 'Phiên Telegram đã hết hạn. Vui lòng thử lại.'
                : lang === 'en'
                  ? 'Telegram login session expired. Please try again.'
                  : 'Время ожидания Telegram истекло. Попробуйте ещё раз.',
            );
          }
        } catch {
          // Ignore transient polling failures
        }
      }, 1500);
    } catch (err) {
      setBusyProvider(null);
      setError(err instanceof Error ? err.message : 'Telegram error');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={closeAuthModal}
    >
      <div
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-[#0B2545] text-white px-6 py-4 flex items-start justify-between gap-4">
          <div>
            <h2 id="auth-modal-title" className="text-base font-bold leading-tight">
              {c.titleLogin}
            </h2>
            <p className="text-xs text-sky-100/85 mt-1 leading-snug">{c.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={closeAuthModal}
            className="h-8 w-8 flex items-center justify-center rounded-lg text-white/80 hover:bg-white/15 cursor-pointer shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          {error && (
            <div className="flex items-start gap-2 p-3 text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-xl" role="alert">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span className="leading-snug">{error}</span>
            </div>
          )}

          {notice && (
            <div className="flex items-start gap-2 p-3 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-xl">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <span className="leading-snug">{notice}</span>
            </div>
          )}

          {setupHint && (
            <div className="p-3 text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-xl leading-relaxed break-words">
              {setupHint}
            </div>
          )}

          {tgState ? (
            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 space-y-3 text-center">
              <TelegramIcon className="w-9 h-9 mx-auto" />
              <p className="text-xs text-slate-700 leading-relaxed">{c.tgWaiting}</p>
              <div className="flex items-center justify-center gap-2">
                <a
                  href={tgState.botUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-semibold text-white bg-[#26A5E4] hover:bg-[#1E8FC8] rounded-lg inline-flex items-center gap-1.5"
                >
                  <span>{c.tgOpenBtn}</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => {
                    stopTgPoll();
                    setTgState(null);
                    setBusyProvider(null);
                  }}
                  className="px-3 py-2 text-xs font-medium text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                >
                  {c.tgCancel}
                </button>
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] text-sky-700">
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>{lang === 'en' ? 'Waiting for confirmation...' : 'Ожидаем подтверждение...'}</span>
              </div>
            </div>
          ) : (
            <>
              {/* Primary 1-Click Instant ID: Google ID */}
              <button
                type="button"
                disabled={busyProvider !== null}
                onClick={handleGoogleLogin}
                className="w-full px-4 py-3 border-2 border-[#0F52BA] bg-[#0F52BA] hover:bg-[#0B3E8C] text-white rounded-xl text-sm font-bold flex items-center justify-between gap-3 transition-colors cursor-pointer disabled:opacity-60 shadow-sm"
              >
                <span className="inline-flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-full bg-white flex items-center justify-center shrink-0">
                    {busyProvider === 'google' ? (
                      <Loader2 className="w-4 h-4 animate-spin text-[#0F52BA]" />
                    ) : (
                      <GoogleIcon className="w-4 h-4" />
                    )}
                  </span>
                  <span>{c.primaryCta}</span>
                </span>
                <span className="text-[11px] font-semibold bg-white/15 px-2 py-0.5 rounded-md">
                  {c.primaryTag}
                </span>
              </button>

              {/* Divider */}
              <div className="relative flex items-center justify-center py-0.5">
                <span className="w-full border-t border-slate-200" />
                <span className="px-3 bg-white text-[11px] font-medium text-slate-400 whitespace-nowrap absolute">
                  {c.otherIds}
                </span>
              </div>

              {/* Social & ID Accounts (Direct OAuth consent redirect) */}
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuthPopup('vk')}
                  className="px-3 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyProvider === 'vk' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  ) : (
                    <VkIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>VK ID</span>
                </button>

                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuthPopup('yandex')}
                  className="px-3 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyProvider === 'yandex' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  ) : (
                    <YandexIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>Яндекс ID</span>
                </button>

                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuthPopup('instagram')}
                  className="px-3 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyProvider === 'instagram' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  ) : (
                    <InstagramIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>Instagram</span>
                </button>

                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuthPopup('threads')}
                  className="px-3 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyProvider === 'threads' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  ) : (
                    <ThreadsIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>Threads</span>
                </button>

                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={() => handleOAuthPopup('facebook')}
                  className="px-3 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyProvider === 'facebook' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  ) : (
                    <FacebookIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>Facebook</span>
                </button>

                <button
                  type="button"
                  disabled={busyProvider !== null}
                  onClick={handleTelegramStart}
                  className="px-3 py-2.5 border border-slate-200 bg-white hover:bg-slate-50 rounded-xl text-xs font-semibold text-slate-800 flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyProvider === 'telegram' ? (
                    <Loader2 className="w-4 h-4 animate-spin text-slate-500" />
                  ) : (
                    <TelegramIcon className="w-4 h-4 shrink-0" />
                  )}
                  <span>Telegram</span>
                </button>
              </div>

              {/* European Digital IDs (In Development) */}
              <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <EuIdIcon className="w-4 h-4 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-semibold text-slate-800 truncate">
                      eIDAS · BankID · FranceConnect · BundID
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {lang === 'en' ? 'European Digital IDs' : 'Европейские цифровые ID'}
                    </div>
                  </div>
                </div>
                <span className="text-[10px] font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-md shrink-0">
                  {lang === 'en' ? 'In dev' : 'В разработке'}
                </span>
              </div>
            </>
          )}

          <div className="flex items-start gap-2 text-[11px] text-slate-500 pt-1 border-t border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span className="leading-snug">{c.secureNote}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
