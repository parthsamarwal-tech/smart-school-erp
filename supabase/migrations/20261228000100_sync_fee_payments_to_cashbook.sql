-- Keep fee collections and the cashbook in sync for new payments.
-- Historical payments are intentionally not backfilled because the existing
-- unlinked cashbook entries cannot be safely matched to a specific invoice.

create unique index if not exists account_transactions_fee_payment_reference_uidx
  on public.account_transactions (school_id, reference)
  where reference like 'FEE-PAYMENT:%';

create or replace function public.sync_fee_payment_to_cashbook()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_school_id uuid;
  v_invoice_no text;
begin
  select fi.school_id, fi.invoice_no
    into v_school_id, v_invoice_no
  from public.fee_invoices fi
  where fi.id = new.invoice_id;

  if v_school_id is null then
    raise exception 'Fee invoice not found for payment';
  end if;

  insert into public.account_transactions
    (school_id, txn_date, direction, category, description, amount, payment_method, reference)
  values
    (
      v_school_id,
      coalesce(new.paid_at::date, current_date),
      'income',
      'Tuition Fees',
      'Fee payment for invoice ' || v_invoice_no,
      new.amount,
      new.method,
      'FEE-PAYMENT:' || new.id::text
    )
  on conflict (school_id, reference)
    where reference like 'FEE-PAYMENT:%'
    do nothing;

  return new;
end;
$function$;

revoke all on function public.sync_fee_payment_to_cashbook() from public, anon, authenticated;

drop trigger if exists trg_sync_fee_payment_to_cashbook on public.fee_payments;
create trigger trg_sync_fee_payment_to_cashbook
after insert on public.fee_payments
for each row
execute function public.sync_fee_payment_to_cashbook();