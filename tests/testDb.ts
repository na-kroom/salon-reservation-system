import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

export const USER_A = "00000000-0000-0000-0000-00000000000a";
export const USER_B = "00000000-0000-0000-0000-00000000000b";

const MIGRATIONS_DIR = join(process.cwd(), "supabase/migrations");

// Supabaseが用意している認証・ストレージのうち、マイグレーションに必要な部分だけを再現する
const SUPABASE_STUB = `
  create role anon;
  create role authenticated;
  create schema auth;
  create schema storage;
  create table auth.users (id uuid primary key);
  create function auth.uid() returns uuid language sql stable
    as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id bigint, bucket_id text, name text);
  alter table storage.objects enable row level security;
  create function storage.foldername(name text) returns text[] language sql
    as $$ select string_to_array(name, '/') $$;
  grant usage on schema public, auth, storage to anon, authenticated;
`;

// 店舗1（利用者A・顧客1・商品1）と、店舗2（利用者B・顧客2・商品2）
const SEED = `
  insert into auth.users values ('${USER_A}'), ('${USER_B}');
  insert into public.shops (name) values ('店舗1'), ('店舗2');
  insert into public.shop_members (user_id, shop_id) values ('${USER_A}', 1), ('${USER_B}', 2);
  insert into public.customers (shop_id, name, kana) values (1, '顧客1', 'コキャク'), (2, '顧客2', 'コキャク');
  insert into public.products (shop_id, name, price) values (1, '商品1', 1000), (2, '商品2', 500);
`;

/** 本番と同じマイグレーションを順に適用した、テスト専用のDBを作る。 */
export async function createTestDb(): Promise<PGlite> {
  const db = await PGlite.create({ extensions: { btree_gist } });
  await db.exec(SUPABASE_STUB);

  const files = readdirSync(MIGRATIONS_DIR).filter((name) => name.endsWith(".sql")).sort();
  for (const file of files) {
    await db.exec(readFileSync(join(MIGRATIONS_DIR, file), "utf8"));
  }

  await db.exec(SEED);
  return db;
}

/** 指定した利用者としてログインした状態にする。以降の操作にはRLSが効く。 */
export async function loginAs(db: PGlite, userId: string) {
  await db.exec(`reset role; set app.user_id = '${userId}'; set role authenticated;`);
}
