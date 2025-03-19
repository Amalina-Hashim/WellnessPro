import type { Store } from "express-session";
import type { User, InsertUser, Service, Therapist, Appointment, SystemConfig, LocationSurcharge } from "@shared/schema";

export interface IStorage {
  sessionStore: Store;
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getService(id: number): Promise<Service | undefined>;
  getAllServices(): Promise<Service[]>;
  getTherapist(id: number): Promise<Therapist | undefined>;
  getAllTherapists(): Promise<Therapist[]>;
  getAppointment(id: number): Promise<Appointment | undefined>;
  getAllAppointments(): Promise<Appointment[]>;
  createAppointment(appointment: Omit<Appointment, "id">): Promise<Appointment>;
  updateAppointment(id: number, appointment: Partial<Appointment>): Promise<Appointment | undefined>;
  getAppointmentsByTherapist(therapistId: number): Promise<Appointment[]>;
  getAppointmentsByCustomer(customerId: number): Promise<Appointment[]>;
  getSystemConfig(): Promise<SystemConfig>;
  updateSystemConfig(config: Partial<SystemConfig>): Promise<SystemConfig>;
  getAllSurcharges(): Promise<LocationSurcharge[]>;
  createSurcharge(surcharge: Omit<LocationSurcharge, "id">): Promise<LocationSurcharge>;
  deleteSurcharge(id: number): Promise<void>;
}
