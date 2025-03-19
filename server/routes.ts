import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import Stripe from "stripe";
import { z } from "zod";
import { insertAppointmentSchema } from "@shared/schema";
import { SystemConfig, LocationSurcharge } from "@shared/schema";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is required");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16" as any, // Cast to any to bypass type check
});

async function getAvailableTimeSlots(serviceId: number, date: Date) {
  const service = await storage.getService(serviceId);
  const therapists = await storage.getAllTherapists();
  if (!service) throw new Error("Service not found");

  // Business hours 9 AM to 5 PM
  const startHour = 9;
  const endHour = 17;
  const slotDuration = service.duration; // in minutes
  const slots = [];

  for (let hour = startHour; hour < endHour; hour++) {
    const slotStart = new Date(date);
    slotStart.setHours(hour, 0, 0, 0);

    const slotEnd = new Date(slotStart);
    slotEnd.setMinutes(slotStart.getMinutes() + slotDuration);

    // Count available booking slots for this time period
    let availableSlots = 0;

    // Check each therapist's availability
    for (const therapist of therapists) {
      // Check if therapist has the required specialty
      if (!(therapist.specialties || []).includes(service.name)) {
        continue;
      }

      // Get therapist's appointments for the day
      const appointments = await storage.getAppointmentsByTherapist(therapist.id);

      // Count overlapping appointments
      const overlappingBookings = appointments.filter(apt => {
        const aptStart = new Date(apt.startTime);
        const aptEnd = new Date(apt.endTime);
        return (
          (slotStart >= aptStart && slotStart < aptEnd) ||
          (slotEnd > aptStart && slotEnd <= aptEnd)
        );
      }).length;

      // If therapist can take more bookings in this slot
      if (overlappingBookings < service.maxBookingsPerSlot) {
        availableSlots += (service.maxBookingsPerSlot - overlappingBookings);
      }
    }

    if (availableSlots > 0) {
      slots.push({
        startTime: slotStart.toISOString(),
        endTime: slotEnd.toISOString(),
        availableSlots
      });
    }
  }

  return slots;
}

async function findAvailableTherapist(serviceId: number, startTime: Date, endTime: Date) {
  const therapists = await storage.getAllTherapists();
  const service = await storage.getService(serviceId);
  const config = await storage.getSystemConfig();

  if (!service) {
    throw new Error("Service not found");
  }

  // Convert buffer time to milliseconds
  const bufferMs = config.travelBufferMinutes * 60 * 1000;

  // Filter therapists who:
  // 1. Are qualified for the service (have the specialty)
  // 2. Are available during the requested time slot
  // 3. Haven't exceeded maxBookingsPerSlot for this time period
  // 4. Have enough travel buffer time between appointments
  const availableTherapists = await Promise.all(
    therapists.map(async (therapist) => {
      // Check if therapist has the required specialty
      if (!(therapist.specialties || []).includes(service.name)) {
        return null;
      }

      // Get therapist's appointments for the day
      const appointments = await storage.getAppointmentsByTherapist(therapist.id);

      // Count overlapping appointments for this time slot
      const overlappingBookings = appointments.filter(apt => {
        const aptStart = new Date(apt.startTime);
        const aptEnd = new Date(apt.endTime);

        // Also check buffer time before and after the appointment
        const aptStartWithBuffer = new Date(aptStart.getTime() - bufferMs);
        const aptEndWithBuffer = new Date(aptEnd.getTime() + bufferMs);

        return (
          (startTime >= aptStartWithBuffer && startTime < aptEndWithBuffer) ||
          (endTime > aptStartWithBuffer && endTime <= aptEndWithBuffer)
        );
      }).length;

      // Check if therapist has reached max bookings for this slot
      if (overlappingBookings >= service.maxBookingsPerSlot) {
        return null;
      }

      // Count appointments for load balancing
      const appointmentCount = appointments.length;

      return {
        therapist,
        appointmentCount
      };
    })
  );

  // Filter out unavailable therapists and sort by workload
  const available = availableTherapists
    .filter(Boolean)
    .sort((a, b) => a!.appointmentCount - b!.appointmentCount);

  return available[0]?.therapist || null;
}

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  // Add new routes for configuration
  app.get("/api/config", async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(401).send("Unauthorized");
    }
    const config = await storage.getSystemConfig();
    res.json(config);
  });

  app.post("/api/config", async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(401).send("Unauthorized");
    }
    const config = await storage.updateSystemConfig({
      ...req.body,
      updatedBy: req.user.id,
      lastUpdated: new Date(),
    });
    res.json(config);
  });

  app.get("/api/surcharges", async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(401).send("Unauthorized");
    }
    const surcharges = await storage.getAllSurcharges();
    res.json(surcharges);
  });

  app.post("/api/surcharges", async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(401).send("Unauthorized");
    }
    const surcharge = await storage.createSurcharge(req.body);
    res.json(surcharge);
  });

  app.delete("/api/surcharges/:id", async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(401).send("Unauthorized");
    }
    await storage.deleteSurcharge(Number(req.params.id));
    res.sendStatus(200);
  });

  app.get("/api/services", async (_req, res) => {
    const services = await storage.getAllServices();
    res.json(services);
  });

  app.get("/api/therapists", async (_req, res) => {
    const therapists = await storage.getAllTherapists();
    res.json(therapists);
  });

  app.get("/api/available-slots", async (req, res) => {
    const { serviceId, date } = req.query;
    if (!serviceId || !date) {
      return res.status(400).json({ error: "Service ID and date are required" });
    }

    try {
      const slots = await getAvailableTimeSlots(Number(serviceId), new Date(date as string));
      res.json(slots);
    } catch (error) {
      res.status(500).json({ error: "Failed to get available slots" });
    }
  });

  app.post("/api/appointments", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const service = await storage.getService(req.body.serviceId);
    if (!service) {
      return res.status(404).send("Service not found");
    }

    try {
      // Calculate end time based on service duration
      const startTime = new Date(req.body.startTime);
      const endTime = new Date(startTime.getTime() + service.duration * 60000);

      // Find available therapist
      const therapist = await findAvailableTherapist(service.id, startTime, endTime);
      if (!therapist) {
        return res.status(400).json({
          error: "No therapists available for this time slot"
        });
      }

      // Create payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: service.price,
        currency: "usd",
        automatic_payment_methods: {
          enabled: true,
        },
      });

      // Create appointment with assigned therapist
      const appointment = await storage.createAppointment({
        ...req.body,
        customerId: req.user.id,
        therapistId: therapist.id,
        endTime: endTime.toISOString(),
        paymentStatus: "pending",
        paymentIntentId: paymentIntent.id,
        status: "confirmed", // Auto-confirmed since therapist is auto-assigned
      });

      res.json({
        appointment,
        clientSecret: paymentIntent.client_secret,
      });
    } catch (error) {
      console.error('Appointment creation error:', error);
      res.status(500).json({ error: "Failed to create appointment" });
    }
  });

  app.get("/api/appointments/therapist/:id", async (req, res) => {
    const appointments = await storage.getAppointmentsByTherapist(Number(req.params.id));
    res.json(appointments);
  });

  app.get("/api/appointments/customer/:id", async (req, res) => {
    const appointments = await storage.getAppointmentsByCustomer(Number(req.params.id));
    res.json(appointments);
  });

  app.patch("/api/appointments/:id", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const appointment = await storage.getAppointment(Number(req.params.id));
    if (!appointment) {
      return res.status(404).send("Appointment not found");
    }

    const updated = await storage.updateAppointment(Number(req.params.id), req.body);
    res.json(updated);
  });

  app.post("/api/test/booking", async (req, res) => {
    if (!req.user) {
      return res.status(401).send("Unauthorized");
    }

    const { serviceId = 1, date, time, address = "123 Test Street" } = req.body;

    const service = await storage.getService(serviceId);
    if (!service) {
      return res.status(404).send("Service not found");
    }

    try {
      // Parse date and time
      const startTime = new Date(date);
      if (time) {
        const [hours, minutes] = time.split(':').map(Number);
        startTime.setUTCHours(hours, minutes, 0, 0);
      } else {
        startTime.setUTCHours(10, 0, 0, 0);
      }

      const endTime = new Date(startTime.getTime() + service.duration * 60000);

      // Find available therapist
      const therapist = await findAvailableTherapist(service.id, startTime, endTime);
      if (!therapist) {
        return res.status(400).json({
          error: "No therapists available for this time slot"
        });
      }

      // Create test appointment
      const appointment = await storage.createAppointment({
        customerId: req.user.id,
        therapistId: therapist.id,
        serviceId: service.id,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        status: "confirmed",
        address,
        paymentStatus: "pending",
        paymentIntentId: "test_payment_intent",
        notes: "Test booking for auto-assignment"
      });

      res.json({
        appointment,
        assignedTherapist: therapist,
        service
      });
    } catch (error) {
      console.error('Test booking error:', error);
      res.status(500).json({ error: "Failed to create test booking" });
    }
  });

  app.get("/api/appointments/all", async (req, res) => {
    if (!req.user || req.user.role !== "admin") {
      return res.status(401).send("Unauthorized");
    }

    // Get all appointments using storage method instead of accessing private property
    const appointments = await storage.getAllAppointments();
    res.json(appointments);
  });

  const ONEMAP_API = "https://www.onemap.gov.sg/api/common/elastic/search";
  app.get("/api/address-search", async (req, res) => {
    const { query } = req.query;
    if (!query) {
      return res.status(400).json({ error: "Search query is required" });
    }

    try {
      console.log("Making OneMap API request for query:", query);
      console.log("API Token available:", !!process.env.ONEMAP_API_TOKEN);

      const apiUrl = `${ONEMAP_API}?searchVal=${encodeURIComponent(
        query as string
      )}&returnGeom=Y&getAddrDetails=Y`;

      console.log("API URL:", apiUrl);
      const response = await fetch(apiUrl, {
        headers: {
          'Authorization': `Bearer ${process.env.ONEMAP_API_TOKEN}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        }
      });

      if (!response.ok) {
        console.error("OneMap API error response:", response.status, response.statusText);
        const errorText = await response.text();
        console.error("Error details:", errorText);
        throw new Error(`OneMap API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      console.log("OneMap API success response:", data);
      res.json({ results: data.results || [] });
    } catch (error) {
      console.error("OneMap API error:", error);
      res.status(500).json({ error: String(error) });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}