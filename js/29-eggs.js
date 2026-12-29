        // ════════════════════════════════════════════════════════
        //  彩蛋（作者 12-26）：纯好玩，不给钱不给东西，不写进提示，联机各看各的，只有真人触发。
        //  大厅的在这里：墙上的钟 6:07 全场猫喵、原地转 67 圈、对着窗户站一分钟、点版本号 7 下、站着不动 2 分钟猫来一起睡。
        //  拿到的成就走 achEgg(名字)，登记在 js/05-shop.js 的 EGG_ACH。
        // ════════════════════════════════════════════════════════
        const EGGX = { clockCv: null, clockTex: null, clockMin: -1, meowMin: -1, spin: null, still: 0, win: null, verClicks: [], verBound: false, dizzy: null, bud: null };
        function eggsText(txt, col, w, h, font) {
            let cv = document.createElement('canvas'); cv.width = w || 160; cv.height = h || 64; let c = cv.getContext('2d');
            c.font = 'bold ' + (font || 44) + 'px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#2b2b4a'; c.strokeText(txt, cv.width / 2, cv.height / 2 + 2); c.fillStyle = col || '#fff'; c.fillText(txt, cv.width / 2, cv.height / 2 + 2);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false }));
            return sp;
        }
        function eggsStarTex() {
            if (EGGX.starTex) return EGGX.starTex;
            let cv = document.createElement('canvas'); cv.width = cv.height = 32; let c = cv.getContext('2d');
            c.fillStyle = '#ffe566'; c.strokeStyle = '#d99a00'; c.lineWidth = 2; c.beginPath();
            for (let i = 0; i < 10; i++) { let a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 6 : 14; c.lineTo(16 + Math.cos(a) * r, 16 + Math.sin(a) * r); }
            c.closePath(); c.fill(); c.stroke();
            return (EGGX.starTex = new THREE.CanvasTexture(cv));
        }
        // 钟：立在广场一角的钟柱，圆盘上画着真的本地时间
        function eggsClockBuild(scene, x, z) {
            let g = new THREE.Group();
            let post = sleepCatMerge([{ geo: new THREE.CylinderGeometry(0.6, 0.8, 10, 8), col: 0x6d4c41, y: 5 }, { geo: new THREE.CylinderGeometry(3.4, 3.4, 0.8, 24), col: 0xf2b632, y: 12 }].map(function (q, k) { if (k === 1) { q.geo = q.geo.clone(); q.geo.rotateX(Math.PI / 2); } return q; })); g.add(post);
            let cv = document.createElement('canvas'); cv.width = cv.height = 128; EGGX.clockCv = cv; EGGX.clockTex = new THREE.CanvasTexture(cv);
            let face = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 6.6), new THREE.MeshBasicMaterial({ map: EGGX.clockTex, transparent: true, side: THREE.DoubleSide, alphaTest: 0.1 }));
            face.position.set(0, 12, 0.45); g.add(face);
            g.position.set(x, 0, z); g.rotation.y = 0.4; scene.add(g); EGGX.clockMin = -1; eggsClockDraw(new Date());
            return g;
        }
        function eggsClockDraw(d) {
            let cv = EGGX.clockCv; if (!cv) return; let c = cv.getContext('2d'), R = 64;
            c.clearRect(0, 0, 128, 128); c.fillStyle = '#fffdf5'; c.beginPath(); c.arc(R, R, 60, 0, 6.3); c.fill(); c.strokeStyle = '#3d2b1a'; c.lineWidth = 4; c.stroke();
            c.fillStyle = '#3d2b1a'; c.font = 'bold 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
            for (let i = 1; i <= 12; i++) { let a = i * Math.PI / 6 - Math.PI / 2; c.fillText(String(i), R + Math.cos(a) * 46, R + Math.sin(a) * 46); }
            let h = d.getHours() % 12 + d.getMinutes() / 60, m = d.getMinutes();
            let hand = function (ang, len, w, col) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(R, R); c.lineTo(R + Math.cos(ang) * len, R + Math.sin(ang) * len); c.stroke(); };
            hand(h * Math.PI / 6 - Math.PI / 2, 28, 6, '#3d2b1a'); hand(m * Math.PI / 30 - Math.PI / 2, 42, 4, '#3d2b1a');
            c.fillStyle = '#e53935'; c.beginPath(); c.arc(R, R, 4, 0, 6.3); c.fill();
            EGGX.clockTex.needsUpdate = true;
        }
        // 窗：一堵墙，开一个窗洞，窗外有蓝天
        // 一座立体的小房子：前墙有窗洞，四面墙、屋顶、地板、天花板、侧面一扇门，绕着走哪边都是完整的。窗洞里看得见屋里的猫。
        // 本地坐标：前墙在 z=0，房子往 -z 方向伸 15，宽 20；窗在前墙正中，窗台高 3。整个放大 1.8 倍。
        function eggsWindowBuild(scene, x, z, rot, wallOnly) {
            let g = new THREE.Group();
            let pts = [], C = 0xe8d5b5, T = 0x8d5a2b, inner = [];
            let part = function (w, h, d, px, py, pz, col) { pts.push({ geo: new THREE.BoxGeometry(w, h, d), col: col, x: px, y: py, z: pz }); };
            let ipart = function (w, h, d, px, py, pz, col) { inner.push({ geo: new THREE.BoxGeometry(w, h, d), col: col, x: px, y: py, z: pz }); };
            // 前墙：左边留一个门洞（x 从 -8.2 到 -3.2，高 9），右边是窗户
            if (wallOnly) part(7, 12, 1.4, -6.5, 6, 0, C); else { part(1.8, 12, 1.4, -9.1, 6, 0, C); part(5, 3, 1.4, -5.7, 10.5, 0, 0x6d4c41); part(5.6, 0.2, 3.2, -5.7, 0.1, 2.4, 0xc0392b); part(4.2, 0.22, 2.4, -5.7, 0.12, 2.4, 0xe57373); part(0.7, 9, 1.8, -8.2, 4.5, 0.1, 0x6d4c41); part(0.7, 9, 1.8, -3.2, 4.5, 0.1, 0x6d4c41); part(5.4, 0.5, 1.6, -5.7, 9.2, 0.1, T); }
            part(7, 12, 1.4, 6.5, 6, 0, C); part(6, 3, 1.4, 0, 1.5, 0, C); part(6, 3, 1.4, 0, 10.5, 0, C);
            part(6.8, 0.6, 1.9, 0, 3.1, 0.2, T); part(6.8, 0.5, 1.7, 0, 8.9, 0.1, T); part(0.5, 6, 1.7, -3.1, 6, 0.1, T); part(0.5, 6, 1.7, 3.1, 6, 0.1, T); part(0.3, 6, 0.6, 0, 6, 0, T); part(6, 0.3, 0.6, 0, 6, 0, T);
            if (wallOnly) { part(8, 8, 0.5, 0, 6, -2.5, 0xbfe6ff); }
            else {
                part(20, 12, 1.2, 0, 6, -15, C); part(1.2, 12, 15, -9.4, 6, -7.5, C); part(1.2, 12, 15, 9.4, 6, -7.5, C);
                part(20.4, 0.6, 15.6, 0, 12.2, -7.4, 0x7b5a3a);
                part(2, 4, 2, 5.5, 16, -10, 0x8d6e63);
                let roof = new THREE.ConeGeometry(14.8, 8.4, 4); roof.rotateY(Math.PI / 4); roof.scale(1, 1, 0.82);
                pts.push({ geo: roof, col: 0xc0533a, x: 0, y: 16.4, z: -7.4 });
                // 屋里的东西（地板、柜台、柜子）单独一块，墙和屋顶人进屋后变半透明，它们不变
                ipart(19, 0.2, 15, 0, 0.1, -7.5, 0xc9a26b);
                ipart(10, 4.4, 3.6, -3, 2.2, -12.4, 0x8d6e63); ipart(5.2, 4.4, 4.4, 6.2, 2.2, -11.8, 0x6d4c41); ipart(4.6, 0.5, 3.8, 6.2, 4.65, -11.8, 0xd7ccc8);
            }
            let shell = sleepCatMerge(pts); shell.material.transparent = false; g.add(shell);
            let innerMesh = null; if (inner.length) { innerMesh = sleepCatMerge(inner); g.add(innerMesh); }
            g.position.set(x, 0, z); g.rotation.y = rot; g.scale.setScalar(1.8); scene.add(g);
            let fx = Math.sin(rot), fz = Math.cos(rot), cr = Math.cos(rot), sr = Math.sin(rot);
            let cats = [];
            // 屋里的三只猫放在世界坐标里（不挂在房子下面），这样能照一般的睡觉猫那样摸、被喵
            let W2 = function (lx, ly, lz) { return { x: x + (lx * cr + lz * sr) * 1.8, y: ly * 1.8, z: z + (-lx * sr + lz * cr) * 1.8 }; };
            if (!wallOnly && typeof sleepCatMake === 'function') {
                let mk = function (sc, col, lx, ly, lz, ry) {
                    let c = sleepCatMake(sc * 1.8, col), w = W2(lx, ly, lz); c.g.position.set(w.x, w.y, w.z); c.g.rotation.y = rot + ry; c.baseY = w.y; c.baseRot = rot + ry; c.scale = sc * 1.8; c.far = false; c.sh.visible = false; c.house = { lx: lx, ly: ly, lz: lz };
                    scene.add(c.g); cats.push(c); return c;
                };
                let sill = mk(1.3, 0xf0a64a, 1.4, 3.4, -0.2, 0.3); sill.awake = true; sill.farz = true;
                let walker = mk(1.4, 0x9e9e9e, -4, 4.4, -12.4, Math.PI / 2); walker.walk = { x0: -7.5, x1: 1.5, ph: Math.random() * 6 }; walker.farz = true;
                walker.legs = [0.45, -0.45].map(function (zz) {
                    let pv = new THREE.Group(); pv.position.set(0, 0.2, zz);
                    let lb = sleepCatMerge([{ geo: new THREE.BoxGeometry(0.2, 0.6, 0.2), col: 0x757575, x: -0.35, y: -0.3 }, { geo: new THREE.BoxGeometry(0.2, 0.6, 0.2), col: 0x757575, x: 0.35, y: -0.3 }]);
                    pv.add(lb); walker.g.add(pv); return pv;
                });
                walker.body.scale.y = 1.2; walker.openEyes = true;
                mk(1.4, 0xeceff1, 6.2, 5.1, -11.8, -0.6);
            }
            return { g: g, x: x, z: z, rot: rot, fx: fx, fz: fz, sky: shell, cats: cats, shell: shell, inner: innerMesh };
        }
        // 房子：墙是实心的，门洞开着，人能从门走进屋、在屋里走；柜台那一排挡着。把人的位置换到房子本地坐标判断。ai 为真时整座房子都挡（路人不进屋）
        // 跑酷区（起点到顶台和路线左右）：猫、路人这些会走的不让进也不在里面刷（作者 12-29）。路线最大范围 x -22 到 71，z -144 到 -7，各留一圈
        function hubParkZone(px, pz) { return px > -32 && px < 82 && pz > -152 && pz < 6; }
        function eggsHouseBlocks(px, pz, ai) {
            if (ai && hubParkZone(px, pz)) return true;
            let W = EGGX.win && EGGX.win.g.parent ? EGGX.win : { x: 42, z: 54, rot: Math.PI };   // 房子还没盖出来时也按固定位置挡，路人出生就不会落在里面
            let dx = px - W.x, dz = pz - W.z, c = Math.cos(W.rot), s = Math.sin(W.rot);
            let lx = (dx * c - dz * s) / 1.8, lz = (dx * s + dz * c) / 1.8;
            if (!(lx > -11.5 && lx < 12.5 && lz > -17 && lz < 1.8)) return false;
            if (ai) return true;
            if (lx > -8.7 && lx < 8.7 && lz > -13.9 && lz < -1.3) return lz < -9.4;   // 屋里：后面一排柜台和柜子挡着
            if (lx > -7.9 && lx < -3.5 && lz >= -1.3) return false;   // 门洞
            return true;
        }
        // 会走的猫能不能站到 (x, z)：山、小房子（整座都算障碍）、比地面高的台子、围墙外都不行
        function eggsWalkBlocked(x, z) {
            try {
                if (typeof hubInHill === 'function' && hubInHill(x, 0, z)) return true;
                if (eggsHouseBlocks(x, z, true)) return true;
                let half = HUB.plazaHalf - 2; if (Math.abs(x) > half || Math.abs(z) > half) return true;
                let pl = hub.platforms || [];
                for (let i = 0; i < pl.length; i++) { let q = pl[i]; if (q.solid === false || q.y < 0.8) continue; if (Math.abs(x - q.x) < q.half + 2 && Math.abs(z - q.z) < q.half + 2) return true; }
            } catch (e) { }
            return false;
        }
        function eggsHouseInside(px, pz) {
            let W = EGGX.win && EGGX.win.g.parent ? EGGX.win : null; if (!W) return false;
            let dx = px - W.x, dz = pz - W.z, c = Math.cos(W.rot), s = Math.sin(W.rot);
            let lx = (dx * c - dz * s) / 1.8, lz = (dx * s + dz * c) / 1.8;
            return lx > -11 && lx < 11.5 && lz > -16 && lz < 3;
        }
        function part2(g, w, h, d, x, y, z, col) { let m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col })); m.position.set(x, y, z); g.add(m); return m; }
        function eggsHouseTick(W, dt, t) {
            if (!W || !W.cats) return;
            // 人进了屋，墙和屋顶变半透明，镜头在墙外也看得见屋里
            let ins = false; try { ins = eggsHouseInside(hub.p.x, hub.p.z); } catch (e) { }
            W.fade = (W.fade || 0) + ((ins ? 1 : 0) - (W.fade || 0)) * Math.min(1, dt * 6);
            let fk = W.fade < 0.02 ? 0 : W.fade, m = W.shell.material;
            m.transparent = fk > 0; m.opacity = 1 - 0.78 * fk; m.depthWrite = fk < 0.5;
            let W2 = function (lx, ly, lz) { let cr = Math.cos(W.rot), sr = Math.sin(W.rot); return { x: W.x + (lx * cr + lz * sr) * 1.8, y: ly * 1.8, z: W.z + (-lx * sr + lz * cr) * 1.8 }; };
            W.cats.forEach(function (c) {
                if (!c.g.visible) return;
                if (c.walk) {
                    let k = (Math.sin(t * 0.25 + c.walk.ph) + 1) / 2, nx = c.walk.x0 + (c.walk.x1 - c.walk.x0) * k, dir = Math.cos(t * 0.25 + c.walk.ph) > 0 ? 1 : -1;
                    let w = W2(nx, c.house.ly, c.house.lz);
                    c.g.position.set(w.x, w.y + (0.55 + Math.abs(Math.sin(t * 8)) * 0.05) * 1.8, w.z); c.g.rotation.y = W.rot + (dir > 0 ? Math.PI / 2 : -Math.PI / 2);
                    c.eyes.forEach(function (e) { e.scale.y = 4.5; });
                    c.body.position.y = 0.3; c.body.scale.y = 1.1; c.head.position.y = 0.42;
                    c.legs.forEach(function (lg, i) { lg.rotation.x = Math.sin(t * 8 + i * Math.PI) * 0.7; });
                }
                if (c.awake) {
                    c.eyes.forEach(function (e) { e.scale.y = 4.5; });
                    c.tail.rotation.y = 2.4 + Math.sin(t * 3.2) * 0.7; c.head.rotation.y = Math.sin(t * 0.7) * 0.5;
                    c.zs.forEach(function (q) { q.visible = false; });
                }
            });
        }
        // 看风景：小猫叼着鱼干在窗台上跑两趟，跳下来从门口跑出来，绕着人转一圈，喵一声、头上冒字，再跑回屋。都放在世界坐标里，猫和鱼放得很大
        function eggsTextSprite(txt, w, h) {
            let cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; let c = cv.getContext('2d');
            c.font = 'bold 56px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 9; c.strokeStyle = '#ffffff'; c.strokeText(txt, 128, 50); c.fillStyle = '#e65100'; c.fillText(txt, 128, 50);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.scale.set(w, h, 1); return sp;
        }
        function eggsFlyBy(W, scene) {
            let cat = (typeof sleepCatMake === 'function') ? sleepCatMake(1.5 * 1.8, 0xf0a64a) : null; if (!cat) return null;
            cat.g.children.forEach(function (ch) { if (ch.isSprite) ch.visible = false; });
            cat.sh.visible = false; cat.eyes.forEach(function (e) { e.scale.y = 4.5; });
            let fish = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.7), new THREE.MeshLambertMaterial({ color: 0xd9a35c }));
            let tail = new THREE.Mesh(new THREE.ConeGeometry(0.5, 0.8, 3), new THREE.MeshLambertMaterial({ color: 0xc2611b })); tail.rotation.z = Math.PI / 2; tail.position.x = -1.1; fish.add(tail);
            fish.scale.setScalar(2.2); scene.add(cat.g); scene.add(fish);
            return { cat: cat, fish: fish, t: 0, txt: null, met: false, ang: null, ang0: 0, r0: 0 };
        }
        function eggsFlyTick(F, W, dt, p, scene) {
            F.t += dt; let t = F.t, cat = F.cat, cr = Math.cos(W.rot), sr = Math.sin(W.rot);
            let L = function (lx, ly, lz) { return { x: W.x + (lx * cr + lz * sr) * 1.8, y: ly * 1.8, z: W.z + (-lx * sr + lz * cr) * 1.8 }; };
            let face = function (dx, dz) { cat.g.rotation.y = Math.atan2(dx, dz); };
            let pos, fdx = 0, fdz = 1, hop = Math.abs(Math.sin(t * 9)) * 0.9, done = false;
            let T1 = 2.8, T2 = 5.6, T3 = 6.1, T4 = 7.6, T5 = 8.9, T6 = 11.9, T7 = 13.3, T8 = 15.2;
            let ex = L(-5.7, 0, 9);   // 门外
            if (t < T1) { let k = t / T1; pos = L(3.2 - 6.4 * k, 3.7, -0.9); fdx = -cr; fdz = sr; }
            else if (t < T2) { let k = (t - T1) / (T2 - T1); pos = L(-3.2 + 6.4 * k, 3.7, -0.9); fdx = cr; fdz = -sr; }
            else if (t < T3) { let k = (t - T2) / (T3 - T2); pos = L(3.2, 3.7 * (1 - k), -0.9 - 0.6 * k); fdx = -cr; fdz = sr; }
            else if (t < T4) { let k = (t - T3) / (T4 - T3); pos = L(3.2 - 8.9 * k, 0, -1.5); fdx = -cr; fdz = sr; }
            else if (t < T5) { let k = (t - T4) / (T5 - T4); pos = L(-5.7, 0, -1.5 + 10.5 * k); fdx = -sr; fdz = -cr; }
            else if (t < T6) {
                // 绕着人跑一圈
                if (F.ang === null) { F.ang0 = Math.atan2(F.px - p.x, F.pz - p.z); F.r0 = Math.hypot(F.px - p.x, F.pz - p.z); F.ang = F.ang0; }
                let k = (t - T5) / (T6 - T5), r = F.r0 + (10 - F.r0) * Math.min(1, k * 3); F.ang = F.ang0 + k * 6.6;
                pos = { x: p.x + Math.sin(F.ang) * r, y: 0, z: p.z + Math.cos(F.ang) * r };
                fdx = Math.cos(F.ang); fdz = -Math.sin(F.ang);
                if (!F.txt) { F.txt = eggsTextSprite('喵！', 14, 5.2); scene.add(F.txt); try { eggsMeow(); setTimeout(eggsMeow, 350); } catch (e) { } }
            }
            else if (t < T7) {
                // 停在人面前，面朝人喵一声
                pos = { x: F.lx, y: 0, z: F.lz }; fdx = p.x - F.lx; fdz = p.z - F.lz; hop = Math.abs(Math.sin(t * 5)) * 1.6;
                if (!F.met) { F.met = true; try { eggsMeow(); blazeFlash('小猫给你送鱼干来了'); } catch (e) { } if (F.txt) { scene.remove(F.txt); F.txt = null; } F.txt2 = eggsTextSprite('看够了没', 15, 5.6); scene.add(F.txt2); }
            }
            else if (t < T8) { let k = (t - T7) / (T8 - T7); pos = { x: F.lx + (ex.x - F.lx) * k, y: 0, z: F.lz + (ex.z - F.lz) * k }; fdx = ex.x - F.lx; fdz = ex.z - F.lz; if (F.txt2) { scene.remove(F.txt2); F.txt2 = null; } }
            else done = true;
            if (done) { scene.remove(cat.g); scene.remove(F.fish); if (F.txt) scene.remove(F.txt); if (F.txt2) scene.remove(F.txt2); return true; }
            F.px = pos.x; F.pz = pos.z;
            if (t >= T5 && t < T6) { F.lx = pos.x; F.lz = pos.z; } else if (t < T5) { F.lx = pos.x; F.lz = pos.z; }
            let onSill = t < T3;
            cat.g.position.set(pos.x, pos.y + (onSill ? 0 : hop * 0.6), pos.z); face(fdx, fdz); cat.g.rotation.z = Math.sin(t * 16) * 0.1;
            let fl = Math.hypot(fdx, fdz) || 1;
            F.fish.position.set(pos.x + fdx / fl * 3.4, pos.y + 4.2 + Math.sin(t * 6) * 0.25, pos.z + fdz / fl * 3.4); F.fish.rotation.y = Math.atan2(fdx, fdz) - Math.PI / 2;
            if (F.txt) F.txt.position.set(pos.x, pos.y + 11, pos.z);
            if (F.txt2) F.txt2.position.set(pos.x, pos.y + 12, pos.z);
            return false;
        }
        function eggsMeow() {
            try { sfxPlay([760, 980, 720], 0.28, 0.07, 'sine'); } catch (e) { }
        }
        // 每帧：R 是睡觉猫那一套（见 28-sleepcat.js），p 是玩家位置
        function eggsLobbyTick(R, dt, t, p) {
            if (!p) return;
            let o = R.o, now = EGGX.nowFn ? EGGX.nowFn() : new Date();
            if (EGGX.fake607 > performance.now()) now = new Date(2026, 0, 1, 6, 7, 0); else if (EGGX.fake607) { EGGX.fake607 = 0; EGGX.clockMin = -1; }
            if (!R.eggs) {
                R.eggs = { clock: eggsClockBuild(o.scene, o.clockPos.x, o.clockPos.z), win: eggsWindowBuild(o.scene, o.winPos.x, o.winPos.z, o.winPos.rot), spinAcc: 0, anchor: null, lastYaw: null, still: 0, winT: 0, fly: null, flyCd: 0, sleepT: 0 };
                eggsBindVersion(); EGGX.win = R.eggs.win;
                (R.eggs.win.cats || []).forEach(function (c) { R.cats.push(c); });   // 屋里的猫也算睡觉的猫：能摸、六点零七一起喵
            }
            let E = R.eggs;
            eggsHouseTick(E.win, dt, t); eggs67Tick(R, dt, p);
            eggsClockBind(R);
            // 准星：电脑上鼠标锁住时屏幕中间显示一个，好对准钟和猫；手机和鼠标没锁住时不显示，出了大厅随睡觉猫一起拆掉
            if (!EGGX.xh) {
                let x = document.createElement('div'); x.id = 'hub-crosshair';
                x.style.cssText = 'position:fixed; left:50%; top:50%; width:22px; height:22px; margin:-11px 0 0 -11px; pointer-events:none; z-index:30; display:none;';
                x.innerHTML = '<div style="position:absolute;left:10px;top:0;width:2px;height:22px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,0.55);"></div><div style="position:absolute;left:0;top:10px;width:22px;height:2px;background:#fff;box-shadow:0 0 0 1px rgba(0,0,0,0.55);"></div>';
                document.body.appendChild(x); EGGX.xh = x;
            }
            EGGX.xh.style.display = (gState.control !== 'pad' && document.pointerLockElement && !(o.busy && o.busy())) ? 'block' : 'none';
            if (EGGX.clockBtn) { let ck = o.clockPos; EGGX.clockBtn.style.display = 'none'; }   // 6:07 改成面对钟走近就触发，不用敲了
            // 面对着钟、站得够近，停约 1 秒就触发（作者 12-27，不用点）：指针转到 6:07 停 8 秒，全场猫喵。触发后要走开再回来才能再来
            let ckp = o.clockPos;
            if (ckp && !(o.busy && o.busy())) {
                let cd = Math.hypot(ckp.x - p.x, ckp.z - p.z), cf2 = new THREE.Vector3(); camera.getWorldDirection(cf2);
                let facing = cd > 0.1 && (cf2.x * (ckp.x - p.x) + cf2.z * (ckp.z - p.z)) / (cd * (Math.hypot(cf2.x, cf2.z) || 1)) > 0.85;
                if (cd > 20) EGGX.ckArmed = true;
                if (cd < 13 && facing && EGGX.ckArmed !== false) {
                    EGGX.ckHold = (EGGX.ckHold || 0) + dt;
                    if (EGGX.ckHold > 1) { EGGX.ckHold = 0; EGGX.ckArmed = false; EGGX.fake607 = performance.now() + 8000; EGGX.clockMin = -1; EGGX.meowMin = -1; }
                } else EGGX.ckHold = 0;
            }
            // 钟走字，6:07 全场猫一起喵一次
            if (now.getMinutes() !== EGGX.clockMin) { EGGX.clockMin = now.getMinutes(); eggsClockDraw(now); }
            let key = now.getHours() * 60 + now.getMinutes();
            if ((now.getHours() % 12 === 6) && now.getMinutes() === 7 && EGGX.meowMin !== key) {
                EGGX.meowMin = key; R.cats.forEach(function (c) { c.meowT = 1.2; }); eggsMeow(); setTimeout(eggsMeow, 400); achEgg('六点零七');
            }
            R.cats.forEach(function (c) {
                if (c.meowT > 0) { c.meowT -= dt; let k = Math.sin(Math.min(1, (1.2 - c.meowT) / 1.2) * Math.PI); c.head.rotation.x = -0.5 * k; }
            });
            // 原地转 67 圈
            let yaw = camera.rotation.y;
            if (E.lastYaw !== null && E.anchor) {
                let dy = yaw - E.lastYaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI;
                if (Math.hypot(p.x - E.anchor.x, p.z - E.anchor.z) > 3) { E.anchor = { x: p.x, z: p.z }; E.spinAcc = 0; } else E.spinAcc += Math.abs(dy);
            } else E.anchor = { x: p.x, z: p.z };
            E.lastYaw = yaw;
            if (E.spinAcc >= 6.7 * 2 * Math.PI) { E.spinAcc = 0; eggsDizzy(R, p); }
            if (EGGX.dizzy) eggsDizzyTick(R, dt, t, p);
            // 站着不动 2 分钟，最近的猫走过来一起睡
            if (R.still > 0.3) E.sleepT += dt; else E.sleepT = 0;
            if (E.sleepT > 6.7 && !EGGX.bud) {
                let best = null, bd = 1e9; R.cats.forEach(function (c) { if (c.house || c.noBud) return; let d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); if (d < bd) { bd = d; best = c; } });
                if (best) EGGX.bud = { c: best, tx: p.x + 3.2, tz: p.z + 1.6, done: false };
            }
            if (EGGX.bud && !EGGX.bud.done) {
                let B = EGGX.bud, c = B.c, dx = B.tx - c.g.position.x, dz = B.tz - c.g.position.z, d = Math.hypot(dx, dz);
                if (d > 0.4) {
                    // 走路绕障碍：直走被挡就试着斜着绕（左右各转 40、80、120 度），哪边都不通就停，停久了这只猫算走不过来，换一只
                    let sp = Math.min(d, 9 * dt), ang = Math.atan2(dz, dx), moved = false;
                    for (let k = 0; k < 7 && !moved; k++) {
                        let off = [0, 0.7, -0.7, 1.4, -1.4, 2.1, -2.1][k], nx = c.g.position.x + Math.cos(ang + off) * sp, nz = c.g.position.z + Math.sin(ang + off) * sp;
                        if (eggsWalkBlocked(nx, nz)) continue;
                        c.g.position.x = nx; c.g.position.z = nz; c.g.rotation.y = Math.atan2(Math.cos(ang + off), Math.sin(ang + off)); moved = true;
                    }
                    c.g.position.y = moved ? Math.abs(Math.sin(t * 14)) * 0.5 : 0;
                    B.stuck = moved ? 0 : (B.stuck || 0) + dt;
                    if (B.stuck > 2.5) { c.noBud = true; c.g.position.y = 0; EGGX.bud = null; }
                }
                else { B.done = true; c.g.position.y = 0; achEgg('一起睡'); }
            }
            if (!EGGX.bud || EGGX.bud.done) { if (R.still < 0.3) EGGX.bud = null; }
            // 对着窗户站一分钟
            let W = E.win, dx2 = p.x - W.x, dz2 = p.z - W.z, dist = Math.hypot(dx2, dz2);
            let cf = new THREE.Vector3(); camera.getWorldDirection(cf);
            let looking = dist < 14 && dist > 2 && (cf.x * -dx2 + cf.z * -dz2) / (dist * Math.hypot(cf.x, cf.z) || 1) > 0.8 && (dx2 * W.fx + dz2 * W.fz) > 0;
            if (looking && R.still > 0.3) E.winT += dt; else E.winT = 0;
            if (E.winT > 6.7 && !E.fly) { E.fly = eggsFlyBy(W, o.scene); }
            if (E.fly) {
                if (eggsFlyTick(E.fly, W, dt, p, o.scene)) { E.fly = null; E.winT = -9999; achEgg('看风景'); }
            }
            if (E.winT < 0 && !looking) E.winT = 0;
        }
        function eggsDizzy(R, p) {
            if (EGGX.dizzy) return;
            let grp = new THREE.Group(), stars = [];
            for (let i = 0; i < 67; i++) {
                let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: eggsStarTex(), transparent: true, depthWrite: false })); s.scale.set(0.9, 0.9, 1); grp.add(s); stars.push(s);
            }
            let tx = eggsText('晕了', '#fff', 160, 64, 44); tx.scale.set(5, 2, 1); grp.add(tx); tx.position.y = 3.2;
            R.o.scene.add(grp);
            EGGX.dizzy = { grp: grp, stars: stars, t: 5, tx: tx };
            try { sfxPlay([300, 420, 300, 420], 0.5, 0.05, 'triangle'); } catch (e) { }
            achEgg('晕了');
        }
        function eggsDizzyTick(R, dt, t, p) {
            let D = EGGX.dizzy; D.t -= dt;
            let body = R.o.shieldCfg && R.o.shieldCfg.body ? R.o.shieldCfg.body() : null;
            D.grp.position.set(p.x, p.y + 8.5, p.z);
            D.stars.forEach(function (s, i) { let ring = i % 3, a = t * (2.4 + ring * 0.6) + i * 6.283 / 22, r = 2.2 + ring * 0.7; s.position.set(Math.cos(a) * r, Math.sin(a * 0.5 + i) * 0.35 - ring * 0.25, Math.sin(a) * r); s.material.opacity = Math.min(1, D.t); });
            D.tx.material.opacity = Math.min(1, D.t);
            if (body) body.rotation.z = Math.sin(t * 5) * 0.12 * Math.min(1, D.t / 2);
            if (D.t <= 0) { R.o.scene.remove(D.grp); if (body) body.rotation.z = 0; EGGX.dizzy = null; }
        }
        // 版本号连点 7 下变成 6.7.67，3 秒后变回来
        function eggsBindVersion() {
            if (EGGX.verBound) return; let v = document.getElementById('lobby-version'); if (!v) return; EGGX.verBound = true;
            v.style.cursor = 'default';
            v.addEventListener('click', function () {
                if (!hub) return;
                let now = performance.now(); EGGX.verClicks = EGGX.verClicks.filter(function (x) { return now - x < 1500; }); EGGX.verClicks.push(now);
                if (EGGX.verClicks.length >= 7) {
                    EGGX.verClicks = []; let old = v.innerText; v.innerText = '版本 6.7.67';
                    setTimeout(function () { v.innerText = old; }, 3000); achEgg('6.7.67');
                }
            });
        }

        // ── 拍卖厅：场边小桌上有把备用木槌，拿起来走到窗边扔出去，拍卖师再掏一把要你赔 10 元 ──
        // 点赔也不扣钱。不动拍卖本身，什么时候都能玩；扔几次都一样。
        function eggsHallInit(A, S) {
            let E = { held: false, fly: null, ask: false, ui: null, cd: 0, bubT: 0 };
            let table = new THREE.Mesh(new THREE.BoxGeometry(9, 4.5, 6), new THREE.MeshLambertMaterial({ color: 0x7b4a2d })); table.position.set(-46, 2.25, -60); S.scene.add(table);
            E.table = table; E.prop = eggsGavelMesh(); E.prop.position.set(-46, 5.4, -60); S.scene.add(E.prop);
            E.win = eggsWindowBuild(S.scene, -104, 28, Math.PI / 2, true);
            let host = S.host || (S.renderer.domElement.parentNode);
            if (host && getComputedStyle(host).position === 'static') host.style.position = 'relative';
            let b = document.createElement('button'); b.type = 'button';
            b.style.cssText = 'position:absolute; left:50%; top:44px; transform:translateX(-50%); z-index:20; display:none; padding:7px 14px; border:2px solid #fff; border-radius:18px; background:#8d5a2b; color:#fff; font:bold 14px system-ui,sans-serif;';
            b.onclick = function () { eggsHallPress(A, S); };
            let q = document.createElement('div'); q.style.cssText = 'position:absolute; left:50%; top:44px; transform:translateX(-50%); z-index:20; display:none; gap:8px; align-items:center; background:rgba(40,25,15,.88); color:#fff; padding:8px 12px; border-radius:14px; font:bold 14px system-ui,sans-serif;';
            q.innerHTML = '<span>拍卖师：赔我 10 元</span>';
            ['赔', '不赔'].forEach(function (t, i) { let bb = document.createElement('button'); bb.type = 'button'; bb.innerText = t; bb.style.cssText = 'padding:5px 12px; border:none; border-radius:10px; background:' + (i ? '#8e8e93' : '#43a047') + '; color:#fff; font:bold 14px system-ui,sans-serif;'; bb.onclick = function () { eggsHallAnswer(A, S, i === 0); }; q.appendChild(bb); });
            host.appendChild(b); host.appendChild(q); E.btn = b; E.q = q; A.egg = E;
        }
        function eggsGavelMesh() {
            let g = new THREE.Group();
            let h = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5, 0.8), new THREE.MeshLambertMaterial({ color: 0x8d6e63 })); h.position.y = 2.5; g.add(h);
            let m = new THREE.Mesh(new THREE.BoxGeometry(4, 2.4, 2.4), new THREE.MeshLambertMaterial({ color: 0x5d4037 })); m.position.y = 5.2; g.add(m);
            g.rotation.z = -0.6; return g;
        }
        function eggsHallPress(A, S) {
            let E = A.egg; if (!E || E.fly || E.ask) return;
            if (!E.held) { E.held = true; E.prop.visible = false; A.me.m.userData.gav = eggsGavelMesh(); A.me.m.add(A.me.m.userData.gav); A.me.m.userData.gav.position.set(5, 9, 4); A.me.m.userData.gav.scale.setScalar(0.6); return; }
            let gv = A.me.m.userData.gav; if (gv) { A.me.m.remove(gv); A.me.m.userData.gav = null; }
            E.held = false;
            let f = eggsGavelMesh(); f.position.set(A.pos.x, 10, A.pos.z); S.scene.add(f);
            E.fly = { m: f, t: 0, x0: A.pos.x, z0: A.pos.z };
            try { sfxPlay([500, 700], 0.2, 0.06, 'triangle'); } catch (e) { }
            achEgg('赔我 10 元');
        }
        function eggsHallAnswer(A, S, pay) {
            let E = A.egg; if (!E) return; E.ask = false; E.q.style.display = 'none';
            let sp = auhBubble(pay ? '谢谢' : '哼'); sp.position.set(0, 34, 0); sp.scale.set(14, 3.5, 1); S.auct.add(sp); E.say = { sp: sp, t: 2 };
            E.back = 1.5;
            try { sfxPlay(pay ? [660, 880] : [300, 240], 0.2, 0.06, 'sine'); } catch (e) { }
        }
        function eggsHallTick(A, S, t, dt) {
            if (!A.egg) eggsHallInit(A, S);
            let E = A.egg, p = A.pos, moving = A.keys && (A.keys.u || A.keys.d || A.keys.l || A.keys.r);
            E.still = moving ? 0 : (E.still || 0) + dt;
            let nearTable = Math.hypot(p.x + 46, p.z + 60) < 14, nearWin = p.x < -78 && Math.abs(p.z - 28) < 22;
            let showB = !E.fly && !E.ask && !A.act && E.still > 0.4 && ((!E.held && nearTable && E.prop.visible) || (E.held && nearWin));
            E.btn.style.display = showB ? 'block' : 'none'; E.btn.innerText = E.held ? '扔出窗外' : '拿起木槌';
            if (E.prop.visible) { E.prop.rotation.y = Math.sin(t * 1.5) * 0.15; }
            if (E.fly) {
                let F = E.fly; F.t += dt; let k = F.t / 1.1;
                F.m.position.set(F.x0 + (-150 - F.x0) * k, 10 + Math.sin(Math.min(1, k) * Math.PI) * 14 - k * k * 10, F.z0 + (28 - F.z0) * Math.min(1, k * 1.3)); F.m.rotation.z -= dt * 14;
                if (k >= 1) { S.scene.remove(F.m); E.fly = null; E.ask = true; E.q.style.display = 'flex'; let sp = auhBubble('我的槌！'); sp.position.set(0, 34, 0); sp.scale.set(14, 3.5, 1); S.auct.add(sp); E.say = { sp: sp, t: 2.5 }; }
            }
            if (E.say) { E.say.t -= dt; if (E.say.t <= 0) { S.auct.remove(E.say.sp); E.say = null; } }
            if (E.back > 0) { E.back -= dt; if (E.back <= 0) { E.prop.visible = true; } }
        }
        function eggsHallStop(A) {
            let E = A && A.egg; if (!E) return;
            [E.btn, E.q].forEach(function (e) { if (e && e.parentNode) e.parentNode.removeChild(e); });
        }

        // 一圈小星星：打开第 67 个宝箱之类的小庆祝。pos 是世界位置，scene 用全局的

        // ── 67 彩蛋（作者 12-27）：只在自己屏幕上放，不发消息，用实例化网格一次画完，都是立体的 ──
        // 1 公共频道发"67"：67 只猫从四面涌进来围着人转圈、跳、喵，十来秒后跑散。成就 六七猫潮
        // 2 站在广场正中不动 67 秒：67 条小鱼干从天上掉下来。成就 鱼干雨
        // 3 在大厅里一共跳 67 下：身上炸一圈星星。成就 蹦六七
        // 4 路人里偶尔有一只叫"六七"，走到它旁边它原地转一圈。成就 路人六七
        const E67 = { cats: null, fish: null, jumps: 0, mid: 0, spinT: 0, cd: 0 };
        function e67CatGeo() {
            let m = sleepCatMerge([{ geo: new THREE.BoxGeometry(1.0, 0.62, 1.4), col: 0xffffff, y: 0.55 }, { geo: new THREE.BoxGeometry(0.8, 0.66, 0.7), col: 0xffffff, y: 1.0, z: 0.85 },
                { geo: new THREE.ConeGeometry(0.2, 0.4, 4), col: 0xffffff, x: -0.26, y: 1.5, z: 0.85, ry: 0.78 }, { geo: new THREE.ConeGeometry(0.2, 0.4, 4), col: 0xffffff, x: 0.26, y: 1.5, z: 0.85, ry: 0.78 },
                { geo: new THREE.BoxGeometry(0.16, 0.16, 0.9), col: 0xffffff, y: 0.85, z: -1.0 },
                { geo: new THREE.BoxGeometry(0.2, 0.4, 0.2), col: 0xffffff, x: -0.3, y: 0.2, z: 0.5 }, { geo: new THREE.BoxGeometry(0.2, 0.4, 0.2), col: 0xffffff, x: 0.3, y: 0.2, z: 0.5 },
                { geo: new THREE.BoxGeometry(0.2, 0.4, 0.2), col: 0xffffff, x: -0.3, y: 0.2, z: -0.5 }, { geo: new THREE.BoxGeometry(0.2, 0.4, 0.2), col: 0xffffff, x: 0.3, y: 0.2, z: -0.5 }]);
            return m.geometry;
        }
        function eggs67Cats() {
            let R = SLEEPCAT.run; if (!R || !R.o.clockPos || E67.cats || performance.now() < E67.cd) return false;
            let p = R.o.pos && R.o.pos(); if (!p) return false;
            E67.cd = performance.now() + 20000;
            let N = 67, im = new THREE.InstancedMesh(e67CatGeo(), new THREE.MeshLambertMaterial({ color: 0xffffff }), N), col = new THREE.Color();
            im.frustumCulled = false;
            let list = [];
            for (let i = 0; i < N; i++) {
                col.setHex(SLEEPCAT.cols[i % SLEEPCAT.cols.length]); im.setColorAt(i, col);
                let a0 = Math.random() * 6.283, ring = 12 + (i % 4) * 5 + Math.random() * 2;
                list.push({ a0: a0, ring: ring, d: 150 + Math.random() * 40, ph: Math.random() * 6.283, spd: (i % 2 ? 1 : -1) * (0.5 + Math.random() * 0.3), off: Math.random() * 0.8 });
            }
            im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            R.o.scene.add(im);
            E67.cats = { im: im, list: list, t: 0, cx: p.x, cz: p.z, meow: false };
            achEgg('六七猫潮');
            return true;
        }
        function eggs67CatsTick(dt) {
            let C = E67.cats; if (!C) return;
            C.t += dt;
            let p = SLEEPCAT.run && SLEEPCAT.run.o.pos && SLEEPCAT.run.o.pos(); if (p) { C.cx += (p.x - C.cx) * Math.min(1, dt * 3); C.cz += (p.z - C.cz) * Math.min(1, dt * 3); }
            let m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
            let T = C.t, TIN = 4, TOUT = 11, END = 14;
            if (T > 5.5 && !C.meow) { C.meow = true; try { sfxPlay([760, 980, 700], 0.3, 0.06, 'sine'); setTimeout(function () { sfxPlay([820, 1040, 760], 0.3, 0.06, 'sine'); }, 220); } catch (e) { } }
            C.list.forEach(function (c, i) {
                let x, z, y = 0, face, s = 3.1;
                let ang = c.a0 + (T > TIN ? (T - TIN) * c.spd : 0);
                if (T < TIN) {
                    let k = Math.min(1, Math.max(0, (T - c.off * 0.8) / (TIN - 0.8))); k = 1 - (1 - k) * (1 - k);
                    let r = c.d + (c.ring - c.d) * k; x = C.cx + Math.cos(c.a0) * r; z = C.cz + Math.sin(c.a0) * r; face = c.a0 + Math.PI; y = Math.abs(Math.sin(T * 12 + c.ph)) * 0.8;
                } else if (T < TOUT) {
                    x = C.cx + Math.cos(ang) * c.ring; z = C.cz + Math.sin(ang) * c.ring; face = ang + (c.spd > 0 ? Math.PI / 2 : -Math.PI / 2) + Math.PI;
                    let jp = Math.max(0, Math.sin(T * 5 + c.ph)); y = jp * jp * 3.2;
                    if (T > 5.5 && T < 6.6) y += Math.sin((T - 5.5) / 1.1 * Math.PI) * 2.5;
                } else {
                    let k = (T - TOUT) / (END - TOUT), r = c.ring + k * 150; x = C.cx + Math.cos(ang) * r; z = C.cz + Math.sin(ang) * r; face = ang; y = Math.abs(Math.sin(T * 12 + c.ph)) * 0.8; s = 3.1 * (1 - k * 0.6);
                }
                q.setFromAxisAngle(up, face); pos.set(x, y, z); sc.set(s, s, s); m.compose(pos, q, sc); C.im.setMatrixAt(i, m);
            });
            C.im.instanceMatrix.needsUpdate = true;
            if (T > END) { if (C.im.parent) C.im.parent.remove(C.im); C.im.dispose(); E67.cats = null; }
        }
        function eggs67Fish(p, scene) {
            let N = 67, bd = new THREE.SphereGeometry(1, 10, 8); bd.scale(1.5, 0.75, 0.6);
            let tl = new THREE.ConeGeometry(0.75, 1.1, 3); tl.rotateZ(Math.PI / 2); tl.scale(1, 1, 0.3);
            let fg = sleepCatMerge([{ geo: bd, col: 0xf0a64a }, { geo: new THREE.SphereGeometry(0.95, 8, 6).scale(1.4, 0.35, 0.55), col: 0xfff3e0, y: -0.38 },
                { geo: tl, col: 0xe07b2a, x: -1.9 }, { geo: new THREE.SphereGeometry(0.14, 6, 5), col: 0x222222, x: 1.0, y: 0.2, z: 0.5 }, { geo: new THREE.SphereGeometry(0.14, 6, 5), col: 0x222222, x: 1.0, y: 0.2, z: -0.5 },
                { geo: new THREE.BoxGeometry(0.2, 1.1, 1.1), col: 0xc2611b, x: 0.2 }, { geo: new THREE.BoxGeometry(0.2, 1.0, 1.0), col: 0xc2611b, x: -0.5 }]).geometry;
            let im = new THREE.InstancedMesh(fg, new THREE.MeshLambertMaterial({ vertexColors: true }), N);
            im.frustumCulled = false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            let list = [];
            for (let i = 0; i < N; i++) { let a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * 34; list.push({ x: p.x + Math.cos(a) * r, z: p.z + Math.sin(a) * r, y0: 50 + Math.random() * 50, v: 18 + Math.random() * 10, rot: Math.random() * 6.283, w: 2 + Math.random() * 4 }); }
            scene.add(im); E67.fish = { im: im, list: list, t: 0 };
            achEgg('鱼干雨');
        }
        function eggs67FishTick(dt) {
            let F = E67.fish; if (!F) return; F.t += dt;
            let m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), eu = new THREE.Euler(), alive = 0;
            F.list.forEach(function (f, i) {
                let y = f.y0 - f.v * F.t, hide = y < 0.3 && F.t - (f.y0 - 0.3) / f.v > 2.5; if (!hide) alive++;
                if (y < 0.4) y = 0.4;
                eu.set(0, f.rot + F.t * f.w * (y > 0.5 ? 1 : 0.1), y > 0.5 ? F.t * f.w : 0.2); q.setFromEuler(eu);
                pos.set(f.x, y, f.z); sc.setScalar(hide ? 0.001 : 1.7); m.compose(pos, q, sc); F.im.setMatrixAt(i, m);
            });
            F.im.instanceMatrix.needsUpdate = true;
            if (!alive) { if (F.im.parent) F.im.parent.remove(F.im); F.im.dispose(); E67.fish = null; }
        }
        // 点钟 7 下（电脑左键对着钟，手机走近出按钮）：指针转到 6:07 停 8 秒，全场猫喵
        function eggsClockHit() {
            let nowT = performance.now(); E67.cj = (E67.cj || []).filter(function (x) { return nowT - x < 10000; }); E67.cj.push(nowT);
            try { sfxPlay([520, 700], 0.18, 0.04, 'triangle'); } catch (e) { }
            if (E67.cj.length >= 7) { E67.cj = []; EGGX.fake607 = nowT + 8000; EGGX.clockMin = -1; EGGX.meowMin = -1; }
        }
        function eggsClockLook(R, p) {
            let ck = R.o.clockPos; if (!ck || !p) return false;
            let dx = ck.x - p.x, dz = ck.z - p.z, d = Math.hypot(dx, dz); if (d > 22) return false;
            let cf = new THREE.Vector3(); camera.getWorldDirection(cf);
            return d < 7 || (cf.x * dx + cf.z * dz) / (d * (Math.hypot(cf.x, cf.z) || 1)) > 0.85;
        }
        function eggsClockBind(R) {
            if (!EGGX.clickBound) { EGGX.clickBound = true;
            window.addEventListener('mousedown', function (e) {
                let R2 = SLEEPCAT.run; if (!R2 || !R2.o.clockPos || e.button !== 0) return;
                let t = e.target; if (!document.pointerLockElement && t && t.tagName && t.tagName !== 'CANVAS') return;   // 鼠标锁住后点击的 target 是 body，不能挡掉
                let p = R2.o.pos && R2.o.pos(); if (eggsClockLook(R2, p)) eggsClockHit();
            }); }
            if (EGGX.clockBtn) return;
            let b = document.createElement('button'); b.id = 'egg-clock-btn'; b.type = 'button'; b.innerText = '敲';
            b.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:196px; z-index:40; display:none; padding:8px 16px; border:2px solid #fff; border-radius:20px; background:#f2b632; color:#5a3a1e; font:bold 15px system-ui,sans-serif;';
            b.onclick = function () { eggsClockHit(); };
            document.body.appendChild(b); EGGX.clockBtn = b;
        }
        // 蹦六七：大星星一波接一波往外炸，头上冒一个大大的"六七！"，持续 3 秒多。星星用一个点云一次画完，字一张牌
        function eggs67JumpShow(R, p) {
            let N = 90, pos = new Float32Array(N * 3), vel = [], sc = R.o.scene;
            for (let i = 0; i < N; i++) { let a = Math.random() * 6.283, sp = 8 + Math.random() * 14; vel.push({ x: Math.cos(a) * sp, z: Math.sin(a) * sp, y: 6 + Math.random() * 12, d: (i % 3) * 0.55 }); pos[i * 3] = p.x; pos[i * 3 + 1] = (p.y || 0) + 8; pos[i * 3 + 2] = p.z; }
            let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
            let mat = new THREE.PointsMaterial({ map: eggsStarTex(), size: 3, transparent: true, depthWrite: false, sizeAttenuation: true });
            let pts = new THREE.Points(geo, mat); pts.frustumCulled = false; sc.add(pts);
            let cv = document.createElement('canvas'); cv.width = 256; cv.height = 128; let c = cv.getContext('2d');
            c.font = 'bold 96px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 12; c.strokeStyle = '#ffffff'; c.strokeText('六七！', 128, 66); c.fillStyle = '#ff7a00'; c.fillText('六七！', 128, 66);
            let tx = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); tx.scale.set(14, 7, 1); tx.position.set(p.x, (p.y || 0) + 15, p.z); sc.add(tx);
            try { sfxPlay([880, 1320, 1760], 0.35, 0.09, 'triangle'); setTimeout(function () { sfxPlay([1100, 1500, 2000], 0.3, 0.09, 'triangle'); }, 700); } catch (e) { }
            let t0 = performance.now(), ox = p.x, oz = p.z, oy = (p.y || 0) + 8;
            (function step() {
                let t = (performance.now() - t0) / 1000;
                if (t > 3.6) { sc.remove(pts); sc.remove(tx); geo.dispose(); mat.dispose(); tx.material.map.dispose(); tx.material.dispose(); return; }
                let a = geo.attributes.position.array;
                for (let i = 0; i < N; i++) { let v = vel[i], u = Math.max(0, t - v.d); a[i * 3] = ox + v.x * u; a[i * 3 + 2] = oz + v.z * u; a[i * 3 + 1] = oy + v.y * u - 9 * u * u; }
                geo.attributes.position.needsUpdate = true; mat.opacity = Math.min(1, (3.6 - t) * 1.2);
                tx.position.y = (p.y || 0) + 15 + Math.min(t, 1) * 3; tx.material.opacity = Math.min(1, (3.6 - t) * 1.5); tx.scale.setScalar(1); tx.scale.set(14 * (1 + 0.08 * Math.sin(t * 14)), 7 * (1 + 0.08 * Math.sin(t * 14)), 1);
                requestAnimationFrame(step);
            })();
        }
        function eggsJumpCount() {
            let R = SLEEPCAT.run; if (!R || !R.o.clockPos) return;
            let nowT = performance.now(); E67.jt = (E67.jt || []).filter(function (x) { return nowT - x < 6700; }); E67.jt.push(nowT);
            if (E67.jt.length >= 6) {
                E67.jt = [];
                let p = R.o.pos(); if (p) eggs67JumpShow(R, p);
                try { blazeFlash('腿都蹦酸了'); } catch (e) { } achEgg('蹦六七');
            }
        }
        function eggs67Tick(R, dt, p) {
            // 猫潮和鱼干雨按真实时间走：慢手机上帧少，每帧步长有上限会拖很久，这里自己量真实间隔（最多 0.5 秒一步）
            let tn = performance.now(), rdt = Math.min(0.5, Math.max(dt, E67.lt ? (tn - E67.lt) / 1000 : dt)); E67.lt = tn;
            eggs67CatsTick(rdt); eggs67FishTick(rdt);
            // 站在广场正中不动
            if (Math.hypot(p.x, p.z) < 7 && R.still > 0.3 && !E67.fish) E67.mid += dt; else if (Math.hypot(p.x, p.z) >= 7) E67.mid = 0;
            if (E67.mid > 6.7) { E67.mid = -9999; eggs67Fish(p, R.o.scene); }
            // 叫六七的路人：走到旁边它原地转一圈
            let w67 = (typeof hub !== 'undefined' && hub && hub.wanderers) ? hub.wanderers.filter(function (w) { return w.name === '六七'; })[0] : null;
            if (w67) {
                if (E67.spinT > 0) { E67.spinT -= dt; w67.mesh.rotation.y += dt * 14; w67.mesh.position.y = Math.abs(Math.sin(E67.spinT * 6)) * 2; }
                else if (Math.hypot(w67.p.x - p.x, w67.p.z - p.z) < 9 && E67.spinT > -99) { E67.spinT = 1.4; try { blazeFlash('六七！'); } catch (e) { } achEgg('路人六七'); }
            }
        }
        function eggsStarBurst(pos) {
            let list = [];
            for (let i = 0; i < 14; i++) {
                let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: eggsStarTex(), transparent: true, depthWrite: false })); s.scale.set(1.6, 1.6, 1);
                let a = i / 14 * 6.283; s.position.set(pos.x, pos.y - 1, pos.z); scene.add(s); list.push({ s: s, vx: Math.cos(a) * 9, vz: Math.sin(a) * 9, vy: 8, t: 1.1 });
            }
            try { sfxPlay([1040, 1400], 0.3, 0.07, 'sine'); } catch (e) { }
            let last = performance.now();
            (function step() {
                let now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; let alive = false;
                list.forEach(function (q) { if (q.t <= 0) return; q.t -= dt; alive = true; q.s.position.x += q.vx * dt; q.s.position.z += q.vz * dt; q.s.position.y += q.vy * dt; q.vy -= 12 * dt; q.s.material.opacity = Math.max(0, q.t); if (q.t <= 0) scene.remove(q.s); });
                if (alive) requestAnimationFrame(step);
            })();
        }
