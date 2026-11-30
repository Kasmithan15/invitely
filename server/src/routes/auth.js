import bcrypt from 'bcryptjs';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { clearSession, requireRole, setSession } from '../auth.js';
import { config } from '../config.js';
import { one, query } from '../db.js';
import { HttpError, parse } from '../util.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skip: () => config.isTest,
  message: { error: 'Too many login attempts. Try again in 15 minutes.' },
});

const loginInput = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1).max(200),
});

router.post('/login', loginLimiter, async (req, res) => {
  const { email, password } = parse(loginInput, req.body);
  const user = await one('select * from users where email = $1', [email]);
  // Same message whether the email or the password is wrong
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Email or password is incorrect');
  }
  setSession(res, user);
  res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
});

router.post('/logout', (_req, res) => {
  clearSession(res);
  res.json({ ok: true });
});

router.get('/me', (req, res) => {
  res.json({ user: req.user || null });
});

const passwordInput = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8, 'must be at least 8 characters').max(200),
});

router.post('/password', requireRole('admin', 'customer'), async (req, res) => {
  const { currentPassword, newPassword } = parse(passwordInput, req.body);
  const user = await one('select password_hash from users where id = $1', [req.user.id]);
  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    throw new HttpError(400, 'Current password is incorrect');
  }
  await query('update users set password_hash = $1 where id = $2', [await bcrypt.hash(newPassword, 10), req.user.id]);
  res.json({ ok: true });
});

export default router;
