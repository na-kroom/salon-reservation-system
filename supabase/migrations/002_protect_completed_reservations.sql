-- 会計済みの予約は売上の根拠になるため、変更・削除をDB側でも禁止
-- 顧客の匿名化で書き換わる顧客名(customer)とメモ(memo)は対象外

create or replace function public.protect_completed_reservation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception '会計済みの予約は削除できません';
  end if;

  if (old.shop_id, old.customer_id, old.lane, old.date, old.start_time, old.end_time,
      old.menu, old.price, old.product, old.status, old.completed_at)
     is distinct from
     (new.shop_id, new.customer_id, new.lane, new.date, new.start_time, new.end_time,
      new.menu, new.price, new.product, new.status, new.completed_at)
  then
    raise exception '会計済みの予約は変更できません';
  end if;

  return new;
end;
$$;

drop trigger if exists protect_completed_reservation on public.reservations;

create trigger protect_completed_reservation
before update or delete on public.reservations
for each row
when (old.status = 'completed')
execute function public.protect_completed_reservation();
