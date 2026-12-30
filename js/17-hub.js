        // ══════════════════════════════════════════════════════════
        //  大厅广场：进游戏前的一个可以走来走去的 3D 空间，边上搭了一小段
        //  跑酷，还有几个 AI 路人在晃悠——凑近谁都会弹出「组队」，是真人
        //  好友（同房间里认识的）还能顺手「加好友」。没有服务器存不了全网
        //  在线玩家列表，所以"其他玩家"目前是本地模拟的路人，不是真人。
        // ══════════════════════════════════════════════════════════
        const HUB = {
            plazaHalf: 650, moveSpeed: 44, jumpV: 48, gravity: 140,
            wanderCount: 30, proximityRange: 14
        };
        // ══════════════ L3 大厅背景：天空、远景、地面 ══════════════
        // 毛绒玩具的画风：圆滚滚、颜色软。全是只能看、走不进去的东西，都在广场围墙外面，不挡任何路。
        // 绘制次数：天空 1 + 云 1 + 山丘 1 + 树 1（实例化）+ 房子 1 = 5。
        const HUB_MODE_PATH = [['hunt', '#43a047'], ['night', '#3949ab'], ['blaze', '#e53935'], ['race', '#00897b'], ['jail', '#78909c'],
            ['dodge', '#fb8c00'], ['escape', '#ab47bc'], ['cake', '#fbc02d'], ['sumo', '#ef6c00'], ['tower', '#7e57c2']];
        // 山是半个椭球（rx 是山脚半径、h 是山高）。山脚离围墙有 20，但广场是方的、山排成圆，斜角的山有一部分在广场里面——
        // 人和镜头都不能穿进去。只做数学判断，不加任何物体，不增加绘制次数。
        let HUB_HILLS = [];
        function hubInHill(x, y, z) {
            for (let i = 0; i < HUB_HILLS.length; i++) {
                const h = HUB_HILLS[i], dx = x - h.x, dz = z - h.z;
                if ((dx * dx + dz * dz) / (h.rx * h.rx) + (y * y) / (h.h * h.h) < 1) return h;
            }
            return null;
        }
        // 万一人已经在山里（比如被传送进去）：沿着从山中心往外的方向推到山脚再留 3 的余量；山挤在一起推不出去就回出生点
        function hubPushOutOfHills(p) {
            for (let pass = 0; pass < 6; pass++) {
                const h = hubInHill(p.x, Math.max(0, p.y), p.z);
                if (!h) return;
                const ty = Math.max(0, p.y) / h.h, rr = h.rx * Math.sqrt(1 - ty * ty) + 3;
                let dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz);
                if (d < 0.001) { dx = 1; dz = 0; d = 1; }
                p.x = h.x + dx / d * rr; p.z = h.z + dz / d * rr;
            }
            if (hubInHill(p.x, Math.max(0, p.y), p.z)) { p.x = 0; p.z = 20; }
        }
        let hubGroundCv = null, hubBgSeed = 20261016;
        function hubBgRand() { hubBgSeed = (hubBgSeed * 1664525 + 1013904223) % 4294967296; return hubBgSeed / 4294967296; }
        // 地面画在一张贴图上：草地（深浅不一的大块斑）、中间一圈石砖广场、十条通向各模式的路（各模式一个颜色）。不加任何额外物体。
        function hubGroundTexture() {
            if (!hubGroundCv) {
                hubBgSeed = 20261016;
                const N = 2048, S = N / (HUB.plazaHalf * 2), cv = document.createElement('canvas'); cv.width = cv.height = N;
                const c = cv.getContext('2d'), P = function (v) { return (v + HUB.plazaHalf) * S; };
                c.fillStyle = '#648e48'; c.fillRect(0, 0, N, N);   // 灯光比 1 亮，贴图颜色要比想看到的深一档
                for (let i = 0; i < 1100; i++) {   // 深浅两种草的大斑块
                    c.globalAlpha = 0.16 + hubBgRand() * 0.23; c.fillStyle = hubBgRand() < 0.5 ? '#8eab60' : '#527e47';
                    const x = hubBgRand() * N, z = hubBgRand() * N, r = 18 + hubBgRand() * 80;
                    c.beginPath(); c.ellipse(x, z, r, r * 0.63, i * 0.37, 0, Math.PI * 2); c.fill();
                }
                c.globalAlpha = 1;
                for (let i = 0; i < 700; i++) {   // 小花点
                    c.fillStyle = ['#fff59d', '#f48fb1', '#e8f5e9'][Math.floor(hubBgRand() * 3)];
                    c.beginPath(); c.arc(hubBgRand() * N, hubBgRand() * N, 1.5 + hubBgRand() * 2, 0, Math.PI * 2); c.fill();
                }
                // 十条路：从广场边通到 260 远的地方，终点是一个圆圈
                c.lineCap = 'round';
                HUB_MODE_PATH.forEach(function (m, k) {
                    const a = (k / HUB_MODE_PATH.length) * Math.PI * 2 + 0.31, x0 = Math.sin(a) * 90, z0 = -Math.cos(a) * 90, x1 = Math.sin(a) * 270, z1 = -Math.cos(a) * 270;
                    c.strokeStyle = 'rgba(0,0,0,0.18)'; c.lineWidth = 22 * S; c.beginPath(); c.moveTo(P(x0), P(z0)); c.lineTo(P(x1), P(z1)); c.stroke();
                    c.strokeStyle = m[1]; c.lineWidth = 17 * S; c.beginPath(); c.moveTo(P(x0), P(z0)); c.lineTo(P(x1), P(z1)); c.stroke();
                    c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 2.5 * S; c.setLineDash([10 * S, 12 * S]); c.beginPath(); c.moveTo(P(x0), P(z0)); c.lineTo(P(x1), P(z1)); c.stroke(); c.setLineDash([]);
                    c.fillStyle = m[1]; c.beginPath(); c.arc(P(x1), P(z1), 24 * S, 0, Math.PI * 2); c.fill();
                    c.strokeStyle = '#ffffff'; c.lineWidth = 3 * S; c.beginPath(); c.arc(P(x1), P(z1), 17 * S, 0, Math.PI * 2); c.stroke();
                });
                // 中间的石砖广场
                c.save(); c.beginPath(); c.arc(P(0), P(0), 112 * S, 0, Math.PI * 2); c.clip();
                c.fillStyle = '#796e60'; c.fillRect(0, 0, N, N);
                for (let gz = -126, row = 0; gz < 130; gz += 8, row++) for (let gx = -136 + row % 2 * 7; gx < 130; gx += 14) {
                    const sh = 0.94 + hubBgRand() * 0.14, x = P(gx), z = P(gz), w = 14 * S, h = 8 * S;
                    c.fillStyle = 'rgb(' + Math.round(166 * sh) + ',' + Math.round(154 * sh) + ',' + Math.round(141 * sh) + ')';
                    c.fillRect(x + 0.7, z + 0.7, w - 1.4, h - 1.4);
                    c.fillStyle = 'rgba(255,248,217,0.21)'; c.fillRect(x + 1, z + 1, w - 2, 1.2);
                }
                c.restore();
                [[112, 4, '#66594d'], [106, 1.6, '#ceba99'], [26, 2.2, '#6f776c'], [22, 1.4, '#dbcaac']].forEach(function (ring) {
                    c.strokeStyle = ring[2]; c.lineWidth = ring[1] * S; c.beginPath(); c.arc(P(0), P(0), ring[0] * S, 0, Math.PI * 2); c.stroke();
                });
                c.fillStyle = '#6d8277';
                c.beginPath(); c.ellipse(P(0), P(4), 10 * S, 7 * S, 0, 0, Math.PI * 2); c.fill();
                for (let i = 0; i < 4; i++) {
                    c.beginPath(); c.ellipse(P((i - 1.5) * 7.4), P(-7 - (i === 1 || i === 2 ? 4 : 0)), 2.8 * S, 4.2 * S, (i - 1.5) * 0.14, 0, Math.PI * 2); c.fill();
                }
                hubGroundCv = cv;
            }
            const tex = new THREE.CanvasTexture(hubGroundCv);
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            return tex;
        }
        // 把很多小零件（几何体 + 位置/缩放/颜色）合成一个带顶点色的网格：一次绘制
        function hubMergeParts(parts) {
            const pos = [], nor = [], col = [], idx = [], m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
            let base = 0;
            parts.forEach(function (p) {
                e.set(p.rx || 0, p.ry || 0, p.rz || 0); q.setFromEuler(e);
                m4.compose(new THREE.Vector3(p.x, p.y, p.z), q, new THREE.Vector3(p.sx || 1, p.sy || 1, p.sz || 1));
                const g = p.geo.clone(); g.applyMatrix4(m4);
                const pa = g.attributes.position.array, na = g.attributes.normal.array, ia = g.index ? g.index.array : null;
                c.setHex(p.color);
                for (let i = 0; i < pa.length; i += 3) { pos.push(pa[i], pa[i + 1], pa[i + 2]); nor.push(na[i], na[i + 1], na[i + 2]); col.push(c.r, c.g, c.b); }
                if (ia) for (let i = 0; i < ia.length; i++) idx.push(ia[i] + base);
                else for (let i = 0; i < pa.length / 3; i++) idx.push(i + base);
                base += pa.length / 3; g.dispose(); p.geo.dispose();
            });
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
            geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
            geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
            geo.setIndex(new THREE.BufferAttribute(base > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
            return geo;
        }
        function hubBuildBackdrop() {
            hubBgSeed = 777;
            const R = hubBgRand, out = {};
            const add = function (m, name) { m.name = name; m.frustumCulled = false; scene.add(m); hub.meshes.push(m); out[name] = m; return m; };
            // 1) 天空：上面深蓝、下面浅蓝的大球（只画里面），跟着玩家走，永远够不着
            const sg = new THREE.SphereGeometry(1400, 24, 14), cols = [], top = new THREE.Color(0x3d71ac), mid = new THREE.Color(0x91c5eb), hor = new THREE.Color(0xdbeee9), cc = new THREE.Color();
            const pa = sg.attributes.position;
            for (let i = 0; i < pa.count; i++) {
                const h = pa.getY(i) / 1400;
                if (h <= 0) cc.copy(hor); else if (h < 0.35) cc.copy(hor).lerp(mid, h / 0.35); else cc.copy(mid).lerp(top, Math.min(1, (h - 0.35) / 0.65));
                cols.push(cc.r, cc.g, cc.b);
            }
            sg.setAttribute('color', new THREE.BufferAttribute(new Float32Array(cols), 3));
            const sky = add(new THREE.Mesh(sg, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false })), 'sky');
            sky.renderOrder = -10;
            // 2) 云：10 朵，每朵几个圆球攒起来，合成一个模型，慢慢绕着转
            const cloudParts = [];
            for (let i = 0; i < 10; i++) {
                const a = R() * Math.PI * 2, d = 480 + R() * 650, cx = Math.sin(a) * d, cz = -Math.cos(a) * d, cy = 170 + R() * 150, s = 0.8 + R() * 0.8;
                for (let k = 0, n = 4 + Math.floor(R() * 3); k < n; k++) {
                    const r = (24 + R() * 22) * s;
                    cloudParts.push({ geo: new THREE.SphereGeometry(1, 10, 8), x: cx + (k - n / 2) * 30 * s + (R() - 0.5) * 12, y: cy + (R() - 0.5) * 14 + (k % 2) * 8, z: cz + (R() - 0.5) * 24, sx: r * 1.15, sy: r * 0.8, sz: r, color: k % 2 ? 0xffffff : 0xf1f7ff });
                }
            }
            add(new THREE.Mesh(hubMergeParts(cloudParts), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })), 'clouds');
            // 3) 山丘：围墙外面一圈矮矮圆圆的小山（半个椭球），一个模型
            const hillParts = [], hills = [], greens = [0x739a53, 0x6a8e57, 0x96ad6a, 0x62916c, 0x89a25d];
            for (let i = 0; i < 30; i++) {
                const a = (i / 30) * Math.PI * 2 + (R() - 0.5) * 0.08, rx = 110 + R() * 90, d = HUB.plazaHalf + 20 + rx + R() * 40, h = 38 + R() * 42;   // 山脚离围墙至少 20，不进广场
                hills.push({ x: Math.sin(a) * d, z: -Math.cos(a) * d, rx: rx, h: h });
                hillParts.push({ geo: new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), x: Math.sin(a) * d, y: 0, z: -Math.cos(a) * d, sx: rx, sy: h, sz: rx, ry: R() * 3, color: greens[Math.floor(R() * greens.length)] });
            }
            HUB_HILLS = hills;
            add(new THREE.Mesh(hubMergeParts(hillParts), new THREE.MeshLambertMaterial({ vertexColors: true })), 'hills');
            // 4) 层叠树冠和分叉树干合成后实例化绘制
            const tg = hubMergeParts([
                { geo: new THREE.CylinderGeometry(1.15, 2.0, 18, 6), x: 0, y: 9, z: 0, color: 0x9d7857 },
                { geo: new THREE.CylinderGeometry(0.6, 1.1, 10, 5), x: 2.5, y: 15.5, z: 0, rz: -0.5, color: 0xa98665 },
                { geo: new THREE.IcosahedronGeometry(1, 0), x: -4, y: 20, z: 0.7, sx: 7, sy: 6, sz: 6, color: 0x54865e },
                { geo: new THREE.IcosahedronGeometry(1, 0), x: 5, y: 22, z: -0.8, sx: 7.8, sy: 6.8, sz: 6.6, color: 0x6f9e6a },
                { geo: new THREE.IcosahedronGeometry(1, 0), x: -0.8, y: 26, z: 1.7, sx: 8.4, sy: 8.1, sz: 6.9, color: 0x85ad75 }
            ]);
            const trees = [];
            hills.forEach(function (hl) { for (let k = 0, n = 2 + Math.floor(R() * 3); k < n; k++) { const ang = R() * Math.PI * 2, rr = R() * 0.55; trees.push({ x: hl.x + Math.cos(ang) * rr * hl.rx, z: hl.z + Math.sin(ang) * rr * hl.rx * 0.9, y: hl.h * Math.sqrt(1 - rr * rr) * 0.96, s: 1.4 + R() * 1.0 }); } });
            const tm = add(new THREE.InstancedMesh(tg, new THREE.MeshLambertMaterial({ vertexColors: true }), trees.length), 'trees'), dm = new THREE.Object3D();
            trees.forEach(function (t, i) { dm.position.set(t.x, t.y - 2, t.z); dm.scale.setScalar(t.s); dm.rotation.y = R() * 6; dm.updateMatrix(); tm.setMatrixAt(i, dm.matrix); });
            tm.instanceMatrix.needsUpdate = true;
            // 5) 更远处的小房子剪影：猫耳朵屋顶，粉粉嫩嫩的，一个模型
            const houseParts = [], walls = [0xffcdd2, 0xfff3c4, 0xc8e6c9, 0xbbdefb, 0xf8bbd0, 0xffe0b2], roofs = [0xef9a9a, 0xffb74d, 0x81c784, 0x64b5f6, 0xf06292];
            for (let i = 0; i < 16; i++) {
                const a = (i / 16) * Math.PI * 2 + (R() - 0.5) * 0.2, d = 980 + R() * 150, hx = Math.sin(a) * d, hz = -Math.cos(a) * d, w = 36 + R() * 20, hgt = 30 + R() * 16, ry = -a + (R() - 0.5) * 0.4, rc = roofs[Math.floor(R() * roofs.length)];
                const cos = Math.cos(ry), sin = Math.sin(ry);
                const part = function (dx, y, dz, sx, sy, sz, color) {
                    houseParts.push({ geo: new THREE.BoxGeometry(1, 1, 1), x: hx + cos * dx + sin * dz,
                        y: y, z: hz - sin * dx + cos * dz, sx: sx, sy: sy, sz: sz, ry: ry, color: color });
                };
                part(0, hgt / 2, 0, w, hgt, w * 0.85, walls[Math.floor(R() * walls.length)]);
                part(0, hgt + 1.2, 0, w * 1.17, 2.4, w * 0.99, 0xeee0bf);
                part(0, hgt + 4.8, 0, w * 1.11, 5.2, w * 0.94, rc);
                part(0, 7, w * 0.427, 9, 14, 1.3, 0x6e5a55);
                [-1, 1].forEach(function (sd) {
                    houseParts.push({ geo: new THREE.ConeGeometry(1, 1, 4), x: hx + cos * sd * w * 0.37, y: hgt + 13,
                        z: hz - sin * sd * w * 0.37, sx: w * 0.17, sy: 16, sz: w * 0.17, ry: ry, color: rc });
                    part(sd * w * 0.27, hgt * 0.48, w * 0.427, w * 0.24, 10, 1.6, 0xe7dbbb);
                    part(sd * w * 0.27, hgt * 0.48, w * 0.454, w * 0.17, 6.8, 1.2, 0x637d8b);
                });
            }
            add(new THREE.Mesh(hubMergeParts(houseParts), new THREE.MeshLambertMaterial({ vertexColors: true })), 'houses');
            hub.bg = out;
        }
        function hubBackdropTick(dt) {
            if (!hub.bg) return;
            hub.bg.sky.position.set(hub.p.x, 0, hub.p.z);
            hub.bg.clouds.position.set(hub.p.x * 0.9, 0, hub.p.z * 0.9);   // 云比人走得慢一点，有点远近的感觉
            hub.bg.clouds.rotation.y += dt * 0.012;
        }
        // ── 跑酷路线（作者 12-28）：9 块台子，起点和终点位置、终点高 45、每级高 5 不变，中间的路每次进大厅按种子换一套 ──
        // 五种：直冲（短、宽、缝小）、绕圈（长、宽）、窄路（短、窄、缝大）、绕窄（长、窄、缝大）、普通。
        // 台子之间的缝（边到边）4 到 10，人一跳能过 24，难路线也只用到不到一半；台子两两隔开，不压着彩蛋墙圈、刷新点、小房子。
        const HUB_PK_START = { x: 30, z: -14 }, HUB_PK_TOP = { x: 23, z: -140.8, half: 3 };
        const HUB_PK_TYPES = [
            { name: '直冲', amp: [0, 4], w: [10, 13], gap: [4, 7] },
            { name: '绕圈', amp: [18, 30], w: [11, 13], gap: [6, 10] },
            { name: '窄路', amp: [0, 5], w: [7, 9], gap: [7, 10] },
            { name: '绕窄', amp: [12, 22], w: [7, 9], gap: [7, 10] },
            { name: '普通', amp: [6, 14], w: [8, 12], gap: [5, 8] }
        ];
        const HUB_PK_FALLBACK = { widths: [14, 13, 12, 11, 10, 9, 9, 8], xOffsets: [0, 8, -5, 9, -8, 7, -4, 6] };
        function hubPkGap(a, b) {   // 两块方台边到边的水平距离
            let dx = Math.max(0, Math.abs(a.x - b.x) - a.half - b.half), dz = Math.max(0, Math.abs(a.z - b.z) - a.half - b.half);
            return Math.hypot(dx, dz);
        }
        function hubPkValid(P) {
            for (let i = 0; i < P.length; i++) {
                for (let j = i + 1; j < P.length; j++) if (hubPkGap(P[i], P[j]) < 3.5) return false;   // 两两隔开，不穿插
                if (i > 0 && hubPkGap(P[i - 1], P[i]) > 10.01) return false;
                let q = P[i];
                if (i < P.length - 1 && Math.hypot(q.x - 23, q.z + 172) < 34 + q.half) return false;   // 不压彩蛋墙圈
                if (Math.abs(q.x) > 120 || q.z > 20) return false;
                if (typeof LOOT_SPOTS !== 'undefined') for (let k = 0; k < LOOT_SPOTS.length; k++) if (Math.abs(LOOT_SPOTS[k][0] - q.x) < q.half + 7 && Math.abs(LOOT_SPOTS[k][1] - q.z) < q.half + 7) return false;   // 不压刷新点
                if (typeof eggsHouseBlocks === 'function' && (eggsHouseBlocks(q.x, q.z) || eggsHouseBlocks(q.x + q.half, q.z + q.half) || eggsHouseBlocks(q.x - q.half, q.z - q.half))) return false;
            }
            return true;
        }
        function hubParkourRoute(seed) {
            let st = (seed >>> 0) || 1, rnd = function () { st = (Math.imul(st, 1664525) + 1013904223) >>> 0; return st / 4294967296; };
            let S = HUB_PK_START, T = HUB_PK_TOP, out = null, ty = HUB_PK_TYPES[Math.floor(rnd() * HUB_PK_TYPES.length)];
            for (let at = 0; at < 200 && !out; at++) {
                let type = at < 120 ? ty : HUB_PK_TYPES[0], amp = type.amp[0] + rnd() * (type.amp[1] - type.amp[0]), kk = 1 + Math.floor(rnd() * 2), ph = rnd() < 0.5 ? 1 : -1;
                let curve = function (t) { return { x: S.x + (T.x - S.x) * t + amp * Math.sin(Math.PI * t * kk) * ph, z: S.z + (T.z - S.z) * t }; };
                let P = [{ x: S.x, z: S.z, half: Math.round((type.w[0] + rnd() * (type.w[1] - type.w[0])) * 5) / 10, y: 4 }];
                for (let i = 1; i < 8; i++) {   // 一块一块往曲线上放，每块和上一块的缝正好是选好的
                    let prev = P[i - 1], tg = curve(i / 8 + (rnd() - 0.5) * 0.03), dx = tg.x - prev.x, dz = tg.z - prev.z, l = Math.hypot(dx, dz) || 1;
                    let half = Math.round((type.w[0] + rnd() * (type.w[1] - type.w[0])) * 5) / 10, g = type.gap[0] + rnd() * (type.gap[1] - type.gap[0]);
                    let lo = 0, hi = 90, c = { x: 0, z: 0, half: half };
                    for (let k = 0; k < 30; k++) { let m = (lo + hi) / 2; c.x = prev.x + dx / l * m; c.z = prev.z + dz / l * m; if (hubPkGap(prev, c) < g) lo = m; else hi = m; }
                    P.push({ x: Math.round(prev.x * 0 + (prev.x + dx / l * hi) * 10) / 10, z: Math.round((prev.z + dz / l * hi) * 10) / 10, half: half, y: 4 + i * 5 });
                }
                P.push({ x: T.x, z: T.z, half: T.half, y: 44 });
                if (hubPkValid(P) && hubPkGap(P[7], P[8]) >= 3.5) out = { platforms: P, type: type.name, ok: true };
            }
            if (!out) {   // 再怎么试都不行：用原来那条宽路
                let F = HUB_PK_FALLBACK, P = [], z = S.z, ph = 0;
                for (let i = 0; i < 9; i++) {
                    let w = i === 8 ? 6 : F.widths[i], half = w / 2;
                    z = i === 0 ? S.z : z - ph - half - 5.6; ph = half;
                    P.push({ x: i === 8 ? T.x : S.x + F.xOffsets[i], z: i === 8 ? T.z : z, half: half, y: 4 + i * 5 });
                }
                out = { platforms: P, type: '默认', ok: false };
            }
            let len = 0; for (let i = 1; i < 9; i++) len += Math.hypot(out.platforms[i].x - out.platforms[i - 1].x, out.platforms[i].z - out.platforms[i - 1].z);
            out.len = len; return out;
        }
        function hubParkourDeck(width, last) {
            const parts = [
                { geo: new THREE.BoxGeometry(width * 0.82, 0.90, width * 0.82), x: 0, y: -0.55, z: 0, color: last ? 0x856044 : 0x35565d },
                { geo: new THREE.BoxGeometry(width, 0.70, width), x: 0, y: 0.25, z: 0, color: last ? 0xcd9555 : 0x597a79 },
                { geo: new THREE.BoxGeometry(width, 0.40, width), x: 0, y: 0.8, z: 0, color: last ? 0xdca861 : 0x85a6a1 }
            ];
            [-1, 1].forEach(function (side) {
                parts.push({ geo: new THREE.BoxGeometry(width * 0.82, 0.025, 0.26), x: 0, y: 1, z: width * 0.38 * side,
                    color: last ? 0xffe2a0 : 0xc6ded2 });
            });
            return new THREE.Mesh(hubMergeParts(parts), new THREE.MeshLambertMaterial({ vertexColors: true }));
        }

        function hubBuildWorld() {
            let floor = new THREE.Mesh(new THREE.PlaneGeometry(HUB.plazaHalf * 2, HUB.plazaHalf * 2),
                new THREE.MeshLambertMaterial({ map: hubGroundTexture() }));
            floor.rotation.x = -Math.PI / 2; scene.add(floor); hub.meshes.push(floor);
            hubBuildBackdrop();
            // 跑酷：加过一版移动/销毁平台+更窄间隔，试了下太难了，退回原来的静态台阶——
            // 每一步都跳得到，不用死记机关规律。台阶数从 7 块加到 9 块，course 更长一点，
            // 但每一步的宽度/间隔还是原来那套好跳的参数，不是"更长更难"。
            // 作者 12-28：降难度，普通玩家十来次能通关。台子放大、间隔缩小、左右晃的幅度小一点；最高那块（宽 6、x=23、高 45）不变，
            // 总长也不变（最高台的位置固定），所以间隔 5.6。
            hub.route = hubParkourRoute(hub.routeSeed || (Date.now() ^ ((Math.random() * 1e9) | 0)));
            hub.platforms = [];
            hub.route.platforms.forEach(function (q, i) {
                let isLast = i === 8, m = hubParkourDeck(q.half * 2, isLast);
                m.userData.hubStatic = true;
                m.position.set(q.x, q.y, q.z); scene.add(m); hub.meshes.push(m);
                hub.platforms.push({ x: q.x, y: q.y + 1, z: q.z, half: q.half, mesh: m, meshBaseY: q.y, solid: true });
            });
            // 场地边缘围一圈矮墙，好认出边界在哪
            function wall(x, z, w, d) {
                let m = new THREE.Mesh(new THREE.BoxGeometry(w, 6, d), new THREE.MeshLambertMaterial({ color: 0x81c784 }));
                m.position.set(x, 3, z); scene.add(m); hub.meshes.push(m);
            }
            let half = HUB.plazaHalf;
            wall(0, -half, half * 2, 2); wall(0, half, half * 2, 2); wall(-half, 0, 2, half * 2); wall(half, 0, 2, half * 2);

            // 公告板：走近了能直接看更新公告，顺便让广场不那么空——之前除了跑酷/路人
            // 什么装饰都没有，站在原地看四周全是空地。
            let boardCv = document.createElement('canvas'); boardCv.width = 512; boardCv.height = 256;
            let bctx = boardCv.getContext('2d');
            bctx.fillStyle = '#59483d'; bctx.fillRect(0, 0, 512, 256);
            bctx.fillStyle = '#a47e58'; bctx.fillRect(6, 6, 500, 244);
            bctx.fillStyle = '#354e51'; bctx.fillRect(16, 16, 480, 224);
            bctx.fillStyle = '#d6bc89'; bctx.fillRect(28, 29, 456, 198);
            const parchment = bctx.createLinearGradient(0, 29, 0, 227);
            parchment.addColorStop(0, '#fff6dc'); parchment.addColorStop(1, '#e6d8af');
            bctx.fillStyle = parchment; bctx.fillRect(32, 33, 448, 190);
            bctx.strokeStyle = '#ad8c5f'; bctx.lineWidth = 3;
            bctx.beginPath(); bctx.moveTo(92, 186); bctx.lineTo(420, 186); bctx.stroke();
            [44, 468].forEach(function (x) {
                [45, 210].forEach(function (y) { bctx.fillStyle = '#b28751'; bctx.beginPath(); bctx.arc(x, y, 4.5, 0, Math.PI * 2); bctx.fill(); });
            });
            bctx.fillStyle = '#34494a'; bctx.font = 'bold 82px "Microsoft YaHei", sans-serif';
            bctx.textAlign = 'center'; bctx.textBaseline = 'middle'; bctx.fillText('公告板', 256, 122);
            let boardTex = new THREE.CanvasTexture(boardCv);
            // 放在广场正中间、出生点正前方——一进大厅抬头就能看见，不用到处找。
            // 只用正面（去掉 DoubleSide）：之前背面也贴着同一张贴图，绕到背后看字是镜像反的。
            HUB.board = { x: 0, z: -30 };
            // 板子有厚度（16×8×0.5），只有正面贴字，其它面是木头色；杆子在板子背后，顶端只到板子中间，从哪边看都不穿模
            let woodMat = new THREE.MeshLambertMaterial({ color: 0x8d6e63 });
            let board = new THREE.Mesh(boxTwoMats(new THREE.BoxGeometry(16, 8, 0.5), 4), [woodMat, new THREE.MeshBasicMaterial({ map: boardTex })]);
            board.position.set(HUB.board.x, 13, HUB.board.z); scene.add(board); hub.meshes.push(board);
            let post = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 13, 8), woodMat);
            post.position.set(HUB.board.x, 6.5, HUB.board.z - 0.25 - 1.2); scene.add(post); hub.meshes.push(post);
        }
        // 路人名字要像真玩家会取的 ID，不是"路人猫盾A"这种一看就是机器人的占位名；
        // 同时尽量挑生僻/少见的组合，避免正好跟真玩家自己取的昵称撞名。
        const HUB_BOT_NAMES = ['小鱼干', '摸鱼冠军', '深夜猫盾', '打工猫', '半糖去冰', '橘子汽水',
            '一只咸鱼', '桃子罐头', '奶茶不加糖', '晚风', '路过的猫', '装睡大师', '柠檬味的风', '今天也很困',
            '第九颗纽扣', '会漏电的猫', '过期薯片', '拖鞋去哪了', '猫盾守夜人', '芝士味叹气',
            '掉线的云', '第三只手套', '硬币的反面', '发霉的勇气', '倒着走的钟', '半只耳朵',
            '不想改名的猫', '塑料袋在飞', '错位的拼图', '偷懒的齿轮', '融化的雪糕棍', '生锈的闹钟'];
        // 路人颜色池——之前全员统一灰色（0xb0bec5），一群路人挤在一起完全分不清谁是谁，
        // 远处看就是一片灰扑扑的东西。换成从这个色板里随机挑，一眼能看出是好几个人。
        const HUB_WANDER_COLORS = [0xef9a9a, 0x90caf9, 0xa5d6a7, 0xffe082, 0xce93d8, 0xffab91, 0x80cbc4, 0xf48fb1, 0xbcaaa4, 0x9fa8da];
        const HUB_SPAWN_CLEAR = 70;
        function hubSpawnWanderers() {
            let pool = HUB_BOT_NAMES.slice();
            for (let i = 0; i < HUB.wanderCount; i++) {
                let idx = Math.floor(Math.random() * pool.length);
                let name = pool.length ? pool.splice(idx, 1)[0] : ('路人' + (i + 1));
                if (i === 0 && Math.random() < 1 / 7) name = '六七';
                let col = HUB_WANDER_COLORS[Math.floor(Math.random() * HUB_WANDER_COLORS.length)];
                let mesh = raceMakeBody(aiSkinColor(col), 0, true, aiRandomAcc(), aiRandomFace());
                // 真人头顶有名字，路人却没有——一群猫盾凑一起，光看身体颜色根本分不出
                // 谁是真人朋友、谁是凑数的路人，得靠头顶名字才能看清爽。
                let label = nightMakeLabel(name, col, false, aiRandomTitle());
                label.position.y = 13.5; mesh.add(label);
                scene.add(mesh);
                // U3：别生在玩家出生点（0, 20）附近，不然一进大厅整屏被一只路人挡住
                let x, z;
                do { x = (Math.random() - 0.5) * HUB.plazaHalf; z = (Math.random() - 0.5) * HUB.plazaHalf; } while (Math.hypot(x, z - 20) < HUB_SPAWN_CLEAR || (typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(x, z, true)));
                hub.wanderers.push({
                    name: name, isAI: true, mesh: mesh,
                    p: new THREE.Vector3(x, 0, z), faceDir: { x: 0, z: 1 }, animT: 0,
                    target: null, idleT: Math.random() * 2
                });
            }
        }
        function hubWandererTick(a, dt) {
            if (typeof bugNookPart === 'function' && bugNookPart(a.p.x, a.p.z)) {   // 在彩蛋墙圈、小房子、软垫围栏里面：路人不进去，在里面的挪到最近的外面
                for (let r = 2; r <= 60; r += 2) for (let k = 0; k < 16; k++) {
                    let an = k / 16 * 6.283, x = a.p.x + Math.cos(an) * r, z = a.p.z + Math.sin(an) * r;
                    if (!bugNookPart(x, z) && !eggsHouseBlocks(x, z, true) && !hubInHill(x, 0, z)) { a.p.x = x; a.p.z = z; a.target = null; a.idleT = 0.2; return; }
                }
            }
            if (typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(a.p.x, a.p.z, true)) {   // 卡在房子墙里或门框：往外一圈圈找能站的地方脱困
                for (let r = 2; r <= 40; r += 2) for (let k = 0; k < 16; k++) {
                    let an = k / 16 * 6.283, x = a.p.x + Math.cos(an) * r, z = a.p.z + Math.sin(an) * r;
                    if (!eggsHouseBlocks(x, z, true) && !hubInHill(x, 0, z)) { a.p.x = x; a.p.z = z; a.target = null; a.idleT = 0.2; return; }
                }
            }
            if (a.idleT > 0) { a.idleT -= dt; return; }
            if (!a.target || Math.hypot(a.target.x - a.p.x, a.target.z - a.p.z) < 2) {
                for (let k = 0; k < 6; k++) { a.target = { x: (Math.random() - 0.5) * HUB.plazaHalf, z: (Math.random() - 0.5) * HUB.plazaHalf }; if (!(typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(a.target.x, a.target.z, true))) break; }
                if (Math.random() < 0.3) { a.idleT = 1 + Math.random() * 2; return; }
            }
            let dx = a.target.x - a.p.x, dz = a.target.z - a.p.z, n = Math.hypot(dx, dz) || 1;
            let hb = typeof eggsHouseBlocks === 'function' ? eggsHouseBlocks : null, nx2 = a.p.x + dx / n * HUB.moveSpeed * 0.5 * dt, nz2 = a.p.z + dz / n * HUB.moveSpeed * 0.5 * dt;
            if (hb && hb(nx2, nz2, true)) { a.target = null; a.idleT = 0.3; return; }
            if (typeof bugNookPart === 'function' && bugNookPart(nx2, nz2)) { a.target = null; a.idleT = 0.3; return; }
            a.p.x = nx2; a.p.z = nz2;
            a.faceDir = { x: dx / n, z: dz / n };
        }
        const HUB_PLAT_PAD = 2.6, HUB_PLAT_LEDGE = 1.6;   // 台子侧墙宽度（盖住猫盾半个身子）和托上台面的高度
        function hubGroundYAt(x, z, curY) {
            // curY 是这一帧之前的高度：平台只有在「玩家已经在它表面高度附近或更高」时才
            // 算脚下的地——不然贴着台阶下方走过去，x/z 一进台阶范围就会被直接吸到台阶顶上，
            // 变成不用跳、走两步就瞬移上去。台阶更高的时候只当墙看待，不当地面。
            let best = 0;
            for (let i = 0; i < hub.platforms.length; i++) {
                let p = hub.platforms[i];
                if (p.solid === false) continue;   // 塌掉的销毁平台暂时不算地面，直接踩空
                if (Math.abs(x - p.x) < p.half && Math.abs(z - p.z) < p.half && p.y <= curY + 0.6 && p.y > best) best = p.y;
            }
            return best;
        }
        function hubPlayerMove(dt) {
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; dir.normalize();
            let side = new THREE.Vector3(-dir.z, 0, dir.x);
            let fwd = 0, strafe = 0;
            if (keys['w']) fwd += 1; if (keys['s']) fwd -= 1;
            if (keys['a']) strafe -= 1; if (keys['d']) strafe += 1;
            if (fwd === 0 && strafe === 0) { fwd = -tMove.y; strafe = tMove.x; }

            let prevY = hub.p.y;
            // 起跳判定要用「移动前」的脚下位置：不然贴着台阶边缘按跳的时候，
            // 这一帧正好走出台阶范围、地面高度瞬间归零，会被当成已经悬空、跳跃失败——
            // 变成边缘按跳没反应，得往回退一步才跳得动，助跑跳完全跳不起来。
            let curGroundY = hubGroundYAt(hub.p.x, hub.p.z, hub.p.y);
            let onGround = hub.p.y <= curGroundY + 0.5;
            hub.gt = (hub.gt || 0) + dt * 1000;   // 跳跃缓冲和土狼时间按游戏里走过的时间算，不按真实时间：帧很慢时一帧就超过 180 毫秒，真实时间会让缓冲提前过期
            let now = hub.gt;
            if (onGround) hub.lastGroundedAt = now;
            if (keys[' '] || touchBtn.jump) hub.lastJumpPressAt = now;
            keys[' '] = false; touchBtn.jump = false;
            // 土狼时间 + 跳跃缓冲：不用卡着刚好落地/离台那一帧按空格才跳得起来——
            // 边缘掉落后 120ms 内、或提前按了跳跃键 150ms 内落地，都算数，手感才不涩。
            let canJump = (now - (hub.lastGroundedAt || -9999) <= 180) && (hub.vy || 0) <= 0;
            let wantsJump = (now - (hub.lastJumpPressAt || -9999)) <= 180;
            // 弹弹鞋走路会自己一蹦一蹦，人几乎一直在半空：这时按跳要马上算一次起跳（把自动蹦升级成整跳），不能等落地，更不能被自动蹦吃掉
            let shoeHopJump = !canJump && wantsJump && hub.props && hub.props.eq === 'shoes' && hub.props.autoHop && !hub.bounce && !hub.tele;
            if (shoeHopJump) { hub.props.autoHop = false; canJump = true; }
            if (canJump && wantsJump) {
                if (hub.props) hub.props.autoHop = false;
                hub.vy = HUB.jumpV * (typeof propJumpMul === 'function' ? propJumpMul() : 1); if (typeof eggsJumpCount === 'function') eggsJumpCount();
                hub.lastJumpPressAt = -9999; hub.lastGroundedAt = -9999;
            }

            let newX = hub.p.x, newZ = hub.p.z;
            if (fwd || strafe) {
                let mx = dir.x * fwd + side.x * strafe, mz = dir.z * fwd + side.z * strafe, n = Math.hypot(mx, mz) || 1;
                newX = hub.p.x + mx / n * HUB.moveSpeed * propSpeedMul() * dt; newZ = hub.p.z + mz / n * HUB.moveSpeed * propSpeedMul() * dt;
                hub.faceDir = { x: mx / n, z: mz / n };
            }
            // 台子侧面要当墙挡住，不然朝台子横着走/半空中蹭到侧面会直接穿模过去——
            // 只在人确实比台面矮一截时才挡（不是正要落到台子上那一下，留点余量避免误挡）。
            // pad 得盖过猫盾模型自己的半宽（身体+耳朵大概 3~3.5 个单位），不然挡住的只是
            // 中心点还没碰到边，但耳朵/身体的网格已经先一步露在台子里面，看着照样像穿模。
            // 台子实体厚度是 2（从 p.y-2 到 p.y），之前 1.2 的余量比实体还厚，等于台子
            // 上半截完全没挡——第二块台阶最先撞上这个（往上跳的落点正好卡在那段空当里），
            // 贴着边一走就直接穿过去了。缩到 0.3，落地那一帧还是留得住，实体范围不再重叠。
            // 之前只查"这一帧的目的地"这一个点，横着快速斜穿台子边角的时候，起点和终点
            // 可能都不在台子的判定框里，但中间那段路其实是穿过去的——沿着这段位移多采
            // 几个点一起查，不会再从边角"抄近道"穿过去。
            // 台子侧面：一圈 HUB_PLAT_PAD 宽的墙，只挡比台面矮的人。贴着边斜着走能顺着滑（只动 x 或只动 z）；
            // 脚离台面不到 HUB_PLAT_LEDGE 的（跳起来蹭到边）直接托上台面，不会卡在半空动不了
            let blockedBySide = false, platHit = function (sx, sz) {
                for (let i = 0; i < hub.platforms.length; i++) {
                    let p = hub.platforms[i];
                    if (p.solid === false) continue;   // 塌掉的销毁平台没有实体，不挡人
                    if (Math.abs(sx - p.x) < p.half + HUB_PLAT_PAD && Math.abs(sz - p.z) < p.half + HUB_PLAT_PAD && prevY < p.y - 0.2 && prevY > p.y - 7) return p;
                }
                return null;
            };
            for (let s = 1; s <= 4 && !blockedBySide; s++) {
                let t = s / 4, hp = platHit(hub.p.x + (newX - hub.p.x) * t, hub.p.z + (newZ - hub.p.z) * t);
                if (!hp) continue;
                if (prevY > hp.y - HUB_PLAT_LEDGE) { hub.p.y = prevY = hp.y; hub.vy = Math.max(0, hub.vy || 0) * 0.3; break; }   // 托上去
                if (!platHit(newX, hub.p.z)) newZ = hub.p.z; else if (!platHit(hub.p.x, newZ)) newX = hub.p.x; else blockedBySide = true;
                break;
            }
            // 山当墙：走进山里的那一步不走；贴着山边能顺着滑（只动 x 或只动 z）
            if (!blockedBySide && hubInHill(newX, prevY, newZ)) {
                if (!hubInHill(newX, prevY, hub.p.z)) newZ = hub.p.z; else if (!hubInHill(hub.p.x, prevY, newZ)) newX = hub.p.x; else { newX = hub.p.x; newZ = hub.p.z; }
            }
            if (!blockedBySide && typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(newX, newZ)) {
                if (!eggsHouseBlocks(newX, hub.p.z)) newZ = hub.p.z; else if (!eggsHouseBlocks(hub.p.x, newZ)) newX = hub.p.x; else { newX = hub.p.x; newZ = hub.p.z; }
            }
            if (!blockedBySide && typeof bugNookWalkBlocks === 'function' && bugNookWalkBlocks(newX, newZ, hub.p.x, hub.p.z)) { newX = hub.p.x; newZ = hub.p.z; }
            if (!blockedBySide) { hub.p.x = newX; hub.p.z = newZ; }
            let half = HUB.plazaHalf - 2;
            hub.p.x = Math.max(-half, Math.min(half, hub.p.x));
            hub.p.z = Math.max(-half, Math.min(half, hub.p.z));
            hubPushOutOfHills(hub.p);   // 山不能穿
            hub.vy = (hub.vy || 0) - HUB.gravity * dt;
            hub.p.y += hub.vy * dt;
            // 落地判定要用「这一帧移动前」的高度来筛台子：不然摔得快、一帧就掉穿了整块台子时，
            // 用摔完之后的新高度去筛，会发现台子早就在头顶上方而判定不算地面，直接穿模摔穿过去。
            let groundY = hubGroundYAt(hub.p.x, hub.p.z, prevY);
            if (hub.p.y < groundY) { hub.p.y = groundY; hub.vy = 0; }
            if (hub.p.y < -10) { hub.p.set(0, 0, 0); hub.vy = 0; }   // 掉下去了，回广场中心重来
            hubParkourCheck();
        }
        // 跑酷通关奖励：踩上最后一块（金色）台阶就算通关，一次大厅会话只给一次——
        // 不然贴着最后一块台阶反复上下跳，几秒钟就能刷无限猫盾币。
        function hubParkourCheck() {
            let top = hub.platforms[hub.platforms.length - 1];
            if (!top) return;
            let now = performance.now();
            // 防刷钱（作者 12-28）：到顶以后必须下来碰到地才算重新开始，在顶上跳来跳去、传送回起点都不算；两次奖励至少隔 40 秒。
            // 真人和 AI 一样：这个只管自己，大厅里路人 AI 不跑酷。
            if (hub.vy === 0 && hub.p.y < 1) hub.parkourArmed = true;
            // vy===0 是刚落地那一帧的信号（hubPlayerMove 贴地会把它归零）——只在真正
            // 站稳的时候才算数，不然跳跃弧线正好掠过顶台高度那一下也会被误判成通关。
            if (hub.vy === 0 && Math.abs(hub.p.x - top.x) < top.half && Math.abs(hub.p.z - top.z) < top.half && Math.abs(hub.p.y - top.y) < 0.5) {
                if (hub.parkourArmed) {
                    hub.parkourArmed = false; hub.parkourDone = true;
                    if (now - (hub.parkourAt || -1e9) >= 40000) {
                        hub.parkourAt = now; coinsAdd('hub', 5);
                        blazeFlash('跑酷通关！+5 猫盾币' + '，按 ' + String(keyOf('hub', 'parkHome') || 't').toUpperCase() + ' 回起点再跑');
                    } else blazeFlash('通关了，奖励要隔一会儿才能再拿');
                }
                // 不再瞬移回起点：留在顶上，能从最高处往下跳，下不来按复位键或者回起点键
            }
            let b = document.getElementById('hub-park-home-btn');
            if (hub.parkourDone && !hub.parkourArmed) {
                if (!b) {
                    b = document.createElement('button'); b.id = 'hub-park-home-btn'; b.type = 'button';
                    b.style.cssText = 'padding:8px 12px; border:2px solid #fff; border-radius:18px; background:#ef6c00; color:#fff; font:bold 14px system-ui,sans-serif; box-shadow:0 2px 6px rgba(0,0,0,.35); cursor:pointer;';
                    b.innerText = '回起点 ' + String(keyOf('hub', 'parkHome') || 't').toUpperCase();
                    b.onclick = function () { hubParkHome(); };
                    document.body.appendChild(b);
                }
            } else if (b) b.remove();
        }
        // 到顶以后一键回跑酷起点：算碰了地，可以再跑一次
        function hubParkHome() {
            if (!hub || !hub.parkourDone || hub.parkourArmed) return false;
            hub.p.set(HUB_PK_START.x, 0, HUB_PK_START.z + 16); hub.vy = 0; hub.knock = null; hub.bounce = null; hub.tele = null;
            hub.parkourArmed = true;
            let b = document.getElementById('hub-park-home-btn'); if (b) b.remove();
            try { sfxPlay([500, 700, 900], 0.12, 0.06, 'triangle'); blazeFlash('回到起点了，再跑一次'); } catch (e) { }
            return true;
        }
        keyRegister('hub', 'parkHome', 't', '回跑酷起点', function (e) { if (hub && hubParkHome() && e && e.preventDefault) e.preventDefault(); });
        function hubCameraPos() {
            let dir = chaseCamDir();
            let back = 24, up = 9;
            // 锚点是人物头顶上方那一点，镜头从锚点沿完整 3D 朝向（含俯仰）退开 back——
            // 这样不管抬头低头，人物都精确落在锚点上，也就是屏幕正中间。
            // up 原来是 16，锚点比头顶还高出不少，导致整个人（尤其是腰部配饰）落在屏幕
            // 偏下的位置，正好被大厅底部那条"组队/联机/好友/麦克风/聊天"的白条盖住。
            // 收到 9（65°视场角、back=24 算下来大约把人往上提了一块屏幕高度的两成左右），
            // 人物在屏幕里的位置会明显往上移，给底部留出净空。
            let ax = hub.p.x, ay = hub.p.y + up, az = hub.p.z;
            // 跑酷台子挡镜头：贴着台子站的时候，镜头吊在身后可能正好落在台子实体里面
            // （一片贴脸的灰色）——跟 cake/jail 那套一样，沿"人→镜头"这条线探几步，
            // 撞进台子范围就把距离收短，退到台子外面。
            // 只在水平朝向分量够大的时候才探——接近抬头/低头 90° 时水平分量趋近 0，
            // cx/cz 会几乎等于人物自己的位置，这时候人正好站在自己脚下这块台子上，
            // 会被误判成"撞到前面的台子"，把镜头一路收到贴脸（看到的就是角色模型内部
            // 那圈白色描边）。这时候镜头是几乎垂直摆动，本来就不会横向撞穿台子，不用探。
            if (Math.hypot(dir.x, dir.z) > 0.3) {
                for (let i = 0; i < 6; i++) {
                    let cx = ax - dir.x * back, cz = az - dir.z * back, cy = ay - dir.y * back;
                    let hit = hub.platforms.some(function (p) {
                        return p.solid !== false && Math.abs(cx - p.x) < p.half && Math.abs(cz - p.z) < p.half && cy < p.y && cy > p.y - 6;
                    });
                    if (!hit) break;
                    back *= 0.7;
                }
            }
            // 镜头也不能退进山里（站在山脚边往山那边看，镜头会落进山体）：沿"人→镜头"这条线往回收，直到出了山
            for (let i = 0; i < 12 && back > 2 && hubInHill(ax - dir.x * back, Math.max(0, ay - dir.y * back), az - dir.z * back); i++) back *= 0.8;
            return { x: ax - dir.x * back, y: ay - dir.y * back, z: az - dir.z * back };
        }
        // 挡在镜头和你之间的别人的角色变半透明，留着轮廓和名字（作者 12-28）。自己的角色不变透明。
        function hubFadeBlockers(cam, dt) {
            let ax = cam.x, ay = cam.y, az = cam.z, bx = hub.p.x, by = hub.p.y + 5, bz = hub.p.z;
            let vx = bx - ax, vy = by - ay, vz = bz - az, vl = vx * vx + vy * vy + vz * vz || 1;
            let list = hub.wanderers.concat(Object.keys(hub.realPlayers).map(function (id) { return hub.realPlayers[id]; }));
            list.forEach(function (w) {
                let m = w.mesh || w.body; if (!m || (!m.visible && (w.fadeA === undefined || w.fadeA === 1))) return;
                let px = w.p.x, py = (w.p.y || 0) + 5, pz = w.p.z, t = ((px - ax) * vx + (py - ay) * vy + (pz - az) * vz) / vl;
                let want = 1;
                if (t > 0.02 && t < 0.98) {
                    let cx = ax + vx * t - px, cy = ay + vy * t - py, cz = az + vz * t - pz;
                    if (Math.sqrt(cx * cx + cy * cy + cz * cz) < 5.5) want = 0.3;
                }
                let cur = w.fadeA === undefined ? 1 : w.fadeA;
                if (cur === 1 && want === 1) return;
                cur += (want - cur) * Math.min(1, (dt || 0.016) * 10); if (Math.abs(cur - want) < 0.02) cur = want;
                w.fadeA = cur;
                if (!w.fadeMats) { w.fadeMats = []; m.traverse(function (o) { if (o.isMesh && o.material && !o.isSprite) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (mt) { if (w.fadeMats.indexOf(mt) < 0 && !(mt.userData && mt.userData.noFade)) w.fadeMats.push(mt); }); } }); w.fadeBase = w.fadeMats.map(function (mt) { return [mt.transparent, mt.opacity]; }); }
                w.fadeMats.forEach(function (mt, i) { let b = w.fadeBase[i]; if (cur >= 1) { mt.transparent = b[0]; mt.opacity = b[1]; } else { mt.transparent = true; mt.opacity = b[1] * cur; } mt.needsUpdate = false; });
            });
        }
        function hubProximityTick() {
            let nearest = null, bestD = HUB.proximityRange;
            hub.wanderers.concat(Object.keys(hub.realPlayers).map(function (id) { return hub.realPlayers[id]; })).forEach(function (w) {
                let d = Math.hypot(w.p.x - hub.p.x, w.p.z - hub.p.z);
                if (d < bestD) { bestD = d; nearest = w; }
            });
            hub.nearby = nearest;
            let el = document.getElementById('hub-prompt');
            if (!el) return;
            if (nearest) {
                el.style.display = 'flex';
                // 真人走正式组队（lobbyParty，对方要真的同意），AI 路人还是原来那套哄一下的假流程
                let already = nearest.isAI ? (hub.party.indexOf(nearest.name) >= 0) : (lobbyParty.indexOf(nearest.name) >= 0);
                document.getElementById('hub-prompt-name').innerText = nearest.name + (already ? ' · 已组队' : '');
                document.getElementById('hub-prompt-friend').style.display = nearest.isAI ? 'none' : '';
                let teamBtn = document.getElementById('hub-prompt-team');
                teamBtn.style.display = already ? 'none' : '';
                teamBtn.disabled = !!nearest.teamPending;
                teamBtn.innerText = nearest.teamPending ? '等待同意…' : '组队';
            } else {
                el.style.display = 'none';
            }
            let boardEl = document.getElementById('hub-board-prompt');
            if (boardEl && HUB.board) {
                let bd = Math.hypot(HUB.board.x - hub.p.x, HUB.board.z - hub.p.z);
                boardEl.style.display = bd < HUB.proximityRange ? 'block' : 'none';
            }
        }
        // 组队现在要「对方同意」才算数：点一下是发邀请，AI 会有个短暂的"考虑"延迟再答复，
        // 不是点了就秒进队伍——大概率会同意，小概率说自己在忙（更像真实的组队交互）。
        function hubTeamUp() {
            if (!hub || !hub.nearby) return;
            let w = hub.nearby;
            if (!w.isAI) {
                // 真人：走正式组队邀请（跟大厅下方"组队"面板是同一套 lobbyParty，
                // 对方要真的点同意——碰到的是真朋友，不该用假路人那套随机答复哄你）
                teamInvite(w.name);
                return;
            }
            if (hub.party.indexOf(w.name) >= 0) { blazeFlash(w.name + ' 已经在队伍里了'); return; }
            if (hub.party.length >= 3) { blazeFlash('队伍已经满了，最多 3 人'); return; }
            if (w.teamPending) return;
            w.teamPending = true;
            hubProximityTick();
            blazeFlash('已经向 ' + w.name + ' 发出组队邀请，等 TA 同意…');
            setTimeout(function () {
                w.teamPending = false;
                if (!hub) return;
                let accept = Math.random() < 0.8;
                if (accept) {
                    hub.party.push(w.name);
                    blazeFlash(w.name + ' 同意组队了！');
                } else {
                    blazeFlash(w.name + ' 说自己在忙，拒绝了组队邀请');
                }
                hubProximityTick();
            }, 900 + Math.random() * 600);
        }
        function hubViewShelf() {
            if (!hub || !hub.nearby) return;
            if (hub.nearby.isAI) shelfVisitAi(hub.nearby.name); else shelfVisit(hub.nearby.name);
        }
        function hubAddFriend() {
            if (!hub || !hub.nearby || hub.nearby.isAI) return;
            friendAdd(hub.nearby.name);
        }
        function hubHud() {
            // E4：在线人数只算真人（roomOnlineCount），跟状态栏同一个数；大厅路人是本地凑热闹的，不算（作者的决定）
            document.getElementById('blaze-score').innerText = '在线 ' + roomOnlineCount() + ' 人';
            let team = lobbyParty.concat(hub.party);
            document.getElementById('blaze-round').innerText = '队伍：' +
                (team.length ? team.map(dispNameText).join('、') : '还没组队') +
                (nightAwayActive() ? '　· 队友还在猫盾追逃里，等他们打完' : '');
        }
        // ── 大厅广场联机：跟房间里其他真人互相广播位置，不经过房主转发。
        // 频率比正式对局低一些（8Hz）——大厅是常驻空间，没必要那么密。
        function hubNetTick(dt) {
            if (!hub || !peerWant) return;
            hub.netSelfT = (hub.netSelfT || 0) + dt;
            if (hub.netSelfT < 1 / 8) return;
            hub.netSelfT = 0;
            bc.postMessage({
                type: 'HUB_ME', target: '*', sender: gState.id,
                x: Math.round(hub.p.x), y: +hub.p.y.toFixed(1), z: Math.round(hub.p.z),
                fx: +hub.faceDir.x.toFixed(2), fz: +hub.faceDir.z.toFixed(2), hid: (typeof bugHidden === 'function' && bugHidden()) ? 1 : 0,
                gl: (typeof catPowerNetFields === 'function' ? catPowerNetFields() : null) || undefined
            });
        }
        // C7：房间里重名的情况变了，大厅里别的真人头顶的名字重画一遍
        function hubRelabel() {
            if (!hub) return;
            Object.keys(hub.realPlayers).forEach(function (id) {
                let w = hub.realPlayers[id]; if (!w.label) return;
                w.mesh.remove(w.label);
                if (w.label.material) { if (w.label.material.map) w.label.material.map.dispose(); w.label.material.dispose(); }
                w.label = nightMakeLabel(id, 0xff8a65, false, peerTitleOf(id));
                w.label.position.y = 13.5; w.mesh.add(w.label);
            });
        }
        const HUB_REAL_STALE = 6000;   // 这么久没收到更新就当对方离开大厅了
        function hubOnMe(m) {
            if (!hub || !m.sender || m.sender === gState.id) return;
            let w = hub.realPlayers[m.sender];
            if (!w) {
                let mesh = raceMakeBody(0xff8a65, 0, true, peerAccOf(m.sender), peerFaceOf(m.sender));
                let label = nightMakeLabel(m.sender, 0xff8a65, false, peerTitleOf(m.sender));
                label.position.y = 13.5; mesh.add(label);
                scene.add(mesh);
                w = hub.realPlayers[m.sender] = {
                    name: m.sender, isAI: false, mesh: mesh, label: label,
                    p: new THREE.Vector3(m.x, m.y || 0, m.z), target: null,
                    faceDir: { x: m.fx || 0, z: m.fz || 1 }, animT: 0, spd: 0
                };
            }
            if (typeof catPowerOnPeer === 'function') catPowerOnPeer(m.sender, m.gl);
            if (!!w.hid !== !!m.hid) w.p.set(m.x, m.y || 0, m.z);   // 钻进隐藏房间、出来：不从半个广场滑过去，直接到位
            w.hid = !!m.hid;
            w.target = { x: m.x, y: m.y || 0, z: m.z };
            if (m.fx !== undefined) w.faceDir = { x: m.fx, z: m.fz };
            w.lastSeen = performance.now();
        }
        // 移动平台：沿一根轴做正弦来回摆动，数据(p.x/p.z)和网格位置一起动——碰撞判定
        // 直接读 p.x/p.z，动了就是动了，不用额外同步。
        // 销毁平台：人站上去攒够时间会先抖一下再塌掉（solid=false，判定/落地都跳过它），
        // 塌一段时间后自动长回来，不是永久消失。
        function hubPlatformsTick(dt) {
            hub.clock = (hub.clock || 0) + dt;
            let now = performance.now();
            hub.platforms.forEach(function (p) {
                if (p.mover) {
                    let off = Math.sin(hub.clock * p.mover.speed + p.mover.phase) * p.mover.range;
                    if (p.mover.axis === 'x') p.x = p.mover.base + off; else p.z = p.mover.base + off;
                    p.mesh.position.x = p.x; p.mesh.position.z = p.z;
                }
                if (p.crumble) {
                    if (p.crumble.gone) {
                        if (now >= p.crumble.respawnAt) { p.crumble.gone = false; p.solid = true; p.mesh.visible = true; p.crumble.standT = 0; }
                        return;
                    }
                    let standing = Math.abs(hub.p.x - p.x) < p.half && Math.abs(hub.p.z - p.z) < p.half && Math.abs(hub.p.y - p.y) < 0.6;
                    p.crumble.standT = standing ? p.crumble.standT + dt : 0;
                    if (p.crumble.standT > 1.2) {
                        p.crumble.gone = true; p.solid = false; p.mesh.visible = false;
                        p.crumble.respawnAt = now + 3000;
                    } else if (p.crumble.standT > 0.8) {
                        p.mesh.position.y = p.meshBaseY + Math.sin(now * 0.05) * 0.3;
                    } else {
                        p.mesh.position.y = p.meshBaseY;
                    }
                }
            });
        }
        // ── L2 大厅减负 ──
        // 1) 不动的装饰按颜色合并成一个网格（墙、台阶），少几十次绘制
        function hubMergeMeshes(list) {
            let pos = [], nor = [], uv = [], col = [], idx = [], base = 0;
            list.forEach(function (m) {
                m.updateMatrix();
                let g = m.geometry.clone(); g.applyMatrix4(m.matrix);
                let p = g.attributes.position.array, n = g.attributes.normal.array, u = g.attributes.uv ? g.attributes.uv.array : null;
                for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
                if (u) for (let i = 0; i < u.length; i++) uv.push(u[i]);
                let colors = g.attributes.color;
                if (colors) for (let i = 0; i < colors.array.length; i++) col.push(colors.array[i]);
                let ix = g.index ? g.index.array : null;
                if (ix) for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base);
                else for (let i = 0; i < p.length / 3; i++) idx.push(i + base);
                base += p.length / 3; g.dispose();
            });
            let geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
            geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nor), 3));
            if (uv.length) geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
            if (col.length) geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
            geo.setIndex(new THREE.BufferAttribute(base > 65535 ? new Uint32Array(idx) : new Uint16Array(idx), 1));
            return new THREE.Mesh(geo, list[0].material);
        }
        function hubMergeStatic() {
            let moving = {};
            hub.platforms.forEach(function (p) { if (p.mover || p.crumble) moving[p.mesh.uuid] = 1; });   // 会动、会塌的不合并
            let groups = {};
            hub.meshes.forEach(function (m) {
                if (!m.geometry || (m.geometry.type !== 'BoxGeometry' && !m.userData.hubStatic) || Array.isArray(m.material) || m.material.map || moving[m.uuid]) return;
                let k = (m.material.vertexColors ? 'vertex-' : '') + m.material.color.getHex(); (groups[k] = groups[k] || []).push(m);
            });
            Object.keys(groups).forEach(function (k) {
                let list = groups[k]; if (list.length < 2) return;
                let merged = hubMergeMeshes(list);
                list.forEach(function (m) { hub.meshes.splice(hub.meshes.indexOf(m), 1); m.parent && m.parent.remove(m); });
                scene.add(merged); hub.meshes.push(merged);
            });
        }
        // 2) 远处的路人用带耳朵的轻量轮廓一次画完；近处和真人还是完整的猫盾
        const HUB_LOD_NEAR = 60;
        const HUB_FULL_MAX = 1;
        let hubLodDummy = null;
        // 路人身上十几块网格按材质合并：每个路人从十几次绘制变成几次。路人不做肢体动画，合并后外观不变
        function hubBakeWanderer(w) {
            let root = w.mesh; root.updateMatrixWorld(true);
            let inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), groups = new Map(), olds = [];
            root.traverse(function (o) {
                if (!o.isMesh || !o.geometry || !o.geometry.attributes.position || Array.isArray(o.material) || o.isInstancedMesh || o.isSprite) return;
                let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
                g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
                let mat = o.material;
                if (!groups.has(mat)) groups.set(mat, []);
                groups.get(mat).push(g); olds.push(o);
            });
            let baked = new THREE.Group();
            groups.forEach(function (list, mat) {
                let n = 0; list.forEach(function (g) { n += g.attributes.position.count; });
                let hasUv = list.every(function (g) { return !!g.attributes.uv; }), hasCol = list.every(function (g) { return !!g.attributes.color; });
                let pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = hasUv ? new Float32Array(n * 2) : null, col = hasCol ? new Float32Array(n * 3) : null, k = 0;
                list.forEach(function (g) {
                    let c = g.attributes.position.count; pos.set(g.attributes.position.array, k * 3);
                    if (g.attributes.normal) nor.set(g.attributes.normal.array, k * 3);
                    if (hasUv) uv.set(g.attributes.uv.array, k * 2);
                    if (hasCol) col.set(g.attributes.color.array, k * 3);
                    k += c; g.dispose();
                });
                let geo = new THREE.BufferGeometry();
                geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
                if (hasUv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); if (hasCol) geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
                let m = new THREE.Mesh(geo, mat); baked.add(m);
            });
            olds.forEach(function (o) { o.visible = false; });
            root.add(baked); w.baked = baked;
        }
        function hubLodSetup() {
            const silhouette = hubMergeParts([
                { geo: new THREE.CylinderGeometry(3.05, 3.22, 10.8, 8), x: 0, y: 5.4, z: 0, sz: 0.70, color: 0xffffff },
                { geo: new THREE.ConeGeometry(1.36, 3.2, 4), x: -1.38, y: 11.1, z: 0, color: 0xffffff },
                { geo: new THREE.ConeGeometry(1.36, 3.2, 4), x: 1.38, y: 11.1, z: 0, color: 0xffffff }
            ]);
            hub.far = new THREE.InstancedMesh(silhouette, new THREE.MeshLambertMaterial({ vertexColors: true }), HUB.wanderCount + 4);
            hub.far.frustumCulled = false; scene.add(hub.far);
            // 实例颜色要在第一次画之前就建好：着色器按"有没有实例颜色"编译，第一帧一个都没有的话后面设的颜色全不生效，远处的人就成了黑块
            let white = new THREE.Color(0xffffff); for (let i = 0; i < hub.far.instanceMatrix.count; i++) hub.far.setColorAt(i, white);
            hub.far.count = 0;
            hub.wanderers.forEach(function (w) { try { hubBakeWanderer(w); } catch (e) { } });
            hub.wanderers.forEach(function (w) { let b = w.mesh.children[0]; w.col = b && b.material ? b.material.color.clone() : new THREE.Color(0xb0bec5); });
        }
        function hubLodTick() {
            if (!hub.far) return;
            if (!hubLodDummy) hubLodDummy = new THREE.Object3D();
            let n = 0, near2 = HUB_LOD_NEAR * HUB_LOD_NEAR;
            // 最坏情况也要压住绘制数：只有离得最近的 HUB_FULL_MAX 个路人画全身，其余不管多近都用远处的剪影
            let order = hub.wanderers.map(function (w) { let dx = w.p.x - hub.p.x, dz = w.p.z - hub.p.z; w.d2 = dx * dx + dz * dz; return w; }).sort(function (a, b) { return a.d2 - b.d2; });
            order.forEach(function (w, rank) { w.rank = rank; });
            hub.wanderers.forEach(function (w) {
                let d2 = w.d2;
                let far = d2 > (w.far ? near2 * 0.8 : near2) || w.rank >= HUB_FULL_MAX;   // 在边界上别来回闪：变近要多走一段才换回来
                w.far = far; w.mesh.visible = !far;
                if (far && n < hub.far.instanceMatrix.count) {
                    hubLodDummy.position.set(w.p.x, w.p.y, w.p.z);
                    hubLodDummy.rotation.y = w.faceDir ? Math.atan2(w.faceDir.x, w.faceDir.z) : 0;
                    hubLodDummy.updateMatrix();
                    hub.far.setMatrixAt(n, hubLodDummy.matrix); hub.far.setColorAt(n, w.col); n++;
                }
            });
            hub.far.count = n;
            hub.far.instanceMatrix.needsUpdate = true; if (hub.far.instanceColor) hub.far.instanceColor.needsUpdate = true;
        }
        // 3) 全屏面板（弹窗、记录榜、图鉴）盖住大厅的时候不画 3D
        function hubPanelCovers() {
            return ['sys-modal', 'race-board', 'tower-board', 'book-modal'].some(function (id) { let e = document.getElementById(id); return e && !e.classList.contains('hidden'); });
        }
        // 这个位置能不能站：不在山里、不在小房子的墙里、不撞平台侧面、没出广场
        function hubKnockOk(x, z, noPlat) {
            if (Math.abs(x) >= HUB.plazaHalf - 4 || Math.abs(z) >= HUB.plazaHalf - 4) return false;
            if (hubInHill(x, hub.p.y, z)) return false;
            if (typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(x, z)) return false;
            if (!noPlat && typeof bugNookPart === 'function' && bugNookPart(x, z) === 'ring') return false;
            if (!noPlat) for (let i = 0; i < hub.platforms.length; i++) {
                let p = hub.platforms[i], pad = HUB_PLAT_PAD;
                if (p.solid === false) continue;
                if (Math.abs(x - p.x) < p.half + pad && Math.abs(z - p.z) < p.half + pad && hub.p.y < p.y - 0.2 && hub.p.y > p.y - 7) return false;
            }
            return true;
        }
        // 这一点是不是在房子墙或小屋墙里（山和平台边不算，那些不能穿）
        function hubWallAt(x, z) { return (typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(x, z)) || (typeof bugNookPart === 'function' && bugNookPart(x, z) === 'ring'); }
        function hubWallPass(nx, nz, kn) {
            let sp = Math.hypot(kn.x, kn.z) || 1, ux = kn.x / sp, uz = kn.z / sp;
            for (let d = 2; d <= 14; d += 2) {
                let tx = nx + ux * d, tz = nz + uz * d;
                if (hubKnockOk(tx, tz)) { hub.p.x = tx; hub.p.z = tz; return true; }
            }
            return false;
        }
        // 万一已经卡在墙里（被推、传送、别的原因）：往四周一圈圈找最近能站的地方，挪过去
        function hubUnstick() {
            if (hubKnockOk(hub.p.x, hub.p.z, true)) return;
            for (let r = 2; r <= 60; r += 2) {
                for (let k = 0; k < 16; k++) {
                    let a = k / 16 * Math.PI * 2, x = hub.p.x + Math.cos(a) * r, z = hub.p.z + Math.sin(a) * r;
                    if (hubKnockOk(x, z, true)) { hub.p.x = x; hub.p.z = z; hub.knock = null; return; }
                }
            }
        }
        // 复位：只在大厅，回出生点，冷却 6 秒，缩下去再弹出来的小动画。比赛和抓人的模式里没有这个按钮
        function hubReset() {
            if (!hub || hub.resetAt && performance.now() - hub.resetAt < 6000) { if (hub) { try { blazeFlash('再等一下下'); } catch (e) { } } return false; }
            hub.resetAt = performance.now(); hub.resetAnim = 0.7; hub.knock = null;
            hub.p.set(0, 0, 20); hub.vy = 0; hub.faceDir = { x: 0, z: -1 };
            try { sfxPlay([440, 660, 880], 0.18, 0.08, 'sine'); blazeFlash('回出生点了'); } catch (e) { }
            let b = document.getElementById('hub-reset-btn'); if (b) { b.style.opacity = '0.45'; setTimeout(function () { if (b) b.style.opacity = '1'; }, 6000); }
            return true;
        }
        // 复位同时让跟着的猫回去睡（作者 12-29：R 就是复位键，不是单独的取消键）
        function hubUnfollowCats() { if (typeof SLEEPCAT !== 'undefined' && SLEEPCAT.run && SLEEPCAT.run.cats.some(function (c) { return c.following; })) sleepCatFollowStop(SLEEPCAT.run); }
        function hubResetBtnMake() {
            if (document.getElementById('hub-reset-btn')) return;
            let b = document.createElement('button'); b.id = 'hub-reset-btn'; b.type = 'button';
            b.style.cssText = 'position:fixed; right:14px; bottom:210px; z-index:40; padding:8px 12px; border:2px solid #fff; border-radius:18px; background:#26a69a; color:#fff; font:bold 14px system-ui,sans-serif; box-shadow:0 2px 6px rgba(0,0,0,.35); cursor:pointer;';
            b.innerText = '回出生点 ' + String(keyOf('hub', 'hubReset') || 'r').toUpperCase();
            b.onclick = function () { hubUnfollowCats(); hubReset(); };
            document.body.appendChild(b);
        }
        // 猫在跟着你的时候，这个键先取消跟随；没有猫跟着才回出生点
keyRegister('hub', 'hubReset', 'r', '回出生点，也让跟着的猫回去睡', function (e) {
            hubUnfollowCats();
            if (hub && hubReset() && e && e.preventDefault) e.preventDefault();
        });
        // 大厅的操作按钮收进两个固定区域（作者 12-28：按钮别重复、别互相盖住）：
        //  右边一列 #hub-actions：道具、盾、丢盾、让猫睡觉、回出生点，只显示当下能用的，没事的时候不占地方；
        //  中间一排 #hub-ctx：摸摸、喂猫，走到猫旁边才出现。位置躲开发言按钮和触屏的跳跃键。
        const HUB_ACT_RIGHT = ['hub-prop-hud', 'sleepcat-shield-btn', 'sleepcat-drop-btn', 'sleepcat-follow-btn', 'hub-park-home-btn', 'hub-reset-btn'], HUB_ACT_CTX = ['sleepcat-btn', 'sleepcat-feed-btn', 'hub-rig-btn', 'hub-rig-take-btn'];
        function hubActionsTick(dt) {
            let mk = function (id, css) { let e = document.getElementById(id); if (!e) { e = document.createElement('div'); e.id = id; e.style.cssText = css; document.body.appendChild(e); } return e; };
            let col = mk('hub-actions', 'position:fixed; right:12px; z-index:41; display:flex; flex-direction:column; align-items:flex-end; gap:6px; pointer-events:none;');
            let row = mk('hub-ctx', 'position:fixed; left:50%; transform:translateX(-50%); z-index:41; display:flex; flex-direction:row; align-items:flex-end; gap:8px; pointer-events:none;');
            let adopt = function (box, ids) {
                ids.forEach(function (id, ix) {
                    let e = document.getElementById(id); if (!e) return;
                    e.style.setProperty('order', String(ix), 'important');
                    if (e.parentNode !== box) box.appendChild(e);
                    ['position:static', 'transform:none', 'left:auto', 'right:auto', 'bottom:auto', 'top:auto', 'margin:0', 'pointer-events:auto'].forEach(function (kv) { let a = kv.split(':'); e.style.setProperty(a[0], a[1], 'important'); });
                });
            };
            adopt(col, HUB_ACT_RIGHT); adopt(row, HUB_ACT_CTX);
            hub.actT = (hub.actT || 0) - dt;
            if (hub.actT > 0) return; hub.actT = 0.3;
            let narrow = innerWidth < 600;   // 手机：一排放在跳跃键上面，不占右边一长条
            col.style.flexDirection = narrow ? 'row-reverse' : 'column'; col.style.flexWrap = narrow ? 'wrap-reverse' : 'nowrap'; col.style.alignItems = narrow ? 'flex-end' : 'flex-end'; col.style.maxWidth = narrow ? '92vw' : 'none'; col.style.justifyContent = narrow ? 'flex-start' : 'flex-end';
            // 躲开发言按钮和触屏跳跃键：列放在它们上面
            let top = innerHeight - 190, lim = function (id) { let e = document.getElementById(id); if (!e) return; let cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return; let r = e.getBoundingClientRect(); if (r.width > 8 && r.top > innerHeight * 0.3) top = Math.min(top, r.top); };
            lim('chat-toggle'); lim('blaze-jump-btn');
            col.style.bottom = Math.max(12, innerHeight - top + 8) + 'px';
            let ctop = innerHeight - 140; let chat = document.getElementById('chat-toggle'); if (chat && getComputedStyle(chat).display !== 'none') { let r = chat.getBoundingClientRect(); if (r.width > 8 && r.top > innerHeight * 0.5) ctop = Math.min(ctop, r.top - 50); }   // 发言按钮在哪都躲开，不只触屏
            row.style.bottom = Math.max(12, innerHeight - ctop) + 'px';
        }
        function hubTick(dt) {
            let prevPx = hub.p.x, prevPz = hub.p.z;
            hubPlatformsTick(dt);
            if (!hub.bounce && !hub.sink) hubPlayerMove(dt);
            if (hub.knock) {
                let kn = hub.knock, step = Math.min(dt, kn.t), nx = hub.p.x + kn.x * step, nz = hub.p.z + kn.z * step;
                if (kn.bug) { hub.p.x = nx; hub.p.z = nz; kn.t -= dt; if (kn.t <= 0) hub.knock = null; } else {
                // 被推的这一步也要过墙、山、平台边：走不过去就顺着墙滑，滑不了就不推了
                // 被猫挠飞撞到薄墙（房子、小屋的墙，厚度 14 以内）会穿过去落在另一边，这是作者要的趣味 bug（12-29）；不会卡死：落点永远是能站的地方，万一出了问题还有复位键
                if (hubKnockOk(nx, nz)) { hub.p.x = nx; hub.p.z = nz; }
                else if (hubWallAt(nx, nz) && hubWallPass(nx, nz, kn)) { }
                else if (hubKnockOk(nx, hub.p.z)) hub.p.x = nx;
                else if (hubKnockOk(hub.p.x, nz)) hub.p.z = nz;
                else hub.knock = null;
                kn.t -= dt; if (hub.knock && kn.t <= 0) hub.knock = null; }
            }
            hubUnstick();
            bugNooksTick(dt);
            if (typeof propsTick === 'function') propsTick(dt);
            hubActionsTick(dt);
            if (hub.resetAnim > 0) { hub.resetAnim = Math.max(0, hub.resetAnim - dt); let u = 1 - hub.resetAnim / 0.7, k = u < 0.5 ? 1 - 0.0 : 1; hub.mesh.scale.setScalar(Math.min(1, u * 2.2) * (1 + 0.25 * Math.sin(Math.min(1, u) * Math.PI))); if (hub.resetAnim <= 0) hub.mesh.scale.setScalar(1); }
            hubBackdropTick(dt);
            hub.spd = Math.hypot(hub.p.x - prevPx, hub.p.z - prevPz) / dt;
            hub.wanderers.forEach(function (w) {
                let px0 = w.p.x, pz0 = w.p.z;
                hubWandererTick(w, dt);
                w.spd = Math.hypot(w.p.x - px0, w.p.z - pz0) / dt;
            });
            hubNetTick(dt);
            // 联机来的真人路人：位置是网络给的坐标，插值挪过去，离线太久就撤掉模型
            let now = performance.now();
            Object.keys(hub.realPlayers).forEach(function (id) {
                let w = hub.realPlayers[id];
                if (now - (w.lastSeen || 0) > HUB_REAL_STALE) {
                    scene.remove(w.mesh); delete hub.realPlayers[id]; return;
                }
                if (w.target) {
                    let px0 = w.p.x, pz0 = w.p.z, k = Math.min(1, dt * 10);
                    w.p.x += (w.target.x - w.p.x) * k; w.p.z += (w.target.z - w.p.z) * k;
                    w.p.y += (w.target.y - w.p.y) * k;
                    w.spd = Math.hypot(w.p.x - px0, w.p.z - pz0) / dt;
                }
            });
            let realList = Object.keys(hub.realPlayers).map(function (id) { return hub.realPlayers[id]; });
            // 站着不动的时候腿不该还在原地摆——之前不管有没有真的在移动都按固定频率甩腿，
            // 看着就是「人没在动脚在动」。现在按这一步真实挪动的距离算摆动幅度，站定就归零。
            [hub].concat(hub.wanderers).concat(realList).forEach(function (real) {
                real.mesh.position.set(real.p.x, real.p.y, real.p.z);
                if (real.faceDir) real.mesh.rotation.y = Math.atan2(real.faceDir.x, real.faceDir.z);
                let u = real.mesh.userData;
                let run = Math.min(1, (real.spd || 0) / HUB.moveSpeed);
                real.animT = (real.animT || 0) + dt * (2 + run * 14);
                if (u.legs) { u.legs[0].rotation.x = Math.sin(real.animT) * 0.6 * run; u.legs[1].rotation.x = -Math.sin(real.animT) * 0.6 * run; }
                tickAccStarOrbit(u, dt);
            });
            hubProximityTick();
            let camPos = hubCameraPos();
            camera.position.set(camPos.x, camPos.y, camPos.z);
            hubFadeBlockers(camPos, dt);
            Object.keys(hub.realPlayers).forEach(function (id) { let w = hub.realPlayers[id]; if (w.hid && w.mesh) w.mesh.visible = false; });   // 对方掉进隐藏房间：这边看不到
            hubHud();
            hubLodTick();
            if (!hub.skipRender && !hubPanelCovers()) renderer.render(scene, camera);
        }
        function hubLoop() {
            if (!hub) return;
            let now = performance.now();
            // 低帧率别变慢动作（作者 12-28）：一帧隔得久，就拆成几小步各走 ≤0.05 秒，只在最后一步画图；最多补 0.25 秒。
            let total = Math.min(0.25, (now - hub.last) / 1000), n = Math.max(1, Math.ceil(total / 0.05 - 1e-6));
            hub.last = now;
            for (let i = 0; i < n; i++) { hub.skipRender = i < n - 1; hubTick(total / n); if (!hub) return; }
            hub.skipRender = false;
            hub.raf = requestAnimationFrame(hubLoop);
        }
        // 测试用步进（只有冒烟调）：不等真实帧率，固定 dt 连走 n 步，CI 再卡结果也一样
        function hubTestStep(n, dt) {
            if (!hub) return;
            dt = dt || 1 / 60;
            for (let i = 0; i < (n || 1); i++) { hub.skipRender = i < n - 1; hubTick(dt); if (!hub) return; }
            hub.skipRender = false;
        }
        function hubTouchUI(on) {
            ['blaze-skill1-btn', 'blaze-skill2-btn', 'blaze-card-btn', 'blaze-atk-btn',
                'race-dash-btn', 'race-skill-btn', 'race-item-btn', 'race-jump-btn'].forEach(function (id) {
                    let e = document.getElementById(id); if (e) e.style.display = 'none';
                });
            let pad = (gState.control === 'pad');
            let jump = document.getElementById('blaze-jump-btn');
            if (jump) { jump.innerText = '跳'; jump.style.display = (on && pad) ? 'flex' : 'none'; }
            let stats = document.getElementById('blaze-stats-btn'); if (stats) stats.style.display = 'none';
            let skillbar = document.getElementById('blaze-skillbar'); if (skillbar) skillbar.innerHTML = '';
            let skillTxt = document.getElementById('blaze-skill'); if (skillTxt) skillTxt.innerText = '';
            document.getElementById('blaze-bottom').style.display = 'none';
            let cross = document.getElementById('blaze-crosshair-anchor');
            if (cross && cross.previousElementSibling) cross.previousElementSibling.style.display = on ? 'none' : '';
            let ex = document.getElementById('blaze-exit-btn');
            // 大厅现在是常驻的家，没有"退出"这回事了——想去玩哪个模式，
            // 点大厅 UI 里的模式/开始游戏就行，所以这颗按钮直接藏起来。
            if (ex) { if (on) ex.style.display = 'none'; else { ex.style.display = ''; ex.onclick = blazeExit; } }
            ['blaze-stats', 'blaze-perk', 'blaze-ffa-cards'].forEach(function (id) {
                let e = document.getElementById(id); if (e && on) e.classList.add('hidden');
            });
        }
        function hubBegin() {
            if (hub) return;   // 已经在大厅里了，不重复搭一遍（不然模型、路人会叠出重影）
            // 大厅现在就是常驻的 3D 广场，屏幕上的大厅 UI（选模式/商店/好友…）
            // 一直盖在上面，所以这里不再隐藏 screen-lobby，也不清屏——nav() 已经
            // 处理了"离开大厅就关掉它"这件事，这里只管把 3D 世界搭起来。
            document.getElementById('ui-layer').classList.add('hidden');
            document.getElementById('night-hud').classList.add('hidden');
            document.getElementById('blaze-hud').classList.remove('hidden');
            let pe = document.getElementById('blaze-perk'); if (pe) pe.classList.add('hidden');
            // blaze-roster 是猫盾竞技对局专用的，大厅从来不写它——但退出猫盾竞技时没人清过它，
            // 上一局的排位表就一直糊在左上角，正好压在 lobby-tl 那块菜单上。
            let rosterHub = document.getElementById('blaze-roster'); if (rosterHub) rosterHub.innerHTML = '';
            // 在线人数/大厅提示这行本来是屏幕水平居中的，套用到大厅里就会跟右上角
            // lobby-tr 那块选模式面板撞在一起——按跟 lobby-tl/tr 同样的断点公式，
            // 把它的左右边界卡在两块面板中间那条真正空着的缝里，不再整屏居中。
            // 手机竖屏这么窄的时候，lobby-tl/tr 两块面板本身就占了 92vw，中间缝
            // 只剩几个像素，left/right 算出来的宽度是负的——这行字被挤到只剩几像
            // 素宽，每个字自己换一行，一整列竖排文字糊满大半个屏幕。补一个
            // min-width 兜底，宽度不够就宁可稍微盖到旁边面板上，也不要挤成负数。
            let scoreWrap = document.getElementById('blaze-score-wrap');
            if (scoreWrap) {
                scoreWrap.style.left = 'calc(14px + min(190px, 42vw) + 12px)';
                scoreWrap.style.right = 'calc(14px + min(320px, 50vw) + 12px)';
                scoreWrap.style.transform = 'none';
                scoreWrap.style.minWidth = '150px';
                scoreWrap.style.width = 'auto'; scoreWrap.style.maxWidth = 'none';   // 左右两边卡住了，别用通用的 max-content
                // min-width 兜底之后，窄屏下这行会比中间缝更宽，往右盖住 lobby-tr
                // 那排"选择模式/猫盾寻宝/开始游戏"按钮——挪到那排按钮下方，就不叠字了。
                scoreWrap.style.top = window.innerWidth < 480 ? '74px' : '10px';
            }
            if (blaze) { try { blazeExit(); } catch (e) { } }
            if (race) { try { raceExit(); } catch (e) { } }
            if (jail) { try { jailExit(); } catch (e) { } }
            if (dodge) { try { dodgeExit(); } catch (e) { } }
            if (escapeRoom) { try { escapeExit(); } catch (e) { } }
            if (park) { try { parkExit(); } catch (e) { } }
            if (cake) { try { cakeExit(); } catch (e) { } }
            if (nm) { try { nmTeardown(); } catch (e) { } }
            GFXDEAD.quiet = true; try { ensureScene(); } catch (e) { if (e && e.gfxDead) return; throw e; } finally { GFXDEAD.quiet = false; }   // 画面打不开：大厅菜单照常，开始游戏置灰，见 02c-graphics.js
            clearMazeMeshes();   // 保险：万一某个模式退出时没清干净，进大厅前兜底扫一遍
            sceneSweep();
            scene.background = new THREE.Color(0x8fd3f4);
            scene.fog = new THREE.FogExp2(0xa9dcf7, 0.0006);

            let mesh = raceMakeBody(mySkinColor(0x66bb6a), 0, true, gState.acc, myFace());
            scene.add(mesh);
            hub = {
                meshes: [], wanderers: [], realPlayers: {}, party: [], nearby: null,
                p: new THREE.Vector3(0, 0, 20), vy: 0, faceDir: { x: 0, z: -1 }, mesh: mesh, animT: 0,
                last: performance.now(), raf: null, netSelfT: 0, parkourDone: false, parkourArmed: true
            };
            hubBuildWorld();
            hubMergeStatic();
            // 睡觉的猫（摆设，js/28-sleepcat.js）：每次进来随机摆几处，第一只是馋猫。走近停下来出摸摸按钮，跳上去会被挠一下
            (function () {
                let h0 = hub, cand = [[-46, 34], [58, 62], [-80, -20], [20, 90], [-100, 70], [90, 20], [-60, -60], [100, -20], [-30, 100], [70, 110]];
                cand = cand.filter(function (q) { return !hubInHill(q[0], 0, q[1]) && Math.hypot(q[0], q[1] - 30) > 75 && !(typeof eggsHouseBlocks === 'function' && [[0,0],[6,0],[-6,0],[0,6],[0,-6],[6,6],[-6,-6],[6,-6],[-6,6]].some(function (o) { return eggsHouseBlocks(q[0] + o[0], q[1] + o[1], true); })); });   // 出生点附近不放，免得一进大厅就挤一堆
                for (let k = cand.length - 1; k > 0; k--) { let m = Math.floor(Math.random() * (k + 1)), t = cand[k]; cand[k] = cand[m]; cand[m] = t; }
                let spots = cand.slice(0, 5).map(function (q) { return { x: q[0], z: q[1], rot: Math.random() * 6.28, sc: 4 }; });
                sleepCatStart({
                    scene: scene, range: 16, dy: 12, feed: { cat: 0, noSpot: true }, follow: true,
                    clockPos: { x: -26, z: 14 }, winPos: { x: 42, z: 54, rot: Math.PI },
                    shieldCfg: { noSpot: true, x: 14, z: 40, body: function () { return h0.mesh; }, face: function () { return h0.faceDir; } },
                    spots: spots,
                    pos: function () { return h0.p; },
                    others: function () {
                        let l = h0.wanderers.map(function (w, i) { return { id: 'w' + i, x: w.p.x, y: w.p.y, z: w.p.z }; });
                        Object.keys(h0.realPlayers).forEach(function (id) { let w = h0.realPlayers[id]; l.push({ id: 'r' + id, x: w.p.x, y: w.p.y, z: w.p.z }); });
                        return l;
                    },
                    air: function () { return { up: h0.p.y - hubGroundYAt(h0.p.x, h0.p.z, h0.p.y), vy: h0.vy || 0 }; },
                    push: function (nx, nz, f) { if (hubGroundYAt(h0.p.x, h0.p.z, h0.p.y) > 1.5) return; f *= (typeof propRecvMul === 'function' ? propRecvMul() : 1); h0.knock = { x: nx * f / 0.3, z: nz * f / 0.3, t: 0.3 }; },
                    freeSpot: function () {
                        for (let k = 0; k < 20; k++) {
                            let x = (Math.random() - 0.5) * 240, z = (Math.random() - 0.5) * 240;
                            if (hubInHill(x, 0, z) || (x > 10 && z < 0 && z > -215) || Math.hypot(x - h0.p.x, z - h0.p.z) < 12 || Math.hypot(x, z + 30) < 14) continue;
                            return { x: x, z: z, y: 0 };
                        }
                        return null;
                    },
                    busy: function () { let a = document.getElementById('hub-prompt'), b = document.getElementById('hub-board-prompt'); return !!((a && a.style.display !== 'none') || (b && b.style.display !== 'none')); },
                    alive: function () { return hub === h0; }
                });
            })();
            if (typeof BUGNOOKS !== 'undefined' && SLEEPCAT.run) BUGNOOKS.forEach(function (n) {
                if (n.catSpot) {   // 黑房子南墙外一只普通睡觉猫：站在它北边（房子那边）被挠，会被打穿墙进去
                    let qq = SLEEPCAT.run.o.spots, sp = { x: n.catSpot[0], z: n.catSpot[1], rot: Math.atan2(n.x - n.catSpot[0], n.z - n.catSpot[1]), sc: 4 };
                    qq.push(sp); let c0 = sleepCatAddCat(SLEEPCAT.run, sp); if (c0) c0.portalCat = n;
                    return;
                }
                if (!n.cat) return;
                let q = SLEEPCAT.run.o.spots; q.push({ x: n.cat[0], z: n.cat[1], rot: Math.atan2(n.x - n.cat[0], n.z - n.cat[1]), sc: 4 });
                let c = sleepCatAddCat(SLEEPCAT.run, q[q.length - 1]); if (c) { c.bugTo = n; }
            });
            hubSpawnWanderers();
            hubLodSetup();
            hubResetBtnMake();
            camera.rotation.set(0, 0, 0);   // 面朝 -Z，正对着广场中央和跑酷那一侧

            document.body.onmousedown = function (e) {
                if (!hub) return;
                if (e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#sys-modal'))) return;
                if (!document.pointerLockElement) { safeLockPointer(); }
            };
            document.body.onmouseup = null;
            hubTouchUI(true);
            bgmStart();
            hubLoop();
        }
        function hubExit() {
            if (!hub) return;
            if (hub.raf) cancelAnimationFrame(hub.raf);
            if (document.pointerLockElement) document.exitPointerLock();
            (hub.meshes || []).forEach(function (m) { scene.remove(m); });
            hub.wanderers.forEach(function (w) { scene.remove(w.mesh); });
            Object.keys(hub.realPlayers).forEach(function (id) { scene.remove(hub.realPlayers[id].mesh); });
            scene.remove(hub.mesh);
            if (hub.far) scene.remove(hub.far);
            if (typeof bugHeavenCleanup === 'function') bugHeavenCleanup();
            if (typeof propsCleanup === 'function') propsCleanup();
            ['hub-actions', 'hub-ctx', 'hub-park-home-btn'].forEach(function (id) { let e = document.getElementById(id); if (e) e.remove(); });
            hub = null;
            let rb = document.getElementById('hub-reset-btn'); if (rb) rb.remove();
            hubTouchUI(false);
            let hp = document.getElementById('hub-prompt'); if (hp) hp.style.display = 'none';
            // 大厅专用的窄化定位只对大厅有意义——其它模式没有 lobby-tl/tr 那两块面板，
            // 离开大厅要把这行改回原来的整屏水平居中，不然进了正式对局这行会一直偏在中间偏左。
            let scoreWrapExit = document.getElementById('blaze-score-wrap');
            if (scoreWrapExit) { scoreWrapExit.style.left = '50%'; scoreWrapExit.style.right = ''; scoreWrapExit.style.transform = 'translateX(-50%)'; scoreWrapExit.style.minWidth = ''; scoreWrapExit.style.top = '10px'; scoreWrapExit.style.width = ''; scoreWrapExit.style.maxWidth = ''; }
            bgmStop();
            document.body.onmousedown = null;
            document.getElementById('blaze-hud').classList.add('hidden');
            // 不在这调 nav() —— hubExit 本来就是被 nav() 自己（离开大厅时）
            // 或者某个模式的 Begin() 调用的，这里再调一次会互相递归。
        }

        let hudSlots = document.querySelectorAll('#hud-hotbar-container .slot');
        hudSlots.forEach(function (slot, i) { setupSlotDrag(slot, 'inv', i); });
