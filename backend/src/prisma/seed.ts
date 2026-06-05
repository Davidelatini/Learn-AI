import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...');

  const adminPassword = await bcrypt.hash('admin1234', 12);
  const teacherPassword = await bcrypt.hash('teacher1234', 12);
  const studentPassword = await bcrypt.hash('student1234', 12);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@learnai.it' },
    update: {},
    create: { email: 'admin@learnai.it', name: 'Admin LearnAI', password: adminPassword, role: 'ADMIN' },
  });

  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@learnai.it' },
    update: {},
    create: { email: 'teacher@learnai.it', name: 'Prof. Rossi', password: teacherPassword, role: 'TEACHER' },
  });

  const student = await prisma.user.upsert({
    where: { email: 'student@learnai.it' },
    update: {},
    create: { email: 'student@learnai.it', name: 'Mario Bianchi', password: studentPassword, role: 'STUDENT' },
  });

  const course = await prisma.course.upsert({
    where: { id: 'corso-demo-1' },
    update: {},
    create: {
      id: 'corso-demo-1',
      title: 'Introduzione a Python',
      description: 'Impara le basi di Python dalla A alla Z con esempi pratici.',
      published: true,
      authorId: teacher.id,
    },
  });

  await prisma.lesson.upsert({
    where: { id: 'lezione-demo-1' },
    update: {},
    create: {
      id: 'lezione-demo-1',
      title: 'Variabili e Tipi di dato',
      content: '# Variabili in Python\n\nIn Python le variabili sono dinamicamente tipizzate...',
      order: 1,
      courseId: course.id,
    },
  });

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: course.id } },
    update: {},
    create: { userId: student.id, courseId: course.id },
  });

  console.log('✅ Seed completato!');
  console.log(`   Admin:   admin@learnai.it / admin1234`);
  console.log(`   Teacher: teacher@learnai.it / teacher1234`);
  console.log(`   Student: student@learnai.it / student1234`);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
