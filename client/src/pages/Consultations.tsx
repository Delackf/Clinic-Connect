import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Calendar, Stethoscope, User, Pill, Loader2 } from "lucide-react";
import { api } from "@/hooks/use-medical";
import { useAuth } from "@/hooks/use-auth";
import { Link } from "wouter";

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

  // Fetch all visits across all patients
  const { data: visits = [], isLoading } = useQuery({
    queryKey: ["/api/visits"],
    queryFn: async () => {
      const res = await fetch("/api/visits");
      if (!res.ok) throw new Error("Impossible de charger les consultations");
      return res.json();
    },
  });

  // Sort by date (newest first) and filter by current doctor if not main doctor
  const sortedVisits = [...visits]
    .sort(
      (a, b) =>
        new Date(b.date).getTime() - new Date(a.date).getTime()
    )
    .filter((visit) => {
      // Main doctor sees all, others see only their own
      if (user?.role === "main_doctor") return true;
      return visit.doctorId === user?.id;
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
          Liste complète des consultations médicales ({sortedVisits.length})
        </p>
      </div>

      {sortedVisits.length === 0 ? (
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
          {sortedVisits.map((visit: Visit) => (
            <Link key={visit.id} to={`/patients/${visit.patientId}`}>
              <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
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
                    <Badge className="ml-2">
                      {VISIT_TYPE_LABELS[visit.type] || visit.type}
                    </Badge>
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
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
