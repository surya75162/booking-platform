import { useState } from 'react';
import { MessageCircle, Phone, Send, X } from 'lucide-react';
import type { AppointmentRecord, PageRoute, PropertyItem, SiteSettings } from '../types/app';

interface WhatsAppWidgetProps {
  settings: SiteSettings;
  selectedProperty: PropertyItem | null;
  latestAppointment: AppointmentRecord | null;
  onNavigate: (page: PageRoute) => void;
}

export function WhatsAppWidget({
  settings,
  selectedProperty,
  latestAppointment,
  onNavigate,
}: WhatsAppWidgetProps) {
  const [open, setOpen] = useState(false);

  const cleanWhatsapp = settings.whatsappNumber.replace(/\D/g, '');
  const hasVerifiedWhatsapp = cleanWhatsapp.length >= 8;

  const buildPrefilledMessage = () => {
    const parts = [
      `Hello ${settings.businessName || 'Team'}, I would like to enquire about your housing development in Devapandalam.`,
    ];
    if (selectedProperty) {
      parts.push(`Property of interest: ${selectedProperty.title} (${selectedProperty.location}).`);
    }
    if (latestAppointment) {
      parts.push(
        `Appointment Ref: ${latestAppointment.referenceCode} (${latestAppointment.appointmentType} on ${latestAppointment.appointmentDate} at ${latestAppointment.startTime}).`
      );
    }
    return parts.join(' ');
  };

  const [draftMessage, setDraftMessage] = useState('');
  const effectiveMessage = draftMessage || buildPrefilledMessage();
  const whatsappUrl = hasVerifiedWhatsapp
    ? `https://wa.me/${cleanWhatsapp}?text=${encodeURIComponent(effectiveMessage)}`
    : '';

  return (
    <div className="fixed bottom-4 right-4 z-40 sm:bottom-6 sm:right-6">
      {open && (
        <div className="mb-3 w-[320px] border border-[#14243A]/20 bg-[#FFFFFF] p-5 shadow-lg sm:w-[360px]">
          <div className="flex items-start justify-between gap-3 border-b border-[#14243A]/10 pb-3">
            <div>
              <p className="font-serif text-lg font-semibold text-[#14243A]">
                Direct Assistance
              </p>
              <p className="text-xs text-[#252525]/70">
                Sirvallur Road, Devapandalam
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close contact panel"
              className="cursor-pointer p-1 text-[#252525]/70 hover:text-[#14243A]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {hasVerifiedWhatsapp ? (
            <div className="mt-4 space-y-3">
              <p className="text-xs leading-relaxed text-[#252525]/80">
                Send a message directly via WhatsApp with your selected property or appointment details pre-filled.
              </p>
              <label className="block">
                <span className="text-xs font-medium text-[#14243A]">Message</span>
                <textarea
                  rows={4}
                  value={effectiveMessage}
                  onChange={(e) => setDraftMessage(e.target.value)}
                  className="mt-1 w-full border border-[#14243A]/20 bg-[#F7F5F0]/50 p-2.5 text-xs text-[#252525]"
                />
              </label>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex w-full items-center justify-center gap-2 bg-[#14243A] px-4 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1e3554]"
              >
                <Send className="h-4 w-4 text-[#C5A46D]" />
                Continue on WhatsApp
              </a>
              {settings.phone && (
                <a
                  href={`tel:${settings.phone}`}
                  className="flex w-full items-center justify-center gap-2 border border-[#14243A]/20 px-4 py-2 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call {settings.phone}
                </a>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              <p className="text-xs leading-relaxed text-[#252525]/80">
                The verified WhatsApp and telephone contact numbers for this business are awaiting confirmation by the owner in the Admin Dashboard.
              </p>
              <p className="text-xs text-[#252525]/70">
                You can schedule a confirmed site visit or submit a callback enquiry online right now:
              </p>
              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate('book');
                  }}
                  className="cursor-pointer bg-[#14243A] px-4 py-2.5 text-xs font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
                >
                  Book a Site Visit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setOpen(false);
                    onNavigate('contact');
                  }}
                  className="cursor-pointer border border-[#14243A]/20 px-4 py-2.5 text-xs font-medium text-[#14243A] hover:bg-[#F7F5F0]"
                >
                  Request a Callback / Enquiry
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="flex h-12 cursor-pointer items-center gap-2.5 border border-[#C5A46D]/60 bg-[#14243A] px-4 text-sm font-medium text-[#FFFFFF] shadow-md transition-transform hover:scale-[1.02]"
      >
        <MessageCircle className="h-4 w-4 text-[#C5A46D]" />
        <span className="whitespace-nowrap">
          {hasVerifiedWhatsapp ? 'WhatsApp' : 'Enquire'}
        </span>
      </button>
    </div>
  );
}
