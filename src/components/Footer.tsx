import { MapPin, Navigation } from 'lucide-react';
import { DIRECTIONS_URL } from './LocationMap';
import type { PageRoute, SiteSettings } from '../types/app';

interface FooterProps {
  settings: SiteSettings;
  onNavigate: (page: PageRoute) => void;
}

export function Footer({ settings, onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-[#14243A]/15 bg-[#14243A] text-[#F7F5F0]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <p className="font-serif text-2xl font-semibold text-[#FFFFFF]">
              {settings.businessName || 'Home'}
            </p>
            <p className="mt-2 text-sm text-[#C5A46D]">
              {settings.category}
              {!settings.isBrandNameVerified && ' · Official brand name verification pending'}
            </p>
            <div className="mt-5 flex items-start gap-2.5 text-sm leading-relaxed text-[#F7F5F0]/80">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#C5A46D]" />
              <span>{settings.address}</span>
            </div>
            <div className="mt-4">
              <a
                href={DIRECTIONS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm font-medium text-[#C5A46D] underline-offset-4 hover:underline"
              >
                <Navigation className="h-3.5 w-3.5" />
                Get Directions on Google Maps
              </a>
            </div>
          </div>

          <div className="md:col-span-3">
            <p className="text-xs font-semibold tracking-wider text-[#C5A46D]">Explore</p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F7F5F0]/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('properties')}
                  className="cursor-pointer hover:text-[#FFFFFF]"
                >
                  Properties &amp; Projects
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('services')}
                  className="cursor-pointer hover:text-[#FFFFFF]"
                >
                  Development Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="cursor-pointer hover:text-[#FFFFFF]"
                >
                  About Us
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="cursor-pointer hover:text-[#FFFFFF]"
                >
                  Contact &amp; Enquiry
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4">
            <p className="text-xs font-semibold tracking-wider text-[#C5A46D]">Appointments &amp; Details</p>
            <ul className="mt-4 space-y-2.5 text-sm text-[#F7F5F0]/80">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('book')}
                  className="cursor-pointer hover:text-[#FFFFFF]"
                >
                  Schedule a Site Visit
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('manage-booking')}
                  className="cursor-pointer hover:text-[#FFFFFF]"
                >
                  Reschedule or Cancel Booking
                </button>
              </li>
              <li>
                <span className="text-[#F7F5F0]/70">
                  Telephone: {settings.phone ? settings.phone : 'To be confirmed by owner'}
                </span>
              </li>
              <li>
                <span className="text-[#F7F5F0]/70">
                  Hours: {settings.hoursSummary || 'To be confirmed'}
                </span>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('admin')}
                  className="cursor-pointer text-[#C5A46D] hover:underline"
                >
                  Owner Admin Dashboard
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col justify-between gap-4 border-t border-[#F7F5F0]/15 pt-6 text-xs text-[#F7F5F0]/65 sm:flex-row sm:items-center">
          <p>
            &copy; {new Date().getFullYear()} {settings.businessName || 'Home'} · Devapandalam, Tamil Nadu 606402
          </p>
          <p>
            Location verified via Google Maps · Sample preview listings are clearly marked when demo mode is active.
          </p>
        </div>
      </div>
    </footer>
  );
}
