import { useExemptions, useRefers, useUpdateExemptionStatus, useUpdateReferralStatus } from "@/hooks/use-medical";
import { useAuth } from "@/hooks/use-auth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CheckCircle, XCircle, FileText, ExternalLink } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

export default function Validations() {
  const { user } = useAuth();
  const { data: exemptions } = useExemptions({ status: 'pending' });
  const { data: referrals } = useRefers({ status: 'pending' });

  // Only Main Doctor can validate
  const canValidate = user?.role === 'main_doctor';

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-display font-bold text-primary">Validations</h1>
        <p className="text-muted-foreground">Gérer les demandes en attente d'approbation.</p>
      </div>

      <Tabs defaultValue="exemptions" className="space-y-6">
        <TabsList>
          <TabsTrigger value="exemptions" className="gap-2">
            <FileText className="w-4 h-4" /> Exonérations ({exemptions?.length || 0})
          </TabsTrigger>
          <TabsTrigger value="referrals" className="gap-2">
            <ExternalLink className="w-4 h-4" /> Transferts ({referrals?.length || 0})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="exemptions">
          <div className="grid gap-4">
            {exemptions?.map((exemption) => (
              <ExemptionCard key={exemption.id} exemption={exemption} canValidate={canValidate} />
            ))}
            {exemptions?.length === 0 && (
              <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border">
                Aucune demande d'exonération en attente.
              </div>
            )}
          </div>
        </TabsContent>

        <TabsContent value="referrals">
          <div className="grid gap-4">
            {referrals?.map((referral) => (
              <ReferralCard key={referral.id} referral={referral} canValidate={canValidate} />
            ))}
            {referrals?.length === 0 && (
              <div className="text-center py-12 text-muted-foreground bg-muted/20 rounded-xl border border-dashed border-border">
                Aucune demande de transfert en attente.
              </div>
            )}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function ExemptionCard({ exemption, canValidate }: { exemption: any, canValidate: boolean }) {
  const { mutate, isPending } = useUpdateExemptionStatus();

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">
              {exemption.patient.rank} {exemption.patient.lastName} {exemption.patient.firstName}
            </CardTitle>
            <CardDescription className="uppercase font-semibold text-xs tracking-wider mt-1 text-primary">
              Demande: {exemption.type}
            </CardDescription>
          </div>
          <div className="text-xs text-muted-foreground text-right">
             Demandé par Dr. {exemption.doctor.fullName}<br/>
             {format(new Date(exemption.createdAt), "d MMM yyyy", { locale: fr })}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row justify-between gap-4 items-end">
          <div className="space-y-1 text-sm">
            <p><span className="font-semibold">Période:</span> Du {format(new Date(exemption.startDate), "dd/MM/yyyy")} au {format(new Date(exemption.endDate), "dd/MM/yyyy")}</p>
            <p><span className="font-semibold">Motif:</span> {exemption.reason}</p>
          </div>
          
          {canValidate && (
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                onClick={() => mutate({ id: exemption.id, status: 'rejected' })}
                disabled={isPending}
              >
                <XCircle className="w-4 h-4 mr-2" /> Refuser
              </Button>
              <Button 
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/20"
                onClick={() => mutate({ id: exemption.id, status: 'approved' })}
                disabled={isPending}
              >
                <CheckCircle className="w-4 h-4 mr-2" /> Approuver
              </Button>
            </div>
          )}
          {!canValidate && (
            <div className="text-sm text-muted-foreground italic">En attente de validation par le Médecin Chef</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

function ReferralCard({ referral, canValidate }: { referral: any, canValidate: boolean }) {
  const { mutate, isPending } = useUpdateReferralStatus();

  return (
    <Card className="border-border/60">
      <CardHeader className="pb-3">
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-lg">
              {referral.patient.rank} {referral.patient.lastName} {referral.patient.firstName}
            </CardTitle>
            <CardDescription className="font-semibold text-primary mt-1">
              Vers: {referral.hospitalName}
            </CardDescription>
          </div>
          <div className="text-xs text-muted-foreground text-right">
             Demandé par Dr. {referral.doctor.fullName}<br/>
             {format(new Date(referral.createdAt), "d MMM yyyy", { locale: fr })}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col md:flex-row justify-between gap-4 items-end">
          <div className="space-y-1 text-sm">
            <p><span className="font-semibold">Date RDV:</span> {format(new Date(referral.appointmentDate), "dd/MM/yyyy")}</p>
            <p><span className="font-semibold">Motif:</span> {referral.reason}</p>
          </div>
          
          {canValidate && (
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                onClick={() => mutate({ id: referral.id, status: 'rejected' })}
                disabled={isPending}
              >
                <XCircle className="w-4 h-4 mr-2" /> Refuser
              </Button>
              <Button 
                className="bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-900/20"
                onClick={() => mutate({ id: referral.id, status: 'approved' })}
                disabled={isPending}
              >
                <CheckCircle className="w-4 h-4 mr-2" /> Approuver
              </Button>
            </div>
          )}
          {!canValidate && (
            <div className="text-sm text-muted-foreground italic">En attente de validation par le Médecin Chef</div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
