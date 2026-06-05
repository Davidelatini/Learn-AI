import { Response } from 'express';
import { query } from '../lib/db';
import { AuthRequest } from '../middleware/auth.middleware';
import { z } from 'zod';

const updateProfileSchema = z.object({
  name: z.string().min(2).optional(),
  avatar: z.string().url().optional(),
});

export async function getUsers(_req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(
      `SELECT id, email, name, role, avatar, credits, "createdAt" FROM "User" ORDER BY "createdAt" DESC`
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function updateProfile(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const fields = Object.entries(parsed.data).filter(([, v]) => v !== undefined);
    if (fields.length === 0) {
      res.status(400).json({ success: false, error: 'Nessun campo da aggiornare' });
      return;
    }

    const setClauses = fields.map(([k], i) => `"${k}" = $${i + 2}`).join(', ');
    const values = [req.user!.id, ...fields.map(([, v]) => v)];

    const { rows } = await query(
      `UPDATE "User" SET ${setClauses}, "updatedAt" = NOW() WHERE id = $1
       RETURNING id, email, name, role, avatar, credits`,
      values
    );
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function getMyEnrollments(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(
      `SELECT e.id, e."enrolledAt",
              c.id AS "courseId", c.title, c.description, c.thumbnail, c.published,
              u.id AS "authorId", u.name AS "authorName",
              (SELECT COUNT(*) FROM "Lesson" l WHERE l."courseId" = c.id)::int AS "lessonCount"
       FROM "Enrollment" e
       JOIN "Course" c ON c.id = e."courseId"
       JOIN "User" u ON u.id = c."authorId"
       WHERE e."userId" = $1
       ORDER BY e."enrolledAt" DESC`,
      [req.user!.id]
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function getMyProgress(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(
      `SELECT p.id, p.completed, p."timeSpent", p."updatedAt",
              l.id AS "lessonId", l.title AS "lessonTitle", l."courseId"
       FROM "Progress" p
       JOIN "Lesson" l ON l.id = p."lessonId"
       WHERE p."userId" = $1`,
      [req.user!.id]
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}
