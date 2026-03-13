import { 
  users, patients, visits, medications, exemptions, referrals,
  type User, type InsertUser, type Patient, type InsertPatient,
  type Visit, type InsertVisit, type Medication, type InsertMedication,
  type Exemption, type InsertExemption, type Referral, type InsertReferral
} from "@shared/schema";
import { db } from "./db";
import { eq, like, and, desc, or, ilike } from "drizzle-orm";

export interface IStorage {
  // Users
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: number, data: { fullName?: string, imageUrl?: string }): Promise<User>;

  // Patients
  getPatients(filters?: { search?: string, category?: string, rank?: string }): Promise<Patient[]>;
  getPatient(id: number): Promise<Patient | undefined>;
  createPatient(patient: InsertPatient): Promise<Patient>;
  updatePatient(id: number, patient: Partial<InsertPatient>): Promise<Patient>;
  updatePatientImage(id: number, imageUrl: string): Promise<Patient>;
  deletePatient(id: number): Promise<void>;

  // Visits
  getVisit(id: number): Promise<(Visit & { patient: Patient, doctor: User, medications: Medication[] }) | undefined>;
  getVisitsByPatientId(patientId: number): Promise<(Visit & { doctor: User, medications: Medication[] })[]>;
  updateVisit(id: number, data: { symptoms?: string, diagnosis?: string, type?: string }): Promise<Visit>;
  createVisit(visit: InsertVisit, medications?: Omit<InsertMedication, "visitId">[]): Promise<Visit>;
  
  // Exemptions
  getExemptions(filters?: { status?: string, patientId?: number }): Promise<(Exemption & { patient: Patient, doctor: User })[]>;
  getExemption(id: number): Promise<(Exemption & { patient: Patient, doctor: User }) | undefined>;
  createExemption(exemption: InsertExemption): Promise<Exemption>;
  updateExemptionStatus(id: number, status: string): Promise<Exemption>;
  updateExemptionPdf(id: number, pdfUrl: string): Promise<Exemption>;
  // Referrals
  getReferrals(filters?: { status?: string, patientId?: number }): Promise<(Referral & { patient: Patient, doctor: User })[]>;
  getReferral(id: number): Promise<(Referral & { patient: Patient, doctor: User }) | undefined>;
  createReferral(referral: InsertReferral): Promise<Referral>;
  updateReferralStatus(id: number, status: string): Promise<Referral>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: number, data: { fullName?: string, imageUrl?: string }): Promise<User> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    if (!user) throw new Error("Utilisateur introuvable");
    return user;
  }

  async getPatients(filters?: { search?: string, category?: string, rank?: string }): Promise<Patient[]> {
    let query = db.select().from(patients);
    
    const conditions = [];
    if (filters?.category) conditions.push(eq(patients.category, filters.category as any));
    if (filters?.rank) conditions.push(eq(patients.rank, filters.rank));
    
    if (filters?.search) {
      const searchPattern = `%${filters.search.toLowerCase()}%`;
      conditions.push(or(
        ilike(patients.firstName, searchPattern),
        ilike(patients.lastName, searchPattern),
        ilike(patients.matricule, searchPattern)
      ));
    }

    if (conditions.length > 0) {
      return await query.where(and(...conditions));
    }
    
    return await query;
  }

  async getPatient(id: number): Promise<Patient | undefined> {
    const [patient] = await db.select().from(patients).where(eq(patients.id, id));
    return patient;
  }

  async createPatient(patient: InsertPatient): Promise<Patient> {
    const [newPatient] = await db.insert(patients).values(patient).returning();
    return newPatient;
  }

  async updatePatient(id: number, patient: Partial<InsertPatient>): Promise<Patient> {
    const [updated] = await db.update(patients).set(patient).where(eq(patients.id, id)).returning();
    return updated;
  }

  async updatePatientImage(id: number, imageUrl: string): Promise<Patient> {
    const [updated] = await db.update(patients).set({ imageUrl }).where(eq(patients.id, id)).returning();
    if (!updated) throw new Error("Patient introuvable");
    return updated;
  }

  async deletePatient(id: number): Promise<void> {
    await db.delete(patients).where(eq(patients.id, id));
  }

  async getVisit(id: number): Promise<(Visit & { patient: Patient, doctor: User, medications: Medication[] }) | undefined> {
    const visit = await db.query.visits.findFirst({
      where: eq(visits.id, id),
      with: {
        patient: true,
        doctor: true,
        medications: true
      }
    });
    return visit;
  }

  async getAllVisits(): Promise<(Visit & { patient: Patient, doctor: User, medications: Medication[] })[]> {
    return await db.query.visits.findMany({
      with: {
        patient: true,
        doctor: true,
        medications: true
      }
    });
  }

  async getVisitsByPatientId(patientId: number): Promise<(Visit & { doctor: User, medications: Medication[] })[]> {
    return await db.query.visits.findMany({
      where: eq(visits.patientId, patientId),
      with: {
        doctor: true,
        medications: true
      },
      orderBy: desc(visits.date)
    });
  }

  async createVisit(visit: InsertVisit, meds?: Omit<InsertMedication, "visitId">[]): Promise<Visit> {
    return await db.transaction(async (tx) => {
      const [newVisit] = await tx.insert(visits).values(visit).returning();
      
      if (meds && meds.length > 0) {
        await tx.insert(medications).values(
          meds.map(m => ({ ...m, visitId: newVisit.id }))
        );
      }
      return newVisit;
    });
  }

  async updateVisit(id: number, data: { symptoms?: string, diagnosis?: string, type?: string }): Promise<Visit> {
    const [updated] = await db.update(visits).set(data).where(eq(visits.id, id)).returning();
    if (!updated) throw new Error("Visite introuvable");
    return updated;
  }

  async getExemptions(filters?: { status?: string, patientId?: number }): Promise<(Exemption & { patient: Patient, doctor: User })[]> {
    const conditions = [];
    if (filters?.status) conditions.push(eq(exemptions.status, filters.status as any));
    if (filters?.patientId) conditions.push(eq(exemptions.patientId, filters.patientId));

    return await db.query.exemptions.findMany({
      where: conditions.length ? and(...conditions) : undefined,
      with: {
        patient: true,
        doctor: true
      },
      orderBy: desc(exemptions.createdAt)
    });
  }

  async getExemption(id: number): Promise<(Exemption & { patient: Patient, doctor: User }) | undefined> {
    return await db.query.exemptions.findFirst({
      where: eq(exemptions.id, id),
      with: {
        patient: true,
        doctor: true
      }
    });
  }

  async createExemption(exemption: InsertExemption): Promise<Exemption> {
    const [newExemption] = await db.insert(exemptions).values(exemption).returning();
    return newExemption;
  }

  async updateExemptionStatus(id: number, status: string): Promise<Exemption> {
    const [updated] = await db.update(exemptions)
      .set({ status: status as any })
      .where(eq(exemptions.id, id))
      .returning();
    return updated;
  }

  async updateExemptionPdf(id: number, officialPdfUrl: string): Promise<Exemption> {
    const [updated] = await db.update(exemptions)
      .set({ officialPdfUrl })
      .where(eq(exemptions.id, id))
      .returning();
    if (!updated) throw new Error("Exonération introuvable");
    return updated;
  }

  async getReferrals(filters?: { status?: string, patientId?: number }): Promise<(Referral & { patient: Patient, doctor: User })[]> {
    const conditions = [];
    if (filters?.status) conditions.push(eq(referrals.status, filters.status as any));
    if (filters?.patientId) conditions.push(eq(referrals.patientId, filters.patientId));

    return await db.query.referrals.findMany({
      where: conditions.length ? and(...conditions) : undefined,
      with: {
        patient: true,
        doctor: true
      },
      orderBy: desc(referrals.createdAt)
    });
  }

  async getReferral(id: number): Promise<(Referral & { patient: Patient, doctor: User }) | undefined> {
    return await db.query.referrals.findFirst({
      where: eq(referrals.id, id),
      with: {
        patient: true,
        doctor: true
      }
    });
  }

  async createReferral(referral: InsertReferral): Promise<Referral> {
    const [newReferral] = await db.insert(referrals).values(referral).returning();
    return newReferral;
  }

  async updateReferralStatus(id: number, status: string): Promise<Referral> {
    const [updated] = await db.update(referrals)
      .set({ status: status as any })
      .where(eq(referrals.id, id))
      .returning();
    return updated;
  }
}

export const storage = new DatabaseStorage();
