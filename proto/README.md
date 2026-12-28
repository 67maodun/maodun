# 测试页 proto/

直接开 67maodun.github.io/maodun/proto/ 进测试页。它是一整份游戏，不是占位页。

- `tools/make-proto.js` 从最新的 `index.html` 生成 `proto/index.html`（不提交，部署和冒烟里现生成）。本机试：`node tools/make-proto.js`，再 `python3 -m http.server`，开 `/proto/`。
- `proto/js/` 里放跟 `js/` 同名的文件，测试页就用它换掉主游戏的那个，其余照用 `../js/`。放新名字的文件接在最后。里面没文件时跟主游戏一模一样。
- 存档：测试页的 localStorage 和 IndexedDB 全加前缀 `PROTO_`，第一次打开从主游戏存档复制一份，之后只写自己的，主游戏的存档一个字不碰。网址加 `?resync=1` 重新复制主存档。房间号预设成测试专用，不进真人大厅。
- 正式游戏不加载 `proto/` 里的任何东西。
- 只改了 `proto/` 的推送不跑冒烟，`proto-deploy.yml` 直接部署：取上一次冒烟加部署成功的提交当底，再叠上现在的 `proto/`。

测试页部署试过一次，12-28。
