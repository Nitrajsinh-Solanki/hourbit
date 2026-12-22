export function isValidTodoDate(value) {
  if (typeof value !== "string" || !/^\\d{4}-\\d{2}-\\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function resolveTodoDate(value, fallback) {
  const candidate = value === null || value === undefined || value === "" ? fallback : value;
  return isValidTodoDate(candidate) ? candidate : null;
}

export function buildTodoDeleteUrl(taskId, date) {
  const params = new URLSearchParams({ taskId });
  if (typeof date === "string" && date.length > 0) {
    params.set("date", date);
  }
  return `/api/todo?${params.toString()}`;
}
