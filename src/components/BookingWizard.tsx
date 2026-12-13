import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  Printer,
  Users,
} from 'lucide-react';
import { DIRECTIONS_URL } from './LocationMap';
import type {
  AppointmentRecord,
  BlockedDate,
  BusinessHour,
  PageRoute,
  PropertyItem,
  SiteSettings,
  SlotsResponse,
} from '../types/app';

interface BookingWizardProps {
  properties: PropertyItem[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: SiteSettings;
  preselectedPropertyId: number | null;
  preselectedType?: string;
  preselectedDate?: string;
  onBookingConfirmed: (appointment: AppointmentRecord) => void;
  onNavigate: (page: PageRoute) => void;
}

const APPOINTMENT_TYPES = [
  {
    id: 'Property Site Visit',
    title: 'Property Site Visit',
    description:
      'On-ground inspection at our Sirvallur Road, Devapandalam location with dedicated time to walk the site.',
  },
  {
    id: 'Property Consultation',
    title: 'Property Consultation',
    description:
      'Structured discussion covering plot options, layout orientation, timelines, and documentation requirements.',
  },
  {
    id: 'General Enquiry',
    title: 'General Enquiry',
    description:
      'Introductory meeting to explore upcoming housing development opportunities and share your preferences.',
  },
];

function getLocalTodayYYYYMMDD(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getNext14Days(): { dateStr: string; dayLabel: string; numLabel: string; monthLabel: string; dayOfWeek: number }[] {
  const list = [];
  const base = new Date();
  for (let i = 0; i < 14; i++) {
    const dt = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    list.push({
      dateStr: `${y}-${m}-${d}`,
      dayLabel: dt.toLocaleDateString('en-IN', { weekday: 'short' }),
      numLabel: String(dt.getDate()),
      monthLabel: dt.toLocaleDateString('en-IN', { month: 'short' }),
      dayOfWeek: dt.getDay(),
    });
  }
  return list;
}

export function BookingWizard({
  properties,
  businessHours,
  blockedDates,
  settings,
  preselectedPropertyId,
  preselectedType,
  preselectedDate,
  onBookingConfirmed,
  onNavigate,
}: BookingWizardProps) {
  const [step, setStep] = useState<number>(1);
  const [appointmentType, setAppointmentType] = useState<string>(
    preselectedType || 'Property Site Visit'
  );
  const [propertyId, setPropertyId] = useState<number | null>(preselectedPropertyId);
  const [appointmentDate, setAppointmentDate] = useState<string>(
    preselectedDate || getLocalTodayYYYYMMDD()
  );
  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState<boolean>(false);
  const [slotsError, setSlotsError] = useState<string>('');
  const [selectedStartTime, setSelectedStartTime] = useState<string>('');
  const [selectedSlotLabel, setSelectedSlotLabel] = useState<string>('');

  const [customerName, setCustomerName] = useState<string>('');
  const [customerMobile, setCustomerMobile] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [visitorCount, setVisitorCount] = useState<number>(1);
  const [requirements, setRequirements] = useState<string>('');

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string>('');
  const [confirmedRecord, setConfirmedRecord] = useState<AppointmentRecord | null>(null);

  useEffect(() => {
    if (preselectedPropertyId !== null) {
      setPropertyId(preselectedPropertyId);
    }
  }, [preselectedPropertyId]);

  const upcomingDays = useMemo(() => getNext14Days(), []);
  const hoursByDay = useMemo(() => {
    const map: Record<number, BusinessHour> = {};
    for (const h of businessHours) {
      map[h.dayOfWeek] = h;
    }
    return map;
  }, [businessHours]);

  const blockedMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const b of blockedDates) {
      map[b.blockedDate] = b.reason;
    }
    return map;
  }, [blockedDates]);

  const selectedProperty = useMemo(
    () => properties.find((p) => p.id === propertyId) || null,
    [properties, propertyId]
  );

  const loadSlots = useCallback(async (dateStr: string) => {
    setSlotsLoading(true);
    setSlotsError('');
    try {
      const res = await fetch(`/api/slots?date=${encodeURIComponent(dateStr)}`);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Unable to load available time slots.');
      }
      setSlotsData(data);
    } catch (err) {
      setSlotsError(err instanceof Error ? err.message : 'Failed to load slots.');
      setSlotsData(null);
    } finally {
      setSlotsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (step === 4 && appointmentDate) {
      loadSlots(appointmentDate);
    }
  }, [step, appointmentDate, loadSlots]);

  const validateDetails = (): string | null => {
    if (customerName.trim().length < 2) {
      return 'Please enter your full name (at least 2 characters).';
    }
    const digits = customerMobile.replace(/\D/g, '');
    if (digits.length < 8 || digits.length > 15) {
      return 'Please enter a valid mobile number (8 to 15 digits).';
    }
    if (customerEmail.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim())) {
      return 'Please enter a valid email address or leave the field blank.';
    }
    if (visitorCount < 1 || visitorCount > 20) {
      return 'Number of visitors must be between 1 and 20.';
    }
    return null;
  };

  const handleConfirmSubmit = async () => {
    setSubmitError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentType,
          propertyId,
          appointmentDate,
          startTime: selectedStartTime,
          customerName: customerName.trim(),
          customerMobile: customerMobile.trim(),
          customerEmail: customerEmail.trim(),
          visitorCount,
          requirements: requirements.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409) {
          setSelectedStartTime('');
          setSelectedSlotLabel('');
          await loadSlots(appointmentDate);
          setStep(4);
        }
        throw new Error(data.error || 'Could not confirm your appointment.');
      }
      setConfirmedRecord(data.appointment);
      onBookingConfirmed(data.appointment);
      setStep(7);
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to complete booking.');
    } finally {
      setSubmitting(false);
    }
  };

  const stepLabels = [
    'Type',
    'Property',
    'Date',
    'Time Slot',
    'Your Details',
    'Summary',
    'Confirmed',
  ];

  if (step === 7 && confirmedRecord) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="border border-[#14243A]/15 bg-[#FFFFFF] p-6 sm:p-10">
          <div className="flex items-center gap-3 text-[#14243A]">
            <CheckCircle2 className="h-7 w-7 text-[#16A34A]" />
            <span className="text-xs font-semibold uppercase tracking-wider text-[#16A34A]">
              Saved &amp; Confirmed
            </span>
          </div>
          <h1 className="mt-4 font-serif text-3xl font-semibold text-[#14243A]">
            Your Appointment Is Confirmed
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#252525]/80">
            Your visit has been reserved in our schedule. Please keep your unique booking reference code for arrival, rescheduling, or updates.
          </p>

          <div className="mt-8 border border-[#C5A46D]/40 bg-[#F7F5F0] p-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14243A]/10 pb-4">
              <div>
                <p className="text-xs text-[#252525]/65">Booking Reference</p>
                <p className="mt-1 font-mono text-xl font-bold tracking-wide text-[#14243A] tabular-nums">
                  {confirmedRecord.referenceCode}
                </p>
              </div>
              <div className="text-left sm:text-right">
                <p className="text-xs text-[#252525]/65">Status</p>
                <p className="mt-1 text-sm font-semibold text-[#16A34A]">
                  {confirmedRecord.status}
                </p>
              </div>
            </div>

            <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[#252525]/65">Appointment Type</dt>
                <dd className="mt-1 font-medium text-[#14243A]">{confirmedRecord.appointmentType}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#252525]/65">Property / Project</dt>
                <dd className="mt-1 font-medium text-[#14243A]">{confirmedRecord.propertyTitle}</dd>
              </div>
              <div>
                <dt className="text-xs text-[#252525]/65">Date &amp; Time</dt>
                <dd className="mt-1 font-medium text-[#14243A] tabular-nums">
                  {confirmedRecord.appointmentDate} · {confirmedRecord.startTime} – {confirmedRecord.endTime} ({confirmedRecord.durationMinutes} min)
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[#252525]/65">Visitor Details</dt>
                <dd className="mt-1 font-medium text-[#14243A]">
                  {confirmedRecord.customerName} · {confirmedRecord.visitorCount} visitor(s)
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs text-[#252525]/65">Meeting Location</dt>
                <dd className="mt-1 flex items-start gap-2 text-[#14243A]">
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
                  <span>{settings.address}</span>
                </dd>
              </div>
            </dl>
          </div>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={DIRECTIONS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 bg-[#14243A] px-5 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
            >
              Get Directions
            </a>
            <button
              type="button"
              onClick={() => onNavigate('manage-booking')}
              className="cursor-pointer border border-[#14243A]/20 px-5 py-3 text-sm font-medium text-[#14243A] hover:bg-[#F7F5F0]"
            >
              Reschedule or Cancel
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-5 py-3 text-sm font-medium text-[#14243A] hover:bg-[#F7F5F0]"
            >
              <Printer className="h-4 w-4" />
              Print Confirmation
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
          Appointment Scheduling
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
          Book a Site Visit or Consultation
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[#252525]/75">
          Select your preferred visit type, property, and real-time open slot at our Devapandalam location.
        </p>
      </div>

      {/* Stepper Indicator */}
      <div className="mb-8 overflow-x-auto border-b border-[#14243A]/10 pb-4">
        <ol className="flex min-w-[540px] items-center justify-between gap-2 text-xs">
          {stepLabels.map((label, idx) => {
            const num = idx + 1;
            const active = step === num;
            const completed = step > num;
            return (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center font-mono text-xs tabular-nums ${
                    active
                      ? 'bg-[#14243A] text-[#FFFFFF]'
                      : completed
                        ? 'bg-[#C5A46D] text-[#14243A] font-semibold'
                        : 'border border-[#14243A]/20 text-[#252525]/60'
                  }`}
                >
                  {num}
                </span>
                <span
                  className={`whitespace-nowrap ${
                    active ? 'font-semibold text-[#14243A]' : 'text-[#252525]/65'
                  }`}
                >
                  {label}
                </span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 sm:p-10">
        {/* Step 1: Appointment Type */}
        {step === 1 && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
              01. Select Appointment Type
            </h2>
            <p className="mt-1 text-sm text-[#252525]/70">
              Choose the purpose of your visit or consultation.
            </p>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {APPOINTMENT_TYPES.map((type) => {
                const selected = appointmentType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setAppointmentType(type.id)}
                    className={`cursor-pointer border p-5 text-left transition-colors ${
                      selected
                        ? 'border-[#14243A] bg-[#14243A]/5'
                        : 'border-[#14243A]/15 hover:border-[#C5A46D]'
                    }`}
                  >
                    <p className="font-serif text-lg font-semibold text-[#14243A]">{type.title}</p>
                    <p className="mt-2 text-xs leading-relaxed text-[#252525]/75">
                      {type.description}
                    </p>
                  </button>
                );
              })}
            </div>
            <div className="mt-8 flex justify-end">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
              >
                Continue to Property
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 2: Property or Project */}
        {step === 2 && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
              02. Select Property or Project
            </h2>
            <p className="mt-1 text-sm text-[#252525]/70">
              Choose a specific development listing or book a general consultation across our projects.
            </p>
            <div className="mt-6 space-y-3">
              <button
                type="button"
                onClick={() => setPropertyId(null)}
                className={`w-full cursor-pointer border p-4 text-left transition-colors ${
                  propertyId === null
                    ? 'border-[#14243A] bg-[#14243A]/5'
                    : 'border-[#14243A]/15 hover:border-[#C5A46D]'
                }`}
              >
                <p className="font-serif text-base font-semibold text-[#14243A]">
                  General Property Consultation — All Available Opportunities
                </p>
                <p className="mt-1 text-xs text-[#252525]/70">
                  Sirvallur Road, Devapandalam · Discuss available plots and upcoming developments on-site.
                </p>
              </button>

              {properties.map((prop) => {
                const selected = propertyId === prop.id;
                return (
                  <button
                    key={prop.id}
                    type="button"
                    onClick={() => setPropertyId(prop.id)}
                    className={`flex w-full cursor-pointer flex-col justify-between gap-3 border p-4 text-left transition-colors sm:flex-row sm:items-center ${
                      selected
                        ? 'border-[#14243A] bg-[#14243A]/5'
                        : 'border-[#14243A]/15 hover:border-[#C5A46D]'
                    }`}
                  >
                    <div>
                      <p className="font-serif text-base font-semibold text-[#14243A]">
                        {prop.title}
                      </p>
                      <p className="mt-1 text-xs text-[#252525]/70">
                        {prop.propertyType} · {prop.location} · {prop.sizeLabel}
                        {prop.isDemo ? ' · Sample Preview' : ''}
                      </p>
                    </div>
                    <span className="shrink-0 text-xs font-medium text-[#14243A]">
                      {prop.availabilityStatus}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(1)}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-5 py-2.5 text-sm font-medium text-[#14243A]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
              >
                Select Preferred Date
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 3: Preferred Date */}
        {step === 3 && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
              03. Select Preferred Date
            </h2>
            <p className="mt-1 text-sm text-[#252525]/70">
              Pick an upcoming date to view live open appointment slots.
            </p>

            <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-7">
              {upcomingDays.map((d) => {
                const dayCfg = hoursByDay[d.dayOfWeek];
                const isClosed = dayCfg ? !dayCfg.isOpen : false;
                const blockReason = blockedMap[d.dateStr];
                const disabled = isClosed || Boolean(blockReason);
                const selected = appointmentDate === d.dateStr;

                return (
                  <button
                    key={d.dateStr}
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setAppointmentDate(d.dateStr);
                      setSelectedStartTime('');
                      setSelectedSlotLabel('');
                    }}
                    className={`flex flex-col items-center border p-3 text-center transition-colors ${
                      disabled
                        ? 'cursor-not-allowed border-[#14243A]/10 bg-[#252525]/5 opacity-45'
                        : selected
                          ? 'cursor-pointer border-[#14243A] bg-[#14243A] text-[#FFFFFF]'
                          : 'cursor-pointer border-[#14243A]/15 hover:border-[#C5A46D]'
                    }`}
                  >
                    <span className="text-[11px] uppercase tracking-wider opacity-75">
                      {d.dayLabel}
                    </span>
                    <span className="mt-1 text-lg font-semibold tabular-nums">{d.numLabel}</span>
                    <span className="text-[11px] opacity-75">{d.monthLabel}</span>
                    {disabled && (
                      <span className="mt-1 text-[10px] font-medium">
                        {blockReason ? 'Blocked' : 'Closed'}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="mt-6 max-w-xs">
              <label className="block">
                <span className="flex items-center gap-2 text-xs font-medium text-[#14243A]">
                  <Calendar className="h-3.5 w-3.5 text-[#C5A46D]" />
                  Or choose another future date
                </span>
                <input
                  type="date"
                  min={getLocalTodayYYYYMMDD()}
                  value={appointmentDate}
                  onChange={(e) => {
                    setAppointmentDate(e.target.value);
                    setSelectedStartTime('');
                    setSelectedSlotLabel('');
                  }}
                  className="mt-1.5 w-full border border-[#14243A]/20 px-3 py-2.5 text-sm text-[#14243A] tabular-nums"
                />
              </label>
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(2)}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-5 py-2.5 text-sm font-medium text-[#14243A]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                disabled={!appointmentDate}
                onClick={() => setStep(4)}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554] disabled:opacity-50"
              >
                Check Time Slots
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 4: Live Available Time Slots */}
        {step === 4 && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
                  04. Select Available Time Slot
                </h2>
                <p className="mt-1 text-sm text-[#252525]/70 tabular-nums">
                  Real-time availability for {appointmentDate}
                  {slotsData?.durationMinutes ? ` · ${slotsData.durationMinutes}-minute session` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => loadSlots(appointmentDate)}
                className="cursor-pointer border border-[#14243A]/20 px-3 py-1.5 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
              >
                Refresh Slots
              </button>
            </div>

            <div className="mt-6">
              {slotsLoading && (
                <p className="py-8 text-center text-sm text-[#252525]/70">
                  Checking real-time schedule availability...
                </p>
              )}

              {slotsError && (
                <div className="border border-[#DC2626]/30 bg-[#DC2626]/5 p-4 text-sm text-[#DC2626]">
                  {slotsError}
                </div>
              )}

              {!slotsLoading && slotsData && !slotsData.isOpen && (
                <div className="border border-[#14243A]/15 bg-[#F7F5F0] p-6 text-center">
                  <p className="font-medium text-[#14243A]">
                    {slotsData.reason || 'No appointments are available on this date.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="mt-4 cursor-pointer bg-[#14243A] px-5 py-2.5 text-xs font-medium text-[#FFFFFF]"
                  >
                    Choose Another Date
                  </button>
                </div>
              )}

              {!slotsLoading && slotsData && slotsData.isOpen && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {slotsData.slots.map((slot) => {
                    const selected = selectedStartTime === slot.startTime;
                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!slot.available}
                        onClick={() => {
                          setSelectedStartTime(slot.startTime);
                          setSelectedSlotLabel(slot.label);
                        }}
                        className={`flex items-center justify-between border p-4 text-left transition-colors ${
                          !slot.available
                            ? 'cursor-not-allowed border-[#14243A]/10 bg-[#252525]/5 text-[#252525]/45'
                            : selected
                              ? 'cursor-pointer border-[#14243A] bg-[#14243A] text-[#FFFFFF]'
                              : 'cursor-pointer border-[#14243A]/15 hover:border-[#C5A46D]'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <Clock className="h-4 w-4 shrink-0 text-[#C5A46D]" />
                          <span className="text-sm font-medium tabular-nums">{slot.label}</span>
                        </div>
                        <span className="text-xs">
                          {slot.available ? 'Open' : 'Unavailable'}
                        </span>
                      </button>
                    );
                  })}
                  {slotsData.slots.length === 0 && (
                    <p className="col-span-full py-6 text-center text-sm text-[#252525]/70">
                      No remaining open slots for this date. Please try another day.
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-5 py-2.5 text-sm font-medium text-[#14243A]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                disabled={!selectedStartTime}
                onClick={() => setStep(5)}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554] disabled:opacity-45"
              >
                Enter Your Details
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 5: Customer Details */}
        {step === 5 && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
              05. Visitor Contact Details
            </h2>
            <p className="mt-1 text-sm text-[#252525]/70">
              Provide your contact details so we can confirm your visit reference and accommodate your party.
            </p>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Full Name *</span>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Enter your full name"
                  className="mt-1.5 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm text-[#252525]"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Mobile Number *</span>
                <input
                  type="tel"
                  required
                  value={customerMobile}
                  onChange={(e) => setCustomerMobile(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="mt-1.5 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm text-[#252525] tabular-nums"
                />
              </label>

              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Email Address (Optional)</span>
                <input
                  type="email"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="mt-1.5 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm text-[#252525]"
                />
              </label>

              <label className="block">
                <span className="flex items-center gap-1.5 text-xs font-medium text-[#14243A]">
                  <Users className="h-3.5 w-3.5 text-[#C5A46D]" />
                  Number of Visitors *
                </span>
                <select
                  value={visitorCount}
                  onChange={(e) => setVisitorCount(Number(e.target.value))}
                  className="mt-1.5 w-full border border-[#14243A]/20 bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#252525] tabular-nums"
                >
                  {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'Visitor' : 'Visitors'}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block sm:col-span-2">
                <span className="text-xs font-medium text-[#14243A]">
                  Additional Requirements (Optional)
                </span>
                <textarea
                  rows={3}
                  value={requirements}
                  onChange={(e) => setRequirements(e.target.value)}
                  placeholder="Preferred plot facing, accessibility needs, or questions you would like prepared for your visit."
                  className="mt-1.5 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm text-[#252525]"
                />
              </label>
            </div>

            {submitError && (
              <p className="mt-4 text-sm text-[#DC2626]">{submitError}</p>
            )}

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(4)}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-5 py-2.5 text-sm font-medium text-[#14243A]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={() => {
                  const err = validateDetails();
                  if (err) {
                    setSubmitError(err);
                    return;
                  }
                  setSubmitError('');
                  setStep(6);
                }}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
              >
                Review Summary
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step 6: Booking Summary */}
        {step === 6 && (
          <div>
            <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
              06. Review &amp; Confirm Booking
            </h2>
            <p className="mt-1 text-sm text-[#252525]/70">
              Verify your appointment details before submitting. Availability is re-verified on the server when confirming.
            </p>

            <div className="mt-6 border border-[#14243A]/15 bg-[#F7F5F0] p-6">
              <dl className="grid grid-cols-1 gap-5 text-sm sm:grid-cols-2">
                <div>
                  <dt className="flex items-center justify-between text-xs text-[#252525]/65">
                    <span>Appointment Type</span>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="cursor-pointer text-[#14243A] underline"
                    >
                      Edit
                    </button>
                  </dt>
                  <dd className="mt-1 font-medium text-[#14243A]">{appointmentType}</dd>
                </div>

                <div>
                  <dt className="flex items-center justify-between text-xs text-[#252525]/65">
                    <span>Property / Project</span>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="cursor-pointer text-[#14243A] underline"
                    >
                      Edit
                    </button>
                  </dt>
                  <dd className="mt-1 font-medium text-[#14243A]">
                    {selectedProperty
                      ? selectedProperty.title
                      : 'General Property Consultation — All Available Opportunities'}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center justify-between text-xs text-[#252525]/65">
                    <span>Date &amp; Time Slot</span>
                    <button
                      type="button"
                      onClick={() => setStep(4)}
                      className="cursor-pointer text-[#14243A] underline"
                    >
                      Edit
                    </button>
                  </dt>
                  <dd className="mt-1 font-medium text-[#14243A] tabular-nums">
                    {appointmentDate} · {selectedSlotLabel || selectedStartTime}
                  </dd>
                </div>

                <div>
                  <dt className="flex items-center justify-between text-xs text-[#252525]/65">
                    <span>Visitor Contact</span>
                    <button
                      type="button"
                      onClick={() => setStep(5)}
                      className="cursor-pointer text-[#14243A] underline"
                    >
                      Edit
                    </button>
                  </dt>
                  <dd className="mt-1 font-medium text-[#14243A]">
                    {customerName} · <span className="tabular-nums">{customerMobile}</span> ({visitorCount}{' '}
                    {visitorCount === 1 ? 'visitor' : 'visitors'})
                  </dd>
                </div>

                {requirements && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[#252525]/65">Additional Requirements</dt>
                    <dd className="mt-1 text-[#252525]">{requirements}</dd>
                  </div>
                )}
              </dl>
            </div>

            {submitError && (
              <div className="mt-4 border border-[#DC2626]/30 bg-[#DC2626]/5 p-4 text-sm text-[#DC2626]">
                {submitError}
              </div>
            )}

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep(5)}
                disabled={submitting}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-5 py-2.5 text-sm font-medium text-[#14243A]"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-7 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554] disabled:opacity-60"
              >
                {submitting ? 'Confirming Reservation...' : 'Confirm Appointment'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
