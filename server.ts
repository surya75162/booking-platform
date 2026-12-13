import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import { and, asc, desc, eq, ne } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  appointments,
  blockedDates,
  businessHours,
  customers,
  enquiries,
  projects,
  properties,
  services,
  siteSettings,
  testimonials,
} from './src/db/schema.ts';
import { ensureSeeded } from './src/db/seed.ts';
import { requireAdmin, type AuthRequest } from './src/middleware/auth.ts';
import {
  computeSlotsForDay,
  getDayOfWeekFromDateStr,
  getTodayISTDateStr,
  timeToMinutes,
} from './src/lib/slots.ts';
import {
  SUPABASE_SCHEMA_SQL,
  bulkSyncToSupabase,
  getSupabaseHealthStatus,
  syncAppointmentToSupabase,
  syncEnquiryToSupabase,
  updateAppointmentInSupabase,
} from './src/lib/supabase.ts';

const app = express();
const PORT = Number(process.env['PORT'] || 3000);
const isProduction = process.env['NODE_ENV'] === 'production';

app.use(express.json({ limit: '1mb' }));

function normalizeMobile(mobile: string): string {
  return mobile.replace(/[^\d+]/g, '').trim();
}

function isValidMobile(mobile: string): boolean {
  const digits = mobile.replace(/\D/g, '');
  return digits.length >= 8 && digits.length <= 15;
}

function isValidEmail(email: string): boolean {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function generateReference(prefix: 'APT' | 'ENQ'): string {
  const datePart = getTodayISTDateStr().replace(/-/g, '');
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${datePart}-${randPart}`;
}

function slugify(value: string): string {
  const base = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  const suffix = crypto.randomBytes(2).toString('hex');
  return `${base || 'item'}-${suffix}`;
}

app.get('/robots.txt', (req, res) => {
  const origin = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (req, res) => {
  const origin = process.env['APP_URL'] || `${req.protocol}://${req.get('host')}`;
  const urls = ['/', '/properties', '/services', '/about', '/book', '/manage-booking', '/contact'];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
    .map(
      (u) =>
        `  <url>\n    <loc>${origin}${u}</loc>\n    <changefreq>weekly</changefreq>\n    <priority>${u === '/' ? '1.0' : '0.8'}</priority>\n  </url>`
    )
    .join('\n')}\n</urlset>`;
  res.type('application/xml').send(xml);
});

// Public Bootstrap Data
app.get('/api/bootstrap', async (_req, res) => {
  try {
    await ensureSeeded();
    const [settingsRows, hoursRows, blockedRows, serviceRows, projectRows, propertyRows, testimonialRows] =
      await Promise.all([
        db.select().from(siteSettings).limit(1),
        db.select().from(businessHours).orderBy(asc(businessHours.dayOfWeek)),
        db.select().from(blockedDates).orderBy(asc(blockedDates.blockedDate)),
        db.select().from(services).orderBy(asc(services.sortOrder)),
        db.select().from(projects).orderBy(asc(projects.id)),
        db.select().from(properties).orderBy(desc(properties.isFeatured), asc(properties.id)),
        db.select().from(testimonials).where(eq(testimonials.isVerified, true)).orderBy(desc(testimonials.id)),
      ]);

    const settings = settingsRows[0];
    const demoEnabled = settings?.demoModeEnabled ?? true;

    const visibleProjects = demoEnabled
      ? projectRows
      : projectRows.filter((p) => !p.isDemo);
    const visibleProperties = demoEnabled
      ? propertyRows
      : propertyRows.filter((p) => !p.isDemo);

    res.json({
      settings,
      businessHours: hoursRows,
      blockedDates: blockedRows,
      services: serviceRows.filter((s) => s.isActive),
      projects: visibleProjects,
      properties: visibleProperties,
      testimonials: testimonialRows,
    });
  } catch (error) {
    console.error('Bootstrap fetch failed:', error);
    res.status(500).json({ error: 'Unable to load website data. Please try again shortly.' });
  }
});

// Real-time Available Slots for a Date
app.get('/api/slots', async (req, res) => {
  try {
    await ensureSeeded();
    const dateStr = String(req.query['date'] || '').trim();
    const dayOfWeek = getDayOfWeekFromDateStr(dateStr);
    if (dayOfWeek < 0) {
      res.status(400).json({ error: 'Please select a valid date (YYYY-MM-DD).' });
      return;
    }

    const todayIST = getTodayISTDateStr();
    if (dateStr < todayIST) {
      res.json({
        date: dateStr,
        isOpen: false,
        isBlocked: false,
        reason: 'Past dates cannot be booked.',
        durationMinutes: 45,
        slots: [],
      });
      return;
    }

    const [blocked] = await db
      .select()
      .from(blockedDates)
      .where(eq(blockedDates.blockedDate, dateStr))
      .limit(1);

    if (blocked) {
      res.json({
        date: dateStr,
        isOpen: false,
        isBlocked: true,
        reason: blocked.reason || 'Unavailable due to holiday or site closure.',
        durationMinutes: 45,
        slots: [],
      });
      return;
    }

    const [dayConfig] = await db
      .select()
      .from(businessHours)
      .where(eq(businessHours.dayOfWeek, dayOfWeek))
      .limit(1);

    if (!dayConfig || !dayConfig.isOpen) {
      res.json({
        date: dateStr,
        isOpen: false,
        isBlocked: false,
        reason: `Closed on ${dayConfig?.dayName || 'this day'}.`,
        durationMinutes: dayConfig?.slotDurationMinutes ?? 45,
        slots: [],
      });
      return;
    }

    const existing = await db
      .select({ startTime: appointments.startTime })
      .from(appointments)
      .where(and(eq(appointments.appointmentDate, dateStr), ne(appointments.status, 'Cancelled')));

    const counts: Record<string, number> = {};
    for (const row of existing) {
      counts[row.startTime] = (counts[row.startTime] ?? 0) + 1;
    }

    const slots = computeSlotsForDay({
      dateStr,
      openTime: dayConfig.openTime,
      closeTime: dayConfig.closeTime,
      slotDurationMinutes: dayConfig.slotDurationMinutes,
      bufferMinutes: dayConfig.bufferMinutes,
      maxBookingsPerSlot: dayConfig.maxBookingsPerSlot,
      activeBookingsByStartTime: counts,
    });

    res.json({
      date: dateStr,
      isOpen: true,
      isBlocked: false,
      reason: '',
      durationMinutes: dayConfig.slotDurationMinutes,
      slots,
    });
  } catch (error) {
    console.error('Slot calculation failed:', error);
    res.status(500).json({ error: 'Unable to check real-time availability.' });
  }
});

// Create Appointment (Server-side double-booking prevention inside transaction)
app.post('/api/appointments', async (req, res) => {
  try {
    await ensureSeeded();
    const body = req.body ?? {};
    const appointmentType = String(body.appointmentType || '').trim();
    const propertyId = body.propertyId ? Number(body.propertyId) : null;
    const appointmentDate = String(body.appointmentDate || '').trim();
    const startTime = String(body.startTime || '').trim();
    const customerName = String(body.customerName || '').trim();
    const customerMobile = normalizeMobile(String(body.customerMobile || ''));
    const customerEmail = String(body.customerEmail || '').trim();
    const visitorCount = Number(body.visitorCount || 1);
    const requirements = String(body.requirements || '').trim();

    const allowedTypes = ['Property Site Visit', 'Property Consultation', 'General Enquiry'];
    if (!allowedTypes.includes(appointmentType)) {
      res.status(400).json({ error: 'Please select a valid appointment type.' });
      return;
    }

    const dayOfWeek = getDayOfWeekFromDateStr(appointmentDate);
    if (dayOfWeek < 0 || appointmentDate < getTodayISTDateStr()) {
      res.status(400).json({ error: 'Please select a valid upcoming date.' });
      return;
    }

    if (Number.isNaN(timeToMinutes(startTime))) {
      res.status(400).json({ error: 'Please select a valid time slot.' });
      return;
    }

    if (customerName.length < 2 || customerName.length > 120) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }

    if (!isValidMobile(customerMobile)) {
      res.status(400).json({ error: 'Please enter a valid mobile number (8–15 digits).' });
      return;
    }

    if (!isValidEmail(customerEmail)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    if (!Number.isInteger(visitorCount) || visitorCount < 1 || visitorCount > 20) {
      res.status(400).json({ error: 'Number of visitors must be between 1 and 20.' });
      return;
    }

    let resolvedPropertyTitle = 'General Property Consultation — Devapandalam';
    if (propertyId && Number.isInteger(propertyId)) {
      const [prop] = await db
        .select({ id: properties.id, title: properties.title })
        .from(properties)
        .where(eq(properties.id, propertyId))
        .limit(1);
      if (prop) {
        resolvedPropertyTitle = prop.title;
      }
    }

    const created = await db.transaction(async (tx) => {
      const [blocked] = await tx
        .select()
        .from(blockedDates)
        .where(eq(blockedDates.blockedDate, appointmentDate))
        .limit(1);
      if (blocked) {
        throw { status: 409, message: `Selected date is unavailable: ${blocked.reason}` };
      }

      const [dayConfig] = await tx
        .select()
        .from(businessHours)
        .where(eq(businessHours.dayOfWeek, dayOfWeek))
        .limit(1);
      if (!dayConfig || !dayConfig.isOpen) {
        throw { status: 409, message: 'Selected date is outside business hours.' };
      }

      const activeForDate = await tx
        .select({ startTime: appointments.startTime })
        .from(appointments)
        .where(
          and(
            eq(appointments.appointmentDate, appointmentDate),
            ne(appointments.status, 'Cancelled')
          )
        );

      const counts: Record<string, number> = {};
      for (const row of activeForDate) {
        counts[row.startTime] = (counts[row.startTime] ?? 0) + 1;
      }

      const validSlots = computeSlotsForDay({
        dateStr: appointmentDate,
        openTime: dayConfig.openTime,
        closeTime: dayConfig.closeTime,
        slotDurationMinutes: dayConfig.slotDurationMinutes,
        bufferMinutes: dayConfig.bufferMinutes,
        maxBookingsPerSlot: dayConfig.maxBookingsPerSlot,
        activeBookingsByStartTime: counts,
      });

      const matchingSlot = validSlots.find((s) => s.startTime === startTime);
      if (!matchingSlot || !matchingSlot.available) {
        throw {
          status: 409,
          message: 'That time slot has just been booked or is no longer available. Please choose another slot.',
        };
      }

      const existingCustomers = await tx
        .select()
        .from(customers)
        .where(eq(customers.mobile, customerMobile))
        .limit(1);

      let customerId: number;
      if (existingCustomers[0]) {
        customerId = existingCustomers[0].id;
        await tx
          .update(customers)
          .set({
            fullName: customerName,
            email: customerEmail || existingCustomers[0].email,
            updatedAt: new Date(),
          })
          .where(eq(customers.id, customerId));
      } else {
        const [newCustomer] = await tx
          .insert(customers)
          .values({
            fullName: customerName,
            mobile: customerMobile,
            email: customerEmail,
          })
          .returning();
        customerId = newCustomer!.id;
      }

      const referenceCode = generateReference('APT');
      const [newAppointment] = await tx
        .insert(appointments)
        .values({
          referenceCode,
          customerId,
          propertyId: propertyId && Number.isInteger(propertyId) ? propertyId : null,
          propertyTitle: resolvedPropertyTitle,
          appointmentType,
          appointmentDate,
          startTime: matchingSlot.startTime,
          endTime: matchingSlot.endTime,
          durationMinutes: dayConfig.slotDurationMinutes,
          visitorCount,
          customerName,
          customerMobile,
          customerEmail,
          requirements,
          status: 'Confirmed',
        })
        .returning();

      return newAppointment;
    });

    const supabaseSync = created
      ? await syncAppointmentToSupabase(created)
      : { ok: false };

    res.status(201).json({
      appointment: created,
      supabaseSynced: supabaseSync.ok,
    });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'status' in error && 'message' in error) {
      const errObj = error as { status: number; message: string };
      res.status(errObj.status).json({ error: errObj.message });
      return;
    }
    console.error('Appointment creation failed:', error);
    res.status(500).json({ error: 'Unable to save your appointment. Please try again.' });
  }
});

// Self-service Customer Lookup / Reschedule / Cancel
app.post('/api/appointments/lookup', async (req, res) => {
  try {
    const referenceCode = String(req.body?.referenceCode || '').trim().toUpperCase();
    const mobile = normalizeMobile(String(req.body?.mobile || ''));
    if (!referenceCode || !isValidMobile(mobile)) {
      res.status(400).json({ error: 'Enter both your booking reference code and registered mobile number.' });
      return;
    }

    const [appt] = await db
      .select()
      .from(appointments)
      .where(
        and(eq(appointments.referenceCode, referenceCode), eq(appointments.customerMobile, mobile))
      )
      .limit(1);

    if (!appt) {
      res.status(404).json({
        error: 'No matching appointment found. Please verify your reference code and mobile number.',
      });
      return;
    }

    res.json({ appointment: appt });
  } catch (error) {
    console.error('Lookup failed:', error);
    res.status(500).json({ error: 'Unable to look up your appointment.' });
  }
});

app.post('/api/appointments/reschedule', async (req, res) => {
  try {
    const referenceCode = String(req.body?.referenceCode || '').trim().toUpperCase();
    const mobile = normalizeMobile(String(req.body?.mobile || ''));
    const newDate = String(req.body?.newDate || '').trim();
    const newStartTime = String(req.body?.newStartTime || '').trim();

    const dayOfWeek = getDayOfWeekFromDateStr(newDate);
    if (!referenceCode || !isValidMobile(mobile) || dayOfWeek < 0 || newDate < getTodayISTDateStr()) {
      res.status(400).json({ error: 'Please provide valid booking details and an upcoming date.' });
      return;
    }

    const updated = await db.transaction(async (tx) => {
      const [appt] = await tx
        .select()
        .from(appointments)
        .where(
          and(eq(appointments.referenceCode, referenceCode), eq(appointments.customerMobile, mobile))
        )
        .limit(1);

      if (!appt) {
        throw { status: 404, message: 'Appointment not found.' };
      }
      if (appt.status === 'Cancelled' || appt.status === 'Completed') {
        throw { status: 409, message: `A ${appt.status.toLowerCase()} appointment cannot be rescheduled.` };
      }

      const [blocked] = await tx
        .select()
        .from(blockedDates)
        .where(eq(blockedDates.blockedDate, newDate))
        .limit(1);
      if (blocked) {
        throw { status: 409, message: `Selected date is unavailable: ${blocked.reason}` };
      }

      const [dayConfig] = await tx
        .select()
        .from(businessHours)
        .where(eq(businessHours.dayOfWeek, dayOfWeek))
        .limit(1);
      if (!dayConfig || !dayConfig.isOpen) {
        throw { status: 409, message: 'Business is closed on the selected date.' };
      }

      const activeForDate = await tx
        .select({ id: appointments.id, startTime: appointments.startTime })
        .from(appointments)
        .where(
          and(
            eq(appointments.appointmentDate, newDate),
            ne(appointments.status, 'Cancelled'),
            ne(appointments.id, appt.id)
          )
        );

      const counts: Record<string, number> = {};
      for (const row of activeForDate) {
        counts[row.startTime] = (counts[row.startTime] ?? 0) + 1;
      }

      const validSlots = computeSlotsForDay({
        dateStr: newDate,
        openTime: dayConfig.openTime,
        closeTime: dayConfig.closeTime,
        slotDurationMinutes: dayConfig.slotDurationMinutes,
        bufferMinutes: dayConfig.bufferMinutes,
        maxBookingsPerSlot: dayConfig.maxBookingsPerSlot,
        activeBookingsByStartTime: counts,
      });

      const slot = validSlots.find((s) => s.startTime === newStartTime);
      if (!slot || !slot.available) {
        throw { status: 409, message: 'The selected time slot is unavailable.' };
      }

      const [resRow] = await tx
        .update(appointments)
        .set({
          appointmentDate: newDate,
          startTime: slot.startTime,
          endTime: slot.endTime,
          durationMinutes: dayConfig.slotDurationMinutes,
          status: 'Rescheduled',
          updatedAt: new Date(),
        })
        .where(eq(appointments.id, appt.id))
        .returning();

      return resRow;
    });

    if (updated) {
      await updateAppointmentInSupabase(updated);
    }

    res.json({ appointment: updated });
  } catch (error: unknown) {
    if (error && typeof error === 'object' && 'status' in error && 'message' in error) {
      const errObj = error as { status: number; message: string };
      res.status(errObj.status).json({ error: errObj.message });
      return;
    }
    console.error('Reschedule failed:', error);
    res.status(500).json({ error: 'Unable to reschedule appointment.' });
  }
});

app.post('/api/appointments/cancel', async (req, res) => {
  try {
    const referenceCode = String(req.body?.referenceCode || '').trim().toUpperCase();
    const mobile = normalizeMobile(String(req.body?.mobile || ''));
    const reason = String(req.body?.reason || '').trim();

    if (!referenceCode || !isValidMobile(mobile)) {
      res.status(400).json({ error: 'Reference code and registered mobile number are required.' });
      return;
    }

    const [appt] = await db
      .select()
      .from(appointments)
      .where(
        and(eq(appointments.referenceCode, referenceCode), eq(appointments.customerMobile, mobile))
      )
      .limit(1);

    if (!appt) {
      res.status(404).json({ error: 'Matching appointment not found.' });
      return;
    }

    const [updated] = await db
      .update(appointments)
      .set({
        status: 'Cancelled',
        adminNotes: reason ? `Cancelled by customer: ${reason}` : appt.adminNotes,
        updatedAt: new Date(),
      })
      .where(eq(appointments.id, appt.id))
      .returning();

    if (updated) {
      await updateAppointmentInSupabase(updated);
    }

    res.json({ appointment: updated });
  } catch (error) {
    console.error('Cancellation failed:', error);
    res.status(500).json({ error: 'Unable to cancel appointment.' });
  }
});

// Submit Property or General Enquiry
app.post('/api/enquiries', async (req, res) => {
  try {
    await ensureSeeded();
    const body = req.body ?? {};
    const fullName = String(body.fullName || '').trim();
    const mobile = normalizeMobile(String(body.mobile || ''));
    const email = String(body.email || '').trim();
    const subject = String(body.subject || 'Property Enquiry').trim();
    const message = String(body.message || '').trim();
    const propertyId = body.propertyId ? Number(body.propertyId) : null;

    if (fullName.length < 2 || !isValidMobile(mobile) || !isValidEmail(email) || message.length < 5) {
      res.status(400).json({
        error: 'Please enter your name, a valid mobile number, and your enquiry message.',
      });
      return;
    }

    let propertyTitle = '';
    if (propertyId && Number.isInteger(propertyId)) {
      const [prop] = await db
        .select({ title: properties.title })
        .from(properties)
        .where(eq(properties.id, propertyId))
        .limit(1);
      propertyTitle = prop?.title ?? '';
    }

    const existingCustomers = await db
      .select()
      .from(customers)
      .where(eq(customers.mobile, mobile))
      .limit(1);

    let customerId: number;
    if (existingCustomers[0]) {
      customerId = existingCustomers[0].id;
    } else {
      const [newCust] = await db
        .insert(customers)
        .values({ fullName, mobile, email })
        .returning();
      customerId = newCust!.id;
    }

    const referenceCode = generateReference('ENQ');
    const [created] = await db
      .insert(enquiries)
      .values({
        referenceCode,
        customerId,
        propertyId: propertyId && Number.isInteger(propertyId) ? propertyId : null,
        propertyTitle,
        fullName,
        mobile,
        email,
        subject,
        message,
        status: 'New',
      })
      .returning();

    const supabaseSync = created
      ? await syncEnquiryToSupabase(created)
      : { ok: false };

    res.status(201).json({
      enquiry: created,
      supabaseSynced: supabaseSync.ok,
    });
  } catch (error) {
    console.error('Enquiry creation failed:', error);
    res.status(500).json({ error: 'Unable to submit your enquiry. Please try again.' });
  }
});

// ================= ADMIN ROUTES =================

app.get('/api/admin/me', requireAdmin, (req: AuthRequest, res) => {
  res.json({
    user: {
      uid: req.user?.uid,
      email: req.user?.email,
      displayName: req.dbUser?.displayName || req.user?.name || '',
      role: req.dbUser?.role || 'admin',
    },
  });
});

app.get('/api/admin/overview', requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();
    const [
      appointmentRows,
      enquiryRows,
      customerRows,
      propertyRows,
      projectRows,
      serviceRows,
      hoursRows,
      blockedRows,
      settingsRows,
      testimonialRows,
    ] = await Promise.all([
      db.select().from(appointments).orderBy(desc(appointments.appointmentDate), asc(appointments.startTime)),
      db.select().from(enquiries).orderBy(desc(enquiries.createdAt)),
      db.select().from(customers).orderBy(desc(customers.createdAt)),
      db.select().from(properties).orderBy(asc(properties.id)),
      db.select().from(projects).orderBy(asc(projects.id)),
      db.select().from(services).orderBy(asc(services.sortOrder)),
      db.select().from(businessHours).orderBy(asc(businessHours.dayOfWeek)),
      db.select().from(blockedDates).orderBy(asc(blockedDates.blockedDate)),
      db.select().from(siteSettings).limit(1),
      db.select().from(testimonials).orderBy(desc(testimonials.createdAt)),
    ]);

    const today = getTodayISTDateStr();
    const summary = {
      totalAppointments: appointmentRows.length,
      todayAppointments: appointmentRows.filter(
        (a) => a.appointmentDate === today && a.status !== 'Cancelled'
      ).length,
      upcomingAppointments: appointmentRows.filter(
        (a) => a.appointmentDate >= today && a.status !== 'Cancelled'
      ).length,
      confirmedAppointments: appointmentRows.filter((a) => a.status === 'Confirmed').length,
      pendingAppointments: appointmentRows.filter((a) => a.status === 'Pending').length,
      cancelledAppointments: appointmentRows.filter((a) => a.status === 'Cancelled').length,
      pendingEnquiries: enquiryRows.filter((e) => e.status !== 'Resolved').length,
      totalCustomers: customerRows.length,
    };

    res.json({
      today,
      summary,
      appointments: appointmentRows,
      enquiries: enquiryRows,
      customers: customerRows,
      properties: propertyRows,
      projects: projectRows,
      services: serviceRows,
      businessHours: hoursRows,
      blockedDates: blockedRows,
      settings: settingsRows[0],
      testimonials: testimonialRows,
    });
  } catch (error) {
    console.error('Admin overview failed:', error);
    res.status(500).json({ error: 'Unable to load dashboard overview.' });
  }
});

app.patch('/api/admin/appointments/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const status = String(req.body?.status || '').trim();
    const adminNotes = req.body?.adminNotes !== undefined ? String(req.body.adminNotes) : undefined;
    const allowed = ['Pending', 'Confirmed', 'Completed', 'Cancelled', 'Rescheduled'];

    if (!Number.isInteger(id) || (status && !allowed.includes(status))) {
      res.status(400).json({ error: 'Invalid appointment update request.' });
      return;
    }

    const updatePayload: Partial<typeof appointments.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (status) updatePayload.status = status;
    if (adminNotes !== undefined) updatePayload.adminNotes = adminNotes;

    const [updated] = await db
      .update(appointments)
      .set(updatePayload)
      .where(eq(appointments.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Appointment not found.' });
      return;
    }

    await updateAppointmentInSupabase(updated);

    res.json({ appointment: updated });
  } catch (error) {
    console.error('Appointment update failed:', error);
    res.status(500).json({ error: 'Unable to update appointment.' });
  }
});

app.post('/api/admin/properties', requireAdmin, async (req, res) => {
  try {
    const b = req.body ?? {};
    const title = String(b.title || '').trim();
    const projectName = String(b.projectName || 'Devapandalam Housing Development').trim();
    const location = String(b.location || 'Sirvallur Road, Devapandalam, Tamil Nadu 606402').trim();
    const propertyType = String(b.propertyType || 'Residential Plot').trim();
    const sizeLabel = String(b.sizeLabel || 'To be confirmed').trim();
    const sizeSqFt = b.sizeSqFt ? Number(b.sizeSqFt) : null;
    const priceDisplay = b.priceDisplay ? String(b.priceDisplay).trim() : null;
    const priceNumeric = b.priceNumeric ? Number(b.priceNumeric) : null;
    const availabilityStatus = String(b.availabilityStatus || 'Available').trim();
    const description = String(b.description || '').trim();
    const imageUrl = String(b.imageUrl || '/src/assets/images/plot_development_avenue_1797144995377.jpg').trim();
    const highlights = String(b.highlights || '').trim();
    const isFeatured = Boolean(b.isFeatured);
    const isDemo = Boolean(b.isDemo);

    if (!title || !description) {
      res.status(400).json({ error: 'Property title and description are required.' });
      return;
    }

    const [created] = await db
      .insert(properties)
      .values({
        slug: slugify(title),
        title,
        projectName,
        location,
        propertyType,
        sizeLabel,
        sizeSqFt: sizeSqFt && Number.isFinite(sizeSqFt) ? sizeSqFt : null,
        priceDisplay,
        priceNumeric: priceNumeric && Number.isFinite(priceNumeric) ? priceNumeric : null,
        availabilityStatus,
        description,
        imageUrl,
        highlights,
        isFeatured,
        isDemo,
      })
      .returning();

    res.status(201).json({ property: created });
  } catch (error) {
    console.error('Create property failed:', error);
    res.status(500).json({ error: 'Unable to save property listing.' });
  }
});

app.patch('/api/admin/properties/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid property ID.' });
      return;
    }

    const b = req.body ?? {};
    const updateData: Partial<typeof properties.$inferInsert> = {
      updatedAt: new Date(),
    };
    if (b.title !== undefined) updateData.title = String(b.title).trim();
    if (b.projectName !== undefined) updateData.projectName = String(b.projectName).trim();
    if (b.location !== undefined) updateData.location = String(b.location).trim();
    if (b.propertyType !== undefined) updateData.propertyType = String(b.propertyType).trim();
    if (b.sizeLabel !== undefined) updateData.sizeLabel = String(b.sizeLabel).trim();
    if (b.sizeSqFt !== undefined) updateData.sizeSqFt = b.sizeSqFt ? Number(b.sizeSqFt) : null;
    if (b.priceDisplay !== undefined) updateData.priceDisplay = b.priceDisplay ? String(b.priceDisplay).trim() : null;
    if (b.priceNumeric !== undefined) updateData.priceNumeric = b.priceNumeric ? Number(b.priceNumeric) : null;
    if (b.availabilityStatus !== undefined) updateData.availabilityStatus = String(b.availabilityStatus).trim();
    if (b.description !== undefined) updateData.description = String(b.description).trim();
    if (b.imageUrl !== undefined) updateData.imageUrl = String(b.imageUrl).trim();
    if (b.highlights !== undefined) updateData.highlights = String(b.highlights).trim();
    if (b.isFeatured !== undefined) updateData.isFeatured = Boolean(b.isFeatured);
    if (b.isDemo !== undefined) updateData.isDemo = Boolean(b.isDemo);

    const [updated] = await db
      .update(properties)
      .set(updateData)
      .where(eq(properties.id, id))
      .returning();

    if (!updated) {
      res.status(404).json({ error: 'Property not found.' });
      return;
    }

    res.json({ property: updated });
  } catch (error) {
    console.error('Update property failed:', error);
    res.status(500).json({ error: 'Unable to update property.' });
  }
});

app.delete('/api/admin/properties/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid property ID.' });
      return;
    }
    await db.delete(properties).where(eq(properties.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete property failed:', error);
    res.status(500).json({ error: 'Unable to delete property.' });
  }
});

app.patch('/api/admin/services/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid service ID.' });
      return;
    }
    const b = req.body ?? {};
    const updateData: Partial<typeof services.$inferInsert> = { updatedAt: new Date() };
    if (b.title !== undefined) updateData.title = String(b.title).trim();
    if (b.description !== undefined) updateData.description = String(b.description).trim();
    if (b.isActive !== undefined) updateData.isActive = Boolean(b.isActive);
    if (b.isConfirmed !== undefined) updateData.isConfirmed = Boolean(b.isConfirmed);

    const [updated] = await db
      .update(services)
      .set(updateData)
      .where(eq(services.id, id))
      .returning();
    res.json({ service: updated });
  } catch (error) {
    console.error('Update service failed:', error);
    res.status(500).json({ error: 'Unable to update service.' });
  }
});

app.put('/api/admin/business-hours', requireAdmin, async (req, res) => {
  try {
    const days = Array.isArray(req.body?.days) ? req.body.days : [];
    for (const day of days) {
      const dayOfWeek = Number(day.dayOfWeek);
      if (!Number.isInteger(dayOfWeek) || dayOfWeek < 0 || dayOfWeek > 6) continue;
      await db
        .update(businessHours)
        .set({
          isOpen: Boolean(day.isOpen),
          openTime: String(day.openTime || '09:30'),
          closeTime: String(day.closeTime || '18:00'),
          slotDurationMinutes: Math.max(15, Math.min(240, Number(day.slotDurationMinutes || 45))),
          bufferMinutes: Math.max(0, Math.min(120, Number(day.bufferMinutes || 15))),
          maxBookingsPerSlot: Math.max(1, Math.min(10, Number(day.maxBookingsPerSlot || 1))),
        })
        .where(eq(businessHours.dayOfWeek, dayOfWeek));
    }
    const updatedRows = await db.select().from(businessHours).orderBy(asc(businessHours.dayOfWeek));
    res.json({ businessHours: updatedRows });
  } catch (error) {
    console.error('Update business hours failed:', error);
    res.status(500).json({ error: 'Unable to save business hours.' });
  }
});

app.post('/api/admin/blocked-dates', requireAdmin, async (req, res) => {
  try {
    const blockedDate = String(req.body?.blockedDate || '').trim();
    const reason = String(req.body?.reason || 'Holiday / Site Closure').trim();
    if (getDayOfWeekFromDateStr(blockedDate) < 0) {
      res.status(400).json({ error: 'Valid date (YYYY-MM-DD) is required.' });
      return;
    }
    const [created] = await db
      .insert(blockedDates)
      .values({ blockedDate, reason })
      .onConflictDoUpdate({
        target: blockedDates.blockedDate,
        set: { reason },
      })
      .returning();
    res.status(201).json({ blockedDate: created });
  } catch (error) {
    console.error('Block date failed:', error);
    res.status(500).json({ error: 'Unable to block date.' });
  }
});

app.delete('/api/admin/blocked-dates/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid blocked date ID.' });
      return;
    }
    await db.delete(blockedDates).where(eq(blockedDates.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Unblock date failed:', error);
    res.status(500).json({ error: 'Unable to remove blocked date.' });
  }
});

app.patch('/api/admin/enquiries/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    const status = String(req.body?.status || '').trim();
    if (!Number.isInteger(id) || !['New', 'In Progress', 'Resolved'].includes(status)) {
      res.status(400).json({ error: 'Invalid enquiry update.' });
      return;
    }
    const [updated] = await db
      .update(enquiries)
      .set({ status })
      .where(eq(enquiries.id, id))
      .returning();
    res.json({ enquiry: updated });
  } catch (error) {
    console.error('Update enquiry failed:', error);
    res.status(500).json({ error: 'Unable to update enquiry.' });
  }
});

app.put('/api/admin/site-settings', requireAdmin, async (req, res) => {
  try {
    await ensureSeeded();
    const b = req.body ?? {};
    const [existing] = await db.select().from(siteSettings).limit(1);
    if (!existing) {
      res.status(404).json({ error: 'Site settings record not found.' });
      return;
    }
    const [updated] = await db
      .update(siteSettings)
      .set({
        businessName: b.businessName !== undefined ? String(b.businessName).trim() : existing.businessName,
        isBrandNameVerified:
          b.isBrandNameVerified !== undefined
            ? Boolean(b.isBrandNameVerified)
            : existing.isBrandNameVerified,
        phone: b.phone !== undefined ? String(b.phone).trim() : existing.phone,
        whatsappNumber:
          b.whatsappNumber !== undefined ? String(b.whatsappNumber).trim() : existing.whatsappNumber,
        email: b.email !== undefined ? String(b.email).trim() : existing.email,
        hoursSummary:
          b.hoursSummary !== undefined ? String(b.hoursSummary).trim() : existing.hoursSummary,
        logoUrl: b.logoUrl !== undefined ? String(b.logoUrl).trim() : existing.logoUrl,
        heroHeadline:
          b.heroHeadline !== undefined ? String(b.heroHeadline).trim() : existing.heroHeadline,
        heroSubheadline:
          b.heroSubheadline !== undefined
            ? String(b.heroSubheadline).trim()
            : existing.heroSubheadline,
        aboutIntro: b.aboutIntro !== undefined ? String(b.aboutIntro).trim() : existing.aboutIntro,
        mission: b.mission !== undefined ? String(b.mission).trim() : existing.mission,
        vision: b.vision !== undefined ? String(b.vision).trim() : existing.vision,
        developmentPhilosophy:
          b.developmentPhilosophy !== undefined
            ? String(b.developmentPhilosophy).trim()
            : existing.developmentPhilosophy,
        teamNote: b.teamNote !== undefined ? String(b.teamNote).trim() : existing.teamNote,
        demoModeEnabled:
          b.demoModeEnabled !== undefined ? Boolean(b.demoModeEnabled) : existing.demoModeEnabled,
        updatedAt: new Date(),
      })
      .where(eq(siteSettings.id, existing.id))
      .returning();

    res.json({ settings: updated });
  } catch (error) {
    console.error('Update site settings failed:', error);
    res.status(500).json({ error: 'Unable to update website settings.' });
  }
});

app.post('/api/admin/testimonials', requireAdmin, async (req, res) => {
  try {
    const authorName = String(req.body?.authorName || '').trim();
    const roleOrLocation = String(req.body?.roleOrLocation || '').trim();
    const quote = String(req.body?.quote || '').trim();
    const projectReference = String(req.body?.projectReference || '').trim();

    if (!authorName || !quote) {
      res.status(400).json({ error: 'Author name and verified testimonial quote are required.' });
      return;
    }

    const [created] = await db
      .insert(testimonials)
      .values({
        authorName,
        roleOrLocation: roleOrLocation || 'Verified Property Visitor',
        quote,
        projectReference,
        isVerified: true,
      })
      .returning();

    res.status(201).json({ testimonial: created });
  } catch (error) {
    console.error('Create testimonial failed:', error);
    res.status(500).json({ error: 'Unable to save verified testimonial.' });
  }
});

app.delete('/api/admin/testimonials/:id', requireAdmin, async (req, res) => {
  try {
    const id = Number(req.params['id']);
    if (!Number.isInteger(id)) {
      res.status(400).json({ error: 'Invalid testimonial ID.' });
      return;
    }
    await db.delete(testimonials).where(eq(testimonials.id, id));
    res.json({ deleted: true });
  } catch (error) {
    console.error('Delete testimonial failed:', error);
    res.status(500).json({ error: 'Unable to delete testimonial.' });
  }
});

app.get('/api/admin/supabase-status', requireAdmin, async (_req, res) => {
  try {
    const status = await getSupabaseHealthStatus();
    res.json({
      ...status,
      schemaSql: SUPABASE_SCHEMA_SQL,
    });
  } catch (error) {
    console.error('Supabase status check failed:', error);
    res.status(500).json({ error: 'Unable to check Supabase connection.' });
  }
});

app.post('/api/admin/supabase-sync', requireAdmin, async (_req, res) => {
  try {
    const [apptRows, enqRows, propRows] = await Promise.all([
      db.select().from(appointments).orderBy(asc(appointments.id)),
      db.select().from(enquiries).orderBy(asc(enquiries.id)),
      db.select().from(properties).orderBy(asc(properties.id)),
    ]);
    const result = await bulkSyncToSupabase({
      appointments: apptRows,
      enquiries: enqRows,
      properties: propRows,
    });
    res.json(result);
  } catch (error) {
    console.error('Supabase bulk sync failed:', error);
    res.status(500).json({ error: 'Unable to sync records to Supabase.' });
  }
});

async function startServer() {
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
