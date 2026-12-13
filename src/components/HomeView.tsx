import { useState } from 'react';
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  MapPin,
  Navigation,
} from 'lucide-react';
import { DIRECTIONS_URL, LocationMap } from './LocationMap';
import { PropertyImage } from './PropertyImage';
import type {
  PageRoute,
  PropertyItem,
  ServiceItem,
  SiteSettings,
  TestimonialItem,
} from '../types/app';

interface HomeViewProps {
  settings: SiteSettings;
  properties: PropertyItem[];
  services: ServiceItem[];
  testimonials: TestimonialItem[];
  mapsQuotaExceeded: boolean;
  onNavigate: (page: PageRoute) => void;
  onBookProperty: (property: PropertyItem | null, type?: string, date?: string) => void;
}

const FAQS = [
  {
    q: 'How do I schedule a property site visit in Devapandalam?',
    a: 'Select "Book a Site Visit", choose your preferred appointment type and property listing, pick an open date and time slot, and submit your contact details. A unique booking reference code is issued immediately once the server saves your slot.',
  },
  {
    q: 'Can I reschedule or cancel my confirmed appointment later?',
    a: 'Yes. Visit the "Manage Visit" page, enter your booking reference code and registered mobile number, and select a new open time slot or cancel your reservation at any time.',
  },
  {
    q: 'Why do some listings or pricing details say "To be confirmed"?',
    a: 'We never display unverified prices, fictional RERA/approval credentials, or estimated dimensions. Verified pricing and plot measurements are published directly by the business owner as projects are confirmed.',
  },
  {
    q: 'Where is the development office and site located?',
    a: 'The verified location is VWVG+4WJ, Sirvallur Road, Devapandalam, Tamil Nadu 606402, India. You can preview the interactive Google Map and open turn-by-turn directions in the Location section below.',
  },
];

function getTodayStr(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
}

export function HomeView({
  settings,
  properties,
  services,
  testimonials,
  mapsQuotaExceeded,
  onNavigate,
  onBookProperty,
}: HomeViewProps) {
  const [quickType, setQuickType] = useState('Property Site Visit');
  const [quickDate, setQuickDate] = useState(getTodayStr());
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const [enqName, setEnqName] = useState('');
  const [enqMobile, setEnqMobile] = useState('');
  const [enqEmail, setEnqEmail] = useState('');
  const [enqMessage, setEnqMessage] = useState('');
  const [enqSubmitting, setEnqSubmitting] = useState(false);
  const [enqSuccess, setEnqSuccess] = useState('');
  const [enqError, setEnqError] = useState('');

  const featuredProperties = properties.slice(0, 3);

  const handleQuickEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setEnqError('');
    setEnqSuccess('');
    setEnqSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: enqName.trim(),
          mobile: enqMobile.trim(),
          email: enqEmail.trim(),
          subject: 'General Homepage Enquiry',
          message: enqMessage.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit enquiry.');
      setEnqSuccess(`Thank you. Your enquiry reference is ${data.enquiry.referenceCode}.`);
      setEnqName('');
      setEnqMobile('');
      setEnqEmail('');
      setEnqMessage('');
    } catch (err) {
      setEnqError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setEnqSubmitting(false);
    }
  };

  return (
    <div>
      {/* 1. Hero Section */}
      <section className="relative overflow-hidden bg-[#14243A] text-[#FFFFFF]">
        <div className="absolute inset-0">
          <PropertyImage
            src="/src/assets/images/hero_estate_architecture_1797144993291.jpg"
            alt="Contemporary residential housing development enclave at golden hour"
            priority
            className="h-full w-full object-cover opacity-60"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#14243A]/95 via-[#14243A]/75 to-[#14243A]/35" />
        </div>

        <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 lg:py-28">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#C5A46D]">
              {settings.category} · Devapandalam, Tamil Nadu
            </p>
            <h1 className="mt-4 font-serif text-4xl font-semibold leading-tight text-[#FFFFFF] sm:text-5xl lg:text-6xl">
              {settings.heroHeadline}
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#F7F5F0]/85 sm:text-lg">
              {settings.heroSubheadline}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={() => onBookProperty(null, 'Property Site Visit')}
                className="inline-flex cursor-pointer items-center gap-2.5 bg-[#C5A46D] px-7 py-3.5 text-sm font-semibold text-[#14243A] transition-colors hover:bg-[#d5b784]"
              >
                <Calendar className="h-4 w-4" />
                Book a Site Visit
              </button>
              <button
                type="button"
                onClick={() => onNavigate('properties')}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#F7F5F0]/40 px-7 py-3.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:border-[#C5A46D] hover:bg-[#FFFFFF]/5"
              >
                Explore Properties
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-8 flex items-center gap-2 text-xs text-[#F7F5F0]/75">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C5A46D]" />
              <span>{settings.address}</span>
            </p>
          </div>
        </div>
      </section>

      {/* Quick Booking Strip */}
      <section className="border-b border-[#14243A]/10 bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Visit Purpose</span>
                <select
                  value={quickType}
                  onChange={(e) => setQuickType(e.target.value)}
                  className="mt-1.5 w-full border border-[#14243A]/20 bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm text-[#14243A]"
                >
                  <option value="Property Site Visit">Property Site Visit</option>
                  <option value="Property Consultation">Property Consultation</option>
                  <option value="General Enquiry">General Enquiry</option>
                </select>
              </label>
            </div>
            <div className="sm:col-span-4">
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Preferred Date</span>
                <input
                  type="date"
                  min={getTodayStr()}
                  value={quickDate}
                  onChange={(e) => setQuickDate(e.target.value)}
                  className="mt-1.5 w-full border border-[#14243A]/20 bg-[#F7F5F0]/50 px-3.5 py-2.5 text-sm text-[#14243A] tabular-nums"
                />
              </label>
            </div>
            <div className="sm:col-span-4">
              <button
                type="button"
                onClick={() => onBookProperty(null, quickType, quickDate)}
                className="flex w-full cursor-pointer items-center justify-center gap-2 bg-[#14243A] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1e3554]"
              >
                Check Available Time Slots
                <ArrowRight className="h-4 w-4 text-[#C5A46D]" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. Featured Property Projects */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="flex flex-col justify-between gap-4 border-b border-[#14243A]/10 pb-6 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
              Featured Developments
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
              Curated Residential Opportunities
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('properties')}
            className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-[#14243A] underline-offset-4 hover:underline"
          >
            View All Properties
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {featuredProperties.length === 0 ? (
          <div className="mt-10 border border-[#14243A]/12 bg-[#FFFFFF] p-10 text-center">
            <p className="font-serif text-xl text-[#14243A]">
              New Project Listings Coming Soon
            </p>
            <p className="mt-2 text-sm text-[#252525]/70">
              Schedule a property consultation to learn about upcoming residential developments in Devapandalam.
            </p>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
            {featuredProperties.map((prop) => (
              <article
                key={prop.id}
                className="flex flex-col border border-[#14243A]/12 bg-[#FFFFFF] transition-colors hover:border-[#C5A46D]"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-[#14243A]/5">
                  <PropertyImage src={prop.imageUrl} alt={prop.title} title={prop.title} />
                </div>
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#252525]/65">
                    <span>{prop.propertyType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-[#14243A]">{prop.availabilityStatus}</span>
                    {prop.isDemo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="font-medium text-[#926c2d]">Sample Preview</span>
                      </>
                    )}
                  </div>
                  <h3 className="mt-2 font-serif text-xl font-semibold text-[#14243A]">
                    {prop.title}
                  </h3>
                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#252525]/75">
                    {prop.description}
                  </p>
                  <div className="mt-5 flex items-center justify-between border-t border-[#14243A]/10 pt-4 text-xs">
                    <span className="text-[#252525]/70 tabular-nums">
                      {prop.priceDisplay || 'Price to be confirmed'}
                    </span>
                    <button
                      type="button"
                      onClick={() => onBookProperty(prop, 'Property Site Visit')}
                      className="cursor-pointer font-semibold text-[#14243A] underline-offset-4 hover:underline"
                    >
                      Schedule Visit
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      {/* 3. Company Introduction */}
      <section className="border-y border-[#14243A]/10 bg-[#FFFFFF]">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-4 py-16 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-24">
          <div className="lg:col-span-6">
            <div className="h-full min-h-[300px] overflow-hidden bg-[#14243A]/5">
              <PropertyImage
                src="/src/assets/images/architectural_materials_studio_1797144994708.jpg"
                alt="Architectural site planning drawings and natural limestone samples"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
          <div className="flex flex-col justify-center lg:col-span-6 lg:pl-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
              About Our Practice
            </p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
              Grounded Planning &amp; Transparent Site Guidance
            </h2>
            <p className="mt-5 text-base leading-relaxed text-[#252525]/80">
              {settings.aboutIntro}
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#252525]/75">
              {settings.developmentPhilosophy}
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="cursor-pointer border border-[#14243A] px-6 py-3 text-sm font-medium text-[#14243A] transition-colors hover:bg-[#14243A] hover:text-[#FFFFFF]"
              >
                Read Our Story &amp; Values
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Property Development Services */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Services
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
            How We Assist Every Buyer &amp; Landowner
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#252525]/75">
            Structured consultation and on-ground assistance tailored to residential plot buyers and families evaluating housing developments.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {services.map((srv, idx) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between border border-[#14243A]/12 bg-[#FFFFFF] p-7"
            >
              <div>
                <p className="font-mono text-xs font-semibold text-[#C5A46D] tabular-nums">
                  {String(idx + 1).padStart(2, '0')}.
                </p>
                <h3 className="mt-3 font-serif text-xl font-semibold text-[#14243A]">
                  {srv.title}
                </h3>
                <p className="mt-3 text-sm leading-relaxed text-[#252525]/75">
                  {srv.description}
                </p>
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-[#14243A]/10 pt-4 text-xs">
                <span className="text-[#252525]/60">
                  {srv.isConfirmed ? 'Confirmed Offering' : 'Owner Confirmation Pending'}
                </span>
                <button
                  type="button"
                  onClick={() => onBookProperty(null, 'Property Consultation')}
                  className="cursor-pointer font-semibold text-[#14243A] hover:underline"
                >
                  Consult
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Why Choose Us */}
      <section className="bg-[#14243A] text-[#F7F5F0]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
              Standards of Practice
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#FFFFFF] sm:text-4xl">
              Built Around Clarity &amp; Firsthand Verification
            </h2>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'Verified Local Presence',
                body: 'Rooted on Sirvallur Road in Devapandalam, making on-ground site visits straightforward and accessible.',
              },
              {
                title: 'Dedicated Appointment Slots',
                body: 'Real-time scheduling avoids overlapping visits so each visitor receives undivided attention on-site.',
              },
              {
                title: 'No Unverified Claims',
                body: 'Specifications, pricing, and approvals are shared only once verified by the developer—never estimated.',
              },
              {
                title: 'Flexible Rescheduling',
                body: 'Update or cancel your scheduled site visit anytime online using your booking reference code.',
              },
            ].map((item) => (
              <div key={item.title} className="border-t border-[#C5A46D]/40 pt-5">
                <h3 className="font-serif text-xl font-semibold text-[#FFFFFF]">{item.title}</h3>
                <p className="mt-3 text-sm leading-relaxed text-[#F7F5F0]/75">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. Location & Accessibility Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-5">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                Location &amp; Accessibility
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
                Visit Us in Devapandalam, Tamil Nadu
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#252525]/80">
                Situated along Sirvallur Road in Devapandalam (606402), our location offers peaceful residential surroundings with direct road connectivity for scheduled site tours.
              </p>

              <div className="mt-6 border border-[#14243A]/15 bg-[#FFFFFF] p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#252525]/60">
                  Verified Google Maps Address
                </p>
                <p className="mt-2 text-sm font-medium text-[#14243A]">{settings.address}</p>
                <p className="mt-3 text-xs text-[#252525]/70">
                  Business Hours: {settings.hoursSummary || 'To be confirmed'}
                </p>
                <div className="mt-5 flex flex-wrap gap-3">
                  <a
                    href={DIRECTIONS_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-[#14243A] px-5 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
                  >
                    <Navigation className="h-3.5 w-3.5 text-[#C5A46D]" />
                    Get Directions
                  </a>
                  <button
                    type="button"
                    onClick={() => onBookProperty(null, 'Property Site Visit')}
                    className="cursor-pointer border border-[#14243A]/20 px-5 py-2.5 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
                  >
                    Book Site Visit
                  </button>
                </div>
              </div>
            </div>

            <div className="mt-6 aspect-[16/9] overflow-hidden border border-[#14243A]/10">
              <PropertyImage
                src="/src/assets/images/devapandalam_approach_road_1797144996854.jpg"
                alt="Scenic palm-lined approach road in Devapandalam, Tamil Nadu"
              />
            </div>
          </div>

          <div className="lg:col-span-7">
            <LocationMap
              businessName={settings.businessName || 'Home'}
              address={settings.address}
              quotaExceeded={mapsQuotaExceeded}
            />
          </div>
        </div>
      </section>

      {/* 7. Verified Customer Testimonials */}
      <section className="border-y border-[#14243A]/10 bg-[#FFFFFF]">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Client Perspectives
          </p>
          <h2 className="mt-2 font-serif text-3xl font-semibold text-[#14243A]">
            Verified Customer Testimonials
          </h2>

          {testimonials.length === 0 ? (
            <div className="mt-8 border border-[#14243A]/12 bg-[#F7F5F0] p-8">
              <p className="font-serif text-lg text-[#14243A]">
                Verified Client Reviews Pending Publication
              </p>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#252525]/75">
                We only publish authentic, owner-verified client testimonials. Verified feedback from site visitors and property owners will appear here once approved in the Admin Dashboard.
              </p>
            </div>
          ) : (
            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {testimonials.map((t) => (
                <blockquote
                  key={t.id}
                  className="flex flex-col justify-between border border-[#14243A]/12 bg-[#F7F5F0]/50 p-6"
                >
                  <p className="text-sm leading-relaxed text-[#252525]">“{t.quote}”</p>
                  <footer className="mt-5 border-t border-[#14243A]/10 pt-3 text-xs">
                    <p className="font-semibold text-[#14243A]">{t.authorName}</p>
                    <p className="text-[#252525]/65">
                      {t.roleOrLocation}
                      {t.projectReference ? ` · ${t.projectReference}` : ''}
                    </p>
                  </footer>
                </blockquote>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* 8. FAQ & Direct Contact Section */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
              Questions &amp; Answers
            </p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-[#14243A]">
              Frequently Asked Questions
            </h2>
            <div className="mt-8 divide-y divide-[#14243A]/12 border-y border-[#14243A]/12">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q} className="py-4">
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex w-full cursor-pointer items-center justify-between gap-4 text-left"
                    >
                      <span className="font-serif text-lg font-medium text-[#14243A]">
                        {item.q}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-[#C5A46D] transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm leading-relaxed text-[#252525]/80">{item.a}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="border border-[#14243A]/15 bg-[#FFFFFF] p-6 sm:p-8">
              <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
                Contact &amp; Enquiry
              </p>
              <h2 className="mt-2 font-serif text-2xl font-semibold text-[#14243A]">
                Send Us a Property Enquiry
              </h2>
              <p className="mt-2 text-sm text-[#252525]/75">
                Prefer a written response before visiting? Share your question below.
              </p>

              <form onSubmit={handleQuickEnquiry} className="mt-6 space-y-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={enqName}
                    onChange={(e) => setEnqName(e.target.value)}
                    placeholder="Your name"
                    className="mt-1 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm"
                  />
                </label>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14243A]">Mobile Number *</span>
                    <input
                      type="tel"
                      required
                      value={enqMobile}
                      onChange={(e) => setEnqMobile(e.target.value)}
                      placeholder="+91"
                      className="mt-1 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#14243A]">Email (Optional)</span>
                    <input
                      type="email"
                      value={enqEmail}
                      onChange={(e) => setEnqEmail(e.target.value)}
                      placeholder="name@example.com"
                      className="mt-1 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm"
                    />
                  </label>
                </div>

                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Message *</span>
                  <textarea
                    rows={3}
                    required
                    value={enqMessage}
                    onChange={(e) => setEnqMessage(e.target.value)}
                    placeholder="Tell us what kind of plot or housing opportunity you are exploring..."
                    className="mt-1 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm"
                  />
                </label>

                {enqError && <p className="text-xs text-[#DC2626]">{enqError}</p>}
                {enqSuccess && (
                  <div className="flex items-center gap-2 border border-[#16A34A]/30 bg-[#16A34A]/5 p-3 text-xs text-[#14243A]">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                    <span>{enqSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={enqSubmitting}
                  className="w-full cursor-pointer bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1e3554] disabled:opacity-60"
                >
                  {enqSubmitting ? 'Sending Enquiry...' : 'Submit Property Enquiry'}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
