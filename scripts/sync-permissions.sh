#!/bin/bash

# 权限同步验证脚本
# 用于检查后端种子文件和前端权限配置是否一致

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo "🔍 开始检查权限配置同步状态..."
echo ""

# 临时文件
BACKEND_PERMS="/tmp/backend-permissions.txt"
FRONTEND_PERMS="/tmp/frontend-permissions.txt"

# 从后端种子文件提取权限代码
echo "📋 提取后端权限配置..."
grep -oP "'[a-z]+:[a-z-]+'" server/src/database/seeds/auth.seed.ts | \
  tr -d "'" | sort > "$BACKEND_PERMS"

# 从前端配置提取权限代码
echo "📋 提取前端权限配置..."
grep -oP "code: '[a-z]+:[a-z-]+'" admin/src/config/permissions.ts | \
  grep -oP "[a-z]+:[a-z-]+" | sort > "$FRONTEND_PERMS"

# 统计数量
BACKEND_COUNT=$(wc -l < "$BACKEND_PERMS")
FRONTEND_COUNT=$(wc -l < "$FRONTEND_PERMS")

echo ""
echo "📊 权限数量统计:"
echo "   后端权限数量: $BACKEND_COUNT"
echo "   前端权限数量: $FRONTEND_COUNT"

# 比较差异
echo ""
echo "🔍 检查权限差异..."

# 找出后端有但前端没有的权限
BACKEND_ONLY=$(comm -23 "$BACKEND_PERMS" "$FRONTEND_PERMS")
# 找出前端有但后端没有的权限
FRONTEND_ONLY=$(comm -13 "$BACKEND_PERMS" "$FRONTEND_PERMS")

if [ -z "$BACKEND_ONLY" ] && [ -z "$FRONTEND_ONLY" ]; then
    echo -e "${GREEN}✅ 权限配置完全同步！${NC}"
    echo "   所有 $BACKEND_COUNT 个权限在前后端配置一致。"
    exit 0
fi

echo -e "${YELLOW}⚠️  发现权限配置差异:${NC}"

if [ -n "$BACKEND_ONLY" ]; then
    echo ""
    echo -e "${RED}❌ 后端有但前端缺少的权限:${NC}"
    echo "$BACKEND_ONLY" | while read -r perm; do
        echo "   - $perm"
    done
fi

if [ -n "$FRONTEND_ONLY" ]; then
    echo ""
    echo -e "${RED}❌ 前端有但后端缺少的权限:${NC}"
    echo "$FRONTEND_ONLY" | while read -r perm; do
        echo "   - $perm"
    done
fi

echo ""
echo "📝 修复建议:"
echo "   1. 检查 server/src/database/seeds/auth.seed.ts"
echo "   2. 检查 admin/src/config/permissions.ts"
echo "   3. 确保两边的权限代码完全一致"

# 清理临时文件
rm -f "$BACKEND_PERMS" "$FRONTEND_PERMS"

exit 1