import 'dotenv/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import bcrypt from 'bcryptjs';
import { Pool } from 'pg';
import { pool, newId } from '../lib/db';

async function ensureDatabase() {
  const url = new URL(process.env.DATABASE_URL!);
  const dbName = url.pathname.slice(1);
  url.pathname = '/postgres';

  const adminPool = new Pool({ connectionString: url.toString() });
  try {
    const { rows } = await adminPool.query(`SELECT 1 FROM pg_database WHERE datname = $1`, [dbName]);
    if (rows.length === 0) {
      await adminPool.query(`CREATE DATABASE "${dbName}"`);
      console.log(`✅ Database "${dbName}" creato`);
    } else {
      console.log(`ℹ️  Database "${dbName}" già esistente`);
    }
  } finally {
    await adminPool.end();
  }
}

async function main() {
  await ensureDatabase();
  console.log('📦 Creazione tabelle...');
  const schema = readFileSync(join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);

  console.log('🌱 Seeding utenti...');

  const adminId = newId();
  const teacherId = newId();
  const studentId = newId();

  await pool.query(
    `INSERT INTO "User" (id, email, name, password, role) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO NOTHING`,
    [adminId, 'admin@learnai.it', 'Admin LearnAI', await bcrypt.hash('admin1234', 12), 'ADMIN']
  );

  await pool.query(
    `INSERT INTO "User" (id, email, name, password, role) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO NOTHING`,
    [teacherId, 'teacher@learnai.it', 'Prof. Rossi', await bcrypt.hash('teacher1234', 12), 'TEACHER']
  );

  await pool.query(
    `INSERT INTO "User" (id, email, name, password, role) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (email) DO NOTHING`,
    [studentId, 'student@learnai.it', 'Mario Bianchi', await bcrypt.hash('student1234', 12), 'STUDENT']
  );

  const { rows: [teacher] } = await pool.query(`SELECT id FROM "User" WHERE email = 'teacher@learnai.it'`);
  const { rows: [student] } = await pool.query(`SELECT id FROM "User" WHERE email = 'student@learnai.it'`);

  const courseId = newId();
  await pool.query(
    `INSERT INTO "Course" (id, title, description, published, "authorId") VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT DO NOTHING`,
    [courseId, 'Introduzione a Python', 'Impara le basi di Python dalla A alla Z con esempi pratici.', true, teacher.id]
  );

  const lessonId = newId();
  await pool.query(
    `INSERT INTO "Lesson" (id, title, content, "order", "courseId") VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT DO NOTHING`,
    [lessonId, 'Variabili e Tipi di dato', '# Variabili in Python\n\nIn Python le variabili sono dinamicamente tipizzate...', 1, courseId]
  );

  await pool.query(
    `INSERT INTO "Enrollment" (id, "userId", "courseId") VALUES ($1, $2, $3)
     ON CONFLICT DO NOTHING`,
    [newId(), student.id, courseId]
  );

  console.log('✅ Seed completato!');
  console.log('   Admin:   admin@learnai.it   / admin1234');
  console.log('   Teacher: teacher@learnai.it / teacher1234');
  console.log('   Student: student@learnai.it / student1234');
}

main()
  .catch(console.error)
  .finally(() => pool.end());
