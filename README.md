# EduSphere — Multi-Tenant SaaS for Private Tutoring Centers

Next.js 14 (App Router) + Supabase multi-tenant platform for *cours particuliers*.
Runs on Vercel Hobby + Supabase free tier. No Stripe — cash payments only.

## Security model (non-negotiable)

- **Multi-tenancy**: every table carries `tenant_id`. All RLS policies enforce
  `tenant_id = auth.jwt() -> 'app_metadata' -> 'tenant_id'` → no cross-tenant leaks.
- **Roles** (`admin`, `professeur`, `parent`, `etudiant`) live ONLY in Supabase
  Auth `app_metadata`, written server-side via `service_role`. Never `user_metadata`.
- **No self-service signup**: admins provision accounts through the dashboard
  (`POST /api/auth/register` uses `service_role` + `assignAppMetadata`).
- **Two-level authz** in every API route (`withAuth`): role allow-list **and**
  tenant scoping (defense-in-depth on top of RLS).
- **Storage**: private bucket `tenant-docs`, tenant-prefixed paths, short-lived
  signed URLs only.
- **Messaging**: siloed per tenant; students↔professors of enrolled courses,
  parents↔professors of validated children's courses (enforced in RLS + app).
- **Audit**: DB triggers (`trg_audit`) write every mutation to `audit_logs`.

## Setup

1. **Database**: run `supabase/schema.sql` in the Supabase SQL Editor.
2. **Env**: copy `.env.example` → `.env.local` and fill in your project values.
   ```
   NEXT_PUBLIC_SUPABASE_URL=...
   NEXT_PUBLIC_SUPABASE_ANON_KEY=...
   SUPABASE_SERVICE_ROLE_KEY=...   # server-only
   ```
3. **Install / run**:
   ```bash
   npm install
   npm run dev
   ```
4. **Bootstrap a tenant**: create the first `tenant` row, then use the SQL
   Editor to create an `admin` auth user (or adapt `api/auth/register`) and set
   its `app_metadata = { role: 'admin', tenant_id: '<tenant-id>' }`,
   then log in at `/login`.

## Project map

```
app/
  (auth)/login            Login (no self-service register)
  (auth)/register         "By invitation only" info page
  (dashboard)/admin       User provisioning, metrics, parent↔student links
  (dashboard)/professeur  Roll-call, progress entry, payments, chat, docs
  (dashboard)/parent      Child switcher, attendance toasts, dues, chat
  (dashboard)/etudiant    Charts, assignment drop-zone, docs, chat
  api/                    attendance, students/[id]/progress, payments,
                          documents + documents/upload, messages, auth/register,
                          admin/links
lib/                      supabase-server, supabase-client, auth-helpers, i18n
components/               ui, forms/*, dashboard/*
types/database.ts         Strict schema types
```

## Notes / limits

- Recharts drives the interactive progress dashboards (attendance %, avg score
  per subject, trend, homework completion).
- Realtime (Supabase Postgres changes) powers messaging and parent attendance
  toasts — no long-polling, fits serverless/Vercel Hobby.
- Bilingual FR/EN via `lib/i18n.tsx` (`I18nProvider` + `useI18n`).
