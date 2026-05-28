#!/bin/bash
# =============================================
# SSL 证书部署脚本 - 用于将证书上传到 NAS
# =============================================
# 用法: ./deploy-ssl.sh <fullchain.pem> <private.key>
# =============================================
set -euo pipefail

if [ $# -ne 2 ]; then
    echo "用法: $0 <fullchain.pem> <private.key>"
    echo "示例: $0 ~/Downloads/fullchain.pem ~/Downloads/ibochemical.com.key"
    exit 1
fi

FULLCHAIN="$1"
PRIVATE_KEY="$2"
NAS_HOST="admin@192.168.2.4"
SSL_DIR="/vol1/1000/Docker/Companyweb/docker/nginx/ssl"

# 验证文件存在
if [ ! -f "$FULLCHAIN" ]; then
    echo "❌ 证书文件不存在: $FULLCHAIN"
    exit 1
fi
if [ ! -f "$PRIVATE_KEY" ]; then
    echo "❌ 私钥文件不存在: $PRIVATE_KEY"
    exit 1
fi

# 验证证书格式
if ! openssl x509 -in "$FULLCHAIN" -noout 2>/dev/null; then
    echo "❌ 无效的证书文件格式"
    exit 1
fi
if ! openssl rsa -in "$PRIVATE_KEY" -check -noout 2>/dev/null; then
    echo "❌ 无效的私钥文件格式"
    exit 1
fi

# 显示证书信息
echo "📋 证书信息:"
openssl x509 -in "$FULLCHAIN" -noout -subject -dates
echo ""

# 上传到 NAS
echo "📤 上传证书到 NAS..."
scp "$FULLCHAIN" "$NAS_HOST:$SSL_DIR/fullchain.pem"
scp "$PRIVATE_KEY" "$NAS_HOST:$SSL_DIR/ibochemical.com.key"

# 设置权限
ssh "$NAS_HOST" "chmod 644 $SSL_DIR/fullchain.pem && chmod 600 $SSL_DIR/ibochemical.com.key"

echo "✅ 证书已上传到 NAS"
echo ""

# 重启 nginx
echo "🔄 重启 nginx..."
ssh "$NAS_HOST" "cd /vol1/1000/Docker/Companyweb && docker compose restart nginx"

echo "✅ 部署完成！"
echo "🔗 验证: https://ibochemical.com"
