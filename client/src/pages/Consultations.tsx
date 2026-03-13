import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar, Stethoscope, User, Pill, Loader2, X, Edit2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { api, useUpdateVisit } from "@/hooks/use-medical";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";
import { VISIT_TYPES } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

interface Visit {
  id: number;
  patientId: number;
  doctorId: number;
  date: string;
  type: string;
  symptoms: string;
  diagnosis: string;
  patient?: { id: number; fullName: string; rank?: string };
  doctor?: { id: number; fullName: string };
}

const VISIT_TYPE_LABELS: Record<string, string> = {
  consultation: "Consultation",
  dental: "Dentaire",
  surgery: "Chirurgie",
  vaccination: "Vaccination",
  checkup: "Visite de routine",
};

export default function Consultations() {
  const { user } = useAuth();
  const [selectedDate, setSelectedDate] = useState("");
  const [selectedType, setSelectedType] = useState("");
  const [sortOrder, setSortOrder] = useState<"newest" | "oldest">("newest");

  // Fetch all visits across all patients
  const { data: visits = [], isLoading } = useQuery({
    queryKey: ["/api/visits"],
    queryFn: async () => {
      const res = await fetch("/api/visits");
      if (!res.ok) throw new Error("Impossible de charger les consultations");
      return res.json();
    },
  });

  // Filter and sort visits
  const filteredVisits = [...visits]
    .filter((visit) => {
      // Main doctor sees all, others see only their own
      if (user?.role !== "main_doctor" && visit.doctorId !== user?.id) return false;
      
      // Filter by selected date (single day)
      if (selectedDate) {
        const visitDate = new Date(visit.date);
        const selected = new Date(selectedDate);
        // Compare only the year, month, and day
        if (visitDate.getUTCFullYear() !== selected.getUTCFullYear() ||
            visitDate.getUTCMonth() !== selected.getUTCMonth() ||
            visitDate.getUTCDate() !== selected.getUTCDate()) {
          return false;
        }
      }
      
      // Filter by visit type
      if (selectedType && selectedType !== "all" && visit.type !== selectedType) {
        return false;
      }
      
      return true;
    })
    .sort((a, b) => {
      const timeA = new Date(a.date).getTime();
      const timeB = new Date(b.date).getTime();
      return sortOrder === "newest" ? timeB - timeA : timeA - timeB;
    });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-primary animate-spin" />
          <p className="text-muted-foreground">Chargement des consultations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Consultations</h1>
        <p className="text-muted-foreground mt-2">
          Liste complète des consultations médicales ({filteredVisits.length})
        </p>
      </div>

      <div className="bg-card p-4 rounded-xl border border-border/60 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Date</label>
            <Input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="bg-muted/30 border-muted-foreground/20"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Type de visite</label>
            <Select value={selectedType || "all"} onValueChange={setSelectedType}>
              <SelectTrigger className="bg-muted/30 border-muted-foreground/20">
                <SelectValue placeholder="Tous les types" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tous les types</SelectItem>
                {VISIT_TYPES.map(type => (
                  <SelectItem key={type} value={type}>
                    {VISIT_TYPE_LABELS[type] || type}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-muted-foreground mb-1 block">Tri</label>
            <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as "newest" | "oldest")}>
              <SelectTrigger className="bg-muted/30 border-muted-foreground/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="newest">Plus récent</SelectItem>
                <SelectItem value="oldest">Plus ancien</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-end">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setSelectedDate("");
                setSelectedType("all");
                setSortOrder("newest");
              }}
              className="w-full"
            >
              <X className="w-4 h-4 mr-1" />
              Réinitialiser
            </Button>
          </div>
        </div>
      </div>

      {filteredVisits.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Stethoscope className="w-12 h-12 text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground text-center">
              Aucune consultation enregistrée
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {filteredVisits.map((visit: Visit) => (
            <Card key={visit.id} className="hover:shadow-lg transition-shadow">
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <Link to={`/patients/${visit.patientId}`}>
                    <div className="flex-1 cursor-pointer">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-semibold text-lg">
                          {visit.patient?.fullName || "Patient inconnu"}
                        </h3>
                        {visit.patient?.rank && (
                          <Badge variant="outline" className="text-xs">
                            {visit.patient.rank}
                          </Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-4 h-4" />
                          {format(new Date(visit.date), "d MMMM yyyy 'à' HH:mm", {
                            locale: fr,
                          })}
                        </div>
                        <div className="flex items-center gap-1">
                          <User className="w-4 h-4" />
                          {visit.doctor?.fullName || "Médecin inconnu"}
                        </div>
                      </div>
                    </div>
                  </Link>
                  <div className="flex items-center gap-2 ml-2">
                    <Badge>
                      {VISIT_TYPE_LABELS[visit.type] || visit.type}
                    </Badge>
                    <EditVisitDialog visit={visit} />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">
                    Symptômes
                  </h4>
                  <p className="text-sm line-clamp-2">{visit.symptoms}</p>
                </div>
                <div>
                  <h4 className="text-sm font-medium text-muted-foreground mb-1">
                    Diagnostic
                  </h4>
                  <p className="text-sm line-clamp-2">{visit.diagnosis}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

const editSchema = z.object({
  type: z.string(),
  symptoms: z.string(),
  diagnosis: z.string(),
});

function EditVisitDialog({ visit }: { visit: Visit }) {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useUpdateVisit();
  const { toast } = useToast();

  const form = useForm<z.infer<typeof editSchema>>({
    resolver: zodResolver(editSchema),
    defaultValues: {
      type: visit.type,
      symptoms: visit.symptoms,
      diagnosis: visit.diagnosis,
    },
  });

  const onSubmit = (data: z.infer<typeof editSchema>) => {
    mutate(
      { id: visit.id, data },
      {
        onSuccess: () => {
          setOpen(false);
          form.reset();
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="hover:bg-primary/10 hover:text-primary">
          <Edit2 className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Modifier la consultation</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de visite</FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VISIT_TYPES.map(type => (
                        <SelectItem key={type} value={type}>
                          {VISIT_TYPE_LABELS[type] || type}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="symptoms"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Symptômes</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="diagnosis"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Diagnostic</FormLabel>
                  <FormControl>
                    <Textarea {...field} rows={3} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex gap-2 justify-end pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Annuler
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Mise à jour..." : "Enregistrer"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
