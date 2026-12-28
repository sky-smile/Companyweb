# CompanyWeb 生产环境部署文档

## 项目概述

CompanyWeb 是一个基于 NestJS + React + Next.js 的全栈企业网站系统，使用 Docker Compose 进行容器化部署。

**技术栈：**
- 后端：NestJS (4000端口) + TypeORM + MariaDB 11.4
- 管理后台：React + Vite (独立域名构建，部署在 `admin.业务域名` 根路径，由内部 8089 网关提供 `/api`)
- 前端：Next.js (3001端口，SSR)
- 公网入口：Lucky（域名、HTTPS 证书、访问控制）
- 内部网关：Nginx (仅监听宿主机回环地址 `127.0.0.1:8088`，不管理域名和证书)

---

## 环境要求

- Docker 20.10+
- Docker Compose 2.0+
- WSL / Linux / macOS

---

## 目录结构

```
Companyweb/
├── server/              # NestJS 后端
├── admin/               # React 管理后台
├── frontend/            # Next.js 前端
├── docker/
│   └── nginx/
│       └── docker-compose.conf  # Nginx 配置
├── docker-compose.yml   # 编排文件
├── .env                 # 环境变量（不提交到版本库）
└── DEPLOYMENT.md        # 本文档
```

---

## 配置文件说明

### 1. 环境变量 (.env)

复制 `.env.example` 或创建 `.env` 文件：

```bash
# 数据库配置
DB_ROOT_PASSWORD=[REDACTED]
DB_DATABASE=company_web

# JWT 配置
JWT_ACCESS_SECRET=[REDACTED]
JWT_ACCESS_EXPIRES_IN=2h
JWT_REFRESH_SECRET=[REDACTED]
JWT_REFRESH_EXPIRES_IN=7d

# 应用配置
APP_URL=https://ibochemical.com
# 服务端 CORS 配置位于 server/.env，需包含所有对外访问来源
CORS_ORIGINS=https://ibochemical.com

# 管理员账号（首次启动自动创建）
ADMIN_USERNAME=admin
ADMIN_PASSWORD=[REDACTED]
ADMIN_EMAIL=admin@example.com
```

**⚠️ 安全提示：**
- 生产环境请使用强密码替换 `[REDACTED]` 占位符
- `.env` 文件不应提交到版本控制系统
- 定期轮换 JWT 密钥

### 2. Docker Compose 服务

| 服务名 | 镜像 | 容器内端口 | 宿主机端口 | 说明 |
|--------|------|-----------|-----------|------|
| mariadb | mariadb:11.4 | 3306 | 无映射 | 数据库，仅容器网络可访问 |
| server | 本地构建 | 4000 | 无映射 | NestJS API 服务 |
| admin | 本地构建 | 80 | 无映射 | React 管理后台，根路径构建，静态资源在 `/assets/` |
| frontend | 本地构建 | 3001 | 无映射 | Next.js 前端 |
| nginx | nginx:stable-alpine | 80 / 8089 | `127.0.0.1:8088`、`127.0.0.1:8089` | 内部 HTTP 网关：8088 主站，8089 管理后台 |

宿主机 80/443 由飞牛 NAS 上的 Lucky 管理。Lucky 将主站域名整站转发到 `http://127.0.0.1:8088`，将管理后台域名整站转发到 `http://127.0.0.1:8089`。可通过 `WEB_GATEWAY_BIND_IP`、`WEB_GATEWAY_PORT`、`ADMIN_GATEWAY_BIND_IP`、`ADMIN_GATEWAY_PORT` 调整绑定，默认均只允许本机访问。

---

## 部署步骤

### 第一步：准备环境

```bash
cd /home/sky/GitHub/Companyweb

# 确认 Docker 正常运行
docker --version
docker compose version
```

### 第二步：配置环境变量

```bash
# 创建 .env 文件（如果不存在）
cat > .env << 'EOF'
DB_ROOT_PASSWORD=[REDACTED]
DB_DATABASE=company_web

JWT_ACCESS_SECRET=[REDACTED]
JWT_ACCESS_EXPIRES_IN=2h
JWT_REFRESH_SECRET=[REDACTED]
JWT_REFRESH_EXPIRES_IN=7d

APP_URL=https://ibochemical.com
CORS_ORIGINS=https://ibochemical.com

ADMIN_USERNAME=admin
ADMIN_PASSWORD=[REDACTED]
ADMIN_EMAIL=admin@example.com
EOF
```

### 第三步：构建并启动服务

```bash
# 构建所有镜像并后台启动
docker compose up -d

# 查看启动日志
docker compose logs -f

# 等待所有服务就绪（约 1-2 分钟）
```

### 第四步：验证部署

```bash
# 1. 检查服务状态
docker compose ps

# 2. 测试内部网关的 API 健康状态（在 NAS 上执行）
curl http://127.0.0.1:8088/api/health
# 预期输出：{"code":0,"message":"ok","data":{"status":"ok","database":"ok"}}

# 3. 测试前端访问
curl -I http://127.0.0.1:8088/
# 预期：HTTP/1.1 200 OK

# 4. 测试管理后台（经后台内部网关）
curl -I http://127.0.0.1:8089/login
# 预期：HTTP/1.1 200 OK
```

### 第五步：初始化管理员账号

服务首次启动时会自动：
- 创建数据库表结构（仅首次）
- 创建 Super Admin 角色并分配所有权限
- 创建管理员账号（如果不存在）

验证管理员账号：

```bash
# 登录获取 token
TOKEN=$(curl -s -X POST http://127.0.0.1:8088/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"Admin123"}' \
  | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

# 测试获取用户信息
curl -s http://127.0.0.1:8088/api/auth/profile \
  -H "Authorization: Bearer $TOKEN" \
  | grep username
# 预期输出包含："username":"admin"
```

---

## 公网入口与内部网关

### Lucky（域名与 HTTPS）

Lucky 是唯一的公网 Web 入口，负责域名解析绑定、80/443 监听、HTTPS 证书申请与续期、HTTP→HTTPS 跳转、HSTS、限流和后台访问控制。项目不再保存证书，也不提供证书上传脚本。

在 Lucky 的 Web 服务主规则下配置以下子规则（主站与后台共用 443 证书，证书需覆盖裸域、`www` 和 `admin` 子域名）：

| 用途 | 前端域名 | 服务类型 | 后端/目标 |
|------|----------|----------|-----------|
| 主站 | `业务域名`、`www.业务域名` | 反向代理 | `http://127.0.0.1:8088` |
| 管理后台 | `admin.业务域名` | 反向代理（可选基本认证或网页认证） | `http://127.0.0.1:8089` |
| 旧后台兼容（可选） | `业务域名/admin`、`www.业务域名/admin` | 重定向 | `https://admin.业务域名/` |

DNS 需要为 `www`、`admin` 配置解析（可 CNAME 到主域名）。主站和后台子规则均需满足：

- 保留原始 `Host`，覆盖写入 `X-Real-IP`、`X-Forwarded-For`、`X-Forwarded-Proto`。Lucky 中可用“追加客户端 IP 到指定 Header”写入 `X-Real-IP`，并在自定义参数中设置 `proxy_set_header X-Forwarded-For $remote_addr;`。
- 由 Lucky 申请证书、开启 HTTP→HTTPS 跳转和 HSTS。
- 请求体限制不小于 10MB、读取超时不少于 300 秒。
- 后台自身已有登录认证和 JWT 权限校验；如需额外的网关级防护，可在后台子规则启用基本认证或网页认证。旧主域名 `/admin`、`/api/admin` 不再提供后台。

切换或首次部署时，应先让项目容器释放 80/443，再由 Lucky 配置域名入口并申请证书。Lucky 的管理地址、域名、证书和访问凭据不写入本仓库。

### 项目 nginx（内部路由）

**主站网关 `127.0.0.1:8088`：**

| 访问路径 | 转发目标 | 说明 |
|----------|----------|------|
| `/` | frontend:3001 | Next.js 前端（SSR） |
| `/api/*`（不含 `/api/admin/*`） | server:4000 | 公开 API 与登录接口 |
| `/uploads/*` | server:4000 | 上传文件 |
| `/_next/static/*` | frontend:3001 | Next.js 静态资源 |
| `/admin/*`、`/api/admin/*` | 无 | 固定返回 404，后台不经过主站网关 |
| `/health` | nginx 本地返回 | 健康检查 |

**后台网关 `127.0.0.1:8089`：**

| 访问路径 | 转发目标 | 说明 |
|----------|----------|------|
| `/`、`/assets/*` 及前端路由 | admin:80 | React 管理后台，由后台容器处理 SPA 回退 |
| `/api/*`（含 `/api/admin/*`） | server:4000 | 后台同源 API 接口 |
| `/uploads/*` | server:4000 | 上传文件 |
| `/health` | nginx 本地返回 | 健康检查 |

nginx 不区分业务域名、不处理 TLS，也不按客户端 IP 限流（经 Lucky 转发后来源地址均为网关地址）。后台使用独立子域名根路径，Vite `base` 为 `/`，不要再通过 `/admin/` 前缀访问。

---

## 历史修复记录（后台现已改为独立子域名）

以下记录保留早期 `/admin/` 前缀部署时的排查背景；当前后台已改为 `admin.业务域名` 根路径部署，不再使用 `/admin/` 前缀。

### 1. Admin 静态资源路径错误

**问题：** 访问 `/admin/` 时 CSS/JS 返回 `text/html` 而非正确 MIME 类型

**原因：** Vite 未配置 base path，Nginx 未正确匹配 `/admin/assets/` 路径

**修复：**
- `admin/vite.config.ts`：添加 `base: '/admin/'`
- `docker/nginx/docker-compose.conf`：添加 `/admin/assets/` 路由规则

### 2. 路由跳转异常

**问题：** 登录失效或密码修改后跳转到 `/login` 显示前端错误页

**原因：** 前端跳转路径硬编码为 `/login`，未考虑 admin 部署在 `/admin/` 路径下

**修复：**
- `admin/src/services/http.ts`：401 跳转改为 `/admin/login`
- `admin/src/pages/SettingsPage.tsx`：修改密码后跳转改为 `/admin/login`

### 3. 请求限流 429 错误

**问题：** Profile 请求频繁导致 429 Too Many Requests

**原因：** `AppBootstrap.tsx` 的 useEffect 依赖 `location.pathname`，每次路由变化都重复请求

**修复：**
- 仅在组件挂载时请求一次 profile
- 已加载 profile 则不重复请求
- 适配 `/admin/login` 路径判断

### 4. 前端 API 地址配置错误

**问题：** Next.js SSR 时请求 `http://127.0.0.1:3000/api` 导致 `ERR_CONNECTION_REFUSED`

**原因：** 服务端渲染无法使用相对路径 `/api`，需要容器内部地址

**修复：**
- `frontend/src/lib/api.ts`：区分服务端（`http://server:4000/api`）和客户端（`/api`）地址
- `frontend/Dockerfile`：添加构建参数 `NEXT_PUBLIC_API_BASE_URL` 和 `NEXT_PUBLIC_SITE_URL`
- `docker-compose.yml`：注入 `API_BASE_URL_SERVER=http://server:4000/api`

### 5. Admin 构建时 API 地址缺失

**问题：** Admin 打包时未注入 API 地址，导致请求失败

**修复：**
- `admin/Dockerfile`：添加 `ARG VITE_API_BASE_URL` 和 `ENV VITE_API_BASE_URL`
- `docker-compose.yml`：admin 服务添加 build arg `VITE_API_BASE_URL: ${APP_URL:-http://localhost}/api`

---

## 生产环境配置清理

以下配置已针对生产环境优化：

| 配置项 | 开发环境 | 生产环境 | 说明 |
|--------|----------|----------|------|
| DB_SYNCHRONIZE | true | **false** | 关闭自动建表，避免意外修改表结构 |
| 数据库端口映射 | 3306:3306 | **已移除** | 数据库不再暴露到宿主机 |
| CORS_ORIGINS | 包含 localhost:3000/3001/4000/4100 | **业务域名** | 只保留实际对外来源 |

---

## 常用运维命令

```bash
# 查看所有服务状态
docker compose ps

# 查看服务日志
docker compose logs -f [service_name]  # 可选：server/admin/frontend/nginx/mariadb

# 重启单个服务
docker compose restart server

# 重新构建并启动
docker compose up -d --build

# 停止所有服务
docker compose down

# 停止并删除数据卷（慎用，会清空数据库）
docker compose down -v

# 进入容器调试
docker compose exec server sh
docker compose exec mariadb mysql -u root -p
```

---

## 数据库初始化数据

首次启动自动插入的测试数据：

- **权限：** 40 个系统权限
- **角色：** Super Admin（拥有所有权限）
- **管理员：** admin（关联 Super Admin 角色）
- **新闻分类：** 5 条示例分类
- **新闻：** 5 条示例新闻
- **产品分类：** 5 条示例分类
- **产品：** 6 条示例产品
- **公告：** 3 条示例公告

---

## 访问地址

| 服务 | 地址 | 说明 |
|------|------|------|
| 官网 | `https://ibochemical.com/`（别名 `https://www.ibochemical.com/`） | 经 Lucky 访问 |
| 管理后台 | `https://admin.ibochemical.com/` | 经 Lucky 访问，使用后台自身登录认证 |
| API | `https://ibochemical.com/api/` | 公开站点接口；后台接口使用 `https://admin.ibochemical.com/api/` |
| 内部网关 | `http://127.0.0.1:8088/`、`http://127.0.0.1:8089/` | 仅 NAS 本机可访问，8089 为后台网关 |

以上为当前 `.env` 中的业务域名；实际域名以部署环境的 `APP_URL` 和 Lucky 配置为准。更换域名时需更新 `APP_URL` 和 `server/.env` 中的 `CORS_ORIGINS`，并重新构建 frontend、admin；如 Lucky 绑定多个域名，`CORS_ORIGINS` 列出全部来源，`APP_URL` 只填规范域名。

**默认管理员账号：**
- 用户名：`admin`
- 密码：`Admin123`（首次登录后请立即修改）

---

## 故障排查

### API 返回 502 Bad Gateway

```bash
# 检查 server 服务是否正常运行
docker compose ps server

# 查看 server 日志
docker compose logs server

# 检查数据库连接
docker compose exec server sh -c "nc -zv mariadb 3306"
```

### 前端页面空白或报错

```bash
# 检查 frontend 服务日志
docker compose logs frontend

# 先确认内部网关可访问
curl -I http://127.0.0.1:8088/

# 确认 Nginx 配置正确
docker compose exec nginx nginx -t

# 重新加载 Nginx 配置
docker compose exec nginx nginx -s reload
```

### 正式域名无法访问，但内部网关正常

说明问题位于 Lucky 或 DNS、证书、端口转发。依次检查：

```bash
# nginx 应只绑定回环地址
docker compose port nginx 80

# 在 NAS 上确认内部网关正常
curl -I http://127.0.0.1:8088/

# 确认 Lucky 正在监听 80/443，且项目容器没有占用它们
ss -lntp | grep -E ':(80|443|8088|8089)\b'
```

同时检查 Lucky 的域名是否指向当前 NAS、证书是否有效、前端地址是否为 `http://127.0.0.1:8088`，并确认 Lucky 保留了原始 `Host`。如果响应跳转到 `127.0.0.1` 或出现证书错误，优先检查 Lucky 的 Host 和 HTTPS 配置，而不是修改 nginx 证书。

### 后台无法打开或登录异常

- 使用 `https://admin.业务域名/`，主域名下的 `/admin/` 已移除并返回 404。
- 确认 `www`、`admin` 子域名的 DNS 解析已生效；如刚添加解析但客户端仍报 NXDOMAIN，等待负缓存 TTL 过期。
- 检查 Lucky 中 `admin.业务域名` 子规则是否指向 `http://127.0.0.1:8089`，并确认未误配认证或访问限制。
- 后台接口与页面同源，均通过 `https://admin.业务域名/api/*` 访问，不需要跨域配置。

### 数据库连接失败

```bash
# 检查 MariaDB 是否健康
docker compose ps mariadb

# 查看 MariaDB 日志
docker compose logs mariadb

# 手动连接测试
docker compose exec mariadb mysql -u root -p${DB_ROOT_PASSWORD} ${DB_DATABASE}
```

---

## 安全建议

1. **修改默认密码：** 首次部署后立即修改 admin 密码和数据库密码
2. **启用 HTTPS：** 在 Lucky 中申请并自动续期证书，开启 HTTPS 跳转和 HSTS；项目内不再保存证书
3. **保护后台：** 后台已使用自身账号登录和 JWT 权限校验；如需额外防护，建议在 Lucky 的 `admin.业务域名` 子规则启用基本认证或网页认证
4. **定期备份：** 设置数据库定时备份
   ```bash
   # 示例备份命令
   docker compose exec mariadb mysqldump -u root -p${DB_ROOT_PASSWORD} ${DB_DATABASE} > backup_$(date +%Y%m%d).sql
   ```
4. **限制来源：** 生产环境 CORS_ORIGINS 应设置为实际域名，而非 `http://localhost`
5. **监控日志：** 定期检查 Lucky 与各服务日志，关注异常访问和错误

---

## 更新部署

```bash
# 1. 拉取最新代码
git pull

# 2. 重新构建镜像
docker compose up -d --build

# 3. 验证更新
curl http://127.0.0.1:8088/api/health
```

---

**文档更新时间：** 2026-12-28
**维护者：** CompanyWeb Team
