import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  businessHours,
  projects,
  properties,
  services,
  siteSettings,
} from './schema.ts';

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  const [settingsCount] = await db.select({ value: count() }).from(siteSettings);
  if ((settingsCount?.value ?? 0) === 0) {
    await db.insert(siteSettings).values({
      businessName: 'Home',
      isBrandNameVerified: false,
      category: 'Housing Development',
      address: 'VWVG+4WJ, Sirvallur Road, Devapandalam, Tamil Nadu 606402, India',
      phone: '',
      whatsappNumber: '',
      email: '',
      hoursSummary: 'To be confirmed by business owner',
      logoUrl: '',
      heroHeadline: 'Find Your Perfect Place to Build Your Future.',
      heroSubheadline:
        'Explore thoughtfully developed properties and discover opportunities that match your vision.',
      aboutIntro:
        'Located on Sirvallur Road in Devapandalam, Tamil Nadu, our housing development practice focuses on clear site orientation, practical residential layout planning, and guided on-site visits.',
      mission:
        'To guide prospective homeowners and plot buyers through every stage of property evaluation with clarity, transparency, and reliable on-site support.',
      vision:
        'To build lasting residential neighbourhoods around Devapandalam rooted in thoughtful layout design, open communication, and dependable stewardship.',
      developmentPhilosophy:
        'Every parcel and residence should be experienced firsthand. We prioritize scheduled on-ground site visits, unhurried walkthroughs, and transparent documentation.',
      teamNote:
        'Leadership and representative profiles will be published here once confirmed by the business owner.',
      demoModeEnabled: true,
    });
  }

  const [hoursCount] = await db.select({ value: count() }).from(businessHours);
  if ((hoursCount?.value ?? 0) === 0) {
    const days = [
      { dayOfWeek: 0, dayName: 'Sunday', isOpen: false },
      { dayOfWeek: 1, dayName: 'Monday', isOpen: true },
      { dayOfWeek: 2, dayName: 'Tuesday', isOpen: true },
      { dayOfWeek: 3, dayName: 'Wednesday', isOpen: true },
      { dayOfWeek: 4, dayName: 'Thursday', isOpen: true },
      { dayOfWeek: 5, dayName: 'Friday', isOpen: true },
      { dayOfWeek: 6, dayName: 'Saturday', isOpen: true },
    ];
    await db.insert(businessHours).values(
      days.map((d) => ({
        dayOfWeek: d.dayOfWeek,
        dayName: d.dayName,
        isOpen: d.isOpen,
        openTime: '09:30',
        closeTime: '18:00',
        slotDurationMinutes: 45,
        bufferMinutes: 15,
        maxBookingsPerSlot: 1,
      }))
    );
  }

  const [servicesCount] = await db.select({ value: count() }).from(services);
  if ((servicesCount?.value ?? 0) === 0) {
    await db.insert(services).values([
      {
        slug: 'property-sales',
        title: 'Property Sales',
        description:
          'Direct guidance on available residential plots and housing opportunities with clear walkthroughs of site boundaries and specifications.',
        sortOrder: 1,
        isActive: true,
        isConfirmed: false,
      },
      {
        slug: 'residential-plot-development',
        title: 'Residential Plot Development',
        description:
          'Thoughtfully laid-out residential plots planned for road access, drainage, and long-term neighbourhood livability.',
        sortOrder: 2,
        isActive: true,
        isConfirmed: false,
      },
      {
        slug: 'property-consultation',
        title: 'Property Consultation',
        description:
          'One-on-one consultations to understand your space requirements, timeline, and suitable options before committing to a visit.',
        sortOrder: 3,
        isActive: true,
        isConfirmed: false,
      },
      {
        slug: 'guided-site-visits',
        title: 'Guided Site Visits',
        description:
          'Scheduled on-site appointments at our Sirvallur Road, Devapandalam location with dedicated time to inspect the grounds.',
        sortOrder: 4,
        isActive: true,
        isConfirmed: false,
      },
      {
        slug: 'real-estate-assistance',
        title: 'Real Estate Assistance',
        description:
          'Structured support from initial enquiry and site evaluation through coordination with representatives.',
        sortOrder: 5,
        isActive: true,
        isConfirmed: false,
      },
    ]);
  }

  const [projectsCount] = await db.select({ value: count() }).from(projects);
  if ((projectsCount?.value ?? 0) === 0) {
    const insertedProjects = await db
      .insert(projects)
      .values([
        {
          slug: 'sample-sirvallur-enclave',
          name: 'Sirvallur Avenue Plotted Enclave (Sample Preview)',
          location: 'Sirvallur Road, Devapandalam, Tamil Nadu 606402',
          category: 'Residential Layout',
          summary:
            'Sample development showcase illustrating plotted layout presentation. Replace or publish verified project specifications from the Admin Dashboard.',
          imageUrl: '/src/assets/images/plot_development_avenue_1797144995377.jpg',
          status: 'Active',
          isDemo: true,
        },
        {
          slug: 'sample-courtyard-residences',
          name: 'Devapandalam Courtyard Residences (Sample Preview)',
          location: 'Devapandalam Corridor, Tamil Nadu 606402',
          category: 'Villa Community',
          summary:
            'Sample architectural residence showcase demonstrating how completed or upcoming homes appear once verified details are added.',
          imageUrl: '/src/assets/images/contemporary_courtyard_villa_1797144994329.jpg',
          status: 'Upcoming',
          isDemo: true,
        },
      ])
      .returning();

    const p1 = insertedProjects[0];
    const p2 = insertedProjects[1];

    await db.insert(properties).values([
      {
        projectId: p1?.id ?? null,
        slug: 'sample-avenue-corner-plot',
        title: 'Sample Avenue Corner Plot — Orientation Preview',
        projectName: p1?.name ?? 'Sirvallur Avenue Plotted Enclave (Sample Preview)',
        location: 'Sirvallur Road, Devapandalam, Tamil Nadu 606402',
        propertyType: 'Corner Plot',
        sizeLabel: 'Dimensions to be confirmed by developer',
        sizeSqFt: null,
        priceDisplay: null,
        priceNumeric: null,
        availabilityStatus: 'Available',
        description:
          'Sample preview listing for testing site-visit scheduling and enquiry workflows. Official plot dimensions, pricing, and approvals are configured by the business owner.',
        imageUrl: '/src/assets/images/plot_development_avenue_1797144995377.jpg',
        highlights: 'Sample Preview Listing, Guided Site Visit Ready, Owner Verification Pending',
        isFeatured: true,
        isDemo: true,
      },
      {
        projectId: p2?.id ?? null,
        slug: 'sample-courtyard-home-concept',
        title: 'Sample Courtyard Villa Concept — Phase Preview',
        projectName: p2?.name ?? 'Devapandalam Courtyard Residences (Sample Preview)',
        location: 'Devapandalam, Tamil Nadu 606402',
        propertyType: 'Independent Villa',
        sizeLabel: 'Area specifications to be confirmed',
        sizeSqFt: null,
        priceDisplay: null,
        priceNumeric: null,
        availabilityStatus: 'Upcoming',
        description:
          'Sample architectural concept listing demonstrating residential home presentation. Live pricing and floor plans appear only after owner confirmation.',
        imageUrl: '/src/assets/images/contemporary_courtyard_villa_1797144994329.jpg',
        highlights: 'Sample Preview Listing, Architectural Consultation Eligible, Pricing Upon Confirmation',
        isFeatured: true,
        isDemo: true,
      },
      {
        projectId: p1?.id ?? null,
        slug: 'sample-residential-plot-phase-1',
        title: 'Sample Residential Plot — Phase I Preview',
        projectName: p1?.name ?? 'Sirvallur Avenue Plotted Enclave (Sample Preview)',
        location: 'Sirvallur Road, Devapandalam, Tamil Nadu 606402',
        propertyType: 'Residential Plot',
        sizeLabel: 'Plot size to be confirmed',
        sizeSqFt: null,
        priceDisplay: null,
        priceNumeric: null,
        availabilityStatus: 'Available',
        description:
          'Sample residential plot listing available for testing date and time-slot reservations. Actual inventory is managed directly in the Admin Dashboard.',
        imageUrl: '/src/assets/images/hero_estate_architecture_1797144993291.jpg',
        highlights: 'Sample Preview Listing, Sirvallur Road Access, On-Site Inspection Available',
        isFeatured: true,
        isDemo: true,
      },
    ]);
  }
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  await seedPromise;
}
