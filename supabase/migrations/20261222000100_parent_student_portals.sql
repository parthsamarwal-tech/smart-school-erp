-- Parent and student portal identity and read access
alter table public.students add column if not exists portal_email text;
create index if not exists students_school_portal_email_idx on public.students (school_id, lower(portal_email)) where portal_email is not null;

drop policy if exists "parents linked email read own" on public.parents;
create policy "parents linked email read own" on public.parents for select to authenticated using (lower(coalesce(email,'')) = lower(coalesce(auth.jwt()->>'email','')));
drop policy if exists "guardians email read own" on public.student_guardians;
create policy "guardians email read own" on public.student_guardians for select to authenticated using (exists (select 1 from public.parents p where p.id=student_guardians.parent_id and lower(coalesce(p.email,''))=lower(coalesce(auth.jwt()->>'email',''))));
drop policy if exists "students guardian email read own" on public.students;
create policy "students guardian email read own" on public.students for select to authenticated using (
 lower(coalesce(portal_email,''))=lower(coalesce(auth.jwt()->>'email',''))
 or exists (select 1 from public.student_guardians sg join public.parents p on p.id=sg.parent_id where sg.student_id=students.id and lower(coalesce(p.email,''))=lower(coalesce(auth.jwt()->>'email','')))
);
drop policy if exists "homework guardian email read assigned class" on public.homework;
create policy "homework guardian email read assigned class" on public.homework for select to authenticated using (
 exists (select 1 from public.student_guardians sg join public.parents p on p.id=sg.parent_id join public.students s on s.id=sg.student_id where s.school_id=homework.school_id and s.class_id=homework.class_id and lower(coalesce(p.email,''))=lower(coalesce(auth.jwt()->>'email','')))
 or exists (select 1 from public.students s where s.school_id=homework.school_id and s.class_id=homework.class_id and lower(coalesce(s.portal_email,''))=lower(coalesce(auth.jwt()->>'email','')))
);
drop policy if exists "ptm guardian email read own student meetings" on public.ptm_meetings;
create policy "ptm guardian email read own student meetings" on public.ptm_meetings for select to authenticated using (
 exists (select 1 from public.student_guardians sg join public.parents p on p.id=sg.parent_id where sg.student_id=ptm_meetings.student_id and lower(coalesce(p.email,''))=lower(coalesce(auth.jwt()->>'email','')))
 or exists (select 1 from public.students s where s.id=ptm_meetings.student_id and lower(coalesce(s.portal_email,''))=lower(coalesce(auth.jwt()->>'email','')))
);
drop policy if exists "invoices guardian email read own student" on public.fee_invoices;
create policy "invoices guardian email read own student" on public.fee_invoices for select to authenticated using (
 exists (select 1 from public.student_guardians sg join public.parents p on p.id=sg.parent_id where sg.student_id=fee_invoices.student_id and lower(coalesce(p.email,''))=lower(coalesce(auth.jwt()->>'email','')))
 or exists (select 1 from public.students s where s.id=fee_invoices.student_id and lower(coalesce(s.portal_email,''))=lower(coalesce(auth.jwt()->>'email','')))
);
drop policy if exists "student fee email read own" on public.student_fee_items;
create policy "student fee email read own" on public.student_fee_items for select to authenticated using (
 exists (select 1 from public.students s where s.id=student_fee_items.student_id and lower(coalesce(s.portal_email,''))=lower(coalesce(auth.jwt()->>'email','')))
 or exists (select 1 from public.student_guardians sg join public.parents p on p.id=sg.parent_id where sg.student_id=student_fee_items.student_id and lower(coalesce(p.email,''))=lower(coalesce(auth.jwt()->>'email','')))
);
