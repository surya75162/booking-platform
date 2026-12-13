import { ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import type { PageRoute, ServiceItem } from '../types/app';

interface ServicesViewProps {
  services: ServiceItem[];
  onBookService: (type: string) => void;
  onNavigate: (page: PageRoute) => void;
}

export function ServicesView({ services, onBookService, onNavigate }: ServicesViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#14243A]/10 pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
          Development Services
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-5xl">
          Property &amp; Advisory Services
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[#252525]/75">
          Active service sections configured by the business owner. Each service can be enabled, verified, and updated directly through the Admin Dashboard.
        </p>
      </div>

      {services.length === 0 ? (
        <div className="mt-10 border border-[#14243A]/12 bg-[#FFFFFF] p-10 text-center">
          <p className="font-serif text-xl text-[#14243A]">
            Service Offerings Awaiting Owner Activation
          </p>
          <p className="mt-2 text-sm text-[#252525]/75">
            Please schedule a general consultation or submit an enquiry for assistance.
          </p>
        </div>
      ) : (
        <div className="mt-10 space-y-6">
          {services.map((srv, idx) => (
            <div
              key={srv.id}
              className="flex flex-col justify-between gap-6 border border-[#14243A]/12 bg-[#FFFFFF] p-7 sm:flex-row sm:items-center"
            >
              <div className="max-w-2xl">
                <div className="flex items-center gap-3 text-xs">
                  <span className="font-mono font-semibold text-[#C5A46D] tabular-nums">
                    {String(idx + 1).padStart(2, '0')}.
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#252525]/70">
                    {srv.isConfirmed ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" />
                        Confirmed Offering
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5 text-[#C5A46D]" />
                        Pending Owner Confirmation
                      </>
                    )}
                  </span>
                </div>
                <h2 className="mt-2 font-serif text-2xl font-semibold text-[#14243A]">
                  {srv.title}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[#252525]/80">
                  {srv.description}
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    onBookService(
                      srv.slug.includes('visit') ? 'Property Site Visit' : 'Property Consultation'
                    )
                  }
                  className="inline-flex cursor-pointer items-center gap-2 bg-[#14243A] px-5 py-3 text-xs font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
                >
                  Schedule Consultation
                  <ArrowRight className="h-3.5 w-3.5 text-[#C5A46D]" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="mt-12 border border-[#14243A]/15 bg-[#14243A] p-8 text-[#FFFFFF]">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-2xl font-semibold">Need Direct Guidance?</h2>
            <p className="mt-1 text-sm text-[#F7F5F0]/80">
              Send a written enquiry or schedule a dedicated appointment on Sirvallur Road, Devapandalam.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className="shrink-0 cursor-pointer bg-[#C5A46D] px-6 py-3 text-sm font-semibold text-[#14243A]"
          >
            Contact Us
          </button>
        </div>
      </div>
    </div>
  );
}
