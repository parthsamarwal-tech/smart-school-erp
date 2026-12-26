-- Harden parent PTM response: email fallback is accepted only for verified JWT emails.
create or replace function public.respond_to_ptm(p_meeting_id uuid, p_response text)
returns void language plpgsql security definer set search_path to 'public','auth'
as $function$
declare v_email text; v_email_verified boolean;
begin
 if p_response not in ('confirmed','declined','reschedule_requested') then raise exception 'Invalid PTM response'; end if;
 if auth.uid() is null then raise exception 'Authentication required'; end if;
 v_email:=lower(coalesce(auth.jwt()->>'email',''));
 v_email_verified:=coalesce(auth.jwt()->>'email_verified','false')='true';
 update public.ptm_meetings m set parent_response=p_response,parent_responded_at=now()
 where m.id=p_meeting_id and exists (
  select 1 from public.student_guardians sg join public.parents p on p.id=sg.parent_id
  where sg.student_id=m.student_id and (p.user_id=auth.uid() or (v_email_verified and v_email<>'' and lower(coalesce(p.email,''))=v_email))
 );
 if not found then raise exception 'PTM not found or not linked to this parent'; end if;
end;
$function$;

-- Keep global super-admin access consistent with is_school_member().
create or replace function public.promote_student(p_student_id uuid,p_to_class_id uuid,p_to_section_id uuid default null,p_academic_year text default null,p_remarks text default null)
returns uuid language plpgsql security definer set search_path to 'public'
as $function$
declare v_student public.students%rowtype; v_history uuid; v_role text;
begin
 select * into v_student from public.students where id=p_student_id and deleted_at is null for update;
 if not found then raise exception 'Student not found'; end if;
 if not public.is_school_member(v_student.school_id) then raise exception 'Access denied'; end if;
 select m.role::text into v_role from public.memberships m
 where m.user_id=(select auth.uid()) and m.active and (
  m.role='super_admin'::public.app_role or
  (m.school_id=v_student.school_id and m.role=any(array['school_owner'::public.app_role,'school_admin'::public.app_role,'principal'::public.app_role]))
 ) limit 1;
 if v_role is null then raise exception 'Only school administration can promote students'; end if;
 if not exists(select 1 from public.classes c where c.id=p_to_class_id and c.school_id=v_student.school_id) then raise exception 'Target class does not belong to this school'; end if;
 if p_to_section_id is not null and not exists(select 1 from public.sections sec join public.classes c on c.id=sec.class_id where sec.id=p_to_section_id and sec.class_id=p_to_class_id and c.school_id=v_student.school_id) then raise exception 'Target section does not belong to target class'; end if;
 insert into public.student_promotion_history(school_id,student_id,from_class_id,to_class_id,from_section_id,to_section_id,academic_year,remarks,promoted_by)
 values(v_student.school_id,v_student.id,v_student.class_id,p_to_class_id,v_student.section_id,p_to_section_id,p_academic_year,p_remarks,(select auth.uid())) returning id into v_history;
 update public.students set class_id=p_to_class_id,section_id=p_to_section_id where id=v_student.id;
 return v_history;
end;
$function$;

revoke all on function public.respond_to_ptm(uuid,text) from public;
grant execute on function public.respond_to_ptm(uuid,text) to authenticated;
revoke all on function public.promote_student(uuid,uuid,uuid,text,text) from public;
grant execute on function public.promote_student(uuid,uuid,uuid,text,text) to authenticated;
