import { Response } from 'express';
import { query, newId } from '../lib/db';
import { AuthRequest } from '../middleware/auth.middleware';
import { z } from 'zod';

const lessonSchema = z.object({
  title: z.string().min(3),
  content: z.string().min(1),
  videoUrl: z.string().url().optional(),
  order: z.number().int().min(0),
});

export async function getLessons(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(
      `SELECT * FROM "Lesson" WHERE "courseId" = $1 ORDER BY "order" ASC`,
      [req.params.courseId]
    );
    res.json({ success: true, data: rows });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function getLesson(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(`SELECT * FROM "Lesson" WHERE id = $1`, [req.params.id]);
    if (rows.length === 0) {
      res.status(404).json({ success: false, error: 'Lezione non trovata' });
      return;
    }

    const { rows: quizzes } = await query(`SELECT * FROM "Quiz" WHERE "lessonId" = $1`, [req.params.id]);
    res.json({ success: true, data: { ...rows[0], quizzes } });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function createLesson(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = lessonSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const id = newId();
    const { title, content, videoUrl, order } = parsed.data;
    const { rows } = await query(
      `INSERT INTO "Lesson" (id, title, content, "videoUrl", "order", "courseId")
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [id, title, content, videoUrl ?? null, order, req.params.courseId]
    );
    res.status(201).json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function updateLesson(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = lessonSchema.partial().safeParse(req.body);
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
    const values = [req.params.id, ...fields.map(([, v]) => v)];

    const { rows } = await query(
      `UPDATE "Lesson" SET ${setClauses}, "updatedAt" = NOW() WHERE id = $1 RETURNING *`,
      values
    );
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function deleteLesson(req: AuthRequest, res: Response): Promise<void> {
  try {
    await query(`DELETE FROM "Lesson" WHERE id = $1`, [req.params.id]);
    res.json({ success: true, message: 'Lezione eliminata' });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function updateProgress(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { completed, timeSpent } = req.body as { completed?: boolean; timeSpent?: number };
    const id = newId();

    const { rows } = await query(
      `INSERT INTO "Progress" (id, "userId", "lessonId", completed, "timeSpent")
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT ("userId", "lessonId") DO UPDATE
         SET completed = EXCLUDED.completed, "timeSpent" = EXCLUDED."timeSpent", "updatedAt" = NOW()
       RETURNING *`,
      [id, req.user!.id, req.params.id, completed ?? false, timeSpent ?? 0]
    );
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}
