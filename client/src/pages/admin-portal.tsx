import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Users, Calendar, CreditCard, Plus } from "lucide-react";
import { Redirect } from "wouter";
import { Appointment, Therapist } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AdminPortal() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: appointments, isLoading: appointmentsLoading } = useQuery<Appointment[]>({
    queryKey: ["/api/appointments/all"],
    enabled: !!user && user.role === "admin",
  });

  const { data: therapists, isLoading: therapistsLoading } = useQuery<Therapist[]>({
    queryKey: ["/api/therapists"],
    enabled: !!user && user.role === "admin",
  });

  const createTestBookingMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/test/booking", {});
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/appointments/all"] });
      toast({
        title: "Test Booking Created",
        description: "A new booking has been created and auto-assigned to an available therapist.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Booking failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  if (!user || user.role !== "admin") {
    return <Redirect to="/auth" />;
  }

  if (appointmentsLoading || therapistsLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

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

      <div className="flex justify-end mb-4">
        <Button
          onClick={() => createTestBookingMutation.mutate()}
          disabled={createTestBookingMutation.isPending}
        >
          {createTestBookingMutation.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin mr-2" />
          ) : (
            <Plus className="h-4 w-4 mr-2" />
          )}
          Create Test Booking
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Appointments</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date & Time</TableHead>
                <TableHead>Service ID</TableHead>
                <TableHead>Customer ID</TableHead>
                <TableHead>Therapist ID</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>Address</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {appointments?.map((appointment) => (
                <TableRow key={appointment.id}>
                  <TableCell>
                    {new Date(appointment.startTime).toLocaleString()}
                  </TableCell>
                  <TableCell>{appointment.serviceId}</TableCell>
                  <TableCell>{appointment.customerId}</TableCell>
                  <TableCell>
                    {appointment.therapistId || <Badge variant="outline">Unassigned</Badge>}
                  </TableCell>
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
                  <TableCell>{appointment.address}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}