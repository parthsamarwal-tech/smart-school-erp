-- Add covering indexes for salary employee and admission rate-limit foreign keys.
create index if not exists employee_salary_components_employee_id_idx
  on public.employee_salary_components (employee_id);

create index if not exists public_admission_rate_limits_school_id_idx
  on public.public_admission_rate_limits (school_id);

-- Avoid per-row auth.uid() evaluation in the school audit insert policy.
drop policy if exists "school master audit insert" on public.school_master_audit_logs;
create policy "school master audit insert" on public.school_master_audit_logs
  for insert to authenticated
  with check (is_school_member(school_id) and actor_id = (select auth.uid()));
