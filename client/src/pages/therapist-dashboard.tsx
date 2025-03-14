import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Loader2, CalendarCheck } from "lucide-react";
import { Redirect } from "wouter";
import { Appointment } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useState } from "react";

export default function TherapistDashboard() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());

  const { data: appointments, isLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments/therapist", user?.id],
    enabled: !!user && user.role === "therapist",
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({
      appointmentId,
      status,
    }: {
      appointmentId: number;
      status: string;
    }) => {
      await apiRequest("PATCH", `/api/appointments/${appointmentId}`, { status });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/therapist", user?.id] });
    },
  });

  if (!user || user.role !== "therapist") {
    return <Redirect to="/auth" />;
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  const filteredAppointments = appointments?.filter((apt) => {
    if (!selectedDate) return true;
    const aptDate = new Date(apt.startTime);
    return (
      aptDate.getDate() === selectedDate.getDate() &&
      aptDate.getMonth() === selectedDate.getMonth() &&
      aptDate.getFullYear() === selectedDate.getFullYear()
    );
  });

  return (
    <div className="container mx-auto py-8">
      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Appointment Calendar</CardTitle>
          </CardHeader>
          <CardContent>
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border"
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Today's Statistics</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-2">
                <CalendarCheck className="h-4 w-4 text-muted-foreground" />
                <span>Scheduled: {filteredAppointments?.length || 0}</span>
              </div>
              <div className="flex items-center space-x-2">
                <Badge variant="secondary">
                  Completed:{" "}
                  {
                    filteredAppointments?.filter((a) => a.status === "completed")
                      .length
                  }
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredAppointments?.map((appointment) => (
              <Card key={appointment.id}>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="font-medium">
                        Time:{" "}
                        {new Date(appointment.startTime).toLocaleTimeString()} -{" "}
                        {new Date(appointment.endTime).toLocaleTimeString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Service ID: {appointment.serviceId}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Address: {appointment.address}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge>{appointment.status}</Badge>
                      {appointment.status === "confirmed" && (
                        <Button
                          onClick={() =>
                            updateStatusMutation.mutate({
                              appointmentId: appointment.id,
                              status: "completed",
                            })
                          }
                          disabled={updateStatusMutation.isPending}
                        >
                          {updateStatusMutation.isPending ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            "Mark Complete"
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
