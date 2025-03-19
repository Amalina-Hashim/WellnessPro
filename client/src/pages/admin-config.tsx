import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Loader2, Plus, Trash } from "lucide-react";
import { Form, FormField, FormItem, FormLabel, FormControl, FormMessage } from "@/components/ui/form";
import { SystemConfig, LocationSurcharge, insertSystemConfigSchema, insertLocationSurchargeSchema } from "@shared/schema";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

export default function AdminConfig() {
  const { user } = useAuth();
  const { toast } = useToast();

  const { data: config, isLoading: configLoading } = useQuery<SystemConfig>({
    queryKey: ["/api/config"],
    enabled: !!user && user.role === "admin",
  });

  const { data: surcharges, isLoading: surchargesLoading } = useQuery<LocationSurcharge[]>({
    queryKey: ["/api/surcharges"],
    enabled: !!user && user.role === "admin",
  });

  const form = useForm({
    resolver: zodResolver(insertSystemConfigSchema),
    defaultValues: {
      travelBufferMinutes: config?.travelBufferMinutes || 30,
      platformFeePercent: config?.platformFeePercent || 10,
      gstPercent: config?.gstPercent || 8,
      updatedBy: user?.id || 0,
    },
  });

  const updateConfigMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/config", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/config"] });
      toast({
        title: "Settings Updated",
        description: "System configuration has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Update failed",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const [newSurcharge, setNewSurcharge] = useState({
    postalCodeStart: "",
    postalCodeEnd: "",
    surchargeAmount: 0,
    description: "",
  });

  const addSurchargeMutation = useMutation({
    mutationFn: async (data: any) => {
      const res = await apiRequest("POST", "/api/surcharges", data);
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/surcharges"] });
      setNewSurcharge({
        postalCodeStart: "",
        postalCodeEnd: "",
        surchargeAmount: 0,
        description: "",
      });
      toast({
        title: "Surcharge Added",
        description: "Location surcharge has been added successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to add surcharge",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteSurchargeMutation = useMutation({
    mutationFn: async (id: number) => {
      await apiRequest("DELETE", `/api/surcharges/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/surcharges"] });
      toast({
        title: "Surcharge Deleted",
        description: "Location surcharge has been removed.",
      });
    },
  });

  if (!user || user.role !== "admin") {
    return null;
  }

  if (configLoading || surchargesLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>System Configuration</CardTitle>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit((data) => updateConfigMutation.mutate(data))} className="space-y-6">
              <div className="grid gap-4 md:grid-cols-3">
                <FormField
                  control={form.control}
                  name="travelBufferMinutes"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Travel Buffer Time (minutes)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="platformFeePercent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Platform Fee (%)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="gstPercent"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>GST (%)</FormLabel>
                      <FormControl>
                        <Input type="number" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <Button type="submit" disabled={updateConfigMutation.isPending}>
                {updateConfigMutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}
                Save Configuration
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Location Surcharges</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4">
            <div className="grid gap-4 md:grid-cols-4">
              <Input
                placeholder="Start Postal Code"
                value={newSurcharge.postalCodeStart}
                onChange={(e) => setNewSurcharge({ ...newSurcharge, postalCodeStart: e.target.value })}
              />
              <Input
                placeholder="End Postal Code"
                value={newSurcharge.postalCodeEnd}
                onChange={(e) => setNewSurcharge({ ...newSurcharge, postalCodeEnd: e.target.value })}
              />
              <Input
                type="number"
                placeholder="Surcharge Amount (cents)"
                value={newSurcharge.surchargeAmount}
                onChange={(e) => setNewSurcharge({ ...newSurcharge, surchargeAmount: parseInt(e.target.value) || 0 })}
              />
              <Input
                placeholder="Description"
                value={newSurcharge.description}
                onChange={(e) => setNewSurcharge({ ...newSurcharge, description: e.target.value })}
              />
            </div>
            <Button
              onClick={() => addSurchargeMutation.mutate(newSurcharge)}
              disabled={addSurchargeMutation.isPending}
              className="w-full md:w-auto"
            >
              {addSurchargeMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
              ) : (
                <Plus className="h-4 w-4 mr-2" />
              )}
              Add Surcharge
            </Button>

            <div className="mt-4">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left">Postal Code Range</th>
                    <th className="text-left">Surcharge</th>
                    <th className="text-left">Description</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {surcharges?.map((surcharge) => (
                    <tr key={surcharge.id} className="border-t">
                      <td className="py-2">
                        {surcharge.postalCodeStart} - {surcharge.postalCodeEnd}
                      </td>
                      <td className="py-2">${(surcharge.surchargeAmount / 100).toFixed(2)}</td>
                      <td className="py-2">{surcharge.description}</td>
                      <td className="py-2 text-right">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => deleteSurchargeMutation.mutate(surcharge.id)}
                        >
                          <Trash className="h-4 w-4" />
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
