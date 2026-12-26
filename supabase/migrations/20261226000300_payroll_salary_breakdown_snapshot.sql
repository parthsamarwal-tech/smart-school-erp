-- Preserve the exact salary-head values used when a payroll record is generated.
alter table public.payroll_records
 add column if not exists salary_breakdown jsonb not null default '[]'::jsonb;
do $$ begin
 if not exists(select 1 from pg_constraint where conname='payroll_records_salary_breakdown_array') then
  alter table public.payroll_records add constraint payroll_records_salary_breakdown_array check (jsonb_typeof(salary_breakdown)='array');
 end if;
end $$;