import { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  Calculator,
  CalendarCheck2,
  Check,
  Compass,
  CreditCard,
  FileCheck2,
  Footprints,
  KeyRound,
  Layers,
  Map,
  MessageSquare,
  Shield,
  SlidersHorizontal,
  User,
  Users,
  X,
} from 'lucide-react';
import { useI18n } from '@/src/shared/lib/i18n';
import { useTheme } from '@/src/app/providers/ThemeProvider';
import { useAccount } from '@/src/app/providers/AccountProvider';
import { getThemeExteriorImage, MEDIA_ASSETS } from '@/src/shared/config/media';
import type { AppNavRoute } from '@/src/widgets/top-bar/TopBar';

export type CapabilitiesFocus = 'all' | 'renters' | 'landlords';
type CabinetPreviewKey = 'resident' | 'crm' | 'admin';

interface CapabilitiesPageProps {
  initialFocus?: CapabilitiesFocus;
  onNavigate: (route: AppNavRoute) => void;
  onJumpSection: (sectionId: string) => void;
  onOpenCheckIn: () => void;
  onOpenChat: () => void;
}

const VND_PER_USD = 25400;

export function CapabilitiesPage({
  initialFocus = 'all',
  onNavigate,
  onJumpSection,
  onOpenCheckIn,
  onOpenChat,
}: CapabilitiesPageProps) {
  const { lang } = useI18n();
  const { theme } = useTheme();
  const { account, openAuthModal } = useAccount();

  const [focus, setFocus] = useState<CapabilitiesFocus>(initialFocus);
  const [activeCabinet, setActiveCabinet] = useState<CabinetPreviewKey>(
    initialFocus === 'landlords' ? 'crm' : 'resident',
  );

  // Interactive zero-middleman savings calculator
  const [calcRole, setCalcRole] = useState<'renter' | 'landlord'>(
    initialFocus === 'landlords' ? 'landlord' : 'renter',
  );
  const [monthlyRentUsd, setMonthlyRentUsd] = useState(750);
  const [unitsOrMonths, setUnitsOrMonths] = useState(6);

  const heroImage = getThemeExteriorImage(theme);

  const savings = useMemo(() => {
    if (calcRole === 'renter') {
      // Brokers/OTAs typically charge 50%-100% of first month or ~15% markup across stay
      const brokerFee = Math.round(monthlyRentUsd * 0.5 + monthlyRentUsd * unitsOrMonths * 0.08);
      return {
        usd: brokerFee,
        vnd: brokerFee * VND_PER_USD,
        percentLabel: '10–15%',
      };
    }
    // Landlords save ~15% OTA/broker commissions per unit over 12 months + manual admin hours
    const yearlyDirectGain = Math.round(monthlyRentUsd * unitsOrMonths * 12 * 0.14);
    const hoursSavedPerMonth = unitsOrMonths * 6;
    return {
      usd: yearlyDirectGain,
      vnd: yearlyDirectGain * VND_PER_USD,
      hoursPerMonth: hoursSavedPerMonth,
      percentLabel: '14–20%',
    };
  }, [calcRole, monthlyRentUsd, unitsOrMonths]);

  const copy = useMemo(() => {
    if (lang === 'en') {
      return {
        kicker: 'Platform Capabilities · Da Nang Direct Ecosystem',
        heroTitle: 'Direct rentals and property operations in 3D — without middlemen',
        heroDesc:
          'HAVILAND combines a live 3D city map of Da Nang, interactive apartment tours, and dedicated personal cabinets for residents and landlords. Owners automate bookings, contracts, and billing; tenants rent directly at honest rates.',
        ctaMap: 'Open 3D Da Nang Map',
        ctaCatalog: 'Browse Apartments',
        tabs: {
          all: 'Full Platform',
          renters: 'For Renters',
          landlords: 'For Landlords',
        },
        quickLaunch: {
          map: '3D City & Biomes',
          street: '3D Street Walk',
          building: '3D Building & Units',
        },
        sec3dNum: '01.',
        sec3dTitle: '3D Environment, City Map & Virtual Inspection',
        sec3dSub:
          'Inspect the district, coastline, airport proximity, street noise, and exact apartment layout before signing a contract or flying to Da Nang.',
        bento: {
          mapTitle: '3D Da Nang Map with Altitude Fly-In',
          mapMeta: '8 terrain biomes · 3 km East Sea coastline · DAD Airport runways · Coordinate grid',
          mapDesc:
            'Zoom smoothly from district zones down to individual buildings, beaches, roads, and residences. Every property is anchored to real coordinates so you see exact distance to My Khe beach, Han River, and cafés.',
          mapCta: 'Launch 3D Map',
          streetTitle: 'First-Person Street Walk (198 Lê Ấm)',
          streetMeta: 'Walk & free-flight modes · Day / Night lighting',
          streetDesc:
            'Step directly onto the street next to the residence to evaluate surroundings, parking, lighting, and neighborhood atmosphere at eye level.',
          streetCta: 'Walk the Street',
          buildingTitle: '3D Building & Interior FPS Tours',
          buildingMeta: 'Floor-by-floor selection · Studios, 1–2 BR, Penthouse',
          buildingDesc:
            'Pick any floor on the 3D facade, check live availability, and walk inside the actual apartment layout in first-person view.',
          buildingCta: 'Inspect 3D Building',
        },
        secCabNum: '02.',
        secCabTitle: 'Personal Cabinet System — Where Everything Happens',
        secCabSub:
          'Every participant works inside a dedicated workspace synchronized in real time: no scattered chats, no spreadsheets, and full transparency.',
        cabinets: {
          resident: {
            tab: 'Resident Cabinet',
            role: 'For people looking for & renting housing',
            title: 'One cabinet for bookings, check-in, payments, and support',
            desc: 'Tenants see their live contract terms, monthly invoices, utility meters, online police registration check-in, direct owner chat, and saved 3D avatar — all from one clean dashboard.',
            cta: account ? 'Open Resident Cabinet' : 'Sign In to Resident Cabinet',
            features: [
              'Direct booking history & instant contract access',
              '3-minute online Check-in with passport & residence registration',
              'Transparent rent & utility billing in VND / USD',
              'Direct support & landlord chat tied to apartment code',
            ],
            previewTitle: 'Active Lease · Apt 402 (198 Lê Ấm)',
            previewRows: [
              { label: 'Contract status', value: 'Direct Owner · 0% Commission' },
              { label: 'Online Check-in', value: 'Completed · Police reg. synced' },
              { label: 'Next invoice', value: '$720 · Due 01 Jan' },
              { label: 'Direct owner chat', value: 'Avg. reply under 10 min' },
            ],
          },
          crm: {
            tab: 'Landlord CRM',
            role: 'For property owners & management teams',
            title: 'Automated rental business without brokers or Excel chaos',
            desc: 'Manage buildings, unit availability, incoming direct bookings, tenant profiles, pricing rules, and maintenance requests in one workspace synced automatically with the 3D map.',
            cta: 'Open Organization CRM',
            features: [
              'Live apartment grid: Available, Reserved, Occupied, Maintenance',
              'Zero-commission direct lead pipeline from the 3D map & catalog',
              'Automated check-in tracking, contract generation & invoice logs',
              'Team collaboration for managers, cleaners, and reception',
            ],
            previewTitle: 'Organization CRM · Portfolio Operations',
            previewRows: [
              { label: 'Live occupancy', value: '18 / 21 units occupied (86%)' },
              { label: 'Direct bookings', value: '100% direct · 0% OTA fee' },
              { label: 'Automated check-ins', value: '4 arrivals scheduled this week' },
              { label: 'Monthly billing', value: 'Auto-generated & reconciled' },
            ],
          },
          admin: {
            tab: 'Admin Console',
            role: 'For business owners & platform administrators',
            title: 'Full database governance, 12 tables & RBAC permissions',
            desc: 'Control every operational table in the platform, assign granular read/write permissions per role, audit every change, and connect external integrations through the open API protocol.',
            cta: 'Open Admin Console',
            features: [
              'Centralized CRUD across all 12 core platform tables',
              'Role-Based Access Control (RBAC) matrix for staff & owners',
              'Audit trail of bookings, price edits, and user actions',
              'Built-in API Protocol documentation for custom integrations',
            ],
            previewTitle: 'Admin Console · Data & RBAC Matrix',
            previewRows: [
              { label: 'Managed tables', value: '12 live collections synced' },
              { label: 'Access control', value: '5 roles · Granular RBAC rules' },
              { label: 'API Protocol', value: 'REST endpoints documented' },
              { label: 'System audit', value: 'Every write tracked by user' },
            ],
          },
        },
        secValueNum: '03.',
        secValueTitle: 'Why Direct Platform Beats Brokers & Manual Management',
        secValueSub:
          'Cutting out middlemen lowers housing costs for tenants while increasing net yield and saving dozens of hours per month for landlords.',
        compareHeaders: {
          metric: 'Process stage',
          old: 'Brokers, OTAs & manual chats',
          direct: 'HAVILAND direct ecosystem',
        },
        compareRows: [
          {
            metric: 'Commission & markups',
            old: '50–100% of 1st month or 15–20% OTA fee',
            direct: '0% middleman commission — direct owner rate',
          },
          {
            metric: 'Viewing & selection',
            old: 'Days of messaging & wasted motorbike trips',
            direct: '15-minute 3D map, street walk & FPS apartment tour',
          },
          {
            metric: 'Check-in & registration',
            old: 'Paper forms, passport photos in messenger',
            direct: 'Structured Online Check-in synced to CRM',
          },
          {
            metric: 'Landlord operations',
            old: 'Excel sheets, Zalo chats, missed renewals',
            direct: 'Automated CRM grid, billing & team roles',
          },
        ],
        calc: {
          title: 'Direct Savings Calculator',
          renterTab: 'I am looking for housing',
          landlordTab: 'I am a landlord / owner',
          rentLabel: 'Monthly rent per unit (USD)',
          monthsLabel: 'Stay duration (months)',
          unitsLabel: 'Number of apartments in portfolio',
          resultRenterLabel: 'Estimated direct savings vs. brokers & OTA markups',
          resultLandlordLabel: 'Estimated annual revenue saved on commissions',
          hoursSuffix: 'hrs / mo saved on manual routines',
        },
        secRolesNum: '04.',
        secRolesTitle: 'Built for Both Sides of the Deal',
        renterCard: {
          kicker: 'For Renters & Expats',
          title: 'Find, inspect in 3D, and move in with zero surprises',
          points: [
            'Verify exact location, beach distance, and street vibe on the 3D Da Nang map before booking.',
            'Pay transparent owner rates with no broker markups or hidden agency fees.',
            'Book daily, monthly, or long-term (6–12+ months) with instant Online Check-in.',
            'Manage contracts, invoices, and direct landlord support in your Resident Cabinet.',
          ],
          ctaPrimary: 'Browse Available Units',
          ctaSecondary: 'Online Check-in',
        },
        landlordCard: {
          kicker: 'For Landlords & Property Managers',
          title: 'Turn apartments into an automated direct-booking business',
          points: [
            'Showcase buildings as an interactive 3D digital twin that sells units 24/7 worldwide.',
            'Eliminate 15–20% OTA and broker commissions by accepting direct verified tenants.',
            'Automate availability grids, check-in registration, and monthly invoicing in CRM.',
            'Scale safely with multi-staff RBAC permissions and full 12-table Admin oversight.',
          ],
          ctaPrimary: 'Launch Organization CRM',
          ctaSecondary: 'Open Admin Console',
        },
        secFlowNum: '05.',
        secFlowTitle: 'Automated End-to-End Business Cycle',
        flowSteps: [
          {
            num: '01',
            title: '3D Digital Showcase',
            desc: 'Building and every apartment appear on the 3D Da Nang map with live status and FPS tour.',
          },
          {
            num: '02',
            title: 'Direct Booking',
            desc: 'Tenant chooses dates and unit directly without agents; CRM updates availability immediately.',
          },
          {
            num: '03',
            title: 'Automated Check-in',
            desc: 'Digital check-in collects passport & arrival data automatically for registration and keys.',
          },
          {
            num: '04',
            title: 'Cabinet & Renewals',
            desc: 'Rent invoices, support tickets, and lease extensions run smoothly inside Resident & CRM cabinets.',
          },
        ],
        bottomTitle: 'Ready to explore the platform in action?',
        bottomSub: 'Test the 3D Da Nang map, inspect a residence, or open a personal cabinet right now.',
        bottomChat: 'Ask Support in Chat',
      };
    }

    if (lang === 'vi') {
      return {
        kicker: 'Tính năng nền tảng · Hệ sinh thái thuê nhà trực tiếp Đà Nẵng',
        heroTitle: 'Thuê nhà & vận hành bất động sản bằng 3D — không qua trung gian',
        heroDesc:
          'HAVILAND kết hợp bản đồ Đà Nẵng 3D trực quan, tham quan căn hộ tương tác và hệ thống tủ cá nhân cho cư dân & chủ nhà. Chủ nhà tự động hóa đặt phòng, hợp đồng, hóa đơn; người thuê làm việc trực tiếp với giá minh bạch.',
        ctaMap: 'Mở bản đồ Đà Nẵng 3D',
        ctaCatalog: 'Xem danh sách căn hộ',
        tabs: {
          all: 'Toàn bộ nền tảng',
          renters: 'Cho người tìm nhà',
          landlords: 'Cho chủ nhà',
        },
        quickLaunch: {
          map: 'Bản đồ 3D & Phân khu',
          street: 'Dạo phố 3D',
          building: 'Tòa nhà & Căn hộ 3D',
        },
        sec3dNum: '01.',
        sec3dTitle: 'Không gian 3D, Bản đồ Thành phố & Tham quan thực tế ảo',
        sec3dSub:
          'Kiểm tra khu vực, khoảng cách ra biển, sân bay, con phố và mặt bằng từng căn hộ trước khi ký hợp đồng hay đặt vé bay.',
        bento: {
          mapTitle: 'Bản đồ Đà Nẵng 3D bay từ trên cao',
          mapMeta: '8 loại địa hình · 3 km bờ biển · Đường băng sân bay DAD · Lưới tọa độ',
          mapDesc:
            'Phóng to mượt mà từ phân khu quận đến từng tòa nhà, bãi biển, tuyến đường và khu dân cư. Mọi tòa nhà gắn tọa độ thực giúp đánh giá chính xác khoảng cách tới biển Mỹ Khê và sông Hàn.',
          mapCta: 'Mở bản đồ 3D',
          streetTitle: 'Dạo phố góc nhìn thứ nhất (198 Lê Ấm)',
          streetMeta: 'Đi bộ & bay tự do · Ánh sáng Ngày / Đêm',
          streetDesc:
            'Bước thẳng xuống tuyến phố quanh tòa nhà để quan sát môi trường sống, chỗ đỗ xe và không gian xung quanh.',
          streetCta: 'Dạo phố 3D',
          buildingTitle: 'Tòa nhà 3D & Tham quan nội thất FPS',
          buildingMeta: 'Chọn theo từng tầng · Studio, 1–2 PN, Penthouse',
          buildingDesc:
            'Chọn trực tiếp tầng trên mô hình 3D, xem trạng thái trống và đi vào tham quan bố trí nội thất từng căn hộ.',
          buildingCta: 'Xem tòa nhà 3D',
        },
        secCabNum: '02.',
        secCabTitle: 'Hệ thống Tủ cá nhân — Mọi quy trình trong một nơi',
        secCabSub:
          'Mỗi vai trò có không gian làm việc riêng đồng bộ theo thời gian thực: không còn tin nhắn rời rạc hay bảng tính thủ công.',
        cabinets: {
          resident: {
            tab: 'Tủ cư dân',
            role: 'Dành cho người tìm nhà & khách lưu trú',
            title: 'Một tủ cá nhân cho đặt phòng, check-in, thanh toán & hỗ trợ',
            desc: 'Cư dân theo dõi hợp đồng trực tiếp, hóa đơn tiền nhà & điện nước, check-in khai báo tạm trú trực tuyến và chat trực tiếp với chủ nhà.',
            cta: account ? 'Mở Tủ cư dân' : 'Đăng nhập Tủ cư dân',
            features: [
              'Lịch sử đặt phòng trực tiếp và lưu trữ hợp đồng rõ ràng',
              'Check-in trực tuyến trong 3 phút hỗ trợ đăng ký tạm trú',
              'Hóa đơn thuê & tiện ích minh bạch theo VND / USD',
              'Chat hỗ trợ trực tiếp gắn mã từng căn hộ',
            ],
            previewTitle: 'Hợp đồng đang hiệu lực · Căn 402 (198 Lê Ấm)',
            previewRows: [
              { label: 'Trạng thái hợp đồng', value: 'Trực tiếp chủ nhà · 0% môi giới' },
              { label: 'Check-in trực tuyến', value: 'Hoàn tất · Đã đồng bộ tạm trú' },
              { label: 'Kỳ thanh toán tiếp', value: '$720 · Hạn 01/01' },
              { label: 'Hỗ trợ trực tiếp', value: 'Phản hồi trung bình < 10 phút' },
            ],
          },
          crm: {
            tab: 'CRM Chủ nhà',
            role: 'Dành cho chủ nhà & đơn vị vận hành',
            title: 'Tự động hóa kinh doanh cho thuê, loại bỏ chi phí môi giới',
            desc: 'Quản lý danh mục tòa nhà, trạng thái phòng trống, yêu cầu đặt phòng trực tiếp, hợp đồng và lịch vận hành đồng bộ tự động với bản đồ 3D.',
            cta: 'Mở CRM Tổ chức',
            features: [
              'Bảng trạng thái căn hộ trực quan: Trống, Đã cọc, Đang thuê, Bảo trì',
              'Tiếp nhận khách thuê trực tiếp từ bản đồ 3D không mất phí sàn',
              'Tự động hóa theo dõi check-in, hợp đồng và lịch thu tiền',
              'Phân công công việc cho đội ngũ quản lý & buồng phòng',
            ],
            previewTitle: 'CRM Tổ chức · Vận hành danh mục',
            previewRows: [
              { label: 'Tỷ lệ lấp đầy', value: '18 / 21 căn đang thuê (86%)' },
              { label: 'Đặt phòng trực tiếp', value: '100% trực tiếp · 0% phí OTA' },
              { label: 'Check-in tự động', value: '4 lượt nhận phòng tuần này' },
              { label: 'Hóa đơn định kỳ', value: 'Tự động tạo & đối soát' },
            ],
          },
          admin: {
            tab: 'Quản trị Admin',
            role: 'Dành cho chủ hệ thống & quản trị viên',
            title: 'Kiểm soát 12 bảng dữ liệu & phân quyền RBAC chi tiết',
            desc: 'Quản lý toàn bộ 12 bảng dữ liệu nền tảng, cấu hình quyền truy cập theo từng vai trò nhân sự, theo dõi lịch sử thay đổi và tích hợp API.',
            cta: 'Mở Bảng quản trị Admin',
            features: [
              'Quản trị tập trung toàn bộ 12 bảng dữ liệu hệ thống',
              'Ma trận phân quyền RBAC chi tiết theo vai trò',
              'Nhật ký kiểm toán mọi thao tác đặt phòng & thay đổi giá',
              'Tài liệu API Protocol sẵn sàng cho tích hợp mở rộng',
            ],
            previewTitle: 'Admin Console · Dữ liệu & Ma trận RBAC',
            previewRows: [
              { label: 'Bảng dữ liệu', value: '12 bảng đồng bộ thời gian thực' },
              { label: 'Phân quyền RBAC', value: '5 vai trò · Quyền chi tiết' },
              { label: 'API Protocol', value: 'Tài liệu REST đầy đủ' },
              { label: 'Kiểm toán hệ thống', value: 'Ghi nhận theo từng tài khoản' },
            ],
          },
        },
        secValueNum: '03.',
        secValueTitle: 'Lợi ích khi loại bỏ trung gian & tự động hóa vận hành',
        secValueSub:
          'Loại bỏ môi giới giúp người thuê tiết kiệm chi phí, đồng thời giúp chủ nhà tăng lợi nhuận ròng và cắt giảm hàng chục giờ xử lý thủ công mỗi tháng.',
        compareHeaders: {
          metric: 'Giai đoạn',
          old: 'Qua môi giới, sàn OTA & làm thủ công',
          direct: 'Hệ sinh thái trực tiếp HAVILAND',
        },
        compareRows: [
          {
            metric: 'Phí hoa hồng',
            old: '50–100% tháng đầu hoặc 15–20% phí OTA',
            direct: '0% phí trung gian — giá trực tiếp từ chủ nhà',
          },
          {
            metric: 'Xem nhà & chọn phòng',
            old: 'Mất nhiều ngày nhắn tin và đi xem thực tế',
            direct: '15 phút xem bản đồ 3D, dạo phố & tour nội thất',
          },
          {
            metric: 'Check-in & tạm trú',
            old: 'Giấy tờ thủ công, gửi ảnh hộ chiếu qua chat',
            direct: 'Check-in trực tuyến đồng bộ thẳng vào CRM',
          },
          {
            metric: 'Vận hành kinh doanh',
            old: 'File Excel rời rạc, dễ sót lịch thu tiền',
            direct: 'CRM tự động hóa trạng thái, hóa đơn & phân quyền',
          },
        ],
        calc: {
          title: 'Tính nhanh mức tiết kiệm khi không qua trung gian',
          renterTab: 'Tôi đang tìm nhà thuê',
          landlordTab: 'Tôi là chủ nhà / vận hành',
          rentLabel: 'Giá thuê hàng tháng / căn (USD)',
          monthsLabel: 'Thời gian thuê (tháng)',
          unitsLabel: 'Số lượng căn hộ quản lý',
          resultRenterLabel: 'Ước tính tiết kiệm so với qua môi giới & sàn OTA',
          resultLandlordLabel: 'Ước tính doanh thu giữ lại mỗi năm (không mất phí sàn)',
          hoursSuffix: 'giờ / tháng tiết kiệm công việc thủ công',
        },
        secRolesNum: '04.',
        secRolesTitle: 'Giá trị rõ ràng cho cả hai phía',
        renterCard: {
          kicker: 'Dành cho Người tìm nhà',
          title: 'Kiểm tra bằng 3D, thuê trực tiếp, không lo phát sinh',
          points: [
            'Xem chính xác vị trí, khoảng cách ra biển và đường phố trên bản đồ Đà Nẵng 3D.',
            'Thuê trực tiếp chủ nhà, không đội giá và không phí môi giới.',
            'Linh hoạt theo ngày, theo tháng hoặc dài hạn với Check-in trực tuyến.',
            'Theo dõi hợp đồng, hóa đơn và hỗ trợ ngay trong Tủ cư dân.',
          ],
          ctaPrimary: 'Xem căn hộ đang trống',
          ctaSecondary: 'Check-in trực tuyến',
        },
        landlordCard: {
          kicker: 'Dành cho Chủ nhà & Quản lý',
          title: 'Biến quỹ căn hộ thành hệ thống kinh doanh tự động 24/7',
          points: [
            'Trưng bày tòa nhà dưới dạng bản sao số 3D giúp khách xem phòng mọi lúc.',
            'Giữ trọn 100% doanh thu, không chia 15–20% cho môi giới hay sàn trung gian.',
            'Tự động hóa lịch phòng trống, khai báo check-in và quản lý hóa đơn trong CRM.',
            'Mở rộng quy mô an toàn với phân quyền RBAC và 12 bảng dữ liệu Admin.',
          ],
          ctaPrimary: 'Mở CRM Tổ chức',
          ctaSecondary: 'Mở Quản trị Admin',
        },
        secFlowNum: '05.',
        secFlowTitle: 'Chu trình vận hành tự động khép kín',
        flowSteps: [
          {
            num: '01',
            title: 'Trưng bày số 3D',
            desc: 'Tòa nhà và từng căn hộ hiển thị trên bản đồ 3D với trạng thái thực tế.',
          },
          {
            num: '02',
            title: 'Đặt phòng trực tiếp',
            desc: 'Khách chọn ngày và căn hộ trực tiếp, CRM tự động cập nhật trạng thái.',
          },
          {
            num: '03',
            title: 'Check-in tự động',
            desc: 'Dữ liệu hộ chiếu và lịch nhận phòng đồng bộ sẵn cho đăng ký tạm trú.',
          },
          {
            num: '04',
            title: 'Tủ cá nhân & Gia hạn',
            desc: 'Hóa đơn, yêu cầu hỗ trợ và gia hạn hợp đồng vận hành xuyên suốt.',
          },
        ],
        bottomTitle: 'Trải nghiệm trực tiếp hệ thống ngay bây giờ',
        bottomSub: 'Khám phá bản đồ Đà Nẵng 3D, xem căn hộ mẫu hoặc mở tủ cá nhân.',
        bottomChat: 'Nhắn hỗ trợ trực tuyến',
      };
    }

    // Russian (Primary)
    return {
      kicker: 'Возможности платформы · Прямая экосистема аренды в Дананге',
      heroTitle: 'Аренда и управление жильём в 3D — напрямую, без посредников и на автопилоте',
      heroDesc:
        'HAVILAND объединяет интерактивную 3D-карту Дананга, прогулки по улицам и квартирам, а также единую систему личных кабинетов. Жильцы снимают квартиры напрямую без комиссий, а арендодатели автоматизируют заселения, учёт и весь арендный бизнес.',
      ctaMap: 'Открыть 3D-карту Дананга',
      ctaCatalog: 'Смотреть квартиры',
      tabs: {
        all: 'Вся платформа',
        renters: 'Тем, кто ищет жильё',
        landlords: 'Арендодателям',
      },
      quickLaunch: {
        map: '3D-карта и биомы',
        street: 'Улица 3D',
        building: 'Здание и квартиры 3D',
      },
      sec3dNum: '01.',
      sec3dTitle: '3D-карта города, улицы и осмотр квартир до прилёта',
      sec3dSub:
        'Не нужно верить рекламным фото и тратить дни на разъезды с агентами — изучите район, побережье, дорогу до пляжа и конкретную квартиру в реальном 3D.',
      bento: {
        mapTitle: '3D-карта Дананга с высотным подлётом',
        mapMeta: '8 биомов местности · 3 км береговой линии · Аэропорт DAD с полосами · Сетка координат',
        mapDesc:
          'Приближайте карту с высоты птичьего полёта: цветовые зоны районов плавно открывают реку Хан, пляжный песок, морскую часть, лесные массивы, бетонные магистрали и реальные дома по координатам. В один клик — переход внутрь здания.',
        mapCta: 'Открыть 3D-карту',
        streetTitle: 'Прогулка по улице 3D (198 Lê Ấm)',
        streetMeta: 'Вид от 1-го лица · Свободный полёт · День / Ночь',
        streetDesc:
          'Пройдитесь по реальной улице вокруг резиденции на уровне глаз, оцените тишину квартала, подъезды, освещение и соседние дома.',
        streetCta: 'Выйти на улицу 3D',
        buildingTitle: '3D-здание и FPS-тур по квартирам',
        buildingMeta: 'Выбор по этажам · Студии, 1–2 спальни, Пентхаус',
        buildingDesc:
          'Кликните на любой этаж на 3D-модели фасада, проверьте статус доступности и зайдите внутрь квартиры, чтобы осмотреть планировку и вид из окна.',
        buildingCta: 'Осмотреть здание 3D',
      },
      secCabNum: '02.',
      secCabTitle: 'Система личных кабинетов — где происходит вся работа',
      secCabSub:
        'Вся сделка и дальнейшая жизнь в квартире или управление портфелем проходят в связанных личных кабинетах — без хаоса в мессенджерах, бумажных анкет и ручных таблиц.',
      cabinets: {
        resident: {
          tab: 'Кабинет жильца',
          role: 'Для тех, кто ищет и снимает жильё',
          title: 'Единый кабинет для бронирования, заселения, оплат и связи с владельцем',
          desc: 'Вся аренда в одном окне: прямой договор с собственником, онлайн Check-in с регистрацией в полиции, прозрачные счета за жильё и коммуналку, чат поддержки и настройка 3D-аватара для прогулок.',
          cta: account ? 'Открыть кабинет жильца' : 'Войти в кабинет жильца',
          features: [
            'Прямые бронирования и хранение договора без посредников',
            'Онлайн Check-in за 3 минуты: паспорт и временная регистрация',
            'Прозрачные счета за аренду и счётчики в VND и USD',
            'Прямой чат с собственником и поддержкой по коду квартиры',
          ],
          previewTitle: 'Активное проживание · Кв. 402 (198 Lê Ấm)',
          previewRows: [
            { label: 'Формат договора', value: 'Напрямую с владельцем · 0% комиссии' },
            { label: 'Онлайн Check-in', value: 'Пройден · Регистрация синхронизирована' },
            { label: 'Ближайший счёт', value: '$720 · Оплата до 1 числа' },
            { label: 'Связь с владельцем', value: 'Средний ответ в чате — 8 минут' },
          ],
        },
        crm: {
          tab: 'CRM Арендодателя',
          role: 'Для собственников и управляющих компаний',
          title: 'Автоматизация арендного бизнеса без риелторов и Excel-рутины',
          desc: 'Управляйте зданиями, шахматкой квартир, прямыми заявками, заселениями и платежами в одном рабочем пространстве. Любое изменение статуса квартиры мгновенно обновляется на 3D-карте и в каталоге.',
          cta: 'Открыть CRM организации',
          features: [
            'Живая шахматка юнитов: Свободна, Бронь, Занята, Сервис',
            'Прямой поток жильцов с 3D-карты без 15–20% комиссий агрегаторов',
            'Автоматизация заселений, договоров и ежемесячных счетов',
            'Совместная работа команды: менеджеры, ресепшн, клининг',
          ],
          previewTitle: 'CRM Организации · Управление объектами',
          previewRows: [
            { label: 'Загрузка фонда', value: '18 из 21 квартир заняты (86%)' },
            { label: 'Канал сделок', value: '100% напрямую · 0% риелторам и OTA' },
            { label: 'Авто Check-in', value: '4 заезда оформлены заранее онлайн' },
            { label: 'Финансы и счета', value: 'Автовыставление и контроль оплат' },
          ],
        },
        admin: {
          tab: 'Админ-консоль',
          role: 'Для владельцев бизнеса и администраторов',
          title: 'Централизованный контроль 12 таблиц, прав доступа RBAC и аудита',
          desc: 'Полная управляемость растущего бизнеса: редактирование всех 12 таблиц платформы, гибкая матрица прав доступа для каждой роли сотрудников, журнал действий и открытый API-протокол.',
          cta: 'Открыть Админ-консоль',
          features: [
            'Единое управление всеми 12 таблицами базы данных платформы',
            'Матрица прав доступа (RBAC): владелец, менеджер, бухгалтер, жилец',
            'Прозрачный аудит изменений ставок, броней и прав',
            'Документированный API Protocol для внешних интеграций',
          ],
          previewTitle: 'Админ-консоль · База данных и матрица RBAC',
          previewRows: [
            { label: 'Управляемые таблицы', value: '12 таблиц в реальном времени' },
            { label: 'Разграничение прав', value: '5 ролей · Потабличный RBAC' },
            { label: 'API Protocol', value: 'Открытые REST-эндпоинты' },
            { label: 'Контроль операций', value: 'Полная история всех изменений' },
          ],
        },
      },
      secValueNum: '03.',
      secValueTitle: 'Почему это убирает посредников и автоматизирует бизнес',
      secValueSub:
        'Прямая связка «Собственник ↔ Жилец» через 3D-витрину и личные кабинеты убирает лишние звенья: жильцы перестают переплачивать, а владельцы получают предсказуемый, автоматизированный доход.',
      compareHeaders: {
        metric: 'Этап работы',
        old: 'Посредники, агенты и ручной учёт',
        direct: 'Прямая платформа HAVILAND',
      },
      compareRows: [
        {
          metric: 'Комиссии и наценки',
          old: '50–100% от 1-го месяца агенту или 15–20% агрегатору',
          direct: '0% посредникам — честная прямая ставка собственника',
        },
        {
          metric: 'Выбор и просмотры',
          old: 'Дни переписок в чатах и пустые поездки по фейковым фото',
          direct: '15 минут: 3D-карта района, улица и FPS-тур по квартире',
        },
        {
          metric: 'Заселение и регистрация',
          old: 'Бумажные анкеты, фото паспортов в мессенджерах',
          direct: 'Структурированный Онлайн Check-in с передачей в CRM',
        },
        {
          metric: 'Операционка владельца',
          old: 'Таблицы Excel, десятки чатов Zalo/Telegram, забытые оплаты',
          direct: 'Автоматическая шахматка, авто-счета, роли команды и аудит',
        },
      ],
      calc: {
        title: 'Калькулятор выгоды без посредников',
        renterTab: 'Я ищу жильё',
        landlordTab: 'Я арендодатель',
        rentLabel: 'Ставка аренды в месяц (USD)',
        monthsLabel: 'Срок проживания (месяцев)',
        unitsLabel: 'Квартир в управлении',
        resultRenterLabel: 'Ориентировочная экономия на комиссиях и наценках',
        resultLandlordLabel: 'Дополнительная чистая прибыль в год без комиссий OTA/агентов',
        hoursSuffix: 'часов / мес экономится на ручном учёте',
      },
      secRolesNum: '04.',
      secRolesTitle: 'Что получает каждая сторона сделки',
      renterCard: {
        kicker: 'Для тех, кто ищет жильё',
        title: 'Честный выбор в 3D и спокойное проживание без переплат',
        points: [
          'Проверяйте реальное расположение дома, близость к пляжу и аэропорту на 3D-карте Дананга.',
          'Снимайте напрямую у собственников без агентских наценок и отказов «иностранцам не сдаём».',
          'Выбирайте любой срок: посуточно, на зимовку (1–3 мес.) или долгосрочно (6–12+ мес.).',
          'Проходите онлайн Check-in и управляйте договором и счетами в Кабинете жильца.',
        ],
        ctaPrimary: 'Подобрать квартиру',
        ctaSecondary: 'Онлайн Check-in',
      },
      landlordCard: {
        kicker: 'Для арендодателей и управляющих',
        title: 'Системный арендный бизнес на автопилоте вместо ручного хаоса',
        points: [
          'Цифровой 3D-двойник дома и квартир работает как витрина и проводит показы 24/7 по всему миру.',
          'Отказ от комиссий риелторов и OTA-площадок оставляет 14–20% выручки внутри бизнеса.',
          'CRM автоматически ведёт шахматку занятости, Check-in жильцов, договоры и биллинг.',
          'Админ-консоль с 12 таблицами и правами RBAC позволяет безопасно делегировать задачи команде.',
        ],
        ctaPrimary: 'Открыть CRM организации',
        ctaSecondary: 'Открыть Админ-консоль',
      },
      secFlowNum: '05.',
      secFlowTitle: 'Как автоматизация закрывает весь цикл аренды',
      flowSteps: [
        {
          num: '01',
          title: '3D-витрина 24/7',
          desc: 'Объект и свободные квартиры автоматически отображаются на 3D-карте Дананга и в каталоге.',
        },
        {
          num: '02',
          title: 'Прямая бронь без агента',
          desc: 'Жилец выбирает даты и квартиру напрямую — шахматка в CRM обновляется мгновенно.',
        },
        {
          num: '03',
          title: 'Авто Check-in и договор',
          desc: 'Данные паспорта и времени заезда собираются онлайн и готовы к регистрации и выдаче ключей.',
        },
        {
          num: '04',
          title: 'Учёт и продления в кабинете',
          desc: 'Счета, заявки на сервис, чат с владельцем и продление аренды работают в единой системе.',
        },
      ],
      bottomTitle: 'Попробуйте ключевые инструменты прямо сейчас',
      bottomSub:
        'Откройте 3D-карту Дананга, загляните в CRM арендодателя или протестируйте кабинет жильца.',
      bottomChat: 'Задать вопрос в чате',
    };
  }, [lang, account]);

  const activeCabData = copy.cabinets[activeCabinet];

  const handleOpenActiveCabinet = () => {
    if (activeCabinet === 'resident') {
      if (account) onNavigate('account');
      else openAuthModal('login');
    } else if (activeCabinet === 'crm') {
      onNavigate('org');
    } else {
      onNavigate('admin');
    }
  };

  return (
    <main className="flex-1 overflow-y-auto bg-[var(--t-canvas)] text-[var(--t-ink)]">
      {/* 1. HERO SECTION */}
      <section className="border-b border-[var(--t-border)]">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
            {/* Left narrative & controls */}
            <div className="lg:col-span-7 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <p className="text-xs font-semibold text-[var(--t-accent)] tracking-wide">
                  {copy.kicker}
                </p>
                <h1
                  className="font-bold tracking-tight text-[var(--t-ink)] leading-[1.12]"
                  style={{ fontSize: 'clamp(1.95rem, 3.4vw, 3.15rem)', textWrap: 'balance' }}
                >
                  {copy.heroTitle}
                </h1>
                <p className="text-[15px] sm:text-base leading-relaxed text-[var(--t-muted)] max-w-[62ch]">
                  {copy.heroDesc}
                </p>
              </div>

              {/* Audience switcher + primary CTA */}
              <div className="space-y-4 pt-2">
                <div
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)]"
                  role="tablist"
                  aria-label="Audience filter"
                >
                  {(['all', 'renters', 'landlords'] as const).map((tabKey) => {
                    const active = focus === tabKey;
                    return (
                      <button
                        key={tabKey}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => {
                          setFocus(tabKey);
                          if (tabKey === 'renters') {
                            setActiveCabinet('resident');
                            setCalcRole('renter');
                          } else if (tabKey === 'landlords') {
                            setActiveCabinet('crm');
                            setCalcRole('landlord');
                          }
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                          active
                            ? 'bg-[var(--t-btn-bg)] text-[var(--t-btn-ink)]'
                            : 'text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                        }`}
                      >
                        {copy.tabs[tabKey]}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate('map')}
                    className="h-11 px-6 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-all hover:brightness-105 cursor-pointer whitespace-nowrap"
                    style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
                  >
                    <Map className="w-4 h-4 shrink-0" />
                    <span>{copy.ctaMap}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onJumpSection('section-booking')}
                    className="h-11 px-5 rounded-full border border-[var(--t-border)] bg-[var(--t-surface)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{copy.ctaCatalog}</span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right 16:10 visual showcase with live 3D launch actions */}
            <div className="lg:col-span-5 flex flex-col">
              <div className="relative flex-1 min-h-[260px] rounded-2xl overflow-hidden border border-[var(--t-border)] bg-[var(--t-surface)]">
                <img
                  src={heroImage}
                  alt="HAVILAND Da Nang 3D residence showcase"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 space-y-3">
                  <div className="text-xs font-medium text-white/80">
                    198 Lê Ấm · Hòa Cường · Da Nang
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('map')}
                      className="px-3 py-2.5 rounded-xl bg-black/55 hover:bg-black/75 border border-white/20 text-white text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors cursor-pointer backdrop-blur-sm"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Map className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
                        <span className="truncate">{copy.quickLaunch.map}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('district-tour')}
                      className="px-3 py-2.5 rounded-xl bg-black/55 hover:bg-black/75 border border-white/20 text-white text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors cursor-pointer backdrop-blur-sm"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Footprints className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
                        <span className="truncate">{copy.quickLaunch.street}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('building')}
                      className="px-3 py-2.5 rounded-xl bg-black/55 hover:bg-black/75 border border-white/20 text-white text-xs font-semibold inline-flex items-center justify-between gap-2 transition-colors cursor-pointer backdrop-blur-sm"
                    >
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <Building2 className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
                        <span className="truncate">{copy.quickLaunch.building}</span>
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. 3D ECOSYSTEM BENTO GRID */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-b border-[var(--t-border)]">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--t-ink)]">
            <span className="text-[var(--t-accent)] mr-2 tabular-nums">{copy.sec3dNum}</span>
            {copy.sec3dTitle}
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--t-muted)]">{copy.sec3dSub}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Marquee card: 3D Da Nang Map */}
          <div className="lg:col-span-2 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 sm:p-7 flex flex-col justify-between gap-6">
            <div className="space-y-3">
              <div className="text-xs font-medium text-[var(--t-muted)]">{copy.bento.mapMeta}</div>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--t-ink)]">
                {copy.bento.mapTitle}
              </h3>
              <p className="text-sm sm:text-[15px] leading-relaxed text-[var(--t-muted)] max-w-[64ch]">
                {copy.bento.mapDesc}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
              <div className="rounded-xl overflow-hidden aspect-[16/9] border border-[var(--t-border)] bg-[var(--t-elevated)]">
                <img
                  src={MEDIA_ASSETS.roofDeck}
                  alt="Da Nang panorama and district view"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col justify-between gap-4">
                <div className="text-xs leading-relaxed text-[var(--t-muted)] space-y-1.5">
                  <div className="flex items-center gap-2 text-[var(--t-ink)] font-medium">
                    <Layers className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                    <span>
                      {lang === 'en'
                        ? 'Altitude LOD fly-in from city zones to streets'
                        : lang === 'vi'
                          ? 'Thu phóng mượt từ phân khu tới từng tuyến phố'
                          : 'Плавный подлёт от цветовых зон к детальной застройке'}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[var(--t-ink)] font-medium">
                    <Compass className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                    <span>
                      {lang === 'en'
                        ? 'Toggle coordinate grid to verify mapped lots'
                        : lang === 'vi'
                          ? 'Bật lưới tọa độ để xem rõ khu vực đã đánh dấu'
                          : 'Сетка разметки показывает каждый размеченный дом'}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('map')}
                  className="self-start h-10 px-5 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-all hover:brightness-105 whitespace-nowrap"
                  style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
                >
                  <span>{copy.bento.mapCta}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </button>
              </div>
            </div>
          </div>

          {/* Right stacked column: Street Walk + 3D Building */}
          <div className="flex flex-col gap-5">
            <div className="flex-1 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--t-muted)]">{copy.bento.streetMeta}</div>
                <h3 className="text-lg font-bold tracking-tight text-[var(--t-ink)]">
                  {copy.bento.streetTitle}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--t-muted)]">{copy.bento.streetDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('district-tour')}
                className="self-start text-[13px] font-semibold text-[var(--t-accent)] hover:underline inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Footprints className="w-4 h-4 shrink-0" />
                <span>{copy.bento.streetCta}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>

            <div className="flex-1 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="text-xs font-medium text-[var(--t-muted)]">{copy.bento.buildingMeta}</div>
                <h3 className="text-lg font-bold tracking-tight text-[var(--t-ink)]">
                  {copy.bento.buildingTitle}
                </h3>
                <p className="text-sm leading-relaxed text-[var(--t-muted)]">{copy.bento.buildingDesc}</p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('building')}
                className="self-start text-[13px] font-semibold text-[var(--t-accent)] hover:underline inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
              >
                <Building2 className="w-4 h-4 shrink-0" />
                <span>{copy.bento.buildingCta}</span>
                <ArrowRight className="w-3.5 h-3.5 shrink-0" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. PERSONAL CABINETS INTERACTIVE SHOWCASE */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-b border-[var(--t-border)]">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--t-ink)]">
              <span className="text-[var(--t-accent)] mr-2 tabular-nums">{copy.secCabNum}</span>
              {copy.secCabTitle}
            </h2>
            <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--t-muted)]">{copy.secCabSub}</p>
          </div>

          {/* Cabinet Switcher */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl border border-[var(--t-border)] bg-[var(--t-surface)] self-start">
            {([
              { key: 'resident', icon: User, label: copy.cabinets.resident.tab },
              { key: 'crm', icon: Building2, label: copy.cabinets.crm.tab },
              { key: 'admin', icon: Shield, label: copy.cabinets.admin.tab },
            ] as const).map(({ key, icon: Icon, label }) => {
              const active = activeCabinet === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setActiveCabinet(key)}
                  className={`px-3.5 py-2 rounded-lg text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--t-btn-bg)] text-[var(--t-btn-ink)]'
                      : 'text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Active Cabinet Deep Dive */}
        <div className="rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 space-y-5">
            <div>
              <div className="text-xs font-semibold text-[var(--t-accent)]">{activeCabData.role}</div>
              <h3 className="mt-1.5 text-xl sm:text-2xl font-bold tracking-tight text-[var(--t-ink)]">
                {activeCabData.title}
              </h3>
              <p className="mt-2.5 text-sm sm:text-[15px] leading-relaxed text-[var(--t-muted)]">
                {activeCabData.desc}
              </p>
            </div>

            <ul className="space-y-2.5 pt-1">
              {activeCabData.features.map((feat) => (
                <li key={feat} className="flex items-start gap-2.5 text-sm text-[var(--t-ink)]">
                  <Check className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                  <span>{feat}</span>
                </li>
              ))}
            </ul>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleOpenActiveCabinet}
                className="h-11 px-6 rounded-full text-sm font-semibold inline-flex items-center gap-2 transition-all hover:brightness-105 cursor-pointer whitespace-nowrap"
                style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
              >
                <span>{activeCabData.cta}</span>
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>

              {activeCabinet === 'resident' && (
                <button
                  type="button"
                  onClick={onOpenCheckIn}
                  className="h-11 px-5 rounded-full border border-[var(--t-border)] bg-[var(--t-canvas)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileCheck2 className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                  <span>{copy.renterCard.ctaSecondary}</span>
                </button>
              )}
              {activeCabinet === 'admin' && (
                <button
                  type="button"
                  onClick={() => onNavigate('protocol')}
                  className="h-11 px-5 rounded-full border border-[var(--t-border)] bg-[var(--t-canvas)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>API Protocol</span>
                  <ArrowUpRight className="w-4 h-4 shrink-0" />
                </button>
              )}
            </div>
          </div>

          {/* Live Cabinet State Preview Panel */}
          <div className="lg:col-span-5 rounded-xl border border-[var(--t-border)] bg-[var(--t-canvas)] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[var(--t-border)]">
              <span className="text-xs font-bold text-[var(--t-ink)]">{activeCabData.previewTitle}</span>
              <span className="text-[11px] font-medium text-[var(--t-muted)]">HAVILAND OS</span>
            </div>

            <div className="divide-y divide-[var(--t-border)]">
              {activeCabData.previewRows.map((row) => (
                <div key={row.label} className="py-3 first:pt-0 last:pb-0 flex items-baseline justify-between gap-4">
                  <span className="text-xs text-[var(--t-muted)]">{row.label}</span>
                  <span className="text-xs sm:text-[13px] font-semibold text-[var(--t-ink)] text-right tabular-nums">
                    {row.value}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-[var(--t-border)] flex items-center justify-between text-xs text-[var(--t-muted)]">
              <span>
                {activeCabinet === 'resident'
                  ? lang === 'ru'
                    ? 'Синхронизировано с CRM владельца'
                    : 'Synced with Landlord CRM'
                  : activeCabinet === 'crm'
                    ? lang === 'ru'
                      ? 'Синхронизировано с 3D-картой'
                      : 'Synced with 3D Map'
                    : lang === 'ru'
                      ? 'Прямое управление правами RBAC'
                      : 'Live RBAC governance'}
              </span>
              <button
                type="button"
                onClick={handleOpenActiveCabinet}
                className="font-semibold text-[var(--t-accent)] hover:underline cursor-pointer whitespace-nowrap"
              >
                {lang === 'ru' ? 'Перейти →' : lang === 'vi' ? 'Mở ngay →' : 'Open →'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DIRECT ECONOMICS & ZERO-MIDDLEMAN PROOF + CALCULATOR */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-b border-[var(--t-border)]">
        <div className="max-w-2xl mb-8">
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--t-ink)]">
            <span className="text-[var(--t-accent)] mr-2 tabular-nums">{copy.secValueNum}</span>
            {copy.secValueTitle}
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-[var(--t-muted)]">{copy.secValueSub}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Comparison Table */}
          <div className="lg:col-span-7 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--t-border)] bg-[var(--t-elevated)]/60">
                    <th className="py-3.5 px-4 text-xs font-semibold text-[var(--t-muted)]">
                      {copy.compareHeaders.metric}
                    </th>
                    <th className="py-3.5 px-4 text-xs font-semibold text-[var(--t-muted)]">
                      {copy.compareHeaders.old}
                    </th>
                    <th className="py-3.5 px-4 text-xs font-semibold text-[var(--t-accent)]">
                      {copy.compareHeaders.direct}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--t-border)] text-xs sm:text-[13px]">
                  {copy.compareRows.map((row) => (
                    <tr key={row.metric}>
                      <td className="py-3.5 px-4 font-semibold text-[var(--t-ink)] align-top">
                        {row.metric}
                      </td>
                      <td className="py-3.5 px-4 text-[var(--t-muted)] align-top">
                        <span className="inline-flex items-start gap-1.5">
                          <X className="w-3.5 h-3.5 text-red-500/80 mt-0.5 shrink-0" />
                          <span>{row.old}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-[var(--t-ink)] font-medium align-top">
                        <span className="inline-flex items-start gap-1.5">
                          <Check className="w-3.5 h-3.5 text-[var(--t-accent)] mt-0.5 shrink-0" />
                          <span>{row.direct}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Savings Calculator */}
          <div className="lg:col-span-5 rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 space-y-5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-base font-bold text-[var(--t-ink)] inline-flex items-center gap-2">
                <Calculator className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
                <span>{copy.calc.title}</span>
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl border border-[var(--t-border)] bg-[var(--t-canvas)]">
              <button
                type="button"
                onClick={() => {
                  setCalcRole('renter');
                  setUnitsOrMonths(6);
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  calcRole === 'renter'
                    ? 'bg-[var(--t-btn-bg)] text-[var(--t-btn-ink)]'
                    : 'text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                }`}
              >
                {copy.calc.renterTab}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCalcRole('landlord');
                  setUnitsOrMonths(8);
                }}
                className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  calcRole === 'landlord'
                    ? 'bg-[var(--t-btn-bg)] text-[var(--t-btn-ink)]'
                    : 'text-[var(--t-muted)] hover:text-[var(--t-ink)]'
                }`}
              >
                {copy.calc.landlordTab}
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[var(--t-muted)]">{copy.calc.rentLabel}</span>
                  <span className="font-bold text-[var(--t-ink)] tabular-nums">${monthlyRentUsd}</span>
                </div>
                <input
                  type="range"
                  min={350}
                  max={2500}
                  step={50}
                  value={monthlyRentUsd}
                  onChange={(e) => setMonthlyRentUsd(Number(e.target.value))}
                  className="w-full accent-[var(--t-accent)] cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1.5">
                  <span className="text-[var(--t-muted)]">
                    {calcRole === 'renter' ? copy.calc.monthsLabel : copy.calc.unitsLabel}
                  </span>
                  <span className="font-bold text-[var(--t-ink)] tabular-nums">{unitsOrMonths}</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={calcRole === 'renter' ? 12 : 30}
                  step={1}
                  value={unitsOrMonths}
                  onChange={(e) => setUnitsOrMonths(Number(e.target.value))}
                  className="w-full accent-[var(--t-accent)] cursor-pointer"
                />
              </div>
            </div>

            <div className="rounded-xl border border-[var(--t-border)] bg-[var(--t-canvas)] p-4 space-y-1.5">
              <div className="text-xs text-[var(--t-muted)]">
                {calcRole === 'renter' ? copy.calc.resultRenterLabel : copy.calc.resultLandlordLabel}
              </div>
              <div className="text-2xl sm:text-3xl font-extrabold text-[var(--t-accent)] tabular-nums">
                ${savings.usd.toLocaleString('en-US')}
              </div>
              <div className="text-xs text-[var(--t-muted)] tabular-nums">
                ≈ {(savings.vnd / 1_000_000).toFixed(1)} млн VND · {savings.percentLabel}
                {'hoursPerMonth' in savings && savings.hoursPerMonth
                  ? ` · +${savings.hoursPerMonth} ${copy.calc.hoursSuffix}`
                  : ''}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TWO AUDIENCES: RENTERS & LANDLORDS */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-b border-[var(--t-border)]">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--t-ink)] mb-8">
          <span className="text-[var(--t-accent)] mr-2 tabular-nums">{copy.secRolesNum}</span>
          {copy.secRolesTitle}
        </h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* For Renters */}
          {(focus === 'all' || focus === 'renters') && (
            <div
              className={`rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                focus === 'renters' ? 'lg:col-span-2' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--t-accent)]">
                  <KeyRound className="w-4 h-4 shrink-0" />
                  <span>{copy.renterCard.kicker}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--t-ink)]">
                  {copy.renterCard.title}
                </h3>
                <ul className="space-y-3 pt-1">
                  {copy.renterCard.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--t-muted)]">
                      <Check className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                      <span className="text-[var(--t-ink)]">{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--t-border)]">
                <button
                  type="button"
                  onClick={() => onJumpSection('section-booking')}
                  className="h-10 px-5 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-all hover:brightness-105 whitespace-nowrap"
                  style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
                >
                  <CalendarCheck2 className="w-4 h-4 shrink-0" />
                  <span>{copy.renterCard.ctaPrimary}</span>
                </button>
                <button
                  type="button"
                  onClick={onOpenCheckIn}
                  className="h-10 px-4 rounded-full border border-[var(--t-border)] bg-[var(--t-canvas)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <span>{copy.renterCard.ctaSecondary}</span>
                </button>
              </div>
            </div>
          )}

          {/* For Landlords */}
          {(focus === 'all' || focus === 'landlords') && (
            <div
              className={`rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 sm:p-8 flex flex-col justify-between gap-6 ${
                focus === 'landlords' ? 'lg:col-span-2' : ''
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[var(--t-accent)]">
                  <SlidersHorizontal className="w-4 h-4 shrink-0" />
                  <span>{copy.landlordCard.kicker}</span>
                </div>
                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--t-ink)]">
                  {copy.landlordCard.title}
                </h3>
                <ul className="space-y-3 pt-1">
                  {copy.landlordCard.points.map((pt) => (
                    <li key={pt} className="flex items-start gap-2.5 text-sm leading-relaxed text-[var(--t-muted)]">
                      <Check className="w-4 h-4 text-[var(--t-accent)] mt-0.5 shrink-0" />
                      <span className="text-[var(--t-ink)]">{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--t-border)]">
                <button
                  type="button"
                  onClick={() => onNavigate('org')}
                  className="h-10 px-5 rounded-full text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 cursor-pointer transition-all hover:brightness-105 whitespace-nowrap"
                  style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
                >
                  <Users className="w-4 h-4 shrink-0" />
                  <span>{copy.landlordCard.ctaPrimary}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="h-10 px-4 rounded-full border border-[var(--t-border)] bg-[var(--t-canvas)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Shield className="w-3.5 h-3.5 text-[var(--t-accent)] shrink-0" />
                  <span>{copy.landlordCard.ctaSecondary}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 6. AUTOMATED PIPELINE */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 border-b border-[var(--t-border)]">
        <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--t-ink)] mb-8">
          <span className="text-[var(--t-accent)] mr-2 tabular-nums">{copy.secFlowNum}</span>
          {copy.secFlowTitle}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {copy.flowSteps.map((step) => (
            <div
              key={step.num}
              className="rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-5 space-y-2.5"
            >
              <div className="text-xs font-bold text-[var(--t-accent)] tabular-nums">{step.num}</div>
              <h3 className="text-base font-bold text-[var(--t-ink)]">{step.title}</h3>
              <p className="text-sm leading-relaxed text-[var(--t-muted)]">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 7. BOTTOM CONVERSION / QUICK LAUNCH */}
      <section className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-14">
        <div className="rounded-2xl border border-[var(--t-border)] bg-[var(--t-surface)] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--t-ink)]">
              {copy.bottomTitle}
            </h2>
            <p className="text-sm text-[var(--t-muted)]">{copy.bottomSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('map')}
              className="h-11 px-6 rounded-full text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-all hover:brightness-105 whitespace-nowrap"
              style={{ background: 'var(--t-btn-bg)', color: 'var(--t-btn-ink)' }}
            >
              <Map className="w-4 h-4 shrink-0" />
              <span>{copy.ctaMap}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('org')}
              className="h-11 px-5 rounded-full border border-[var(--t-border)] bg-[var(--t-canvas)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <CreditCard className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
              <span>{copy.cabinets.crm.tab}</span>
            </button>

            <button
              type="button"
              onClick={onOpenChat}
              className="h-11 px-5 rounded-full border border-[var(--t-border)] bg-[var(--t-canvas)] hover:border-[var(--t-accent)] text-[var(--t-ink)] text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 text-[var(--t-accent)] shrink-0" />
              <span>{copy.bottomChat}</span>
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
