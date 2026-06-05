export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: Date;
  course?: {
    id: string;
    title: string;
    thumbnail?: string | null;
  };
}

export interface Certificate {
  id: string;
  userId: string;
  courseId: string;
  pdfUrl: string;
  verifyCode: string;
  createdAt: Date;
}
