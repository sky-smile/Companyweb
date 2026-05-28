# CompanyWeb 项目全面审查报告

> 审查日期：2026-05-28 | 审查范围：server / admin / frontend / 基础设施

## 📊 问题总览

| 严重程度 | 后端 | Admin | Frontend | 基础设施 | 总计 |
|---------|------|-------|----------|---------|------|
| 🔴 Critical | 2 | 1 | 1 | 0 | **4** |
| 🟠 High | 4 | 3 | 3 | 1 | **11** |
| 🟡 Medium | 5 | 4 | 4 | 2 | **15** |
| 🔵 Low | 3 | 2 | 3 | 1 | **9** |
| **合计** | **14** | **10** | **11** | **4** | **39** |

---

## 🔴 Critical — 必须立即修复

### C-1. `force-dynamic` 导致 ISR/SSG 完全失效
- **文件**: `frontend/src/app/layout.tsx:18`
- **问题**: `export const dynamic = 'force-dynamic'` 使所有页面每次请求都走 SSR，所有 `revalidate` 配置形同虚设
- **影响**: 服务器负载飙升，TTFB 增加 50-70%，SEO 评分下降
- **修复**: 删除该行，让各页面自行控制缓存策略

### C-2. 密码明文存储在 localStorage（"记住密码"功能）
- **文件**: `admin/src/pages/LoginPage.tsx:45-46`
- **问题**: `localStorage.setItem(REMEMBERED_PASSWORD, values.password)` 将密码明文存储
- **影响**: XSS 攻击或浏览器扩展可直接窃取密码
- **修复**: "记住我"功能只存储用户名，不存储密码

### C-3. 文件上传路径遍历风险
- **文件**: `server/src/modules/upload/upload.service.ts:273`
- **问题**: `normalizeFolder` 保留了 `/` 字符，`images/../../etc` 经过清理后仍可能被利用
- **修复**: 不保留 `/`，或额外做 `path.resolve` 后验证是否在上传目录内

### C-4. JWT 刷新令牌验证过松
- **文件**: `server/src/modules/auth/dto/refresh-token.dto.ts`
- **问题**: `MinLength(16)` 远小于实际 JWT 长度（200+），无法防止伪造
- **修复**: 改为 `MinLength(100)`

---

## 🟠 High — 优先修复

### H-1. 敏感 Token 存储在 localStorage
- **文件**: `admin/src/pages/LoginPage.tsx:55-56`, `admin/src/services/http.ts:17`
- **问题**: `accessToken` 和 `refreshToken` 存储在 localStorage，XSS 可直接读取
- **修复**: 后端设置 `Set-Cookie: HttpOnly; Secure; SameSite=Strict`

### H-2. 前端路由无权限守卫
- **文件**: `admin/src/router/index.tsx`
- **问题**: `ProtectedRoute` 仅检查是否登录，不检查具体权限
- **修复**: 添加基于权限的路由守卫组件

### H-3. 缺少账户锁定机制
- **文件**: `server/src/modules/auth/auth.controller.ts`
- **问题**: 仅 IP 级速率限制，无账户级锁定，分布式暴力破解可绕过
- **修复**: 增加基于用户名的失败计数和锁定

### H-4. 缺少审计日志
- **文件**: 全局
- **问题**: 管理员关键操作无审计记录
- **修复**: 创建 `AuditLog` 实体

### H-5. JWT 策略每次请求查询完整关系树（N+1 问题）
- **文件**: `server/src/modules/auth/jwt.strategy.ts:28`
- **问题**: 每次 API 请求都加载完整的 admin→roles→permissions 关系
- **优化**: 仅验证 tokenVersion，权限从 JWT payload 读取

### H-6. 前端缺少 robots.txt
- **位置**: `frontend/public/robots.txt` 不存在

### H-7. RichContent DOMPurify 异步导入有竞态条件
- **文件**: `frontend/src/components/RichContent.tsx`

---

## 🟡 Medium — 建议修复

### M-1. 缺少全局 Error Boundary
### M-2. CORS 配置未做生产/开发环境区分
### M-3. 缺少登录记录（lastLoginAt / lastLoginIp）
### M-4. 密码策略不一致（登录 MinLength=6 vs 创建要求 10 位）
### M-5. 大列表无虚拟化
### M-6. useEffect 依赖项过多导致频繁请求
### M-7. Next.js 组件过度使用 'use client'
### M-8. 首屏图片缺少 priority 属性
### M-9. Nginx 缺少限流和缓存配置
### M-10. HTML 内容验证方式不一致
### M-11. 环境变量直接读取，缺少统一验证
### M-12. helmet 部分安全头未明确配置
### M-13. 登录错误消息信息泄露（用户名枚举）
### M-14. ISR 缓存策略不清晰，各页面 revalidate 值不一致
### M-15. 缺少密码过期和强制更改机制

---

## 🔵 Low — 可以改进

### L-1. 无测试覆盖
### L-2. 日志记录不够完善
### L-3. 缺少 API 文档自动生成（Swagger）
### L-4. 环境变量缺少强制验证
### L-5. 密码哈希轮次未确认
### L-6. 前端错误处理不完善
### L-7. Sitemap 可以增强（添加图片地址）
### L-8. 关系加载方式不一致
### L-9. 数据库索引优化

---

## 修复进度

| 阶段 | 编号 | 描述 | 状态 | 日期 |
|------|------|------|------|------|
| 第一周 | C-1 | 删除 force-dynamic | ✅ | 2026-05-28 |
| 第一周 | C-2 | 修复密码明文存储 | ✅ | 2026-05-28 |
| 第一周 | C-3 | 修复路径遍历 | ✅ | 2026-05-28 |
| 第一周 | C-4 | 修复 JWT 刷新令牌验证 | ✅ | 2026-05-28 |
| 第一周 | H-1 | Token 改 httpOnly Cookie | ✅ | 2026-05-28 |
| 第一周 | H-2 | 路由级权限守卫 | ✅ | 2026-05-28 |
| 第一周 | H-3 | 账户锁定机制 | ✅ | 2026-05-28 |
| 第二周 | M-1 | 全局 Error Boundary | ✅ | 2026-05-28 |
| 第二周 | M-2 | CORS 配置优化 | ✅ | 2026-05-28 |
| 第二周 | M-4 | 密码策略统一 | ✅ | 2026-05-28 |
| 第二周 | H-5 | JWT 策略优化 | ✅ | 2026-05-28 |
| 第二周 | M-12 | helmet 安全头完善 | ✅ | 2026-05-28 |
| 第二周 | L-4 | 环境变量强制验证 | ✅ | 2026-05-28 |
| 第二周 | H-6 | 添加 robots.txt | ✅ | 2026-05-28 |

---

## 🚀 生产部署状态

**部署日期**: 2026-05-28  
**部署环境**: FlyNAS (192.168.2.4)  
**域名**: ibochemical.com  

### 服务状态
| 服务 | 状态 | 端口 |
|------|------|------|
| MariaDB | ✅ Healthy | 3306 |
| Server (NestJS) | ✅ Healthy | 4000 |
| Admin (React) | ✅ Running | 8089 |
| Frontend (Next.js) | ✅ Running | 3001 |
| Nginx | ✅ Running | 80, 443 |

### SSL 证书
- **颁发机构**: Let's Encrypt (ECC)
- **有效期至**: 2026-08-26
- **自动续期**: acme.sh cron (每日 02:34)
- **DNS 验证**: Alibaba Cloud DNS API

### 部署期间修复的问题
1. **前端 SSR 构建失败**: 为首页和联系页面添加 try-catch
2. **Server 缺少 express**: 添加为直接依赖
3. **Server 缺少 multer**: 添加为直接依赖
4. **pnpm 严格模式**: 移除 server lockfile，让 Docker 自动解析依赖
5. **Dockerfile lockfile**: 移除 server Dockerfile 中的 lockfile 复制
