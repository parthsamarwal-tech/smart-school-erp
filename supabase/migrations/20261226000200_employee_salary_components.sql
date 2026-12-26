-- Employee-wise recurring salary components, isolated by school membership.
create table if not exists public.employee_salary_components (
 id uuid primary key default gen_random_uuid(),
 school_id uuid not null references public.schools(id) on delete cascade,
 employee_id uuid not null references public.employees(id) on delete cascade,
 component_key text not null,
 component_name text not null,
 component_type text not null check (component_type in ('earning','deduction')),
 amount numeric(12,2) not null default 0 check (amount >= 0),
 active boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 unique (school_id, employee_id, component_key)
);
create index if not exists employee_salary_components_employee_idx on public.employee_salary_components(school_id,employee_id,active);
alter table public.employee_salary_components enable row level security;
drop policy if exists employee_salary_components_finance_all on public.employee_salary_components;
create policy employee_salary_components_finance_all on public.employee_salary_components
 for all to authenticated
 using (exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.active and ((m.role='super_admin'::app_role) or (m.school_id=employee_salary_components.school_id and m.role=any(array['school_owner'::app_role,'school_admin'::app_role,'principal'::app_role,'accountant'::app_role,'hr_manager'::app_role])))))
 with check (exists(select 1 from public.memberships m where m.user_id=(select auth.uid()) and m.active and ((m.role='super_admin'::app_role) or (m.school_id=employee_salary_components.school_id and m.role=any(array['school_owner'::app_role,'school_admin'::app_role,'principal'::app_role,'accountant'::app_role,'hr_manager'::app_role])))));
grant select,insert,update,delete on public.employee_salary_components to authenticated;
