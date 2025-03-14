import { pgTable, text, serial, integer, timestamp, boolean, jsonb } from "drizzle-orm/pg-core";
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
  paymentStatus: text("payment_status", {
    enum: ["pending", "paid", "refunded", "failed"]
  }).notNull(),
  paymentIntentId: text("payment_intent_id"),
  notes: text("notes"),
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

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Service = typeof services.$inferSelect;
export type Therapist = typeof therapists.$inferSelect;
export type Appointment = typeof appointments.$inferSelect;
