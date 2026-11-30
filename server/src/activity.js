import { query } from './db.js';

// Records one line in the activity log. Never throws: logging must not break the action itself.
export async function logActivity({ actor = null, name, role, action, eventId = null, message }) {
  try {
    await query(
      `insert into activity (actor_id, actor_name, actor_role, action, event_id, message) values ($1, $2, $3, $4, $5, $6)`,
      [actor?.id || null, (name ?? actor?.name ?? '').slice(0, 120), role || actor?.role || 'guest', action, eventId, message.slice(0, 500)],
    );
  } catch (err) {
    console.error('activity log failed', err.message);
  }
}

export const STATUS_TEXT = { attending: 'attending', maybe: 'maybe', declined: 'can’t come' };
export const people = (n) => `${n} ${n === 1 ? 'person' : 'people'}`;
