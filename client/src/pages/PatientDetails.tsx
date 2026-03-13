import { useState, useEffect } from "react";
import { useRoute, useLocation } from "wouter";
import { usePatient, usePatientVisits, useCreateVisit, useUpdateVisit, useCreateExemption, useCreateReferral, useExemptions, useRefers, api } from "@/hooks/use-medical";
import { useAuth } from "@/hooks/use-auth";
import { useDeletePatient } from "@/hooks/use-patients";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { insertVisitSchema, insertExemptionSchema, insertReferralSchema, EXEMPTION_TYPES, VISIT_TYPES } from "@shared/schema";
import { Plus, Pill, Stethoscope, FileText, ExternalLink, Calendar, Syringe, Trash2, Camera, Loader2, Upload, AlertCircle, Edit2 } from "lucide-react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { StatusBadge } from "@/components/StatusBadge";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const updatePatientImageSchema = z.object({
  imageUrl: z.string().optional(),
});

export default function PatientDetails() {
  const [, params] = useRoute("/patients/:id");
  const patientId = Number(params?.id);
  const { toast } = useToast();
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  
  const { data: patient, isLoading } = usePatient(patientId);
  const { data: visits } = usePatientVisits(patientId);
  const { data: exemptions } = useExemptions({ patientId });
  const { data: referrals } = useRefers({ patientId });
  const { user } = useAuth();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Échec du téléchargement");

      const { url } = await res.json();
      
      const updateRes = await apiRequest("PATCH", "/api/user/profile", { imageUrl: url });
      queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      toast({ title: "Photo mise à jour", description: "Votre photo de profil a été changée." });
      setIsImageDialogOpen(false);
    } catch (error: any) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  if (isLoading) {
    return <div className="flex items-center justify-center h-screen"><Loader2 className="w-8 h-8 animate-spin" /></div>;
  }

  if (!patient) {
    return <div className="text-center py-8 text-muted-foreground">Patient non trouvé</div>;
  }

  return (
    <div className="space-y-8 pb-8">
      <div className="grid md:grid-cols-3 gap-8 items-start">
        <div className="md:col-span-2 space-y-4">
          <div className="flex gap-4 items-start">
            <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
              <DialogTrigger asChild>
                <div className="w-24 h-24 rounded-lg bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center text-white font-bold text-2xl cursor-pointer hover:shadow-lg transition-shadow relative">
                  {patient.imageUrl ? (
                    <img src={patient.imageUrl} alt={patient.firstName} className="w-full h-full rounded-lg object-cover" />
                  ) : (
                    <>
                      {patient.firstName.charAt(0)}{patient.lastName.charAt(0)}
                      <Camera className="w-4 h-4 absolute bottom-1 right-1 text-white/70" />
                    </>
                  )}
                </div>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Changer la photo</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Input type="file" accept="image/*" onChange={handleFileUpload} disabled={isUploading} />
                  {isUploading && <p className="text-sm text-muted-foreground">Téléchargement...</p>}
                </div>
              </DialogContent>
            </Dialog>
            <Form {...useForm({ defaultValues: {} })}>
              <form className="space-y-1">
                <DialogFooter>
                </DialogFooter>
              </form>
            </Form>
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-display font-bold text-foreground">
                {patient.rank} {patient.lastName} {patient.firstName}
              </h1>
              <Badge variant="outline" className="uppercase text-xs tracking-wider bg-background">
                {patient.matricule}
              </Badge>
            </div>
            <p className="text-muted-foreground">{patient.unit}</p>
            <div className="flex gap-4 pt-2 text-sm">
              <span className="text-muted-foreground"><strong className="text-foreground">Sexe:</strong> {patient.gender}</span>
              <span className="text-muted-foreground"><strong className="text-foreground">Catégorie:</strong> {patient.category.replace('_', ' ')}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 z-10 justify-center">
          {user?.role !== 'nurse' && (
            <>
              <NewVisitDialog patientId={patient.id} doctorId={user!.id} />
              <div className="flex gap-2">
                <RequestExemptionDialog patientId={patient.id} doctorId={user!.id} />
                <RequestReferralDialog patientId={patient.id} doctorId={user!.id} />
              </div>
            </>
          )}
          <DeletePatientDetailButton patientId={patient.id} patientName={`${patient.firstName} ${patient.lastName}`} />
        </div>
      </div>

      <Tabs defaultValue="visits" className="space-y-6">
        <TabsList className="bg-muted/50 p-1 border border-border/40">
          <TabsTrigger value="visits" className="gap-2">
            <Stethoscope className="w-4 h-4" /> Historique Visites
          </TabsTrigger>
          <TabsTrigger value="exemptions" className="gap-2">
            <FileText className="w-4 h-4" /> Exonérations
          </TabsTrigger>
          <TabsTrigger value="referrals" className="gap-2">
            <ExternalLink className="w-4 h-4" /> Transferts
          </TabsTrigger>
        </TabsList>

        <TabsContent value="visits" className="space-y-4">
          {visits?.map((visit) => (
            <Card key={visit.id} className="overflow-hidden border-border/60 hover:shadow-md transition-all duration-300">
              <CardHeader className="bg-muted/10 pb-4 border-b border-border/40">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-lg flex items-center gap-2">
                      {format(new Date(visit.date), "d MMMM yyyy 'à' HH:mm", { locale: fr })}
                      <StatusBadge status={visit.type as any} />
                    </CardTitle>
                    <CardDescription>
                      Dr. {visit.doctor.fullName}
                    </CardDescription>
                  </div>
                  <EditVisitDialog visit={visit} patientId={patient.id} />
                </div>
              </CardHeader>
              <CardContent className="pt-6 grid md:grid-cols-2 gap-8">
                <div className="space-y-4">
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Symptômes</h4>
                    <p className="text-foreground/90">{visit.symptoms}</p>
                  </div>
                  <div>
                    <h4 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-1">Diagnostic</h4>
                    <p className="text-foreground/90">{visit.diagnosis}</p>
                  </div>
                </div>
                {visit.medications && visit.medications.length > 0 && (
                  <div className="bg-muted/20 p-4 rounded-lg border border-border/40">
                    <h4 className="text-sm font-semibold text-primary mb-3 flex items-center gap-2">
                      <Pill className="w-4 h-4" /> Ordonnance
                    </h4>
                    <ul className="space-y-2">
                      {visit.medications.map((med: any, idx: number) => (
                        <li key={idx} className="text-sm flex justify-between border-b border-border/30 last:border-0 pb-2 last:pb-0">
                          <span className="font-medium">{med.name}</span>
                          <span className="text-muted-foreground">{med.dosage} • {med.duration}</span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-4 pt-4 border-t border-border/30 flex justify-end">
                      <Button variant="outline" size="sm" className="gap-2" asChild>
                        <a href={`/api/visits/${visit.id}/prescription`} target="_blank" rel="noreferrer">
                          <Pill className="w-4 h-4" /> Imprimer l'ordonnance
                        </a>
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
          {visits?.length === 0 && <p className="text-center text-muted-foreground py-8">Aucune visite enregistrée.</p>}
        </TabsContent>

        <TabsContent value="exemptions">
          <div className="grid gap-4">
            {exemptions?.map((exemption) => (
              <Card key={exemption.id} className="border-border/60">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="font-semibold text-lg">{exemption.type}</h3>
                        <StatusBadge status={exemption.status as any} />
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{exemption.reason}</p>
                      <p className="text-sm">
                        <strong>Période:</strong> {format(new Date(exemption.startDate), "dd/MM/yyyy")} au{" "}
                        {format(new Date(exemption.endDate), "dd/MM/yyyy")}
                      </p>
                    </div>
                    {exemption.status === 'pending' && (
                      <OfficializeDialog exemptionId={exemption.id} />
                    )}
                  </div>
                  {exemption.status === 'approved' && (
                    <div className="flex justify-end">
                      <Button variant="outline" size="sm" asChild>
                        <a href={`/api/exemptions/${exemption.id}/pdf`} target="_blank" rel="noreferrer">
                          {exemption.officialPdfUrl ? "PDF Officiel" : "PDF Brouillon"}
                        </a>
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
            {exemptions?.length === 0 && <p className="text-center text-muted-foreground py-8">Aucune demande d'exonération.</p>}
          </div>
        </TabsContent>

        <TabsContent value="referrals">
          <div className="grid gap-4">
            {referrals?.map((referral) => (
              <Card key={referral.id} className="border-border/60">
                <CardContent className="flex items-center justify-between p-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{referral.hospitalName}</h3>
                      <StatusBadge status={referral.status as any} />
                    </div>
                    <p className="text-sm text-muted-foreground mb-1">
                      Rendez-vous: {format(new Date(referral.appointmentDate), "dd/MM/yyyy")}
                    </p>
                    <p className="text-sm">Motif: {referral.reason}</p>
                  </div>
                  {referral.status === 'approved' && (
                    <Button variant="outline" size="sm" asChild>
                      <a href={`/api/referrals/${referral.id}/pdf`} target="_blank" rel="noreferrer">
                        PDF
                      </a>
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
            {referrals?.length === 0 && <p className="text-center text-muted-foreground py-8">Aucun transfert enregistré.</p>}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}

function OfficializeDialog({ exemptionId }: { exemptionId: number }) {
  const [open, setOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();

  const officializeMutation = useMutation({
    mutationFn: async (pdfUrl: string) => {
      const res = await apiRequest("PATCH", `/api/exemptions/${exemptionId}/pdf-url`, { pdfUrl });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.exemptions.list.path] });
      toast({ title: "Document officialisé", description: "Le PDF officiel a été enregistré." });
      setOpen(false);
    },
    onError: (error: Error) => {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    },
  });

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast({ title: "Format invalide", description: "Veuillez sélectionner un fichier PDF.", variant: "destructive" });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Échec du téléchargement");

      const { url } = await res.json();
      officializeMutation.mutate(url);
    } catch (error: any) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">Officialiser</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Télécharger le PDF officiel</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input type="file" accept="application/pdf" onChange={handlePdfUpload} disabled={isUploading} />
          {isUploading && <p className="text-sm text-muted-foreground">Téléchargement...</p>}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function EditVisitDialog({ visit, patientId }: { visit: any, patientId: number }) {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useUpdateVisit();
  
  const form = useForm<{ type: string; symptoms: string; diagnosis: string }>({
    resolver: zodResolver(z.object({
      type: z.string().min(1),
      symptoms: z.string().min(1),
      diagnosis: z.string().min(1),
    })),
    defaultValues: {
      type: visit.type || "normale",
      symptoms: visit.symptoms || "",
      diagnosis: visit.diagnosis || "",
    },
  });

  useEffect(() => {
    if (open && visit) {
      form.reset({
        type: visit.type || "normale",
        symptoms: visit.symptoms || "",
        diagnosis: visit.diagnosis || "",
      });
    }
  }, [open, visit, form]);

  const onSubmit = (data: { type: string; symptoms: string; diagnosis: string }) => {
    mutate(
      { id: visit.id, data, patientId },
      {
        onSuccess: () => {
          setOpen(false);
        },
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary">
          <Edit2 className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Modifier la Consultation</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-2">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de visite</FormLabel>
                  <Select onValueChange={field.onChange} value={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VISIT_TYPES.map(t => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="symptoms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Symptômes</FormLabel>
                    <FormControl>
                      <Textarea {...field} className="min-h-[100px]" placeholder="Description des symptômes..." />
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
                      <Textarea {...field} className="min-h-[100px]" placeholder="Conclusion médicale..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="flex justify-end gap-2 pt-4 border-t">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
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

function RequestExemptionDialog({ patientId, doctorId }: { patientId: number, doctorId: number }) {
  const [open, setOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [officialPdfUrl, setOfficialPdfUrl] = useState<string | null>(null);
  const { user } = useAuth();
  const { toast } = useToast();
  const { mutate, isPending } = useCreateExemption();
  
  const form = useForm<z.infer<typeof insertExemptionSchema>>({
    resolver: zodResolver(insertExemptionSchema),
    defaultValues: {
      patientId,
      doctorId,
      type: "repos",
      reason: "",
      startDate: new Date().toISOString().split('T')[0],
      endDate: new Date().toISOString().split('T')[0],
    },
  });

  const handlePdfUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.type !== "application/pdf") {
      toast({ title: "Format invalide", description: "Veuillez sélectionner un fichier PDF.", variant: "destructive" });
      return;
    }

    const formData = new FormData();
    formData.append("file", file);

    setIsUploading(true);
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (!res.ok) throw new Error("Échec du téléchargement");

      const { url } = await res.json();
      setOfficialPdfUrl(url);
    } catch (error: any) {
      toast({ title: "Erreur", description: error.message, variant: "destructive" });
    } finally {
      setIsUploading(false);
    }
  };

  const onSubmit = (data: z.infer<typeof insertExemptionSchema>) => {
    const submitData = officialPdfUrl ? { ...data, officialPdfUrl } : data;
    mutate(submitData, {
      onSuccess: () => {
        form.reset();
        setOfficialPdfUrl(null);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 text-xs sm:text-sm">
          <FileText className="w-4 h-4" /> Demander une Exonération
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Demande d'Exonération</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type d'exonération</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {EXEMPTION_TYPES.map(t => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Raison</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Motif de l'exonération..." className="min-h-[100px]" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="startDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date de début</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="endDate"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Date de fin</FormLabel>
                    <FormControl>
                      <Input type="date" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            {user?.role === 'main_doctor' && (
              <div className="space-y-2 border rounded-lg p-4">
                <Label className="text-sm font-medium">PDF Officiel (optionnel)</Label>
                <Input type="file" accept="application/pdf" onChange={handlePdfUpload} disabled={isUploading} />
                {isUploading && <p className="text-sm text-muted-foreground">Téléchargement...</p>}
                {officialPdfUrl && <p className="text-sm text-green-600">PDF téléchargé ✓</p>}
              </div>
            )}
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Envoi..." : "Envoyer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function RequestReferralDialog({ patientId, doctorId }: { patientId: number, doctorId: number }) {
  const [open, setOpen] = useState(false);
  const { toast } = useToast();
  const { mutate, isPending } = useCreateReferral();
  
  const form = useForm<z.infer<typeof insertReferralSchema>>({
    resolver: zodResolver(insertReferralSchema),
    defaultValues: {
      patientId,
      doctorId,
      hospitalName: "",
      reason: "",
      appointmentDate: new Date().toISOString().split('T')[0],
    },
  });

  const onSubmit = (data: z.infer<typeof insertReferralSchema>) => {
    mutate(data, {
      onSuccess: () => {
        form.reset();
        setOpen(false);
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 text-xs sm:text-sm">
          <ExternalLink className="w-4 h-4" /> Transfert
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Demande de Transfert Hospitalier</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            <FormField
              control={form.control}
              name="hospitalName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nom de l'établissement</FormLabel>
                  <FormControl>
                    <Input {...field} placeholder="Hôpital/Clinique..." />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="reason"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Motif du transfert</FormLabel>
                  <FormControl>
                    <Textarea {...field} placeholder="Raison médicale..." className="min-h-[100px]" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="appointmentDate"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Date de rendez-vous</FormLabel>
                  <FormControl>
                    <Input type="date" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Envoi..." : "Envoyer"}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function NewVisitDialog({ patientId, doctorId }: { patientId: number, doctorId: number }) {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useCreateVisit();
  
  const formSchema = insertVisitSchema.extend({
    medications: z.array(z.object({
      name: z.string().min(1, "Requis"),
      dosage: z.string().min(1, "Requis"),
      duration: z.string().min(1, "Requis"),
    })).optional(),
  });

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      patientId,
      doctorId,
      type: "normale",
      symptoms: "",
      diagnosis: "",
      medications: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "medications",
  });

  const onSubmit = (data: z.infer<typeof formSchema>) => {
    mutate(data, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 shadow-lg shadow-primary/20 hover:shadow-primary/30 w-full sm:w-auto">
          <Stethoscope className="w-4 h-4" /> Nouvelle Visite
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[700px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nouvelle Consultation</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 pt-2">
            <FormField
              control={form.control}
              name="type"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Type de visite</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value || "normale"}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {VISIT_TYPES.map(t => (
                        <SelectItem key={t} value={t} className="capitalize">{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="symptoms"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Symptômes</FormLabel>
                    <FormControl>
                      <Textarea {...field} className="min-h-[100px]" placeholder="Description des symptômes..." />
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
                      <Textarea {...field} className="min-h-[100px]" placeholder="Conclusion médicale..." />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="border-t border-border pt-4">
              <div className="flex justify-between items-center mb-4">
                <h4 className="font-medium flex items-center gap-2">
                  <Pill className="w-4 h-4 text-primary" /> Médicaments
                </h4>
                <Button type="button" variant="outline" size="sm" onClick={() => append({ name: "", dosage: "", duration: "" })}>
                  <Plus className="w-3 h-3 mr-1" /> Ajouter
                </Button>
              </div>
              
              <div className="space-y-3">
                {fields.map((field, index) => (
                  <div key={field.id} className="flex gap-2 items-start">
                    <FormField
                      control={form.control}
                      name={`medications.${index}.name`}
                      render={({ field }) => (
                        <FormItem className="flex-1">
                          <FormControl><Input {...field} placeholder="Nom" /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`medications.${index}.dosage`}
                      render={({ field }) => (
                        <FormItem className="w-24">
                          <FormControl><Input {...field} placeholder="Dose" /></FormControl>
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name={`medications.${index}.duration`}
                      render={({ field }) => (
                        <FormItem className="w-24">
                          <FormControl><Input {...field} placeholder="Durée" /></FormControl>
                        </FormItem>
                      )}
                    />
                    <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-destructive hover:bg-destructive/10">
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                ))}
                {fields.length === 0 && <p className="text-sm text-muted-foreground text-center italic py-2">Aucun médicament prescrit</p>}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Enregistrement..." : "Enregistrer"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeletePatientDetailButton({ patientId, patientName }: { patientId: number, patientName: string }) {
  const [, setLocation] = useLocation();
  const { mutate } = useDeletePatient();
  const { toast } = useToast();

  const handleDelete = () => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le patient ${patientName}? Cette action est irréversible.`)) {
      mutate(patientId, {
        onSuccess: () => {
          toast({ title: "Patient supprimé", description: "Le dossier a été supprimé avec succès." });
          setLocation("/patients");
        },
        onError: (error: Error) => {
          toast({ title: "Erreur", description: error.message, variant: "destructive" });
        },
      });
    }
  };

  return (
    <Button variant="destructive" className="w-full" onClick={handleDelete}>
      <Trash2 className="w-4 h-4 mr-2" /> Supprimer le dossier
    </Button>
  );
}

const Label = ({ children, ...props }: any) => <label {...props} className="text-sm font-medium">{children}</label>;
