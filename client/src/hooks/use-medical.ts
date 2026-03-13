import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { z } from "zod";

export const api = {
  patients: {
    list: { path: "/api/patients", method: "GET" as const, responses: { 200: z.array(z.any()) } },
    get: { path: "/api/patients/:id", method: "GET" as const, responses: { 200: z.any() } },
    create: { path: "/api/patients", method: "POST" as const, responses: { 201: z.any() } },
    update: { path: "/api/patients/:id", method: "PUT" as const, responses: { 200: z.any() } },
  },
  visits: {
    listByPatient: { path: "/api/patients/:id/visits", method: "GET" as const, responses: { 200: z.array(z.any()) } },
    create: { path: "/api/visits", method: "POST" as const, input: z.any(), responses: { 201: z.any() } },
  },
  exemptions: {
    list: { path: "/api/exemptions", method: "GET" as const, responses: { 200: z.array(z.any()) } },
    create: { path: "/api/exemptions", method: "POST" as const, input: z.any(), responses: { 201: z.any() } },
    updateStatus: { path: "/api/exemptions/:id/status", method: "PATCH" as const, responses: { 200: z.any() } },
    downloadPdf: { path: "/api/exemptions/:id/pdf", method: "GET" as const },
  },
  referrals: {
    list: { path: "/api/referrals", method: "GET" as const, responses: { 200: z.array(z.any()) } },
    create: { path: "/api/referrals", method: "POST" as const, input: z.any(), responses: { 201: z.any() } },
    updateStatus: { path: "/api/referrals/:id/status", method: "PATCH" as const, responses: { 200: z.any() } },
    downloadPdf: { path: "/api/referrals/:id/pdf", method: "GET" as const },
  }
};

export const buildUrl = (path: string, params: Record<string, any>) => {
  let url = path;
  for (const [key, value] of Object.entries(params)) {
    url = url.replace(`:${key}`, value.toString());
  }
  return url;
};

import { type CreateVisitRequest, type InsertExemption, type InsertReferral, type InsertPatient } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";

// === PATIENTS ===

export function usePatients(filters?: { search?: string; category?: string; rank?: string }) {
  return useQuery({
    queryKey: [api.patients.list.path, JSON.stringify(filters)],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.search) params.append("search", filters.search);
      if (filters?.category) params.append("category", filters.category);
      if (filters?.rank) params.append("rank", filters.rank);
      
      const res = await fetch(`${api.patients.list.path}?${params.toString()}`);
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
      if (!res.ok) throw new Error("Failed to fetch patient");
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
      toast({ title: "Patient créé", description: "Le dossier a été créé avec succès." });
    },
  });
}

// === VISITS ===

export function usePatientVisits(patientId: number) {
  return useQuery({
    queryKey: [api.visits.listByPatient.path, patientId],
    queryFn: async () => {
      const url = buildUrl(api.visits.listByPatient.path, { id: patientId });
      const res = await fetch(url);
      if (!res.ok) throw new Error("Failed to fetch visits");
      return api.visits.listByPatient.responses[200].parse(await res.json());
    },
    enabled: !!patientId,
  });
}

export function useCreateVisit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: CreateVisitRequest) => {
      const res = await fetch(api.visits.create.path, {
        method: api.visits.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create visit");
      return api.visits.create.responses[201].parse(await res.json());
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: [api.visits.listByPatient.path, variables.patientId] });
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      toast({ title: "Visite enregistrée", description: "La consultation a été ajoutée au dossier." });
    },
  });
}

export function useUpdateVisit() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, data, patientId }: { id: number; data: z.infer<typeof api.visits.update.input>; patientId?: number }) => {
      const res = await fetch(api.visits.update.path.replace(':id', id.toString()), {
        method: api.visits.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Échec de la mise à jour");
      return { data: api.visits.update.responses[200].parse(await res.json()), patientId };
    },
    onSuccess: ({ patientId }) => {
      queryClient.invalidateQueries({ queryKey: ["/api/visits"] });
      if (patientId) {
        queryClient.invalidateQueries({ queryKey: [api.visits.listByPatient.path, patientId] });
      }
      toast({ title: "Consultation modifiée", description: "Les informations ont été mises à jour." });
    },
    onError: (error) => {
      toast({ variant: "destructive", title: "Erreur", description: (error as Error).message });
    },
  });
}

// === EXEMPTIONS ===

export function useExemptions(filters?: { status?: string; patientId?: number }) {
  return useQuery({
    queryKey: [api.exemptions.list.path, JSON.stringify(filters)],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.status) params.append("status", filters.status);
      if (filters?.patientId) params.append("patientId", filters.patientId.toString());
      
      const res = await fetch(`${api.exemptions.list.path}?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch exemptions");
      return api.exemptions.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateExemption() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertExemption & { officialPdfUrl?: string | null }) => {
      const res = await fetch(api.exemptions.create.path, {
        method: api.exemptions.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to request exemption");
      return api.exemptions.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.exemptions.list.path] });
      toast({ title: "Demande envoyée", description: "L'exonération a été enregistrée." });
    },
  });
}

export function useUpdateExemptionStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "approved" | "rejected" }) => {
      const url = buildUrl(api.exemptions.updateStatus.path, { id });
      const res = await fetch(url, {
        method: api.exemptions.updateStatus.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      return api.exemptions.updateStatus.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.exemptions.list.path] });
      toast({ title: "Statut mis à jour", description: "La décision a été enregistrée." });
    },
  });
}

// === REFERRALS ===

export function useRefers(filters?: { status?: string; patientId?: number }) {
  return useQuery({
    queryKey: [api.referrals.list.path, JSON.stringify(filters)],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (filters?.status) params.append("status", filters.status);
      if (filters?.patientId) params.append("patientId", filters.patientId.toString());
      
      const res = await fetch(`${api.referrals.list.path}?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch referrals");
      return api.referrals.list.responses[200].parse(await res.json());
    },
  });
}

export function useCreateReferral() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async (data: InsertReferral) => {
      const res = await fetch(api.referrals.create.path, {
        method: api.referrals.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create referral");
      return api.referrals.create.responses[201].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.referrals.list.path] });
      toast({ title: "Transfert créé", description: "Le bon de transfert a été créé." });
    },
  });
}

export function useUpdateReferralStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({ id, status }: { id: number; status: "approved" | "rejected" }) => {
      const url = buildUrl(api.referrals.updateStatus.path, { id });
      const res = await fetch(url, {
        method: api.referrals.updateStatus.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      return api.referrals.updateStatus.responses[200].parse(await res.json());
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.referrals.list.path] });
      toast({ title: "Statut mis à jour", description: "La décision a été enregistrée." });
    },
  });
}
