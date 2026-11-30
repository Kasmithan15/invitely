import crypto from 'node:crypto';
import { z } from 'zod';

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function parse(schema, data) {
  const result = schema.safeParse(data);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    throw new HttpError(400, field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data;
}

export const uuid = z.string().uuid();

export function assertUuid(id) {
  if (!uuid.safeParse(id).success) throw new HttpError(404, 'Not found');
  return id;
}

export function randomToken(bytes = 12) {
  return crypto.randomBytes(bytes).toString('base64url');
}

export function slugify(text) {
  const base = String(text)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40) || 'invitation';
  const suffix = crypto.randomBytes(3).toString('hex').slice(0, 5);
  return `${base}-${suffix}`;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Spreadsheet-safe CSV cell: quote everything, and neutralise formulas (=, +, -, @).
export function csvCell(value) {
  let s = value == null ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
