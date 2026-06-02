import axios, { type AxiosResponse } from 'axios';
import { getMessageApi } from '../lib/message-holder';
import { useAuthStore } from '../stores/auth-store';
import { ApiResponse } from '../types/api';

const apiBaseUrl = import.meta.env.VITE_API_BASE_URL ?? '/api';

export const http = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  withCredentials: true, // 自动携带 httpOnly Cookie（生产同域 / 开发跨域均可）
});

http.interceptors.response.use(
  (response) => response,
  (error) => {
    // 支持请求级抑制错误提示
    const silent = (error.config as Record<string, unknown> | undefined)?.['silent'] === true;

    // 401 由 session-expired 流程统一处理，不弹错误提示
    if (error.response?.status === 401) {
      useAuthStore.getState().clearSession();
      window.dispatchEvent(new CustomEvent('auth:session-expired'));
    } else if (!silent) {
      const messageText = error.response?.data?.message ?? error.message ?? '请求失败';
      const msgApi = getMessageApi();
      if (msgApi) {
        msgApi.error(messageText);
      }
    }

    return Promise.reject(error);
  },
);

export async function unwrapResponse<T>(
  input: Promise<AxiosResponse<ApiResponse<T>>> | AxiosResponse<ApiResponse<T>>,
): Promise<T> {
  const response = await Promise.resolve(input);

  if (response.data.code !== 0) {
    throw new Error(response.data.message);
  }

  return response.data.data;
}
