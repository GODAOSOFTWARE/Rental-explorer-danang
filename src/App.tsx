import { useMemo, useState } from 'react';
import { ResidenceStoreProvider, useResidenceStore } from '@/src/app/providers/ResidenceStore';
import { FirebaseAuthProvider, useFirebaseAuth } from '@/src/app/providers/FirebaseAuthProvider';
import { AccountProvider } from '@/src/app/providers/AccountProvider';
import { PlatformStoreProvider } from '@/src/app/providers/PlatformStore';
import { I18nProvider, useI18n } from '@/src/shared/lib/i18n';
import { CurrencyProvider } from '@/src/shared/lib/currency';
import { MusicProvider } from '@/src/app/providers/MusicProvider';
import { ThemeProvider } from '@/src/app/providers/ThemeProvider';
import { SnowOverlay } from '@/src/shared/ui/SnowOverlay';
import { LE_AM_178_BUILDING } from '@/src/entities/building/model/leAm178';
import type { ApartmentRecord } from '@/src/entities/apartment/model/types';
import { TopBar, type AppNavRoute } from '@/src/widgets/top-bar/TopBar';
import { HomePortalPage } from '@/src/pages/home-portal/HomePortalPage';
import { CapabilitiesPage, type CapabilitiesFocus } from '@/src/pages/capabilities/CapabilitiesPage';
import { DailyRentalPage } from '@/src/pages/daily-rental/DailyRentalPage';
import { DistrictTourPage } from '@/src/pages/district-tour/DistrictTourPage';
import { ProtocolDocsPage } from '@/src/pages/protocol/ProtocolDocsPage';
import { AccountPage } from '@/src/pages/account/AccountPage';
import { OrganizationCabinetPage } from '@/src/pages/organization/OrganizationCabinetPage';
import { AdminConsolePage } from '@/src/pages/admin/AdminConsolePage';
import { ExplorerPage } from '@/src/pages/explorer/ExplorerPage';
import type { ExplorerMapView } from '@/src/widgets/bottom-dock/BottomDock';
import { ResidenceOverviewPage } from '@/src/pages/overview/ResidenceOverviewPage';
import { OwnerDashboardPage } from '@/src/pages/owner-dashboard/OwnerDashboardPage';
import { ApartmentSheet } from '@/src/widgets/apartment-sheet/ApartmentSheet';
import { MediaTourModal } from '@/src/widgets/media-tour-modal/MediaTourModal';
import { SupportChatDrawer } from '@/src/widgets/support-chat/SupportChatDrawer';
import { FirstPersonTourModal } from '@/src/widgets/fps-tour/ui/FirstPersonTourModal';
import { CharacterCreatorModal } from '@/src/widgets/character-creator/CharacterCreatorModal';
import { GraphicsSettingsModal } from '@/src/widgets/graphics-modal/GraphicsSettingsModal';
import { CurrencyConverterModal } from '@/src/widgets/currency-converter/CurrencyConverterModal';
import { OnlineCheckInModal } from '@/src/widgets/online-checkin/OnlineCheckInModal';
import { AuthModal } from '@/src/widgets/auth-modal/AuthModal';
import {
  detectDeviceProfile,
  loadSavedGraphicsPreset,
  saveGraphicsPreset,
  type GraphicsPresetId,
} from '@/src/shared/lib/graphics/presets';
import { MEDIA_ASSETS } from '@/src/shared/config/media';

function ResidenceAppShell() {
  const { apartments } = useResidenceStore();
  const { myCharacter } = useFirebaseAuth();
  const { t } = useI18n();

  const deviceProfile = useMemo(() => detectDeviceProfile(), []);
  const [graphicsPreset, setGraphicsPreset] = useState<GraphicsPresetId>(() =>
    loadSavedGraphicsPreset(deviceProfile.recommendedPreset),
  );

  const [route, setRoute] = useState<AppNavRoute>('home');
  const [mapView, setMapView] = useState<ExplorerMapView>('satellite');
  const [selectedApartmentId, setSelectedApartmentId] = useState<string | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatAptCode, setChatAptCode] = useState<string | undefined>(undefined);
  const [tourOpen, setTourOpen] = useState(false);
  const [tourAptId, setTourAptId] = useState<string>(apartments[0]?.id ?? 'apt-201');
  const [charOpen, setCharOpen] = useState(false);
  const [gfxOpen, setGfxOpen] = useState(false);
  const [fxOpen, setFxOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [homeStickyHeader, setHomeStickyHeader] = useState(false);
  const [capabilitiesFocus, setCapabilitiesFocus] = useState<CapabilitiesFocus>('all');

  const [mediaModal, setMediaModal] = useState<{
    open: boolean;
    title: string;
    subtitle: string;
    photos: string[];
  }>({
    open: false,
    title: '',
    subtitle: '',
    photos: [],
  });

  const selectedApartment: ApartmentRecord | null = useMemo(
    () => (selectedApartmentId ? apartments.find((a) => a.id === selectedApartmentId) ?? null : null),
    [apartments, selectedApartmentId],
  );

  const handleNavigate = (next: AppNavRoute) => {
    setRoute(next);
    if (next !== 'home') {
      setHomeStickyHeader(false);
    }
    if (next === 'building') {
      setMapView('building');
    } else if (next === 'map') {
      setMapView('satellite');
    }
  };

  const handleOpenCapabilities = (focus: CapabilitiesFocus = 'all') => {
    setCapabilitiesFocus(focus);
    setHomeStickyHeader(false);
    setRoute('capabilities');
  };

  const handleJumpSection = (sectionId: string) => {
    const scrollNow = () => {
      const el = document.getElementById(sectionId);
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    if (route !== 'home') {
      setRoute('home');
      window.setTimeout(scrollNow, 80);
    } else {
      scrollNow();
    }
  };

  const handleChangeMapView = (view: ExplorerMapView) => {
    setMapView(view);
    setRoute(view === 'building' ? 'building' : 'map');
  };

  const handleSelectGraphics = (preset: GraphicsPresetId) => {
    setGraphicsPreset(preset);
    saveGraphicsPreset(preset);
  };

  const openBuildingTour = () => {
    setMediaModal({
      open: true,
      title: `${LE_AM_178_BUILDING.name} — ${t('explorer.address')}`,
      subtitle: LE_AM_178_BUILDING.district,
      photos: [
        MEDIA_ASSETS.exterior,
        MEDIA_ASSETS.facadeFront,
        MEDIA_ASSETS.roofDeck,
        MEDIA_ASSETS.studioRiver,
        MEDIA_ASSETS.oneBedGarden,
        MEDIA_ASSETS.twoBedCorner,
        MEDIA_ASSETS.penthouseSky,
      ],
    });
  };

  const openApartmentVideo = (apt: ApartmentRecord) => {
    setMediaModal({
      open: true,
      title: `${t('tour.unitLabel')} ${apt.code} (${apt.areaSqm} m²)`,
      subtitle: apt.videoSummary,
      photos: apt.photos,
    });
  };

  const openFpsTour = (aptId?: string) => {
    const id = aptId ?? selectedApartmentId ?? apartments[0]?.id;
    if (id) setTourAptId(id);
    setTourOpen(true);
  };

  const openChat = (apartmentCode?: string) => {
    setChatAptCode(apartmentCode);
    setChatOpen(true);
  };

  const avatarAppearance = useMemo(
    () =>
      myCharacter
        ? {
            skinTone: myCharacter.skinTone,
            hairColor: myCharacter.hairColor,
            outfitColor: myCharacter.outfitColor,
            hairStyle: myCharacter.hairStyle,
            accessory: myCharacter.accessory,
          }
        : undefined,
    [myCharacter],
  );

  return (
    <div className="theme-shell h-screen w-screen flex flex-col overflow-hidden bg-[var(--t-canvas)] text-[var(--t-ink)] transition-colors duration-200">
      <SnowOverlay />
      {route !== 'district-tour' &&
        route !== 'account' &&
        route !== 'org' &&
        route !== 'admin' &&
        route !== 'owner' &&
        !(route === 'map' && mapView === 'satellite') && (
          <TopBar
            activeRoute={route}
            collapsed={route === 'home' && homeStickyHeader}
            onNavigate={handleNavigate}
            onOpenCapabilities={handleOpenCapabilities}
            onOpenChat={() => openChat()}
            onOpenCheckIn={() => setCheckInOpen(true)}
            onOpenCurrency={() => setFxOpen(true)}
            onJumpSection={handleJumpSection}
          />
        )}

      {route === 'home' ? (
        <HomePortalPage
          onSelectApartment={(id) => setSelectedApartmentId(id)}
          onOpenSatelliteMap={() => handleNavigate('map')}
          onOpenBuilding3D={() => handleNavigate('building')}
          onOpenFpsTour={(aptId) => openFpsTour(aptId)}
          onOpenCheckIn={() => setCheckInOpen(true)}
          onOpenBuildingTour={openBuildingTour}
          onOpenChat={() => openChat()}
          onOpenOwner={() => handleNavigate('org')}
          onOpenCurrency={() => setFxOpen(true)}
          onOpenDistrictTour={() => handleNavigate('district-tour')}
          onNavigate={handleNavigate}
          onOpenCapabilities={handleOpenCapabilities}
          onJumpSection={handleJumpSection}
          onStickyHeaderChange={setHomeStickyHeader}
        />
      ) : route === 'capabilities' ? (
        <CapabilitiesPage
          key={capabilitiesFocus}
          initialFocus={capabilitiesFocus}
          onNavigate={handleNavigate}
          onJumpSection={handleJumpSection}
          onOpenCheckIn={() => setCheckInOpen(true)}
          onOpenChat={() => openChat()}
        />
      ) : route === 'district-tour' ? (
        <DistrictTourPage
          graphicsPreset={graphicsPreset}
          onSelectGraphicsPreset={handleSelectGraphics}
          onBackHome={() => handleNavigate('home')}
          onOpenSatelliteMap={() => handleNavigate('map')}
          onOpenBuilding3D={() => handleNavigate('building')}
          onOpenGraphics={() => setGfxOpen(true)}
        />
      ) : route === 'daily' ? (
        <DailyRentalPage
          onSelectApartment={(id) => setSelectedApartmentId(id)}
          onOpenFpsTour={(aptId) => openFpsTour(aptId)}
          onOpenCheckIn={() => setCheckInOpen(true)}
          onOpenCurrency={() => setFxOpen(true)}
          onBackHome={() => handleNavigate('home')}
        />
      ) : route === 'protocol' ? (
        <ProtocolDocsPage onBackHome={() => handleNavigate('home')} />
      ) : route === 'map' || route === 'building' ? (
        <ExplorerPage
          mapView={mapView}
          onChangeMapView={handleChangeMapView}
          graphicsPreset={graphicsPreset}
          selectedApartmentId={selectedApartmentId}
          onSelectApartment={(id) => setSelectedApartmentId(id)}
          onOpenBuildingTour={openBuildingTour}
          onOpenChat={openChat}
          onOpenFpsTour={() => openFpsTour()}
          onOpenCharacter={() => setCharOpen(true)}
          onOpenGraphics={() => setGfxOpen(true)}
          onOpenCurrency={() => setFxOpen(true)}
          onOpenDistrictTour={() => handleNavigate('district-tour')}
          onBackHome={() => handleNavigate('home')}
        />
      ) : route === 'account' ? (
        <AccountPage
          onSelectApartment={(id) => setSelectedApartmentId(id)}
          onOpenFpsTour={(aptId) => openFpsTour(aptId)}
          onOpenCheckIn={() => setCheckInOpen(true)}
          onOpenCharacter={() => setCharOpen(true)}
          onOpenChat={() => openChat()}
          onBrowseCatalog={() => handleJumpSection('section-booking')}
          onOpenOrg={() => handleNavigate('org')}
          onBackHome={() => handleNavigate('home')}
        />
      ) : route === 'org' ? (
        <OrganizationCabinetPage
          onBackHome={() => handleNavigate('home')}
          onOpenAccount={() => handleNavigate('account')}
        />
      ) : route === 'admin' ? (
        <AdminConsolePage onBackHome={() => handleNavigate('home')} />
      ) : route === 'overview' ? (
        <ResidenceOverviewPage
          onSelectApartment={(id) => setSelectedApartmentId(id)}
          onGoTo3D={() => handleNavigate('building')}
          onOpenBuildingTour={openBuildingTour}
          onOpenChat={() => openChat()}
        />
      ) : (
        <OwnerDashboardPage onBackHome={() => handleNavigate('home')} />
      )}

      <ApartmentSheet
        apartment={selectedApartment}
        onClose={() => setSelectedApartmentId(null)}
        onOpenChat={(code) => openChat(code)}
        onOpenVideo={openApartmentVideo}
        onOpenFpsTour={(id) => openFpsTour(id)}
      />

      <MediaTourModal
        open={mediaModal.open}
        title={mediaModal.title}
        subtitle={mediaModal.subtitle}
        photos={mediaModal.photos}
        onClose={() => setMediaModal((prev) => ({ ...prev, open: false }))}
      />

      <SupportChatDrawer
        open={chatOpen}
        defaultApartmentCode={chatAptCode}
        onClose={() => setChatOpen(false)}
      />

      <FirstPersonTourModal
        open={tourOpen}
        apartments={apartments}
        activeApartmentId={tourAptId}
        graphicsPreset={graphicsPreset}
        avatarAppearance={avatarAppearance}
        onChangeApartment={setTourAptId}
        onClose={() => setTourOpen(false)}
      />

      <CharacterCreatorModal
        open={charOpen}
        apartments={apartments}
        onClose={() => setCharOpen(false)}
      />

      <GraphicsSettingsModal
        open={gfxOpen}
        preset={graphicsPreset}
        deviceProfile={deviceProfile}
        onSelectPreset={handleSelectGraphics}
        onClose={() => setGfxOpen(false)}
      />

      <CurrencyConverterModal
        open={fxOpen}
        onClose={() => setFxOpen(false)}
      />

      <OnlineCheckInModal
        open={checkInOpen}
        onClose={() => setCheckInOpen(false)}
      />

      <AuthModal onSuccess={() => handleNavigate('account')} />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <I18nProvider>
        <CurrencyProvider>
          <MusicProvider>
            <FirebaseAuthProvider>
              <AccountProvider>
                <PlatformStoreProvider>
                  <ResidenceStoreProvider>
                    <ResidenceAppShell />
                  </ResidenceStoreProvider>
                </PlatformStoreProvider>
              </AccountProvider>
            </FirebaseAuthProvider>
          </MusicProvider>
        </CurrencyProvider>
      </I18nProvider>
    </ThemeProvider>
  );
}
