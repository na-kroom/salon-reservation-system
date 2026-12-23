import { useRemoteList } from "@/hooks/useRemoteList";
import { fetchProducts } from "@/utils/productApi";

export function useProducts() {
  const { items, setItems, status, reload } = useRemoteList(fetchProducts, "商品");

  return { products: items, setProducts: setItems, status, reload };
}
