import { Response } from 'express';
import { query, newId } from '../lib/db';
import { AuthRequest } from '../middleware/auth.middleware';
import { z } from 'zod';

const courseSchema = z.object({
  title: z.string().min(3),
  description: z.string().min(10),
  thumbnail: z.string().url().optional(),
  published: z.boolean().optional(),
  tagIds: z.array(z.string()).optional(),
});

export async function getCourses(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { page = '1', pageSize = '12', search } = req.query as Record<string, string>;
    const offset = (parseInt(page) - 1) * parseInt(pageSize);
    const limit = parseInt(pageSize);

    const searchFilter = search ? `AND LOWER(c.title) LIKE LOWER($3)` : '';
    const params: unknown[] = [limit, offset, ...(search ? [`%${search}%`] : [])];

    const { rows: courses } = await query(
      `SELECT c.*,
              u.id AS "authorId", u.name AS "authorName", u.avatar AS "authorAvatar",
              (SELECT COUNT(*) FROM "Lesson" l WHERE l."courseId" = c.id)::int AS "lessonCount",
              (SELECT COUNT(*) FROM "Enrollment" e WHERE e."courseId" = c.id)::int AS "enrollmentCount",
              COALESCE(
                (SELECT json_agg(json_build_object('id', t.id, 'name', t.name))
                 FROM "_CourseTags" ct JOIN "Tag" t ON t.id = ct."tagId"
                 WHERE ct."courseId" = c.id), '[]'
              ) AS tags
       FROM "Course" c
       JOIN "User" u ON u.id = c."authorId"
       WHERE c.published = true ${searchFilter}
       ORDER BY c."createdAt" DESC
       LIMIT $1 OFFSET $2`,
      params
    );

    const countParams: unknown[] = search ? [`%${search}%`] : [];
    const countFilter = search ? `AND LOWER(title) LIKE LOWER($1)` : '';
    const { rows: [{ total }] } = await query(
      `SELECT COUNT(*)::int AS total FROM "Course" WHERE published = true ${countFilter}`,
      countParams
    );

    res.json({
      success: true,
      data: { data: courses, total, page: parseInt(page), pageSize: limit, totalPages: Math.ceil(total / limit) },
    });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function getCourse(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(
      `SELECT c.*,
              u.id AS "authorId", u.name AS "authorName", u.avatar AS "authorAvatar",
              (SELECT COUNT(*) FROM "Enrollment" e WHERE e."courseId" = c.id)::int AS "enrollmentCount",
              COALESCE(
                (SELECT json_agg(json_build_object('id', t.id, 'name', t.name))
                 FROM "_CourseTags" ct JOIN "Tag" t ON t.id = ct."tagId"
                 WHERE ct."courseId" = c.id), '[]'
              ) AS tags,
              COALESCE(
                (SELECT json_agg(l ORDER BY l."order")
                 FROM "Lesson" l WHERE l."courseId" = c.id), '[]'
              ) AS lessons
       FROM "Course" c
       JOIN "User" u ON u.id = c."authorId"
       WHERE c.id = $1`,
      [req.params.id]
    );

    if (rows.length === 0) {
      res.status(404).json({ success: false, error: 'Corso non trovato' });
      return;
    }
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function createCourse(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = courseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const { tagIds, ...data } = parsed.data;
    const id = newId();

    const { rows } = await query(
      `INSERT INTO "Course" (id, title, description, thumbnail, published, "authorId")
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [id, data.title, data.description, data.thumbnail ?? null, data.published ?? false, req.user!.id]
    );

    if (tagIds?.length) {
      for (const tagId of tagIds) {
        await query(`INSERT INTO "_CourseTags" ("courseId", "tagId") VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, tagId]);
      }
    }

    res.status(201).json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function updateCourse(req: AuthRequest, res: Response): Promise<void> {
  try {
    const parsed = courseSchema.partial().safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ success: false, error: parsed.error.errors[0].message });
      return;
    }

    const { rows: existing } = await query(`SELECT * FROM "Course" WHERE id = $1`, [req.params.id]);
    if (existing.length === 0) {
      res.status(404).json({ success: false, error: 'Corso non trovato' });
      return;
    }

    if (existing[0].authorId !== req.user!.id && req.user!.role !== 'ADMIN') {
      res.status(403).json({ success: false, error: 'Non autorizzato' });
      return;
    }

    const { tagIds, ...data } = parsed.data;
    const fields = Object.entries(data).filter(([, v]) => v !== undefined);

    if (fields.length > 0) {
      const setClauses = fields.map(([k], i) => `"${k}" = $${i + 2}`).join(', ');
      const values = [req.params.id, ...fields.map(([, v]) => v)];
      await query(`UPDATE "Course" SET ${setClauses}, "updatedAt" = NOW() WHERE id = $1`, values);
    }

    if (tagIds !== undefined) {
      await query(`DELETE FROM "_CourseTags" WHERE "courseId" = $1`, [req.params.id]);
      for (const tagId of tagIds) {
        await query(`INSERT INTO "_CourseTags" ("courseId", "tagId") VALUES ($1, $2) ON CONFLICT DO NOTHING`, [req.params.id, tagId]);
      }
    }

    const { rows } = await query(`SELECT * FROM "Course" WHERE id = $1`, [req.params.id]);
    res.json({ success: true, data: rows[0] });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function deleteCourse(req: AuthRequest, res: Response): Promise<void> {
  try {
    const { rows } = await query(`SELECT * FROM "Course" WHERE id = $1`, [req.params.id]);
    if (rows.length === 0) {
      res.status(404).json({ success: false, error: 'Corso non trovato' });
      return;
    }

    if (rows[0].authorId !== req.user!.id && req.user!.role !== 'ADMIN') {
      res.status(403).json({ success: false, error: 'Non autorizzato' });
      return;
    }

    await query(`DELETE FROM "Course" WHERE id = $1`, [req.params.id]);
    res.json({ success: true, message: 'Corso eliminato' });
  } catch {
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}

export async function enrollCourse(req: AuthRequest, res: Response): Promise<void> {
  try {
    const id = newId();
    await query(
      `INSERT INTO "Enrollment" (id, "userId", "courseId") VALUES ($1, $2, $3)`,
      [id, req.user!.id, req.params.id]
    );
    res.status(201).json({ success: true, data: { id, userId: req.user!.id, courseId: req.params.id } });
  } catch (error: unknown) {
    const pgError = error as { code?: string };
    if (pgError.code === '23505') {
      res.status(409).json({ success: false, error: 'Già iscritto a questo corso' });
      return;
    }
    res.status(500).json({ success: false, error: 'Errore del server' });
  }
}
