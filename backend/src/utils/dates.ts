const MS_PER_DAY = 86_400_000;

export function parseDateOnlyToUtc(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

export function toDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function todayUtcDateOnly(): string {
  return toDateOnly(new Date());
}

export function calculateRentalDays(startDate: string, endDate: string): number {
  const start = parseDateOnlyToUtc(startDate).getTime();
  const end = parseDateOnlyToUtc(endDate).getTime();
  return Math.round((end - start) / MS_PER_DAY);
}
