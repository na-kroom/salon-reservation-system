-- データの整合性とアクセス制御の強化。
begin;

-- 存在しない顧客への予約と、予約が残っている顧客の削除を防ぐ
alter table public.reservations
  add constraint reservations_customer_id_fkey
  foreign key (customer_id) references public.customers (id);

-- 想定外のステータス、終了が開始以前の予約、マイナスの金額を防ぐ
alter table public.reservations
  add constraint reservations_status_check
    check (status in ('reserved', 'completed', 'cancelled')),
  add constraint reservations_time_check check (start_time < end_time),
  add constraint reservations_price_check check (price >= 0);

alter table public.products
  add constraint products_price_check check (price >= 0);

-- sales_reservation_id_key と同じ内容の制約が重複していたため片方を外す
alter table public.sales drop constraint if exists sales_reservation_unique;

-- 売上は会計後に書き換えさせない。匿名化に必要な顧客名の列だけ更新を許可する
revoke update on public.sales from anon, authenticated;
grant update (customer_name) on public.sales to authenticated;

-- 商品画像は「店舗ID/ファイル名」で保存しているため、自店舗のフォルダだけ操作できるようにする
drop policy if exists "Authenticated users can upload product images" on storage.objects;

create policy "Shop members can upload product images"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] in (
    select sm.shop_id::text from public.shop_members sm where sm.user_id = auth.uid()
  )
);

-- 画像の削除には、参照と削除の両方の許可が必要
create policy "Shop members can view product images"
on storage.objects for select to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] in (
    select sm.shop_id::text from public.shop_members sm where sm.user_id = auth.uid()
  )
);

create policy "Shop members can delete product images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'product-images'
  and (storage.foldername(name))[1] in (
    select sm.shop_id::text from public.shop_members sm where sm.user_id = auth.uid()
  )
);

commit;
