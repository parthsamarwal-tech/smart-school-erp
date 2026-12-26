-- The audit trigger is invoked by table triggers only.
-- Clients must not call this SECURITY DEFINER trigger function as an RPC.
revoke all on function public.log_school_lookup_master_change() from public;
revoke all on function public.log_school_lookup_master_change() from anon;
revoke all on function public.log_school_lookup_master_change() from authenticated;