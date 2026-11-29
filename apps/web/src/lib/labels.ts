/** Georgian labels and colours for statuses shown across panels. */
export const ORDER_STATUS: Record<
  string,
  [string, "neutral" | "red" | "yellow" | "green" | "blue"]
> = {
  pending: ["გადახდას ელოდება", "neutral"],
  paid: ["გადახდილი", "red"],
  packing: ["იფუთება", "yellow"],
  out_for_delivery: ["გზაშია", "yellow"],
  delivered: ["მიტანილი", "green"],
  returned: ["დაბრუნებული", "blue"],
  cancelled: ["გაუქმებული", "neutral"],
};

export const TRADE_IN_STATUS: Record<
  string,
  [string, "neutral" | "red" | "yellow" | "green" | "blue"]
> = {
  quoted: ["შეფასებული", "neutral"],
  scheduled: ["კურიერი წაიღებს", "yellow"],
  inspected: ["შემოწმდა", "blue"],
  accepted: ["მიღებული", "green"],
  rejected: ["უარყოფილი", "red"],
};

export const ROLE: Record<string, string> = {
  customer: "მყიდველი",
  admin: "ადმინი",
};

/** Button text for moving an order to a status in the admin panel. */
export const ORDER_ACTION: Record<string, string> = {
  paid: "გადახდა მიღებულია",
  packing: "შეფუთვა",
  out_for_delivery: "კურიერს გადაეცა",
  delivered: "მიტანილია",
  returned: "დაბრუნდა",
  cancelled: "გაუქმება",
};

export const TRADE_IN_CONDITION: Record<string, string> = {
  perfect: "იდეალური",
  good: "კარგი",
  scratched: "ნაკაწრებით",
};

export const PAYMENT_METHOD: Record<string, string> = {
  card: "ბარათი",
  installment: "განვადება",
  cash: "ადგილზე",
  transfer: "გადარიცხვა",
};

export const date = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;

export const FULFILLMENT: Record<string, string> = {
  courier: "კურიერი",
  pickup: "გატანა",
  store: "მაღაზიაში",
};

export const STORE_PAYMENT: Record<string, string> = {
  cash: "ნაღდი",
  tbc: "TBC ბარათი",
  bog: "საქართველოს ბანკი",
};
