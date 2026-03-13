import type { Express } from "express";
import type { Server } from "http";
import { setupAuth, hashPassword } from "./auth";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { z } from "zod";
import PDFDocument from "pdfkit";
import multer from "multer";
import path from "path";
import fs from "fs";

// Configure multer for local storage
const uploadDir = path.join(process.cwd(), "public", "uploads");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const uploadStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    cb(null, uniqueSuffix + path.extname(file.originalname));
  },
});

const upload = multer({ storage: uploadStorage });

async function seed() {
  const existingUser = await storage.getUserByUsername("main_doctor");
  if (!existingUser) {
    console.log("Seeding users...");
    const password = await hashPassword("password123");
    
    await storage.createUser({ 
      username: "main_doctor", 
      password, 
      role: "main_doctor", 
      fullName: "Dr. Chef (Médecin Principal)", 
      title: "Médecin Colonel" 
    });

    await storage.createUser({ 
      username: "doctor", 
      password, 
      role: "doctor", 
      fullName: "Dr. Martin (Médecin)", 
      title: "Capitaine" 
    });

    await storage.createUser({ 
      username: "dentist", 
      password, 
      role: "dentist", 
      fullName: "Dr. Dent (Dentiste)", 
      title: "Lieutenant" 
    });

    await storage.createUser({ 
      username: "nurse", 
      password, 
      role: "nurse", 
      fullName: "Infirmier Durant", 
      title: "Adjudant" 
    });
    console.log("Seeding complete.");
  }
}

function generateExemptionPdf(exemption: any, res: any) {
  const doc = new PDFDocument();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=exoneration-${exemption.id}.pdf`);
  
  doc.pipe(res);

  // Header
  doc.fontSize(20).text('CLINIQUE MILITAIRE', { align: 'center' });
  doc.fontSize(12).text('Service de Santé', { align: 'center' });
  doc.moveDown();
  doc.moveDown();

  // Title
  doc.fontSize(18).text('CERTIFICAT D\'EXONÉRATION MÉDICALE', { align: 'center', underline: true });
  doc.moveDown();

  // Content
  doc.fontSize(12).text(`Je soussigné, ${exemption.doctor.fullName}, certifie avoir examiné :`);
  doc.moveDown();
  
  doc.text(`Nom et Prénom : ${exemption.patient.firstName} ${exemption.patient.lastName}`);
  doc.text(`Matricule : ${exemption.patient.matricule}`);
  doc.text(`Grade : ${exemption.patient.rank}`);
  doc.text(`Unité : ${exemption.patient.unit}`);
  
  doc.moveDown();
  doc.text(`Et avoir prescrit un(e) ${exemption.type.toUpperCase()} pour une durée de :`);
  doc.text(`Du : ${new Date(exemption.startDate).toLocaleDateString('fr-FR')}`);
  doc.text(`Au : ${new Date(exemption.endDate).toLocaleDateString('fr-FR')}`);
  
  doc.moveDown();
  doc.text(`Motif : ${exemption.reason}`);

  doc.moveDown();
  doc.moveDown();
  
  // Footer
  doc.text(`Fait le ${new Date(exemption.createdAt).toLocaleDateString('fr-FR')}`, { align: 'right' });
  doc.moveDown();
  doc.text('Signature et Cachet', { align: 'right' });

  doc.end();
}

function generateReferralPdf(referral: any, res: any) {
  const doc = new PDFDocument();
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename=transfert-${referral.id}.pdf`);
  
  doc.pipe(res);

  // Header
  doc.fontSize(20).text('CLINIQUE MILITAIRE', { align: 'center' });
  doc.moveDown();

  // Title
  doc.fontSize(18).text('LETTRE DE RÉFÉRENCE / TRANSFERT', { align: 'center', underline: true });
  doc.moveDown();

  // Content
  doc.fontSize(12).text(`À l'attention du service des admissions de : ${referral.hospitalName}`);
  doc.moveDown();
  
  doc.text(`Concerne le patient :`);
  doc.text(`Nom/Prénom : ${referral.patient.firstName} ${referral.patient.lastName}`);
  doc.text(`Matricule : ${referral.patient.matricule}`);
  doc.moveDown();
  
  doc.text(`Motif du transfert :`);
  doc.text(referral.reason);
  
  doc.moveDown();
  doc.text(`Date de rendez-vous souhaitée : ${new Date(referral.appointmentDate).toLocaleDateString('fr-FR')}`);

  doc.moveDown();
  doc.text(`Médecin référent : ${referral.doctor.fullName}`);

  doc.end();
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Setup Auth (Passport)
  setupAuth(app);

  // Seed data
  seed().catch(console.error);

  // === API ROUTES ===

  // Patients
  app.get(api.patients.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { search, category, rank } = req.query;
    
    const storageFilters: any = {};
    if (category && category !== "all" && category !== "undefined") storageFilters.category = category as string;
    if (rank && rank !== "all" && rank !== "undefined") storageFilters.rank = rank as string;
    if (search && search !== "undefined") storageFilters.search = search as string;

    let patients = await storage.getPatients(storageFilters);
    res.json(patients);
  });

  app.get(api.patients.get.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const patient = await storage.getPatient(Number(req.params.id));
    if (!patient) return res.status(404).json({ message: "Patient introuvable" });
    res.json(patient);
  });

  app.post(api.patients.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const input = api.patients.create.input.parse(req.body);
      const patient = await storage.createPatient(input);
      res.status(201).json(patient);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  app.put(api.patients.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const patient = await storage.updatePatient(Number(req.params.id), req.body);
    if (!patient) return res.status(404).json({ message: "Patient introuvable" });
    res.json(patient);
  });

  app.delete(api.patients.delete.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      await storage.deletePatient(Number(req.params.id));
      res.json({ message: "Patient supprimé avec succès" });
    } catch (err) {
      res.status(500).json({ message: "Erreur lors de la suppression du patient" });
    }
  });

  // Visits
  app.get(api.visits.listByPatient.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const visits = await storage.getVisitsByPatientId(Number(req.params.id));
    res.json(visits);
  });

  app.get("/api/visits", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const allVisits = await storage.getAllVisits();
    res.json(allVisits);
  });

  app.post(api.visits.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { medications, ...visitData } = req.body;
    const input = api.visits.create.input.parse({ ...visitData, medications });
    
    const visit = await storage.createVisit(
      { ...visitData, doctorId: (req.user as any).id }, 
      medications
    );
    res.status(201).json(visit);
  });

  app.patch(api.visits.update.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const id = parseInt(req.params.id);
      const input = api.visits.update.input.parse(req.body);
      const updated = await storage.updateVisit(id, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  // Exemptions
  app.get(api.exemptions.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { status, patientId } = req.query;
    const exemptions = await storage.getExemptions({ 
      status: status as string,
      patientId: patientId ? Number(patientId) : undefined
    });
    res.json(exemptions);
  });

  app.post(api.exemptions.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const input = api.exemptions.create.input.parse(req.body);
    const exemption = await storage.createExemption({
      ...input,
      doctorId: (req.user as any).id,
      status: "pending"
    });
    res.status(201).json(exemption);
  });

  app.patch(api.exemptions.updateStatus.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Only main_doctor can approve
    if ((req.user as any).role !== 'main_doctor') {
      return res.status(403).json({ message: "Seul le Médecin Principal peut approuver." });
    }

    const updated = await storage.updateExemptionStatus(Number(req.params.id), req.body.status);
    res.json(updated);
  });

  app.get("/api/exemptions/:id/pdf", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const exemption = await storage.getExemption(Number(req.params.id));
    if (!exemption) return res.sendStatus(404);
    
    // If there is an official PDF, redirect to it
    if (exemption.officialPdfUrl) {
      return res.redirect(exemption.officialPdfUrl);
    }

    if (exemption.status !== 'approved') {
       return res.status(403).send("Document non approuvé");
    }

    generateExemptionPdf(exemption, res);
  });

  // Referrals
  app.get(api.referrals.list.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const { status, patientId } = req.query;
    const referrals = await storage.getReferrals({ 
      status: status as string,
      patientId: patientId ? Number(patientId) : undefined
    });
    res.json(referrals);
  });

  app.post(api.referrals.create.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const input = api.referrals.create.input.parse(req.body);
    const referral = await storage.createReferral({
      ...input,
      doctorId: (req.user as any).id,
      status: "pending"
    });
    res.status(201).json(referral);
  });

  app.patch(api.referrals.updateStatus.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Only main_doctor can approve
    if ((req.user as any).role !== 'main_doctor') {
      return res.status(403).json({ message: "Seul le Médecin Principal peut approuver." });
    }

    const { status } = req.body;
    const updated = await storage.updateReferralStatus(Number(req.params.id), status);
    res.json(updated);
  });

  app.get(api.referrals.downloadPdf.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const referral = await storage.getReferral(Number(req.params.id));
    if (!referral) return res.sendStatus(404);
    
    if (referral.status !== 'approved') {
       return res.status(403).send("Document non approuvé");
    }

    generateReferralPdf(referral, res);
  });

  app.get("/api/visits/:id/prescription", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const visit = await storage.getVisit(Number(req.params.id));
    if (!visit) return res.status(404).json({ message: "Visite introuvable" });

    const doc = new PDFDocument();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=ordonnance-${visit.id}.pdf`);

    doc.pipe(res);

    // Header
    doc.fontSize(20).text('EST_CENTRE MÉDICAL', { align: 'center' });
    doc.fontSize(12).text('Système de Gestion Médicale', { align: 'center' });
    doc.moveDown();

    // Title
    doc.fontSize(18).text('ORDONNANCE MÉDICALE', { align: 'center', underline: true });
    doc.moveDown();

    // Doctor info
    doc.fontSize(12).text(`Médecin: ${visit.doctor.fullName}`);
    doc.text(`Date: ${new Date(visit.date).toLocaleDateString('fr-FR')}`);
    doc.moveDown();

    // Patient info
    doc.text(`Patient: ${visit.patient.rank} ${visit.patient.lastName} ${visit.patient.firstName}`);
    doc.text(`Matricule: ${visit.patient.matricule}`);
    doc.moveDown();
    doc.text('--------------------------------------------------');
    doc.moveDown();

    // Medications
    doc.fontSize(14).text('Prescriptions:', { underline: true });
    doc.moveDown(0.5);

    if (visit.medications && visit.medications.length > 0) {
      visit.medications.forEach((med: any, index: number) => {
        doc.fontSize(12).text(`${index + 1}. ${med.name}`);
        doc.fontSize(10).text(`   Posologie: ${med.dosage}`);
        doc.fontSize(10).text(`   Durée: ${med.duration}`);
        doc.moveDown(0.5);
      });
    } else {
      doc.fontSize(12).text('Aucun médicament prescrit.');
    }

    doc.moveDown();
    doc.text('--------------------------------------------------');
    doc.moveDown();

    // Footer
    doc.fontSize(10).text(`Fait le ${new Date().toLocaleDateString('fr-FR')}`, { align: 'right' });
    doc.moveDown();
    doc.text('Signature et Cachet', { align: 'right' });

    doc.end();
  });

  app.patch("/api/exemptions/:id/pdf-url", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    
    // Only main_doctor can upload official PDF
    if ((req.user as any).role !== 'main_doctor') {
      return res.status(403).json({ message: "Seul le Médecin Principal peut officialiser." });
    }

    const id = parseInt(req.params.id);
    const { pdfUrl } = req.body;
    try {
      const exemption = await storage.updateExemptionPdf(id, pdfUrl);
      res.json(exemption);
    } catch (e) {
      res.status(404).json({ message: "Exonération introuvable" });
    }
  });

  app.patch("/api/patients/:id/image", async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    const id = parseInt(req.params.id);
    const { imageUrl } = req.body;
    try {
      const patient = await storage.updatePatientImage(id, imageUrl);
      res.json(patient);
    } catch (e) {
      res.status(404).json({ message: "Patient introuvable" });
    }
  });

  app.patch(api.auth.updateProfile.path, async (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    try {
      const input = api.auth.updateProfile.input.parse(req.body);
      const updated = await storage.updateUser((req.user as any).id, input);
      res.json(updated);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      res.status(500).json({ message: "Erreur serveur" });
    }
  });

  app.post("/api/upload", upload.single("file"), (req, res) => {
    if (!req.isAuthenticated()) return res.sendStatus(401);
    if (!req.file) return res.status(400).json({ message: "Aucun fichier téléchargé" });
    
    const filePath = `/uploads/${req.file.filename}`;
    res.json({ url: filePath });
  });

  return httpServer;
}
