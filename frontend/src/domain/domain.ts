export type Tier = {
  id: string;
  name: string;
  price: number;
  remaining: number;
  capacity: number;
};
export type Show = {
  id: string;
  name: string;
  venue: string;
  start: string;
  endDate: string;
  salesStart: string | null;
  salesEnd: string | null;
  status: "PUBLISHED" | "DRAFT" | "CANCELLED";
  ticketTypes: Tier[];
};
export type Pass = {
  id: string;
  eventId: string;
  eventName: string;
  typeName: string;
  start: string;
  venue: string;
  status: "USED" | "CANCELLED" | "PURCHASED";
  price: number;
  code: string;
};
export type Page<T> = { content: T[]; totalPages: number; number: number };
export type Role = "ORGANIZER" | "ATTENDEE" | "STAFF";
export const destinations: Record<Role, string> = {
  ATTENDEE: "/dashboard/tickets",
  ORGANIZER: "/dashboard/events",
  STAFF: "/dashboard/validate-qr",
};
export const money = (n: number) =>
  n
    ? new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: import.meta.env.VITE_CURRENCY || "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(n)
    : "Free";
export const date = (s: string) => new Date(s + "Z");
export const when = (s: string) =>
  date(s).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
export function category(name: string) {
  if (/tech|design|dev|summit|code|conference/i.test(name)) return "Tech";
  if (/comic|comedy|laugh|stand.up/i.test(name)) return "Comedy";
  if (/food|taste|market|brunch|culinary/i.test(name)) return "Food";
  if (/live|music|sound|rock|jazz|gig|concert|pulse|indie|acoustic/i.test(name))
    return "Music";
  return "Other";
}
export function art(name: string) {
  if (/pulse/i.test(name)) return "pulse";
  return category(name).toLowerCase();
}
export function sales(e: Show) {
  if (Date.now() >= date(e.salesEnd || e.start).getTime())
    return "Sales closed";
  if (e.salesStart && Date.now() < date(e.salesStart).getTime())
    return "Sales open " + when(e.salesStart);
  return "";
}
