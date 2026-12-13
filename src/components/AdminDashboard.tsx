import { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  Building2,
  Calendar as CalendarIcon,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  ExternalLink,
  FileText,
  LogOut,
  MessageSquare,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { auth, authFetch, logOut, signInWithGoogle } from '../lib/firebase';
import type {
  AdminOverviewData,
  BusinessHour,
  PropertyItem,
  SiteSettings,
} from '../types/app';

interface AdminDashboardProps {
  onSiteDataUpdated: () => void;
}

type AdminTab = 'appointments' | 'properties' | 'schedule' | 'enquiries' | 'content' | 'supabase';

interface SupabaseStatusInfo {
  configured: boolean;
  projectId: string;
  url: string;
  hasServiceRoleKey: boolean;
  tablesReady: boolean;
  errorCode?: string;
  message: string;
  schemaSql: string;
}

const IMAGE_PRESETS = [
  {
    label: 'Plotted Development Avenue',
    url: '/src/assets/images/plot_development_avenue_1797144995377.jpg',
  },
  {
    label: 'Contemporary Courtyard Villa',
    url: '/src/assets/images/contemporary_courtyard_villa_1797144994329.jpg',
  },
  {
    label: 'Architectural Enclave Hero',
    url: '/src/assets/images/hero_estate_architecture_1797144993291.jpg',
  },
];

export function AdminDashboard({ onSiteDataUpdated }: AdminDashboardProps) {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loading, setLoading] = useState(false);
  const [authError, setAuthError] = useState('');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [activeTab, setActiveTab] = useState<AdminTab>('appointments');
  const [toast, setToast] = useState('');

  // Appointments filters & calendar
  const [apptFilter, setApptFilter] = useState<'all' | 'today' | 'upcoming' | 'Confirmed' | 'Pending' | 'Cancelled'>('all');
  const [selectedCalendarDate, setSelectedCalendarDate] = useState<string>('');
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => new Date());

  // New / Edit Property Form
  const [editingProperty, setEditingProperty] = useState<PropertyItem | null>(null);
  const [propForm, setPropForm] = useState({
    title: '',
    projectName: 'Sirvallur Road Residential Development',
    location: 'Sirvallur Road, Devapandalam, Tamil Nadu 606402',
    propertyType: 'Residential Plot',
    sizeLabel: '',
    sizeSqFt: '',
    priceDisplay: '',
    availabilityStatus: 'Available',
    description: '',
    imageUrl: IMAGE_PRESETS[0]!.url,
    isFeatured: true,
    isDemo: false,
  });

  // Business Hours & Blocked Date state
  const [hoursDraft, setHoursDraft] = useState<BusinessHour[]>([]);
  const [newBlockedDate, setNewBlockedDate] = useState('');
  const [newBlockedReason, setNewBlockedReason] = useState('');

  // Site Settings draft
  const [settingsDraft, setSettingsDraft] = useState<SiteSettings | null>(null);

  // New Testimonial draft
  const [testimonialForm, setTestimonialForm] = useState({
    authorName: '',
    roleOrLocation: '',
    quote: '',
    projectReference: '',
  });

  // Supabase connection & sync state
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatusInfo | null>(null);
  const [supabaseChecking, setSupabaseChecking] = useState(false);
  const [supabaseSyncing, setSupabaseSyncing] = useState(false);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const fetchOverview = useCallback(async () => {
    setLoading(true);
    setAuthError('');
    try {
      const res = await authFetch('/api/admin/overview');
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || 'Unable to load admin dashboard.');
      }
      setData(payload);
      setHoursDraft(payload.businessHours);
      setSettingsDraft(payload.settings);
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authorization failed.');
      setData(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchSupabaseStatus = useCallback(async () => {
    setSupabaseChecking(true);
    try {
      const res = await authFetch('/api/admin/supabase-status');
      if (res.ok) {
        setSupabaseStatus(await res.json());
      }
    } finally {
      setSupabaseChecking(false);
    }
  }, []);

  const handleBulkSupabaseSync = async () => {
    setSupabaseSyncing(true);
    try {
      const res = await authFetch('/api/admin/supabase-sync', { method: 'POST' });
      const result = await res.json();
      if (!res.ok) {
        showNotice(result.error || 'Sync failed.');
      } else if (result.errors?.length) {
        showNotice(`Sync notice: ${result.errors[0]}`);
      } else {
        showNotice(
          `Synced ${result.syncedAppointments} appointment(s) and ${result.syncedEnquiries} enquiry(s) to Supabase.`
        );
      }
      await fetchSupabaseStatus();
    } finally {
      setSupabaseSyncing(false);
    }
  };

  useEffect(() => {
    if (authReady && firebaseUser) {
      fetchOverview();
      fetchSupabaseStatus();
    } else if (authReady && !firebaseUser) {
      setData(null);
      setSupabaseStatus(null);
    }
  }, [authReady, firebaseUser, fetchOverview, fetchSupabaseStatus]);

  const handleGoogleSignIn = async () => {
    setAuthError('');
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in failed.');
    }
  };

  const updateAppointmentStatus = async (id: number, status: string) => {
    const res = await authFetch(`/api/admin/appointments/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showNotice(`Appointment marked ${status}.`);
      await fetchOverview();
    }
  };

  const handleSaveProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      title: propForm.title,
      projectName: propForm.projectName,
      location: propForm.location,
      propertyType: propForm.propertyType,
      sizeLabel: propForm.sizeLabel || 'To be confirmed',
      sizeSqFt: propForm.sizeSqFt ? Number(propForm.sizeSqFt) : null,
      priceDisplay: propForm.priceDisplay.trim() || null,
      availabilityStatus: propForm.availabilityStatus,
      description: propForm.description,
      imageUrl: propForm.imageUrl,
      isFeatured: propForm.isFeatured,
      isDemo: propForm.isDemo,
    };

    const url = editingProperty
      ? `/api/admin/properties/${editingProperty.id}`
      : '/api/admin/properties';
    const method = editingProperty ? 'PATCH' : 'POST';

    const res = await authFetch(url, {
      method,
      body: JSON.stringify(payload),
    });
    if (res.ok) {
      showNotice(editingProperty ? 'Property updated.' : 'Property listing created.');
      setEditingProperty(null);
      setPropForm({
        title: '',
        projectName: 'Sirvallur Road Residential Development',
        location: 'Sirvallur Road, Devapandalam, Tamil Nadu 606402',
        propertyType: 'Residential Plot',
        sizeLabel: '',
        sizeSqFt: '',
        priceDisplay: '',
        availabilityStatus: 'Available',
        description: '',
        imageUrl: IMAGE_PRESETS[0]!.url,
        isFeatured: true,
        isDemo: false,
      });
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleDeleteProperty = async (id: number) => {
    const res = await authFetch(`/api/admin/properties/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showNotice('Property listing deleted.');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleSaveHours = async () => {
    const res = await authFetch('/api/admin/business-hours', {
      method: 'PUT',
      body: JSON.stringify({ days: hoursDraft }),
    });
    if (res.ok) {
      showNotice('Business hours & slot durations updated.');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleAddBlockedDate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBlockedDate) return;
    const res = await authFetch('/api/admin/blocked-dates', {
      method: 'POST',
      body: JSON.stringify({
        blockedDate: newBlockedDate,
        reason: newBlockedReason.trim() || 'Holiday / Site Closure',
      }),
    });
    if (res.ok) {
      showNotice('Date blocked.');
      setNewBlockedDate('');
      setNewBlockedReason('');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleDeleteBlockedDate = async (id: number) => {
    const res = await authFetch(`/api/admin/blocked-dates/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showNotice('Blocked date removed.');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settingsDraft) return;
    const res = await authFetch('/api/admin/site-settings', {
      method: 'PUT',
      body: JSON.stringify(settingsDraft),
    });
    if (res.ok) {
      showNotice('Website content & verification settings saved.');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const toggleServiceFlag = async (id: number, field: 'isActive' | 'isConfirmed', value: boolean) => {
    const res = await authFetch(`/api/admin/services/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ [field]: value }),
    });
    if (res.ok) {
      showNotice('Service setting updated.');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleAddTestimonial = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await authFetch('/api/admin/testimonials', {
      method: 'POST',
      body: JSON.stringify(testimonialForm),
    });
    if (res.ok) {
      showNotice('Verified testimonial published.');
      setTestimonialForm({ authorName: '', roleOrLocation: '', quote: '', projectReference: '' });
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const handleDeleteTestimonial = async (id: number) => {
    const res = await authFetch(`/api/admin/testimonials/${id}`, { method: 'DELETE' });
    if (res.ok) {
      showNotice('Testimonial removed.');
      await fetchOverview();
      onSiteDataUpdated();
    }
  };

  const updateEnquiryStatus = async (id: number, status: string) => {
    const res = await authFetch(`/api/admin/enquiries/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      showNotice(`Enquiry marked ${status}.`);
      await fetchOverview();
    }
  };

  // Calendar computation
  const calendarDays = useMemo(() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { dateStr: string; dayNum: number }[] = [];
    for (let i = 0; i < firstDay; i++) {
      cells.push({ dateStr: '', dayNum: 0 });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push({ dateStr, dayNum: d });
    }
    return cells;
  }, [calendarMonth]);

  const bookingsCountByDate = useMemo(() => {
    const map: Record<string, number> = {};
    if (!data) return map;
    for (const appt of data.appointments) {
      if (appt.status !== 'Cancelled') {
        map[appt.appointmentDate] = (map[appt.appointmentDate] ?? 0) + 1;
      }
    }
    return map;
  }, [data]);

  const filteredAppointments = useMemo(() => {
    if (!data) return [];
    return data.appointments.filter((a) => {
      if (selectedCalendarDate && a.appointmentDate !== selectedCalendarDate) return false;
      if (apptFilter === 'today') return a.appointmentDate === data.today && a.status !== 'Cancelled';
      if (apptFilter === 'upcoming') return a.appointmentDate >= data.today && a.status !== 'Cancelled';
      if (apptFilter === 'Confirmed' || apptFilter === 'Pending' || apptFilter === 'Cancelled') {
        return a.status === apptFilter;
      }
      return true;
    });
  }, [data, apptFilter, selectedCalendarDate]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-20 text-center text-sm text-[#252525]/70">
        Checking authentication state...
      </div>
    );
  }

  if (!firebaseUser || !data) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
        <div className="border border-[#14243A]/15 bg-[#FFFFFF] p-8 sm:p-10">
          <div className="flex items-center gap-2.5 text-[#14243A]">
            <ShieldCheck className="h-6 w-6 text-[#C5A46D]" />
            <span className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
              Administrator Console
            </span>
          </div>
          <h1 className="mt-3 font-serif text-3xl font-semibold text-[#14243A]">
            Business Owner Sign-In
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
            Sign in with your authorized Google account to manage property listings, appointment schedules, business hours, blocked holidays, and verified business contact details.
          </p>

          {firebaseUser && authError && (
            <div className="mt-5 border border-[#DC2626]/30 bg-[#DC2626]/5 p-4 text-xs text-[#DC2626]">
              <p className="font-semibold">Signed in as {firebaseUser.email}</p>
              <p className="mt-1">{authError}</p>
              <button
                type="button"
                onClick={() => logOut()}
                className="mt-3 cursor-pointer underline"
              >
                Sign out and switch account
              </button>
            </div>
          )}

          {!firebaseUser && authError && (
            <div className="mt-5 border border-[#DC2626]/30 bg-[#DC2626]/5 p-4 text-xs text-[#DC2626]">
              {authError}
            </div>
          )}

          <div className="mt-7">
            {!firebaseUser ? (
              <button
                type="button"
                onClick={handleGoogleSignIn}
                className="w-full cursor-pointer bg-[#14243A] px-6 py-3.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1e3554]"
              >
                Sign in with Google
              </button>
            ) : loading ? (
              <p className="text-sm text-[#252525]/70">Verifying administrator permissions...</p>
            ) : (
              <button
                type="button"
                onClick={fetchOverview}
                className="w-full cursor-pointer bg-[#14243A] px-6 py-3.5 text-sm font-medium text-[#FFFFFF]"
              >
                Retry Verification
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#14243A]/12 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
            Admin Dashboard
          </p>
          <h1 className="mt-1 font-serif text-3xl font-semibold text-[#14243A]">
            {data.settings.businessName} Operations
          </h1>
          <p className="mt-1 text-xs text-[#252525]/70">
            Signed in as {firebaseUser.email}
          </p>
        </div>
        <button
          type="button"
          onClick={() => logOut()}
          className="inline-flex cursor-pointer items-center gap-2 self-start border border-[#14243A]/20 bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>

      {toast && (
        <div className="mt-5 flex items-center gap-2 border border-[#16A34A]/30 bg-[#FFFFFF] px-4 py-3 text-xs font-medium text-[#14243A]">
          <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Summary KPIs */}
      <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Today's Visits", value: data.summary.todayAppointments },
          { label: 'Upcoming', value: data.summary.upcomingAppointments },
          { label: 'Confirmed', value: data.summary.confirmedAppointments },
          { label: 'Pending', value: data.summary.pendingAppointments },
          { label: 'Cancelled', value: data.summary.cancelledAppointments },
          { label: 'Open Enquiries', value: data.summary.pendingEnquiries },
        ].map((kpi) => (
          <div key={kpi.label} className="border border-[#14243A]/12 bg-[#FFFFFF] p-4">
            <p className="text-xs text-[#252525]/65">{kpi.label}</p>
            <p className="mt-1.5 font-serif text-2xl font-semibold text-[#14243A] tabular-nums">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      {/* Navigation Tabs */}
      <div className="mt-8 flex flex-wrap gap-2 border-b border-[#14243A]/12 pb-3">
        {[
          { id: 'appointments' as AdminTab, label: 'Appointments & Calendar', icon: CalendarIcon },
          { id: 'properties' as AdminTab, label: 'Properties & Projects', icon: Building2 },
          { id: 'schedule' as AdminTab, label: 'Hours & Holidays', icon: Clock },
          { id: 'enquiries' as AdminTab, label: 'Enquiries & Customers', icon: Users },
          { id: 'content' as AdminTab, label: 'Site Content & Services', icon: FileText },
          { id: 'supabase' as AdminTab, label: 'Supabase Sync', icon: Database },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap px-4 py-2.5 text-xs font-medium transition-colors ${
                active
                  ? 'bg-[#14243A] text-[#FFFFFF]'
                  : 'border border-[#14243A]/15 bg-[#FFFFFF] text-[#14243A] hover:bg-[#F7F5F0]'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#C5A46D]" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: APPOINTMENTS & CALENDAR */}
      {activeTab === 'appointments' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Monthly Calendar View */}
          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-5 lg:col-span-4">
            <div className="flex items-center justify-between border-b border-[#14243A]/10 pb-3">
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() - 1, 1)
                  )
                }
                className="cursor-pointer px-2 py-1 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
              >
                Prev
              </button>
              <p className="font-serif text-base font-semibold text-[#14243A]">
                {calendarMonth.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </p>
              <button
                type="button"
                onClick={() =>
                  setCalendarMonth(
                    new Date(calendarMonth.getFullYear(), calendarMonth.getMonth() + 1, 1)
                  )
                }
                className="cursor-pointer px-2 py-1 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
              >
                Next
              </button>
            </div>

            <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-[#252525]/60">
              {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
                <div key={d} className="py-1">
                  {d}
                </div>
              ))}
              {calendarDays.map((cell, i) => {
                if (!cell.dateStr) return <div key={`empty-${i}`} />;
                const count = bookingsCountByDate[cell.dateStr] ?? 0;
                const selected = selectedCalendarDate === cell.dateStr;
                return (
                  <button
                    key={cell.dateStr}
                    type="button"
                    onClick={() =>
                      setSelectedCalendarDate(selected ? '' : cell.dateStr)
                    }
                    className={`flex h-10 cursor-pointer flex-col items-center justify-center border text-xs tabular-nums ${
                      selected
                        ? 'border-[#14243A] bg-[#14243A] text-[#FFFFFF]'
                        : count > 0
                          ? 'border-[#C5A46D]/60 bg-[#C5A46D]/15 font-semibold text-[#14243A]'
                          : 'border-transparent text-[#252525] hover:bg-[#F7F5F0]'
                    }`}
                  >
                    <span>{cell.dayNum}</span>
                    {count > 0 && (
                      <span className="text-[9px] leading-none text-[#926c2d]">{count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            {selectedCalendarDate && (
              <button
                type="button"
                onClick={() => setSelectedCalendarDate('')}
                className="mt-4 w-full cursor-pointer border border-[#14243A]/20 py-2 text-xs text-[#14243A]"
              >
                Clear Date Filter ({selectedCalendarDate})
              </button>
            )}
          </div>

          {/* Appointment List */}
          <div className="lg:col-span-8">
            <div className="mb-4 flex flex-wrap gap-2">
              {(['all', 'today', 'upcoming', 'Confirmed', 'Pending', 'Cancelled'] as const).map(
                (f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setApptFilter(f)}
                    className={`cursor-pointer px-3 py-1.5 text-xs font-medium capitalize ${
                      apptFilter === f
                        ? 'bg-[#14243A] text-[#FFFFFF]'
                        : 'border border-[#14243A]/15 bg-[#FFFFFF] text-[#252525]'
                    }`}
                  >
                    {f}
                  </button>
                )
              )}
            </div>

            {filteredAppointments.length === 0 ? (
              <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-10 text-center text-sm text-[#252525]/70">
                No appointments match the selected filter.
              </div>
            ) : (
              <div className="space-y-3">
                {filteredAppointments.map((appt) => (
                  <div
                    key={appt.id}
                    className="border border-[#14243A]/12 bg-[#FFFFFF] p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="font-mono text-xs text-[#252525]/65 tabular-nums">
                          {appt.referenceCode} · {appt.appointmentDate} · {appt.startTime}–{appt.endTime}
                        </p>
                        <h3 className="mt-1 font-serif text-lg font-semibold text-[#14243A]">
                          {appt.customerName} ({appt.visitorCount} visitor{appt.visitorCount > 1 ? 's' : ''})
                        </h3>
                        <p className="text-xs text-[#252525]/75">
                          {appt.appointmentType} · {appt.propertyTitle}
                        </p>
                        <p className="mt-1 text-xs text-[#252525]/75 tabular-nums">
                          Mobile: {appt.customerMobile}
                          {appt.customerEmail ? ` · ${appt.customerEmail}` : ''}
                        </p>
                        {appt.requirements && (
                          <p className="mt-2 text-xs italic text-[#252525]/75">
                            “{appt.requirements}”
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#14243A]">
                          {appt.status}
                        </span>
                        <div className="flex flex-wrap gap-1.5">
                          {appt.status !== 'Confirmed' && (
                            <button
                              type="button"
                              onClick={() => updateAppointmentStatus(appt.id, 'Confirmed')}
                              className="cursor-pointer border border-[#16A34A]/40 px-2.5 py-1 text-[11px] font-medium text-[#16A34A] hover:bg-[#16A34A]/10"
                            >
                              Confirm
                            </button>
                          )}
                          {appt.status !== 'Completed' && (
                            <button
                              type="button"
                              onClick={() => updateAppointmentStatus(appt.id, 'Completed')}
                              className="cursor-pointer border border-[#14243A]/20 px-2.5 py-1 text-[11px] font-medium text-[#14243A] hover:bg-[#F7F5F0]"
                            >
                              Complete
                            </button>
                          )}
                          {appt.status !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => updateAppointmentStatus(appt.id, 'Cancelled')}
                              className="cursor-pointer border border-[#DC2626]/35 px-2.5 py-1 text-[11px] font-medium text-[#DC2626] hover:bg-[#DC2626]/10"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: PROPERTIES & PROJECTS */}
      {activeTab === 'properties' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveProperty}
            className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 lg:col-span-5"
          >
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              {editingProperty ? 'Edit Property Listing' : 'Add New Property Listing'}
            </h2>
            <div className="mt-5 space-y-3.5 text-sm">
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Property Title *</span>
                <input
                  type="text"
                  required
                  value={propForm.title}
                  onChange={(e) => setPropForm({ ...propForm, title: e.target.value })}
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Project Name</span>
                <input
                  type="text"
                  value={propForm.projectName}
                  onChange={(e) => setPropForm({ ...propForm, projectName: e.target.value })}
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Type</span>
                  <select
                    value={propForm.propertyType}
                    onChange={(e) => setPropForm({ ...propForm, propertyType: e.target.value })}
                    className="mt-1 w-full border border-[#14243A]/20 bg-[#FFFFFF] px-3 py-2 text-sm"
                  >
                    <option value="Residential Plot">Residential Plot</option>
                    <option value="Corner Plot">Corner Plot</option>
                    <option value="Independent Villa">Independent Villa</option>
                    <option value="Commercial Plot">Commercial Plot</option>
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Availability</span>
                  <select
                    value={propForm.availabilityStatus}
                    onChange={(e) =>
                      setPropForm({ ...propForm, availabilityStatus: e.target.value })
                    }
                    className="mt-1 w-full border border-[#14243A]/20 bg-[#FFFFFF] px-3 py-2 text-sm"
                  >
                    <option value="Available">Available</option>
                    <option value="Upcoming">Upcoming</option>
                    <option value="Reserved">Reserved</option>
                    <option value="Sold">Sold</option>
                  </select>
                </label>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Size Label</span>
                  <input
                    type="text"
                    value={propForm.sizeLabel}
                    onChange={(e) => setPropForm({ ...propForm, sizeLabel: e.target.value })}
                    placeholder="e.g. 1,200 sq. ft."
                    className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                  />
                </label>
                <label className="block">
                  <span className="text-xs font-medium text-[#14243A]">Price (Optional)</span>
                  <input
                    type="text"
                    value={propForm.priceDisplay}
                    onChange={(e) => setPropForm({ ...propForm, priceDisplay: e.target.value })}
                    placeholder="Leave blank if unconfirmed"
                    className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Location</span>
                <input
                  type="text"
                  value={propForm.location}
                  onChange={(e) => setPropForm({ ...propForm, location: e.target.value })}
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Image Preset</span>
                <select
                  value={propForm.imageUrl}
                  onChange={(e) => setPropForm({ ...propForm, imageUrl: e.target.value })}
                  className="mt-1 w-full border border-[#14243A]/20 bg-[#FFFFFF] px-3 py-2 text-sm"
                >
                  {IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Description *</span>
                <textarea
                  rows={3}
                  required
                  value={propForm.description}
                  onChange={(e) => setPropForm({ ...propForm, description: e.target.value })}
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <div className="flex items-center gap-5 pt-1 text-xs">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={propForm.isFeatured}
                    onChange={(e) => setPropForm({ ...propForm, isFeatured: e.target.checked })}
                  />
                  Featured on Homepage
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={propForm.isDemo}
                    onChange={(e) => setPropForm({ ...propForm, isDemo: e.target.checked })}
                  />
                  Mark as Sample Preview
                </label>
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  type="submit"
                  className="inline-flex cursor-pointer items-center gap-1.5 bg-[#14243A] px-5 py-2.5 text-xs font-medium text-[#FFFFFF]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingProperty ? 'Save Changes' : 'Create Property'}
                </button>
                {editingProperty && (
                  <button
                    type="button"
                    onClick={() => setEditingProperty(null)}
                    className="cursor-pointer border border-[#14243A]/20 px-4 py-2.5 text-xs text-[#14243A]"
                  >
                    Cancel Edit
                  </button>
                )}
              </div>
            </div>
          </form>

          <div className="space-y-4 lg:col-span-7">
            {data.properties.map((prop) => (
              <div
                key={prop.id}
                className="flex flex-col justify-between gap-4 border border-[#14243A]/12 bg-[#FFFFFF] p-5 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-xs text-[#252525]/65">
                    {prop.propertyType} · {prop.availabilityStatus}
                    {prop.isDemo ? ' · Sample Preview' : ' · Verified Listing'}
                  </p>
                  <h3 className="mt-1 font-serif text-lg font-semibold text-[#14243A]">
                    {prop.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#252525]/70">
                    {prop.sizeLabel} · {prop.priceDisplay || 'Price upon confirmation'}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditingProperty(prop);
                      setPropForm({
                        title: prop.title,
                        projectName: prop.projectName,
                        location: prop.location,
                        propertyType: prop.propertyType,
                        sizeLabel: prop.sizeLabel,
                        sizeSqFt: prop.sizeSqFt ? String(prop.sizeSqFt) : '',
                        priceDisplay: prop.priceDisplay || '',
                        availabilityStatus: prop.availabilityStatus,
                        description: prop.description,
                        imageUrl: prop.imageUrl || IMAGE_PRESETS[0]!.url,
                        isFeatured: prop.isFeatured,
                        isDemo: prop.isDemo,
                      });
                    }}
                    className="cursor-pointer border border-[#14243A]/20 px-3 py-1.5 text-xs font-medium text-[#14243A]"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteProperty(prop.id)}
                    aria-label={`Delete ${prop.title}`}
                    className="cursor-pointer border border-[#DC2626]/30 p-1.5 text-[#DC2626] hover:bg-[#DC2626]/10"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: BUSINESS HOURS & BLOCKED DATES */}
      {activeTab === 'schedule' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#14243A]/10 pb-3">
              <h2 className="font-serif text-xl font-semibold text-[#14243A]">
                Weekly Business Hours &amp; Slot Durations
              </h2>
              <button
                type="button"
                onClick={handleSaveHours}
                className="cursor-pointer bg-[#14243A] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
              >
                Save Schedule
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {hoursDraft.map((day, idx) => (
                <div
                  key={day.dayOfWeek}
                  className="grid grid-cols-2 items-center gap-3 border-b border-[#14243A]/10 pb-3 text-xs sm:grid-cols-6"
                >
                  <label className="flex items-center gap-2 font-medium text-[#14243A]">
                    <input
                      type="checkbox"
                      checked={day.isOpen}
                      onChange={(e) => {
                        const copy = [...hoursDraft];
                        copy[idx] = { ...day, isOpen: e.target.checked };
                        setHoursDraft(copy);
                      }}
                    />
                    {day.dayName}
                  </label>
                  <input
                    type="time"
                    disabled={!day.isOpen}
                    value={day.openTime}
                    onChange={(e) => {
                      const copy = [...hoursDraft];
                      copy[idx] = { ...day, openTime: e.target.value };
                      setHoursDraft(copy);
                    }}
                    className="border border-[#14243A]/20 px-2 py-1.5 tabular-nums disabled:opacity-40"
                  />
                  <input
                    type="time"
                    disabled={!day.isOpen}
                    value={day.closeTime}
                    onChange={(e) => {
                      const copy = [...hoursDraft];
                      copy[idx] = { ...day, closeTime: e.target.value };
                      setHoursDraft(copy);
                    }}
                    className="border border-[#14243A]/20 px-2 py-1.5 tabular-nums disabled:opacity-40"
                  />
                  <select
                    disabled={!day.isOpen}
                    value={day.slotDurationMinutes}
                    onChange={(e) => {
                      const copy = [...hoursDraft];
                      copy[idx] = { ...day, slotDurationMinutes: Number(e.target.value) };
                      setHoursDraft(copy);
                    }}
                    className="border border-[#14243A]/20 bg-[#FFFFFF] px-2 py-1.5 tabular-nums disabled:opacity-40"
                  >
                    <option value={30}>30 min</option>
                    <option value={45}>45 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                  </select>
                  <select
                    disabled={!day.isOpen}
                    value={day.bufferMinutes}
                    onChange={(e) => {
                      const copy = [...hoursDraft];
                      copy[idx] = { ...day, bufferMinutes: Number(e.target.value) };
                      setHoursDraft(copy);
                    }}
                    className="border border-[#14243A]/20 bg-[#FFFFFF] px-2 py-1.5 tabular-nums disabled:opacity-40"
                  >
                    <option value={0}>0m buffer</option>
                    <option value={15}>15m buffer</option>
                    <option value={30}>30m buffer</option>
                  </select>
                  <select
                    disabled={!day.isOpen}
                    value={day.maxBookingsPerSlot}
                    onChange={(e) => {
                      const copy = [...hoursDraft];
                      copy[idx] = { ...day, maxBookingsPerSlot: Number(e.target.value) };
                      setHoursDraft(copy);
                    }}
                    className="border border-[#14243A]/20 bg-[#FFFFFF] px-2 py-1.5 tabular-nums disabled:opacity-40"
                  >
                    <option value={1}>1 / slot</option>
                    <option value={2}>2 / slot</option>
                    <option value={3}>3 / slot</option>
                  </select>
                </div>
              ))}
            </div>
          </div>

          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Blocked Dates &amp; Holidays
            </h2>
            <form onSubmit={handleAddBlockedDate} className="mt-4 space-y-3">
              <input
                type="date"
                required
                value={newBlockedDate}
                onChange={(e) => setNewBlockedDate(e.target.value)}
                className="w-full border border-[#14243A]/20 px-3 py-2 text-sm tabular-nums"
              />
              <input
                type="text"
                value={newBlockedReason}
                onChange={(e) => setNewBlockedReason(e.target.value)}
                placeholder="Reason (e.g. Regional Holiday / Maintenance)"
                className="w-full border border-[#14243A]/20 px-3 py-2 text-sm"
              />
              <button
                type="submit"
                className="w-full cursor-pointer bg-[#14243A] px-4 py-2.5 text-xs font-medium text-[#FFFFFF]"
              >
                Block Date
              </button>
            </form>

            <div className="mt-6 space-y-2">
              {data.blockedDates.length === 0 ? (
                <p className="text-xs text-[#252525]/65">No blocked dates configured.</p>
              ) : (
                data.blockedDates.map((bd) => (
                  <div
                    key={bd.id}
                    className="flex items-center justify-between border border-[#14243A]/10 bg-[#F7F5F0] px-3 py-2 text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#14243A] tabular-nums">
                        {bd.blockedDate}
                      </span>
                      <span className="ml-2 text-[#252525]/75">· {bd.reason}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteBlockedDate(bd.id)}
                      className="cursor-pointer text-[#DC2626] hover:underline"
                    >
                      Unblock
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ENQUIRIES & CUSTOMERS */}
      {activeTab === 'enquiries' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7">
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Customer Enquiries ({data.enquiries.length})
            </h2>
            {data.enquiries.length === 0 ? (
              <p className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 text-sm text-[#252525]/70">
                No enquiries submitted yet.
              </p>
            ) : (
              data.enquiries.map((enq) => (
                <div key={enq.id} className="border border-[#14243A]/12 bg-[#FFFFFF] p-5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-mono text-xs text-[#252525]/65">{enq.referenceCode}</p>
                      <h3 className="mt-1 font-serif text-lg font-semibold text-[#14243A]">
                        {enq.subject}
                      </h3>
                      <p className="text-xs text-[#252525]/75 tabular-nums">
                        {enq.fullName} · {enq.mobile}
                        {enq.email ? ` · ${enq.email}` : ''}
                      </p>
                    </div>
                    <select
                      value={enq.status}
                      onChange={(e) => updateEnquiryStatus(enq.id, e.target.value)}
                      className="border border-[#14243A]/20 bg-[#F7F5F0] px-2.5 py-1 text-xs font-medium text-[#14243A]"
                    >
                      <option value="New">New</option>
                      <option value="In Progress">In Progress</option>
                      <option value="Resolved">Resolved</option>
                    </select>
                  </div>
                  <p className="mt-3 text-sm text-[#252525]/85">{enq.message}</p>
                </div>
              ))
            )}
          </div>

          <div className="space-y-4 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Customer Directory ({data.customers.length})
            </h2>
            <div className="divide-y divide-[#14243A]/10 border border-[#14243A]/12 bg-[#FFFFFF]">
              {data.customers.length === 0 ? (
                <p className="p-6 text-sm text-[#252525]/70">No customers recorded yet.</p>
              ) : (
                data.customers.map((cust) => (
                  <div key={cust.id} className="p-4 text-xs">
                    <p className="font-semibold text-[#14243A]">{cust.fullName}</p>
                    <p className="mt-1 text-[#252525]/75 tabular-nums">
                      {cust.mobile} {cust.email ? `· ${cust.email}` : ''}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SITE CONTENT, SERVICES & TESTIMONIALS */}
      {activeTab === 'content' && settingsDraft && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <form
            onSubmit={handleSaveSettings}
            className="space-y-4 border border-[#14243A]/12 bg-[#FFFFFF] p-6 lg:col-span-7"
          >
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Verified Business Info &amp; Website Copy
            </h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Official Brand Name</span>
                <input
                  type="text"
                  value={settingsDraft.businessName}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, businessName: e.target.value })
                  }
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <label className="flex items-center gap-2 pt-6 text-xs text-[#14243A]">
                <input
                  type="checkbox"
                  checked={settingsDraft.isBrandNameVerified}
                  onChange={(e) =>
                    setSettingsDraft({
                      ...settingsDraft,
                      isBrandNameVerified: e.target.checked,
                    })
                  }
                />
                Official Brand Name Verified
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Verified Telephone</span>
                <input
                  type="tel"
                  value={settingsDraft.phone}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, phone: e.target.value })
                  }
                  placeholder="+91 ..."
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Verified WhatsApp Number</span>
                <input
                  type="tel"
                  value={settingsDraft.whatsappNumber}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, whatsappNumber: e.target.value })
                  }
                  placeholder="e.g. 9198XXXXXXXX"
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm tabular-nums"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Email</span>
                <input
                  type="email"
                  value={settingsDraft.email}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, email: e.target.value })
                  }
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Display Hours Summary</span>
                <input
                  type="text"
                  value={settingsDraft.hoursSummary}
                  onChange={(e) =>
                    setSettingsDraft({ ...settingsDraft, hoursSummary: e.target.value })
                  }
                  placeholder="Mon–Sat, 9:30 AM – 6:00 PM"
                  className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
              </label>
            </div>

            <label className="block">
              <span className="text-xs font-medium text-[#14243A]">Hero Headline</span>
              <input
                type="text"
                value={settingsDraft.heroHeadline}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, heroHeadline: e.target.value })
                }
                className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#14243A]">Hero Description</span>
              <textarea
                rows={2}
                value={settingsDraft.heroSubheadline}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, heroSubheadline: e.target.value })
                }
                className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
              />
            </label>

            <label className="block">
              <span className="text-xs font-medium text-[#14243A]">About Introduction</span>
              <textarea
                rows={3}
                value={settingsDraft.aboutIntro}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, aboutIntro: e.target.value })
                }
                className="mt-1 w-full border border-[#14243A]/20 px-3 py-2 text-sm"
              />
            </label>

            <label className="flex items-center gap-2 pt-2 text-xs font-medium text-[#14243A]">
              <input
                type="checkbox"
                checked={settingsDraft.demoModeEnabled}
                onChange={(e) =>
                  setSettingsDraft({ ...settingsDraft, demoModeEnabled: e.target.checked })
                }
              />
              Show Sample Preview Listings (Demo Mode) on Public Website
            </label>

            <button
              type="submit"
              className="cursor-pointer bg-[#14243A] px-6 py-3 text-xs font-medium text-[#FFFFFF]"
            >
              Save Website Settings
            </button>
          </form>

          <div className="space-y-8 lg:col-span-5">
            {/* Services Configuration */}
            <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6">
              <h2 className="font-serif text-xl font-semibold text-[#14243A]">
                Service Offerings
              </h2>
              <div className="mt-4 space-y-3">
                {data.services.map((srv) => (
                  <div
                    key={srv.id}
                    className="flex flex-col gap-2 border-b border-[#14243A]/10 pb-3 text-xs"
                  >
                    <p className="font-semibold text-[#14243A]">{srv.title}</p>
                    <div className="flex gap-4">
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={srv.isActive}
                          onChange={(e) =>
                            toggleServiceFlag(srv.id, 'isActive', e.target.checked)
                          }
                        />
                        Active on Site
                      </label>
                      <label className="flex items-center gap-1.5">
                        <input
                          type="checkbox"
                          checked={srv.isConfirmed}
                          onChange={(e) =>
                            toggleServiceFlag(srv.id, 'isConfirmed', e.target.checked)
                          }
                        />
                        Owner Confirmed
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Verified Testimonials Manager */}
            <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6">
              <h2 className="flex items-center gap-2 font-serif text-xl font-semibold text-[#14243A]">
                <MessageSquare className="h-4 w-4 text-[#C5A46D]" />
                Verified Testimonials
              </h2>
              <form onSubmit={handleAddTestimonial} className="mt-4 space-y-3 text-xs">
                <input
                  type="text"
                  required
                  value={testimonialForm.authorName}
                  onChange={(e) =>
                    setTestimonialForm({ ...testimonialForm, authorName: e.target.value })
                  }
                  placeholder="Verified Client Name *"
                  className="w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
                <input
                  type="text"
                  value={testimonialForm.roleOrLocation}
                  onChange={(e) =>
                    setTestimonialForm({ ...testimonialForm, roleOrLocation: e.target.value })
                  }
                  placeholder="Location / Buyer Type"
                  className="w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
                <textarea
                  rows={2}
                  required
                  value={testimonialForm.quote}
                  onChange={(e) =>
                    setTestimonialForm({ ...testimonialForm, quote: e.target.value })
                  }
                  placeholder="Genuine client feedback *"
                  className="w-full border border-[#14243A]/20 px-3 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="cursor-pointer bg-[#14243A] px-4 py-2 text-xs font-medium text-[#FFFFFF]"
                >
                  Publish Verified Testimonial
                </button>
              </form>

              <div className="mt-4 space-y-2">
                {data.testimonials.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 border border-[#14243A]/10 p-3 text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#14243A]">{t.authorName}</p>
                      <p className="mt-1 text-[#252525]/75">“{t.quote}”</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteTestimonial(t.id)}
                      className="cursor-pointer text-[#DC2626]"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: SUPABASE SYNC */}
      {activeTab === 'supabase' && (
        <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 lg:col-span-5">
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Supabase Connection Status
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#252525]/75">
              Every new booking and enquiry is automatically pushed to your connected Supabase project.
            </p>

            {supabaseStatus ? (
              <dl className="mt-5 space-y-3 border-t border-[#14243A]/10 pt-4 text-xs">
                <div>
                  <dt className="text-[#252525]/60">Project ID</dt>
                  <dd className="mt-0.5 font-mono font-semibold text-[#14243A]">
                    {supabaseStatus.projectId}
                  </dd>
                </div>
                <div>
                  <dt className="text-[#252525]/60">Endpoint URL</dt>
                  <dd className="mt-0.5 font-mono text-[#14243A]">{supabaseStatus.url}</dd>
                </div>
                <div>
                  <dt className="text-[#252525]/60">Table &amp; Sync Status</dt>
                  <dd
                    className={`mt-1 font-medium ${
                      supabaseStatus.tablesReady ? 'text-[#16A34A]' : 'text-[#D97706]'
                    }`}
                  >
                    {supabaseStatus.message}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-4 text-xs text-[#252525]/65">Checking Supabase status...</p>
            )}

            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                disabled={supabaseChecking}
                onClick={fetchSupabaseStatus}
                className="inline-flex cursor-pointer items-center gap-2 border border-[#14243A]/20 px-4 py-2.5 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${supabaseChecking ? 'animate-spin' : ''}`} />
                Re-Check Connection
              </button>
              <button
                type="button"
                disabled={supabaseSyncing}
                onClick={handleBulkSupabaseSync}
                className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
              >
                {supabaseSyncing ? 'Syncing...' : 'Sync Existing Records'}
              </button>
            </div>
          </div>

          <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#14243A]/10 pb-3">
              <div>
                <h2 className="font-serif text-xl font-semibold text-[#14243A]">
                  Supabase Table Setup SQL
                </h2>
                <p className="mt-1 text-xs text-[#252525]/70">
                  Run this once in your Supabase SQL Editor if your tables have not been created yet.
                </p>
              </div>
              <div className="flex gap-2">
                {supabaseStatus?.schemaSql && (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(supabaseStatus.schemaSql);
                      showNotice('SQL setup script copied to clipboard.');
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 border border-[#14243A]/20 px-3 py-1.5 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy SQL
                  </button>
                )}
                <a
                  href={`https://supabase.com/dashboard/project/${supabaseStatus?.projectId || 'ubakskcakqxvjjrphkmv'}/sql/new`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 bg-[#14243A] px-3 py-1.5 text-xs font-medium text-[#FFFFFF]"
                >
                  Open SQL Editor
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <pre className="mt-4 max-h-96 overflow-auto border border-[#14243A]/10 bg-[#F7F5F0] p-4 font-mono text-[11px] leading-relaxed text-[#14243A]">
              {supabaseStatus?.schemaSql || 'Loading SQL script...'}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
