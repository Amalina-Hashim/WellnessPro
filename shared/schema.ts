import { pgTable, text, serial, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ["admin", "therapist", "customer"] }).notNull(),
  name: text("name").notNull(),
  email: text("email").notNull(),
  phone: text("phone").notNull(),
});

export const services = pgTable("services", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description").notNull(),
  duration: integer("duration").notNull(),
  price: integer("price").notNull(),
  isPackage: boolean("is_package").notNull().default(false),
  maxBookingsPerSlot: integer("max_bookings_per_slot").notNull().default(1),
});

export const therapists = pgTable("therapists", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  specialties: text("specialties").array(),
  availability: jsonb("availability").notNull(),
});

export const appointments = pgTable("appointments", {
  id: serial("id").primaryKey(),
  customerId: integer("customer_id").notNull(),
  therapistId: integer("therapist_id"),
  serviceId: integer("service_id").notNull(),
  startTime: timestamp("start_time").notNull(),
  endTime: timestamp("end_time").notNull(),
  status: text("status", {
    enum: ["pending", "confirmed", "completed", "cancelled"]
  }).notNull(),
  address: text("address").notNull(),
  postalCode: text("postal_code"),
  paymentStatus: text("payment_status", {
    enum: ["pending", "paid", "refunded", "failed"]
  }).notNull(),
  paymentIntentId: text("payment_intent_id"),
  notes: text("notes"),
});

export const systemConfig = pgTable("system_config", {
  id: serial("id").primaryKey(),
  travelBufferMinutes: integer("travel_buffer_minutes").notNull().default(30),
  platformFeePercent: integer("platform_fee_percent").notNull().default(10),
  gstPercent: integer("gst_percent").notNull().default(8),
  lastUpdated: timestamp("last_updated").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedBy: integer("updated_by").notNull(),
});

export const locationSurcharge = pgTable("location_surcharge", {
  id: serial("id").primaryKey(),
  postalCodeStart: text("postal_code_start").notNull(),
  postalCodeEnd: text("postal_code_end").notNull(),
  surchargeAmount: integer("surcharge_amount").notNull(),
  description: text("description").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
  role: true,
  name: true,
  email: true,
  phone: true,
});

export const insertServiceSchema = createInsertSchema(services);
export const insertTherapistSchema = createInsertSchema(therapists);
export const insertAppointmentSchema = createInsertSchema(appointments);

export const insertSystemConfigSchema = createInsertSchema(systemConfig).pick({
  travelBufferMinutes: true,
  platformFeePercent: true,
  gstPercent: true,
  updatedBy: true,
});

export const insertLocationSurchargeSchema = createInsertSchema(locationSurcharge);

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Therapist = typeof therapists.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
export type SystemConfig = typeof systemConfig.$inferSelect;
export type LocationSurcharge = typeof locationSurcharge.$inferSelect;