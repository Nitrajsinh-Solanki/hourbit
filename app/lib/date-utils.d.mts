export const APP_TIME_ZONE: string;

export function isValidDateKey(value: unknown): value is string;
export function getDateKeyInTimeZone(value?: Date | string | number, timeZone?: string): string;
export function getTimeKeyInTimeZone(value?: Date | string | number, timeZone?: string): string;
export function getDateKeyParts(value: string): { year: number; month: number; day: number };
export function dateTimeKeyToUTCDate(dateKey: string, timeKey: string, timeZone?: string): Date;
export function dateKeyToUTCDate(value: string): Date;
export function addDaysToDateKey(value: string, days: number): string;
export function differenceInDateKeys(later: string, earlier: string): number;
export function formatDateKey(value: string, locale?: string, options?: Intl.DateTimeFormatOptions): string;
