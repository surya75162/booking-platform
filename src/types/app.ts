export type PageRoute =
  | 'home'
  | 'properties'
  | 'services'
  | 'about'
  | 'book'
  | 'manage-booking'
  | 'contact'
  | 'admin';

export interface SiteSettings {
  id: number;
  businessName: string;
  isBrandNameVerified: boolean;
  category: string;
  address: string;
  phone: string;
  whatsappNumber: string;
  email: string;
  hoursSummary: string;
  logoUrl: string;
  heroHeadline: string;
  heroSubheadline: string;
  aboutIntro: string;
  mission: string;
  vision: string;
  developmentPhilosophy: string;
  teamNote: string;
  demoModeEnabled: boolean;
}

export interface BusinessHour {
  id: number;
  dayOfWeek: number;
  dayName: string;
  isOpen: boolean;
  openTime: string;
  closeTime: string;
  slotDurationMinutes: number;
  bufferMinutes: number;
  maxBookingsPerSlot: number;
}

export interface BlockedDate {
  id: number;
  blockedDate: string;
  reason: string;
}

export interface ServiceItem {
  id: number;
  slug: string;
  title: string;
  description: string;
  sortOrder: number;
  isActive: boolean;
  isConfirmed: boolean;
}

export interface ProjectItem {
  id: number;
  slug: string;
  name: string;
  location: string;
  category: string;
  summary: string;
  imageUrl: string;
  status: string;
  isDemo: boolean;
}

export interface PropertyItem {
  id: number;
  projectId: number | null;
  slug: string;
  title: string;
  projectName: string;
  location: string;
  propertyType: string;
  sizeLabel: string;
  sizeSqFt: number | null;
  priceDisplay: string | null;
  priceNumeric: number | null;
  availabilityStatus: string;
  description: string;
  imageUrl: string;
  highlights: string;
  isFeatured: boolean;
  isDemo: boolean;
}

export interface TestimonialItem {
  id: number;
  authorName: string;
  roleOrLocation: string;
  quote: string;
  projectReference: string;
  isVerified: boolean;
}

export interface BootstrapData {
  settings: SiteSettings;
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  services: ServiceItem[];
  projects: ProjectItem[];
  properties: PropertyItem[];
  testimonials: TestimonialItem[];
}

export interface GeneratedSlot {
  startTime: string;
  endTime: string;
  label: string;
  available: boolean;
  remainingCapacity: number;
}

export interface SlotsResponse {
  date: string;
  isOpen: boolean;
  isBlocked: boolean;
  reason: string;
  durationMinutes: number;
  slots: GeneratedSlot[];
}

export interface AppointmentRecord {
  id: number;
  referenceCode: string;
  customerId: number;
  propertyId: number | null;
  propertyTitle: string;
  appointmentType: string;
  appointmentDate: string;
  startTime: string;
  endTime: string;
  durationMinutes: number;
  visitorCount: number;
  customerName: string;
  customerMobile: string;
  customerEmail: string;
  requirements: string;
  status: string;
  adminNotes: string;
  createdAt: string;
}

export interface EnquiryRecord {
  id: number;
  referenceCode: string;
  propertyId: number | null;
  propertyTitle: string;
  fullName: string;
  mobile: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  createdAt: string;
}

export interface CustomerRecord {
  id: number;
  fullName: string;
  mobile: string;
  email: string;
  notes: string;
  createdAt: string;
}

export interface AdminOverviewData {
  today: string;
  summary: {
    totalAppointments: number;
    todayAppointments: number;
    upcomingAppointments: number;
    confirmedAppointments: number;
    pendingAppointments: number;
    cancelledAppointments: number;
    pendingEnquiries: number;
    totalCustomers: number;
  };
  appointments: AppointmentRecord[];
  enquiries: EnquiryRecord[];
  customers: CustomerRecord[];
  properties: PropertyItem[];
  projects: ProjectItem[];
  services: ServiceItem[];
  businessHours: BusinessHour[];
  blockedDates: BlockedDate[];
  settings: SiteSettings;
  testimonials: TestimonialItem[];
}
