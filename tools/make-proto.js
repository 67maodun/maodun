// 生成测试页 proto/index.html（作者 12-28："copy 一份代码，proto 用 copy 的，主游戏用原来那份"）
// 从最新的 index.html 生成，永远跟主游戏同步。proto/js/ 里放同名文件就换掉主游戏的那个，放新名字的文件接在最后，其余照用 ../js/。
// 存档：测试页自己的 localStorage 和 IndexedDB 全加前缀 PROTO_，第一次打开从主游戏存档复制一份当起点，之后主游戏的存档一个字不碰。
// 网址带 ?resync=1 重新复制主存档。生成的页不提交（.gitignore），部署和冒烟里现生成。
// 用法：node tools/make-proto.js [输出文件]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const out = process.argv[2] || path.join(ROOT, 'proto', 'index.html');
let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');

const m = /const GAME_FILES = (\[[^\]]*\]);/.exec(html);
if (!m) { console.error('index.html 里找不到 GAME_FILES'); process.exit(1); }
const files = eval(m[1]);
const dir = path.join(ROOT, 'proto', 'js');
const have = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /\.js$/.test(f)).sort() : [];
const over = {}, extra = [];
have.forEach((f) => { if (files.indexOf('js/' + f) >= 0) over['js/' + f] = 'proto/js/' + f; else extra.push('proto/js/' + f); });

// 1 GAME_FILES 后面接覆盖表和新文件（加载器还是按 GAME_FILES 的顺序拼成一份、只插一个 script）
html = html.replace(m[0], m[0] + '\n        const PROTO_OVER = ' + JSON.stringify(over) + '; ' + JSON.stringify(extra) + '.forEach(function (f) { GAME_FILES.push(f); });');
const fetchOld = "fetch(f + '?v=' + GAME_VERSION)";
if (html.indexOf(fetchOld) < 0) { console.error('index.html 里找不到加载器的 fetch'); process.exit(1); }
html = html.replace(fetchOld, "fetch((PROTO_OVER[f] || f) + '?v=' + GAME_VERSION + ((PROTO_OVER[f] || /^proto\\//.test(f)) ? '&p=' + Date.now() : ''))");

// 2 前缀存档的脚本，放在最前面，base 指回上一级
const shim = `<base href="../">
    <script>
    // 测试页：存档加前缀，不碰主游戏的（tools/make-proto.js 生成）
    (function () {
        var P = 'PROTO_', S = Storage.prototype, g = S.getItem, s = S.setItem, r = S.removeItem, k = S.key, c = S.clear, ls = window.localStorage, SEED = '__proto_seeded';
        var mine = function (o) { return o === ls; };
        var lenD = Object.getOwnPropertyDescriptor(S, 'length'), rawLen = function () { return lenD.get.call(ls); };
        try {
            var ks = [], i, key;
            if (/[?&]resync=1/.test(location.search)) { for (i = 0; i < rawLen(); i++) { key = k.call(ls, i); if (key.indexOf(P) === 0) ks.push(key); } ks.forEach(function (x) { r.call(ls, x); }); r.call(ls, SEED); ks = []; }
            if (!g.call(ls, SEED)) {
                for (i = 0; i < rawLen(); i++) { key = k.call(ls, i); if (key.indexOf(P) !== 0 && key !== SEED) ks.push(key); }
                ks.forEach(function (x) { s.call(ls, P + x, g.call(ls, x)); });
                s.call(ls, P + 'TH_room', 'protoroom');   // 不进真人的大厅房间
                s.call(ls, SEED, '1');
            }
        } catch (e) { }
        S.getItem = function (x) { return mine(this) ? g.call(this, P + x) : g.call(this, x); };
        S.setItem = function (x, v) { return mine(this) ? s.call(this, P + x, v) : s.call(this, x, v); };
        S.removeItem = function (x) { return mine(this) ? r.call(this, P + x) : r.call(this, x); };
        S.key = function (n) { if (!mine(this)) return k.call(this, n); var j = 0; for (var q = 0; q < rawLen(); q++) { var kk = k.call(this, q); if (kk.indexOf(P) === 0) { if (j++ === n) return kk.slice(P.length); } } return null; };
        S.clear = function () { if (!mine(this)) return c.call(this); var all = []; for (var q = 0; q < rawLen(); q++) { var kk = k.call(this, q); if (kk.indexOf(P) === 0) all.push(kk); } all.forEach(function (x) { r.call(ls, x); }); };
        if (lenD && lenD.get) Object.defineProperty(S, 'length', { configurable: true, get: function () { if (!mine(this)) return lenD.get.call(this); var n = 0; for (var q = 0; q < rawLen(); q++) { if (k.call(this, q).indexOf(P) === 0) n++; } return n; } });
        // base 指回上一级，games/ 下的小游戏页面会读到主游戏的旧文件：iframe 的地址改成 proto/games/（部署时把最新的 games/ 放进 proto/games/）
        try {
            var fix = function (v) { return (typeof v === 'string' && v.indexOf('games/') === 0) ? 'proto/' + v : v; };
            var sd = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'src');
            if (sd && sd.set) Object.defineProperty(HTMLIFrameElement.prototype, 'src', { configurable: true, enumerable: sd.enumerable, get: sd.get, set: function (v) { sd.set.call(this, fix(v)); } });
            var sa = Element.prototype.setAttribute;
            Element.prototype.setAttribute = function (n, v) { return sa.call(this, n, (this.tagName === 'IFRAME' && n === 'src') ? fix(v) : v); };
        } catch (e) { }
        try { var io = indexedDB.open.bind(indexedDB), id = indexedDB.deleteDatabase.bind(indexedDB); indexedDB.open = function (n, v) { return io(P + n, v); }; indexedDB.deleteDatabase = function (n) { return id(P + n); }; } catch (e) { }
    })();
    </script>`;
html = html.replace(/<head>/, '<head>\n    ' + shim);
html = html.replace(/<title>[^<]*<\/title>/, '<title>猫盾 测试页</title>');
fs.writeFileSync(out, html);
console.log('生成 ' + path.relative(ROOT, out) + '：覆盖 ' + Object.keys(over).length + ' 个，新增 ' + extra.length + ' 个');
