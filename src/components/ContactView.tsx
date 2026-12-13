import { useState } from 'react';
import { CheckCircle2, Clock, Mail, MapPin, Navigation, Phone } from 'lucide-react';
import { DIRECTIONS_URL, LocationMap } from './LocationMap';
import type { SiteSettings } from '../types/app';

interface ContactViewProps {
  settings: SiteSettings;
  mapsQuotaExceeded: boolean;
}

export function ContactView({ settings, mapsQuotaExceeded }: ContactViewProps) {
  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('Property Enquiry');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          mobile: mobile.trim(),
          email: email.trim(),
          subject: subject.trim(),
          message: message.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to submit enquiry.');
      setSuccess(`Enquiry submitted successfully. Reference code: ${data.enquiry.referenceCode}`);
      setFullName('');
      setMobile('');
      setEmail('');
      setMessage('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#14243A]/10 pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
          Contact &amp; Directions
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-5xl">
          Connect With Our Devapandalam Office
        </h1>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6">
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Business Details
            </h2>
            <dl className="mt-5 space-y-4 text-sm">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
                <div>
                  <dt className="text-xs text-[#252525]/60">Verified Address</dt>
                  <dd className="mt-0.5 font-medium text-[#14243A]">{settings.address}</dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
                <div>
                  <dt className="text-xs text-[#252525]/60">Telephone</dt>
                  <dd className="mt-0.5 text-[#14243A] tabular-nums">
                    {settings.phone || 'To be confirmed by business owner'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
                <div>
                  <dt className="text-xs text-[#252525]/60">Email</dt>
                  <dd className="mt-0.5 text-[#14243A]">
                    {settings.email || 'To be confirmed by business owner'}
                  </dd>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
                <div>
                  <dt className="text-xs text-[#252525]/60">Business Hours</dt>
                  <dd className="mt-0.5 text-[#14243A]">
                    {settings.hoursSummary || 'To be confirmed'}
                  </dd>
                </div>
              </div>
            </dl>
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 bg-[#14243A] px-5 py-2.5 text-xs font-medium text-[#FFFFFF]"
            >
              <Navigation className="h-3.5 w-3.5 text-[#C5A46D]" />
              Directions on Google Maps
            </a>
          </div>

          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6">
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">Submit an Enquiry</h2>
            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
                <span className="text-xs font-medium text-[#14243A]">Subject</span>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Message *</span>
                <textarea
                  rows={3}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              {error && <p className="text-xs text-[#DC2626]">{error}</p>}
              {success && (
                <div className="flex items-center gap-2 border border-[#16A34A]/30 bg-[#16A34A]/5 p-3 text-xs text-[#14243A]">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
                  <span>{success}</span>
                </div>
              )}
              <button
                type="submit"
                disabled={submitting}
                className="w-full cursor-pointer bg-[#14243A] px-5 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
              >
                {submitting ? 'Sending...' : 'Send Enquiry'}
              </button>
            </form>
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
    </div>
  );
}
