import { useState } from "react";
import { z } from "zod";
import { Link } from "wouter";
import { usePatients, useCreatePatient, useDeletePatient } from "@/hooks/use-patients";
import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertPatientSchema, PATIENT_CATEGORIES, MILITARY_RANKS, patients } from "@shared/schema";
import { createInsertSchema } from "drizzle-zod";
import { Search, Plus, UserPlus, Filter, Trash2, AlertCircle } from "lucide-react";

const patientInsertSchema = createInsertSchema(patients).extend({
  matricule: z.string().min(1, "Le matricule est requis"),
  rank: z.string().min(1, "Le grade est requis"),
  firstName: z.string().min(1, "Le prénom est requis"),
  lastName: z.string().min(1, "Le nom est requis"),
  unit: z.string().min(1, "L'unité est requise"),
  imageUrl: z.string().optional(),
}).omit({
  id: true,
  createdAt: true,
});

export default function PatientsList() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const { data: patients, isLoading } = usePatients({ 
    search: search || undefined, 
    category: categoryFilter === "all" ? undefined : categoryFilter 
  });
  const { user } = useAuth();
  
  // Only nurses and doctors can add patients
  const canAddPatient = user?.role !== 'main_doctor';

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-display font-bold text-primary">Liste des Patients</h1>
          <p className="text-muted-foreground">Gérer les dossiers médicaux du personnel.</p>
        </div>
        {canAddPatient && <CreatePatientDialog />}
      </div>

      <div className="flex gap-4 items-center bg-card p-4 rounded-xl border border-border/60 shadow-sm">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Rechercher par nom, matricule..." 
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 bg-muted/30 border-muted-foreground/20"
          />
        </div>
        <div className="w-[200px]">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="bg-muted/30 border-muted-foreground/20">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4" />
                <SelectValue placeholder="Catégorie" />
              </div>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes catégories</SelectItem>
              {PATIENT_CATEGORIES.map(cat => (
                <SelectItem key={cat} value={cat} className="capitalize">
                  {cat.split('_').join(' ')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-xl border border-border/60 bg-card shadow-sm overflow-hidden">
        <Table>
          <TableHeader className="bg-muted/30">
            <TableRow>
              <TableHead>Matricule</TableHead>
              <TableHead>Grade</TableHead>
              <TableHead>Nom & Prénom</TableHead>
              <TableHead>Unité</TableHead>
              <TableHead>Catégorie</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center">Chargement...</TableCell>
              </TableRow>
            ) : patients?.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">Aucun patient trouvé</TableCell>
              </TableRow>
            ) : (
              patients?.map((patient) => (
                <TableRow key={patient.id} className="hover:bg-muted/30 transition-colors">
                  <TableCell className="font-mono text-sm">{patient.matricule}</TableCell>
                  <TableCell className="font-medium">{patient.rank}</TableCell>
                  <TableCell>{patient.lastName} {patient.firstName}</TableCell>
                  <TableCell>{patient.unit}</TableCell>
                  <TableCell className="capitalize text-muted-foreground">{patient.category.split('_').join(' ')}</TableCell>
                  <TableCell className="text-right">
                    <div className="flex gap-2 justify-end">
                      <Link href={`/patients/${patient.id}`}>
                        <Button variant="ghost" size="sm" className="hover:bg-primary/10 hover:text-primary">
                          Voir Dossier
                        </Button>
                      </Link>
                      <DeletePatientButton patientId={patient.id} patientName={`${patient.firstName} ${patient.lastName}`} />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}

function CreatePatientDialog() {
  const [open, setOpen] = useState(false);
  const [rankSearch, setRankSearch] = useState("");
  const { mutate, isPending } = useCreatePatient();
  
  const form = useForm<z.infer<typeof patientInsertSchema>>({
    resolver: zodResolver(patientInsertSchema),
    defaultValues: {
      matricule: "",
      rank: "",
      firstName: "",
      lastName: "",
      gender: "M",
      category: "homme_rang",
      unit: "",
      imageUrl: "",
    },
  });

  const onSubmit = (data: z.infer<typeof patientInsertSchema>) => {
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
        <Button className="gap-2 shadow-lg shadow-primary/25 hover:shadow-primary/40 transition-all">
          <UserPlus className="w-4 h-4" />
          Nouveau Patient
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Créer un dossier patient</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="matricule"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Matricule</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="rank"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Grade</FormLabel>
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner un grade" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <div className="p-2">
                          <Input
                            placeholder="Chercher un grade..."
                            value={rankSearch}
                            onChange={(e) => setRankSearch(e.target.value)}
                            className="h-8 text-sm"
                          />
                        </div>
                        <div className="max-h-[200px] overflow-y-auto">
                          {MILITARY_RANKS.filter(rank =>
                            rank.toLowerCase().includes(rankSearch.toLowerCase())
                          ).map(rank => (
                            <SelectItem key={rank} value={rank}>
                              {rank}
                            </SelectItem>
                          ))}
                        </div>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Nom</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Prénom</FormLabel>
                    <FormControl><Input {...field} /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="unit"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unité</FormLabel>
                    <FormControl><Input {...field} placeholder="Ex: 1er Bataillon" /></FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Sexe</FormLabel>
                    <Select onValueChange={field.onChange} defaultValue={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Sélectionner" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="M">Masculin</SelectItem>
                        <SelectItem value="F">Féminin</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Catégorie</FormLabel>
                  <Select onValueChange={field.onChange} defaultValue={field.value}>
                    <FormControl>
                      <SelectTrigger>
                        <SelectValue placeholder="Sélectionner une catégorie" />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {PATIENT_CATEGORIES.map(cat => (
                        <SelectItem key={cat} value={cat} className="capitalize">
                          {cat.replace('_', ' ')}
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
              name="imageUrl"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>URL de la photo</FormLabel>
                  <FormControl><Input {...field} placeholder="https://..." /></FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="flex justify-end gap-2 pt-4">
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Annuler</Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? "Création..." : "Créer Dossier"}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}

function DeletePatientButton({ patientId, patientName }: { patientId: number, patientName: string }) {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useDeletePatient();

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="hover:bg-destructive/10 hover:text-destructive text-destructive">
          <Trash2 className="w-4 h-4" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-destructive">
            <AlertCircle className="w-5 h-5" />
            Supprimer le patient
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <p className="text-muted-foreground">
            Êtes-vous certain de vouloir supprimer le dossier de <strong>{patientName}</strong> ? Cette action est irréversible.
          </p>
          <div className="flex gap-2 justify-end pt-4">
            <Button variant="outline" onClick={() => setOpen(false)}>
              Annuler
            </Button>
            <Button 
              variant="destructive" 
              disabled={isPending}
              onClick={() => mutate(patientId, { onSuccess: () => setOpen(false) })}
            >
              {isPending ? "Suppression..." : "Supprimer"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
