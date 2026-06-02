# 状态管理架构文档

> 日期：2026-06-02
> 状态：已完成
> 提交记录：`refactor(admin): 引入 Zustand 管理认证状态`

## 📋 概述

本文档描述了项目中 Zustand 状态管理架构的设计和使用规范。

## 🏗️ 架构设计

### 技术选型

- **状态管理库**：Zustand 5.x
- **持久化**：`zustand/middleware` 的 `persist` 中间件
- **存储位置**：localStorage

### 目录结构

```
admin/src/stores/
├── auth-store.ts          # 认证状态管理
├── auth-store.spec.ts     # 认证状态测试
└── index.ts               # 统一导出（可选）
```

## 🔐 认证状态管理

### 状态接口

```typescript
interface AuthState {
  // 状态
  profile: AuthProfile | null;
  isAuthenticated: boolean;
  
  // 操作
  setProfile: (profile: AuthProfile) => void;
  clearSession: () => void;
  hasPermission: (permission?: string) => boolean;
}
```

### 使用方式

#### 1. React 组件中使用 Hook

```typescript
import { useAuthStore } from '../stores/auth-store';

function MyComponent() {
  // 方式 1：解构获取状态和方法（推荐）
  const { profile, isAuthenticated, hasPermission, clearSession } = useAuthStore();
  
  // 方式 2：使用选择器减少重渲染
  const profile = useAuthStore(state => state.profile);
  const hasPermission = useAuthStore(state => state.hasPermission);
  
  // 方式 3：在 JSX 中直接使用
  return (
    <div>
      {hasPermission('news:view') && <NewsList />}
      <button onClick={clearSession}>退出</button>
    </div>
  );
}
```

#### 2. 非 React 代码中使用

```typescript
import { useAuthStore } from '../stores/auth-store';

// 在拦截器、工具函数等非组件环境中
const { clearSession } = useAuthStore.getState();

// 示例：HTTP 拦截器
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      useAuthStore.getState().clearSession();
    }
    return Promise.reject(error);
  },
);
```

### 持久化配置

```typescript
export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      // 状态和操作
    }),
    {
      name: 'company-web-admin-profile', // localStorage 键名
      partialize: (state) => ({
        profile: state.profile,
        isAuthenticated: state.isAuthenticated,
      }),
    },
  ),
);
```

## 🔄 向后兼容

保留了旧的 `authStore` 对象 API（标记为 `@deprecated`），确保渐进式迁移：

```typescript
// 旧 API（已废弃，但仍可用）
import { authStore } from '../stores/auth-store';
const profile = authStore.getProfile();
authStore.setProfile(newProfile);

// 新 API（推荐）
import { useAuthStore } from '../stores/auth-store';
const { profile, setProfile } = useAuthStore();
```

## 📊 已迁移组件列表

| 组件 | 迁移状态 | 主要使用方式 |
|------|----------|--------------|
| `AdminLayout.tsx` | ✅ | Hook 解构 |
| `DashboardPage.tsx` | ✅ | Hook 解构 |
| `LoginPage.tsx` | ✅ | Hook 解构 |
| `ProfilePage.tsx` | ✅ | Hook 解构 |
| `SettingsPage.tsx` | ✅ | Hook 解构 |
| `NewsEditPage.tsx` | ✅ | Hook 解构 |
| `AnnouncementEditPage.tsx` | ✅ | Hook 解构 |
| `ProductEditPage.tsx` | ✅ | Hook 解构 |
| `RolesPage.tsx` | ✅ | Hook 解构 |
| `AdminUsersPage.tsx` | ✅ | Hook 解构 |
| `MediaCenterPage.tsx` | ✅ | Hook 解构 |
| `router/index.tsx` | ✅ | Hook 解构 |
| `services/http.ts` | ✅ | `getState()` |
| `AppBootstrap.tsx` | ✅ | Hook 解构 |

## 🧪 测试

### 测试文件

- `admin/src/stores/auth-store.spec.ts` - 11 个测试用例

### 测试覆盖

- 状态初始化
- `setProfile` 操作
- `clearSession` 操作
- `hasPermission` 权限检查
- 超级管理员权限
- 向后兼容 API

### 运行测试

```bash
cd admin && pnpm run test
```

## 📝 最佳实践

### 1. 使用选择器减少重渲染

```typescript
// ❌ 不推荐：整个组件会因任何状态变化而重渲染
const { profile, hasPermission, clearSession } = useAuthStore();

// ✅ 推荐：只订阅需要的状态
const profile = useAuthStore(state => state.profile);
const hasPermission = useAuthStore(state => state.hasPermission);
```

### 2. 在 useEffect 中使用

```typescript
useEffect(() => {
  // ✅ 在回调中使用 getState()
  const { hasPermission } = useAuthStore.getState();
  if (hasPermission('news:view')) {
    loadData();
  }
}, []);
```

### 3. 在事件处理中使用

```typescript
const handleLogout = async () => {
  await authService.logout();
  // ✅ 直接调用解构的方法
  clearSession();
  navigate('/login');
};
```

## 🔮 未来扩展

### 添加新的 Store

```typescript
// admin/src/stores/theme-store.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface ThemeState {
  theme: 'light' | 'dark';
  toggleTheme: () => void;
}

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: 'light',
      toggleTheme: () => set((state) => ({ 
        theme: state.theme === 'light' ? 'dark' : 'light' 
      })),
    }),
    { name: 'company-web-admin-theme' },
  ),
);
```

### DevTools 集成

```typescript
import { devtools } from 'zustand/middleware';

export const useAuthStore = create<AuthState>()(
  devtools(
    persist(
      (set, get) => ({
        // 状态和操作
      }),
      { name: 'company-web-admin-profile' },
    ),
    { name: 'AuthStore' },
  ),
);
```

## 📚 参考资源

- [Zustand 官方文档](https://zustand-demo.pmnd.rs/)
- [Zustand GitHub](https://github.com/pmndrs/zustand)
- [Zustand 中间件](https://github.com/pmndrs/zustand#middleware)

---

**文档版本**：1.0  
**最后更新**：2026-06-02  
**维护者**：开发团队
