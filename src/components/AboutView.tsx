import { MapPin } from 'lucide-react';
import { PropertyImage } from './PropertyImage';
import type { PageRoute, SiteSettings } from '../types/app';

interface AboutViewProps {
  settings: SiteSettings;
  onNavigate: (page: PageRoute) => void;
}

export function AboutView({ settings, onNavigate }: AboutViewProps) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
      <div className="border-b border-[#14243A]/10 pb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">
          About Us
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold text-[#14243A] sm:text-5xl">
          {settings.businessName || 'Home'} — {settings.category}
        </h1>
        <p className="mt-3 flex items-center gap-2 text-sm text-[#252525]/75">
          <MapPin className="h-4 w-4 shrink-0 text-[#C5A46D]" />
          <span>{settings.address}</span>
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="aspect-[4/3] w-full overflow-hidden border border-[#14243A]/10">
            <PropertyImage
              src="/src/assets/images/architectural_materials_studio_1797144994708.jpg"
              alt="Site masterplan drawings and material palette"
            />
          </div>
        </div>
        <div className="flex flex-col justify-center space-y-5 lg:col-span-6">
          <h2 className="font-serif text-2xl font-semibold text-[#14243A]">
            Company Introduction
          </h2>
          <p className="text-base leading-relaxed text-[#252525]/85">{settings.aboutIntro}</p>
          <p className="text-sm leading-relaxed text-[#252525]/75">
            {settings.developmentPhilosophy}
          </p>
        </div>
      </div>

      <div className="mt-14 grid grid-cols-1 gap-8 md:grid-cols-2">
        <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">Mission</p>
          <p className="mt-3 font-serif text-xl leading-relaxed text-[#14243A]">
            {settings.mission}
          </p>
        </div>
        <div className="border border-[#14243A]/12 bg-[#FFFFFF] p-8">
          <p className="text-xs font-semibold uppercase tracking-widest text-[#C5A46D]">Vision</p>
          <p className="mt-3 font-serif text-xl leading-relaxed text-[#14243A]">
            {settings.vision}
          </p>
        </div>
      </div>

      <div className="mt-14 border border-[#14243A]/12 bg-[#FFFFFF] p-8">
        <h2 className="font-serif text-2xl font-semibold text-[#14243A]">Core Values</h2>
        <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#14243A]">Transparency</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
              Every specification, price, and approval detail is communicated only after direct verification.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#14243A]">Site Firsthand Care</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
              We encourage prospective buyers to inspect road access, orientation, and surroundings in person.
            </p>
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold text-[#14243A]">Dependable Coordination</h3>
            <p className="mt-2 text-sm leading-relaxed text-[#252525]/75">
              Structured appointments ensure every visit is prepared, punctual, and informative.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-10 border border-[#14243A]/12 bg-[#F7F5F0] p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#14243A]">
              Team &amp; Representative Directory
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-[#252525]/75">{settings.teamNote}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('book')}
            className="shrink-0 cursor-pointer bg-[#14243A] px-6 py-3 text-sm font-medium text-[#FFFFFF] hover:bg-[#1e3554]"
          >
            Schedule a Visit
          </button>
        </div>
      </div>
    </div>
  );
}
