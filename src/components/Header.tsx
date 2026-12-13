import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { PageRoute, SiteSettings } from '../types/app';

interface HeaderProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute) => void;
  settings: SiteSettings;
}

const NAV_ITEMS: { id: PageRoute; label: string }[] = [
  { id: 'properties', label: 'Properties' },
  { id: 'services', label: 'Services' },
  { id: 'about', label: 'About' },
  { id: 'manage-booking', label: 'Manage Visit' },
  { id: 'admin', label: 'Admin' },
];

export function Header({ currentPage, onNavigate, settings }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleGo = (page: PageRoute) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#14243A]/10 bg-[#F7F5F0]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="cursor-pointer whitespace-nowrap shrink-0 font-serif text-xl font-semibold tracking-tight text-[#14243A] transition-opacity hover:opacity-80"
        >
          {settings.businessName || 'Home'}
        </button>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav aria-label="Primary Navigation" className="hidden items-center gap-6 md:flex">
          {NAV_ITEMS.map((item) => {
            const active = currentPage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.id)}
                className={`cursor-pointer whitespace-nowrap shrink-0 border-b-2 py-1 text-sm font-medium transition-colors ${
                  active
                    ? 'border-[#C5A46D] text-[#14243A]'
                    : 'border-transparent text-[#252525]/75 hover:border-[#C5A46D]/50 hover:text-[#14243A]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo('book')}
            className="hidden cursor-pointer whitespace-nowrap shrink-0 bg-[#14243A] px-5 py-2.5 text-sm font-medium text-[#FFFFFF] transition-colors hover:bg-[#1e3554] sm:inline-flex"
          >
            Book a Site Visit
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center border border-[#14243A]/15 text-[#14243A] md:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#14243A]/10 bg-[#FFFFFF] px-4 py-4 md:hidden">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => handleGo('home')}
              className={`cursor-pointer px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'home' ? 'bg-[#F7F5F0] text-[#14243A]' : 'text-[#252525]'
              }`}
            >
              Homepage
            </button>
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.id)}
                className={`cursor-pointer px-3 py-2.5 text-left text-sm font-medium ${
                  currentPage === item.id ? 'bg-[#F7F5F0] text-[#14243A]' : 'text-[#252525]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => handleGo('contact')}
              className={`cursor-pointer px-3 py-2.5 text-left text-sm font-medium ${
                currentPage === 'contact' ? 'bg-[#F7F5F0] text-[#14243A]' : 'text-[#252525]'
              }`}
            >
              Contact &amp; Enquiry
            </button>
            <button
              type="button"
              onClick={() => handleGo('book')}
              className="mt-2 cursor-pointer bg-[#14243A] px-4 py-3 text-center text-sm font-medium text-[#FFFFFF]"
            >
              Book a Site Visit
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
