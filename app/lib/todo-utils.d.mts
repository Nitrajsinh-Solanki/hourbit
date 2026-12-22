export function isValidTodoDate(value: unknown): value is string;
export function resolveTodoDate(value: unknown, fallback: string): string | null;
export function buildTodoDeleteUrl(taskId: string, date?: string | null): string;
