import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import Stripe from "stripe";
import { z } from "zod";
import { insertAppointmentSchema } from "@shared/schema";

if (!process.env.STRIPE_SECRET_KEY) {
  throw new Error("STRIPE_SECRET_KEY is required");
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2023-10-16",
});

export async function registerRoutes(app: Express): Promise<Server> {
  setupAuth(app);

  app.get("/api/services", async (_req, res) => {
    const services = await storage.getAllServices();
    res.json(services);
  });

  app.get("/api/therapists", async (_req, res) => {
    const therapists = await storage.getAllTherapists();
    res.json(therapists);
  });

  app.get("/api/appointments/therapist/:id", async (req, res) => {
    const appointments = await storage.getAppointmentsByTherapist(Number(req.params.id));
    res.json(appointments);
  });

  app.get("/api/appointments/customer/:id", async (req, res) => {
    const appointments = await storage.getAppointmentsByCustomer(Number(req.params.id));
    res.json(appointments);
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
      const paymentIntent = await stripe.paymentIntents.create({
        amount: service.price,
        currency: "usd",
        automatic_payment_methods: {
          enabled: true,
        },
      });

      const appointment = await storage.createAppointment({
        ...req.body,
        customerId: req.user.id,
        paymentStatus: "pending",
        paymentIntentId: paymentIntent.id,
        status: "pending",
      });

      res.json({
        appointment,
        clientSecret: paymentIntent.client_secret,
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to create payment intent" });
    }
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

  const httpServer = createServer(app);
  return httpServer;
}
