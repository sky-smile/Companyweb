import React from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Result, Button } from 'antd';
import { AdminLayout } from '../layouts/AdminLayout';
import { useAuthStore } from '../stores/auth-store';
import { AdminUsersPage } from '../pages/AdminUsersPage';
import { AnnouncementEditPage } from '../pages/AnnouncementEditPage';
import { AnnouncementsPage } from '../pages/AnnouncementsPage';
import { BannersPage } from '../pages/BannersPage';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { MediaCenterPage } from '../pages/MediaCenterPage';
import { NewsEditPage } from '../pages/NewsEditPage';
import { NewsPage } from '../pages/NewsPage';
import { PlaceholderPage } from '../pages/PlaceholderPage';
import { ProductEditPage } from '../pages/ProductEditPage';
import { ProductsPage } from '../pages/ProductsPage';
import { ProfilePage } from '../pages/ProfilePage';
import { RolesPage } from '../pages/RolesPage';
import { SettingsPage } from '../pages/SettingsPage';
import { SiteContentPage } from '../pages/SiteContentPage';
import { SiteSettingsPage } from '../pages/SiteSettingsPage';

/** 路由 → 所需权限映射（路径前缀匹配） */
const ROUTE_PERMISSIONS: Record<string, string> = {
  '/account/admin-users': 'admin-users:view',
  '/account/roles': 'roles:view',
  '/content/news': 'news:view',
  '/content/announcements': 'announcement:view',
  '/content/products': 'product:view',
  '/site/pages': 'site-page:view',
  '/site/banners': 'banner:view',
  '/site/settings': 'site-setting:view',
  '/media/upload': 'upload:image',
};

/** 获取当前路径所需的权限 */
function getRequiredPermission(pathname: string): string | undefined {
  // 精确匹配或前缀匹配（如 /content/news/123/edit 匹配 /content/news）
  const match = Object.keys(ROUTE_PERMISSIONS)
    .sort((a, b) => b.length - a.length) // 长路径优先匹配
    .find((prefix) => pathname === prefix || pathname.startsWith(prefix + '/'));
  return match ? ROUTE_PERMISSIONS[match] : undefined;
}

function ProtectedRoute({ children }: { children: React.ReactElement }) {
  const location = useLocation();
  const { isAuthenticated, hasPermission } = useAuthStore();

  if (!isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  // 路由级权限检查
  const requiredPermission = getRequiredPermission(location.pathname);
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <Result
        status="403"
        title="403"
        subTitle="抱歉，您没有权限访问此页面。"
        extra={<Button type="primary" onClick={() => window.history.back()}>返回上一页</Button>}
      />
    );
  }

  return children;
}

export function AppRouter() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<DashboardPage />} />
        <Route path="account/admin-users" element={<AdminUsersPage />} />
        <Route path="account/roles" element={<RolesPage />} />
        <Route path="account/profile" element={<ProfilePage />} />
        <Route path="account/settings" element={<SettingsPage />} />
        <Route path="content/news" element={<NewsPage />} />
        <Route path="content/news/new" element={<NewsEditPage />} />
        <Route path="content/news/:id/edit" element={<NewsEditPage />} />
        <Route path="content/announcements" element={<AnnouncementsPage />} />
        <Route path="content/announcements/new" element={<AnnouncementEditPage />} />
        <Route path="content/announcements/:id/edit" element={<AnnouncementEditPage />} />
        <Route path="content/products" element={<ProductsPage />} />
        <Route path="content/products/new" element={<ProductEditPage />} />
        <Route path="content/products/:id/edit" element={<ProductEditPage />} />
        <Route path="site/pages" element={<SiteContentPage />} />
        <Route path="site/banners" element={<BannersPage />} />
        <Route path="site/settings" element={<SiteSettingsPage />} />
        <Route path="media/upload" element={<MediaCenterPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
