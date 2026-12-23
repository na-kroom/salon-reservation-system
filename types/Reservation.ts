export type ReservationItem = {
  // 商品マスタから削除された商品は null になる
  productId: number | null;
  name: string;
  quantity: number;
};

// 取り消した会計の記録
export type VoidedSale = {
  id: number;
  total: number;
  voidedAt: string;
  reason: string;
};

export type Reservation = {
  id: number;
  customer: string;
  customerId: number;
  lane: string;
  date: string;
  startTime: string;
  endTime: string;
  menu: string;
  price: number;
  memo: string;
  items: ReservationItem[];
  // 会計した商品の合計（税抜）。会計前は null
  productTotal: number | null;
  voidedSales: VoidedSale[];
  completedAt?: string | null;

  status: "reserved" | "completed" | "cancelled";
};
