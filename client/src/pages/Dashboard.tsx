import { useAuth } from "@/hooks/use-auth";
import { useExemptions, useRefers, usePatients } from "@/hooks/use-medical";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Activity, Users, FileCheck, ClipboardList, AlertCircle, CalendarClock, ChevronRight } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { Link } from "wouter";

export default function Dashboard() {
  const { user } = useAuth();
  const { data: exemptions } = useExemptions();
  const { data: referrals } = useRefers();
  const { data: patients } = usePatients();

  // Calculate Stats
  const pendingExemptions = exemptions?.filter(e => e.status === 'pending').length || 0;
  const pendingReferrals = referrals?.filter(r => r.status === 'pending').length || 0;
  const totalPatients = patients?.length || 0;
  const activeExemptions = exemptions?.filter(e => e.status === 'approved').length || 0;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-display font-bold text-primary">Tableau de Bord</h1>
        <p className="text-muted-foreground">
          Bienvenue, {user?.title} {user?.fullName}. Voici un aperçu de l'activité.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Link href="/patients" className="block hover:no-underline">
          <StatCard 
            title="Patients Enregistrés" 
            value={totalPatients} 
            icon={Users} 
            trend="Total"
            className="bg-white hover-elevate cursor-pointer border-primary/20"
          />
        </Link>
        <Link href="/validations" className="block hover:no-underline">
          <StatCard 
            title="Exonérations Actives" 
            value={activeExemptions} 
            icon={FileCheck} 
            trend="En cours"
            className="bg-white hover-elevate cursor-pointer border-green-200"
          />
        </Link>
        <Link href="/validations" className="block hover:no-underline">
          <StatCard 
            title="Attente Validation" 
            value={pendingExemptions} 
            icon={AlertCircle} 
            trend="Exonérations"
            active={pendingExemptions > 0}
            className="bg-white hover-elevate cursor-pointer border-amber-200"
          />
        </Link>
        <Link href="/validations" className="block hover:no-underline">
          <StatCard 
            title="Transferts Attente" 
            value={pendingReferrals} 
            icon={CalendarClock} 
            trend="Hôpital"
            active={pendingReferrals > 0}
            className="bg-white hover-elevate cursor-pointer border-blue-200"
          />
        </Link>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity / Pending Actions */}
        <Card className="shadow-sm border-border/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2 gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <ClipboardList className="w-5 h-5 text-primary" />
              Dernières Exonérations
            </CardTitle>
            <Link href="/validations">
              <span className="text-xs text-primary hover:underline cursor-pointer flex items-center shrink-0">
                Tout voir <ChevronRight className="w-3 h-3 ml-1" />
              </span>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {exemptions?.slice(0, 5).map((exemption) => (
                <Link key={exemption.id} href={`/patients/${exemption.patientId}`}>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors cursor-pointer group">
                    <div className="flex flex-col">
                      <span className="font-medium text-sm group-hover:text-primary transition-colors">
                        {exemption.patient.rank} {exemption.patient.lastName} {exemption.patient.firstName}
                      </span>
                      <span className="text-xs text-muted-foreground capitalize">
                        {exemption.type} • {format(new Date(exemption.createdAt!), "d MMM yyyy", { locale: fr })}
                      </span>
                    </div>
                    <StatusBadge status={exemption.status as any} />
                  </div>
                </Link>
              ))}
              {(!exemptions || exemptions.length === 0) && (
                <div className="text-center py-8 text-muted-foreground text-sm">Aucune activité récente</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-sm border-border/60">
          <CardHeader className="flex flex-row items-center justify-between pb-2 gap-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Activity className="w-5 h-5 text-primary" />
              Derniers Transferts
            </CardTitle>
            <Link href="/validations">
              <span className="text-xs text-primary hover:underline cursor-pointer flex items-center shrink-0">
                Tout voir <ChevronRight className="w-3 h-3 ml-1" />
              </span>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {referrals?.slice(0, 5).map((referral) => (
                <Link key={referral.id} href={`/patients/${referral.patientId}`}>
                  <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30 border border-border/50 hover:bg-muted/50 transition-colors cursor-pointer group">
                    <div className="flex flex-col">
                      <span className="font-medium text-sm group-hover:text-primary transition-colors">
                        {referral.patient.rank} {referral.patient.lastName} {referral.patient.firstName}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        Vers: {referral.hospitalName}
                      </span>
                    </div>
                    <StatusBadge status={referral.status as any} />
                  </div>
                </Link>
              ))}
              {(!referrals || referrals.length === 0) && (
                <div className="text-center py-8 text-muted-foreground text-sm">Aucun transfert récent</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon: Icon, trend, active, className }: any) {
  return (
    <Card className={`shadow-sm border-border/60 ${className}`}>
      <CardContent className="p-6">
        <div className="flex items-center justify-between space-y-0 pb-2">
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <Icon className={`h-4 w-4 ${active ? "text-amber-500" : "text-muted-foreground"}`} />
        </div>
        <div className="flex items-end justify-between">
          <div className="text-3xl font-bold font-display tracking-tight">{value}</div>
          <div className="text-xs text-muted-foreground font-medium bg-muted px-2 py-1 rounded-md">
            {trend}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
