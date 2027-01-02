#!/bin/bash
# 生成完整的测试页目录 /tmp/head/proto：用指定提交的 index.html 和全部 js/ 和 games/。
# 两个部署工作流（proto-deploy.yml、smoke-deploy.yml）都要调它：每次部署的都是整个站点，
# 谁后部署谁生效，所以两边都得把完整的 /proto/ 带上，不然后到的会把 proto/games 和 proto/js 抹掉。
# 用法：tools/proto-site.sh <提交或分支>     然后调用者自己把 /tmp/head/proto 换进要上传的目录。
set -e
ref="${1:-HEAD}"
rm -rf /tmp/head && mkdir /tmp/head
git archive "$ref" | tar -x -C /tmp/head
mkdir -p /tmp/head/proto/js
cp -n /tmp/head/js/*.js /tmp/head/proto/js/    # 全部当覆盖，测试页跑最新的 js；proto/js 里已有的同名文件优先
(cd /tmp/head && node tools/make-proto.js)
rm -rf /tmp/head/proto/games && cp -r /tmp/head/games /tmp/head/proto/games   # 测试页里的小游戏用最新的页面文件
echo "测试页来自 $ref"
ls /tmp/head/proto | head -20
