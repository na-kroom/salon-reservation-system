
begin;


create or replace function public.require_sale_for_completed_reservation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.sales s
    where s.reservation_id = new.id and s.voided_at is null
  ) then
    raise exception '売上の記録がない予約は会計済みにできません';
  end if;

  return new;
end;
$$;

create trigger require_sale_on_insert
before insert on public.reservations
for each row
when (new.status = 'completed')
execute function public.require_sale_for_completed_reservation();

create trigger require_sale_on_update
before update on public.reservations
for each row
when (new.status = 'completed' and old.status is distinct from new.status)
execute function public.require_sale_for_completed_reservation();


-- 複合外部キーの参照先には、同じ列の組み合わせの一意制約が必要
alter table public.customers
  add constraint customers_shop_id_id_key unique (shop_id, id);

alter table public.reservations
  drop constraint reservations_customer_id_fkey,
  add constraint reservations_customer_id_fkey
    foreign key (shop_id, customer_id) references public.customers (shop_id, id);

commit;
