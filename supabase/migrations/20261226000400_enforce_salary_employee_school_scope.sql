-- Enforce that a salary component employee belongs to the same school as the component.
create unique index if not exists employees_school_id_id_key
 on public.employees(school_id,id);

do $$ begin
 if not exists (
  select 1 from pg_constraint
  where conname='employee_salary_components_employee_school_fk'
    and conrelid='public.employee_salary_components'::regclass
 ) then
  alter table public.employee_salary_components
   add constraint employee_salary_components_employee_school_fk
   foreign key (school_id,employee_id)
   references public.employees(school_id,id)
   on delete cascade;
 end if;
end $$;