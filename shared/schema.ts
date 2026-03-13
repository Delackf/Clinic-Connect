import { pgTable, text, serial, integer, boolean, timestamp, date, varchar } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// === ENUMS ===
export const ROLES = ["main_doctor", "doctor", "dentist", "nurse"] as const;
export const PATIENT_CATEGORIES = ["eleve_officier", "officier_stagiaire", "homme_rang", "sous_officier_cadre", "officier_cadre"] as const;
export const VISIT_TYPES = ["normale", "urgence", "dentaire"] as const;
export const EXEMPTION_TYPES = ["repos", "dispense"] as const;
export const STATUSES = ["pending", "approved", "rejected"] as const;
export const MILITARY_RANKS = [
  "soldat",
  "caporal",
  "caporal-chef",
  "Sergent",
  "Sergent-chef",
  "adjudant",
  "adjudant-chef",
  "adjudant-principal",
  "Élèves-officiers",
  "Aspirant",
  "Sous-lieutenant",
  "Lieutenant",
  "Capitaine",
  "Commandant",
  "Lieutenant-colonel",
  "Colonel"
] as const;

// === TABLE DEFINITIONS ===

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role", { enum: ROLES }).notNull(),
  fullName: text("full_name").notNull(),
  title: text("title"), // e.g. "Médecin Colonel"
  imageUrl: text("image_url"),
});

export const patients = pgTable("patients", {
  id: serial("id").primaryKey(),
  matricule: text("matricule").notNull().unique(),
  rank: text("rank").notNull(), // Grade
  firstName: text("first_name").notNull(),
  lastName: text("last_name").notNull(),
  gender: text("gender").notNull(),
  category: text("category", { enum: PATIENT_CATEGORIES }).notNull(),
  unit: text("unit").notNull(), // Unité
  imageUrl: text("image_url").default(""),
  createdAt: timestamp("created_at").defaultNow(),
});

export const visits = pgTable("visits", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").references(() => patients.id, { onDelete: "cascade" }).notNull(),
  doctorId: integer("doctor_id").references(() => users.id).notNull(),
  date: timestamp("date").defaultNow().notNull(),
  type: text("type", { enum: VISIT_TYPES }).notNull(),
  symptoms: text("symptoms").notNull(),
  diagnosis: text("diagnosis").notNull(),
});

export const medications = pgTable("medications", {
  id: serial("id").primaryKey(),
  visitId: integer("visit_id").references(() => visits.id, { onDelete: "cascade" }).notNull(),
  name: text("name").notNull(),
  dosage: text("dosage").notNull(),
  duration: text("duration").notNull(),
});

export const exemptions = pgTable("exemptions", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").references(() => patients.id, { onDelete: "cascade" }).notNull(),
  doctorId: integer("doctor_id").references(() => users.id).notNull(), // The doctor who proposed it
  type: text("type", { enum: EXEMPTION_TYPES }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  status: text("status", { enum: STATUSES }).default("pending").notNull(),
  reason: text("reason").notNull(),
  officialPdfUrl: text("official_pdf_url"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const referrals = pgTable("referrals", {
  id: serial("id").primaryKey(),
  patientId: integer("patient_id").references(() => patients.id, { onDelete: "cascade" }).notNull(),
  doctorId: integer("doctor_id").references(() => users.id).notNull(),
  hospitalName: text("hospital_name").notNull(),
  appointmentDate: date("appointment_date").notNull(),
  reason: text("reason").notNull(),
  status: text("status", { enum: STATUSES }).default("pending").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const usersRelations = relations(users, ({ many }) => ({
  visits: many(visits),
  exemptions: many(exemptions),
  referrals: many(referrals),
}));

export const patientsRelations = relations(patients, ({ many }) => ({
  visits: many(visits),
  exemptions: many(exemptions),
  referrals: many(referrals),
}));

export const visitsRelations = relations(visits, ({ one, many }) => ({
  patient: one(patients, {
    fields: [visits.patientId],
    references: [patients.id],
  }),
  doctor: one(users, {
    fields: [visits.doctorId],
    references: [users.id],
  }),
  medications: many(medications),
}));

export const medicationsRelations = relations(medications, ({ one }) => ({
  visit: one(visits, {
    fields: [medications.visitId],
    references: [visits.id],
  }),
}));

export const exemptionsRelations = relations(exemptions, ({ one }) => ({
  patient: one(patients, {
    fields: [exemptions.patientId],
    references: [patients.id],
  }),
  doctor: one(users, {
    fields: [exemptions.doctorId],
    references: [users.id],
  }),
}));

export const referralsRelations = relations(referrals, ({ one }) => ({
  patient: one(patients, {
    fields: [referrals.patientId],
    references: [patients.id],
  }),
  doctor: one(users, {
    fields: [referrals.doctorId],
    references: [users.id],
  }),
}));

// === ZOD SCHEMAS ===

export const insertUserSchema = createInsertSchema(users).omit({ id: true });
export const insertPatientSchema = createInsertSchema(patients).omit({ id: true, createdAt: true });
export const insertVisitSchema = createInsertSchema(visits).omit({ id: true });
export const insertMedicationSchema = createInsertSchema(medications).omit({ id: true });
export const insertExemptionSchema = createInsertSchema(exemptions).omit({ id: true, createdAt: true });
export const insertReferralSchema = createInsertSchema(referrals).omit({ id: true, createdAt: true });

// === TYPES ===

export type User = typeof users.$inferSelect;
export type Patient = typeof patients.$inferSelect;
export type Visit = typeof visits.$inferSelect;
export type Medication = typeof medications.$inferSelect;
export type Exemption = typeof exemptions.$inferSelect;
export type Referral = typeof referrals.$inferSelect;

export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertPatient = z.infer<typeof insertPatientSchema>;
export type InsertVisit = z.infer<typeof insertVisitSchema>;
export type InsertMedication = z.infer<typeof insertMedicationSchema>;
export type InsertExemption = z.infer<typeof insertExemptionSchema>;
export type InsertReferral = z.infer<typeof insertReferralSchema>;

// Request types
export type CreateVisitRequest = InsertVisit & { medications?: Omit<InsertMedication, "visitId">[] };
export type UpdateExemptionStatusRequest = { status: typeof STATUSES[number] };
export type UpdateReferralStatusRequest = { status: typeof STATUSES[number] };
