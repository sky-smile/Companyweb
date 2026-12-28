# CompanyWeb 企业官网系统 - Code Wiki

## 项目概述

CompanyWeb 是一个现代化企业官网解决方案，采用微前端架构，包含三个独立应用：
- **官网前端 (frontend)**: Next.js 16 驱动的面向公众的品牌官网
- **后台管理 (admin)**: React 19 + Vite 构建的内容管理系统
- **后端服务 (server)**: NestJS 10 提供 RESTful API

## 技术栈总览

| 模块 | 技术栈 | 端口 | 说明 |
|------|--------|------|------|
| 官网前端 | Next.js 16 + React 19 + Tailwind CSS 4 | 3001 | SSR 渲染，SEO 友好 |
| 后台管理 | React 19 + Vite + Ant Design 6 | 4100 | 内容管理可视化编辑 |
| 后端 API | NestJS 10 + TypeORM + MariaDB | 4000 | 认证授权、内容管理、文件上传 |

---

## 一、项目结构

```
CompanyWeb/
├── server/                    # 后端服务 (NestJS)
│   ├── src/
│   │   ├── common/            # 公共模块
│   │   │   ├── decorators/    # 装饰器 (Permissions)
│   │   │   ├── dto/           # 通用 DTO
│   │   │   ├── filters/       # 异常过滤器
│   │   │   ├── guards/        # 认证守卫
│   │   │   ├── interceptors/ # 响应拦截器
│   │   │   ├── types/         # 类型定义
│   │   │   └── utils/         # 工具函数
│   │   ├── config/            # 配置模块
│   │   ├── database/          # 数据库层
│   │   │   ├── entities/      # TypeORM 实体
│   │   │   ├── migrations/     # 数据库迁移
│   │   │   └── seeds/         # 种子数据
│   │   ├── modules/           # 功能模块
│   │   │   ├── auth/          # 认证授权
│   │   │   ├── admin-user/    # 管理员管理
│   │   │   ├── role/          # 角色权限
│   │   │   ├── news/          # 新闻管理
│   │   │   ├── product/      # 产品管理
│   │   │   ├── announcement/ # 公告管理
│   │   │   ├── site-content/  # 站点内容
│   │   │   ├── upload/        # 文件上传
│   │   │   ├── cache-revalidation/ # 缓存刷新
│   │   │   └── health/        # 健康检查
│   │   ├── app.module.ts      # 根模块
│   │   └── main.ts           # 入口文件
│   └── package.json
│
├── frontend/                  # 官网前端 (Next.js)
│   ├── src/
│   │   ├── app/               # Next.js App Router
│   │   ├── components/        # React 组件
│   │   ├── lib/               # 工具库
│   │   ├── services/          # API 服务
│   │   └── types/             # 类型定义
│   └── package.json
│
├── admin/                     # 后台管理 (React + Vite)
│   ├── src/
│   │   ├── components/        # 通用组件
│   │   ├── pages/             # 页面组件
│   │   ├── services/          # API 服务
│   │   ├── stores/            # 状态管理
│   │   ├── types/             # 类型定义
│   │   ├── router/             # 路由配置
│   │   └── hooks/             # 自定义 Hooks
│   └── package.json
│
├── docker/                    # Docker 配置
│   ├── mariadb/               # 数据库配置
│   └── nginx/                 # Nginx 配置
│
├── scripts/                   # 运维脚本
├── docs/                      # 开发文档
└── docker-compose.yml        # 容器编排
```

---

## 二、后端服务详解

### 2.1 核心入口

#### main.ts
```typescript
async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  
  // 全局前缀
  app.setGlobalPrefix('api');
  
  // CORS 配置
  app.enableCors({
    origin: corsOrigins.split(',').map(origin => origin.trim()),
    credentials: true,
  });
  
  // 安全中间件
  app.use(helmet.default({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
  
  // Cookie 解析
  app.use(cookieParser());
  
  // 静态文件服务 (上传目录)
  app.use('/uploads', express.static(uploadDir));
  
  // 全局拦截器和过滤器
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new AllExceptionsFilter());
  
  // 全局验证管道
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    transform: true,
    forbidNonWhitelisted: true,
  }));
  
  await app.listen(port);
}
```

#### AppModule 架构
```typescript
@Module({
  imports: [
    ConfigModule,           // 环境变量配置
    ThrottlerModule,        // 请求限流
    TypeOrmModule,          // 数据库 ORM
    AuthModule,             // 认证模块
    AdminUserModule,        // 管理员模块
    RoleModule,             // 角色模块
    NewsModule,             // 新闻模块
    ProductModule,          // 产品模块
    AnnouncementModule,     // 公告模块
    SiteContentModule,      // 站点内容模块
    UploadModule,           // 上传模块
    CacheRevalidationModule, # 缓存刷新模块
    HealthModule,           # 健康检查模块
  ],
  providers: [
    ThrottlerGuard,         # 全局限流守卫
  ],
})
export class AppModule {}
```

### 2.2 认证模块 (Auth)

#### 认证流程
```
登录流程:
1. 用户提交用户名密码 → AuthService.login()
2. 验证用户存在且状态正常 → AuthRepository.findByUsername()
3. 验证密码 → verifyPassword(password, hash)
4. 生成 JWT Token → JwtService.signAsync()
5. 返回 accessToken + refreshToken + profile

刷新 Token 流程:
1. 接收 refreshToken → AuthService.refreshToken()
2. 验证 Token 有效性 → JwtService.verifyAsync()
3. 检查 Token 版本 → admin.tokenVersion === payload.tokenVersion
4. 生成新的 Token 对 → generateTokens()
```

#### 关键类说明

**AuthService** (`modules/auth/auth.service.ts`)
| 方法 | 职责 | 参数 | 返回值 |
|------|------|------|--------|
| login | 用户登录验证 | username, password | TokenPair + Profile |
| refreshToken | 刷新访问令牌 | refreshToken | TokenPair |
| getProfile | 获取当前用户信息 | JwtPayload | AuthProfile |
| logout | 用户登出 | userId | { success, message } |
| changePassword | 修改密码 | userId, ChangePasswordDto | { success, message } |
| generateTokens | 生成 Token 对 | admin | TokenPair |

**JwtStrategy** (`modules/auth/jwt.strategy.ts`)
- 从 Cookie 或 Header 提取 JWT
- 验证 Token 有效性
- 查询最新用户数据确保权限最新
- 检查 Token 版本防止旧 Token 滥用

#### JWT 载荷结构
```typescript
interface JwtPayload {
  sub: string;           // 用户 ID
  username: string;      // 用户名
  isSuperAdmin: boolean; // 是否超级管理员
  roles: string[];       // 角色列表
  permissions: string[]; // 权限列表
  tokenVersion: number;  // Token 版本号
}
```

### 2.3 权限系统 (RBAC)

#### 权限模型
```
超级管理员 (isSuperAdmin = true)
    │
    ├── 拥有所有权限
    └── 不受权限守卫限制

普通管理员
    │
    ├── 角色 (Role)
    │   ├── 角色 A
    │   │   └── 权限 [news:create, news:update, ...]
    │   └── 角色 B
    │       └── 权限 [product:read, ...]
    │
    └── 通过 AdminUserRole 中间表关联
```

#### 权限装饰器使用
```typescript
@Permissions('news:create', 'news:update')
async createNews(@Body() dto: CreateNewsDto, @CurrentUser() user: AuthenticatedAdminUser) {
  // ...
}
```

#### 权限守卫逻辑 (PermissionsGuard)
1. 获取路由所需的权限
2. 检查用户是否为超级管理员
3. 验证用户权限列表是否包含所需权限

### 2.4 内容管理模块

#### 新闻模块 (News)

**NewsService** 核心方法:
| 方法 | 职责 | 缓存刷新 |
|------|------|----------|
| listCategories | 获取新闻分类列表 | - |
| listNews | 分页查询新闻 | - |
| getNewsDetail | 获取新闻详情 | - |
| createNews | 创建新闻 | news-list |
| updateNews | 更新新闻 | news-list, news-{id} |
| deleteNews | 删除新闻 | news-list, news-{id} |
| listPublicNews | 公开新闻列表 | - |
| getPublicNewsDetail | 公开新闻详情 | - |

#### 产品模块 (Product)

**ProductService** 与 NewsService 结构相似:
- 支持分类管理
- 产品详情包含多图和参数
- 上下架状态控制
- 创建/更新时自动刷新缓存

#### 公告模块 (Announcement)

**AnnouncementService**:
- 支持置顶功能
- 分类管理（类型）
- 发布状态控制
- 支持摘要字段

### 2.5 文件上传模块 (Upload)

#### UploadService 核心方法

| 方法 | 职责 | 参数 | 返回值 |
|------|------|------|--------|
| saveImage | 保存图片 | file, uploadedBy, folder | UploadedFileView + MediaFileEntity |
| saveFile | 保存普通文件 | file, uploadedBy, folder | UploadedFileView + MediaFileEntity |
| findAll | 分页查询文件 | page, limit, options | { items, total, page, limit, totalPages } |
| findOne | 获取单个文件 | id | MediaFileEntity |
| remove | 删除文件 | id | { message } |
| getStatistics | 获取统计 | - | { total, images, documents, others, byFolder } |

#### 文件名编码修复
Multer 在处理中文文件名时存在编码问题，UploadService 通过 `fixFilenameEncoding()` 函数修复:
```typescript
function fixFilenameEncoding(filename: string): string {
  if (/[\x80-\xFF]/.test(filename)) {
    const buffer = Buffer.from(filename, 'latin1');
    const decoded = buffer.toString('utf8');
    if (/[\u4e00-\u9fa5]/.test(decoded)) {
      return decoded;
    }
  }
  return filename;
}
```

### 2.6 缓存刷新模块

#### CacheRevalidationService
当内容变更时，自动触发 Next.js ISR 缓存刷新:

```typescript
// 新闻创建时
this.cacheRevalidation.revalidate(['news-list']);

// 新闻更新时
this.cacheRevalidation.revalidate(['news-list', `news-${id}`]);
```

---

## 三、数据库设计

### 3.1 核心实体关系

```
┌─────────────┐       ┌─────────────────┐       ┌─────────────┐
│ AdminUser   │──────<│ AdminUserRole    │>──────│    Role     │
└─────────────┘       └─────────────────┘       └──────┬──────┘
                                                         │
                                                         │
┌─────────────┐       ┌─────────────────┐       ┌──────▼──────┐
│   Product   │──────<│ProductCategory  │       │   Role      │
└─────────────┘       └─────────────────┘       │ Permission  │
                                               └──────┬──────┘
┌─────────────┐       ┌─────────────────┐       ┌────│─────┐
│    News     │──────<│  NewsCategory   │       │Permission │
└─────────────┘       └─────────────────┘       └───────────┘
```

### 3.2 主要实体

#### AdminUserEntity
```typescript
@Entity({ name: 'admin_users' })
export class AdminUserEntity {
  id: string;                    // 主键
  username: string;              // 用户名 (唯一)
  passwordHash: string;         // 密码哈希
  nickname: string;             // 昵称
  email: string;                 // 邮箱
  phone: string;                // 电话
  status: number;               // 状态 (1=启用, 0=禁用)
  isSuperAdmin: number;         // 是否超级管理员
  lastLoginAt: Date;           // 最后登录时间
  lastLoginIp: string;         // 最后登录 IP
  tokenVersion: number;        // Token 版本号 (用于控制登录状态)
}
```

#### NewsEntity
```typescript
@Entity({ name: 'news' })
export class NewsEntity {
  id: string;
  categoryId: string;           // 分类 ID
  title: string;                // 标题
  slug: string;                 // URL 别名 (唯一)
  summary: string;              // 摘要
  coverImage: string;           // 封面图
  content: string;             // 正文内容 (HTML)
  status: number;               // 状态 (1=已发布, 0=草稿)
  isTop: number;                // 是否置顶
  publishedAt: Date;           // 发布时间
  seoTitle: string;           // SEO 标题
  seoDescription: string;      // SEO 描述
  createdBy: string;          // 创建者 ID
  updatedBy: string;           // 更新者 ID
}
```

#### ProductEntity
```typescript
@Entity({ name: 'products' })
export class ProductEntity {
  id: string;
  categoryId: string;
  name: string;                 // 产品名称
  slug: string;                 // URL 别名
  summary: string;             // 摘要
  content: string;             // 详细描述 (HTML)
  imagesJson: string;          // 多图 JSON
  parametersJson: string;      // 参数规格 JSON
  status: number;              // 状态 (1=上架, 0=下架)
  publishedAt: Date;
  sort: number;                // 排序权重
}
```

---

## 四、前端架构

### 4.1 官网前端 (frontend)

#### 目录结构
```
frontend/src/
├── app/                      # Next.js App Router
│   ├── page.tsx             # 首页
│   ├── about/               # 关于我们
│   ├── products/            # 产品中心
│   │   ├── page.tsx         # 产品列表
│   │   └── [id]/page.tsx   # 产品详情
│   ├── news/                # 新闻中心
│   ├── announcements/       # 公告中心
│   ├── contact/             # 联系我们
│   └── api/                 # API 路由
├── components/              # 通用组件
│   ├── SiteHeader.tsx       # 页头
│   ├── SiteFooter.tsx       # 页脚
│   ├── HeroBanner.tsx      # Hero 横幅
│   ├── SectionHeading.tsx  # 章节标题
│   ├── Pagination.tsx      # 分页组件
│   └── ...
├── lib/                     # 工具库
│   ├── api.ts              # API 请求封装
│   ├── public-service.ts   # 公开 API 服务
│   ├── seo.ts              # SEO 工具
│   └── use-debounce.ts     # 防抖 Hook
├── services/                # 服务层
│   └── public-service.ts   # 公开内容服务
└── types/                  # 类型定义
```

#### API 请求封装
```typescript
// lib/api.ts
const CACHE_DURATION = {
  SHORT: 60,       // 1 分钟 - 新闻列表、公告列表
  MEDIUM: 300,     // 5 分钟 - 产品列表、详情
  LONG: 3600,      // 1 小时 - 静态内容
  VERY_LONG: 86400, // 24 小时 - 站点设置
};

export async function fetchApi<T>(path: string, options?: FetchOptions): Promise<T> {
  const { revalidate = CACHE_DURATION.SHORT, tags } = options || {};
  
  const response = await fetch(`${apiBaseUrl}${path}`, {
    next: { revalidate, tags },
  });
  
  const payload = await response.json();
  
  if (payload.code !== 0) {
    throw new ApiError(payload.message, response.status, payload.code);
  }
  
  return payload.data;
}
```

#### 首页渲染逻辑
```typescript
// app/page.tsx
export default async function HomePage() {
  const [home, news, announcements, products] = await Promise.all([
    publicService.getHome(),           // 首页内容
    publicService.getNewsList(),       // 最新新闻
    publicService.getAnnouncements(),  // 最新公告
    publicService.getProducts(),       // 推荐产品
  ]);

  return (
    <>
      <HeroBanner banners={home.banners} />
      <AboutSection />
      <ProductsSection products={products.list} />
      <NewsSection news={news.list} />
      <AnnouncementsSection announcements={announcements.list} />
    </>
  );
}
```

### 4.2 后台管理 (admin)

#### 目录结构
```
admin/src/
├── components/
│   ├── common/              # 通用组件
│   │   ├── FormControls.tsx # 表单控件
│   │   ├── UploadField.tsx  # 上传字段
│   │   ├── TiptapEditor.tsx # 富文本编辑器
│   │   └── FolderSelector.tsx
│   ├── CrudPage.tsx        # CRUD 页面模板
│   └── CategoryManager.tsx  # 分类管理
├── pages/
│   ├── DashboardPage.tsx   # 仪表盘
│   ├── LoginPage.tsx       # 登录页
│   ├── AdminUsersPage.tsx  # 管理员管理
│   ├── RolesPage.tsx       # 角色管理
│   ├── NewsPage.tsx        # 新闻列表
│   ├── NewsEditPage.tsx    # 新闻编辑
│   ├── ProductsPage.tsx    # 产品列表
│   ├── ProductEditPage.tsx # 产品编辑
│   ├── AnnouncementsPage.tsx # 公告列表
│   ├── BannersPage.tsx    # Banner 管理
│   ├── MediaCenterPage.tsx # 媒体中心
│   └── SiteContentPage.tsx # 站点内容
├── services/
│   ├── http.ts             # HTTP 客户端
│   ├── auth-service.ts     # 认证服务
│   ├── news-service.ts     # 新闻服务
│   └── ...
├── stores/
│   └── auth-store.ts       # 认证状态
├── router/
│   └── index.tsx           # 路由配置
└── hooks/
    └── useMessage.ts       # 消息提示 Hook
```

#### 路由保护
```typescript
// router/index.tsx
function ProtectedRoute({ children }: { children: React.ReactElement }) {
  if (!authStore.isAuthenticated()) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return children;
}

// 路由配置
<Route path="/" element={<AdminLayout />}>
  <Route index element={<DashboardPage />} />
  <Route path="content/news" element={<NewsPage />} />
  <Route path="content/news/:id/edit" element={<NewsEditPage />} />
  // ...
</Route>
```

#### HTTP 客户端配置
```typescript
// services/http.ts
export const http = axios.create({
  baseURL: apiBaseUrl,
  timeout: 15000,
  withCredentials: true,  // 发送 httpOnly Cookie
});

// 请求拦截器 - 添加 Token
http.interceptors.request.use((config) => {
  const token = authStore.getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// 响应拦截器 - 处理 401
http.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      authStore.clearSession();
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
```

---

## 五、依赖关系

### 5.1 后端依赖

```
@nestjs/core, @nestjs/common     # NestJS 核心框架
@nestjs/config                  # 配置管理
@nestjs/jwt                    # JWT 认证
@nestjs/passport               # Passport 集成
@nestjs/typeorm                # TypeORM 集成
@nestjs/throttler              # 请求限流

typeorm                        # ORM 框架
mysql2                         # MySQL 驱动

passport, passport-jwt         # JWT 认证策略
bcryptjs                       # 密码哈希
class-transformer, class-validator # DTO 验证
sanitize-html                  # HTML 过滤
helmet                         # 安全头
cookie-parser                  # Cookie 解析
joi                           # 环境变量验证
```

### 5.2 前端依赖

**官网前端:**
```
next                           # Next.js 框架
react, react-dom              # React
dompurify                     # DOM 净化
```

**后台管理:**
```
react, react-dom               # React
react-router-dom               # 路由
antd                          # Ant Design UI
@tiptap/*                     # 富文本编辑器
axios                         # HTTP 客户端
```

### 5.3 模块间依赖图

```
AppModule
├── ConfigModule
│   └── appConfig, envValidationSchema
├── TypeOrmModule
│   └── data-source.ts
├── ThrottlerModule
│   └── ThrottlerGuard (全局)
│
├── AuthModule
│   ├── AuthService
│   ├── AuthRepository
│   ├── JwtStrategy
│   └── JwtAuthGuard
│
├── AdminUserModule
│   ├── AdminUserService
│   └── AdminUserRepository
│
├── RoleModule
│   ├── RoleService
│   └── RoleRepository
│
├── NewsModule
│   ├── NewsService
│   ├── NewsRepository
│   └── CacheRevalidationService (依赖)
│
├── ProductModule
│   ├── ProductService
│   ├── ProductRepository
│   └── CacheRevalidationService (依赖)
│
├── AnnouncementModule
│   ├── AnnouncementService
│   └── AnnouncementRepository
│
├── SiteContentModule
│   ├── SiteContentService
│   └── SiteContentRepository
│
├── UploadModule
│   ├── UploadService
│   └── MediaFileEntity (TypeORM)
│
├── CacheRevalidationModule
│   └── CacheRevalidationService
│
└── HealthModule
    └── HealthService
```

---

## 六、项目运行

### 6.1 环境要求

- Node.js >= 20 LTS
- pnpm (推荐包管理器)
- MariaDB / MySQL 10+

### 6.2 安装步骤

```bash
# 克隆项目
git clone <repository-url>
cd CompanyWeb

# 安装根依赖
pnpm install

# 安装各模块依赖
cd frontend && pnpm install
cd ../admin && pnpm install
cd ../server && pnpm install
```

### 6.3 环境配置

**后端配置 (server/.env):**
```env
# 数据库
DB_TYPE=mariadb
DB_HOST=127.0.0.1
DB_PORT=3306
DB_NAME=company_web
DB_USER=root
DB_PASSWORD=your_password

# JWT
JWT_ACCESS_SECRET=your_access_secret_min_32_chars
JWT_REFRESH_SECRET=your_refresh_secret_min_32_chars
JWT_ACCESS_EXPIRES_IN=2h
JWT_REFRESH_EXPIRES_IN=7d

# 上传
UPLOAD_DIR=uploads
UPLOAD_BASE_URL=http://localhost:4000/uploads

# CORS
CORS_ORIGINS=http://localhost:3001,http://localhost:4100
```

### 6.4 数据库初始化

```bash
# 1. 启动数据库
scripts\start-database.bat

# 2. 创建数据库
mysql -u root -p
CREATE DATABASE company_web CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

# 3. 运行迁移和种子
scripts\migrate-and-seed.bat
```

### 6.5 启动开发环境

**一键启动:**
```bash
scripts\start-all.bat
```

**手动启动:**
```bash
# 终端 1: 后端服务
cd server && pnpm run start:dev

# 终端 2: 后台管理
cd admin && pnpm run dev

# 终端 3: 官网前端
cd frontend && pnpm run dev
```

### 6.6 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 官网前端 | http://localhost:3001 | 面向公众的品牌官网 |
| 后台管理 | http://localhost:4100 | 内容管理系统 |
| 后端 API | http://localhost:4000/api | RESTful API |
| API 文档 | http://localhost:4000/api/docs | Swagger 文档 |

### 6.7 默认账号

- 用户名: `admin`
- 密码: `Admin123`

> ⚠️ 首次登录后请及时修改默认密码

### 6.8 Docker 部署

```bash
# 构建并启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f server

# 停止所有服务
docker-compose down
```

---

## 七、API 规范

### 7.1 响应格式

**成功响应:**
```json
{
  "code": 0,
  "message": "ok",
  "data": { ... }
}
```

**错误响应:**
```json
{
  "code": 10001,
  "message": "错误信息",
  "data": null
}
```

### 7.2 错误码规范

| 范围 | 说明 |
|------|------|
| `0` | 成功 |
| `10000-10999` | 通用请求和验证错误 |
| `11000-11999` | 认证和授权错误 |
| `12000-12999` | 管理员和 RBAC 错误 |
| `13000-13999` | 内容管理错误 |
| `14000-14999` | 上传和媒体错误 |
| `15000-15999` | 系统和第三方依赖错误 |

### 7.3 主要 API 端点

**认证:**
| 方法 | 端点 | 说明 | 认证 |
|------|------|------|------|
| POST | /auth/login | 用户登录 | 否 |
| POST | /auth/refresh | 刷新 Token | 否 |
| POST | /auth/logout | 用户登出 | 是 |
| GET | /auth/profile | 获取用户信息 | 是 |

**内容管理:**
| 方法 | 端点 | 说明 | 认证 |
|------|------|------|------|
| GET | /news | 新闻列表 | 是 |
| POST | /news | 创建新闻 | 是 |
| PUT | /news/:id | 更新新闻 | 是 |
| DELETE | /news/:id | 删除新闻 | 是 |
| GET | /products | 产品列表 | 是 |
| POST | /products | 创建产品 | 是 |
| GET | /announcements | 公告列表 | 是 |

**公开接口:**
| 方法 | 端点 | 说明 | 认证 |
|------|------|------|------|
| GET | /public/news | 新闻列表 | 否 |
| GET | /public/news/:id | 新闻详情 | 否 |
| GET | /public/products | 产品列表 | 否 |
| GET | /public/announcements | 公告列表 | 否 |

---

## 八、开发规范

### 8.1 代码规范

- **语言**: TypeScript (严格模式)
- **代码风格**: ESLint + Prettier
- **提交规范**: 语义化提交信息 (feat/fix/docs/chore)

### 8.2 模块开发模板

新建功能模块时遵循以下结构:

```
modules/your-module/
├── dto/
│   ├── create-your-module.dto.ts
│   ├── update-your-module.dto.ts
│   └── your-module-list-query.dto.ts
├── interfaces/
│   └── your-module-view.interface.ts
├── your-module.controller.ts
├── your-module.module.ts
├── your-module.repository.ts
└── your-module.service.ts
```

### 8.3 数据库迁移

```bash
# 生成迁移
pnpm run migration:generate -- src/database/migrations/YourMigrationName

# 运行迁移
pnpm run migration:run

# 回滚迁移
pnpm run migration:revert

# 查看迁移状态
pnpm run migration:show
```

---

## 九、常见问题

### Q1: 如何添加新的内容类型？

1. 在 `database/entities/` 创建 Entity
2. 在 `modules/` 创建完整模块 (Controller, Service, Repository, Module)
3. 在 `app.module.ts` 注册模块
4. 更新前端服务和页面

### Q2: 如何添加新的权限？

1. 在数据库 `permissions` 表添加权限记录
2. 在 `RolePermissionEntity` 建立角色-权限关联
3. 使用 `@Permissions('xxx:yyy')` 装饰器保护路由

### Q3: 如何修改 Token 过期时间？

修改 `server/.env` 中的:
```env
JWT_ACCESS_EXPIRES_IN=2h    # Access Token 有效期
JWT_REFRESH_EXPIRES_IN=7d   # Refresh Token 有效期
```

### Q4: 如何启用 HTTPS？

1. 在 Lucky 中为业务域名添加整站反向代理，目标为 `http://127.0.0.1:8088`；为 `admin.业务域名` 添加指向 `http://127.0.0.1:8089` 的子规则（可按需启用访问认证）
2. 在 Lucky 中申请证书，开启 HTTPS 跳转和 HSTS，保留原始 `Host`，并为 `www`、`admin` 配置 DNS 解析
3. 项目 nginx 仅负责内部 HTTP 路由，不再配置证书或 443 监听

---

## 十、相关文档

| 文档 | 说明 |
|------|------|
| [README](./README.md) | 项目主文档 |
| [数据库迁移指南](./docs/DATABASE_MIGRATION.md) | 数据库迁移和种子脚本 |
| [API 接口文档](./docs/api-overview.md) | 所有后端 API 详细说明 |
| [数据库设计](./docs/db-design.md) | 表结构和字段定义 |
| [部署指南](./docs/deployment.md) | 生产环境部署文档 |
| [后台管理优化记录](./docs/admin-changelog.md) | 后台系统优化历史 |

---

*文档版本: 1.0.0*
*最后更新: 2026-05-14*
