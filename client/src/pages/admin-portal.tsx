import { useAuth } from "@/hooks/use-auth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Users, Calendar, CreditCard } from "lucide-react";
import { useEffect } from "react";
import { useLocation } from "wouter";
import { Appointment, Therapist } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

export default function AdminPortal() {
  const { user, isLoading: authLoading } = useAuth();
  const [, setLocation] = useLocation();

  const { data: appointments, isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments/all"],
    enabled: !!user && user.role === "admin",
  });

  const { data: therapists, isLoading: therapistsLoading } = useQuery<Therapist[]>({
    queryKey: ["/api/therapists"],
    enabled: !!user && user.role === "admin",
  });

  useEffect(() => {
    if (!authLoading && (!user || user.role !== "admin")) {
      setLocation("/auth");
    }
  }, [user, authLoading, setLocation]);

  if (authLoading || appointmentsLoading || therapistsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!user || user.role !== "admin") {
    return null;
  }

  const assignTherapist = async (appointmentId: number, therapistId: number) => {
    await apiRequest("PATCH", `/api/appointments/${appointmentId}`, {
      therapistId,
      status: "confirmed",
    });
  };

  return (
    <div className="container mx-auto py-8">
      <div className="grid gap-6 mb-8 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{appointments?.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Available Therapists</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{therapists?.length || 0}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Payment Status</CardTitle>
            <CreditCard className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {appointments?.filter((a) => a.paymentStatus === "paid").length || 0} Paid
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Service</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Assign Therapist</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments?.map((appointment) => (
                <TableRow key={appointment.id}>
                  <TableCell>
                    {new Date(appointment.startTime).toLocaleDateString()}
                  </TableCell>
                  <TableCell>{appointment.serviceId}</TableCell>
                  <TableCell>{appointment.customerId}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        appointment.status === "completed"
                          ? "default"
                          : appointment.status === "cancelled"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {appointment.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        appointment.paymentStatus === "paid"
                          ? "default"
                          : appointment.paymentStatus === "failed"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {appointment.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {!appointment.therapistId && (
                      <Select
                        onValueChange={(value) =>
                          assignTherapist(appointment.id, parseInt(value))
                        }
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Assign Therapist" />
                        </SelectTrigger>
                        <SelectContent>
                          {therapists?.map((therapist) => (
                            <SelectItem
                              key={therapist.id}
                              value={therapist.id.toString()}
                            >
                              Therapist #{therapist.id}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}