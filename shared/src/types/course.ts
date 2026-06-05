export interface Course {
  id: string;
  title: string;
  description: string;
  thumbnail?: string | null;
  published: boolean;
  authorId: string;
  createdAt: Date;
  updatedAt: Date;
  author?: {
    id: string;
    name: string;
    avatar?: string | null;
  };
  tags?: Tag[];
  _count?: {
    lessons: number;
    enrollments: number;
  };
}

export interface Tag {
  id: string;
  name: string;
}

export interface CreateCourseDto {
  title: string;
  description: string;
  thumbnail?: string;
  published?: boolean;
  tagIds?: string[];
}

export interface UpdateCourseDto extends Partial<CreateCourseDto> {}
