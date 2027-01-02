// 拍卖行对打脚本：在 node 里加载 js/22a、22、23 的规则代码，不开浏览器。
// 用法：node tools/auction-sim.js boxes      看各场次箱子总价
//       node tools/auction-sim.js sim [局数]  各种出价策略跑对打
const vm = require('vm'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
const ctx = { console, Math, Date, JSON, Set, Map, Object, Array, String, Number, setTimeout, clearTimeout, setInterval, clearInterval, performance: { now: function () { return Date.now(); } } };
ctx.window = ctx; ctx.gState = {};
ctx.document = { getElementById: function () { return null; }, createElement: function () { return { style: {}, appendChild: function () { }, setAttribute: function () { } }; }, body: { appendChild: function () { }, contains: function () { return false; } }, head: { appendChild: function () { } }, querySelector: function () { return null; }, querySelectorAll: function () { return []; }, addEventListener: function () { } };
ctx.matchMedia = function () { return { matches: false }; }; ctx.localStorage = { getItem: function () { return null; }, setItem: function () { } };
ctx.addEventListener = function () { }; ctx.saveProgress = function () { }; ctx.THREE = {}; ctx.tutRegister = function () { };
vm.createContext(ctx);
let src = ''; ['js/22a-auction-art.js', 'js/22-auction.js', 'js/23-auction-ui.js'].forEach(function (f) { src += fs.readFileSync(path.join(root, f), 'utf8') + '\n'; });
vm.runInContext(src, ctx);
const run = function (code) { return vm.runInContext(code, ctx); };
module.exports = { ctx: ctx, run: run };
if (require.main === module) {
    const cmd = process.argv[2] || 'boxes';
    if (cmd === 'boxes') {
        run('AU_SITES').forEach(function (s) {
            let vals = [], dia = 0, n = 200;
            for (let sd = 1; sd <= n; sd++) { let b = run('auGenBox')(s.key, sd); vals.push(b.total); if (b.items.some(function (e) { return e.q >= 7; })) dia++; }
            vals.sort(function (a, b) { return a - b; });
            console.log(s.name.padEnd(8), '入场', s.entry, '门槛', s.need, '总价 最低', vals[0], '中位', vals[n >> 1], '最高', vals[n - 1], '有钻石', (dia / n * 100).toFixed(1) + '%');
        });
    }
}
