create extension if not exists btree_gist;

alter table public.reservations
add constraint reservations_no_overlap
exclude using gist (
  shop_id with =,
  lane with =,
  tsrange(date + start_time, date + end_time) with &&
)
where (status <> 'cancelled');