import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { query, newId } from '../lib/db';
import { signToken } from '../lib/jwt';
import { z } from 'zod';

const registerSchema = z.object({
  email: z.string().email('Email non valida'),
  password: z.string().min(8, 'La password deve avere almeno 8 caratteri'),
  name: z.string().min(2, 'Il nome deve avere almeno 2 caratteri'),
  role: z.enum(['STUDENT', 'TEACHER']).optional().default('STUDENT'),
});

const loginSchema = z.object({
  email: z.string().email('Email non valida'),
  password: z.string().min(1, 'Password richiesta'),
});

export async function register(req: Request, res: Response): Promise<void> {
  try {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const { email, password, name, role } = parsed.data;

    const existing = await query(`SELECT id FROM "User" WHERE email = $1`, [email]);
    if (existing.rows.length > 0) {
      res.status(409).json({ success: false, error: 'Email già registrata' });
      return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const id = newId();

    const { rows } = await query(
      `INSERT INTO "User" (id, email, name, password, role) VALUES ($1, $2, $3, $4, $5)
       RETURNING id, email, name, role, avatar`,
      [id, email, hashedPassword, name, role]
    );

    const user = rows[0];
    const token = signToken(user);

    res.status(201).json({ success: true, data: { token, user } });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function login(req: Request, res: Response): Promise<void> {
  try {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const { email, password } = parsed.data;

    const { rows } = await query(`SELECT * FROM "User" WHERE email = $1`, [email]);
    if (rows.length === 0) {
      res.status(401).json({ success: false, error: 'Credenziali non valide' });
      return;
    }

    const user = rows[0];
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) {
      res.status(401).json({ success: false, error: 'Credenziali non valide' });
      return;
    }

    const authUser = { id: user.id, email: user.email, name: user.name, role: user.role, avatar: user.avatar };
    const token = signToken(authUser);

    res.json({ success: true, data: { token, user: authUser } });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function me(req: Request & { user?: { id: string } }, res: Response): Promise<void> {
  try {
    const { rows } = await query(
      `SELECT id, email, name, role, avatar, credits, "createdAt" FROM "User" WHERE id = $1`,
      [req.user!.id]
    );

    if (rows.length === 0) {
      res.status(404).json({ success: false, error: 'Utente non trovato' });
      return;
    }

    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}
