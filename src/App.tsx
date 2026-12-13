import { useCallback, useEffect, useState } from 'react';
import { AboutView } from './components/AboutView';
import { AdminDashboard } from './components/AdminDashboard';
import { BookingWizard } from './components/BookingWizard';
import { ContactView } from './components/ContactView';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HomeView } from './components/HomeView';
import { ManageBookingView } from './components/ManageBookingView';
import { PropertiesView } from './components/PropertiesView';
import { ServicesView } from './components/ServicesView';
import { WhatsAppWidget } from './components/WhatsAppWidget';
import type {
  AppointmentRecord,
  BootstrapData,
  PageRoute,
  PropertyItem,
} from './types/app';

const DEFAULT_BOOTSTRAP: BootstrapData = {
  settings: {
    id: 1,
    businessName: 'Home',
    isBrandNameVerified: false,
    category: 'Housing Development',
    address: 'VWVG+4WJ, Sirvallur Road, Devapandalam, Tamil Nadu 606402, India',
    phone: '',
    whatsappNumber: '',
    email: '',
    hoursSummary: 'To be confirmed',
    logoUrl: '',
    heroHeadline: 'Find Your Perfect Place to Build Your Future.',
    heroSubheadline:
      'Explore thoughtfully developed properties and discover opportunities that match your vision.',
    aboutIntro:
      'Based on Sirvallur Road in Devapandalam, Tamil Nadu, our housing development practice focuses on clear site orientation, practical residential layout planning, and guided on-site visits.',
    mission:
      'To guide prospective homeowners and plot buyers through every stage of property evaluation with clarity and reliable on-site support.',
    vision:
      'To build lasting residential neighbourhoods around Devapandalam rooted in thoughtful layout design and open communication.',
    developmentPhilosophy:
      'Every parcel and residence should be experienced firsthand through scheduled on-ground site visits.',
    teamNote:
      'Leadership and representative profiles will be published here once confirmed by the business owner.',
    demoModeEnabled: true,
  },
  businessHours: [],
  blockedDates: [],
  services: [],
  projects: [],
  properties: [],
  testimonials: [],
};

function getPageFromPathname(pathname: string): PageRoute {
  const clean = pathname.replace(/\/+$/, '') || '/';
  switch (clean) {
    case '/properties':
      return 'properties';
    case '/services':
      return 'services';
    case '/about':
      return 'about';
    case '/book':
      return 'book';
    case '/manage-booking':
      return 'manage-booking';
    case '/contact':
      return 'contact';
    case '/admin':
      return 'admin';
    default:
      return 'home';
  }
}

function getPathnameFromPage(page: PageRoute): string {
  return page === 'home' ? '/' : `/${page}`;
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>(() =>
    getPageFromPathname(window.location.pathname)
  );
  const [bootstrap, setBootstrap] = useState<BootstrapData>(DEFAULT_BOOTSTRAP);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string>('');
  const [mapsQuotaExceeded, setMapsQuotaExceeded] = useState<boolean>(false);

  const [selectedProperty, setSelectedProperty] = useState<PropertyItem | null>(null);
  const [bookingTypePrefill, setBookingTypePrefill] = useState<string>('Property Site Visit');
  const [bookingDatePrefill, setBookingDatePrefill] = useState<string>('');
  const [latestAppointment, setLatestAppointment] = useState<AppointmentRecord | null>(null);

  const fetchBootstrap = useCallback(async () => {
    try {
      const res = await fetch('/api/bootstrap');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load data');
      setBootstrap(data);
      setLoadError('');
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to connect to the booking service.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBootstrap();
  }, [fetchBootstrap]);

  useEffect(() => {
    const handleQuota = () => setMapsQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuota);
  }, []);

  useEffect(() => {
    const handlePop = () => {
      setCurrentPage(getPageFromPathname(window.location.pathname));
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, []);

  useEffect(() => {
    const name = bootstrap.settings.businessName || 'Home';
    const titles: Record<PageRoute, string> = {
      home: `${name} — Housing Development & Property Site Visit Booking`,
      properties: `Properties & Projects | ${name}`,
      services: `Development Services | ${name}`,
      about: `About Us | ${name}`,
      book: `Book a Site Visit | ${name}`,
      'manage-booking': `Manage Booking | ${name}`,
      contact: `Contact & Directions | ${name}`,
      admin: `Admin Dashboard | ${name}`,
    };
    document.title = titles[currentPage];
  }, [currentPage, bootstrap.settings.businessName]);

  const navigate = useCallback((page: PageRoute) => {
    setCurrentPage(page);
    const targetPath = getPathnameFromPage(page);
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleBookProperty = useCallback(
    (property: PropertyItem | null, type?: string, date?: string) => {
      setSelectedProperty(property);
      setBookingTypePrefill(type || 'Property Site Visit');
      setBookingDatePrefill(date || '');
      navigate('book');
    },
    [navigate]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#252525]">
      {mapsQuotaExceeded && (
        <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2.5 text-center text-xs text-amber-900 shadow-sm md:text-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-amber-950 underline hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}

      <Header
        currentPage={currentPage}
        onNavigate={navigate}
        settings={bootstrap.settings}
      />

      {loadError && (
        <div className="border-b border-[#DC2626]/20 bg-[#DC2626]/5 px-4 py-3 text-center text-xs text-[#DC2626]">
          {loadError}
        </div>
      )}

      <main className="flex-1">
        {loading && currentPage === 'home' && bootstrap.properties.length === 0 ? (
          <div className="mx-auto max-w-7xl px-4 py-20 text-center text-sm text-[#14243A]/70">
            Loading property developments and live schedule...
          </div>
        ) : (
          <>
            {currentPage === 'home' && (
              <HomeView
                settings={bootstrap.settings}
                properties={bootstrap.properties}
                services={bootstrap.services}
                testimonials={bootstrap.testimonials}
                mapsQuotaExceeded={mapsQuotaExceeded}
                onNavigate={navigate}
                onBookProperty={handleBookProperty}
              />
            )}
            {currentPage === 'properties' && (
              <PropertiesView
                properties={bootstrap.properties}
                demoModeEnabled={bootstrap.settings.demoModeEnabled}
                onBookProperty={(prop) => handleBookProperty(prop, 'Property Site Visit')}
              />
            )}
            {currentPage === 'services' && (
              <ServicesView
                services={bootstrap.services}
                onBookService={(type) => handleBookProperty(null, type)}
                onNavigate={navigate}
              />
            )}
            {currentPage === 'about' && (
              <AboutView settings={bootstrap.settings} onNavigate={navigate} />
            )}
            {currentPage === 'book' && (
              <BookingWizard
                properties={bootstrap.properties}
                businessHours={bootstrap.businessHours}
                blockedDates={bootstrap.blockedDates}
                settings={bootstrap.settings}
                preselectedPropertyId={selectedProperty?.id ?? null}
                preselectedType={bookingTypePrefill}
                preselectedDate={bookingDatePrefill}
                onBookingConfirmed={(appt) => setLatestAppointment(appt)}
                onNavigate={navigate}
              />
            )}
            {currentPage === 'manage-booking' && <ManageBookingView />}
            {currentPage === 'contact' && (
              <ContactView
                settings={bootstrap.settings}
                mapsQuotaExceeded={mapsQuotaExceeded}
              />
            )}
            {currentPage === 'admin' && (
              <AdminDashboard onSiteDataUpdated={fetchBootstrap} />
            )}
          </>
        )}
      </main>

      <Footer settings={bootstrap.settings} onNavigate={navigate} />

      <WhatsAppWidget
        settings={bootstrap.settings}
        selectedProperty={selectedProperty}
        latestAppointment={latestAppointment}
        onNavigate={navigate}
      />
    </div>
  );
}
