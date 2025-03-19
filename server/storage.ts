import { IStorage } from "./types";
import { User, InsertUser, Service, Therapist, Appointment, SystemConfig, LocationSurcharge } from "@shared/schema";
import createMemoryStore from "memorystore";
import session from "express-session";

const MemoryStore = createMemoryStore(session);

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private services: Map<number, Service>;
  private therapists: Map<number, Therapist>;
  private appointments: Map<number, Appointment>;
  private config: SystemConfig;
  private surcharges: Map<number, LocationSurcharge>;
  sessionStore: session.Store;
  currentId: number;

  constructor() {
    this.users = new Map();
    this.services = new Map();
    this.therapists = new Map();
    this.appointments = new Map();
    this.surcharges = new Map();
    this.currentId = 1;
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000,
    });

    // Initialize sample data
    this.initializeServices();
    this.initializeTherapists();
    this.initializeConfig();
  }

  private initializeConfig() {
    this.config = {
      id: this.currentId++,
      travelBufferMinutes: 30,
      platformFeePercent: 10,
      gstPercent: 8,
      lastUpdated: new Date(),
      updatedBy: 1,
    };
  }

  private initializeServices() {
    const sampleServices: Omit<Service, "id">[] = [
      {
        name: "Traditional Massage",
        description: "60-minute relaxing massage therapy",
        duration: 60,
        price: 8000, // $80.00
        isPackage: false,
        maxBookingsPerSlot: 1
      },
      {
        name: "Premium Wellness Package",
        description: "5 sessions of massage therapy with premium oils",
        duration: 90,
        price: 35000, // $350.00
        isPackage: true,
        maxBookingsPerSlot: 1
      },
      {
        name: "Express Massage",
        description: "30-minute quick relaxation massage",
        duration: 30,
        price: 4500, // $45.00
        isPackage: false,
        maxBookingsPerSlot: 2
      }
    ];

    sampleServices.forEach(service => {
      const id = this.currentId++;
      this.services.set(id, { ...service, id });
    });
  }

  private initializeTherapists() {
    const sampleTherapists: Omit<Therapist, "id">[] = [
      {
        userId: 1,
        specialties: ["Traditional Massage", "Express Massage"],
        availability: {
          monday: ["09:00-17:00"],
          tuesday: ["09:00-17:00"],
          wednesday: ["09:00-17:00"],
          thursday: ["09:00-17:00"],
          friday: ["09:00-17:00"]
        }
      },
      {
        userId: 2,
        specialties: ["Premium Wellness Package", "Traditional Massage"],
        availability: {
          monday: ["10:00-18:00"],
          tuesday: ["10:00-18:00"],
          wednesday: ["10:00-18:00"],
          thursday: ["10:00-18:00"],
          friday: ["10:00-18:00"]
        }
      }
    ];

    sampleTherapists.forEach(therapist => {
      const id = this.currentId++;
      this.therapists.set(id, { ...therapist, id });
    });
  }

  async getSystemConfig(): Promise<SystemConfig> {
    return this.config;
  }

  async updateSystemConfig(config: Partial<SystemConfig>): Promise<SystemConfig> {
    this.config = { ...this.config, ...config, lastUpdated: new Date() };
    return this.config;
  }

  async getAllSurcharges(): Promise<LocationSurcharge[]> {
    return Array.from(this.surcharges.values());
  }

  async createSurcharge(surcharge: Omit<LocationSurcharge, "id">): Promise<LocationSurcharge> {
    const id = this.currentId++;
    const newSurcharge = { ...surcharge, id };
    this.surcharges.set(id, newSurcharge);
    return newSurcharge;
  }

  async deleteSurcharge(id: number): Promise<void> {
    this.surcharges.delete(id);
  }

  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentId++;
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getService(id: number): Promise<Service | undefined> {
    return this.services.get(id);
  }

  async getAllServices(): Promise<Service[]> {
    return Array.from(this.services.values());
  }

  async getTherapist(id: number): Promise<Therapist | undefined> {
    return this.therapists.get(id);
  }

  async getAllTherapists(): Promise<Therapist[]> {
    return Array.from(this.therapists.values());
  }

  async getAppointment(id: number): Promise<Appointment | undefined> {
    return this.appointments.get(id);
  }

  async createAppointment(appointment: Omit<Appointment, "id">): Promise<Appointment> {
    const id = this.currentId++;
    const newAppointment = { ...appointment, id };
    this.appointments.set(id, newAppointment);
    return newAppointment;
  }

  async updateAppointment(id: number, appointment: Partial<Appointment>): Promise<Appointment | undefined> {
    const existing = this.appointments.get(id);
    if (!existing) return undefined;

    const updated = { ...existing, ...appointment };
    this.appointments.set(id, updated);
    return updated;
  }

  async getAppointmentsByTherapist(therapistId: number): Promise<Appointment[]> {
    return Array.from(this.appointments.values()).filter(
      (apt) => apt.therapistId === therapistId
    );
  }

  async getAppointmentsByCustomer(customerId: number): Promise<Appointment[]> {
    return Array.from(this.appointments.values()).filter(
      (apt) => apt.customerId === customerId
    );
  }

  async getAllAppointments(): Promise<Appointment[]> {
    return Array.from(this.appointments.values());
  }
}

export const storage = new MemStorage();