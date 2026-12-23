-- 会計の取り消し。
-- 売上は消さずに「取り消した」という記録を残し、予約を会計前に戻してやり直せるようにする。
begin;

alter table public.sales
  add column voided_at timestamptz,
  add column voided_by uuid references auth.users (id) on delete set null,
  add column void_reason text,
  -- 取り消した会計には、必ず理由を残す
  add constraint sales_void_reason_check
    check (voided_at is null or btrim(coalesce(void_reason, '')) <> '');

-- 売上日。会計が後日になったり、取り消してやり直したりしても、来店した日の売上として集計する
alter table public.sales add column sales_date date;
update public.sales set sales_date = (created_at at time zone 'Asia/Tokyo')::date;
alter table public.sales alter column sales_date set not null;

-- 有効な会計は1予約につき1件まで。取り消し済みの会計は何件でも残せる
alter table public.sales drop constraint if exists sales_reservation_id_key;
alter table public.sales drop constraint if exists sales_reservation_unique;
create unique index sales_active_reservation_key
  on public.sales (reservation_id) where voided_at is null;
create index sales_reservation_id_idx on public.sales (reservation_id);

-- 会計済みの予約を会計前に戻せるのは、会計が取り消されているときだけにする。
-- 画面側からは売上の取り消し列を更新できないため、void_checkout を通さずに戻すことはできない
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
      old.menu, old.price, old.product)
     is distinct from
     (new.shop_id, new.customer_id, new.lane, new.date, new.start_time, new.end_time,
      new.menu, new.price, new.product)
  then
    raise exception '会計済みの予約は変更できません';
  end if;

  if (old.status, old.completed_at) is distinct from (new.status, new.completed_at) then
    if new.status = 'reserved'
       and new.completed_at is null
       and exists (
         select 1 from public.sales s
         where s.reservation_id = old.id and s.voided_at is not null
       )
       and not exists (
         select 1 from public.sales s
         where s.reservation_id = old.id and s.voided_at is null
       )
    then
      return new;
    end if;

    raise exception '会計済みの予約は変更できません';
  end if;

  return new;
end;
$$;

create or replace function public.void_checkout(p_reservation_id bigint, p_reason text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if btrim(coalesce(p_reason, '')) = '' then
    raise exception '取り消しの理由を入力してください';
  end if;

  -- SECURITY DEFINERではRLSが効かないため、所属店舗の予約かをここで確認する
  perform 1
  from public.reservations r
  where r.id = p_reservation_id
    and r.status = 'completed'
    and exists (
      select 1 from public.shop_members sm
      where sm.shop_id = r.shop_id and sm.user_id = auth.uid()
    )
  for update;

  if not found then
    raise exception '予約が存在しないか、会計済みではありません';
  end if;

  update public.sales
  set voided_at = now(), voided_by = auth.uid(), void_reason = btrim(p_reason)
  where reservation_id = p_reservation_id and voided_at is null;

  if not found then
    raise exception '取り消せる会計記録がありません';
  end if;

  update public.reservations
  set status = 'reserved', completed_at = null
  where id = p_reservation_id;
end;
$$;

revoke execute on function public.void_checkout(bigint, text) from public, anon;
grant execute on function public.void_checkout(bigint, text) to authenticated;

-- 会計: 売上日の記録と、未来の予約の確認を追加
CREATE OR REPLACE FUNCTION public.complete_checkout(p_reservation_id bigint, p_service_price integer, p_items jsonb)
 RETURNS bigint
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_shop_id bigint;
  v_customer_id bigint;
  v_customer_name text;
  v_date date;
  v_product_total integer := 0;
  v_tax integer := 0;
  v_total integer := 0;
  v_sale_id bigint;
  v_item jsonb;
  v_product_id bigint;
  v_quantity integer;
  v_product_name text;
  v_unit_price integer;
BEGIN
  -- 入力チェック
  IF p_service_price IS NULL OR p_service_price < 0 THEN
    RAISE EXCEPTION '施術料金が不正です';
  END IF;

  IF p_items IS NULL OR jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION '商品情報が不正です';
  END IF;

  -- 予約をロックして取得。
  -- SECURITY DEFINERではRLSが効かないため、所属店舗の予約かをここで確認する
  SELECT
    r.shop_id,
    r.customer_id,
    r.customer,
    r.date
  INTO
    v_shop_id,
    v_customer_id,
    v_customer_name,
    v_date
  FROM public.reservations r
  WHERE r.id = p_reservation_id
    AND r.status = 'reserved'
    AND EXISTS (
      SELECT 1 FROM public.shop_members sm
      WHERE sm.shop_id = r.shop_id AND sm.user_id = auth.uid()
    )
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '予約が存在しないか、すでに会計済みです';
  END IF;

  IF v_date > (now() AT TIME ZONE 'Asia/Tokyo')::date THEN
    RAISE EXCEPTION '未来の予約は会計できません';
  END IF;

  -- 商品IDの重複を確認
  IF EXISTS (
    SELECT 1
    FROM jsonb_array_elements(p_items) AS item
    GROUP BY (item->>'product_id')::bigint
    HAVING COUNT(*) > 1
  ) THEN
    RAISE EXCEPTION '同じ商品が重複しています';
  END IF;

  -- 商品情報と金額を検証
  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::bigint;
    v_quantity := (v_item->>'quantity')::integer;

    IF v_product_id IS NULL OR v_quantity IS NULL OR v_quantity <= 0 THEN
      RAISE EXCEPTION '商品情報または数量が不正です';
    END IF;

    SELECT p.name, p.price
    INTO v_product_name, v_unit_price
    FROM public.products p
    WHERE p.id = v_product_id
      AND p.shop_id = v_shop_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION '商品が存在しないか、別店舗の商品です';
    END IF;

    v_product_total :=
      v_product_total + (v_unit_price * v_quantity);
  END LOOP;

  -- 税額・合計を計算
  v_tax := floor(
    (p_service_price + v_product_total) * 0.1
  )::integer;

  v_total := p_service_price + v_product_total + v_tax;

  -- 会計情報を登録
  INSERT INTO public.sales (
    shop_id,
    reservation_id,
    customer_id,
    customer_name,
    sales_date,
    service_price,
    product_total,
    tax,
    total
  )
  VALUES (
    v_shop_id,
    p_reservation_id,
    v_customer_id,
    v_customer_name,
    v_date,
    p_service_price,
    v_product_total,
    v_tax,
    v_total
  )
  RETURNING id INTO v_sale_id;

  -- 商品明細を登録
  FOR v_item IN
    SELECT value FROM jsonb_array_elements(p_items)
  LOOP
    v_product_id := (v_item->>'product_id')::bigint;
    v_quantity := (v_item->>'quantity')::integer;

    SELECT p.name, p.price
    INTO v_product_name, v_unit_price
    FROM public.products p
    WHERE p.id = v_product_id
      AND p.shop_id = v_shop_id;

    INSERT INTO public.sale_items (
      sale_id,
      product_id,
      product_name,
      unit_price,
      quantity,
      subtotal
    )
    VALUES (
      v_sale_id,
      v_product_id,
      v_product_name,
      v_unit_price,
      v_quantity,
      v_unit_price * v_quantity
    );
  END LOOP;

  -- 予約の明細も、実際に会計した商品にそろえる
  DELETE FROM public.reservation_items
  WHERE reservation_id = p_reservation_id;

  INSERT INTO public.reservation_items (
    reservation_id, product_id, product_name, quantity
  )
  SELECT p_reservation_id, si.product_id, si.product_name, si.quantity
  FROM public.sale_items si
  WHERE si.sale_id = v_sale_id;

  -- 予約を会計完了にする
  UPDATE public.reservations
  SET
    price = p_service_price,
    status = 'completed',
    completed_at = now()
  WHERE id = p_reservation_id
    AND shop_id = v_shop_id;

  RETURN v_sale_id;
END;
$function$;

commit;
