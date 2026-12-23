type Page<T> = { data: T[] | null; error: unknown };

// Supabaseは一度に取得できる件数に上限があるため、分割して最後まで取得する
export async function fetchAll<T>(
  fetchPage: (from: number, to: number) => PromiseLike<Page<T>>
): Promise<T[]> {
  const PAGE_SIZE = 1000;
  const rows: T[] = [];

  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1);
    if (error) throw error;

    rows.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) return rows;
  }
}