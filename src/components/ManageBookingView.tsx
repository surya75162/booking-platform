import { useState } from 'react';
import { Calendar, CheckCircle2, Clock, Search, XCircle } from 'lucide-react';
import type { AppointmentRecord, SlotsResponse } from '../types/app';

export function ManageBookingView() {
  const [referenceCode, setReferenceCode] = useState('');
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [appointment, setAppointment] = useState<AppointmentRecord | null>(null);

  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [newDate, setNewDate] = useState('');
  const [slotsData, setSlotsData] = useState<SlotsResponse | null>(null);
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [newStartTime, setNewStartTime] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelOpen, setCancelOpen] = useState(false);
  const [actionMessage, setActionMessage] = useState('');

  const handleLookup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setActionMessage('');
    setLoading(true);
    try {
      const res = await fetch('/api/appointments/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode: referenceCode.trim().toUpperCase(),
          mobile: mobile.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Booking not found.');
      }
      setAppointment(data.appointment);
      setNewDate(data.appointment.appointmentDate);
      setRescheduleOpen(false);
      setCancelOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to locate booking.');
      setAppointment(null);
    } finally {
      setLoading(false);
    }
  };

  const fetchSlotsForNewDate = async (dateStr: string) => {
    setNewDate(dateStr);
    setNewStartTime('');
    if (!dateStr) return;
    setSlotsLoading(true);
    try {
      const res = await fetch(`/api/slots?date=${encodeURIComponent(dateStr)}`);
      const data = await res.json();
      if (res.ok) setSlotsData(data);
    } finally {
      setSlotsLoading(false);
    }
  };

  const handleReschedule = async () => {
    if (!appointment || !newDate || !newStartTime) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/appointments/reschedule', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode: appointment.referenceCode,
          mobile: mobile.trim(),
          newDate,
          newStartTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to reschedule.');
      setAppointment(data.appointment);
      setRescheduleOpen(false);
      setActionMessage('Your appointment has been rescheduled and saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reschedule failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async () => {
    if (!appointment) return;
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/appointments/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          referenceCode: appointment.referenceCode,
          mobile: mobile.trim(),
          reason: cancelReason.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Unable to cancel.');
      setAppointment(data.appointment);
      setCancelOpen(false);
      setActionMessage('Your appointment has been cancelled and the time slot released.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancellation failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
        Booking Management
      </p>
      <h1 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-4xl">
        View, Reschedule, or Cancel Your Visit
      </h1>
      <p className="mt-2 text-sm text-[#252525]/75">
        Enter the booking reference code and mobile number used during scheduling.
      </p>

      <form
        onSubmit={handleLookup}
        className="mt-8 border border-[#14243A]/15 bg-[#FFFFFF] p-6 sm:p-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs font-medium text-[#14243A]">Booking Reference *</span>
            <input
              type="text"
              required
              value={referenceCode}
              onChange={(e) => setReferenceCode(e.target.value)}
              placeholder="APT-20261213-XXXX"
              className="mt-1.5 w-full border border-[#14243A]/20 px-3.5 py-2.5 font-mono text-sm uppercase text-[#14243A]"
            />
          </label>

          <label className="block">
            <span className="text-xs font-medium text-[#14243A]">Registered Mobile *</span>
            <input
              type="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Mobile number"
              className="mt-1.5 w-full border border-[#14243A]/20 px-3.5 py-2.5 text-sm text-[#252525] tabular-nums"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="mt-5 inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-6 py-2.5 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554] disabled:opacity-60"
        >
          <Search className="h-4 w-4" />
          {loading ? 'Searching...' : 'Find Appointment'}
        </button>
      </form>

      {error && (
        <div className="mt-6 border border-[#DC2626]/30 bg-[#DC2626]/5 p-4 text-sm text-[#DC2626]">
          {error}
        </div>
      )}

      {actionMessage && (
        <div className="mt-6 flex items-center gap-2 border border-[#16A34A]/30 bg-[#16A34A]/5 p-4 text-sm text-[#14243A]">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
          <span>{actionMessage}</span>
        </div>
      )}

      {appointment && (
        <div className="mt-8 border border-[#14243A]/15 bg-[#FFFFFF] p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#14243A]/10 pb-4">
            <div>
              <p className="text-xs text-[#252525]/65">Reference</p>
              <p className="font-mono text-lg font-bold text-[#14243A] tabular-nums">
                {appointment.referenceCode}
              </p>
            </div>
            <div>
              <span
                className={`text-xs font-semibold uppercase tracking-wider ${
                  appointment.status === 'Cancelled'
                    ? 'text-[#DC2626]'
                    : appointment.status === 'Confirmed' || appointment.status === 'Rescheduled'
                      ? 'text-[#16A34A]'
                      : 'text-[#14243A]'
                }`}
              >
                {appointment.status}
              </span>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-[#252525]/65">Visitor</dt>
              <dd className="mt-1 font-medium text-[#14243A]">
                {appointment.customerName} ({appointment.visitorCount} visitor(s))
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#252525]/65">Appointment Type</dt>
              <dd className="mt-1 font-medium text-[#14243A]">{appointment.appointmentType}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#252525]/65">Property / Project</dt>
              <dd className="mt-1 font-medium text-[#14243A]">{appointment.propertyTitle}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#252525]/65">Scheduled Date &amp; Time</dt>
              <dd className="mt-1 font-medium text-[#14243A] tabular-nums">
                {appointment.appointmentDate} · {appointment.startTime} – {appointment.endTime}
              </dd>
            </div>
          </dl>

          {appointment.status !== 'Cancelled' && appointment.status !== 'Completed' && (
            <div className="mt-6 flex flex-wrap gap-3 border-t border-[#14243A]/10 pt-5">
              <button
                type="button"
                onClick={() => {
                  setRescheduleOpen((prev) => !prev);
                  setCancelOpen(false);
                  fetchSlotsForNewDate(appointment.appointmentDate);
                }}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-5 py-2.5 text-xs font-medium text-[#FFFFFF]"
              >
                <Calendar className="h-3.5 w-3.5" />
                Reschedule Visit
              </button>
              <button
                type="button"
                onClick={() => {
                  setCancelOpen((prev) => !prev);
                  setRescheduleOpen(false);
                }}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#DC2626]/40 px-5 py-2.5 text-xs font-medium text-[#DC2626]"
              >
                <XCircle className="h-3.5 w-3.5" />
                Cancel Booking
              </button>
            </div>
          )}

          {rescheduleOpen && (
            <div className="mt-6 border border-[#14243A]/15 bg-[#F7F5F0] p-5">
              <p className="font-serif text-lg font-semibold text-[#14243A]">Choose New Date &amp; Slot</p>
              <div className="mt-4 max-w-xs">
                <input
                  type="date"
                  value={newDate}
                  onChange={(e) => fetchSlotsForNewDate(e.target.value)}
                  className="w-full border border-[#14243A]/20 bg-[#FFFFFF] px-3 py-2 text-sm tabular-nums"
                />
              </div>

              <div className="mt-4">
                {slotsLoading && <p className="text-xs text-[#252525]/70">Loading slots...</p>}
                {!slotsLoading && slotsData && !slotsData.isOpen && (
                  <p className="text-xs text-[#DC2626]">{slotsData.reason}</p>
                )}
                {!slotsLoading && slotsData && slotsData.isOpen && (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {slotsData.slots
                      .filter((s) => s.available)
                      .map((slot) => (
                        <button
                          key={slot.startTime}
                          type="button"
                          onClick={() => setNewStartTime(slot.startTime)}
                          className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-xs tabular-nums ${
                            newStartTime === slot.startTime
                              ? 'border-[#14243A] bg-[#14243A] text-[#FFFFFF]'
                              : 'border-[#14243A]/20 bg-[#FFFFFF] text-[#14243A]'
                          }`}
                        >
                          <Clock className="h-3.5 w-3.5 text-[#C5A46D]" />
                          {slot.label}
                        </button>
                      ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                disabled={!newStartTime || loading}
                onClick={handleReschedule}
                className="mt-5 cursor-pointer bg-[#14243A] px-5 py-2.5 text-xs font-medium text-[#FFFFFF] disabled:opacity-50"
              >
                Save New Time
              </button>
            </div>
          )}

          {cancelOpen && (
            <div className="mt-6 border border-[#DC2626]/25 bg-[#DC2626]/5 p-5">
              <p className="font-serif text-lg font-semibold text-[#14243A]">Confirm Cancellation</p>
              <label className="mt-3 block">
                <span className="text-xs text-[#252525]/75">Reason (Optional)</span>
                <input
                  type="text"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="Optional note"
                  className="mt-1 w-full border border-[#14243A]/20 bg-[#FFFFFF] px-3 py-2 text-sm"
                />
              </label>
              <button
                type="button"
                disabled={loading}
                onClick={handleCancel}
                className="mt-4 cursor-pointer bg-[#DC2626] px-5 py-2.5 text-xs font-medium text-[#FFFFFF]"
              >
                Confirm Cancel Appointment
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
