import api from './axios';
import { AuthResponse, LoginCredentials, RegisterCredentials } from '@learnai/shared';

export const authApi = {
  login: async (credentials: LoginCredentials) => {
    const { data } = await api.post<{ success: boolean; data: AuthResponse }>('/api/auth/login', credentials);
    return data.data;
  },
  register: async (credentials: RegisterCredentials) => {
    const { data } = await api.post<{ success: boolean; data: AuthResponse }>('/api/auth/register', credentials);
    return data.data;
  },
  me: async () => {
    const { data } = await api.get<{ success: boolean; data: AuthResponse['user'] }>('/api/auth/me');
    return data.data;
  },
};
