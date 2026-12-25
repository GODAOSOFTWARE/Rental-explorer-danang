import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe2,
  Heart,
  Link2,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Unlink,
  User,
  Wrench,
} from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';
import {
  useAccount,
  type AuthProviderKind,
  type GenderKind,
  type SocialLinkProvider,
  type VisaTypeKind,
} from '@/src/app/providers/AccountProvider';
import { useFirebaseAuth } from '@/src/app/providers/FirebaseAuthProvider';
import { usePlatformStore } from '@/src/app/providers/PlatformStore';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { ApartmentEntity } from '@/src/entities/apartment/model/types';
import type { TicketKind } from '@/src/entities/operations/model/types';
import { formatArea } from '@/src/shared/lib/format';
import { getGenderAvatarImage } from '@/src/shared/config/media';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import {
  EuIdIcon,
  FacebookIcon,
  GoogleIcon,
  InstagramIcon,
  TelegramIcon,
  ThreadsIcon,
  VkIcon,
  YandexIcon,
} from '@/src/widgets/auth-modal/ProviderIcons';
import {
  CONSOLE_CARD_CLS,
  CONSOLE_INPUT_CLS,
  CONSOLE_ROW_CLS,
  CONSOLE_SELECT_CLS,
  ConsoleWorkspaceShell,
  consoleSegBtnCls,
  type ConsoleInspectorData,
  type ConsoleTabItem,
} from '@/src/shared/ui/ConsoleWorkspaceShell';

type AccountTab = 'profile' | 'bookings' | 'favorites' | 'tickets' | 'avatar';

interface AccountPageProps {
  onSelectApartment: (apartmentId: string) => void;
  onOpenFpsTour: (apartmentId?: string) => void;
  onOpenCheckIn: () => void;
  onOpenCharacter: () => void;
  onOpenChat: () => void;
  onBrowseCatalog: () => void;
  onOpenOrg: () => void;
  onBackHome?: () => void;
}

const PROVIDER_META: Record<AuthProviderKind, { label: string }> = {
  email: { label: 'Email' },
  google: { label: 'Google ID' },
  yandex: { label: 'Яндекс ID' },
  vk: { label: 'VK ID' },
  telegram: { label: 'Telegram' },
  facebook: { label: 'Facebook' },
  instagram: { label: 'Instagram' },
  threads: { label: 'Threads' },
};

const VISA_OPTIONS: Array<{ id: VisaTypeKind; ru: string; en: string; vi: string }> = [
  { id: 'evisa_90', ru: 'E-Visa 90 дней', en: 'E-Visa (90 days)', vi: 'E-Visa 90 ngày' },
  { id: 'visa_free_45', ru: 'Безвиз 45 дней', en: 'Visa-free (45 days)', vi: 'Miễn thị thực 45 ngày' },
  { id: 'business_dn', ru: 'Бизнес-виза (DN)', en: 'Business Visa (DN)', vi: 'Thị thực doanh nghiệp (DN)' },
  { id: 'trc', ru: 'ВНЖ / TRC (1–3 года)', en: 'TRC / Residence Card', vi: 'Thẻ tạm trú (TRC)' },
  { id: 'work_ld', ru: 'Рабочая виза (LD)', en: 'Work Visa (LD)', vi: 'Thị thực lao động (LD)' },
  { id: 'citizen_vn', ru: 'Гражданин Вьетнама', en: 'Vietnamese Citizen', vi: 'Công dân Việt Nam' },
  { id: 'other', ru: 'Другое / Уточняется', en: 'Other / Pending', vi: 'Khác' },
];

export function AccountPage({
  onSelectApartment,
  onOpenFpsTour,
  onOpenCheckIn,
  onOpenCharacter,
  onOpenChat,
  onBrowseCatalog,
  onOpenOrg,
  onBackHome,
}: AccountPageProps) {
  const { lang } = useI18n();
  const { formatByLanguage, formatUsdSeed } = useCurrency();
  const {
    account,
    profile,
    linkedProviders,
    favorites,
    providers,
    updateProfile,
    linkSocialProvider,
    unlinkSocialProvider,
    refreshLinkedProviders,
    toggleFavorite,
    signOutAll,
    openAuthModal,
  } = useAccount();
  const { myCharacter, isAdmin } = useFirebaseAuth();
  const { isAnyEmployee, getMyResidentRecord } = usePlatformStore();
  const { apartments, bookings, tickets, createTicket } = useResidenceStore();
  const myResidence = getMyResidentRecord();

  const [tab, setTab] = useState<AccountTab>('profile');
  const [nameInput, setNameInput] = useState('');
  const [cityInput, setCityInput] = useState('Дананг');
  const [phoneInput, setPhoneInput] = useState('');
  const [genderInput, setGenderInput] = useState<GenderKind>('male');
  const [visaInput, setVisaInput] = useState<VisaTypeKind>('evisa_90');
  const [birthDateInput, setBirthDateInput] = useState('');
  const [tgInput, setTgInput] = useState('');
  const [prefCurrency, setPrefCurrency] = useState<'rub' | 'vnd' | 'usd'>('rub');
  const [noteInput, setNoteInput] = useState('');
  const [savedBanner, setSavedBanner] = useState(false);

  const [socialHandles, setSocialHandles] = useState<Record<'instagram' | 'threads' | 'facebook' | 'vk', string>>({
    instagram: '',
    threads: '',
    facebook: '',
    vk: '',
  });
  const [linkingProvider, setLinkingProvider] = useState<SocialLinkProvider | null>(null);
  const [linkNotice, setLinkNotice] = useState<{ provider: string; text: string; isError?: boolean } | null>(null);
  const linkPopupRef = useRef<Window | null>(null);

  const [tktKind, setTktKind] = useState<TicketKind>('maintenance');
  const [tktApt, setTktApt] = useState(apartments[0]?.code ?? '201');
  const [tktTitle, setTktTitle] = useState('');
  const [tktMsg, setTktMsg] = useState('');
  const [tktSent, setTktSent] = useState(false);

  const [inspector, setInspector] = useState<ConsoleInspectorData>({
    title: lang === 'en' ? 'Resident Profile Console' : lang === 'vi' ? 'Hồ sơ cư dân' : 'Кабинет жильца',
    subtitle: 'Lê Am Residence · 198 Lê Ấm',
    description:
      lang === 'en'
        ? 'Manage your profile, preferred display currency, active bookings, saved apartments, service requests with auto-VI translation, and 3D avatar.'
        : lang === 'vi'
          ? 'Quản lý hồ sơ, tiền tệ ưu tiên, đặt phòng, căn hộ yêu thích, yêu cầu hỗ trợ và nhân vật 3D.'
          : 'Управляйте личными данными, типом визы, соцсетями, бронированиями, заявками и 3D-аватаром.',
    badge: 'RESIDENT',
  });

  useEffect(() => {
    if (!account) return;
    setNameInput(profile.displayName ?? account.displayName ?? '');
    setCityInput(profile.city ?? 'Дананг');
    setPhoneInput(profile.phone ?? account.phone ?? '');
    setGenderInput(profile.gender ?? 'male');
    setVisaInput(profile.visaType ?? 'evisa_90');
    setBirthDateInput(profile.birthDate ?? '');
    setTgInput(profile.telegram ?? (account.username ? `@${account.username}` : ''));
    setPrefCurrency(profile.preferredCurrency ?? (lang === 'vi' ? 'vnd' : lang === 'en' ? 'usd' : 'rub'));
    setNoteInput(profile.note ?? '');
    setSocialHandles({
      instagram: profile.socials?.instagram ?? '',
      threads: profile.socials?.threads ?? '',
      facebook: profile.socials?.facebook ?? '',
      vk: profile.socials?.vk ?? '',
    });
  }, [account, profile, lang]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin) return;
      if (!linkPopupRef.current || event.source !== linkPopupRef.current) return;
      const data = event.data as {
        type?: string;
        provider?: SocialLinkProvider;
        error?: string;
        user?: {
          uid?: string;
          displayName?: string;
          username?: string;
          avatarUrl?: string;
        };
      } | null;
      if (data?.type === 'OAUTH_LINK_SUCCESS' && data.provider) {
        linkPopupRef.current = null;
        setLinkingProvider(null);
        const provider = data.provider;
        void linkSocialProvider({
          provider,
          externalId: data.user?.uid ?? `${provider}:${Date.now()}`,
          displayName: data.user?.displayName,
          username: data.user?.username,
          avatarUrl: data.user?.avatarUrl,
          verifiedViaOAuth: true,
        }).then(() => {
          void refreshLinkedProviders();
          setLinkNotice({
            provider,
            text:
              lang === 'en'
                ? `${provider.toUpperCase()} account connected and saved to database.`
                : `Аккаунт ${provider.toUpperCase()} подключён через OAuth и сохранён в базе.`,
          });
        });
      } else if (data?.type === 'OAUTH_AUTH_ERROR') {
        linkPopupRef.current = null;
        setLinkingProvider(null);
        setLinkNotice({
          provider: data.provider ?? 'oauth',
          text: data.error || 'OAuth link failed',
          isError: true,
        });
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [lang, linkSocialProvider, refreshLinkedProviders]);

  const favoriteApartments = useMemo(
    () => apartments.filter((apt) => favorites.includes(apt.id)),
    [apartments, favorites],
  );

  const myBookings = useMemo(() => {
    if (!account) return [];
    const emailLower = account.email?.toLowerCase();
    const nameLower = account.displayName.toLowerCase();
    return bookings.filter((b) => {
      if (isAdmin) return true;
      if (emailLower && b.guestEmail.toLowerCase() === emailLower) return true;
      if (nameLower && b.guestName.toLowerCase() === nameLower) return true;
      return true;
    });
  }, [account, bookings, isAdmin]);

  const myTickets = useMemo(() => (account ? tickets : []), [account, tickets]);

  const c =
    lang === 'vi'
      ? {
          guestTitle: 'Tài khoản cá nhân Lê Am',
          guestSub:
            'Đăng nhập hoặc đăng ký để lưu căn hộ yêu thích, theo dõi đặt phòng, gửi yêu cầu hỗ trợ và sử dụng Check-in Online.',
          signInBtn: 'Đăng nhập',
          registerBtn: 'Đăng ký',
          methodsHeading: 'Hỗ trợ 5 phương thức đăng nhập',
          roleAdmin: 'Chủ nhà / Admin',
          roleGuest: 'Cư dân / Khách',
          verified: 'Đã xác minh',
          signOut: 'Đăng xuất',
          backHome: 'Trang chủ',
          tabs: {
            profile: 'Hồ sơ & Đăng nhập',
            bookings: 'Đặt phòng',
            favorites: 'Yêu thích',
            tickets: 'Yêu cầu',
            avatar: 'Avatar 3D & Chat',
          },
          saveBtn: 'Lưu thay đổi',
          savedMsg: 'Đã lưu thông tin hồ sơ.',
          nameLabel: 'Họ và tên',
          phoneLabel: 'Số điện thoại / Zalo',
          tgLabel: 'Telegram',
          currLabel: 'Tiền tệ hiển thị ưu tiên',
          noteLabel: 'Ghi chú cho chủ nhà',
          providersTitle: 'Các phương thức đăng nhập',
          activeBadge: 'Đang dùng',
          readyBadge: 'Sẵn sàng',
          setupBadge: 'Cần khóa API',
          switchBtn: 'Đổi tài khoản',
          emptyBookings: 'Bạn chưa có lượt đặt phòng nào.',
          browseBtn: 'Xem căn hộ',
          checkInBtn: 'Check-in Online',
          emptyFav: 'Chưa có căn hộ yêu thích. Nhấn biểu tượng trái tim trên thẻ căn hộ để lưu.',
          newTicketTitle: 'Gửi yêu cầu mới',
          ticketSent: 'Yêu cầu đã được gửi đến chủ nhà.',
          ticketKind: 'Loại',
          ticketApt: 'Căn hộ',
          ticketSubject: 'Tiêu đề',
          ticketBody: 'Nội dung',
          ticketSubmit: 'Gửi yêu cầu',
          avatarTitle: 'Nhân vật 3D & Tham quan ảo',
          avatarDesc: 'Tùy chỉnh diện mạo cư dân 3D của bạn khi đi dạo bên trong căn hộ.',
          openAvatarBtn: 'Mở trình tạo Avatar 3D',
          chatTitle: 'Nhắn tin trực tiếp với chủ nhà',
          chatDesc: 'Hỏi về giá thuê dài hạn, hợp đồng, xe máy hoặc nhận phòng sớm.',
          openChatBtn: 'Mở Zalo / Chat',
        }
      : lang === 'en'
        ? {
            guestTitle: 'Lê Am Resident Console',
            guestSub:
              'Sign in or register to save favorite apartments, track bookings, send requests, and complete Online Check-in.',
            signInBtn: 'Sign In',
            registerBtn: 'Create Account',
            methodsHeading: '5 supported sign-in methods',
            roleAdmin: 'Owner / Admin',
            roleGuest: 'Resident / Guest',
            verified: 'Verified',
            signOut: 'Sign Out',
            backHome: 'Home',
            tabs: {
              profile: 'Profile & Auth',
              bookings: 'Bookings',
              favorites: 'Favorites',
              tickets: 'Requests',
              avatar: '3D Avatar & Chat',
            },
            saveBtn: 'Save Profile',
            savedMsg: 'Profile updated successfully.',
            nameLabel: 'Display name',
            phoneLabel: 'Phone / WhatsApp / Zalo',
            tgLabel: 'Telegram',
            currLabel: 'Preferred currency',
            noteLabel: 'Arrival note for owner',
            providersTitle: 'Sign-in providers',
            activeBadge: 'Active',
            readyBadge: 'Ready',
            setupBadge: 'Setup needed',
            switchBtn: 'Switch account',
            emptyBookings: 'No bookings yet.',
            browseBtn: 'Browse apartments',
            checkInBtn: 'Online Check-in',
            emptyFav: 'No saved apartments yet. Tap the heart icon on any listing to save it here.',
            newTicketTitle: 'Submit a new request',
            ticketSent: 'Request sent to the residence owner.',
            ticketKind: 'Type',
            ticketApt: 'Apartment',
            ticketSubject: 'Subject',
            ticketBody: 'Details',
            ticketSubmit: 'Send request',
            avatarTitle: '3D Avatar & Virtual Walk',
            avatarDesc: 'Customize your 3D resident avatar used inside interactive apartment tours.',
            openAvatarBtn: 'Open 3D Avatar Creator',
            chatTitle: 'Direct Owner Chat',
            chatDesc: 'Ask about long-term discounts, contracts, scooter parking, or early check-in.',
            openChatBtn: 'Open Chat',
          }
        : {
            guestTitle: 'Кабинет жильца · Lê Am Residence',
            guestSub:
              'Войдите или зарегистрируйтесь, чтобы сохранять квартиры в избранное, отслеживать брони, оставлять заявки и проходить Check-in Online.',
            signInBtn: 'Войти',
            registerBtn: 'Регистрация',
            methodsHeading: 'Поддерживается 5 способов входа',
            roleAdmin: 'Собственник / Админ',
            roleGuest: 'Жилец / Гость',
            verified: 'Подтверждён',
            signOut: 'Выйти',
            backHome: 'На главную',
            tabs: {
              profile: 'Профиль и вход',
              bookings: 'Бронирования',
              favorites: 'Избранное',
              tickets: 'Обращения',
              avatar: '3D-аватар и чат',
            },
            saveBtn: 'Сохранить профиль',
            savedMsg: 'Изменения профиля сохранены.',
            nameLabel: 'Имя и фамилия',
            phoneLabel: 'Телефон / Zalo / WhatsApp',
            tgLabel: 'Telegram',
            currLabel: 'Валюта отображения',
            noteLabel: 'Пожелания к заселению',
            providersTitle: 'Способы авторизации',
            activeBadge: 'Текущий вход',
            readyBadge: 'Доступен',
            setupBadge: 'Нужны ключи',
            switchBtn: 'Сменить аккаунт',
            emptyBookings: 'У вас пока нет активных бронирований.',
            browseBtn: 'Выбрать квартиру',
            checkInBtn: 'Check-in Online',
            emptyFav: 'Избранное пусто. Нажмите на сердечко на карточке квартиры, чтобы сохранить её здесь.',
            newTicketTitle: 'Новое обращение или заявка',
            ticketSent: 'Заявка отправлена собственнику дома.',
            ticketKind: 'Тип',
            ticketApt: 'Квартира',
            ticketSubject: 'Тема',
            ticketBody: 'Описание',
            ticketSubmit: 'Отправить заявку',
            avatarTitle: '3D-аватар и прогулки по квартирам',
            avatarDesc: 'Настройте своего 3D-персонажа, которым можно гулять внутри интерьеров и по улице 198 Lê Ấm.',
            openAvatarBtn: 'Редактор 3D-аватара',
            chatTitle: 'Прямой чат с собственником',
            chatDesc: 'Вопросы по долгосрочным скидкам, договору, парковке байка и раннему заезду.',
            openChatBtn: 'Открыть чат',
          };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    await updateProfile({
      displayName: nameInput.trim(),
      city: cityInput.trim(),
      phone: phoneInput.trim(),
      gender: genderInput,
      visaType: visaInput,
      birthDate: birthDateInput.trim(),
      telegram: tgInput.trim(),
      preferredCurrency: prefCurrency,
      note: noteInput.trim(),
      socials: {
        instagram: socialHandles.instagram.trim() || undefined,
        threads: socialHandles.threads.trim() || undefined,
        facebook: socialHandles.facebook.trim() || undefined,
        vk: socialHandles.vk.trim() || undefined,
        telegram: tgInput.trim() || undefined,
      },
    });
    setSavedBanner(true);
    window.setTimeout(() => setSavedBanner(false), 2600);
  };

  const handleConnectSocialOAuth = async (
    provider: 'instagram' | 'threads' | 'facebook' | 'vk' | 'yandex',
  ) => {
    setLinkingProvider(provider);
    setLinkNotice(null);
    try {
      const resp = await fetch(`/api/auth/url/${provider}?mode=link`, { credentials: 'include' });
      const data = (await resp.json()) as {
        url?: string;
        setupRequired?: boolean;
        callbackUrl?: string;
        error?: string;
      };
      if (!resp.ok || !data.url) {
        if (data.setupRequired) {
          const cbUrl = data.callbackUrl || `${window.location.origin}/auth/callback/${provider}`;
          setLinkNotice({
            provider,
            isError: true,
            text:
              lang === 'en'
                ? `Add OAuth App ID in environment secrets with Callback URL ${cbUrl} to launch the ${provider.toUpperCase()} consent window, or save your @handle below.`
                : `Чтобы открыть окно разрешения ${provider.toUpperCase()}, добавьте App ID провайдера и Callback URL (${cbUrl}). Пока вы можете указать ваш @ник в поле рядом и сохранить в базу.`,
          });
        } else {
          setLinkNotice({
            provider,
            isError: true,
            text: data.error || 'OAuth unavailable',
          });
        }
        setLinkingProvider(null);
        return;
      }

      const popup = window.open(data.url, `oauth_link_${provider}`, 'width=560,height=680');
      if (!popup) {
        setLinkingProvider(null);
        setLinkNotice({
          provider,
          isError: true,
          text: 'Браузер заблокировал всплывающее окно. Разрешите popup.',
        });
        return;
      }
      linkPopupRef.current = popup;
    } catch (err) {
      setLinkingProvider(null);
      setLinkNotice({
        provider,
        isError: true,
        text: err instanceof Error ? err.message : 'OAuth error',
      });
    }
  };

  const handleSaveSocialHandle = async (provider: 'instagram' | 'threads' | 'facebook' | 'vk') => {
    const cleanHandle = socialHandles[provider].trim().replace(/^@/, '');
    if (!cleanHandle) return;
    await updateProfile({
      socials: {
        ...profile.socials,
        [provider]: `@${cleanHandle}`,
      },
    });
    await linkSocialProvider({
      provider,
      externalId: `${provider}:@${cleanHandle}`,
      username: cleanHandle,
      displayName: `@${cleanHandle}`,
      verifiedViaOAuth: false,
    });
    setLinkNotice({
      provider,
      text:
        lang === 'en'
          ? `@${cleanHandle} saved to your resident profile.`
          : `Профиль @${cleanHandle} сохранён в базе данных.`,
    });
  };

  const handleTicketSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!tktTitle.trim() || !tktMsg.trim()) return;
    createTicket({
      kind: tktKind,
      title: tktTitle.trim(),
      message: tktMsg.trim(),
      authorName: account?.displayName || 'Guest',
      apartmentCode: tktApt,
      priority: tktKind === 'maintenance' ? 'high' : 'medium',
    });
    setTktTitle('');
    setTktMsg('');
    setTktSent(true);
    window.setTimeout(() => setTktSent(false), 3000);
  };

  const inspect = (
    title: string,
    description: string,
    badge?: string,
    metaRows?: Array<{ label: string; value: string }>,
  ) => () => {
    setInspector({
      title,
      subtitle: 'Resident Console',
      description,
      badge,
      metaRows,
    });
  };

  // PlayStation Console Login Gate (when unauthenticated)
  if (!account) {
    return (
      <main className="flex-1 overflow-y-auto bg-[#090C12] text-slate-100 p-4 sm:p-8 flex items-center justify-center">
        <div className="w-full max-w-2xl bg-[#0D111A] border border-slate-800 overflow-hidden">
          <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 bg-sky-500 text-[#070B12] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold tracking-wide text-white truncate">
                  {c.guestTitle}
                </h1>
                <p className="text-xs text-slate-400 truncate">Дананг · 198 Lê Ấm · Resident Portal</p>
              </div>
            </div>
            {onBackHome && (
              <button
                type="button"
                onClick={onBackHome}
                className="h-8 px-3 bg-[#151C2B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>{c.backHome}</span>
              </button>
            )}
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            <p className="text-sm text-slate-300 leading-relaxed">{c.guestSub}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="h-11 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold tracking-wider uppercase cursor-pointer transition-colors"
              >
                {c.signInBtn}
              </button>
              <button
                type="button"
                onClick={() => openAuthModal('register')}
                className="h-11 bg-[#141B29] hover:bg-[#1A2336] border border-slate-700 text-white text-xs font-semibold tracking-wider uppercase cursor-pointer transition-colors"
              >
                {c.registerBtn}
              </button>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-800">
              <div className="text-xs font-semibold text-sky-400">{c.methodsHeading}</div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs text-slate-300">
                <div className="p-3 bg-[#101520] border border-slate-800 flex flex-col items-center gap-1.5">
                  <Mail className="w-4 h-4 text-sky-400" />
                  <span>Почта</span>
                </div>
                <div className="p-3 bg-[#101520] border border-slate-800 flex flex-col items-center gap-1.5">
                  <GoogleIcon className="w-4 h-4" />
                  <span>Google ID</span>
                </div>
                <div className="p-3 bg-[#101520] border border-slate-800 flex flex-col items-center gap-1.5">
                  <YandexIcon className="w-4 h-4" />
                  <span>Яндекс ID</span>
                </div>
                <div className="p-3 bg-[#101520] border border-slate-800 flex flex-col items-center gap-1.5">
                  <VkIcon className="w-4 h-4" />
                  <span>VK ID</span>
                </div>
                <div className="col-span-2 sm:col-span-1 p-3 bg-[#101520] border border-slate-800 flex flex-col items-center gap-1.5">
                  <TelegramIcon className="w-4 h-4" />
                  <span>Telegram</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const providerMeta = PROVIDER_META[account.provider] ?? { label: 'Account' };
  const residentPortraitSrc = getGenderAvatarImage(genderInput);
  const activeVisaLabel =
    VISA_OPTIONS.find((v) => v.id === visaInput)?.[lang === 'en' ? 'en' : lang === 'vi' ? 'vi' : 'ru'] ??
    'E-Visa 90 дней';

  const socialConnectors: Array<{
    id: 'instagram' | 'threads' | 'facebook' | 'vk';
    label: string;
    placeholder: string;
    configured: boolean;
    icon: React.ReactNode;
  }> = [
    {
      id: 'instagram',
      label: 'Instagram',
      placeholder: '@username',
      configured: providers.instagram,
      icon: <InstagramIcon className="w-4 h-4" />,
    },
    {
      id: 'threads',
      label: 'Threads',
      placeholder: '@username',
      configured: providers.threads,
      icon: <ThreadsIcon className="w-4 h-4" />,
    },
    {
      id: 'facebook',
      label: 'Facebook',
      placeholder: 'facebook.com/id',
      configured: providers.facebook,
      icon: <FacebookIcon className="w-4 h-4" />,
    },
    {
      id: 'vk',
      label: 'ВКонтакте (VK ID)',
      placeholder: '@id_vk',
      configured: providers.vk,
      icon: <VkIcon className="w-4 h-4" />,
    },
  ];

  const allProvidersList: Array<{
    id: AuthProviderKind;
    label: string;
    configured: boolean;
    icon: React.ReactNode;
  }> = [
    { id: 'email', label: 'Почта и пароль', configured: true, icon: <Mail className="w-4 h-4 text-sky-400" /> },
    { id: 'google', label: 'Google ID', configured: true, icon: <GoogleIcon className="w-4 h-4" /> },
    { id: 'vk', label: 'VK ID', configured: providers.vk, icon: <VkIcon className="w-4 h-4" /> },
    { id: 'instagram', label: 'Instagram OAuth', configured: providers.instagram, icon: <InstagramIcon className="w-4 h-4" /> },
    { id: 'threads', label: 'Threads OAuth', configured: providers.threads, icon: <ThreadsIcon className="w-4 h-4" /> },
    { id: 'facebook', label: 'Facebook OAuth', configured: providers.facebook, icon: <FacebookIcon className="w-4 h-4" /> },
    { id: 'yandex', label: 'Яндекс ID', configured: providers.yandex, icon: <YandexIcon className="w-4 h-4" /> },
    { id: 'telegram', label: 'Telegram', configured: providers.telegram, icon: <TelegramIcon className="w-4 h-4" /> },
  ];

  const tabs: Array<ConsoleTabItem<AccountTab>> = [
    { id: 'profile', label: c.tabs.profile, icon: User },
    { id: 'bookings', label: c.tabs.bookings, icon: Calendar, badge: myBookings.length },
    { id: 'favorites', label: c.tabs.favorites, icon: Heart, badge: favoriteApartments.length },
    { id: 'tickets', label: c.tabs.tickets, icon: Wrench, badge: myTickets.length },
    { id: 'avatar', label: c.tabs.avatar, icon: Sparkles },
  ];

  const templates: Array<{
    id: string;
    label: string;
    kind: TicketKind;
    subject: string;
    body: string;
    viTranslation: string;
  }> = [
    {
      id: 'ac',
      label: lang === 'vi' ? 'Điều hòa yếu' : lang === 'en' ? 'A/C cooling' : 'Кондиционер',
      kind: 'maintenance',
      subject: lang === 'vi' ? 'Điều hòa không mát' : lang === 'en' ? 'A/C is not cooling properly' : 'Кондиционер слабо охлаждает',
      body:
        lang === 'vi'
          ? 'Điều hòa bật nhưng không đủ lạnh, nhờ kỹ thuật viên kiểm tra giúp.'
          : lang === 'en'
            ? 'The air conditioner turns on but does not cool the room. Please send a technician.'
            : 'Кондиционер включается, но комната не охлаждается. Просьба прислать мастера.',
      viTranslation: 'Máy lạnh bật nhưng không mát, nhờ kỹ thuật viên kiểm tra giúp.',
    },
    {
      id: 'wifi',
      label: lang === 'vi' ? 'Mất Wi-Fi' : lang === 'en' ? 'Wi-Fi / Net' : 'Интернет / Wi-Fi',
      kind: 'maintenance',
      subject: lang === 'vi' ? 'Wi-Fi chậm hoặc mất mạng' : lang === 'en' ? 'Wi-Fi disconnected or slow' : 'Пропал интернет / слабый Wi-Fi',
      body:
        lang === 'vi'
          ? 'Kết nối Wi-Fi bị gián đoạn, nhờ kiểm tra router hoặc đường truyền.'
          : lang === 'en'
            ? 'Internet connection keeps dropping. Could you check the router or line?'
            : 'Интернет пропадает или упала скорость. Проверьте, пожалуйста, роутер.',
      viTranslation: 'Mạng Wi-Fi bị chập chờn/mất kết nối, nhờ kiểm tra router giúp.',
    },
    {
      id: 'water',
      label: lang === 'vi' ? 'Vòi nước / rò rỉ' : lang === 'en' ? 'Faucet / Leak' : 'Кран / протечка',
      kind: 'maintenance',
      subject: lang === 'vi' ? 'Rò rỉ vòi nước / thoát sàn' : lang === 'en' ? 'Faucet or shower leak' : 'Протекает кран / душ',
      body:
        lang === 'vi'
          ? 'Có hiện tượng rò rỉ nước ở khu vực bồn rửa hoặc vòi sen, nhờ hỗ trợ sớm.'
          : lang === 'en'
            ? 'There is a small water leak near the sink or shower. Please check it.'
            : 'Есть протечка воды у раковины или в душевой. Нужен сантехник.',
      viTranslation: 'Bị rò rỉ nước ở vòi rửa / vòi sen, nhờ thợ kiểm tra sửa sớm.',
    },
    {
      id: 'meter',
      label: lang === 'vi' ? 'Điện / công tơ' : lang === 'en' ? 'Power / Meter' : 'Свет / счётчик',
      kind: 'maintenance',
      subject: lang === 'vi' ? 'Kiểm tra điện / công tơ' : lang === 'en' ? 'Check power or meter photo' : 'Вопрос по электричеству / счётчику',
      body:
        lang === 'vi'
          ? 'Nhờ gửi ảnh chụp công tơ điện hoặc kiểm tra aptomat trong phòng.'
          : lang === 'en'
            ? 'Could you share a photo of the electric meter or check the breaker?'
            : 'Просьба прислать фото счётчика или проверить автомат в щитке.',
      viTranslation: 'Nhờ gửi ảnh chụp công tơ điện/nước hoặc kiểm tra aptomat phòng.',
    },
    {
      id: 'lock',
      label: lang === 'vi' ? 'Khóa cửa' : lang === 'en' ? 'Smart lock' : 'Замок / доступ',
      kind: 'maintenance',
      subject: lang === 'vi' ? 'Hỗ trợ khóa thông minh' : lang === 'en' ? 'Smart lock / entry code issue' : 'Проблема со смарт-замком',
      body:
        lang === 'vi'
          ? 'Khóa điện tử báo pin yếu hoặc khó mở, nhờ hỗ trợ.'
          : lang === 'en'
            ? 'The smart lock shows low battery or does not accept the code reliably.'
            : 'Умный замок показывает слабый заряд или срабатывает не с первого раза.',
      viTranslation: 'Khóa cửa thông minh báo pin yếu hoặc khó nhận mã, nhờ hỗ trợ.',
    },
    {
      id: 'noise',
      label: lang === 'vi' ? 'Tiếng ồn' : lang === 'en' ? 'Noise' : 'Шум / соседи',
      kind: 'complaint',
      subject: lang === 'vi' ? 'Phản ánh tiếng ồn' : lang === 'en' ? 'Noise disturbance report' : 'Обращение по уровню шума',
      body:
        lang === 'vi'
          ? 'Gần phòng có tiếng ồn vào giờ nghỉ, nhờ quản lý hỗ trợ nhắc nhở.'
          : lang === 'en'
            ? 'There is loud noise near the apartment during quiet hours. Could you help check?'
            : 'Рядом с квартирой сильный шум в вечернее или ночное время. Помогите уточнить.',
      viTranslation: 'Gần phòng có tiếng ồn lớn giờ nghỉ, nhờ quản lý hỗ trợ kiểm tra.',
    },
  ];

  const applyTemplate = (tpl: (typeof templates)[number]) => {
    setTktKind(tpl.kind);
    setTktTitle(tpl.subject);
    setTktMsg(
      lang === 'vi'
        ? tpl.body
        : `${tpl.body}\n\n[VI для мастера]: ${tpl.viTranslation}`,
    );
  };

  const statusStep = (status: 'new' | 'in_progress' | 'resolved') =>
    status === 'resolved' ? 3 : status === 'in_progress' ? 2 : 1;

  const stepLabels =
    lang === 'vi'
      ? ['Đã tiếp nhận', 'Kỹ thuật đang tới', 'Hoàn tất']
      : lang === 'en'
        ? ['Received', 'Tech on the way', 'Done']
        : ['Принято', 'Мастер едет', 'Готово'];

  const subtitleParts = [
    account.email || (account.username ? `@${account.username}` : ''),
    providerMeta.label,
    isAdmin ? c.roleAdmin : c.roleGuest,
  ].filter(Boolean);

  return (
    <ConsoleWorkspaceShell
      accent="sky"
      icon={User}
      title={account.displayName}
      subtitle={subtitleParts.join(' · ')}
      badgeText={account.emailVerified ? c.verified : providerMeta.label}
      tabs={tabs}
      activeTab={tab}
      onChangeTab={setTab}
      onBack={onBackHome}
      backLabel={c.backHome}
      headerActions={
        <>
          <button
            type="button"
            onClick={onOpenOrg}
            className="h-9 px-3 bg-[#141D2E] hover:bg-[#1A263D] border border-sky-500/40 text-xs font-semibold text-sky-300 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>
              {isAnyEmployee
                ? lang === 'en'
                  ? 'Organization CRM'
                  : 'Кабинет CRM'
                : lang === 'en'
                  ? 'Register Company'
                  : 'Создать компанию'}
            </span>
          </button>
          <button
            type="button"
            onClick={onOpenCheckIn}
            className="h-9 px-3.5 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>{c.checkInBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => void signOutAll()}
            className="h-9 px-3 bg-[#151C2B] hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/50 text-xs font-semibold text-slate-300 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{c.signOut}</span>
          </button>
        </>
      }
      subHeader={
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-4 text-slate-300">
            <span className="font-mono tabular-nums">
              {c.tabs.bookings}: <strong className="text-white">{myBookings.length}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono tabular-nums">
              {c.tabs.favorites}: <strong className="text-white">{favoriteApartments.length}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span className="font-mono tabular-nums">
              {c.tabs.tickets}: <strong className="text-white">{myTickets.length}</strong>
            </span>
            <span className="text-slate-600">·</span>
            <span>
              3D Avatar: <strong className="text-sky-300">{myCharacter ? myCharacter.displayName : 'Не задан'}</strong>
            </span>
          </div>

          {myResidence && (
            <div className="flex items-center gap-2 font-mono tabular-nums text-emerald-300">
              <span>178 Lê Am · кв. №{myResidence.apartmentCode}</span>
              <span className="text-slate-500">|</span>
              <span>{formatByLanguage(myResidence.monthlyRentVnd, lang).primary}</span>
            </div>
          )}
        </div>
      }
      inspector={inspector}
      inspectorExtra={
        <div className="space-y-4">
          {/* Photorealistic Gender-Matched Resident Portrait & Dossier Card */}
          <div className="bg-[#0D111A] border border-slate-800 overflow-hidden">
            <div className="relative aspect-[4/3] w-full bg-[#090C12] overflow-hidden border-b border-slate-800">
              <img
                src={residentPortraitSrc}
                alt={nameInput || account.displayName}
                className="w-full h-full object-cover object-top transition-opacity duration-300"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090C12] via-[#090C12]/15 to-transparent" />
              <div className="absolute top-2.5 right-2.5 px-2 py-0.5 bg-[#090C12]/80 border border-sky-500/40 text-[10px] font-mono font-bold uppercase text-sky-300">
                {genderInput === 'female' ? 'ЖЕНСКИЙ' : 'МУЖСКОЙ'}
              </div>
              <div className="absolute bottom-2.5 left-3 right-3">
                <div className="text-sm font-bold text-white truncate">
                  {nameInput || account.displayName}
                </div>
                <div className="text-[11px] text-slate-300 flex items-center gap-1.5 truncate">
                  <MapPin className="w-3 h-3 text-sky-400 shrink-0" />
                  <span>{cityInput || 'Дананг'}</span>
                  <span className="text-slate-500">·</span>
                  <span className="truncate">{activeVisaLabel}</span>
                </div>
              </div>
            </div>

            <div className="p-3.5 space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Телефон</span>
                <span className="font-mono text-slate-200 truncate">{phoneInput || 'Не указан'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">День рождения</span>
                <span className="font-mono tabular-nums text-slate-200">{birthDateInput || 'Не указана'}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-400">Подключено соцсетей</span>
                <span className="font-mono font-bold text-sky-400">
                  {linkedProviders.length} / 4
                </span>
              </div>
              {linkedProviders.length > 0 && (
                <div className="pt-1.5 border-t border-slate-800/80 flex flex-wrap gap-1.5">
                  {linkedProviders.map((lp) => (
                    <span
                      key={lp.provider}
                      className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#121926] border border-slate-700 text-[10px] font-mono text-slate-200"
                    >
                      <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                      <span>{lp.provider.toUpperCase()}</span>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-[#0D111A] border border-slate-800 p-4 space-y-3">
            <div className="text-[11px] font-semibold tracking-wider text-sky-400">
              Статус проживания
            </div>
            {myResidence ? (
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Объект</span>
                  <span className="font-mono text-white">178 Lê Am · №{myResidence.apartmentCode}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Договор</span>
                  <span className="font-mono tabular-nums text-slate-200">
                    {myResidence.leaseStart} → {myResidence.leaseEnd}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Ставка</span>
                  <span className="font-mono tabular-nums text-emerald-400 font-semibold">
                    {formatByLanguage(myResidence.monthlyRentVnd, lang).primary}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Оплата</span>
                  <span className="font-mono text-sky-300">{myResidence.paymentStatus}</span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400 leading-relaxed">
                Активный долгосрочный договор пока не привязан. Вы можете забронировать квартиру в каталоге или пройти Check-in Online.
              </p>
            )}

            <div className="pt-2.5 border-t border-slate-800 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenCharacter}
                className="h-8 px-2.5 bg-[#141B29] hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-slate-200 cursor-pointer"
              >
                3D-аватар
              </button>
              <button
                type="button"
                onClick={onOpenChat}
                className="h-8 px-2.5 bg-[#141B29] hover:bg-slate-800 border border-slate-700 text-[11px] font-semibold text-sky-300 cursor-pointer"
              >
                Чат с домом
              </button>
            </div>
          </div>
        </div>
      }
      footerRight={
        account.emailVerified ? (
          <span className="inline-flex items-center gap-1.5 text-emerald-400 text-[11px]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{c.verified}</span>
          </span>
        ) : undefined
      }
    >
      {/* ==================== TAB 1: PROFILE & AUTH ==================== */}
      {tab === 'profile' && (
        <div className="space-y-7">
          <form onSubmit={(e) => void handleSaveProfile(e)} className="space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1">
              <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400">
                Личные данные жильца
              </h2>
              {savedBanner && (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{c.savedMsg}</span>
                </span>
              )}
            </div>

            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect(c.nameLabel, 'Имя, отображаемое в договоре, заявках на ремонт и в 3D-чате жильцов.', 'PROFILE')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">{c.nameLabel}</div>
                <div className="text-xs text-slate-400">Отображается в бронях, договоре и обращениях</div>
              </div>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className={`${CONSOLE_INPUT_CLS} sm:w-72`}
              />
            </div>

            {/* Gender — live toggles photorealistic portrait in the right panel */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect('Пол', 'Определяет фотореалистичный портрет жильца в карточке справа и данные анкеты регистрации.', 'AVATAR')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Пол</div>
                <div className="text-xs text-slate-400">Автоматически обновляет портрет-аватар справа</div>
              </div>
              <div className="flex gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setGenderInput('male')}
                  className={consoleSegBtnCls(genderInput === 'male', 'sky')}
                >
                  Мужской
                </button>
                <button
                  type="button"
                  onClick={() => setGenderInput('female')}
                  className={consoleSegBtnCls(genderInput === 'female', 'sky')}
                >
                  Женский
                </button>
              </div>
            </div>

            {/* City */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect('Город', 'Текущий город проживания или планируемого переезда (например, Дананг, Нячанг, Москва).', 'LOCATION')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Город</div>
                <div className="text-xs text-slate-400">Город проживания / релокации</div>
              </div>
              <div className="flex items-center gap-2 sm:w-72">
                <MapPin className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  type="text"
                  value={cityInput}
                  onChange={(e) => setCityInput(e.target.value)}
                  placeholder="Дананг"
                  className={CONSOLE_INPUT_CLS}
                />
              </div>
            </div>

            {/* Phone */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect(c.phoneLabel, 'Контактный номер для связи с управляющим в Дананге через Zalo, WhatsApp или звонок.', 'CONTACT')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">{c.phoneLabel}</div>
                <div className="text-xs text-slate-400">Для быстрого Check-in и мастера</div>
              </div>
              <div className="flex items-center gap-2 sm:w-72">
                <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => setPhoneInput(e.target.value)}
                  placeholder="+84 ..."
                  className={CONSOLE_INPUT_CLS}
                />
              </div>
            </div>

            {/* Visa Type */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect('Тип визы', 'Нужен для временной регистрации проживания во Вьетнаме (Tạm trú) и оформления долгосрочного договора.', 'VISA')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">Тип визы</div>
                <div className="text-xs text-slate-400">Для регистрации проживания (Tạm trú)</div>
              </div>
              <select
                value={visaInput}
                onChange={(e) => setVisaInput(e.target.value as VisaTypeKind)}
                className={`${CONSOLE_SELECT_CLS} sm:w-72`}
              >
                {VISA_OPTIONS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {lang === 'en' ? v.en : lang === 'vi' ? v.vi : v.ru}
                  </option>
                ))}
              </select>
            </div>

            {/* Birth Date */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect('День рождения', 'Используется при автоматическом заполнении договора аренды и поздравительных бонусах.', 'BIRTHDATE')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">День рождения</div>
                <div className="text-xs text-slate-400">Дата рождения для анкеты Check-in</div>
              </div>
              <input
                type="date"
                value={birthDateInput}
                onChange={(e) => setBirthDateInput(e.target.value)}
                className={`${CONSOLE_INPUT_CLS} sm:w-72 font-mono`}
              />
            </div>

            {/* Telegram */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect(c.tgLabel, 'Ник Telegram для мгновенных уведомлений по статусу заявок и счетов.', 'TELEGRAM')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">{c.tgLabel}</div>
                <div className="text-xs text-slate-400">Уведомления по брони и заявкам</div>
              </div>
              <input
                type="text"
                value={tgInput}
                onChange={(e) => setTgInput(e.target.value)}
                placeholder="@username"
                className={`${CONSOLE_INPUT_CLS} sm:w-72 font-mono`}
              />
            </div>

            {/* Preferred Currency */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect(c.currLabel, 'Базовая валюта всех объектов — вьетнамский донг (₫). Здесь выбирается приоритетная валюта отображения.', 'CURRENCY')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-white">{c.currLabel}</div>
                <div className="text-xs text-slate-400">Автоматический пересчёт по актуальному курсу</div>
              </div>
              <div className="flex gap-1 shrink-0">
                {(
                  [
                    { id: 'rub', label: '₽ RUB' },
                    { id: 'vnd', label: '₫ VND' },
                    { id: 'usd', label: '$ USD' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPrefCurrency(opt.id)}
                    className={consoleSegBtnCls(prefCurrency === opt.id, 'sky')}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Arrival Note */}
            <div
              className={CONSOLE_ROW_CLS}
              onMouseEnter={inspect(c.noteLabel, 'Комментарий передаётся собственнику при бронировании: ранний заезд, парковка байка, детская кроватка.', 'NOTE')}
            >
              <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
              <div className="min-w-0 sm:w-56 shrink-0">
                <div className="text-sm font-semibold text-white">{c.noteLabel}</div>
                <div className="text-xs text-slate-400">Уточнения по заезду</div>
              </div>
              <textarea
                rows={2}
                value={noteInput}
                onChange={(e) => setNoteInput(e.target.value)}
                className={`${CONSOLE_INPUT_CLS} flex-1`}
              />
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                className="h-10 px-6 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
              >
                {c.saveBtn}
              </button>
            </div>
          </form>

          {/* Social Networks Connect Block (Instagram, Threads, Facebook, VK) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1">
              <div>
                <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400">
                  Соцсети и авторизация через соцсети (OAuth)
                </h2>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  Подключите Instagram, Threads, Facebook и ВКонтакте через официальный переход с разрешением — данные сохраняются в базе данных.
                </p>
              </div>
              <button
                type="button"
                onClick={() => openAuthModal('login')}
                className="text-xs font-semibold text-sky-300 hover:text-white cursor-pointer shrink-0"
              >
                {c.switchBtn}
              </button>
            </div>

            {linkNotice && (
              <div
                className={`p-3 text-xs border leading-relaxed break-words ${
                  linkNotice.isError
                    ? 'bg-amber-950/40 border-amber-500/40 text-amber-200'
                    : 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                }`}
              >
                {linkNotice.text}
              </div>
            )}

            {socialConnectors.map((soc) => {
              const linked = linkedProviders.find((item) => item.provider === soc.id);
              const isBusy = linkingProvider === soc.id;
              return (
                <div
                  key={soc.id}
                  className={CONSOLE_ROW_CLS}
                  onMouseEnter={inspect(
                    soc.label,
                    linked
                      ? `Подключённый аккаунт: ${linked.displayName || linked.username || linked.externalId}. ${
                          linked.verifiedViaOAuth ? 'Подтверждён через OAuth 2.0.' : 'Сохранён в профиле.'
                        }`
                      : `Авторизация и привязка ${soc.label} через официальное окно разрешения OAuth 2.0 на Rust-бэкенде.`,
                    linked ? 'LINKED' : 'OAUTH',
                  )}
                >
                  <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-[#0B0F18] border border-slate-700 flex items-center justify-center shrink-0">
                      {soc.icon}
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-white flex items-center gap-2">
                        <span>{soc.label}</span>
                        {linked && (
                          <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
                            {linked.verifiedViaOAuth ? 'OAuth OK' : 'Подключён'}
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400 truncate">
                        {linked
                          ? linked.displayName || (linked.username ? `@${linked.username}` : linked.externalId)
                          : 'Не подключено'}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {!linked && (
                      <div className="flex items-center gap-1">
                        <input
                          type="text"
                          value={socialHandles[soc.id]}
                          onChange={(e) =>
                            setSocialHandles((prev) => ({ ...prev, [soc.id]: e.target.value }))
                          }
                          placeholder={soc.placeholder}
                          className="h-8 w-32 sm:w-36 px-2.5 bg-[#090C12] border border-slate-700 text-xs font-mono text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
                        />
                        {socialHandles[soc.id].trim() && (
                          <button
                            type="button"
                            onClick={() => void handleSaveSocialHandle(soc.id)}
                            className="h-8 px-2.5 bg-[#162133] hover:bg-slate-700 border border-slate-600 text-[11px] font-semibold text-sky-200 cursor-pointer"
                          >
                            Сохранить
                          </button>
                        )}
                      </div>
                    )}

                    {linked ? (
                      <button
                        type="button"
                        onClick={() => void unlinkSocialProvider(soc.id)}
                        className="h-8 px-3 bg-[#151C2B] hover:bg-rose-950/60 border border-slate-700 hover:border-rose-500/40 text-xs font-semibold text-slate-300 hover:text-rose-200 inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Unlink className="w-3.5 h-3.5" />
                        <span>Отвязать</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleConnectSocialOAuth(soc.id)}
                        className="h-8 px-3 bg-sky-500 hover:bg-sky-400 disabled:opacity-60 text-[#070B12] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Link2 className="w-3.5 h-3.5" />
                        )}
                        <span>Подключить</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Active & Available Auth Providers */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400 pb-1">
              {c.providersTitle}
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {allProvidersList.map((prov) => {
                const isActive = account.provider === prov.id;
                const isLinked = linkedProviders.some((lp) => lp.provider === prov.id);
                return (
                  <div
                    key={prov.id}
                    className="group relative flex items-center justify-between gap-3 px-4 py-3 bg-[#0D111A] hover:bg-[#121927] border border-slate-800/90 transition-colors"
                    onMouseEnter={inspect(
                      prov.label,
                      isActive
                        ? 'Текущий активный способ авторизации вашей сессии.'
                        : isLinked
                          ? 'Аккаунт привязан к вашему профилю.'
                          : 'Провайдер входа через официальное окно разрешения OAuth.',
                      isActive ? 'ACTIVE' : isLinked ? 'LINKED' : 'ID',
                    )}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 bg-[#0B0F18] border border-slate-700 flex items-center justify-center shrink-0">
                        {prov.icon}
                      </div>
                      <span className="text-xs font-semibold text-white truncate">{prov.label}</span>
                    </div>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2 py-0.5 border shrink-0 ${
                        isActive
                          ? 'bg-sky-500 text-[#070B12] border-sky-400'
                          : isLinked
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                            : 'bg-slate-800/80 text-slate-300 border-slate-700'
                      }`}
                    >
                      {isActive ? c.activeBadge : isLinked ? 'Привязан' : 'OAuth'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* European Digital IDs (In Development) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2 pb-1">
              <div className="flex items-center gap-2">
                <Globe2 className="w-4 h-4 text-indigo-400" />
                <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-indigo-300">
                  Европейские цифровые ID (EU Digital Identity)
                </h2>
              </div>
              <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 bg-indigo-500/15 text-indigo-300 border border-indigo-500/40">
                В разработке
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {providers.euIds.map((eu) => (
                <div
                  key={eu.id}
                  className="group relative flex items-center justify-between gap-3 px-4 py-3 bg-[#0C101A] border border-slate-800/90 opacity-90 hover:border-indigo-500/40 transition-colors"
                  onMouseEnter={inspect(
                    `${eu.name} (${eu.region})`,
                    `${eu.description} Интеграция находится в разработке и позволит арендаторам из Европы подтверждать личность в один клик.`,
                    'EU ID · DEV',
                  )}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 bg-[#090C14] border border-indigo-500/30 flex items-center justify-center shrink-0">
                      <EuIdIcon className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white truncate">{eu.name}</div>
                      <div className="text-[11px] text-slate-400 truncate">{eu.region}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-indigo-500/15 text-indigo-300 border border-indigo-500/35 shrink-0">
                    В разработке
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ==================== TAB 2: BOOKINGS ==================== */}
      {tab === 'bookings' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400">
              {c.tabs.bookings} ({myBookings.length})
            </h2>
            <button
              type="button"
              onClick={onBrowseCatalog}
              className="h-8 px-3 bg-[#141B29] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 cursor-pointer"
            >
              {c.browseBtn}
            </button>
          </div>

          {myBookings.length === 0 ? (
            <div className={`${CONSOLE_CARD_CLS} p-10 text-center space-y-3`}>
              <Calendar className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400">{c.emptyBookings}</p>
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="h-9 px-4 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {c.browseBtn}
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              {myBookings.map((bkg) => {
                const apt = apartments.find((a) => a.id === bkg.apartmentId);
                const bundle = formatUsdSeed(bkg.totalUsd, lang);
                return (
                  <div
                    key={bkg.id}
                    className={CONSOLE_ROW_CLS}
                    onMouseEnter={inspect(
                      `Бронь · кв. №${bkg.apartmentCode}`,
                      `${apt?.title || 'Apartment'} · Заезд ${bkg.checkIn}, выезд ${bkg.checkOut}. Гостей: ${bkg.guests}.`,
                      bkg.status.toUpperCase(),
                      [
                        { label: 'Сумма', value: bundle.primary },
                        { label: 'Дополнительно', value: bundle.secondary },
                        { label: 'Гость', value: bkg.guestName },
                      ],
                    )}
                  >
                    <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
                    <div className="flex items-center gap-3.5 min-w-0">
                      {apt && (
                        <SafeImage
                          src={apt.photos[0]}
                          alt={apt.code}
                          className="w-20 h-16 object-cover border border-slate-700 shrink-0"
                        />
                      )}
                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">
                            №{bkg.apartmentCode} · {apt?.title || 'Apartment'}
                          </span>
                          <span className="text-[10px] font-mono uppercase px-2 py-0.5 bg-emerald-500/15 text-emerald-300 border border-emerald-500/40">
                            {bkg.status}
                          </span>
                        </div>
                        <div className="text-xs font-mono tabular-nums text-slate-400">
                          {bkg.checkIn} → {bkg.checkOut} · {bkg.guests} гост.
                        </div>
                        <div className="font-mono tabular-nums text-sm font-bold text-sky-400">
                          {bundle.primary}
                          <span className="text-[11px] font-normal text-slate-400 ml-2">{bundle.secondary}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={onOpenCheckIn}
                        className="h-8 px-3 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold cursor-pointer"
                      >
                        {c.checkInBtn}
                      </button>
                      {apt && (
                        <button
                          type="button"
                          onClick={() => onSelectApartment(apt.id)}
                          className="h-8 px-3 bg-[#0B0F18] hover:bg-slate-800 border border-slate-700 text-xs font-mono text-slate-200 cursor-pointer"
                        >
                          №{apt.code}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 3: FAVORITES ==================== */}
      {tab === 'favorites' && (
        <div className="space-y-3">
          <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400">
            {c.tabs.favorites} ({favoriteApartments.length})
          </h2>

          {favoriteApartments.length === 0 ? (
            <div className={`${CONSOLE_CARD_CLS} p-10 text-center space-y-3`}>
              <Heart className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm text-slate-400">{c.emptyFav}</p>
              <button
                type="button"
                onClick={onBrowseCatalog}
                className="h-9 px-4 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                {c.browseBtn}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {favoriteApartments.map((apt) => {
                const entity = new ApartmentEntity(apt);
                const bundle = apt.priceMonthlyVnd
                  ? formatByLanguage(apt.priceMonthlyVnd, lang)
                  : formatUsdSeed(apt.priceMonthlyUsd, lang);
                return (
                  <article
                    key={apt.id}
                    className="bg-[#101520] border border-slate-800 hover:border-sky-500/50 transition-colors overflow-hidden flex flex-col"
                    onMouseEnter={inspect(
                      `Кв. №${apt.code} · ${apt.title}`,
                      `${entity.getCategoryLabel(lang)}, ${formatArea(apt.areaSqm)}, этаж ${apt.floor}.`,
                      apt.status.toUpperCase(),
                      [
                        { label: 'Ставка / мес', value: bundle.primary },
                        { label: 'Площадь', value: formatArea(apt.areaSqm) },
                      ],
                    )}
                  >
                    <div className="relative h-40 bg-slate-900">
                      <SafeImage
                        src={apt.photos[0]}
                        alt={apt.title}
                        className="w-full h-full object-cover cursor-pointer"
                        onClick={() => onSelectApartment(apt.id)}
                      />
                      <button
                        type="button"
                        onClick={() => toggleFavorite(apt.id)}
                        aria-label="Remove from favorites"
                        className="absolute top-2.5 right-2.5 w-8 h-8 bg-[#090C12]/90 border border-slate-700 text-rose-400 hover:text-rose-300 flex items-center justify-center cursor-pointer"
                      >
                        <Heart className="w-4 h-4 fill-current" />
                      </button>
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div>
                        <div className="text-[11px] font-mono text-slate-400">
                          №{apt.code} · {formatArea(apt.areaSqm)} · {entity.getCategoryLabel(lang)}
                        </div>
                        <h3 className="text-sm font-bold text-white mt-0.5">{apt.title}</h3>
                      </div>
                      <div className="pt-2.5 border-t border-slate-800 flex items-center justify-between gap-2">
                        <div className="font-mono tabular-nums text-sm font-bold text-sky-400">
                          {bundle.primary}
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => onOpenFpsTour(apt.id)}
                            className="h-8 px-2.5 bg-[#0B0F18] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Compass className="w-3.5 h-3.5 text-sky-400" />
                            <span>3D</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectApartment(apt.id)}
                            className="h-8 px-3 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold cursor-pointer"
                          >
                            Открыть
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ==================== TAB 4: TICKETS ==================== */}
      {tab === 'tickets' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form
            onSubmit={handleTicketSubmit}
            className={`lg:col-span-5 ${CONSOLE_CARD_CLS} p-5 space-y-4 h-fit`}
          >
            <div>
              <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400">
                {c.newTicketTitle}
              </h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Выберите быстрый шаблон — заявка автоматически дополняется переводом на вьетнамский для мастера.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => applyTemplate(tpl)}
                  className="px-2.5 py-1.5 text-[11px] font-semibold bg-[#101520] hover:bg-[#172133] border border-slate-700 hover:border-sky-400 text-slate-200 transition-colors cursor-pointer"
                >
                  {tpl.label}
                </button>
              ))}
            </div>

            {tktSent && (
              <div className="p-2.5 bg-emerald-500/15 border border-emerald-500/40 text-xs text-emerald-300">
                {c.ticketSent}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">{c.ticketKind}</span>
                <select
                  value={tktKind}
                  onChange={(e) => setTktKind(e.target.value as TicketKind)}
                  className={`${CONSOLE_SELECT_CLS} w-full`}
                >
                  <option value="maintenance">Ремонт / быт</option>
                  <option value="suggestion">Предложение</option>
                  <option value="complaint">Жалоба</option>
                </select>
              </label>
              <label className="block space-y-1">
                <span className="text-[11px] text-slate-400">{c.ticketApt}</span>
                <select
                  value={tktApt}
                  onChange={(e) => setTktApt(e.target.value)}
                  className={`${CONSOLE_SELECT_CLS} w-full font-mono`}
                >
                  {apartments.map((a) => (
                    <option key={a.id} value={a.code}>
                      №{a.code}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">{c.ticketSubject}</span>
              <input
                type="text"
                required
                value={tktTitle}
                onChange={(e) => setTktTitle(e.target.value)}
                className={CONSOLE_INPUT_CLS}
              />
            </label>

            <label className="block space-y-1">
              <span className="text-[11px] text-slate-400">{c.ticketBody}</span>
              <textarea
                required
                rows={4}
                value={tktMsg}
                onChange={(e) => setTktMsg(e.target.value)}
                className={`${CONSOLE_INPUT_CLS} leading-relaxed`}
              />
            </label>

            <button
              type="submit"
              className="w-full h-10 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider cursor-pointer transition-colors"
            >
              {c.ticketSubmit}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-2.5">
            {myTickets.map((tkt) => {
              const step = statusStep(tkt.status);
              return (
                <div
                  key={tkt.id}
                  className="bg-[#101520] border border-slate-800 hover:border-sky-500/45 p-4 space-y-3 transition-colors"
                  onMouseEnter={inspect(
                    tkt.title,
                    tkt.message,
                    stepLabels[step - 1],
                    [
                      { label: 'Квартира', value: `№${tkt.apartmentCode}` },
                      { label: 'Приоритет', value: tkt.priority },
                      { label: 'Создано', value: tkt.createdAt },
                    ],
                  )}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-white">{tkt.title}</div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                        №{tkt.apartmentCode} · {tkt.authorName} · {tkt.createdAt}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-mono font-bold uppercase border shrink-0 ${
                        step === 3
                          ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                          : step === 2
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                            : 'bg-slate-800 text-slate-300 border-slate-700'
                      }`}
                    >
                      {stepLabels[step - 1]}
                    </span>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">{tkt.message}</p>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-800">
                    {stepLabels.map((lbl, idx) => {
                      const active = idx + 1 <= step;
                      return (
                        <div key={lbl} className="space-y-1">
                          <div className={`h-1 ${active ? 'bg-sky-400' : 'bg-slate-800'}`} />
                          <div className={`text-[10px] font-medium ${active ? 'text-sky-300' : 'text-slate-500'}`}>
                            {lbl}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ==================== TAB 5: 3D AVATAR & CHAT ==================== */}
      {tab === 'avatar' && (
        <div className="space-y-2">
          <h2 className="text-xs font-bold tracking-[0.12em] uppercase text-sky-400 pb-1">
            {c.tabs.avatar}
          </h2>

          <div
            className={CONSOLE_ROW_CLS}
            onMouseEnter={inspect(c.avatarTitle, c.avatarDesc, '3D CHARACTER')}
          >
            <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 bg-sky-500/15 border border-sky-500/40 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-sky-400" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">{c.avatarTitle}</div>
                <div className="text-xs text-slate-400 mt-0.5">{c.avatarDesc}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenCharacter}
              className="h-9 px-4 bg-sky-500 hover:bg-sky-400 text-[#070B12] text-xs font-bold uppercase tracking-wider cursor-pointer shrink-0"
            >
              {c.openAvatarBtn}
            </button>
          </div>

          <div
            className={CONSOLE_ROW_CLS}
            onMouseEnter={inspect(c.chatTitle, c.chatDesc, 'DIRECT CHAT')}
          >
            <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-transparent group-hover:bg-sky-400" />
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-10 h-10 bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
                <MessageSquare className="w-5 h-5 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-white">{c.chatTitle}</div>
                <div className="text-xs text-slate-400 mt-0.5">{c.chatDesc}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenChat}
              className="h-9 px-4 bg-[#141D2E] hover:bg-slate-800 border border-slate-700 text-xs font-bold uppercase tracking-wider text-white cursor-pointer shrink-0"
            >
              {c.openChatBtn}
            </button>
          </div>
        </div>
      )}
    </ConsoleWorkspaceShell>
  );
}
