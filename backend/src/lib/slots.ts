export const STANDARD_TIME_SLOTS = [
  '09:00-11:00',
  '11:00-13:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
] as const;

const SLOT_REGEX = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseSlotRange(slot: string): { startMinutes: number; endMinutes: number } | null {
  const match = SLOT_REGEX.exec(slot.trim());
  if (!match) return null;

  const startMinutes = Number(match[1]) * 60 + Number(match[2]);
  const endMinutes = Number(match[3]) * 60 + Number(match[4]);
  if (endMinutes <= startMinutes) return null;

  return { startMinutes, endMinutes };
}

export function slotsOverlap(slotA: string, slotB: string): boolean {
  const a = parseSlotRange(slotA);
  const b = parseSlotRange(slotB);
  if (!a || !b) {
    return slotA.trim() === slotB.trim();
  }
  return a.startMinutes < b.endMinutes && b.startMinutes < a.endMinutes;
}

export function isValidScheduledDate(dateStr: string): boolean {
  if (!DATE_REGEX.test(dateStr)) return false;

  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month - 1 ||
    parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  // Allow 1-day UTC-west tolerance so evening bookings in Americas timezones aren't rejected after UTC midnight.
  const minAllowedUtc = todayUtc - 86_400_000;
  return parsed.getTime() >= minAllowedUtc;
}
