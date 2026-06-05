export interface Lesson {
  id: string;
  title: string;
  content: string;
  videoUrl?: string | null;
  order: number;
  courseId: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface CreateLessonDto {
  title: string;
  content: string;
  videoUrl?: string;
  order: number;
  courseId: string;
}

export interface UpdateLessonDto extends Partial<CreateLessonDto> {}

export interface Progress {
  id: string;
  userId: string;
  lessonId: string;
  completed: boolean;
  timeSpent: number;
  updatedAt: Date;
}
