import { apptInstantMs } from "./scheduling";

const melbourne = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Australia/Melbourne", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
});

export function melbournePaymentInput(value: string | Date = new Date()): string {
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? melbourne.format(date).replace(" ", "T") : "";
}

export function parseMelbournePaymentTime(value: unknown): string | undefined {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return;
  const estimate = apptInstantMs(value);
  // Test the adjacent offsets as well. The booking helper assumes daytime
  // appointments, while a payment can be received across a DST transition.
  const instant = [estimate - 3_600_000, estimate, estimate + 3_600_000].find(ms =>
    Number.isFinite(ms) && melbournePaymentInput(new Date(ms)) === value);
  return instant === undefined ? undefined : new Date(instant).toISOString();
}
