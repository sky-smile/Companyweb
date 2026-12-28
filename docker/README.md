# =============================================
# Docker 部署说明
# =============================================

## 快速开始

### 1. 准备环境

确保已安装：
- Docker Engine 24.0+
- Docker Compose Plugin 2.20+

### 2. 配置环境变量

```bash
# 复制环境变量配置
cp .env.secrets .env

# 编辑生产密钥（必须修改！）
nano .env
```

**重要**：在生产环境中必须修改以下密钥：
- `DB_ROOT_PASSWORD` - 数据库 root 密码
- `JWT_ACCESS_SECRET` - JWT 访问密钥（至少 16 字符）
- `JWT_REFRESH_SECRET` - JWT 刷新密钥（至少 16 字符）

### 3. Lucky 公网入口

飞牛 NAS 上的 Lucky 负责域名、HTTPS 证书和公网 80/443，项目内 nginx 提供两个只绑定宿主机回环地址的内部 HTTP 网关：主站 `127.0.0.1:8088`、管理后台 `127.0.0.1:8089`。项目不保存证书。

在 Lucky 中添加以下子规则：

| 用途 | 前端域名 | 后端/目标 |
|------|----------|-----------|
| 主站 | `业务域名`、`www.业务域名` | `http://127.0.0.1:8088` |
| 管理后台 | `admin.业务域名` | `http://127.0.0.1:8089`，可按需启用访问认证 |
| 旧后台兼容（可选） | `业务域名/admin`、`www.业务域名/admin` | 重定向到 `https://admin.业务域名/` |

并为 `www`、`admin` 配置 DNS 解析（可 CNAME 到主域名）。Lucky 中需要：

- 保留原始 `Host`，覆盖写入 `X-Real-IP`、`X-Forwarded-For`、`X-Forwarded-Proto`。可使用“追加客户端 IP 到指定 Header”写入 `X-Real-IP`，并在自定义参数中设置 `proxy_set_header X-Forwarded-For $remote_addr;`。
- 由 Lucky 申请证书、开启 HTTP 跳转和 HSTS；证书需覆盖裸域、`www`、`admin`（通配符证书即可）。
- 将请求体限制设为不小于 10MB、读取超时不少于 300 秒。
- 后台使用自身登录认证和 JWT 权限校验，如需额外防护可在后台子域名启用基本认证或网页认证；主站网关不再提供 `/admin` 和 `/api/admin`。

后台通过 `admin.业务域名` 根路径访问，静态资源路径为 `/assets/`，接口仍为同源的 `/api/*`。如果 Lucky 不在同一台机器或不能访问宿主机回环地址，可通过根目录 `.env` 的 `WEB_GATEWAY_BIND_IP`、`WEB_GATEWAY_PORT`、`ADMIN_GATEWAY_BIND_IP`、`ADMIN_GATEWAY_PORT` 调整绑定，并限制只有 Lucky 能访问这些端口。

### 4. 构建和启动

```bash
# 构建镜像
docker compose build

# 启动服务
docker compose up -d

# 查看日志
docker compose logs -f

# 查看服务状态
docker compose ps
```

### 5. 初始化数据库

```bash
# 进入 server 容器
docker compose exec server sh

# 运行迁移和种子
pnpm run db:migrate-and-seed

# 退出
exit
```

## 服务访问

| 服务 | 地址 | 说明 |
|------|------|------|
| 官网 | `https://业务域名/`、`https://www.业务域名/` | 经 Lucky 访问 |
| 管理后台 | `https://admin.业务域名/` | 经 Lucky 访问，使用后台自身登录认证 |
| API | `https://业务域名/api/`、`https://admin.业务域名/api/` | 主站 API / 后台同源 API |
| 主站内部网关 | `http://127.0.0.1:8088/` | 仅宿主机本机可访问 |
| 后台内部网关 | `http://127.0.0.1:8089/` | 仅宿主机本机可访问，供 Lucky 转发后台域名 |
| 直接访问 frontend | 容器内 `frontend:3001` | 仅开发模式或 Docker 内部调试 |

## 常用命令

```bash
# 停止服务
docker compose down

# 停止并删除数据卷（慎用！）
docker compose down -v

# 重启服务
docker compose restart

# 重新构建（代码更新后）
docker compose up -d --build

# 进入容器调试
docker compose exec server sh
docker compose exec admin sh
docker compose exec frontend sh

# 查看资源使用
docker stats

# 清理未使用的镜像和卷
docker system prune -f
```

## 数据持久化

以下数据存储在 Docker 卷中：
- `mariadb_data` - 数据库文件
- `server_uploads` - 上传的文件
- `nginx_logs` - Nginx 日志

## 健康检查

所有服务都配置了健康检查：
- MariaDB: 检查数据库连接
- Server: 检查 `/api/health` 端点
- Frontend: 检查 HTTP 端口
- Admin: 检查 HTTP 端口

```bash
# 检查健康状态
docker compose ps
```

## 日志管理

```bash
# 查看所有日志
docker compose logs

# 查看特定服务日志
docker compose logs server
docker compose logs admin
docker compose logs frontend

# 实时跟踪日志
docker compose logs -f

# 查看最近 100 行
docker compose logs --tail=100
```

## 性能优化

1. **增加 Docker 资源限制**：在 Docker Desktop/Engine 设置中分配更多 CPU 和内存

2. **MariaDB 调优**：编辑 `docker/mariadb/my.cnf`

3. **Nginx 缓存**：可添加静态资源缓存配置

## 安全建议

1. 修改所有默认密码和密钥
2. 配置防火墙规则
3. 使用 HTTPS（在 Lucky 中申请并自动续期证书）
4. 定期更新 Docker 镜像
5. 启用日志审计
6. 设置备份策略

## 备份与恢复

### 备份数据库

```bash
docker compose exec mariadb mysqldump -u root -p company_web > backup_$(date +%Y%m%d).sql
```

### 恢复数据库

```bash
docker compose exec -T mariadb mysql -u root -p company_web < backup_20240101.sql
```

## 故障排除

### 服务启动失败

```bash
# 查看详细日志
docker compose logs <service_name>

# 检查配置
docker compose config
```

### 数据库连接问题

```bash
# 检查 MariaDB 状态
docker compose exec mariadb mysql -u root -p -e "SHOW DATABASES;"

# 检查连接日志
docker compose logs mariadb
```

### 权限问题

```bash
# 修复上传目录权限
docker compose exec server chown -R nodejs:nodejs /app/uploads
```
