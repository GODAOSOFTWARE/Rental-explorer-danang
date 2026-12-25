import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  Box,
  Briefcase,
  Building2,
  CalendarCheck2,
  ChevronDown,
  Code2,
  Coins,
  Compass,
  Footprints,
  KeyRound,
  LogOut,
  Map,
  MessageCircle,
  Shield,
  Sparkles,
  User,
} from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import { useAccount } from '@/src/app/providers/AccountProvider';
import { getHeaderClass, headerPresets } from '@/src/shared/lib/presets/layout';
import { ThemeSwitcher } from '@/src/shared/ui/ThemeSwitcher';
import { LanguageSwitcher } from '@/src/shared/ui/LanguageSwitcher';

export type AppNavRoute =
  | 'home'
  | 'capabilities'
  | 'daily'
  | 'district-tour'
  | 'protocol'
  | 'map'
  | 'building'
  | 'overview'
  | 'owner'
  | 'account'
  | 'org'
  | 'admin';

type MenuKey = 'workspace' | 'more' | 'user' | null;

interface TopBarProps {
  activeRoute: AppNavRoute;
  collapsed?: boolean;
  onNavigate: (route: AppNavRoute) => void;
  onOpenCapabilities?: (focus?: 'all' | 'renters' | 'landlords') => void;
  onOpenChat: () => void;
  onOpenCheckIn: () => void;
  onOpenCurrency: () => void;
  onJumpSection: (sectionId: string) => void;
}

export function HavilandLogoMark({ size = 26 }: { size?: number }) {
  const height = Math.round((size * 28) / 26);
  return (
    <svg width={size} height={height} viewBox="0 0 40 42" fill="none" aria-hidden="true" className="shrink-0">
      <path
        d="M20 2L36.5 11.5V30.5L20 40L3.5 30.5V11.5L20 2Z"
        stroke="var(--t-logo-stroke)"
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M14.5 12V30M25.5 12V30M14.5 21H25.5"
        stroke="var(--t-logo-stroke)"
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path d="M20 11L25 14.5V20L20 17L15 20V14.5L20 11Z" fill="var(--t-logo-fill)" />
    </svg>
  );
}

export function HavilandBrandLockup({
  compact = false,
  hideTextOnMobile = false,
}: {
  compact?: boolean;
  hideTextOnMobile?: boolean;
}) {
  return (
    <span className="inline-flex items-center gap-2 shrink-0">
      <HavilandLogoMark size={compact ? 24 : 28} />
      <span
        className={`${
          hideTextOnMobile ? 'hidden sm:flex' : 'flex'
        } flex-col items-start text-left leading-none`}
      >
        <span
          className={`${
            compact ? 'text-[12.5px]' : 'text-[14.5px]'
          } font-extrabold tracking-[0.07em] text-[var(--t-ink)] leading-none whitespace-nowrap`}
        >
          HAVILAND
        </span>
        <span
          className={`${
            compact ? 'text-[8.5px] mt-[2px]' : 'text-[9.5px] mt-[3px]'
          } font-semibold tracking-[0.13em] uppercase text-[var(--t-accent)] leading-none whitespace-nowrap`}
        >
          Rental Explorer
        </span>
      </span>
    </span>
  );
}

export function TopBar({
  activeRoute,
  collapsed = false,
  onNavigate,
  onOpenCapabilities,
  onOpenChat,
  onOpenCheckIn,
  onOpenCurrency,
  onJumpSection,
}: TopBarProps) {
  const { lang } = useI18n();
  const { account, openAuthModal, signOutAll } = useAccount();
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const headerRef = useRef<HTMLElement | null>(null);

  const openCapabilities = (focus: 'all' | 'renters' | 'landlords' = 'all') => {
    setOpenMenu(null);
    if (onOpenCapabilities) {
      onOpenCapabilities(focus);
    } else {
      onNavigate('capabilities');
    }
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const toggleMenu = (key: MenuKey) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const t =
    lang === 'vi'
      ? {
          workspace3d: 'Không gian 3D',
          home: 'Trang chủ',
          daily: 'Theo ngày',
          longTerm: 'Dài hạn',
          checkIn: 'Check-in',
          more: 'Tính năng',
          bookCta: 'Đặt phòng',
          map3d: 'Bản đồ Đà Nẵng 3D',
          map3dDesc: 'Phân khu, đường nhựa & tọa độ nhà',
          districtTour: 'Dạo phố 3D (198 Lê Ấm)',
          districtTourDesc: 'Đi bộ góc nhìn thứ nhất & bay tự do',
          building3d: 'Tòa nhà & căn hộ 3D',
          building3dDesc: 'Tầng, mặt bằng và tham quan nội thất',
          capHeroTitle: 'Hệ sinh thái thuê nhà 3D không môi giới',
          capHeroDesc: 'Bản đồ 3D, tủ cư dân, CRM chủ nhà và tự động hóa hợp đồng.',
          capHeroCta: 'Xem tất cả tính năng',
          secRenters: 'Cho người tìm nhà',
          forRentersTitle: 'Thuê trực tiếp chủ nhà · 0% môi giới',
          forRentersDesc: 'Xem nhà 3D, Check-in Online và quản lý hợp đồng trong tủ cư dân',
          secLandlords: 'Cho chủ nhà & doanh nghiệp',
          forLandlordsTitle: 'Tự động hóa vận hành & CRM tổ chức',
          forLandlordsDesc: 'Quản lý phòng, hóa đơn, nhân sự và quyền truy cập Admin',
          sec3dPreview: 'Bản đồ & Không gian 3D',
          secTools: 'Công cụ & Hỗ trợ',
          chat: 'Chat hỗ trợ',
          currency: 'Quy đổi tiền tệ',
          resident: 'Tủ cư dân',
          org: 'Tổ chức CRM',
          admin: 'Quản trị Admin',
          apiDocs: 'API Protocol',
          corporate: 'Ưu đãi doanh nghiệp',
          login: 'Đăng nhập',
          logout: 'Đăng xuất',
        }
      : lang === 'en'
        ? {
            workspace3d: '3D Workspace',
            home: 'Home',
            daily: 'Daily',
            longTerm: 'Long-term',
            checkIn: 'Check-in',
            more: 'Capabilities',
            bookCta: 'Book now',
            map3d: '3D Da Nang Map',
            map3dDesc: 'District zones, road biomes & buildings',
            districtTour: '3D Street Walk (198 Lê Ấm)',
            districtTourDesc: 'First-person walk & free flight',
            building3d: '3D Building & Units',
            building3dDesc: 'Floors, layouts & interior tours',
            capHeroTitle: 'Zero-middleman 3D rental ecosystem',
            capHeroDesc: '3D map, personal cabinets for renters & landlords, full automation.',
            capHeroCta: 'Explore all capabilities',
            secRenters: 'For Renters',
            forRentersTitle: 'Rent directly from owners · 0% broker fee',
            forRentersDesc: 'Walk units in 3D, online check-in & personal Resident Cabinet',
            secLandlords: 'For Landlords & Property Teams',
            forLandlordsTitle: 'Automate bookings, CRM & team roles',
            forLandlordsDesc: 'Organization CRM, automated billing & full Admin console',
            sec3dPreview: '3D Map & Digital Twin',
            secTools: 'Tools & Support',
            chat: 'Live Support Chat',
            currency: 'Currency Converter',
            resident: 'Resident Cabinet',
            org: 'Organization CRM',
            admin: 'Admin Console',
            apiDocs: 'API Protocol',
            corporate: 'Corporate offers',
            login: 'Sign in',
            logout: 'Sign out',
          }
        : {
            workspace3d: '3D Пространство',
            home: 'Главная',
            daily: 'Посуточно',
            longTerm: 'Долгосрочно',
            checkIn: 'Check-in',
            more: 'Возможности',
            bookCta: 'Бронировать',
            map3d: '3D Карта Дананга',
            map3dDesc: 'Зоны районов, биомы дорог и дома',
            districtTour: 'Улица 3D (198 Lê Ấm)',
            districtTourDesc: 'Прогулка от 1-го лица и полёт',
            building3d: 'Здание и квартиры 3D',
            building3dDesc: 'Этажи, планировки и интерьеры',
            capHeroTitle: 'Экосистема прямой аренды без посредников',
            capHeroDesc: '3D-карта Дананга, личные кабинеты и полная автоматизация аренды.',
            capHeroCta: 'Все возможности платформы',
            secRenters: 'Для тех, кто ищет жильё',
            forRentersTitle: 'Прямая аренда без комиссий и риэлторов',
            forRentersDesc: '3D-осмотр до оплаты, Check-in Online и личный кабинет жильца',
            secLandlords: 'Для арендодателей и бизнеса',
            forLandlordsTitle: 'Автоматизация бизнеса, CRM и права доступа',
            forLandlordsDesc: 'Кабинет CRM организации, расчёты, роли и Админ-консоль',
            sec3dPreview: '3D-карта и цифровой двойник',
            secTools: 'Сервисы и поддержка',
            chat: 'Чат поддержки',
            currency: 'Конвертер валют',
            resident: 'Кабинет жильца',
            org: 'Организация CRM',
            admin: 'Админка',
            apiDocs: 'API Protocol',
            corporate: 'Корп. предложения',
            login: 'Войти',
            logout: 'Выйти',
          };

  const navBtn = (active: boolean) =>
    `${headerPresets.navLink.base} ${active ? headerPresets.navLink.active : headerPresets.navLink.idle}`;

  const is3DWorkspaceActive =
    activeRoute === 'map' || activeRoute === 'district-tour' || activeRoute === 'building';

  return (
    <header
      ref={headerRef}
      aria-hidden={collapsed}
      className={`${getHeaderClass('sticky')} transition-all duration-200 ${
        collapsed
          ? 'max-h-0 opacity-0 border-b-0 shadow-none overflow-hidden pointer-events-none'
          : 'max-h-[64px] opacity-100'
      }`}
    >
      <div className={headerPresets.inner}>
        {/* ZONE 1 (Left): Horizontal Brand Lockup + Tripo-style 3D Workspace Selector */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onNavigate('home');
            }}
            className="inline-flex items-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--t-accent)] rounded-md py-1"
            aria-label="HAVILAND Rental Explorer Home"
          >
            <HavilandBrandLockup />
          </button>

          {/* Tripo-style rounded workspace dropdown selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('workspace')}
              className="h-9 px-3 sm:px-3.5 rounded-full border text-[12.5px] font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
              style={
                openMenu === 'workspace' || is3DWorkspaceActive
                  ? {
                      background: 'var(--t-elevated)',
                      borderColor: 'var(--t-accent)',
                      color: 'var(--t-ink)',
                    }
                  : {
                      background: 'var(--t-surface)',
                      borderColor: 'var(--t-border)',
                      color: 'var(--t-ink)',
                    }
              }
              aria-expanded={openMenu === 'workspace'}
            >
              <Box className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
              <span className="hidden xs:inline sm:inline">{t.workspace3d}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--t-muted)] transition-transform duration-150 ${
                  openMenu === 'workspace' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'workspace' && (
              <div className="absolute left-0 top-full mt-2 w-[280px] bg-[var(--t-surface)] border border-[var(--t-border)] rounded-xl shadow-[var(--t-dropdown-shadow)] p-1.5 z-50 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('map');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg text-left hover:bg-[var(--t-elevated)] transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  <Map className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--t-ink)] leading-tight">{t.map3d}</div>
                    <div className="text-[11px] text-[var(--t-muted)] mt-0.5 leading-snug">{t.map3dDesc}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('district-tour');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg text-left hover:bg-[var(--t-elevated)] transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  <Footprints className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--t-ink)] leading-tight">
                      {t.districtTour}
                    </div>
                    <div className="text-[11px] text-[var(--t-muted)] mt-0.5 leading-snug">{t.districtTourDesc}</div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('building');
                  }}
                  className="w-full px-3 py-2.5 rounded-lg text-left hover:bg-[var(--t-elevated)] transition-colors flex items-start gap-2.5 cursor-pointer"
                >
                  <Building2 className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[13px] font-semibold text-[var(--t-ink)] leading-tight">{t.building3d}</div>
                    <div className="text-[11px] text-[var(--t-muted)] mt-0.5 leading-snug">{t.building3dDesc}</div>
                  </div>
                </button>
              </div>
            )}
          </div>

          <span className="hidden lg:block w-px h-5 bg-[var(--t-border)] ml-1" aria-hidden="true" />
        </div>

        {/* ZONE 2 (Center): Regrouped Clean Text Navigation + "Ещё ▾" */}
        <nav
          className="hidden md:flex items-center gap-5 lg:gap-7 flex-1 min-w-0"
          aria-label="Main navigation"
        >
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onNavigate('home');
            }}
            className={navBtn(activeRoute === 'home')}
          >
            {t.home}
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onNavigate('daily');
            }}
            className={navBtn(activeRoute === 'daily')}
          >
            {t.daily}
          </button>

          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onJumpSection('section-booking');
            }}
            className={navBtn(false)}
          >
            {t.longTerm}
          </button>

          {/* "Возможности ▾" mega-dropdown: 3D Map, Renters, Landlords, Personal Cabinets & Zero Middlemen */}
          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => toggleMenu('more')}
              className={navBtn(
                openMenu === 'more' ||
                  activeRoute === 'capabilities' ||
                  activeRoute === 'protocol' ||
                  activeRoute === 'overview',
              )}
              aria-expanded={openMenu === 'more'}
            >
              <span>{t.more}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  openMenu === 'more' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'more' && (
              <div className="absolute left-0 top-full mt-2 w-[560px] max-w-[92vw] bg-[var(--t-surface)] border border-[var(--t-border)] rounded-2xl shadow-[var(--t-dropdown-shadow)] p-3 z-50">
                {/* Top Hero Banner inside Capabilities menu */}
                <button
                  type="button"
                  onClick={() => openCapabilities('all')}
                  className="w-full p-3.5 rounded-xl bg-[var(--t-elevated)] hover:brightness-105 border border-[var(--t-border)] hover:border-[var(--t-accent)]/60 text-left transition-all flex items-center justify-between gap-3 cursor-pointer mb-3"
                >
                  <div className="min-w-0">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--t-accent)]">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>{t.more}</span>
                    </div>
                    <div className="text-[14px] font-bold text-[var(--t-ink)] mt-0.5 leading-snug">
                      {t.capHeroTitle}
                    </div>
                    <div className="text-[11.5px] text-[var(--t-muted)] mt-0.5 leading-snug">
                      {t.capHeroDesc}
                    </div>
                  </div>
                  <span
                    className="h-8 px-3 rounded-full text-[11.5px] font-bold inline-flex items-center gap-1 shrink-0"
                    style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
                  >
                    <span>{t.capHeroCta}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Column 1: For Renters & For Landlords */}
                  <div className="space-y-2">
                    <div className="px-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--t-muted)]">
                      {t.secRenters}
                    </div>
                    <button
                      type="button"
                      onClick={() => openCapabilities('renters')}
                      className="w-full p-2.5 rounded-xl border border-[var(--t-border)] hover:border-[var(--t-accent)]/60 hover:bg-[var(--t-elevated)] text-left transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <KeyRound className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[var(--t-ink)] leading-snug">
                          {t.forRentersTitle}
                        </div>
                        <div className="text-[11px] text-[var(--t-muted)] mt-0.5 leading-snug">
                          {t.forRentersDesc}
                        </div>
                      </div>
                    </button>

                    <div className="px-2 pt-1 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--t-muted)]">
                      {t.secLandlords}
                    </div>
                    <button
                      type="button"
                      onClick={() => openCapabilities('landlords')}
                      className="w-full p-2.5 rounded-xl border border-[var(--t-border)] hover:border-[var(--t-accent)]/60 hover:bg-[var(--t-elevated)] text-left transition-colors flex items-start gap-2.5 cursor-pointer"
                    >
                      <Briefcase className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[var(--t-ink)] leading-snug">
                          {t.forLandlordsTitle}
                        </div>
                        <div className="text-[11px] text-[var(--t-muted)] mt-0.5 leading-snug">
                          {t.forLandlordsDesc}
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Column 2: 3D Platform + Cabinets + Tools */}
                  <div className="space-y-1">
                    <div className="px-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--t-muted)]">
                      {t.sec3dPreview}
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onNavigate('map');
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[var(--t-elevated)] transition-colors flex items-center gap-2.5 cursor-pointer"
                    >
                      <Map className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[var(--t-ink)] leading-tight">{t.map3d}</div>
                        <div className="text-[10.5px] text-[var(--t-muted)] truncate">{t.map3dDesc}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onNavigate('district-tour');
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[var(--t-elevated)] transition-colors flex items-center gap-2.5 cursor-pointer"
                    >
                      <Footprints className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[var(--t-ink)] leading-tight">
                          {t.districtTour}
                        </div>
                        <div className="text-[10.5px] text-[var(--t-muted)] truncate">{t.districtTourDesc}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        onNavigate('building');
                      }}
                      className="w-full px-2.5 py-2 rounded-lg text-left hover:bg-[var(--t-elevated)] transition-colors flex items-center gap-2.5 cursor-pointer"
                    >
                      <Building2 className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                      <div className="min-w-0">
                        <div className="text-[12.5px] font-semibold text-[var(--t-ink)] leading-tight">
                          {t.building3d}
                        </div>
                        <div className="text-[10.5px] text-[var(--t-muted)] truncate">{t.building3dDesc}</div>
                      </div>
                    </button>

                    <div className="my-1.5 border-t border-[var(--t-border)]" />
                    <div className="grid grid-cols-3 gap-1 pt-0.5">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          if (account) onNavigate('account');
                          else openAuthModal('login');
                        }}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--t-ink)] hover:bg-[var(--t-elevated)] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                        <span className="truncate">{t.resident}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigate('org');
                        }}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--t-ink)] hover:bg-[var(--t-elevated)] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                        <span className="truncate">CRM</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigate('admin');
                        }}
                        className="px-2 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--t-ink)] hover:bg-[var(--t-elevated)] inline-flex items-center justify-center gap-1 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                        <span className="truncate">{t.admin}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenChat();
                        }}
                        className="flex-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-[var(--t-muted)] hover:text-[var(--t-ink)] hover:bg-[var(--t-elevated)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>{t.chat}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onOpenCurrency();
                        }}
                        className="flex-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-[var(--t-muted)] hover:text-[var(--t-ink)] hover:bg-[var(--t-elevated)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" />
                        <span>FX</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setOpenMenu(null);
                          onNavigate('protocol');
                        }}
                        className="flex-1 px-2 py-1.5 rounded-lg text-[11px] font-medium text-[var(--t-muted)] hover:text-[var(--t-ink)] hover:bg-[var(--t-elevated)] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Code2 className="w-3.5 h-3.5" />
                        <span>API</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* ZONE 3 (Right): Compact Controls + Primary Booking CTA + Account Profile */}
        <div className="flex items-center gap-2 shrink-0">
          {/* Compact Language & Theme selectors */}
          <div className="hidden sm:flex items-center gap-1.5">
            <LanguageSwitcher variant="dropdown" compact />
            <ThemeSwitcher variant="dropdown" compact />
          </div>

          {/* Primary Action CTA: Check-in (Right-side pill button) */}
          <button
            type="button"
            onClick={() => {
              setOpenMenu(null);
              onOpenCheckIn();
            }}
            className="hidden sm:inline-flex h-9 px-4 rounded-full hover:brightness-105 text-[12.5px] font-bold items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap shrink-0"
            style={{
              background: 'var(--t-btn-bg)',
              color: 'var(--t-btn-ink)',
            }}
          >
            <KeyRound className="w-3.5 h-3.5 shrink-0" />
            <span>{t.checkIn}</span>
          </button>

          {/* Account Avatar / Profile Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleMenu('user')}
              className="h-9 pl-1.5 pr-2.5 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0"
              aria-label="Account menu"
              aria-expanded={openMenu === 'user'}
            >
              {account?.avatarUrl ? (
                <img
                  src={account.avatarUrl}
                  alt={account.displayName}
                  className="w-6 h-6 rounded-full object-cover"
                />
              ) : (
                <span
                  className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0"
                  style={{ background: 'var(--t-elevated)', color: 'var(--t-accent)' }}
                >
                  <User className="w-3.5 h-3.5 stroke-[2.2]" />
                </span>
              )}
              <span className="hidden xl:inline truncate max-w-[100px] text-[12px]">
                {account ? account.displayName : t.login}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--t-muted)] transition-transform duration-150 ${
                  openMenu === 'user' ? 'rotate-180' : ''
                }`}
              />
            </button>

            {openMenu === 'user' && (
              <div className={headerPresets.dropdownPanelRight}>
                <div className="px-3.5 py-2 border-b border-[var(--t-border)]">
                  <div className="text-xs font-semibold text-[var(--t-ink)] truncate">
                    {account ? account.displayName : t.login}
                  </div>
                  {account?.email && (
                    <div className="text-[11px] text-[var(--t-muted)] truncate">{account.email}</div>
                  )}
                </div>

                {/* Mobile quick links (visible under md) */}
                <div className="md:hidden py-1 border-b border-[var(--t-border)]">
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onNavigate('daily');
                    }}
                    className={headerPresets.dropdownItem}
                  >
                    <span>{t.daily}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onJumpSection('section-booking');
                    }}
                    className={headerPresets.dropdownItem}
                  >
                    <span>{t.longTerm}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpenMenu(null);
                      onOpenCheckIn();
                    }}
                    className={headerPresets.dropdownItem}
                  >
                    <span>{t.checkIn}</span>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    if (account) onNavigate('account');
                    else openAuthModal('login');
                  }}
                  className={headerPresets.dropdownItem}
                >
                  <span className="inline-flex items-center gap-2">
                    <User className="w-4 h-4 text-[var(--t-muted)]" />
                    <span>{account ? t.resident : t.login}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('org');
                  }}
                  className={headerPresets.dropdownItem}
                >
                  <span className="inline-flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[var(--t-muted)]" />
                    <span>{t.org}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('admin');
                  }}
                  className={headerPresets.dropdownItem}
                >
                  <span className="inline-flex items-center gap-2">
                    <Shield className="w-4 h-4 text-[var(--t-accent)]" />
                    <span>{t.admin}</span>
                  </span>
                </button>

                <div className="my-1 border-t border-[var(--t-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onNavigate('district-tour');
                  }}
                  className={headerPresets.dropdownItem}
                >
                  <span className="inline-flex items-center gap-2">
                    <Compass className="w-4 h-4 text-[var(--t-accent)]" />
                    <span>{t.districtTour}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onJumpSection('section-longterm');
                  }}
                  className={headerPresets.dropdownItem}
                >
                  <span className="inline-flex items-center gap-2">
                    <Briefcase className="w-4 h-4 text-[var(--t-muted)]" />
                    <span>{t.corporate}</span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    onOpenCurrency();
                  }}
                  className={headerPresets.dropdownItem}
                >
                  <span className="inline-flex items-center gap-2">
                    <Coins className="w-4 h-4 text-[var(--t-muted)]" />
                    <span>{t.currency}</span>
                  </span>
                </button>

                <div className="sm:hidden my-1 border-t border-[var(--t-border)] px-3.5 py-2 space-y-2">
                  <LanguageSwitcher variant="grid" onSelect={() => setOpenMenu(null)} />
                  <ThemeSwitcher variant="grid" />
                </div>

                {account && (
                  <>
                    <div className="my-1 border-t border-[var(--t-border)]" />
                    <button
                      type="button"
                      onClick={() => {
                        setOpenMenu(null);
                        void signOutAll();
                      }}
                      className={`${headerPresets.dropdownItem} text-red-500 hover:text-red-400`}
                    >
                      <span className="inline-flex items-center gap-2">
                        <LogOut className="w-4 h-4" />
                        <span>{t.logout}</span>
                      </span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

interface TopBarCompactActionsProps {
  onNavigate: (route: AppNavRoute) => void;
  onOpenCapabilities?: (focus?: 'all' | 'renters' | 'landlords') => void;
  onOpenChat: () => void;
  onOpenCheckIn: () => void;
  onOpenCurrency: () => void;
  onJumpSection: (sectionId: string) => void;
}

/**
 * Compact migrated TopBar controls rendered inside the sticky search header on scroll,
 * replacing the collapsed main TopBar with a single unified top bar.
 */
export function TopBarCompactActions({
  onNavigate,
  onOpenCapabilities,
  onOpenChat,
  onOpenCheckIn,
  onOpenCurrency,
  onJumpSection,
}: TopBarCompactActionsProps) {
  const { lang } = useI18n();
  const { account, openAuthModal, signOutAll } = useAccount();
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  const openCapabilities = (focus: 'all' | 'renters' | 'landlords' = 'all') => {
    setOpenMenu(null);
    if (onOpenCapabilities) {
      onOpenCapabilities(focus);
    } else {
      onNavigate('capabilities');
    }
  };

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  const toggleMenu = (key: MenuKey) => {
    setOpenMenu((prev) => (prev === key ? null : key));
  };

  const t =
    lang === 'vi'
      ? {
          workspace3d: '3D',
          menu: 'Tính năng',
          allCapabilities: 'Tất cả tính năng & 0% môi giới',
          forRenters: 'Cho người tìm nhà',
          forLandlords: 'Cho chủ nhà & CRM',
          daily: 'Theo ngày',
          longTerm: 'Dài hạn',
          checkIn: 'Check-in',
          map3d: 'Bản đồ Đà Nẵng 3D',
          districtTour: 'Dạo phố 3D (198 Lê Ấm)',
          building3d: 'Tòa nhà & căn hộ 3D',
          chat: 'Chat hỗ trợ',
          currency: 'Quy đổi tiền tệ',
          resident: 'Tủ cư dân',
          org: 'Tổ chức CRM',
          admin: 'Quản trị Admin',
          apiDocs: 'API Protocol',
          login: 'Đăng nhập',
          logout: 'Đăng xuất',
        }
      : lang === 'en'
        ? {
            workspace3d: '3D',
            menu: 'Capabilities',
            allCapabilities: 'All Capabilities & 0% Broker Fee',
            forRenters: 'For Renters',
            forLandlords: 'For Landlords & CRM',
            daily: 'Daily',
            longTerm: 'Long-term',
            checkIn: 'Check-in',
            map3d: '3D Da Nang Map',
            districtTour: '3D Street Walk (198 Lê Ấm)',
            building3d: '3D Building & Units',
            chat: 'Live Support Chat',
            currency: 'Currency Converter',
            resident: 'Resident Cabinet',
            org: 'Organization CRM',
            admin: 'Admin Console',
            apiDocs: 'API Protocol',
            login: 'Sign in',
            logout: 'Sign out',
          }
        : {
            workspace3d: '3D',
            menu: 'Возможности',
            allCapabilities: 'Все возможности без посредников',
            forRenters: 'Для тех, кто ищет жильё',
            forLandlords: 'Для арендодателей и CRM',
            daily: 'Посуточно',
            longTerm: 'Долгосрочно',
            checkIn: 'Check-in',
            map3d: '3D Карта Дананга',
            districtTour: 'Улица 3D (198 Lê Ấm)',
            building3d: 'Здание и квартиры 3D',
            chat: 'Чат поддержки',
            currency: 'Конвертер валют',
            resident: 'Кабинет жильца',
            org: 'Организация CRM',
            admin: 'Админка',
            apiDocs: 'API Protocol',
            login: 'Войти',
            logout: 'Выйти',
          };

  return (
    <div ref={rootRef} className="flex items-center gap-1.5 sm:gap-2 shrink-0">
      {/* 3D Workspace selector */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu('workspace')}
          className="h-9 px-2.5 sm:px-3 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          aria-expanded={openMenu === 'workspace'}
        >
          <Box className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
          <span className="hidden sm:inline">{t.workspace3d}</span>
          <ChevronDown className={`w-3 h-3 text-[var(--t-muted)] transition-transform ${openMenu === 'workspace' ? 'rotate-180' : ''}`} />
        </button>

        {openMenu === 'workspace' && (
          <div className="absolute right-0 top-full mt-2 w-[250px] bg-[var(--t-surface)] border border-[var(--t-border)] rounded-xl shadow-[var(--t-dropdown-shadow)] p-1.5 z-50 space-y-0.5">
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('map');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Map className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span>{t.map3d}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('district-tour');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Footprints className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span>{t.districtTour}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('building');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span>{t.building3d}</span>
              </span>
            </button>
          </div>
        )}
      </div>

      {/* Unified "Возможности" menu carrying platform overview & navigation links */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu('more')}
          className="h-9 px-2.5 sm:px-3 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
          aria-expanded={openMenu === 'more'}
        >
          <span>{t.menu}</span>
          <ChevronDown className={`w-3.5 h-3.5 text-[var(--t-muted)] transition-transform ${openMenu === 'more' ? 'rotate-180' : ''}`} />
        </button>

        {openMenu === 'more' && (
          <div className={headerPresets.dropdownPanelRight}>
            <button
              type="button"
              onClick={() => openCapabilities('all')}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2 font-semibold text-[var(--t-accent)]">
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>{t.allCapabilities}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => openCapabilities('renters')}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span>{t.forRenters}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => openCapabilities('landlords')}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Briefcase className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span>{t.forLandlords}</span>
              </span>
            </button>

            <div className="my-1 border-t border-[var(--t-border)]" />
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('daily');
              }}
              className={headerPresets.dropdownItem}
            >
              <span>{t.daily}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onJumpSection('section-booking');
              }}
              className={headerPresets.dropdownItem}
            >
              <span>{t.longTerm}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onOpenCheckIn();
              }}
              className={headerPresets.dropdownItem}
            >
              <span>{t.checkIn}</span>
            </button>

            <div className="my-1 border-t border-[var(--t-border)]" />
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onOpenChat();
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <MessageCircle className="w-3.5 h-3.5 text-[var(--t-accent)]" />
                <span>{t.chat}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onOpenCurrency();
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Coins className="w-3.5 h-3.5 text-[var(--t-muted)]" />
                <span>{t.currency}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('protocol');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Code2 className="w-3.5 h-3.5 text-[var(--t-muted)]" />
                <span>{t.apiDocs}</span>
              </span>
            </button>

            <div className="xl:hidden my-1.5 border-t border-[var(--t-border)] px-3.5 py-2 space-y-2">
              <LanguageSwitcher variant="grid" onSelect={() => setOpenMenu(null)} />
              <ThemeSwitcher variant="grid" />
            </div>
          </div>
        )}
      </div>

      {/* Language + Theme on wide screens */}
      <div className="hidden xl:flex items-center gap-1.5">
        <LanguageSwitcher variant="dropdown" compact />
        <ThemeSwitcher variant="dropdown" compact />
      </div>

      {/* Account / Consoles menu */}
      <div className="relative">
        <button
          type="button"
          onClick={() => toggleMenu('user')}
          className="h-9 pl-1.5 pr-2.5 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          aria-label="Account menu"
          aria-expanded={openMenu === 'user'}
        >
          {account?.avatarUrl ? (
            <img src={account.avatarUrl} alt={account.displayName} className="w-6 h-6 rounded-full object-cover" />
          ) : (
            <span
              className="w-6 h-6 rounded-full inline-flex items-center justify-center shrink-0"
              style={{ background: 'var(--t-elevated)', color: 'var(--t-accent)' }}
            >
              <User className="w-3.5 h-3.5 stroke-[2.2]" />
            </span>
          )}
          <span className="hidden md:inline truncate max-w-[84px] text-[12px]">
            {account ? account.displayName : t.login}
          </span>
          <ChevronDown className={`w-3 h-3 text-[var(--t-muted)] transition-transform ${openMenu === 'user' ? 'rotate-180' : ''}`} />
        </button>

        {openMenu === 'user' && (
          <div className={headerPresets.dropdownPanelRight}>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                if (account) onNavigate('account');
                else openAuthModal('login');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <User className="w-4 h-4 text-[var(--t-muted)]" />
                <span>{account ? t.resident : t.login}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('org');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Building2 className="w-4 h-4 text-[var(--t-muted)]" />
                <span>{t.org}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                onNavigate('admin');
              }}
              className={headerPresets.dropdownItem}
            >
              <span className="inline-flex items-center gap-2">
                <Shield className="w-4 h-4 text-[var(--t-accent)]" />
                <span>{t.admin}</span>
              </span>
            </button>
            {account && (
              <>
                <div className="my-1 border-t border-[var(--t-border)]" />
                <button
                  type="button"
                  onClick={() => {
                    setOpenMenu(null);
                    void signOutAll();
                  }}
                  className={`${headerPresets.dropdownItem} text-red-500 hover:text-red-400`}
                >
                  <span className="inline-flex items-center gap-2">
                    <LogOut className="w-4 h-4" />
                    <span>{t.logout}</span>
                  </span>
                </button>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
