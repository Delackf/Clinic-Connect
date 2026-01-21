# EST_Centre Médical (Système de Gestion Médicale)

## Overview

Il s'agit d'un système complet de gestion des dossiers médicaux conçu pour un environnement de centre médical. The application manages patients, medical visits, medications, exemptions (exonérations), and hospital referrals (transferts). The entire user interface is in French, as it's built for a French-speaking military medical facility.

The system implements role-based access control with four user types: Main Doctor (médecin principal), Doctor, Dentist, and Nurse/Secretary. The main doctor has approval authority for exemptions and referrals, while other roles have restricted permissions based on their function.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight client-side routing)
- **State Management**: TanStack Query (React Query) for server state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom military-themed color palette (navy blue primary, olive secondary)
- **Forms**: React Hook Form with Zod validation
- **Date Handling**: date-fns with French locale support

### Backend Architecture
- **Runtime**: Node.js with Express.js
- **Language**: TypeScript (ESM modules)
- **Authentication**: Passport.js with Local Strategy, cookie-based sessions
- **Password Security**: scrypt hashing with salt
- **Session Storage**: PostgreSQL via connect-pg-simple
- **PDF Generation**: PDFKit for official document generation

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` (shared between client and server)
- **Migrations**: Drizzle Kit with `db:push` command

### API Design
- **Contract-First**: API routes defined in `shared/routes.ts` with Zod schemas
- **RESTful Endpoints**: Standard CRUD operations for patients, visits, exemptions, referrals
- **Type Safety**: Shared types between frontend and backend via `@shared/*` path alias

### Authentication & Authorization
- **Session-based**: Express sessions stored in PostgreSQL
- **Role-Based Access Control (RBAC)**:
  - `main_doctor`: Full approval rights, can sign official documents
  - `doctor`: Can create visits and propose medical decisions
  - `dentist`: Limited to dental visits
  - `nurse`: Patient registration and modification only

### Build System
- **Development**: Vite dev server with HMR, proxied through Express
- **Production**: esbuild for server bundling, Vite for client bundling
- **Output**: Single `dist/` directory with `index.cjs` server and `public/` static assets

## External Dependencies

### Database
- **PostgreSQL**: Primary data store, requires `DATABASE_URL` environment variable

### Key NPM Packages
- **drizzle-orm** / **drizzle-kit**: Database ORM and migration tooling
- **express-session** / **connect-pg-simple**: Session management with PostgreSQL storage
- **passport** / **passport-local**: Authentication framework
- **pdfkit**: Server-side PDF document generation for official medical documents
- **@tanstack/react-query**: Client-side data fetching and caching
- **zod**: Runtime type validation shared between client and server

### Replit-Specific
- **@replit/vite-plugin-runtime-error-modal**: Development error overlay
- **@replit/vite-plugin-cartographer**: Development tooling (conditional)

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `SESSION_SECRET`: Secret key for session encryption (defaults to insecure value in development)