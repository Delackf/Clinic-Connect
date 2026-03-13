import { z } from 'zod';
import { 
  insertUserSchema, 
  insertPatientSchema, 
  insertVisitSchema, 
  insertExemptionSchema, 
  insertReferralSchema,
  patients,
  visits,
  exemptions,
  referrals,
  users
} from './schema';

// Error schemas
export const errorSchemas = {
  validation: z.object({
    message: z.string(),
    field: z.string().optional(),
  }),
  notFound: z.object({
    message: z.string(),
  }),
  unauthorized: z.object({
    message: z.string(),
  }),
};

// API Contract
export const api = {
  // Auth
  auth: {
    login: {
      method: 'POST' as const,
      path: '/api/login',
      input: z.object({ username: z.string(), password: z.string() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    logout: {
      method: 'POST' as const,
      path: '/api/logout',
      responses: {
        200: z.void(),
      },
    },
    me: {
      method: 'GET' as const,
      path: '/api/user',
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
      },
    },
    updateProfile: {
      method: 'PATCH' as const,
      path: '/api/user/profile',
      input: z.object({ fullName: z.string().optional(), imageUrl: z.string().optional() }),
      responses: {
        200: z.custom<typeof users.$inferSelect>(),
        401: errorSchemas.unauthorized,
        400: errorSchemas.validation,
      },
    },
  },

  // Patients
  patients: {
    list: {
      method: 'GET' as const,
      path: '/api/patients',
      input: z.object({
        search: z.string().optional(),
        category: z.string().optional(),
        rank: z.string().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof patients.$inferSelect>()),
      },
    },
    get: {
      method: 'GET' as const,
      path: '/api/patients/:id',
      responses: {
        200: z.custom<typeof patients.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/patients',
      input: insertPatientSchema,
      responses: {
        201: z.custom<typeof patients.$inferSelect>(),
        400: errorSchemas.validation,
      },
    },
    update: {
      method: 'PUT' as const,
      path: '/api/patients/:id',
      input: insertPatientSchema.partial(),
      responses: {
        200: z.custom<typeof patients.$inferSelect>(),
        404: errorSchemas.notFound,
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/patients/:id',
      responses: {
        200: z.object({ message: z.string() }),
        404: errorSchemas.notFound,
      },
    },
  },

  // Visits
  visits: {
    listByPatient: {
      method: 'GET' as const,
      path: '/api/patients/:id/visits',
      responses: {
        200: z.array(z.custom<typeof visits.$inferSelect & { doctor: typeof users.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/visits',
      input: insertVisitSchema.extend({
        medications: z.array(z.object({
          name: z.string(),
          dosage: z.string(),
          duration: z.string(),
        })).optional(),
      }),
      responses: {
        201: z.custom<typeof visits.$inferSelect>(),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/visits/:id',
      input: z.object({ symptoms: z.string().optional(), diagnosis: z.string().optional(), type: z.string().optional() }),
      responses: {
        200: z.custom<typeof visits.$inferSelect>(),
      },
    },
  },

  // Exemptions
  exemptions: {
    list: {
      method: 'GET' as const,
      path: '/api/exemptions',
      input: z.object({
        status: z.enum(['pending', 'approved', 'rejected']).optional(),
        patientId: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof exemptions.$inferSelect & { patient: typeof patients.$inferSelect, doctor: typeof users.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/exemptions',
      input: insertExemptionSchema,
      responses: {
        201: z.custom<typeof exemptions.$inferSelect>(),
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/exemptions/:id/status',
      input: z.object({ status: z.enum(['approved', 'rejected']) }),
      responses: {
        200: z.custom<typeof exemptions.$inferSelect>(),
      },
    },
    downloadPdf: {
      method: 'GET' as const,
      path: '/api/exemptions/:id/pdf',
      responses: {
        200: z.any(), // Blob/File
      },
    },
  },

  // Referrals
  referrals: {
    list: {
      method: 'GET' as const,
      path: '/api/referrals',
      input: z.object({
        status: z.enum(['pending', 'approved', 'rejected']).optional(),
        patientId: z.coerce.number().optional(),
      }).optional(),
      responses: {
        200: z.array(z.custom<typeof referrals.$inferSelect & { patient: typeof patients.$inferSelect, doctor: typeof users.$inferSelect }>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/referrals',
      input: insertReferralSchema,
      responses: {
        201: z.custom<typeof referrals.$inferSelect>(),
      },
    },
    updateStatus: {
      method: 'PATCH' as const,
      path: '/api/referrals/:id/status',
      input: z.object({ status: z.enum(['approved', 'rejected']) }),
      responses: {
        200: z.custom<typeof referrals.$inferSelect>(),
      },
    },
    downloadPdf: {
      method: 'GET' as const,
      path: '/api/referrals/:id/pdf',
      responses: {
        200: z.any(), // Blob/File
      },
    },
  },
};

export function buildUrl(path: string, params?: Record<string, string | number>): string {
  let url = path;
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (url.includes(`:${key}`)) {
        url = url.replace(`:${key}`, String(value));
      }
    });
  }
  return url;
}
