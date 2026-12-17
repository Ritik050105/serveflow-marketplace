export const DEFAULT_TIME_SLOTS = [
  '09:00-11:00',
  '11:00-13:00',
  '14:00-16:00',
  '16:00-18:00',
  '18:00-20:00',
] as const;

const SLOT_REGEX = /^([01]\d|2[0-3]):([0-5]\d)-([01]\d|2[0-3]):([0-5]\d)$/;

export function formatLocalIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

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

function formatMinutes12h(totalMinutes: number): { time: string; period: 'AM' | 'PM' } {
  const hrs24 = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  const period: 'AM' | 'PM' = hrs24 >= 12 ? 'PM' : 'AM';
  const hrs12 = hrs24 % 12 === 0 ? 12 : hrs24 % 12;
  return {
    time: `${hrs12}:${String(mins).padStart(2, '0')}`,
    period,
  };
}

export function formatSlotLabel(slot: string): string {
  const parsed = parseSlotRange(slot);
  if (!parsed) return slot;
  const start = formatMinutes12h(parsed.startMinutes);
  const end = formatMinutes12h(parsed.endMinutes);
  if (start.period === end.period) {
    return `${start.time} – ${end.time} ${end.period}`;
  }
  return `${start.time} ${start.period} – ${end.time} ${end.period}`;
}

export function isSlotPastToday(slot: string, now = new Date()): boolean {
  const parsed = parseSlotRange(slot);
  if (!parsed) return false;
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  return parsed.startMinutes <= nowMinutes;
}
