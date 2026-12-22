import { apiRequest, setStoredToken } from './apiClient';
import type { AuthResponse, UserDto } from '@/types/api';

export const authApi = {
  async register(name: string, phone: string): Promise<AuthResponse> {
    const { data } = await apiRequest<AuthResponse>('/api/v1/auth/register', {
      method: 'POST',
      body: { name, phone },
      auth: false,
    });
    setStoredToken(data.token);
    return data;
  },

  async login(phone: string): Promise<AuthResponse> {
    const { data } = await apiRequest<AuthResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: { phone },
      auth: false,
    });
    setStoredToken(data.token);
    return data;
  },

  async adminLogin(email: string, password: string): Promise<AuthResponse> {
    const { data } = await apiRequest<AuthResponse>('/api/v1/auth/admin/login', {
      method: 'POST',
      body: { email, password },
      auth: false,
    });
    setStoredToken(data.token);
    return data;
  },

  async me(): Promise<UserDto> {
    const { data } = await apiRequest<UserDto>('/api/v1/auth/me');
    return data;
  },

  logout(): void {
    setStoredToken(null);
  },
};
