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

export const SHOP_STATUS: Record<
  string,
  [string, "neutral" | "red" | "yellow" | "green" | "blue"]
> = {
  pending: ["განხილვაში", "yellow"],
  active: ["აქტიური", "green"],
  suspended: ["შეჩერებული", "red"],
};

export const ROLE: Record<string, string> = {
  customer: "მყიდველი",
  seller: "გამყიდველი",
  admin: "ადმინი",
};

export const PAYMENT_METHOD: Record<string, string> = {
  card: "ბარათი",
  installment: "განვადება",
  cash: "ადგილზე",
};

export const date = (d: Date) =>
  `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}.${d.getFullYear()}`;
