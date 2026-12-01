import { HttpError } from './util.js';

// Cleans event details against the template's field_schema:
// unknown keys are dropped, every value is coerced to its field type, and links must be http(s) or our own uploads.
const SAFE_URL = /^((https?:\/\/|\/uploads\/)[^\s"'<>]*|stock:[a-z0-9-]+)$/i;

function clean(field, value) {
  if (value == null || value === '') return field.type === 'list' || field.type === 'images' ? [] : '';
  switch (field.type) {
    case 'number': {
      const n = Number(value);
      return Number.isFinite(n) ? n : '';
    }
    case 'date':
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : '';
    case 'time':
      return /^\d{2}:\d{2}$/.test(value) ? value : '';
    case 'url':
    case 'image':
      return typeof value === 'string' && SAFE_URL.test(value) ? value : '';
    case 'images':
      return Array.isArray(value) ? value.filter((v) => typeof v === 'string' && SAFE_URL.test(v)).slice(0, 24) : [];
    case 'list':
      return Array.isArray(value)
        ? value.slice(0, 50).map((item) => Object.fromEntries(field.fields.map((sub) => [sub.key, clean(sub, item?.[sub.key])])))
        : [];
    case 'textarea':
      return String(value).slice(0, 2000);
    default:
      return String(value).slice(0, 300);
  }
}

export function fieldsOf(schema) {
  return schema.flatMap((group) => group.fields);
}

export function cleanDetails(schema, details = {}, { requireAll = false } = {}) {
  const out = {};
  for (const field of fieldsOf(schema)) {
    out[field.key] = clean(field, details[field.key]);
    if (requireAll && field.required && (out[field.key] === '' || out[field.key] == null)) {
      throw new HttpError(400, `"${field.label}" is required before publishing`);
    }
  }
  return out;
}

export function cleanTheme(defaults = {}, theme = {}) {
  const out = {};
  for (const key of Object.keys(defaults)) {
    out[key] = /^#[0-9a-f]{6}$/i.test(theme[key] || '') ? theme[key] : defaults[key];
  }
  return out;
}
