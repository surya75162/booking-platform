import { useMemo, useState } from 'react';
import { Calendar, CheckCircle2, MapPin, Search, X } from 'lucide-react';
import { PropertyImage } from './PropertyImage';
import type { PropertyItem } from '../types/app';

interface PropertiesViewProps {
  properties: PropertyItem[];
  demoModeEnabled: boolean;
  onBookProperty: (property: PropertyItem) => void;
}

export function PropertiesView({
  properties,
  demoModeEnabled,
  onBookProperty,
}: PropertiesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [enquiryProperty, setEnquiryProperty] = useState<PropertyItem | null>(null);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [enquirySuccess, setEnquirySuccess] = useState('');
  const [enquiryError, setEnquiryError] = useState('');

  const propertyTypes = useMemo(() => {
    const set = new Set<string>(['All']);
    properties.forEach((p) => set.add(p.propertyType));
    return Array.from(set);
  }, [properties]);

  const filtered = useMemo(() => {
    return properties.filter((p) => {
      if (typeFilter !== 'All' && p.propertyType !== typeFilter) return false;
      if (statusFilter !== 'All' && p.availabilityStatus !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${p.title} ${p.projectName} ${p.location} ${p.propertyType} ${p.description}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, typeFilter, statusFilter, searchQuery]);

  const handleEnquirySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!enquiryProperty) return;
    setEnquiryError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyId: enquiryProperty.id,
          fullName: fullName.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          subject: `Enquiry regarding ${enquiryProperty.title}`,
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit enquiry.');
      setEnquirySuccess(`Enquiry saved (Reference: ${data.enquiry.referenceCode}).`);
      setFullName('');
      setMobile('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setEnquiryError(err instanceof Error ? err.message : 'Submission failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#14243A]/10 pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
          Property Portfolio
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
          Properties &amp; Residential Developments
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#252525]/75">
          Explore available residential plots and housing concepts in and around Devapandalam, Tamil Nadu. Schedule an on-site visit or request verified specifications directly.
        </p>

        {demoModeEnabled && properties.some((p) => p.isDemo) && (
          <div className="mt-5 border border-[#C5A46D]/40 bg-[#FFFFFF] px-4 py-3 text-xs leading-relaxed text-[#252525]/80">
            <strong className="text-[#14243A]">Sample Preview Listings Active:</strong> Entries labeled{' '}
            <em>Sample Preview</em> demonstrate layout presentation and appointment booking until the business owner publishes confirmed project listings and prices.
          </div>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="mt-8 grid grid-cols-1 gap-4 border border-[#14243A]/10 bg-[#FFFFFF] p-4 sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#252525]/45" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by project name, location, or type..."
            className="w-full border border-[#14243A]/15 py-2.5 pl-9 pr-3 text-sm text-[#252525]"
          />
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by property type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="w-full border border-[#14243A]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#252525]"
          >
            {propertyTypes.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Property Types' : t}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-3">
          <select
            aria-label="Filter by availability status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full border border-[#14243A]/15 bg-[#FFFFFF] px-3 py-2.5 text-sm text-[#252525]"
          >
            <option value="All">All Availability</option>
            <option value="Available">Available</option>
            <option value="Upcoming">Upcoming</option>
            <option value="Reserved">Reserved</option>
            <option value="Sold">Sold</option>
          </select>
        </div>
      </div>

      {/* Listings Grid */}
      {filtered.length === 0 ? (
        <div className="mt-10 border border-[#14243A]/12 bg-[#FFFFFF] p-12 text-center">
          <p className="font-serif text-xl text-[#14243A]">No matching property listings</p>
          <p className="mt-2 text-sm text-[#252525]/70">
            Adjust your filters or book a general consultation to discuss upcoming residential opportunities.
          </p>
        </div>
      ) : (
        <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((prop) => (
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

                <h2 className="mt-2 font-serif text-xl font-semibold text-[#14243A]">
                  {prop.title}
                </h2>
                <p className="mt-1 flex items-center gap-1.5 text-xs text-[#252525]/70">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-[#C5A46D]" />
                  <span>{prop.location}</span>
                </p>

                <p className="mt-4 flex-1 text-sm leading-relaxed text-[#252525]/80">
                  {prop.description}
                </p>

                <dl className="mt-5 grid grid-cols-2 gap-3 border-t border-[#14243A]/10 pt-4 text-xs">
                  <div>
                    <dt className="text-[#252525]/60">Plot / Property Size</dt>
                    <dd className="mt-0.5 font-medium text-[#14243A] tabular-nums">
                      {prop.sizeLabel}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#252525]/60">Pricing</dt>
                    <dd className="mt-0.5 font-medium text-[#14243A] tabular-nums">
                      {prop.priceDisplay || 'To be confirmed'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setEnquiryProperty(prop);
                      setEnquirySuccess('');
                      setEnquiryError('');
                    }}
                    className="cursor-pointer border border-[#14243A]/20 px-3 py-2.5 text-xs font-medium text-[#14243A] transition-colors hover:bg-[#F7F5F0]"
                  >
                    Enquire Now
                  </button>
                  <button
                    type="button"
                    onClick={() => onBookProperty(prop)}
                    className="inline-flex cursor-pointer items-center justify-center gap-1.5 bg-[#14243A] px-3 py-2.5 text-xs font-medium text-[#FFFFFF] transition-colors hover:bg-[#1e3554]"
                  >
                    <Calendar className="h-3.5 w-3.5 text-[#C5A46D]" />
                    Site Visit
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Enquiry Modal */}
      {enquiryProperty && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#14243A]/60 p-4"
        >
          <div className="w-full max-w-lg border border-[#14243A]/20 bg-[#FFFFFF] p-6 sm:p-8">
            <div className="flex items-start justify-between gap-4 border-b border-[#14243A]/10 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#C5A46D]">
                  Property Enquiry
                </p>
                <h2 className="mt-1 font-serif text-xl font-semibold text-[#14243A]">
                  {enquiryProperty.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryProperty(null)}
                aria-label="Close enquiry modal"
                className="cursor-pointer p-1 text-[#252525]/70 hover:text-[#14243A]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {enquirySuccess ? (
              <div className="mt-6 space-y-4">
                <div className="flex items-center gap-2 border border-[#16A34A]/30 bg-[#16A34A]/5 p-4 text-sm text-[#14243A]">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#16A34A]" />
                  <span>{enquirySuccess}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setEnquiryProperty(null)}
                  className="w-full cursor-pointer bg-[#14243A] px-5 py-2.5 text-sm font-medium text-[#FFFFFF]"
                >
                  Close
                </button>
              </div>
            ) : (
              <form onSubmit={handleEnquirySubmit} className="mt-5 space-y-4">
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Full Name *</span>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                  />
                </label>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <label className="block">
                    <span className="text-xs font-medium text-[#14243A]">Mobile Number *</span>
                    <input
                      type="tel"
                      required
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm tabular-nums"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs font-medium text-[#14243A]">Email (Optional)</span>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                    />
                  </label>
                </div>
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Questions / Requirements *</span>
                  <textarea
                    rows={3}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Ask about plot dimensions, availability, or documentation..."
                    className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                  />
                </label>
                {enquiryError && <p className="text-xs text-[#DC2626]">{enquiryError}</p>}
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEnquiryProperty(null)}
                    className="cursor-pointer border border-[#14243A]/20 px-4 py-2 text-xs font-medium text-[#14243A]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="cursor-pointer bg-[#14243A] px-5 py-2 text-xs font-medium text-[#FFFFFF]"
                  >
                    {submitting ? 'Submitting...' : 'Submit Enquiry'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
