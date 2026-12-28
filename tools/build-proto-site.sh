#!/bin/bash
# 部署用：在「正式游戏那份代码」的目录里，把 proto/ 换成最新代码的测试页（作者 12-28：/proto/ 永远是最新代码，可能有 bug）。
# 用法：tools/build-proto-site.sh <最新代码的提交，比如 origin/main>
# 做法：最新代码的游戏文件拷一份到 proto/head/，测试页 proto/index.html 的 base 指向它；正式根目录的文件一个都不动。
set -e
ref="$1"
tmp=$(mktemp -d)
git archive "$ref" index.html js games vendor proto tools share.jpg 2>/dev/null | tar -x -C "$tmp" || git archive "$ref" index.html js games vendor proto tools | tar -x -C "$tmp"
rm -rf proto && mkdir -p proto
cp -r "$tmp" proto/head
MAKE_PROTO_BASE=./head/ node "$tmp/tools/make-proto.js" proto/index.html
ls proto
