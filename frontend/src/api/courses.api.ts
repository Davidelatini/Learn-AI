import api from './axios';
import { Course, CreateCourseDto, UpdateCourseDto, PaginatedResponse } from '@learnai/shared';

export const coursesApi = {
  getAll: async (page = 1, pageSize = 12, search?: string) => {
    const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
    if (search) params.append('search', search);
    const { data } = await api.get<{ success: boolean; data: PaginatedResponse<Course> }>(`/api/courses?${params}`);
    return data.data;
  },
  getById: async (id: string) => {
    const { data } = await api.get<{ success: boolean; data: Course }>(`/api/courses/${id}`);
    return data.data;
  },
  create: async (dto: CreateCourseDto) => {
    const { data } = await api.post<{ success: boolean; data: Course }>('/api/courses', dto);
    return data.data;
  },
  update: async (id: string, dto: UpdateCourseDto) => {
    const { data } = await api.put<{ success: boolean; data: Course }>(`/api/courses/${id}`, dto);
    return data.data;
  },
  delete: async (id: string) => {
    await api.delete(`/api/courses/${id}`);
  },
  enroll: async (id: string) => {
    const { data } = await api.post(`/api/courses/${id}/enroll`);
    return data.data;
  },
};
