import { http, unwrapResponse } from './http';
import { AuthProfile, LoginPayload, LoginResponse } from '../types/auth';

export const authService = {
  login(payload: LoginPayload) {
    return unwrapResponse<LoginResponse>(http.post('/auth/login', payload));
  },

  getProfile() {
    return unwrapResponse<AuthProfile>(http.get('/auth/profile'));
  },

  /** 退出当前设备（仅清除 Cookie，不影响其他设备） */
  logout() {
    return unwrapResponse<void>(http.post('/auth/logout'));
  },

  /** 登出所有设备（递增 tokenVersion，使所有 JWT 失效） */
  logoutAll() {
    return unwrapResponse<void>(http.post('/auth/logout-all'));
  },
};
