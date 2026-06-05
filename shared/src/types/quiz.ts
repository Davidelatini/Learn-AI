export interface Quiz {
  id: string;
  question: string;
  options: string[];
  answer: string;
  lessonId: string;
}

export interface QuizAttempt {
  id: string;
  userId: string;
  quizId: string;
  answer: string;
  correct: boolean;
  feedback?: string | null;
  createdAt: Date;
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export interface ChatSession {
  id: string;
  userId: string;
  lessonId?: string | null;
  messages: ChatMessage[];
  createdAt: Date;
  updatedAt: Date;
}
