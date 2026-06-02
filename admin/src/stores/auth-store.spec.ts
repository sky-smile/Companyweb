import { describe, it, expect, beforeEach } from 'vitest';
import { useAuthStore, authStore } from './auth-store';
import type { AuthProfile } from '../types/auth';

// 测试用的用户资料
const mockProfile: AuthProfile = {
  id: '1',
  username: 'admin',
  nickname: '管理员',
  isSuperAdmin: 1,
  roles: ['admin'],
  permissions: ['*:*'],
};

const mockNormalUser: AuthProfile = {
  id: '2',
  username: 'user',
  nickname: '普通用户',
  isSuperAdmin: 0,
  roles: ['editor'],
  permissions: ['news:create', 'news:update'],
};

describe('auth-store', () => {
  beforeEach(() => {
    // 重置 store 状态
    useAuthStore.setState({ profile: null, isAuthenticated: false });
    localStorage.clear();
  });

  describe('useAuthStore (Zustand)', () => {
    it('应该初始化为空状态', () => {
      const state = useAuthStore.getState();
      expect(state.profile).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });

    it('应该设置用户资料', () => {
      const { setProfile } = useAuthStore.getState();
      setProfile(mockProfile);

      const state = useAuthStore.getState();
      expect(state.profile).toEqual(mockProfile);
      expect(state.isAuthenticated).toBe(true);
    });

    it('应该清除会话', () => {
      const { setProfile, clearSession } = useAuthStore.getState();
      setProfile(mockProfile);
      clearSession();

      const state = useAuthStore.getState();
      expect(state.profile).toBeNull();
      expect(state.isAuthenticated).toBe(false);
    });

    it('应该检查权限 - 超级管理员', () => {
      const { setProfile, hasPermission } = useAuthStore.getState();
      setProfile(mockProfile);

      expect(hasPermission('news:create')).toBeTruthy();
      expect(hasPermission('any:permission')).toBeTruthy();
    });

    it('应该检查权限 - 普通用户', () => {
      const { setProfile, hasPermission } = useAuthStore.getState();
      setProfile(mockNormalUser);

      expect(hasPermission('news:create')).toBe(true);
      expect(hasPermission('news:update')).toBe(true);
      expect(hasPermission('news:delete')).toBe(false);
    });

    it('应该在无权限参数时返回 true', () => {
      const { setProfile, hasPermission } = useAuthStore.getState();
      setProfile(mockNormalUser);

      expect(hasPermission()).toBe(true);
      expect(hasPermission(undefined)).toBe(true);
    });

    it('应该在未登录时返回 false', () => {
      const { hasPermission } = useAuthStore.getState();

      expect(hasPermission('news:create')).toBe(false);
    });
  });

  describe('authStore (兼容 API)', () => {
    it('应该设置和获取用户资料', () => {
      authStore.setProfile(mockProfile);

      expect(authStore.getProfile()).toEqual(mockProfile);
      expect(authStore.isAuthenticated()).toBe(true);
    });

    it('应该清除会话', () => {
      authStore.setProfile(mockProfile);
      authStore.clearSession();

      expect(authStore.getProfile()).toBeNull();
      expect(authStore.isAuthenticated()).toBe(false);
    });

    it('应该检查权限', () => {
      authStore.setProfile(mockProfile);

      expect(authStore.hasPermission('news:create')).toBeTruthy();
    });

    it('应该在未登录时返回 false', () => {
      expect(authStore.hasPermission('news:create')).toBe(false);
    });
  });
});
