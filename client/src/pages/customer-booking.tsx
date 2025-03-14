import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";
import { Service } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";
import { loadStripe } from "@stripe/stripe-js";

if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
  throw new Error("VITE_STRIPE_PUBLIC_KEY is required");
}

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY);

export default function CustomerBooking() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedService, setSelectedService] = useState<Service | null>(null);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();
  const [address, setAddress] = useState("");

  const { data: services, isLoading: servicesLoading } = useQuery<Service[]>({
    queryKey: ["/api/services"],
  });

  const createAppointmentMutation = useMutation({
    mutationFn: async (appointmentData: {
      serviceId: number;
      startTime: Date;
      address: string;
    }) => {
      const response = await apiRequest("POST", "/api/appointments", appointmentData);
      return response.json();
    },
    onSuccess: async (data) => {
      const stripe = await stripePromise;
      if (!stripe) throw new Error("Stripe failed to load");

      const { error } = await stripe.confirmPayment({
        elements: {
          payment_method: {
            card: {
              token: data.clientSecret,
            },
          },
        },
        confirmParams: {
          return_url: window.location.href,
        },
      });

      if (error) {
        toast({
          title: "Payment failed",
          description: error.message,
          variant: "destructive",
        });
      } else {
        toast({
          title: "Booking successful",
          description: "Your appointment has been scheduled",
        });
        queryClient.invalidateQueries({ queryKey: ["/api/appointments/customer", user?.id] });
      }
    },
  });

  if (servicesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const handleBooking = () => {
    if (!selectedService || !selectedDate || !address) {
      toast({
        title: "Missing information",
        description: "Please fill in all required fields",
        variant: "destructive",
      });
      return;
    }

    createAppointmentMutation.mutate({
      serviceId: selectedService.id,
      startTime: selectedDate,
      address,
    });
  };

  return (
    <div className="container mx-auto py-8">
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardHeader>
            <CardTitle>Book a Service</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Select Service</h3>
              <RadioGroup
                onValueChange={(value) =>
                  setSelectedService(
                    services?.find((s) => s.id === parseInt(value)) || null
                  )
                }
              >
                {services?.map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center space-x-2 mb-2"
                  >
                    <RadioGroupItem value={service.id.toString()} id={`service-${service.id}`} />
                    <Label htmlFor={`service-${service.id}`}>
                      {service.name} - ${service.price / 100}
                      {service.isPackage && " (Package)"}
                    </Label>
                  </div>
                ))}
              </RadioGroup>
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-medium mb-4">Select Date & Time</h3>
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={setSelectedDate}
                className="rounded-md border"
                disabled={(date) => date < new Date()}
              />
            </div>

            <Separator />

            <div>
              <h3 className="text-lg font-medium mb-4">Service Address</h3>
              <Input
                placeholder="Enter your address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>

            <Separator />

            <div className="flex justify-between items-center">
              <div>
                <p className="font-medium">Total Amount:</p>
                <p className="text-2xl font-bold">
                  ${selectedService ? selectedService.price / 100 : 0}
                </p>
              </div>
              <Button
                onClick={handleBooking}
                disabled={createAppointmentMutation.isPending}
              >
                {createAppointmentMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  "Book Now"
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
