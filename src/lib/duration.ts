/** Whole months from `startDate` up to and including `endDate`. Both are dates at midnight UTC. */
export function monthsBetween(startDate: Date, endDate: Date): number {
    const dayAfter = new Date(endDate);
    dayAfter.setUTCDate(dayAfter.getUTCDate() + 1);
    const months =
        (dayAfter.getUTCFullYear() - startDate.getUTCFullYear()) * 12 +
        (dayAfter.getUTCMonth() - startDate.getUTCMonth());
    return dayAfter.getUTCDate() < startDate.getUTCDate() ? months - 1 : months;
}

/**
 * Compact duration such as "2 yrs 3 mo", "1 yr" or "5 mo". Returns an empty string when the
 * range is shorter than a month (or reversed), so callers choose their own fallback.
 */
export function formatDuration(startDate: Date, endDate: Date): string {
    const totalMonths = monthsBetween(startDate, endDate);
    if (totalMonths <= 0) return '';
    const years = Math.floor(totalMonths / 12);
    const months = totalMonths % 12;
    const parts: string[] = [];
    if (years > 0) parts.push(`${years} yr${years !== 1 ? 's' : ''}`);
    if (months > 0) parts.push(`${months} mo`);
    return parts.join(' ');
}

/** Whether a role that ends on `endDate` (midnight UTC) still runs at `now`. The end date counts. */
export function isCurrent(endDate: Date, now: Date): boolean {
    return now.valueOf() < endDate.valueOf() + 86_400_000;
}
