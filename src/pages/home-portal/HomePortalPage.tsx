import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  Building2,
  Calendar,
  Car,
  Check,
  CheckCircle2,
  ChevronDown,
  Compass,
  Droplets,
  FileText,
  Gauge,
  Headphones,
  Heart,
  KeyRound,
  Languages,
  MapPin,
  Minus,
  Phone,
  Play,
  Plus,
  Search,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  VolumeX,
  Waves,
  Wifi,
  Zap,
} from 'lucide-react';
import { ApartmentEntity, type RoomCategory } from '@/src/entities/apartment/model/types';
import { LE_AM_178_BUILDING } from '@/src/entities/building/model/leAm178';
import { DANANG_DISTRICTS } from '@/src/entities/district/model/danangDistricts';
import { useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { useI18n } from '@/src/shared/lib/i18n';
import { useCurrency } from '@/src/shared/lib/currency';
import { useAccount } from '@/src/app/providers/AccountProvider';
import { useTheme } from '@/src/app/providers/ThemeProvider';
import { formatArea } from '@/src/shared/lib/format';
import { SafeImage } from '@/src/shared/ui/SafeImage';
import { getThemeExteriorImage, MEDIA_ASSETS } from '@/src/shared/config/media';
import {
  HavilandBrandLockup,
  TopBarCompactActions,
  type AppNavRoute,
} from '@/src/widgets/top-bar/TopBar';
import { InteractiveCartoonScene } from '@/src/widgets/cartoon-scene/InteractiveCartoonScene';
import signingF1 from '@/src/assets/images/gta_scene_signing_f1_1798127644524.jpg';
import signingF2 from '@/src/assets/images/gta_scene_signing_f2_1798127645061.jpg';
import handoverImg from '@/src/assets/images/gta_scene_handover_1798127645695.jpg';
import metersImg from '@/src/assets/images/gta_scene_meters_1798127646261.jpg';
import supportImg from '@/src/assets/images/gta_scene_support_1798127647314.jpg';

const SIGNING_FRAMES = [signingF1, signingF2];
const HANDOVER_FRAMES = [handoverImg];
const METERS_FRAMES = [metersImg];
const SUPPORT_FRAMES = [supportImg];
import {
  bookingBarPresets,
  pillTabPresets,
  showcaseCardPresets,
} from '@/src/shared/lib/presets/layout';

type HavilandBrand = 'sujet' | 'salve' | 'dorm';

interface HomePortalPageProps {
  onSelectApartment: (apartmentId: string) => void;
  onOpenSatelliteMap: () => void;
  onOpenBuilding3D: () => void;
  onOpenFpsTour: (apartmentId?: string) => void;
  onOpenCheckIn: () => void;
  onOpenBuildingTour: () => void;
  onOpenChat: () => void;
  onOpenOwner: () => void;
  onOpenCurrency: () => void;
  onOpenDistrictTour?: () => void;
  onNavigate?: (route: AppNavRoute) => void;
  onOpenCapabilities?: (focus?: 'all' | 'renters' | 'landlords') => void;
  onJumpSection?: (sectionId: string) => void;
  onStickyHeaderChange?: (stuck: boolean) => void;
}

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function HomePortalPage({
  onSelectApartment,
  onOpenSatelliteMap,
  onOpenBuilding3D,
  onOpenFpsTour,
  onOpenCheckIn,
  onOpenBuildingTour,
  onOpenChat,
  onOpenOwner,
  onOpenCurrency,
  onOpenDistrictTour,
  onNavigate,
  onOpenCapabilities,
  onJumpSection,
  onStickyHeaderChange,
}: HomePortalPageProps) {
  const { apartments } = useResidenceStore();
  const { lang } = useI18n();
  const { formatByLanguage, formatUsdSeed, rates } = useCurrency();
  const { isFavorite, toggleFavorite } = useAccount();
  const { theme } = useTheme();
  const heroExteriorSrc = getThemeExteriorImage(theme);

  const mainRef = useRef<HTMLElement | null>(null);
  const stickySentinelRef = useRef<HTMLDivElement | null>(null);
  const checkInInputRef = useRef<HTMLInputElement | null>(null);
  const checkOutInputRef = useRef<HTMLInputElement | null>(null);
  const guestsPopoverRef = useRef<HTMLDivElement | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [checkIn, setCheckIn] = useState(addDaysIso(3));
  const [checkOut, setCheckOut] = useState(addDaysIso(4));
  const [rooms, setRooms] = useState(1);
  const [guests, setGuests] = useState(1);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [barStuck, setBarStuck] = useState(false);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [activeBrand, setActiveBrand] = useState<HavilandBrand>('dorm');
  const [categoryFilter, setCategoryFilter] = useState<RoomCategory | 'all'>('all');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [expandedCalcId, setExpandedCalcId] = useState<string | null>(null);

  const stuckRef = useRef(false);

  useEffect(() => {
    const mainEl = mainRef.current;
    const sentinelEl = stickySentinelRef.current;
    if (!mainEl || !sentinelEl) return;

    const handleScroll = () => {
      const top = mainEl.scrollTop;
      setShowBackToTop(top > 260);

      // Hysteresis on scrollTop vs sentinel offsetTop prevents any oscillation when TopBar collapses
      const threshold = Math.max(220, sentinelEl.offsetTop - 8);
      const nextStuck = stuckRef.current ? top > threshold - 48 : top >= threshold;
      if (nextStuck !== stuckRef.current) {
        stuckRef.current = nextStuck;
        setBarStuck(nextStuck);
        onStickyHeaderChange?.(nextStuck);
      }
    };

    mainEl.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => {
      mainEl.removeEventListener('scroll', handleScroll);
      stuckRef.current = false;
      onStickyHeaderChange?.(false);
    };
  }, [onStickyHeaderChange]);

  useEffect(() => {
    if (!guestsOpen) return;
    const onOutsideClick = (e: MouseEvent) => {
      if (guestsPopoverRef.current && !guestsPopoverRef.current.contains(e.target as Node)) {
        setGuestsOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutsideClick);
    return () => document.removeEventListener('mousedown', onOutsideClick);
  }, [guestsOpen]);

  const formatShortDate = (iso: string): string => {
    const parts = iso.split('-').map(Number);
    if (parts.length !== 3 || parts.some(Number.isNaN)) return iso;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    const day = d.getDate();
    if (lang === 'vi') {
      const wk = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][d.getDay()];
      return `${wk} ${day} Th${d.getMonth() + 1}`;
    }
    if (lang === 'en') {
      const wk = ['S', 'M', 'T', 'W', 'T', 'F', 'S'][d.getDay()];
      const mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][d.getMonth()];
      return `${wk} ${day} ${mo}`;
    }
    const wk = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'][d.getDay()];
    const mo = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'][d.getMonth()];
    return `${wk} ${day} ${mo}`;
  };

  const openDatePicker = (ref: React.RefObject<HTMLInputElement | null>) => {
    const el = ref.current;
    if (!el) return;
    try {
      if (typeof el.showPicker === 'function') {
        el.showPicker();
        return;
      }
    } catch {
      // Fallback below
    }
    el.focus();
    el.click();
  };

  const availableCount = useMemo(
    () => apartments.filter((a) => a.status === 'available').length,
    [apartments],
  );

  const filteredApartments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return apartments.filter((apt) => {
      if (categoryFilter !== 'all' && apt.category !== categoryFilter) return false;
      if (onlyAvailable && apt.status !== 'available') return false;
      if (apt.maxGuests < guests) return false;
      if (q) {
        const hay = `${apt.code} ${apt.title} ${apt.viewLabel} ${apt.description} 178 le am 198 hoa xuan da nang`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [apartments, categoryFilter, onlyAvailable, guests, searchQuery]);

  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setGuestsOpen(false);
    scrollTo('section-booking');
  };

  const brandCards: Record<
    HavilandBrand,
    Array<{ id: string; title: string; image: string; action: 'category' | 'building' | 'map'; category?: RoomCategory | 'all' }>
  > = {
    dorm: [
      {
        id: 'dorm-beachside',
        title: 'Dorm Beachside Da Nang By Haviland',
        image: MEDIA_ASSETS.oneBedGarden,
        action: 'category',
        category: '1br',
      },
      {
        id: 'dorm-garden',
        title: 'Dorm Garden Da Nang By Haviland',
        image: MEDIA_ASSETS.penthouseSky,
        action: 'category',
        category: 'penthouse',
      },
    ],
    sujet: [
      {
        id: 'sujet-han-river',
        title: 'Sujet Studio Han River By Haviland',
        image: MEDIA_ASSETS.studioRiver,
        action: 'category',
        category: 'studio',
      },
      {
        id: 'sujet-corner',
        title: 'Sujet Corner Residence 2BR',
        image: MEDIA_ASSETS.twoBedCorner,
        action: 'category',
        category: '2br',
      },
    ],
    salve: [
      {
        id: 'salve-178',
        title: 'Salve Boutique Suites 178 Lê Am',
        image: heroExteriorSrc,
        action: 'building',
      },
      {
        id: 'salve-rooftop',
        title: 'Salve Rooftop Sky Loft & Pool',
        image: MEDIA_ASSETS.roofDeck,
        action: 'map',
      },
    ],
  };

  const barLabels =
    lang === 'vi'
      ? {
          whereTitle: 'Bạn muốn đi đâu?',
          wherePlaceholder: 'Điểm đến, khách sạn...',
          checkIn: 'Nhận phòng',
          checkOut: 'Trả phòng',
          room: 'Phòng',
          rooms: 'Phòng',
          guest: 'Khách',
          guests: 'Khách',
          search: 'Tìm kiếm',
        }
      : lang === 'en'
        ? {
            whereTitle: 'Where are you going?',
            wherePlaceholder: 'Destination, hotel...',
            checkIn: 'Check-in',
            checkOut: 'Check-out',
            room: 'Room',
            rooms: 'Rooms',
            guest: 'Guest',
            guests: 'Guests',
            search: 'Search',
          }
        : {
            whereTitle: 'Where are you going?',
            wherePlaceholder: 'Куда едем, отель...',
            checkIn: 'Check-in',
            checkOut: 'Check-out',
            room: 'Room',
            rooms: 'Rooms',
            guest: 'Guests',
            guests: 'Guests',
            search: 'Search',
          };

  const c =
    lang === 'vi'
      ? {
          heroKicker: 'Đà Nẵng · Mọi hình thức thuê trực tiếp từ chủ nhà riêng',
          heroTitle: 'Thuê nhà tại Đà Nẵng với hợp đồng rõ ràng, chi phí minh bạch và hỗ trợ 24/7',
          heroSub:
            'Thuê theo ngày, theo tháng hoặc dài hạn từ các chủ nhà chào đón khách quốc tế ổn định. Không đổi điều kiện giữa chừng, không rào cản ngôn ngữ — xem trước căn hộ bằng 3D.',
          heroCtaPrimary: 'Mở bản đồ 3D',
          heroCtaSecondary: 'Xem căn hộ & tầng 3D',
          heroCtaMedia: 'Video thực tế',
          searchLocation: 'Khu vực / Quận',
          searchCheckIn: 'Nhận phòng',
          searchCheckOut: 'Trả phòng',
          searchGuests: 'Số khách',
          searchType: 'Loại căn hộ',
          searchBtn: 'Tìm căn hộ',
          stats: [
            { value: `${apartments.length}`, label: 'Căn hộ dịch vụ', sub: `${availableCount} căn đang trống` },
            { value: '0%', label: 'Phí môi giới', sub: 'Liên hệ chủ nhà qua Zalo' },
            { value: '24/7', label: 'Check-in Online', sub: 'Khóa cửa thông minh Smart Lock' },
            { value: '5 tầng', label: 'Hồ bơi sân thượng', sub: 'Năng lượng mặt trời & BBQ' },
          ],
          bookingKicker: 'Đặt phòng & căn hộ',
          bookingTitle: 'Danh sách căn hộ nổi bật tại 178 Lê Am',
          bookingSub: 'Giá gốc niêm yết bằng VND — tự động quy đổi minh bạch sang USD & RUB.',
          onlyAvail: 'Chỉ căn trống',
          emptyMsg: 'Không có căn hộ phù hợp số khách hoặc bộ lọc hiện tại.',
          tourBtn: 'Tour 3D',
          bookBtn: 'Chi tiết & đặt',
          perMonth: '/ tháng',
          unitPrefix: 'Căn',
          floorUnit: 'Tầng',
          distKicker: 'Khám phá khu vực',
          distTitle: 'Hệ thống quận & vị trí tại Đà Nẵng',
          distSub: 'Hiện chỉ mở đặt trực tuyến tại khu vực đã có tòa nhà thực tế (Hòa Xuân).',
          distOpenBtn: 'Mở trên bản đồ vệ tinh',
          distSoon: 'Sắp ra mắt',
          longKicker: 'Lưu trú dài hạn',
          longTitle: 'Gói thuê linh hoạt cho cá nhân & doanh nghiệp',
          longSub: 'Hợp đồng rõ ràng, đăng ký tạm trú đầy đủ, minh bạch điện nước.',
          plans: [
            {
              tag: 'Ngắn hạn',
              title: 'Thuê theo ngày / tuần',
              perk: 'Giảm 10% từ 7 đêm',
              desc: 'Phù hợp công tác và du lịch Đà Nẵng. Đã bao gồm dọn phòng, Wi-Fi tốc độ cao và check-in tự động.',
              action: 'Chọn căn trống',
            },
            {
              tag: 'Phổ biến nhất',
              title: 'Lưu trú dài hạn 1–3 tháng',
              perk: 'Giảm 8% giá thuê tháng',
              desc: 'Giá gốc tính bằng VND cố định suốt kỳ hợp đồng. Thanh toán trực tiếp, không qua trung gian.',
              action: 'Xem bảng giá VND',
            },
            {
              tag: 'Doanh nghiệp',
              title: 'Gói công ty & 6–12 tháng',
              perk: 'Ưu đãi riêng & xuất hóa đơn',
              desc: 'Dành cho đội ngũ remote, chuyên gia dài hạn hoặc đối tác cần quản lý nhiều căn hộ cùng tòa nhà.',
              action: 'Liên hệ Zalo chủ nhà',
            },
          ],
          techKicker: 'Công nghệ vận hành',
          techTitle: 'Check-in Online & bản sao số 3D của tòa nhà',
          techSub: 'Trải nghiệm hoàn toàn tự chủ trên điện thoại trước và sau khi nhận phòng.',
          checkinCardTitle: 'Check-in Online trong 3 bước',
          checkinCardDesc:
            'Nhập mã đặt phòng, xác nhận giờ đến và nhận mã PIN khóa cửa thông minh ngay trên trình duyệt — không cần xếp hàng tại quầy.',
          checkinCardBtn: 'Thử Check-in Online',
          twinCardTitle: 'Bản đồ vệ tinh & nhà 3D tương tác',
          twinCardDesc:
            'Xem chính xác vị trí 178 Lê Am trên bản đồ vệ tinh thực, mở mái trượt, chọn từng tầng và đi dạo bên trong căn hộ bằng góc nhìn thứ nhất.',
          twinCardBtn: 'Mở mô hình 3D',
          aboutKicker: 'Về chúng tôi',
          aboutTitle: 'Tiện ích & tiêu chuẩn vận hành Lê Am Căn Hộ',
          aboutDesc:
            'Tòa nhà căn hộ dịch vụ 5 tầng thiết kế tối ưu ánh sáng tự nhiên tại khu dân cư yên tĩnh Hòa Xuân, cách sân bay Đà Nẵng và trung tâm chỉ 10 phút di chuyển.',
          amenities: [
            { icon: 'waves', label: 'Hồ bơi sân thượng' },
            { icon: 'key', label: 'Khóa thông minh 24/7' },
            { icon: 'wifi', label: 'Internet cáp quang riêng' },
            { icon: 'car', label: 'Bãi đỗ xe máy & ô tô' },
            { icon: 'shield', label: 'An ninh & camera 24/7' },
            { icon: 'sparkles', label: 'Dọn phòng định kỳ' },
          ],
          blogKicker: 'Blog & Cẩm nang',
          blogTitle: 'Kinh nghiệm sống & thuê nhà tại Đà Nẵng',
          posts: [
            {
              tag: 'Khu vực',
              title: 'Vì sao Hòa Xuân là lựa chọn yên tĩnh lý tưởng cho người làm việc từ xa?',
              desc: 'Không gian xanh, đường rộng thoáng, giá thuê dễ chịu hơn khu biển Mỹ An và di chuyển nhanh về trung tâm Hải Châu.',
              img: MEDIA_ASSETS.oneBedGarden,
            },
            {
              tag: 'Tài chính',
              title: 'Hướng dẫn thuê căn hộ trực tiếp bằng VND & quy đổi tỷ giá minh bạch',
              desc: 'Cách tính tiền cọc, chi phí điện nước và chuyển đổi giá VND sang USD/RUB theo tỷ giá cập nhật hàng ngày.',
              img: MEDIA_ASSETS.studioRiver,
            },
            {
              tag: 'Công nghệ',
              title: 'Check-in Online & xem nhà 3D từ xa trước khi đặt cọc',
              desc: 'Tránh rủi ro ảnh chỉnh sửa: đi thử từng phòng bằng tour 3D góc nhìn thứ nhất ngay trên điện thoại.',
              img: MEDIA_ASSETS.penthouseSky,
            },
          ],
          footerDesc:
            'Hệ thống căn hộ dịch vụ trực tiếp chủ nhà tại Hòa Xuân, Đà Nẵng. Giao diện tham chiếu cấu trúc cổng đặt phòng chuyên nghiệp tại Việt Nam kết hợp công nghệ bản đồ 3D.',
          footerNav: 'Điều hướng',
          footerServices: 'Dịch vụ',
          footerContact: 'Liên hệ chính thức',
          footerAddress: '178 Lê Am, P. Hòa Xuân, Q. Cẩm Lệ, TP. Đà Nẵng',
          footerRights: '© 2026 Lê Am Residence · Đặt phòng trực tiếp không qua môi giới',
        }
      : lang === 'en'
        ? {
            heroKicker: 'Da Nang · All rental types directly from private owners',
            heroTitle: 'Rent in Da Nang with a clear bilingual contract, transparent utilities & 24/7 support',
            heroSub:
              'Daily, monthly, or long-term stays directly from verified owners who genuinely welcome international residents. No "no foreigners" surprises, no rewritten terms — walk through units in 3D before paying.',
            heroCtaPrimary: 'Open 3D Map',
            heroCtaSecondary: '3D Building & Floors',
            heroCtaMedia: 'Video tour',
            searchLocation: 'District / Location',
            searchCheckIn: 'Check-in',
            searchCheckOut: 'Check-out',
            searchGuests: 'Guests',
            searchType: 'Room type',
            searchBtn: 'Search units',
            stats: [
              { value: `${apartments.length}`, label: 'Serviced apartments', sub: `${availableCount} available now` },
              { value: '0%', label: 'Broker fee', sub: 'Direct owner contact' },
              { value: '24/7', label: 'Online Check-in', sub: 'Smart-lock entry PIN' },
              { value: '5 floors', label: 'Rooftop pool', sub: 'Teak deck & solar roof' },
            ],
            bookingKicker: 'Booking & Rooms',
            bookingTitle: 'Featured Apartments at 178 Lê Am',
            bookingSub: 'All base pricing is stored in VND with live transparent conversion to USD & RUB.',
            onlyAvail: 'Available only',
            emptyMsg: 'No apartments match your guest count or selected category.',
            tourBtn: '3D Tour',
            bookBtn: 'Details & book',
            perMonth: '/ month',
            unitPrefix: 'Unit',
            floorUnit: 'Fl.',
            distKicker: 'Explore Brands & Areas',
            distTitle: 'Districts across Da Nang',
            distSub: 'Active online bookings are currently open in Hoa Xuan where our live property is located.',
            distOpenBtn: 'Open on satellite map',
            distSoon: 'Coming soon',
            longKicker: 'Long-term Stay',
            longTitle: 'Flexible stay packages for guests & teams',
            longSub: 'Clear lease terms, transparent utilities, and zero agency commission.',
            plans: [
              {
                tag: 'Short stay',
                title: 'Daily & Weekly',
                perk: '10% off 7+ nights',
                desc: 'Ideal for business trips and holidays. Includes housekeeping, dedicated Wi-Fi, and self check-in.',
                action: 'Browse available',
              },
              {
                tag: 'Most popular',
                title: 'Monthly Stay (1–3 mo)',
                perk: '8% monthly discount',
                desc: 'Fixed VND base rent for the entire lease term. Book directly with the property owner.',
                action: 'View VND rates',
              },
              {
                tag: 'Corporate',
                title: 'Teams & 6–12 Months',
                perk: 'Custom rates & invoicing',
                desc: 'Tailored packages for remote teams, expats, or companies housing staff in one building.',
                action: 'Contact owner',
              },
            ],
            techKicker: 'Smart Operations',
            techTitle: 'Online Check-in & Interactive 3D Digital Twin',
            techSub: 'Handle everything from your phone before and after arrival.',
            checkinCardTitle: 'Online Check-in in 3 steps',
            checkinCardDesc:
              'Enter your booking reference, confirm arrival time, and receive your smart-lock PIN straight in the browser — no reception desk required.',
            checkinCardBtn: 'Launch Online Check-in',
            twinCardTitle: 'Live Satellite Map & 3D Building',
            twinCardDesc:
              'Inspect 178 Lê Am on real satellite imagery, slide open the rooftop, pick any floor, and walk inside each apartment in first-person 3D.',
            twinCardBtn: 'Open 3D model',
            aboutKicker: 'About Us',
            aboutTitle: 'Amenities & Operating Standard',
            aboutDesc:
              'A 5-story boutique residence designed for quiet coastal living in Hoa Xuan, just minutes from Da Nang Airport and Han River center.',
            amenities: [
              { icon: 'waves', label: 'Rooftop pool' },
              { icon: 'key', label: 'Smart lock 24/7' },
              { icon: 'wifi', label: 'Dedicated fiber Wi-Fi' },
              { icon: 'car', label: 'Motorbike & car parking' },
              { icon: 'shield', label: '24/7 security & CCTV' },
              { icon: 'sparkles', label: 'Scheduled housekeeping' },
            ],
            blogKicker: 'Blog & Guides',
            blogTitle: 'Living & Renting Guides for Da Nang',
            posts: [
              {
                tag: 'Districts',
                title: 'Why Hoa Xuan is Da Nang’s calmest neighborhood for remote work',
                desc: 'Wide green streets, modern residences, better value than beachfront blocks, and fast city access.',
                img: MEDIA_ASSETS.oneBedGarden,
              },
              {
                tag: 'Pricing',
                title: 'Direct VND-first pricing and transparent live currency conversion',
                desc: 'How deposits, utilities, and official daily CBR/USD conversion keep monthly rent predictable.',
                img: MEDIA_ASSETS.studioRiver,
              },
              {
                tag: 'Tech',
                title: 'Tour apartments in 3D & check in online before flying in',
                desc: 'Walk through the exact floorplan in first-person 3D so there are zero surprises on arrival.',
                img: MEDIA_ASSETS.penthouseSky,
              },
            ],
            footerDesc:
              'Owner-operated serviced apartment portal in Hoa Xuan, Da Nang, combining Vietnamese hospitality portal structure with real-time 3D exploration.',
            footerNav: 'Navigation',
            footerServices: 'Services',
            footerContact: 'Official Contact',
            footerAddress: '178 Lê Am, Hoa Xuan, Cam Le, Da Nang',
            footerRights: '© 2026 Lê Am Residence · Direct bookings, zero broker fees',
          }
        : {
            heroKicker: 'Дананг · Все виды прямой аренды от частных собственников',
            heroTitle: 'Аренда в Дананге с понятным договором, прозрачной коммуналкой и поддержкой 24/7',
            heroSub:
              'Посуточно, на 1–3 месяца или на год — напрямую у владельцев, которые сами хотят спокойных долгосрочных жильцов из России и Европы. Без отказов и смены условий, а перед оплатой можно пройтись по квартире в 3D.',
            heroCtaPrimary: 'Открыть 3D-карту',
            heroCtaSecondary: 'Квартиры и этажи 3D',
            heroCtaMedia: 'Видео-обзор дома',
            searchLocation: 'Район / Локация',
            searchCheckIn: 'Заезд',
            searchCheckOut: 'Выезд',
            searchGuests: 'Гости',
            searchType: 'Тип квартиры',
            searchBtn: 'Найти жильё',
            stats: [
              { value: `${apartments.length}`, label: 'Квартир в доме', sub: `${availableCount} свободны сейчас` },
              { value: '0%', label: 'Комиссия', sub: 'Прямой контакт с владельцем' },
              { value: '24/7', label: 'Check-in Online', sub: 'Умный замок Smart Lock' },
              { value: '5 этажей', label: 'Бассейн на крыше', sub: 'Терраса и солнечные панели' },
            ],
            bookingKicker: 'Бронирование (Đặt phòng)',
            bookingTitle: 'Квартиры в резиденции 178 Lê Am',
            bookingSub:
              'Базовая стоимость всегда хранится в донгах (VND), а для русского языка автоматически пересчитывается в рубли по официальному курсу ЦБ РФ.',
            onlyAvail: 'Только свободные',
            emptyMsg: 'По заданному количеству гостей или фильтру квартир нет.',
            tourBtn: '3D-тур',
            bookBtn: 'Подробнее и бронь',
            perMonth: '/ мес',
            unitPrefix: 'Кв.',
            floorUnit: 'эт.',
            distKicker: 'Районы и локации',
            distTitle: 'Карта районов Дананга',
            distSub: 'Кликабельны и открыты для бронирования только районы с нашими объектами (Хоа Сюань).',
            distOpenBtn: 'Открыть на спутниковой карте',
            distSoon: 'Скоро открытие',
            longKicker: 'Долгосрочная аренда (Lưu trú dài hạn)',
            longTitle: 'Тарифы для жизни, удалёнки и компаний',
            longSub: 'Понятный договор, регистрация проживания во Вьетнаме, прозрачная коммуналка.',
            plans: [
              {
                tag: 'Краткосрочно',
                title: 'Посуточно и от недели',
                perk: 'Скидка 10% от 7 ночей',
                desc: 'Подойдёт для отпуска и командировок. Уборка, быстрый Wi-Fi и самостоятельный заезд Check-in Online.',
                action: 'Выбрать свободную',
              },
              {
                tag: 'Популярный выбор',
                title: 'Долгосрочно 1–3 месяца',
                perk: 'Скидка 8% при аренде на месяц',
                desc: 'Фиксированная цена в донгах (VND) на весь срок договора. Бронирование напрямую у собственника.',
                action: 'Смотреть цены VND',
              },
              {
                tag: 'Для бизнеса',
                title: 'Команды и 6–12 месяцев',
                perk: 'Индивидуальные условия и счета',
                desc: 'Корпоративное размещение сотрудников и долгосрочные контракты на несколько квартир в одном здании.',
                action: 'Написать собственнику',
              },
            ],
            techKicker: 'Сервис и технологии',
            techTitle: 'Онлайн-заселение и 3D-двойник здания',
            techSub: 'Всё управление поездкой со смартфона — до и после приезда в Дананг.',
            checkinCardTitle: 'Check-in Online за 3 шага',
            checkinCardDesc:
              'Укажите имя, номер квартиры и время заезда — и мгновенно получите PIN-код от смарт-замка без ожидания менеджера и очередей.',
            checkinCardBtn: 'Попробовать Check-in Online',
            twinCardTitle: 'Спутниковая карта и 3D-дом 178 Lê Am',
            twinCardDesc:
              'Настоящий спутник с фильтрами районов и радиусом «Около меня», раздвижная крыша с бассейном, разрез по этажам и прогулка внутри квартир от 1-го лица.',
            twinCardBtn: 'Открыть 3D-модель',
            aboutKicker: 'О нас (Về chúng tôi)',
            aboutTitle: 'Оснащение и стандарты дома Lê Am 178',
            aboutDesc:
              'Бутик-резиденция на 5 этажей в спокойном районе Хоа Сюань: зелёные широкие улицы, 10 минут до аэропорта и центра Дананга, прямое управление без посредников.',
            amenities: [
              { icon: 'waves', label: 'Бассейн на крыше' },
              { icon: 'key', label: 'Смарт-замок 24/7' },
              { icon: 'wifi', label: 'Выделенный оптоволоконный Wi-Fi' },
              { icon: 'car', label: 'Парковка байков и авто' },
              { icon: 'shield', label: 'Охрана и камеры 24/7' },
              { icon: 'sparkles', label: 'Регулярная уборка' },
            ],
            blogKicker: 'Блог и гид (Blog)',
            blogTitle: 'Полезное о жизни и аренде в Дананге',
            posts: [
              {
                tag: 'Район',
                title: 'Почему Хоа Сюань — лучший тихий район для жизни и удалёнки',
                desc: 'Широкие улицы без шума туристических баров, новые дома и быстрый выезд в центр Хай Тяу и к морю.',
                img: MEDIA_ASSETS.oneBedGarden,
              },
              {
                tag: 'Финансы',
                title: 'Как устроена цена в донгах (VND) и пересчёт в рубли по курсу ЦБ',
                desc: 'Собственник фиксирует ставку в VND, а вы видите честный эквивалент в рублях и долларах прямо в карточке.',
                img: MEDIA_ASSETS.studioRiver,
              },
              {
                tag: 'Технологии',
                title: 'Как работает Check-in Online и осмотр квартиры в 3D до прилёта',
                desc: 'Пройдитесь по планировке от первого лица заранее — без сюрпризов при заселении.',
                img: MEDIA_ASSETS.penthouseSky,
              },
            ],
            footerDesc:
              'Портал прямой аренды апартаментов в Хоа Сюань, Дананг. Построен по структуре современного вьетнамского сервиса аренды с добавлением реальной 3D-карты и кабинета собственника.',
            footerNav: 'Навигация',
            footerServices: 'Разделы',
            footerContact: 'Контакты',
            footerAddress: '178 Lê Am, Хоа Сюань, Кам Ле, Дананг',
            footerRights: '© 2026 Lê Am Residence · Прямая аренда без посредников',
          };

  const catOptions: Array<{ id: RoomCategory | 'all'; label: string }> =
    lang === 'vi'
      ? [
          { id: 'all', label: 'Tất cả' },
          { id: 'studio', label: 'Studio' },
          { id: '1br', label: '1 phòng ngủ' },
          { id: '2br', label: '2 phòng ngủ' },
          { id: 'penthouse', label: 'Penthouse' },
        ]
      : lang === 'en'
        ? [
            { id: 'all', label: 'All' },
            { id: 'studio', label: 'Studio' },
            { id: '1br', label: '1 BR' },
            { id: '2br', label: '2 BR' },
            { id: 'penthouse', label: 'Penthouse' },
          ]
        : [
            { id: 'all', label: 'Все' },
            { id: 'studio', label: 'Студия' },
            { id: '1br', label: '1 спальня' },
            { id: '2br', label: '2 спальни' },
            { id: 'penthouse', label: 'Пентхаус' },
          ];

  const renderAmenityIcon = (key: string) => {
    switch (key) {
      case 'waves':
        return <Waves className="w-5 h-5 text-[#0F52BA]" />;
      case 'key':
        return <KeyRound className="w-5 h-5 text-[#0F52BA]" />;
      case 'wifi':
        return <Wifi className="w-5 h-5 text-[#0F52BA]" />;
      case 'car':
        return <Car className="w-5 h-5 text-[#0F52BA]" />;
      case 'shield':
        return <ShieldCheck className="w-5 h-5 text-[#0F52BA]" />;
      default:
        return <Sparkles className="w-5 h-5 text-[#0F52BA]" />;
    }
  };

  return (
    <main ref={mainRef} className="relative flex-1 overflow-y-auto bg-white scroll-smooth">
      {/* 1. Clean Hero Photo Banner — interactive 3D street moved to separate District Tour page */}
      <section className="relative min-h-[490px] sm:min-h-[550px] lg:min-h-[600px] w-full overflow-hidden bg-[#1A2024] flex flex-col justify-end">
        <SafeImage
          key={heroExteriorSrc}
          src={heroExteriorSrc}
          alt="Lê Am Residence, 198 Lê Ấm, Hòa Xuân, Đà Nẵng"
          className="absolute inset-0 w-full h-full object-cover object-center transition-opacity duration-500"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/78 via-black/30 to-black/15" />

        <div className="pointer-events-none relative z-10 max-w-[1360px] w-full mx-auto px-4 sm:px-8 pt-16 pb-[132px] sm:pb-[124px]">
          <div className="pointer-events-auto max-w-3xl space-y-2.5 text-white">
            <div className="text-[11px] sm:text-xs font-semibold tracking-[0.12em] text-emerald-200 uppercase">
              {c.heroKicker}
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-[42px] font-bold tracking-tight leading-[1.12] text-balance drop-shadow-sm">
              {c.heroTitle}
            </h1>
            <p className="text-xs sm:text-[15px] text-white/90 leading-relaxed max-w-2xl drop-shadow-sm">
              {c.heroSub}
            </p>
            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onOpenSatelliteMap}
                className="px-4 py-2.5 bg-white text-[#1A2024] hover:bg-slate-100 text-xs sm:text-sm font-semibold rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer shadow-md"
              >
                <MapPin className="w-4 h-4 text-[#0E6F3F]" />
                <span>{c.heroCtaPrimary}</span>
              </button>
              {onOpenDistrictTour && (
                <button
                  type="button"
                  onClick={onOpenDistrictTour}
                  className="px-4 py-2.5 bg-[#0E6F3F] hover:bg-[#0B5A33] text-white text-xs sm:text-sm font-semibold rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer shadow-md"
                >
                  <Compass className="w-4 h-4" />
                  <span>{lang === 'en' ? '3D District Tour' : lang === 'vi' ? 'Dạo quanh khu 3D' : 'Тур по району 3D'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onOpenBuilding3D}
                className="px-4 py-2.5 bg-[#1A2024]/85 hover:bg-[#1A2024] text-white border border-white/25 text-xs sm:text-sm font-semibold rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Building2 className="w-4 h-4" />
                <span>{c.heroCtaSecondary}</span>
              </button>
              <button
                type="button"
                onClick={onOpenBuildingTour}
                className="px-4 py-2.5 bg-white/15 hover:bg-white/25 text-white border border-white/30 text-xs sm:text-sm font-medium rounded-full transition-colors inline-flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{c.heroCtaMedia}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Sentinel right before the sticky bar so we switch floating -> solid cleanly */}
      <div ref={stickySentinelRef} className="-mt-[88px] lg:-mt-[92px] h-px pointer-events-none" />

      {/* 2. Scroll-Morphing Unified Sticky Search Header (absorbs TopBar controls on scroll) */}
      <div
        className={`sticky top-0 z-40 w-full transition-all duration-200 ${
          barStuck
            ? 'bg-[var(--t-canvas)]/96 backdrop-blur-md border-b border-[var(--t-border)] shadow-[var(--t-header-shadow)] py-2 px-3 sm:px-6'
            : 'bg-transparent py-3 sm:py-4 px-4 sm:px-6 lg:px-8'
        }`}
      >
        <div
          className={`mx-auto flex items-center gap-2.5 sm:gap-3.5 transition-all duration-200 ${
            barStuck ? 'max-w-[1440px] justify-between' : 'max-w-[1360px] justify-center'
          }`}
        >
          {/* Explicitly Highlighted Search & Booking Zone */}
          <form
            onSubmit={handleSearchSubmit}
            className={
              barStuck
                ? 'flex-1 min-w-0 max-w-[840px] pl-2 pr-1.5 py-1 bg-[var(--t-surface)] border-[1.5px] border-[var(--t-accent)]/55 focus-within:border-[var(--t-accent)] focus-within:ring-2 focus-within:ring-[var(--t-accent)]/25 rounded-full shadow-[0_6px_22px_rgba(0,0,0,0.22)] flex items-center gap-1 transition-all duration-200'
                : bookingBarPresets.pill + ' w-full'
            }
          >
            {/* Left of Search: HAVILAND Logo when stuck (replacing magnifying glass), Search icon when floating */}
            <div
              className={
                barStuck
                  ? 'flex-1 min-w-0 flex items-center gap-2.5 pl-1 pr-2 py-0.5 rounded-full bg-[var(--t-elevated)]/75 hover:bg-[var(--t-elevated)] focus-within:bg-[var(--t-surface)] border border-[var(--t-border)]/80 focus-within:border-[var(--t-accent)]/60 transition-colors'
                  : bookingBarPresets.searchInputBox
              }
            >
              {barStuck ? (
                <>
                  <button
                    type="button"
                    onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
                    className="inline-flex items-center pl-1 pr-2.5 py-1 rounded-full hover:bg-[var(--t-surface)] transition-colors shrink-0 cursor-pointer"
                    title="HAVILAND Rental Explorer — Наверх"
                    aria-label="HAVILAND Rental Explorer — Наверх"
                  >
                    <HavilandBrandLockup compact hideTextOnMobile />
                  </button>
                  <span className="w-px h-6 bg-[var(--t-border)] shrink-0" aria-hidden="true" />
                </>
              ) : (
                <Search className="w-4 h-4 text-[#475569] shrink-0" />
              )}

              <label className="min-w-0 flex-1 leading-tight cursor-text">
                {!barStuck && (
                  <div className="text-[12.5px] font-bold text-[#1A2024] truncate">
                    {barLabels.whereTitle}
                  </div>
                )}
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={barStuck ? `${barLabels.whereTitle} — ${barLabels.wherePlaceholder}` : barLabels.wherePlaceholder}
                  className={`w-full bg-transparent outline-none truncate ${
                    barStuck
                      ? 'text-[13px] font-medium text-[var(--t-ink)] placeholder:text-[var(--t-muted)] py-1.5'
                      : 'text-[12.5px] text-[#475569] placeholder:text-[#7C8794]'
                  }`}
                />
              </label>
            </div>

            {/* Check-in */}
            <div className={barStuck ? 'hidden xl:block w-px h-5 bg-[var(--t-border)] mx-1 shrink-0' : bookingBarPresets.divider} />
            <div className={barStuck ? 'hidden xl:block relative' : 'relative'}>
              <button
                type="button"
                onClick={() => openDatePicker(checkInInputRef)}
                className={
                  barStuck
                    ? 'flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-[var(--t-elevated)] transition-colors text-left cursor-pointer shrink-0 whitespace-nowrap'
                    : bookingBarPresets.segmentBtn
                }
              >
                <Calendar className={`shrink-0 ${barStuck ? 'w-3.5 h-3.5 text-[var(--t-accent)]' : 'w-[18px] h-[18px] text-[#1A2024]'}`} strokeWidth={1.75} />
                <div className="leading-tight">
                  <div className={barStuck ? 'text-[10px] font-medium text-[var(--t-muted)]' : 'text-[12.5px] font-medium text-[#475569]'}>
                    {barLabels.checkIn}
                  </div>
                  <div className={barStuck ? 'text-[11.5px] font-semibold text-[var(--t-ink)] tabular-nums' : 'text-[12.5px] font-medium text-[#64748B] tabular-nums'}>
                    {formatShortDate(checkIn)}
                  </div>
                </div>
              </button>
              <input
                ref={checkInInputRef}
                type="date"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
                aria-label={barLabels.checkIn}
                className="sr-only"
              />
            </div>

            {/* Check-out */}
            <div className={barStuck ? 'hidden xl:block w-px h-5 bg-[var(--t-border)] mx-1 shrink-0' : bookingBarPresets.divider} />
            <div className={barStuck ? 'hidden xl:block relative' : 'relative'}>
              <button
                type="button"
                onClick={() => openDatePicker(checkOutInputRef)}
                className={
                  barStuck
                    ? 'flex items-center gap-1.5 px-2.5 py-1 rounded-full hover:bg-[var(--t-elevated)] transition-colors text-left cursor-pointer shrink-0 whitespace-nowrap'
                    : bookingBarPresets.segmentBtn
                }
              >
                <Calendar className={`shrink-0 ${barStuck ? 'w-3.5 h-3.5 text-[var(--t-accent)]' : 'w-[18px] h-[18px] text-[#1A2024]'}`} strokeWidth={1.75} />
                <div className="leading-tight">
                  <div className={barStuck ? 'text-[10px] font-medium text-[var(--t-muted)]' : 'text-[12.5px] font-medium text-[#475569]'}>
                    {barLabels.checkOut}
                  </div>
                  <div className={barStuck ? 'text-[11.5px] font-semibold text-[var(--t-ink)] tabular-nums' : 'text-[12.5px] font-medium text-[#64748B] tabular-nums'}>
                    {formatShortDate(checkOut)}
                  </div>
                </div>
              </button>
              <input
                ref={checkOutInputRef}
                type="date"
                value={checkOut}
                min={checkIn}
                onChange={(e) => setCheckOut(e.target.value)}
                aria-label={barLabels.checkOut}
                className="sr-only"
              />
            </div>

            {/* Rooms & Guests popover */}
            <div className={barStuck ? 'hidden lg:block w-px h-5 bg-[var(--t-border)] mx-1 shrink-0' : bookingBarPresets.divider} />
            <div ref={guestsPopoverRef} className={barStuck ? 'hidden lg:block relative' : 'relative'}>
              <button
                type="button"
                onClick={() => setGuestsOpen((v) => !v)}
                className={
                  barStuck
                    ? 'flex items-center gap-1.5 px-2.5 py-1.5 rounded-full hover:bg-[var(--t-elevated)] transition-colors text-left cursor-pointer shrink-0 whitespace-nowrap'
                    : bookingBarPresets.segmentBtn
                }
              >
                <User className={`shrink-0 ${barStuck ? 'w-3.5 h-3.5 text-[var(--t-muted)]' : 'w-[18px] h-[18px] text-[#1A2024]'}`} strokeWidth={1.75} />
                <span className={barStuck ? 'text-[12px] font-semibold text-[var(--t-ink)] tabular-nums' : 'text-[13px] font-medium text-[#1A2024] tabular-nums'}>
                  {rooms} {rooms === 1 ? barLabels.room : barLabels.rooms}, {guests}{' '}
                  {guests === 1 ? barLabels.guest : barLabels.guests}
                </span>
              </button>

              {guestsOpen && (
                <div className="absolute right-0 lg:left-1/2 lg:-translate-x-1/2 top-full mt-3 w-[250px] bg-white border border-slate-200 rounded-2xl shadow-[0_14px_38px_rgba(15,23,42,0.14)] p-4 z-50 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[#1A2024]">{barLabels.rooms}</span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setRooms((r) => Math.max(1, r - 1))}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Decrease rooms"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold tabular-nums">{rooms}</span>
                      <button
                        type="button"
                        onClick={() => setRooms((r) => Math.min(6, r + 1))}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Increase rooms"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="h-px bg-slate-100" />

                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold text-[#1A2024]">{barLabels.guests}</span>
                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.max(1, g - 1))}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Decrease guests"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-5 text-center text-sm font-semibold tabular-nums">{guests}</span>
                      <button
                        type="button"
                        onClick={() => setGuests((g) => Math.min(6, g + 1))}
                        className="w-7 h-7 rounded-full border border-slate-300 flex items-center justify-center text-slate-700 hover:bg-slate-100 cursor-pointer"
                        aria-label="Increase guests"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              className={
                barStuck
                  ? 'h-9 px-4 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer whitespace-nowrap transition-opacity hover:opacity-90'
                  : `${bookingBarPresets.ctaBtn} lg:ml-3`
              }
              style={
                barStuck
                  ? {
                      background: 'var(--t-btn-bg)',
                      color: 'var(--t-btn-ink)',
                    }
                  : undefined
              }
            >
              <Search className="w-3.5 h-3.5" />
              <span className={barStuck ? 'hidden sm:inline' : ''}>{barLabels.search}</span>
            </button>
          </form>

          {/* Migrated Main Header Controls when sticky */}
          {barStuck && onNavigate && (
            <TopBarCompactActions
              onNavigate={onNavigate}
              onOpenCapabilities={onOpenCapabilities}
              onOpenChat={onOpenChat}
              onOpenCheckIn={onOpenCheckIn}
              onOpenCurrency={onOpenCurrency}
              onJumpSection={onJumpSection ?? scrollTo}
            />
          )}
        </div>
      </div>

      {/* 3. Exact Haviland Brand Toggle (Sujet | Salve | Dorm) & 2-Column Showcase Cards */}
      <section id="section-brands" className="bg-white pt-8 pb-10 px-4 sm:px-6 lg:px-8 scroll-mt-24">
        <div className="max-w-[1360px] mx-auto space-y-6">
          <div className={pillTabPresets.track} role="tablist" aria-label="Haviland brands">
            {(['sujet', 'salve', 'dorm'] as const).map((brand) => {
              const label = brand === 'sujet' ? 'Sujet' : brand === 'salve' ? 'Salve' : 'Dorm';
              const active = activeBrand === brand;
              return (
                <button
                  key={brand}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveBrand(brand)}
                  className={`${pillTabPresets.item.base} ${
                    active ? pillTabPresets.item.active : pillTabPresets.item.idle
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className={showcaseCardPresets.grid}>
            {brandCards[activeBrand].map((card) => (
              <button
                key={card.id}
                type="button"
                onClick={() => {
                  if (card.action === 'building') {
                    onOpenBuilding3D();
                  } else if (card.action === 'map') {
                    onOpenSatelliteMap();
                  } else {
                    setCategoryFilter(card.category ?? 'all');
                    scrollTo('section-booking');
                  }
                }}
                className={showcaseCardPresets.card}
              >
                <SafeImage src={card.image} alt={card.title} className={showcaseCardPresets.image} />
                <div className={showcaseCardPresets.scrim} />
                <div className={showcaseCardPresets.footer}>
                  <span className={showcaseCardPresets.title}>{card.title}</span>
                  <ArrowRight className="w-6 h-6 shrink-0 transition-transform duration-300 group-hover:translate-x-1" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Clear Explanation: All Rental Formats Directly from Private Owners */}
      <section className="bg-[#F8FAFC] border-y border-slate-200/80 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1360px] mx-auto space-y-7">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="max-w-3xl space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0E6F3F]">
                {lang === 'vi'
                  ? 'Tất cả hình thức thuê trực tiếp từ chủ nhà riêng'
                  : lang === 'en'
                    ? 'Every rental format directly from private owners'
                    : 'Все форматы прямой аренды от частных лиц'}
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[#1A2024] tracking-tight">
                {lang === 'vi'
                  ? 'Từ lưu trú ngắn ngày đến hợp đồng dài hạn — không qua môi giới'
                  : lang === 'en'
                    ? 'From a few nights to a full year — directly with owners who welcome long-term guests'
                    : 'От нескольких дней до года — напрямую у собственников, заинтересованных в долгих жильцах'}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                {lang === 'vi'
                  ? 'Nền tảng kết nối trực tiếp mọi loại hình cho thuê từ chủ nhà tại Đà Nẵng: phòng riêng, studio, căn hộ 1–2 phòng ngủ và nhà nguyên căn với giá gốc niêm yết.'
                  : lang === 'en'
                    ? 'You can choose any private rental format in one place: rooms, studios, 1–2 bedroom apartments, or private houses — rented straight from verified local owners at direct rates.'
                    : 'Здесь собраны все виды аренды напрямую от частных владельцев: комнаты, студии, квартиры с 1–2 спальнями и дома. Без наценки посредников, отказов «иностранцам не сдаём» и потери времени на пустые просмотры.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => scrollTo('section-booking')}
              className="w-fit px-5 py-2.5 text-xs font-semibold text-[#1A2024] bg-white border border-slate-300 hover:bg-slate-50 rounded-full inline-flex items-center gap-2 cursor-pointer shrink-0"
            >
              <span>{lang === 'vi' ? 'Xem danh sách căn' : lang === 'en' ? 'Browse available units' : 'Смотреть доступные варианты'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {(lang === 'vi'
              ? [
                  { title: 'Ngắn hạn (ngày / tuần)', desc: 'Cho chuyến công tác hoặc ở thử trước khi chốt hợp đồng dài hạn.' },
                  { title: 'Trung hạn (1–3 tháng)', desc: 'Lựa chọn phổ biến cho người làm việc từ xa và lưu trú theo mùa.' },
                  { title: 'Dài hạn (6–12+ tháng)', desc: 'Giá ưu đãi cố định trực tiếp từ chủ nhà, đăng ký tạm trú đầy đủ.' },
                  { title: 'Mọi loại không gian', desc: 'Phòng riêng, studio, căn hộ 1–2 PN, penthouse và nhà nguyên căn.' },
                ]
              : lang === 'en'
                ? [
                    { title: 'Short stay (days / weeks)', desc: 'Ideal for arriving in Da Nang and trying the neighborhood first.' },
                    { title: 'Mid-term (1–3 months)', desc: 'Flexible terms for remote work, wintering, or extended trips.' },
                    { title: 'Long-term (6–12+ months)', desc: 'Best owner-direct VND rates, fixed rules, and residence registration.' },
                    { title: 'Any property type', desc: 'Private rooms, studios, 1–2 BR apartments, penthouses & family homes.' },
                  ]
                : [
                    { title: 'Посуточно и на неделю', desc: 'Чтобы спокойно прилететь, выспаться и присмотреться к району без спешки.' },
                    { title: 'Среднесрочно (1–3 мес.)', desc: 'Гибкий формат для зимовки и удалённой работы с прозрачными счетами.' },
                    { title: 'Долгосрочно (6–12+ мес.)', desc: 'Лучшие прямые ставки от собственников, фиксация условий и регистрация.' },
                    { title: 'Любой тип жилья', desc: 'Комнаты, студии, квартиры с 1–2 спальнями, пентхаусы и частные дома.' },
                  ]
            ).map((item) => (
              <div key={item.title} className="bg-white border border-slate-200/90 rounded-2xl p-4 space-y-1">
                <div className="text-sm font-bold text-[#1A2024]">{item.title}</div>
                <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pt-4 border-t border-slate-200/80">
            {c.stats.map((st) => (
              <div key={st.label}>
                <div className="text-2xl font-bold text-[#0E6F3F] font-mono tabular-nums">{st.value}</div>
                <div className="text-sm font-semibold text-[#1A2024] mt-0.5">{st.label}</div>
                <div className="text-xs text-slate-500">{st.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Calm, Predictable Living Standards (6 Real Expat Fears Addressed Quietly) */}
      <section id="section-standards" className="bg-white py-14 px-4 sm:px-6 lg:px-8 border-b border-slate-200/70 scroll-mt-24">
        <div className="max-w-[1360px] mx-auto space-y-10">
          <div className="max-w-3xl space-y-2">
            <div className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0E6F3F]">
              {lang === 'vi'
                ? 'Hỗ trợ khách lưu trú · Tiêu chuẩn an tâm'
                : lang === 'en'
                  ? 'Expat Support · Living without guesswork'
                  : 'Поддержка экспатов · Спокойный быт без сюрпризов'}
            </div>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1A2024] tracking-tight">
              {lang === 'vi'
                ? 'Điều thực sự quan trọng trước khi đặt cọc và sau khi dọn vào ở'
                : lang === 'en'
                  ? 'Everything designed to keep your stay calm — before payment, at check-in, and months later'
                  : 'Не просто каталог квартир, а понятные правила до оплаты, при заезде и когда быт уже начался'}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {lang === 'vi'
                ? 'Chúng tôi làm việc với những chủ nhà muốn khách quốc tế ở ổn định, tôn trọng hợp đồng và đồng hành khi phát sinh sự cố.'
                : lang === 'en'
                  ? 'These listings come from local owners who intentionally look for reliable long-term guests from Europe and Russia — respectful communication, clear numbers, and support in your language.'
                  : 'Сюда приходят владельцы, которые сами предпочитают надёжных долгосрочных жильцов из России и Европы. Поэтому условия обсуждаются честно на берегу, а после передачи денег вы не остаётесь с переводчиком один на один.'}
            </p>
          </div>

          {/* Interactive Rockstar-style Three.js cartoon storyboard (hover brings scenes alive + frame flipbook on contract signing) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <InteractiveCartoonScene
              frames={SIGNING_FRAMES}
              alt="Russian expat and Vietnamese property owner signing bilingual lease contract"
              stepLabel={lang === 'en' ? 'Scene 01 · Hover to animate' : lang === 'vi' ? 'Cảnh 01 · Di chuột để xem' : 'Сцена 01 · Наведите, чтобы оживить'}
              caption={
                lang === 'en'
                  ? 'Bilingual contract signing & handshake'
                  : lang === 'vi'
                    ? 'Ký hợp đồng song ngữ & bắt tay trực tiếp'
                    : 'Подписание двуязычного договора с представителем собственника'
              }
              subtitle={
                lang === 'en'
                  ? 'Two-frame flipbook animation: signing transparent VI/RU/EN terms first, then sealing the handover directly with the owner representative.'
                  : 'Покадровая Three.js-сцена: сначала подписание прозрачных пунктов VI/RU/EN, затем рукопожатие и ключи без скрытых комиссий.'
              }
            />
            <InteractiveCartoonScene
              frames={HANDOVER_FRAMES}
              alt="Key handover on sunny Da Nang apartment balcony"
              stepLabel={lang === 'en' ? 'Scene 02 · Interactive 3D depth' : lang === 'vi' ? 'Cảnh 02 · Chiều sâu 3D' : 'Сцена 02 · 3D-параллакс при наведении'}
              caption={
                lang === 'en'
                  ? 'Direct smart-lock key handover & checklist'
                  : lang === 'vi'
                    ? 'Bàn giao thẻ khóa & biên bản hiện trạng'
                    : 'Передача ключей и акт приёма-передачи на балконе'
              }
              subtitle={
                lang === 'en'
                  ? 'Check room condition together with the official representative right in Check-in Online.'
                  : 'Фиксация состояния квартиры и смарт-ключа вместе с официальным представителем юрлица прямо в Check-in Online.'
              }
            />
            <InteractiveCartoonScene
              frames={METERS_FRAMES}
              alt="Checking electric and water utility meters together"
              stepLabel={lang === 'en' ? 'Scene 03 · Transparent utilities' : lang === 'vi' ? 'Cảnh 03 · Điện nước minh bạch' : 'Сцена 03 · Прозрачные счётчики'}
              caption={
                lang === 'en'
                  ? 'Photo verification of electric & water meters'
                  : lang === 'vi'
                    ? 'Chụp ảnh công tơ điện nước minh bạch'
                    : 'Фотофиксация электро- и водосчётчика при заезде'
              }
              subtitle={
                lang === 'en'
                  ? 'Fixed kWh and m³ tariffs published upfront in the API and apartment card — zero inflated bills.'
                  : 'Фиксированные тарифы за кВт·ч и м³ заранее прописаны в карточке и публичном API — без накрутки на выезде.'
              }
            />
            <InteractiveCartoonScene
              frames={SUPPORT_FRAMES}
              alt="Calm expat working while Vietnamese owner representative handles support"
              stepLabel={lang === 'en' ? 'Scene 04 · Calm living support' : lang === 'vi' ? 'Cảnh 04 · Hỗ trợ tận nơi' : 'Сцена 04 · Спокойный быт'}
              caption={
                lang === 'en'
                  ? 'Maintenance handled directly by the owner team'
                  : lang === 'vi'
                    ? 'Chủ nhà chủ động điều phối bảo trì'
                    : 'Быт и ремонт на стороне представителя собственника'
              }
              subtitle={
                lang === 'en'
                  ? 'Submit A/C or Wi-Fi tickets in Russian/English — auto-translated to Vietnamese for the technician.'
                  : 'Вы оставляете заявку на русском или английском — система автоматически переводит её мастеру на вьетнамский.'
              }
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {(lang === 'vi'
              ? [
                  { icon: 'file', title: 'Hợp đồng song ngữ dễ hiểu', desc: 'Bản VI / EN / RU giải thích rõ điều kiện hoàn cọc, báo trước khi trả phòng, gia hạn và trách nhiệm sửa chữa.' },
                  { icon: 'gauge', title: 'Đơn giá điện nước công khai', desc: 'Ghi sẵn giá kWh / m³ ngay trên thẻ căn hộ. Chụp ảnh công tơ rõ ràng lúc nhận và trả phòng.' },
                  { icon: 'shield', title: 'Ảnh thật & biên bản bàn giao', desc: 'Ngày kiểm tra thực tế, thông tin độ ồn/công trình lân cận và check-list hiện trạng trong Check-in Online.' },
                  { icon: 'lang', title: 'Báo sửa chữa không cần biết tiếng Việt', desc: 'Chọn mẫu sự cố bằng RU/EN trong tài khoản — hệ thống tự đính kèm tiếng Việt cho kỹ thuật và theo dõi 3 bước.' },
                  { icon: 'calc', title: 'Tổng chi phí lúc nhận phòng rõ ràng', desc: 'Tính trước tiền thuê + tiền cọc + dọn phòng + điện nước ước tính bằng VND / USD / RUB trước khi chốt.' },
                  { icon: 'chat', title: 'Hỗ trợ 1 chạm (RU · EN · VI)', desc: 'Có người trực giải quyết nhanh mọi vấn đề với chủ nhà mà không phải tự đoán qua Google Translate.' },
                ]
              : lang === 'en'
                ? [
                    { icon: 'file', title: 'Bilingual contract in plain words', desc: 'VI / EN or VI / RU summaries clearly explain deposit return timing, damage rules, notice period, and renewals.' },
                    { icon: 'gauge', title: 'Transparent utility rates', desc: 'Fixed kWh and m³ tariffs shown upfront in every card, backed by meter photos at both check-in and check-out.' },
                    { icon: 'shield', title: 'Honest photos & handover act', desc: 'Inspection date, neighborhood noise note, and a move-in photo checklist inside Online Check-in.' },
                    { icon: 'lang', title: 'Repairs without Zalo language stress', desc: 'Submit A/C, Wi-Fi, or plumbing tickets in English/Russian — auto-translated to Vietnamese with 3-step tracking.' },
                    { icon: 'calc', title: 'Full move-in cost upfront', desc: 'Rent + deposit + cleaning + estimated utilities calculated in USD / RUB / VND with no surprise fees on arrival.' },
                    { icon: 'chat', title: 'One-click support (RU · EN · VI)', desc: 'Clear language tags so you always know someone fluent can step in and resolve issues with the owner.' },
                  ]
                : [
                    { icon: 'file', title: 'Двуязычный договор без мелкого шрифта', desc: 'VI / RU или VI / EN с простым пояснением ключевых пунктов: когда возвращают депозит, что считается поломкой, за сколько дней съезжать и как продлить.' },
                    { icon: 'gauge', title: 'Честные счётчики и тарифы', desc: 'Стоимость кВт·ч и м³ указана заранее прямо в карточке квартиры. Фотофиксация счётчиков при заезде и выезде — без «золотых» счетов.' },
                    { icon: 'shield', title: 'Реальная съёмка и акт с фото', desc: 'Дата последней проверки, честная отметка о шуме и стройке рядом, плюс акт приёма-передачи с фото прямо в Check-in Online.' },
                    { icon: 'lang', title: 'Ремонт без переписок в Google Translate', desc: 'В кабинете жильца — готовые шаблоны (кондиционер, интернет, кран) с автопереводом на вьетнамский для мастера и статусом «Принято → Мастер едет → Готово».' },
                    { icon: 'calc', title: '«Итого при заезде» без сюрпризов', desc: 'Прозрачный расчёт в карточке: первый месяц + депозит + уборка + коммуналка в понятной валюте (₽ / ₫ / $) по честному курсу.' },
                    { icon: 'chat', title: 'Сопровождение в 1 клик (RU · EN · VI)', desc: 'Живая поддержка с понятным языком ответа — вы не остаётесь один на один с чатами в чужой стране после передачи денег.' },
                  ]
            ).map((card) => {
              const Icon =
                card.icon === 'file'
                  ? FileText
                  : card.icon === 'gauge'
                    ? Gauge
                    : card.icon === 'shield'
                      ? ShieldCheck
                      : card.icon === 'lang'
                        ? Languages
                        : card.icon === 'calc'
                          ? Sparkles
                          : Headphones;
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-slate-200/90 bg-[#FAFCFB] p-6 space-y-2.5 hover:border-emerald-200 transition-colors"
                >
                  <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center">
                    <Icon className="w-5 h-5 text-[#0E6F3F]" />
                  </div>
                  <h3 className="text-[15px] font-bold text-[#1A2024] leading-snug">{card.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{card.desc}</p>
                </div>
              );
            })}
          </div>

          {/* Subtle, calm contrast strip without shouting or cheesy copy */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                {lang === 'vi'
                  ? 'Rủi ro thường gặp khi tự tìm qua nhóm'
                  : lang === 'en'
                    ? 'What usually drains your time in random listings'
                    : 'С чем обычно сталкиваются в случайных чатах'}
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed">
                {(lang === 'vi'
                  ? [
                      'Mất thời gian xem nhà rồi mới nghe «không cho người nước ngoài thuê».',
                      'Thay đổi giá hoặc điều khoản tiền cọc ngay sát ngày nhận chìa khóa.',
                      'Nhắn tin bảo trì khó khăn khi chủ nhà bận hoặc rào cản ngôn ngữ.',
                    ]
                  : lang === 'en'
                    ? [
                        'Spending a day viewing places only to hear “sorry, not renting to foreigners”.',
                        'Prices or deposit conditions quietly shifting right before signing.',
                        'Slow replies or lost-in-translation messages the moment something breaks.',
                      ]
                    : [
                        'Тратят полдня на просмотр, а потом слышат «извините, иностранцам не сдаём».',
                        'Условия, цена или требования к депозиту меняются прямо перед заселением.',
                        'После оплаты менеджер отвечает через раз, а объяснить поломку в Zalo невозможно.',
                      ]
                ).map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <span className="text-slate-400 font-bold leading-none mt-0.5">—</span>
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/50 p-6 space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wide text-[#0E6F3F]">
                {lang === 'vi'
                  ? 'Cách nền tảng vận hành cho bạn'
                  : lang === 'en'
                    ? 'Why staying here feels predictable'
                    : 'Как это устроено здесь'}
              </div>
              <ul className="space-y-2 text-xs text-[#1A2024] leading-relaxed">
                {(lang === 'vi'
                  ? [
                      'Chủ nhà chủ động đón khách quốc tế dài hạn, tôn trọng và hợp tác lâu dài.',
                      'Mọi khoản cọc, điện nước và nội quy được chốt rõ trước khi bạn chuyển tiền.',
                      'Có đội hỗ trợ RU · EN · VI theo sát từ lúc xem 3D đến hết thời gian thuê.',
                    ]
                  : lang === 'en'
                    ? [
                        'Owners specifically choose long-term international guests and treat stays seriously.',
                        'Deposit terms, meter rates, and move-in totals are locked clearly before payment.',
                        'Responsive RU · EN · VI support stays involved from your 3D tour to checkout.',
                      ]
                    : [
                        'Собственники изначально настроены на долгосрочное сотрудничество с гостями из России и Европы.',
                        'Ставки, депозит, тарифы света и воды зафиксированы понятно — ещё до перевода денег.',
                        'Поддержка на RU · EN · VI ведёт заявку от просмотра в 3D до выезда и возврата депозита.',
                      ]
                ).map((line) => (
                  <li key={line} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0E6F3F] shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-16">
        {/* 3. Featured Apartments & Booking Section */}
        <section id="section-booking" className="space-y-6 scroll-mt-20">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#0F52BA]">
                {c.bookingKicker}
              </div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{c.bookingTitle}</h2>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl">{c.bookingSub}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto">
                {catOptions.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                      categoryFilter === cat.id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setOnlyAvailable((v) => !v)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
                  onlyAvailable
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {c.onlyAvail}
              </button>

              <button
                type="button"
                onClick={onOpenCurrency}
                className="px-3 py-1.5 text-xs font-mono font-semibold text-[#0F52BA] bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 cursor-pointer"
              >
                1$ = {rates.rubPerUsd.toFixed(1)}₽ / {Math.round(rates.vndPerUsd).toLocaleString('en-US')}₫
              </button>
            </div>
          </div>

          {filteredApartments.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center text-sm text-slate-500">
              {c.emptyMsg}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredApartments.map((apt) => {
                const entity = new ApartmentEntity(apt);
                const bundle = apt.priceMonthlyVnd
                  ? formatByLanguage(apt.priceMonthlyVnd, lang)
                  : formatUsdSeed(apt.priceMonthlyUsd, lang);
                const statusCls =
                  apt.status === 'available'
                    ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
                    : apt.status === 'reserved'
                      ? 'text-amber-700 bg-amber-50 border-amber-200'
                      : 'text-slate-600 bg-slate-100 border-slate-200';

                return (
                  <article
                    key={apt.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-slate-300 hover:shadow-lg transition-all flex flex-col"
                  >
                    <div className="relative h-48 bg-slate-100 cursor-pointer" onClick={() => onSelectApartment(apt.id)}>
                      <SafeImage
                        src={apt.photos[0]}
                        alt={`${c.unitPrefix} ${apt.code}`}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                      <span
                        className={`absolute top-3 left-3 px-2.5 py-1 text-[11px] font-semibold rounded-md border ${statusCls}`}
                      >
                        {entity.getStatusLabel(lang)}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(apt.id);
                        }}
                        aria-label={isFavorite(apt.id) ? 'Remove from favorites' : 'Save to favorites'}
                        className={`absolute top-3 right-3 w-8 h-8 rounded-full shadow flex items-center justify-center transition-colors cursor-pointer ${
                          isFavorite(apt.id)
                            ? 'bg-white text-rose-500'
                            : 'bg-white/90 text-slate-500 hover:text-rose-500'
                        }`}
                      >
                        <Heart className={`w-4 h-4 ${isFavorite(apt.id) ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                      <div>
                        <div className="text-xs text-slate-500 font-mono tabular-nums">
                          {c.unitPrefix} {apt.code} · {lang === 'vi' ? `${c.floorUnit} ${apt.floor}` : `${apt.floor} ${c.floorUnit}`} · {formatArea(apt.areaSqm)} · {entity.getCategoryLabel(lang)}
                        </div>
                        <h3 className="text-base font-bold text-slate-900 mt-1">{apt.title}</h3>
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">{apt.viewLabel}</p>
                      </div>

                      <div className="space-y-2.5 pt-3 border-t border-slate-100">
                        {/* Transparent living essentials block */}
                        <div className="rounded-xl bg-slate-50 border border-slate-200/80 p-2.5 grid grid-cols-2 gap-x-3 gap-y-1.5 text-[10.5px] text-slate-700">
                          <div className="flex items-center gap-1.5 truncate">
                            <Zap className="w-3 h-3 text-amber-600 shrink-0" />
                            <span className="tabular-nums truncate">
                              {lang === 'vi' ? '3.800₫/kWh' : lang === 'en' ? '3,800₫/kWh' : '3 800₫ / кВт·ч'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Droplets className="w-3 h-3 text-sky-600 shrink-0" />
                            <span className="tabular-nums truncate">
                              {lang === 'vi' ? '100k₫/tháng' : lang === 'en' ? '100k₫ water' : 'Вода 100k₫'}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <Wifi className="w-3 h-3 text-[#0E6F3F] shrink-0" />
                            <span className="truncate">Wi-Fi 250 Mbps</span>
                          </div>
                          <div className="flex items-center gap-1.5 truncate">
                            <VolumeX className="w-3 h-3 text-emerald-700 shrink-0" />
                            <span className="truncate">
                              {lang === 'vi' ? 'Khu yên tĩnh' : lang === 'en' ? 'Quiet street' : 'Тихий квартал'}
                            </span>
                          </div>
                          <div className="col-span-2 flex items-center justify-between gap-2 pt-1 border-t border-slate-200/70 text-[10px] text-slate-500">
                            <span>
                              {lang === 'vi'
                                ? 'Chụp thật · Đã kiểm tra 2026'
                                : lang === 'en'
                                  ? 'Verified real photos · 2026'
                                  : 'Реальная съёмка · проверено 2026'}
                            </span>
                            <span className="font-semibold text-[#0E6F3F] whitespace-nowrap">
                              {lang === 'vi' ? 'Cọc 1 tháng' : lang === 'en' ? '1 mo. deposit' : 'Депозит 1 мес.'}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-baseline justify-between gap-2">
                          <div className="font-mono tabular-nums">
                            <span className="text-lg font-bold text-[#1A2024]">{bundle.primary}</span>
                            <span className="text-[11px] text-slate-500 ml-1">{c.perMonth}</span>
                          </div>
                          <div className="text-[10px] font-mono tabular-nums text-slate-500 text-right">
                            {bundle.secondary}
                          </div>
                        </div>

                        {/* Collapsible "Total at move-in" calculator */}
                        {(() => {
                          const calcOpen = expandedCalcId === apt.id;
                          const rentVnd = apt.priceMonthlyVnd ?? Math.round(apt.priceMonthlyUsd * rates.vndPerUsd);
                          const depositVnd = Math.round(apt.depositUsd * rates.vndPerUsd) || rentVnd;
                          const cleaningVnd = Math.round(35 * rates.vndPerUsd);
                          const utilsEstVnd = 750_000;
                          const totalMoveInVnd = rentVnd + depositVnd + cleaningVnd + utilsEstVnd;
                          return (
                            <div>
                              <button
                                type="button"
                                onClick={() => setExpandedCalcId(calcOpen ? null : apt.id)}
                                className="w-full py-1.5 px-2.5 text-[11px] font-medium text-[#0E6F3F] bg-emerald-50/70 hover:bg-emerald-50 border border-emerald-200/80 rounded-lg flex items-center justify-between gap-2 cursor-pointer transition-colors"
                              >
                                <span>
                                  {lang === 'vi'
                                    ? 'Tổng khi nhận phòng (cọc + phí)'
                                    : lang === 'en'
                                      ? 'Total move-in breakdown'
                                      : 'Итого при заезде (без сюрпризов)'}
                                </span>
                                <ChevronDown className={`w-3.5 h-3.5 transition-transform ${calcOpen ? 'rotate-180' : ''}`} />
                              </button>
                              {calcOpen && (
                                <div className="mt-1.5 rounded-lg border border-emerald-200/80 bg-white p-2.5 space-y-1 text-[10.5px] font-mono tabular-nums text-slate-600">
                                  <div className="flex justify-between">
                                    <span className="font-sans">{lang === 'vi' ? 'Thuê tháng đầu' : lang === 'en' ? '1st month rent' : 'Аренда (1 мес.)'}</span>
                                    <span>{formatByLanguage(rentVnd, lang).primary}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="font-sans">{lang === 'vi' ? 'Tiền cọc (hoàn lại)' : lang === 'en' ? 'Refundable deposit' : 'Возвратный депозит'}</span>
                                    <span>{formatByLanguage(depositVnd, lang).primary}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="font-sans">{lang === 'vi' ? 'Dọn phòng' : lang === 'en' ? 'Move-in cleaning' : 'Финальная уборка'}</span>
                                    <span>{formatByLanguage(cleaningVnd, lang).primary}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span className="font-sans">{lang === 'vi' ? 'Điện nước ước tính' : lang === 'en' ? 'Est. utilities' : 'Коммуналка (~ориентир)'}</span>
                                    <span>{formatByLanguage(utilsEstVnd, lang).primary}</span>
                                  </div>
                                  <div className="flex justify-between pt-1 border-t border-slate-200 font-bold text-[#1A2024]">
                                    <span className="font-sans">{lang === 'vi' ? 'Tổng ước tính' : lang === 'en' ? 'Move-in total' : 'Итого при заезде'}</span>
                                    <span className="text-[#0E6F3F]">{formatByLanguage(totalMoveInVnd, lang).primary}</span>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <div className="grid grid-cols-2 gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => onOpenFpsTour(apt.id)}
                            className="py-2 px-3 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Compass className="w-3.5 h-3.5" />
                            <span>{c.tourBtn}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onSelectApartment(apt.id)}
                            className="py-2 px-3 text-xs font-semibold text-white bg-[#1A2024] hover:bg-[#0D1114] rounded-lg cursor-pointer"
                          >
                            {c.bookBtn}
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* 4. Districts Discovery Grid */}
        <section id="section-districts" className="space-y-6 scroll-mt-20">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#0F52BA]">{c.distKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{c.distTitle}</h2>
            <p className="text-sm text-slate-600 mt-1">{c.distSub}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {DANANG_DISTRICTS.filter((d) => d.id !== 'all-10km').map((dist) => {
              const active = Boolean(dist.hasHeroResidence);
              const unitText = active
                ? lang === 'ru'
                  ? `${apartments.length} кв.`
                  : lang === 'vi'
                    ? `${apartments.length} căn`
                    : `${apartments.length} units`
                : c.distSoon;

              return (
                <div
                  key={dist.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                    active
                      ? 'bg-white border-[#0F52BA] shadow-sm'
                      : 'bg-slate-50 border-slate-200 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <MapPin className={`w-4 h-4 ${active ? 'text-[#0F52BA]' : 'text-slate-400'}`} />
                      <span
                        className={`text-[11px] font-mono tabular-nums font-semibold ${
                          active ? 'text-[#0F52BA]' : 'text-slate-400'
                        }`}
                      >
                        {unitText}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900">{dist.name[lang]}</h3>
                    <p className="text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">
                      {dist.streets.slice(0, 3).join(' · ')}
                    </p>
                  </div>

                  {active ? (
                    <button
                      type="button"
                      onClick={onOpenSatelliteMap}
                      className="w-full py-2 text-xs font-semibold text-white bg-[#0F52BA] hover:bg-[#0B3E8C] rounded-lg inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <span>{c.distOpenBtn}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <div className="w-full py-2 text-xs text-center font-medium text-slate-400 bg-slate-200/60 rounded-lg">
                      {c.distSoon}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* 5. Long-term Stay & Corporate Packages */}
        <section id="section-longterm" className="space-y-6 scroll-mt-20">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#0F52BA]">{c.longKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{c.longTitle}</h2>
            <p className="text-sm text-slate-600 mt-1">{c.longSub}</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {c.plans.map((plan, idx) => (
              <div
                key={plan.title}
                className={`rounded-2xl border p-6 flex flex-col justify-between gap-5 ${
                  idx === 1
                    ? 'bg-[#0B2545] text-white border-[#0B2545] shadow-lg'
                    : 'bg-white text-slate-900 border-slate-200'
                }`}
              >
                <div className="space-y-2.5">
                  <div className={`text-[11px] font-semibold uppercase tracking-wide ${idx === 1 ? 'text-blue-200' : 'text-[#0F52BA]'}`}>
                    {plan.tag}
                  </div>
                  <h3 className="text-lg font-bold">{plan.title}</h3>
                  <div className={`inline-flex items-center gap-1.5 text-xs font-semibold ${idx === 1 ? 'text-emerald-300' : 'text-emerald-700'}`}>
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{plan.perk}</span>
                  </div>
                  <p className={`text-sm leading-relaxed ${idx === 1 ? 'text-slate-200' : 'text-slate-600'}`}>
                    {plan.desc}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (idx === 2) onOpenChat();
                    else {
                      setOnlyAvailable(idx === 0);
                      scrollTo('section-booking');
                    }
                  }}
                  className={`w-full py-2.5 text-sm font-semibold rounded-xl cursor-pointer transition-colors ${
                    idx === 1
                      ? 'bg-white text-[#0B2545] hover:bg-slate-100'
                      : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                  }`}
                >
                  {plan.action}
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Online Check-in & Interactive 3D Digital Twin */}
        <section className="space-y-6">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#0F52BA]">{c.techKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{c.techTitle}</h2>
            <p className="text-sm text-slate-600 mt-1">{c.techSub}</p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Smartphone className="w-5 h-5 text-[#0F52BA]" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">{c.checkinCardTitle}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{c.checkinCardDesc}</p>
              </div>
              <button
                type="button"
                onClick={onOpenCheckIn}
                className="w-fit px-5 py-2.5 text-sm font-semibold text-white bg-[#0F52BA] hover:bg-[#0B3E8C] rounded-xl inline-flex items-center gap-2 cursor-pointer"
              >
                <span>{c.checkinCardBtn}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-7 flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 flex items-center justify-center">
                  <Building2 className="w-5 h-5 text-[#0F52BA]" />
                </div>
                <h3 className="text-xl font-bold text-slate-900">{c.twinCardTitle}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{c.twinCardDesc}</p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={onOpenSatelliteMap}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2545] hover:bg-[#133660] rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{c.heroCtaPrimary}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenBuilding3D}
                  className="px-5 py-2.5 text-sm font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl inline-flex items-center gap-2 cursor-pointer"
                >
                  <span>{c.twinCardBtn}</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 7. About Us & Amenities */}
        <section id="section-about" className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 scroll-mt-20">
          <div className="lg:col-span-5 min-h-[260px]">
            <SafeImage
              src={MEDIA_ASSETS.roofDeck}
              alt="Rooftop pool"
              className="w-full h-full object-cover"
            />
          </div>
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
            <div>
              <div className="text-xs font-semibold uppercase tracking-wide text-[#0F52BA]">{c.aboutKicker}</div>
              <h2 className="text-2xl font-bold text-slate-900 mt-1">{c.aboutTitle}</h2>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{c.aboutDesc}</p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              {c.amenities.map((am) => (
                <div key={am.label} className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  {renderAmenityIcon(am.icon)}
                  <span className="text-xs font-medium text-slate-800">{am.label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Blog & Travel Guide */}
        <section id="section-blog" className="space-y-6 scroll-mt-20">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wide text-[#0F52BA]">{c.blogKicker}</div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">{c.blogTitle}</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {c.posts.map((post) => (
              <article key={post.title} className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col">
                <div className="h-44 bg-slate-100">
                  <SafeImage src={post.img} alt={post.title} className="w-full h-full object-cover" />
                </div>
                <div className="p-5 space-y-2">
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[#0F52BA]">{post.tag}</div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">{post.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{post.desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* 9. Full Hospitality Footer */}
      <footer className="bg-[#0B2545] text-slate-300 mt-8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-xs">
          <div className="space-y-3">
            <div className="text-lg font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              {lang === 'vi' ? 'Lê Am Căn Hộ' : 'Lê Am Residence'}
            </div>
            <p className="leading-relaxed text-slate-300/90">{c.footerDesc}</p>
          </div>

          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-white">{c.footerNav}</div>
            <ul className="space-y-1.5">
              <li><button type="button" onClick={() => scrollTo('section-booking')} className="hover:text-white cursor-pointer">{c.bookingKicker}</button></li>
              <li><button type="button" onClick={() => scrollTo('section-districts')} className="hover:text-white cursor-pointer">{c.distKicker}</button></li>
              <li><button type="button" onClick={() => scrollTo('section-longterm')} className="hover:text-white cursor-pointer">{c.longKicker}</button></li>
              <li><button type="button" onClick={() => scrollTo('section-blog')} className="hover:text-white cursor-pointer">{c.blogKicker}</button></li>
              <li><button type="button" onClick={() => scrollTo('section-about')} className="hover:text-white cursor-pointer">{c.aboutKicker}</button></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-white">{c.footerServices}</div>
            <ul className="space-y-1.5">
              <li><button type="button" onClick={onOpenSatelliteMap} className="hover:text-white cursor-pointer">{c.heroCtaPrimary}</button></li>
              <li><button type="button" onClick={onOpenBuilding3D} className="hover:text-white cursor-pointer">{c.heroCtaSecondary}</button></li>
              <li><button type="button" onClick={onOpenCheckIn} className="hover:text-white cursor-pointer">Check-in Online</button></li>
              <li><button type="button" onClick={onOpenOwner} className="hover:text-white cursor-pointer">{lang === 'vi' ? 'Chủ nhà' : lang === 'en' ? 'Owner Console' : 'Собственнику'}</button></li>
              <li><button type="button" onClick={onOpenCurrency} className="hover:text-white cursor-pointer">VND / RUB / USD</button></li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <div className="text-sm font-semibold text-white">{c.footerContact}</div>
            <div className="text-slate-300">{c.footerAddress}</div>
            <div className="inline-flex items-center gap-1.5 font-mono text-white">
              <Phone className="w-3.5 h-3.5" />
              <span>{LE_AM_178_BUILDING.contactPhone}</span>
            </div>
            <div className="font-mono">{lang === 'vi' ? LE_AM_178_BUILDING.contactEmail : LE_AM_178_BUILDING.contactTelegram}</div>
          </div>
        </div>
        <div className="border-t border-white/10 py-4 text-center text-[11px] text-slate-400">
          {c.footerRights}
        </div>
      </footer>
      {/* Floating Back-to-top (bottom-left) & Support Chat (bottom-right) */}
      {showBackToTop && (
        <button
          type="button"
          onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
          aria-label="Back to top"
          className="fixed bottom-5 left-5 z-40 w-11 h-11 rounded-full bg-white border border-slate-200 shadow-[0_8px_24px_rgba(15,23,42,0.12)] flex items-center justify-center text-[#1A2024] hover:bg-slate-50 transition-all cursor-pointer"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}

      <button
        type="button"
        onClick={onOpenChat}
        aria-label="Support chat"
        className="fixed bottom-5 right-5 z-40 w-12 h-12 rounded-full bg-[#0E6F3F] hover:bg-[#0A5630] text-white shadow-[0_10px_28px_rgba(14,111,63,0.35)] flex items-center justify-center transition-all cursor-pointer"
      >
        <Headphones className="w-5 h-5" />
      </button>
    </main>
  );
}
