export type ActionResult<T = undefined> =
  | { ok: true; data: T; message?: string }
  | {
      ok: false;
      error: string;
      code?: string;
      fieldErrors?: Record<string, string[]>;
    };

export function actionOk<T>(data: T, message?: string): ActionResult<T> {
  return { ok: true, data, message };
}

export function actionError(
  error: string,
  options: {
    code?: string;
    fieldErrors?: Record<string, string[]>;
  } = {},
): ActionResult<never> {
  return { ok: false, error, ...options };
}

export function flattenZodError(
  issues: Array<{ path: PropertyKey[]; message: string }>,
): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const key = issue.path.join(".") || "form";
    fieldErrors[key] = [...(fieldErrors[key] ?? []), issue.message];
  }
  return fieldErrors;
}

export function friendlyPrismaError(error: unknown): string {
  if (error instanceof Error) {
    if (error.message.includes("Unique constraint")) {
      return "A record with this value already exists.";
    }
    if (error.message.includes("Foreign key constraint")) {
      return "This record is linked to other data and cannot be changed that way.";
    }
    return error.message;
  }
  return "Something went wrong. Please try again.";
}
