import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('visitor'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  mobile: text('mobile').notNull(),
  email: text('email').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const projects = pgTable('projects', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  name: text('name').notNull(),
  location: text('location').notNull(),
  category: text('category').notNull(),
  summary: text('summary').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  status: text('status').notNull().default('Active'),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const properties = pgTable('properties', {
  id: serial('id').primaryKey(),
  projectId: integer('project_id').references(() => projects.id, { onDelete: 'set null' }),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  projectName: text('project_name').notNull(),
  location: text('location').notNull(),
  propertyType: text('property_type').notNull(),
  sizeLabel: text('size_label').notNull(),
  sizeSqFt: integer('size_sq_ft'),
  priceDisplay: text('price_display'),
  priceNumeric: integer('price_numeric'),
  availabilityStatus: text('availability_status').notNull().default('Available'),
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull().default(''),
  highlights: text('highlights').notNull().default(''),
  isFeatured: boolean('is_featured').notNull().default(false),
  isDemo: boolean('is_demo').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const services = pgTable('services', {
  id: serial('id').primaryKey(),
  slug: text('slug').notNull().unique(),
  title: text('title').notNull(),
  description: text('description').notNull(),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(false),
  isConfirmed: boolean('is_confirmed').notNull().default(false),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const businessHours = pgTable('business_hours', {
  id: serial('id').primaryKey(),
  dayOfWeek: integer('day_of_week').notNull().unique(),
  dayName: text('day_name').notNull(),
  isOpen: boolean('is_open').notNull().default(true),
  openTime: text('open_time').notNull().default('09:30'),
  closeTime: text('close_time').notNull().default('18:00'),
  slotDurationMinutes: integer('slot_duration_minutes').notNull().default(45),
  bufferMinutes: integer('buffer_minutes').notNull().default(15),
  maxBookingsPerSlot: integer('max_bookings_per_slot').notNull().default(1),
});

export const blockedDates = pgTable('blocked_dates', {
  id: serial('id').primaryKey(),
  blockedDate: text('blocked_date').notNull().unique(),
  reason: text('reason').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const appointments = pgTable('appointments', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  customerId: integer('customer_id')
    .references(() => customers.id, { onDelete: 'cascade' })
    .notNull(),
  propertyId: integer('property_id').references(() => properties.id, { onDelete: 'set null' }),
  propertyTitle: text('property_title').notNull(),
  appointmentType: text('appointment_type').notNull(),
  appointmentDate: text('appointment_date').notNull(),
  startTime: text('start_time').notNull(),
  endTime: text('end_time').notNull(),
  durationMinutes: integer('duration_minutes').notNull().default(45),
  visitorCount: integer('visitor_count').notNull().default(1),
  customerName: text('customer_name').notNull(),
  customerMobile: text('customer_mobile').notNull(),
  customerEmail: text('customer_email').notNull().default(''),
  requirements: text('requirements').notNull().default(''),
  status: text('status').notNull().default('Pending'),
  adminNotes: text('admin_notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const enquiries = pgTable('enquiries', {
  id: serial('id').primaryKey(),
  referenceCode: text('reference_code').notNull().unique(),
  customerId: integer('customer_id').references(() => customers.id, { onDelete: 'set null' }),
  propertyId: integer('property_id').references(() => properties.id, { onDelete: 'set null' }),
  propertyTitle: text('property_title').notNull().default(''),
  fullName: text('full_name').notNull(),
  mobile: text('mobile').notNull(),
  email: text('email').notNull().default(''),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('New'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: serial('id').primaryKey(),
  businessName: text('business_name').notNull().default('Home'),
  isBrandNameVerified: boolean('is_brand_name_verified').notNull().default(false),
  category: text('category').notNull().default('Housing Development'),
  address: text('address')
    .notNull()
    .default('VWVG+4WJ, Sirvallur Road, Devapandalam, Tamil Nadu 606402, India'),
  phone: text('phone').notNull().default(''),
  whatsappNumber: text('whatsapp_number').notNull().default(''),
  email: text('email').notNull().default(''),
  hoursSummary: text('hours_summary').notNull().default('To be confirmed'),
  logoUrl: text('logo_url').notNull().default(''),
  heroHeadline: text('hero_headline')
    .notNull()
    .default('Find Your Perfect Place to Build Your Future.'),
  heroSubheadline: text('hero_subheadline')
    .notNull()
    .default(
      'Explore thoughtfully developed properties and discover opportunities that match your vision.'
    ),
  aboutIntro: text('about_intro').notNull().default(''),
  mission: text('mission').notNull().default(''),
  vision: text('vision').notNull().default(''),
  developmentPhilosophy: text('development_philosophy').notNull().default(''),
  teamNote: text('team_note').notNull().default(''),
  demoModeEnabled: boolean('demo_mode_enabled').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const testimonials = pgTable('testimonials', {
  id: serial('id').primaryKey(),
  authorName: text('author_name').notNull(),
  roleOrLocation: text('role_or_location').notNull(),
  quote: text('quote').notNull(),
  projectReference: text('project_reference').notNull().default(''),
  isVerified: boolean('is_verified').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
