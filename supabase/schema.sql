-- ============================================================================
-- EduSphere — Multi-Tenant SaaS for Private Tutoring Centers
-- STEP 1: Database Schema + Row Level Security (Supabase / PostgreSQL)
-- Apply via Supabase SQL Editor (service_role / postgres).
-- IDEMPOTENT: safe to re-run (if not exists / drop if exists).
-- Order: extensions -> tables -> indexes -> functions -> RLS -> policies
--        -> audit triggers -> storage.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 0. EXTENSIONS
-- ---------------------------------------------------------------------------
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 1. TENANTS
-- ---------------------------------------------------------------------------
create table if not exists tenants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 2. PROFILES (extends auth.users)
-- ---------------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  tenant_id uuid not null references tenants(id) on delete cascade,
  role text not null check (role in ('admin','professeur','parent','etudiant')),
  full_name text not null,
  phone text,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 3. PARENT-STUDENT LINKS (admin validation required)
-- ---------------------------------------------------------------------------
create table if not exists parent_student_links (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  parent_id uuid not null references profiles(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  validated_by uuid references profiles(id),
  created_at timestamptz default now(),
  unique (parent_id, student_id)
);

-- ---------------------------------------------------------------------------
-- 4. COURSES
-- ---------------------------------------------------------------------------
create table if not exists courses (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  professor_id uuid not null references profiles(id) on delete cascade,
  subject text not null,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 5. ENROLLMENTS
-- ---------------------------------------------------------------------------
create table if not exists enrollments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  unique (course_id, student_id)
);

-- ---------------------------------------------------------------------------
-- 6. SESSIONS (schedules)
-- ---------------------------------------------------------------------------
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  start_time timestamptz not null,
  end_time timestamptz not null,
  status text default 'planifiee' check (status in ('planifiee','terminee','annulee'))
);

-- ---------------------------------------------------------------------------
-- 7. ATTENDANCE
-- ---------------------------------------------------------------------------
create table if not exists attendance (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  session_id uuid not null references sessions(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  present boolean not null,
  recorded_by uuid not null references profiles(id),
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 8. PROGRESS ENTRIES (replaces classic report cards)
-- ---------------------------------------------------------------------------
create table if not exists progress_entries (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  course_id uuid not null references courses(id) on delete cascade,
  entry_type text not null check (entry_type in ('note','devoir','observation')),
  score numeric,
  max_score numeric,
  comment text,
  recorded_by uuid not null references profiles(id),
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 9. CASH PAYMENTS TRACKER
-- ---------------------------------------------------------------------------
create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  student_id uuid not null references profiles(id) on delete cascade,
  amount numeric not null,
  period text not null,
  status text not null default 'en_attente' check (status in ('paye','en_attente','en_retard')),
  marked_by uuid references profiles(id),
  marked_at timestamptz,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 10. DOCUMENTS
-- ---------------------------------------------------------------------------
create table if not exists documents (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  course_id uuid references courses(id) on delete cascade,
  uploaded_by uuid not null references profiles(id),
  storage_path text not null,
  file_type text not null,
  visible_to text[] default array['professeur','etudiant'],
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 11. MESSAGES (siloed within tenant)
-- ---------------------------------------------------------------------------
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  sender_id uuid not null references profiles(id),
  recipient_id uuid not null references profiles(id),
  content text not null,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- 12. AUDIT LOGS
-- ---------------------------------------------------------------------------
create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  tenant_id uuid not null references tenants(id) on delete cascade,
  actor_id uuid references profiles(id),
  action text not null,
  target_table text,
  target_id uuid,
  metadata jsonb,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- INDEXES
-- ---------------------------------------------------------------------------
create index if not exists idx_profiles_tenant on profiles(tenant_id);
create index if not exists idx_profiles_role on profiles(tenant_id, role);
create index if not exists idx_psl_parent on parent_student_links(parent_id);
create index if not exists idx_psl_student on parent_student_links(student_id);
create index if not exists idx_courses_prof on courses(tenant_id, professor_id);
create index if not exists idx_enroll_course on enrollments(course_id);
create index if not exists idx_enroll_student on enrollments(student_id);
create index if not exists idx_sessions_course on sessions(course_id);
create index if not exists idx_attendance_session on attendance(session_id);
create index if not exists idx_attendance_student on attendance(student_id);
create index if not exists idx_progress_student on progress_entries(student_id);
create index if not exists idx_progress_course on progress_entries(course_id);
create index if not exists idx_payments_student on payments(student_id);
create index if not exists idx_docs_course on documents(course_id);
create index if not exists idx_messages_sender on messages(sender_id);
create index if not exists idx_messages_recipient on messages(recipient_id);
create index if not exists idx_audit_tenant on audit_logs(tenant_id);

-- ---------------------------------------------------------------------------
-- HELPER FUNCTIONS (tables now exist)
-- ---------------------------------------------------------------------------
create or replace function auth_tenant_id() returns uuid
  language sql stable as $$
  select (nullif(current_setting('request.jwt.claims', true), '')::json -> 'app_metadata' ->> 'tenant_id')::uuid
$$;

create or replace function auth_role() returns text
  language sql stable as $$
  select nullif(current_setting('request.jwt.claims', true), '')::json -> 'app_metadata' ->> 'role'
$$;

create or replace function is_student_of_prof(p_student uuid, p_prof uuid) returns boolean
  language sql stable as $$
  select exists (
    select 1 from enrollments e
    join courses c on c.id = e.course_id
    where e.student_id = p_student and c.professor_id = p_prof
  )
$$;

create or replace function is_parent_of(p_parent uuid, p_student uuid) returns boolean
  language sql stable as $$
  select exists (
    select 1 from parent_student_links l
    where l.parent_id = p_parent and l.student_id = p_student and l.validated_by is not null
  )
$$;

-- ---------------------------------------------------------------------------
-- ENABLE RLS ON ALL TABLES
-- ---------------------------------------------------------------------------
alter table tenants enable row level security;
alter table profiles enable row level security;
alter table parent_student_links enable row level security;
alter table courses enable row level security;
alter table enrollments enable row level security;
alter table sessions enable row level security;
alter table attendance enable row level security;
alter table progress_entries enable row level security;
alter table payments enable row level security;
alter table documents enable row level security;
alter table messages enable row level security;
alter table audit_logs enable row level security;

-- ---------------------------------------------------------------------------
-- DROP EXISTING POLICIES (idempotent re-run)
-- ---------------------------------------------------------------------------
drop policy if exists tenants_admin_all on tenants;
drop policy if exists profiles_admin_all on profiles;
drop policy if exists profiles_prof_read_assigned on profiles;
drop policy if exists profiles_parent_read on profiles;
drop policy if exists profiles_student_read_self on profiles;
drop policy if exists psl_admin_all on parent_student_links;
drop policy if exists psl_parent_read on parent_student_links;
drop policy if exists courses_admin_all on courses;
drop policy if exists courses_prof_own on courses;
drop policy if exists courses_parent_read on courses;
drop policy if exists courses_student_read on courses;
drop policy if exists enroll_admin_all on enrollments;
drop policy if exists enroll_prof_read on enrollments;
drop policy if exists enroll_parent_read on enrollments;
drop policy if exists enroll_student_read on enrollments;
drop policy if exists sessions_admin_all on sessions;
drop policy if exists sessions_prof_own on sessions;
drop policy if exists sessions_parent_read on sessions;
drop policy if exists sessions_student_read on sessions;
drop policy if exists att_admin_read on attendance;
drop policy if exists att_prof_own on attendance;
drop policy if exists att_parent_read on attendance;
drop policy if exists att_student_read on attendance;
drop policy if exists progress_tenant_isolation on progress_entries;
drop policy if exists progress_admin_read on progress_entries;
drop policy if exists progress_student_own on progress_entries;
drop policy if exists progress_parent_linked on progress_entries;
drop policy if exists progress_prof_assigned on progress_entries;
drop policy if exists pay_admin_all on payments;
drop policy if exists pay_prof_read on payments;
drop policy if exists pay_prof_mark on payments;
drop policy if exists pay_parent_read on payments;
drop policy if exists docs_tenant_isolation on documents;
drop policy if exists docs_admin_read on documents;
drop policy if exists docs_prof_own on documents;
drop policy if exists docs_parent_read on documents;
drop policy if exists docs_student_read on documents;
drop policy if exists docs_student_upload on documents;
drop policy if exists msg_admin_read on messages;
drop policy if exists msg_tenant_isolation on messages;
drop policy if exists msg_prof_read on messages;
drop policy if exists msg_prof_insert on messages;
drop policy if exists msg_parent_read on messages;
drop policy if exists msg_parent_insert on messages;
drop policy if exists msg_student_read on messages;
drop policy if exists msg_student_insert on messages;
drop policy if exists audit_admin_read on audit_logs;
drop policy if exists audit_insert on audit_logs;
drop policy if exists storage_tenant_iso on storage.objects;

-- ===========================================================================
-- RLS POLICIES
-- ===========================================================================

-- TENANTS
create policy tenants_admin_all on tenants
  for all using (auth_role() = 'admin' and id = auth_tenant_id())
  with check (auth_role() = 'admin' and id = auth_tenant_id());

-- PROFILES
create policy profiles_admin_all on profiles
  for all using (auth_role() = 'admin' and tenant_id = auth_tenant_id())
  with check (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy profiles_prof_read_assigned on profiles
  for select using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and role = 'etudiant'
    and is_student_of_prof(id, auth.uid())
  );

create policy profiles_parent_read on profiles
  for select using (
    auth_role() = 'parent' and tenant_id = auth_tenant_id()
    and (id = auth.uid() or is_parent_of(auth.uid(), id))
  );

create policy profiles_student_read_self on profiles
  for select using (auth_role() = 'etudiant' and id = auth.uid() and tenant_id = auth_tenant_id());

-- PARENT-STUDENT LINKS
create policy psl_admin_all on parent_student_links
  for all using (auth_role() = 'admin' and tenant_id = auth_tenant_id())
  with check (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy psl_parent_read on parent_student_links
  for select using (auth_role() = 'parent' and parent_id = auth.uid() and tenant_id = auth_tenant_id());

-- COURSES
create policy courses_admin_all on courses
  for all using (auth_role() = 'admin' and tenant_id = auth_tenant_id())
  with check (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy courses_prof_own on courses
  for all using (auth_role() = 'professeur' and professor_id = auth.uid() and tenant_id = auth_tenant_id())
  with check (auth_role() = 'professeur' and professor_id = auth.uid() and tenant_id = auth_tenant_id());

create policy courses_parent_read on courses
  for select using (
    auth_role() = 'parent' and tenant_id = auth_tenant_id()
    and exists (
      select 1 from enrollments e
      join parent_student_links l on l.student_id = e.student_id
      where e.course_id = courses.id and l.parent_id = auth.uid() and l.validated_by is not null
    )
  );

create policy courses_student_read on courses
  for select using (
    auth_role() = 'etudiant' and tenant_id = auth_tenant_id()
    and exists (select 1 from enrollments e where e.course_id = courses.id and e.student_id = auth.uid())
  );

-- ENROLLMENTS
create policy enroll_admin_all on enrollments
  for all using (auth_role() = 'admin' and tenant_id = auth_tenant_id())
  with check (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy enroll_prof_read on enrollments
  for select using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (select 1 from courses c where c.id = enrollments.course_id and c.professor_id = auth.uid())
  );

create policy enroll_parent_read on enrollments
  for select using (
    auth_role() = 'parent' and tenant_id = auth_tenant_id()
    and is_parent_of(auth.uid(), student_id)
  );

create policy enroll_student_read on enrollments
  for select using (auth_role() = 'etudiant' and student_id = auth.uid() and tenant_id = auth_tenant_id());

-- SESSIONS
create policy sessions_admin_all on sessions
  for all using (auth_role() = 'admin' and tenant_id = auth_tenant_id())
  with check (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy sessions_prof_own on sessions
  for all using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (select 1 from courses c where c.id = sessions.course_id and c.professor_id = auth.uid())
  )
  with check (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (select 1 from courses c where c.id = sessions.course_id and c.professor_id = auth.uid())
  );

create policy sessions_parent_read on sessions
  for select using (
    auth_role() = 'parent' and tenant_id = auth_tenant_id()
    and exists (
      select 1 from enrollments e
      join parent_student_links l on l.student_id = e.student_id
      where e.course_id = sessions.course_id and l.parent_id = auth.uid() and l.validated_by is not null
    )
  );

create policy sessions_student_read on sessions
  for select using (
    auth_role() = 'etudiant' and tenant_id = auth_tenant_id()
    and exists (select 1 from enrollments e where e.course_id = sessions.course_id and e.student_id = auth.uid())
  );

-- ATTENDANCE
create policy att_admin_read on attendance
  for select using (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy att_prof_own on attendance
  for all using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (
      select 1 from sessions s
      join courses c on c.id = s.course_id
      where s.id = attendance.session_id and c.professor_id = auth.uid()
    )
  )
  with check (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (
      select 1 from sessions s
      join courses c on c.id = s.course_id
      where s.id = attendance.session_id and c.professor_id = auth.uid()
    )
  );

create policy att_parent_read on attendance
  for select using (auth_role() = 'parent' and tenant_id = auth_tenant_id() and is_parent_of(auth.uid(), student_id));

create policy att_student_read on attendance
  for select using (auth_role() = 'etudiant' and student_id = auth.uid() and tenant_id = auth_tenant_id());

-- PROGRESS ENTRIES
create policy progress_tenant_isolation on progress_entries
  for all using (tenant_id = auth_tenant_id());

create policy progress_admin_read on progress_entries
  for select using (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy progress_student_own on progress_entries
  for select using (auth_role() = 'etudiant' and student_id = auth.uid() and tenant_id = auth_tenant_id());

create policy progress_parent_linked on progress_entries
  for select using (
    auth_role() = 'parent' and tenant_id = auth_tenant_id()
    and is_parent_of(auth.uid(), student_id)
  );

create policy progress_prof_assigned on progress_entries
  for all using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (select 1 from courses c where c.id = progress_entries.course_id and c.professor_id = auth.uid())
  )
  with check (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and exists (select 1 from courses c where c.id = progress_entries.course_id and c.professor_id = auth.uid())
  );

-- PAYMENTS
create policy pay_admin_all on payments
  for all using (auth_role() = 'admin' and tenant_id = auth_tenant_id())
  with check (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy pay_prof_read on payments
  for select using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and is_student_of_prof(student_id, auth.uid())
  );

create policy pay_prof_mark on payments
  for update using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and is_student_of_prof(student_id, auth.uid())
  )
  with check (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and is_student_of_prof(student_id, auth.uid())
  );

create policy pay_parent_read on payments
  for select using (auth_role() = 'parent' and tenant_id = auth_tenant_id() and is_parent_of(auth.uid(), student_id));

-- DOCUMENTS
create policy docs_tenant_isolation on documents
  for all using (tenant_id = auth_tenant_id());

create policy docs_admin_read on documents
  for select using (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy docs_prof_own on documents
  for all using (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and (course_id is null or exists (select 1 from courses c where c.id = documents.course_id and c.professor_id = auth.uid()))
  )
  with check (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id()
    and (course_id is null or exists (select 1 from courses c where c.id = documents.course_id and c.professor_id = auth.uid()))
  );

create policy docs_parent_read on documents
  for select using (
    auth_role() = 'parent' and tenant_id = auth_tenant_id()
    and (
      documents.visible_to && array['parent']
      or exists (
        select 1 from enrollments e
        join parent_student_links l on l.student_id = e.student_id
        where e.course_id = documents.course_id and l.parent_id = auth.uid() and l.validated_by is not null
      )
    )
  );

create policy docs_student_read on documents
  for select using (
    auth_role() = 'etudiant' and tenant_id = auth_tenant_id()
    and (
      documents.visible_to && array['etudiant']
      or exists (select 1 from enrollments e where e.course_id = documents.course_id and e.student_id = auth.uid())
    )
  );

create policy docs_student_upload on documents
  for insert with check (auth_role() = 'etudiant' and uploaded_by = auth.uid() and tenant_id = auth_tenant_id());

-- MESSAGES
create policy msg_admin_read on messages
  for select using (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy msg_tenant_isolation on messages
  for all using (tenant_id = auth_tenant_id());

create policy msg_prof_read on messages
  for select using (auth_role() = 'professeur' and tenant_id = auth_tenant_id() and (sender_id = auth.uid() or recipient_id = auth.uid()));

create policy msg_prof_insert on messages
  for insert with check (
    auth_role() = 'professeur' and tenant_id = auth_tenant_id() and sender_id = auth.uid()
    and (
      is_student_of_prof(recipient_id, auth.uid())
      or exists (
        select 1 from enrollments e
        join parent_student_links l on l.student_id = e.student_id
        where e.student_id = recipient_id and l.parent_id = recipient_id
          and is_student_of_prof(e.student_id, auth.uid())
          and l.validated_by is not null
      )
    )
  );

create policy msg_parent_read on messages
  for select using (auth_role() = 'parent' and tenant_id = auth_tenant_id() and (sender_id = auth.uid() or recipient_id = auth.uid()));

create policy msg_parent_insert on messages
  for insert with check (
    auth_role() = 'parent' and tenant_id = auth_tenant_id() and sender_id = auth.uid()
    and exists (
      select 1 from courses c
      join enrollments e on e.course_id = c.id
      join parent_student_links l on l.student_id = e.student_id
      where c.professor_id = messages.recipient_id
        and l.parent_id = auth.uid() and l.validated_by is not null
    )
  );

create policy msg_student_read on messages
  for select using (auth_role() = 'etudiant' and tenant_id = auth_tenant_id() and (sender_id = auth.uid() or recipient_id = auth.uid()));

create policy msg_student_insert on messages
  for insert with check (
    auth_role() = 'etudiant' and tenant_id = auth_tenant_id() and sender_id = auth.uid()
    and exists (
      select 1 from enrollments e
      join courses c on c.id = e.course_id
      where c.professor_id = messages.recipient_id and e.student_id = auth.uid()
    )
  );

-- AUDIT LOGS: Admin Read-Only, but writes allowed (the DB trigger logs mutations)
create policy audit_admin_read on audit_logs
  for select using (auth_role() = 'admin' and tenant_id = auth_tenant_id());

create policy audit_insert on audit_logs
  for insert with check (tenant_id = auth_tenant_id());

-- ===========================================================================
-- AUDIT TRIGGERS (DB-level interception -> audit_logs)
-- ===========================================================================
create or replace function trg_audit() returns trigger
  language plpgsql security definer as $$
declare
  v_actor uuid := auth.uid();
  v_tenant uuid := auth_tenant_id();
  v_action text;
  v_table text := tg_table_name;
begin
  if tg_op = 'INSERT' then v_action := 'INSERT';
  elsif tg_op = 'UPDATE' then v_action := 'UPDATE';
  elsif tg_op = 'DELETE' then v_action := 'DELETE';
  end if;

  if v_tenant is null then
    if tg_op = 'DELETE' then v_tenant := coalesce(old.tenant_id, v_tenant);
    else v_tenant := coalesce(new.tenant_id, v_tenant);
    end if;
  end if;

  insert into audit_logs (tenant_id, actor_id, action, target_table, target_id, metadata)
  values (
    v_tenant,
    v_actor,
    v_action,
    v_table,
    case when tg_op = 'DELETE' then old.id else new.id end,
    jsonb_build_object(
      'op', tg_op,
      'before', to_jsonb(old) - 'tenant_id',
      'after', to_jsonb(new) - 'tenant_id'
    )
  );
  return coalesce(new, old);
end;
$$;

drop trigger if exists audit_profiles on profiles;
drop trigger if exists audit_psl on parent_student_links;
drop trigger if exists audit_courses on courses;
drop trigger if exists audit_enroll on enrollments;
drop trigger if exists audit_sessions on sessions;
drop trigger if exists audit_attendance on attendance;
drop trigger if exists audit_progress on progress_entries;
drop trigger if exists audit_payments on payments;
drop trigger if exists audit_documents on documents;
drop trigger if exists audit_messages on messages;

create trigger audit_profiles after insert or update or delete on profiles
  for each row execute function trg_audit();
create trigger audit_psl after insert or update or delete on parent_student_links
  for each row execute function trg_audit();
create trigger audit_courses after insert or update or delete on courses
  for each row execute function trg_audit();
create trigger audit_enroll after insert or update or delete on enrollments
  for each row execute function trg_audit();
create trigger audit_sessions after insert or update or delete on sessions
  for each row execute function trg_audit();
create trigger audit_attendance after insert or update or delete on attendance
  for each row execute function trg_audit();
create trigger audit_progress after insert or update or delete on progress_entries
  for each row execute function trg_audit();
create trigger audit_payments after insert or update or delete on payments
  for each row execute function trg_audit();
create trigger audit_documents after insert or update or delete on documents
  for each row execute function trg_audit();
create trigger audit_messages after insert or update or delete on messages
  for each row execute function trg_audit();

-- ===========================================================================
-- STORAGE (private bucket, signed URLs only)
-- ===========================================================================
insert into storage.buckets (id, name, public)
values ('tenant-docs', 'tenant-docs', false)
on conflict (id) do nothing;

create policy storage_tenant_iso on storage.objects
  for all using (
    bucket_id = 'tenant-docs'
    and (storage.foldername(name))[1] = auth_tenant_id()::text
  )
  with check (
    bucket_id = 'tenant-docs'
    and (storage.foldername(name))[1] = auth_tenant_id()::text
  );
