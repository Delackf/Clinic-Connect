import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { type InsertPatient } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

export function usePatients(filters?: { search?: string; category?: string; rank?: string }) {
  const queryKey = [api.patients.list.path, JSON.stringify(filters)];
  return useQuery({
    queryKey,
    queryFn: async () => {
      const url = filters 
        ? `${api.patients.list.path}?${new URLSearchParams(filters as any).toString()}`
        : api.patients.list.path;
      
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch patients");
      return api.patients.list.responses[200].parse(await res.json());
    },
  });
}

export function usePatient(id: number) {
  return useQuery({
    queryKey: [api.patients.get.path, id],
    queryFn: async () => {
      const url = buildUrl(api.patients.get.path, { id });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Patient not found");
      return api.patients.get.responses[200].parse(await res.json());
    },
    enabled: !!id,
  });
}

export function useCreatePatient() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertPatient) => {
      const res = await fetch(api.patients.create.path, {
        method: api.patients.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create patient");
      return api.patients.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.patients.list.path] });
      toast({ title: "Patient créé", description: "Le dossier du patient a été créé avec succès." });
    },
    onError: (err) => {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    },
  });
}

export function useDeletePatient() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (id: number) => {
      const url = api.patients.delete.path.replace(':id', String(id));
      const res = await fetch(url, {
        method: api.patients.delete.method,
      });
      if (!res.ok) throw new Error("Failed to delete patient");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.patients.list.path] });
      toast({ title: "Patient supprimé", description: "Le dossier du patient a été supprimé avec succès." });
    },
    onError: (err) => {
      toast({ variant: "destructive", title: "Erreur", description: err.message });
    },
  });
}
