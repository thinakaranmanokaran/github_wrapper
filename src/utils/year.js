/**
 * The wrapped year rolls over on February 1. Visitors in January still get the
 * previous complete January–December year instead of an almost-empty new year.
 */
export const WRAPPED_YEAR_START_MONTH = 1; // February (zero-indexed)

export function getWrappedYear(date = new Date()) {
    const year = date.getFullYear();
    return date.getMonth() < WRAPPED_YEAR_START_MONTH ? year - 1 : year;
}
