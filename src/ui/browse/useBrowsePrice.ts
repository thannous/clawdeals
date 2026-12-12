import { useFormatter } from "next-intl";

export function useBrowsePrice() {
  const format = useFormatter();
  return (amount: number | null, currency: string | null) => {
    if (amount == null || !currency) return "—";
    if (!/^[a-z]{3}$/i.test(currency)) return String(amount);
    return format.number(amount, {
      style: "currency",
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };
}
