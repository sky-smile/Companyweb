import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { AuthProfile } from '../types/auth';

/**
 * 认证状态 Store
 * 使用 Zustand 管理认证状态，支持持久化和响应式更新
 */
interface AuthState {
  /** 用户信息 */
  profile: AuthProfile | null;
  /** 是否已认证 */
  isAuthenticated: boolean;

  /** 设置用户信息 */
  setProfile: (profile: AuthProfile) => void;
  /** 清除会话 */
  clearSession: () => void;
  /** 检查是否有指定权限 */
  hasPermission: (permission?: string) => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      profile: null,
      isAuthenticated: false,

      setProfile: (profile: AuthProfile) => {
        set({ profile, isAuthenticated: true });
      },

      clearSession: () => {
        set({ profile: null, isAuthenticated: false });
      },

      hasPermission: (permission?: string): boolean => {
        if (permission === undefined) {
          return true;
        }

        const { profile } = get();
        if (profile === null) {
          return false;
        }

        return (
          profile.isSuperAdmin ||
          profile.permissions.includes('*:*') ||
          profile.permissions.includes(permission)
        );
      },
    }),
    {
      name: 'company-web-admin-profile',
      partialize: (state) => ({ profile: state.profile, isAuthenticated: state.isAuthenticated }),
    }
  )
);

/**
 * 兼容旧 API 的 authStore 对象
 * 保持向后兼容，内部委托给 Zustand store
 * @deprecated 请使用 useAuthStore hook 替代
 */
export const authStore = {
  getProfile(): AuthProfile | null {
    return useAuthStore.getState().profile;
  },

  clearSession() {
    useAuthStore.getState().clearSession();
  },

  setProfile(profile: AuthProfile) {
    useAuthStore.getState().setProfile(profile);
  },

  isAuthenticated(): boolean {
    return useAuthStore.getState().isAuthenticated;
  },

  hasPermission(permission?: string): boolean {
    return useAuthStore.getState().hasPermission(permission);
  },
};
