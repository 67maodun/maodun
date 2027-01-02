// 拍卖行出价对打：node tools/auction-self-play.js [每场每策略局数] [场次key,逗号分隔]
// 用游戏里真的箱子生成、线索卡、AI 估价。时间用步进代替：每一轮 AI 轮流加价，直到没人再加。
const S = require('./auction-sim.js'), run = S.run, ctx = S.ctx;
if (process.env.AUI_SCALE) ctx.AUI_SCALE = +process.env.AUI_SCALE;
ctx.PSIG = +(process.env.PSIG || 0.25); ctx.PF = +(process.env.PF || 0.9);
const N = +process.argv[2] || 200, only = process.argv[3] ? process.argv[3].split(',') : null;
run(`
var __seedN = 1;
function simGame(site, strat, nCards) {
    let i = AU_SITES.indexOf(site), box = auGenBox(site.key, 100000 + (__seedN++) * 7919), occ = auOcc(box);
    let mk = function (n, k) { let gz = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); return { name: n, pers: auPick(AUI_PERS), bid: 0, tb: Math.random(), cards: [], K: auNewK(), z: Math.max(-1.5, Math.min(1.5, gz)), sig: site.need <= 4000 ? 0.22 : site.need <= 40000 ? 0.17 : site.need <= 200000 ? 0.12 : 0.08, crazy: Math.random(), budget: Math.floor(Math.max(site.need * 1.5, site.maxVal, auDiaEV(site) * 3) * (1 + 1.5 * Math.random())) }; };
    let me = mk('你'); me.me = true; me.budget = 1e12;
    let G = { vi: i, v: site, box: box, occ: occ, K: me.K, round: 1, bidders: [me, mk('a'), mk('b'), mk('c')], log: [], budget: 1e12, phase: 'cry', shout: true, price: 0, leader: null };
    AUG = G;
    let ct = auWpick(AUI_TIERW[AUI_TIER[i]]);
    let picks = site.info.length;
    for (let k = 0; k < picks; k++) {
        let t = auWpick(AUI_TIERW[AUI_TIER[i]]);
        G.bidders.slice(1).forEach(function (a) { auApplyCard(auPick(auOffer(t)), box, a.K, occ); });
        if (k < nCards) auApplyCard(auPick(auOffer(t)), box, me.K, occ);
    }
    let est = auEst(me.K, G) + auDiaEV(site), med = auSiteStat(site.key).tM + auDiaEV(site);
    let cap;
    if (strat === 'high') cap = med * 1.6;
    else if (strat === 'minraise') cap = 1e12;
    else if (strat === 'random') cap = med * (0.2 + 1.6 * Math.random());
    else { let gz = Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random()); cap = est * PF * Math.exp(Math.max(-2, Math.min(2, gz)) * PSIG * (nCards >= 9 ? 0.6 : 1)); }
    let price = 0, leader = null, idle = 0, guard = 0;
    let step = function () { return auCrySteps(site, price); };
    while (idle < 2 && guard++ < 400) {
        let moved = false, order = G.bidders.slice().sort(function () { return Math.random() - 0.5; });
        for (let b of order) {
            if (b === leader) continue;
            let opts = step(), add;
            if (b.me) { opts = opts.filter(function (x) { return price + x <= cap; }); if (!opts.length) continue; add = strat === 'minraise' ? opts[0] : opts[opts.length - 1] > opts[0] && strat === 'high' ? opts[1] || opts[0] : opts[0]; }
            else { let m = auAiMax(b), c2 = b.pers === '托儿' ? Math.min(m.max, m.est * 0.6) : m.max; opts = opts.filter(function (x) { return price + x <= c2; }); if (!opts.length) continue; add = b.pers === '冲动' ? opts[opts.length - 1] : b.pers === '抠门' ? opts[0] : auPick(opts); }
            price += add; leader = b; moved = true; break;
        }
        if (!moved) idle++; else idle = 0;
    }
    if (!leader) return { won: false };
    let bx = { seed: box.seed, items: box.items }, res = auSettleBox(bx);
    return { won: !!leader.me, paid: price, total: res.total, entry: site.entry, est: est };
}
`);
if (process.argv[4] === 'calib') {
    run('AU_SITES').forEach(function (site) {
        if (only && only.indexOf(site.key) < 0) return;
        ctx.__s = site; let P = 0, T = 0, E = 0, w = 0;
        for (let k = 0; k < N; k++) { const r = run('simGame(__s,"minraise",0)'); if (r.won) { w++; P += r.paid; T += r.total; E += r.entry; } }
        const r0 = -0.02, sc = (T - E * (1 + r0)) / (P * (1 + r0));
        console.log(site.key, 'pm', sc.toFixed(3), '现在回报', ((T - P - E) / (P + E) * 100).toFixed(1) + '%');
    });
    process.exit(0);
}
const strats = [['always-high', 'high', 0], ['min-raise', 'minraise', 0], ['random', 'random', 0], ['clue-self-est(2张)', 'est', 2], ['clue-self-est(全部)', 'est', 9]];
const rows = [];
run('AU_SITES').forEach(function (site, si) {
    if (only && only.indexOf(site.key) < 0) return;
    const line = [site.name];
    strats.forEach(function (st) {
        ctx.__s = site; let paid = 0, got = 0, w = 0, loss = 0, ent = 0;
        for (let k = 0; k < N; k++) {
            ctx.__r = null; const r = run('simGame(__s,"' + st[1] + '",' + st[2] + ')');
            if (r.won) { w++; paid += r.paid; got += r.total; ent += r.entry; if (r.total < r.paid) loss++; }
        }
        (global.AGG = global.AGG || {})[st[0]] = global.AGG[st[0]] || { paid: 0, got: 0, ent: 0, w: 0, loss: 0, n: 0 }; const ag = global.AGG[st[0]]; ag.paid += paid; ag.got += got; ag.ent += ent; ag.w += w; ag.loss += loss; ag.n += N;
        const ret = paid + ent > 0 ? (got - paid - ent) / (paid + ent) : 0;
        line.push((ret * 100).toFixed(1) + '% 赢' + (w / N * 100).toFixed(0) + '% 亏' + (w ? (loss / w * 100).toFixed(0) : '-') + '%');
    });
    console.log(line.join(' | '));
});

console.log('AGG ' + JSON.stringify(global.AGG));
