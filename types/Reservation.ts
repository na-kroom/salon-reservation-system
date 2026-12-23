export type ReservationItem = {
  // 商品マスタから削除された商品は null になる
  productId: number | null;
  name: string;
  quantity: number;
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
  completedAt?: string | null;

  status: "reserved" | "completed" | "cancelled";
};
