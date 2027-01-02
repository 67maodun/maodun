        // ══ 猫盾小镇 阶段 0A（丑版，作者 2027-01-02 批准开工，设计见 docs/town-design.md）══
        // 只在网址带 ?proto=1（或 ?dev=1）时有入口：一键测试清单里「猫盾小镇」。
        // 0A：200x200 米的地图骨架，猫盾身体，移动、跳跃、镜头。1 米 = TOWN_U 个游戏单位。
        // 单位全是游戏单位（米乘 TOWN_U），世界坐标以小镇中心为 0,0。不存档，不联机，不碰经济。
        // 三层分开：世界数据（TOWN.world：建筑、碰撞盒、路）、规则（townStep 只读写玩家状态和碰撞盒）、画面（townBuildScene）。
        const TOWN_U = 6;
        const TOWN_HALF = 100 * TOWN_U;                 // 初始区域 200x200 米，半边 600 单位
        const TOWN_CHUNK = 100 * TOWN_U;                // 分块 100x100 米，初始区域是中心四块
        const TOWN_CFG = { walk: 30, run: 46, accel: 10, brake: 14, airCtl: 0.55, jumpV: 42, grav: 125, cut: 0.5, coyote: 0.1, buffer: 0.12,
            radius: 3, height: 11, camMin: 16, camGood: 24, step: 2.7, turn: 16, head: 9 };
        // 主路网按 800x800 米一次定死（米）：十字主路宽 12，两条次路在 ±60、宽 8，外环在 ±300、宽 12。
        // 初始区域只画用得到的那一段；以后扩建只填块，不改路。
        const TOWN_ROADS = {
            main: { w: 12, at: [0] }, side: { w: 8, at: [-60, 60] }, ring: { w: 12, at: [-300, 300] }
        };
        // 分块：块编号 x,z 取 -4 到 3，每块 100 米；初始区域是 -1,-1 到 0,0
        function townChunkOf(x, z) { return { cx: Math.floor(x / TOWN_CHUNK), cz: Math.floor(z / TOWN_CHUNK) }; }
        function townChunkActive(cx, cz) { return cx >= -1 && cx <= 0 && cz >= -1 && cz <= 0; }
        let town = null;

        // 建筑（米）：[中心 x, 中心 z, 底层宽, 深, 高, 中层宽, 深, 高, 顶层宽, 深, 高, 色号]；顶层高 0 就是两层。至少三层的要退台。
        const TOWN_BUILDINGS = [
            [30, 30, 26, 24, 9, 20, 18, 16, 12, 12, 15, 0],   // 最高楼 40 米，楼顶有 67 猫盾
            [-32, 28, 30, 20, 7, 22, 14, 10, 0, 0, 0, 1],
            [-34, -30, 24, 24, 6, 18, 18, 8, 12, 12, 8, 2],
            [32, -32, 22, 22, 8, 16, 16, 12, 0, 0, 0, 3],
            [80, 30, 20, 20, 6, 14, 14, 6, 0, 0, 0, 4],
            [-80, 28, 20, 22, 5, 14, 16, 7, 0, 0, 0, 5],
            [80, -34, 22, 20, 7, 16, 14, 10, 10, 10, 9, 1],
            [-82, -32, 18, 20, 5, 0, 0, 0, 0, 0, 0, 2],
            [30, 82, 24, 18, 6, 0, 0, 0, 0, 0, 0, 3],
            [-30, 80, 22, 18, 6, 16, 12, 6, 0, 0, 0, 4],
            [30, -82, 24, 18, 5, 18, 12, 5, 0, 0, 0, 5],
            [-32, -82, 20, 18, 7, 14, 12, 8, 0, 0, 0, 0],
            [82, 82, 18, 18, 5, 0, 0, 0, 0, 0, 0, 1],
            [-82, 82, 18, 16, 5, 0, 0, 0, 0, 0, 0, 2],
            [82, -82, 16, 16, 5, 0, 0, 0, 0, 0, 0, 3]
        ];
        const TOWN_COLORS = [0xf3d9c8, 0xc9dff0, 0xe6d3f0, 0xf6e7b4, 0xbfe6d4, 0xf1c5cf];

        function townLcg(seed) { let s = seed >>> 0; return function () { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

        // 路和地面的一张贴图：200x200 米，草地、人行道、路、车道线、斑马线。贴图画面，不用几何
        function townGroundTexture() {
            const S = 2048, m = S / 200;   // 每米几个像素
            let c = document.createElement('canvas'); c.width = c.height = S;
            let g = c.getContext('2d');
            g.fillStyle = '#8fd3a6'; g.fillRect(0, 0, S, S);
            g.fillStyle = 'rgba(255,255,255,.07)';
            let r = townLcg(7); for (let i = 0; i < 900; i++) g.fillRect(r() * S, r() * S, 3 + r() * 5, 2);
            let X = function (mx) { return (mx + 100) * m; };
            let roads = [];   // [轴, 位置, 宽]
            TOWN_ROADS.main.at.forEach(function (p) { roads.push(['x', p, TOWN_ROADS.main.w]); roads.push(['z', p, TOWN_ROADS.main.w]); });
            TOWN_ROADS.side.at.forEach(function (p) { roads.push(['x', p, TOWN_ROADS.side.w]); roads.push(['z', p, TOWN_ROADS.side.w]); });
            let band = function (axis, p, w, col) { g.fillStyle = col; if (axis === 'x') g.fillRect(X(p - w / 2), 0, w * m, S); else g.fillRect(0, X(p - w / 2), S, w * m); };
            roads.forEach(function (q) { band(q[0], q[1], q[2] + 6, '#a4a9b5'); });         // 人行道，两边各 3 米
            roads.forEach(function (q) { band(q[0], q[1], q[2], '#30394b'); });             // 路
            roads.forEach(function (q) {                                                    // 中线
                g.strokeStyle = q[2] >= 12 ? '#ffd45a' : '#ffffff'; g.lineWidth = 0.35 * m; g.setLineDash([3 * m, 3 * m]);
                g.beginPath(); if (q[0] === 'x') { g.moveTo(X(q[1]), 0); g.lineTo(X(q[1]), S); } else { g.moveTo(0, X(q[1])); g.lineTo(S, X(q[1])); } g.stroke();
            });
            g.setLineDash([]);
            // 路口：把路口中间盖成路面（盖掉线），四边画斑马线
            let xs = TOWN_ROADS.main.at.concat(TOWN_ROADS.side.at);
            xs.forEach(function (ax) { xs.forEach(function (az) {
                let wx = (TOWN_ROADS.main.at.indexOf(ax) >= 0 ? TOWN_ROADS.main.w : TOWN_ROADS.side.w), wz = (TOWN_ROADS.main.at.indexOf(az) >= 0 ? TOWN_ROADS.main.w : TOWN_ROADS.side.w);
                g.fillStyle = '#30394b'; g.fillRect(X(ax - wx / 2), X(az - wz / 2), wx * m, wz * m);
                g.fillStyle = 'rgba(255,255,255,.92)';
                for (let k = -wx / 2 + 0.8; k < wx / 2 - 0.4; k += 1.2) { g.fillRect(X(ax + k), X(az - wz / 2 - 3.2), 0.7 * m, 2.6 * m); g.fillRect(X(ax + k), X(az + wz / 2 + 0.6), 0.7 * m, 2.6 * m); }
                for (let k = -wz / 2 + 0.8; k < wz / 2 - 0.4; k += 1.2) { g.fillRect(X(ax - wx / 2 - 3.2), X(az + k), 2.6 * m, 0.7 * m); g.fillRect(X(ax + wx / 2 + 0.6), X(az + k), 2.6 * m, 0.7 * m); }
            }); });
            let t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
        }

        // 窗户墙贴图：一格 3 米宽 3.5 米高，每格一扇窗，颜色靠材质染
        function townWindowTexture() {
            let c = document.createElement('canvas'); c.width = 64; c.height = 64; let g = c.getContext('2d');
            g.fillStyle = '#ffffff'; g.fillRect(0, 0, 64, 64);
            g.fillStyle = '#e6ebf2'; g.fillRect(0, 56, 64, 8);
            g.fillStyle = '#7fa6c9'; g.beginPath(); g.roundRect ? g.roundRect(12, 12, 40, 34, 4) : g.rect(12, 12, 40, 34); g.fill();
            g.fillStyle = 'rgba(255,255,255,.45)'; g.fillRect(14, 14, 16, 8);
            g.fillStyle = '#c9d3df'; g.fillRect(10, 46, 44, 4);
            let t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
        }

        function townBox(o) {   // o: {w,h,d,x,y,z 的中心底 y, mat, solid}
            let geo = new THREE.BoxGeometry(o.w, o.h, o.d);
            if (o.uvScale) {
                let uv = geo.attributes.uv, cellW = 3 * TOWN_U, cellH = 3.5 * TOWN_U, dims = [[o.d, o.h], [o.d, o.h], [o.w, o.d], [o.w, o.d], [o.w, o.h], [o.w, o.h]];
                for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
                    let k = f * 4 + i; uv.setXY(k, uv.getX(k) * (f < 2 || f > 3 ? Math.max(1, Math.round(dims[f][0] / cellW)) : 1), uv.getY(k) * (f < 2 || f > 3 ? Math.max(1, Math.round(dims[f][1] / cellH)) : 1));
                }
            }
            let mesh = new THREE.Mesh(geo, o.mat); mesh.position.set(o.x, o.y + o.h / 2, o.z);
            town.group.add(mesh); town.meshes.push(mesh);
            if (o.solid !== false) town.world.boxes.push({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, y0: o.y, y1: o.y + o.h, z0: o.z - o.d / 2, z1: o.z + o.d / 2 });
            return mesh;
        }

        function townBuildScene() {
            let W = town.world, U = TOWN_U;
            let gt = townGroundTexture();
            let ground = new THREE.Mesh(new THREE.PlaneGeometry(TOWN_HALF * 2, TOWN_HALF * 2), new THREE.MeshLambertMaterial({ map: gt }));
            ground.rotation.x = -Math.PI / 2; ground.position.y = 0; ground.material.polygonOffset = true; ground.material.polygonOffsetFactor = -2; ground.material.polygonOffsetUnits = -2; ground.frustumCulled = false; ground.renderOrder = 1; town.group.add(ground); town.meshes.push(ground);
            let skirt = new THREE.Mesh(new THREE.PlaneGeometry(9000, 9000), new THREE.MeshLambertMaterial({ color: 0x8fd3a6 }));
            skirt.rotation.x = -Math.PI / 2; skirt.position.y = -2; town.group.add(skirt); town.meshes.push(skirt);
            let win = townWindowTexture();
            let sideMats = TOWN_COLORS.map(function (c) { return new THREE.MeshLambertMaterial({ color: c, map: win }); });
            let roofMats = TOWN_COLORS.map(function (c) { return new THREE.MeshLambertMaterial({ color: new THREE.Color(c).multiplyScalar(0.82) }); });
            let trimMat = new THREE.MeshLambertMaterial({ color: 0xffffff }), acMat = new THREE.MeshLambertMaterial({ color: 0xb8c2cc });
            let mats = function (ci) { let s = sideMats[ci], r = roofMats[ci]; return [s, s, r, r, s, s]; };
            TOWN_BUILDINGS.forEach(function (b, idx) {
                let cx = b[0] * U, cz = b[1] * U, ci = b[11], y = 0, tiers = [[b[2], b[3], b[4]], [b[5], b[6], b[7]], [b[8], b[9], b[10]]];
                tiers.forEach(function (t, k) {
                    if (!t[2]) return;
                    let w = t[0] * U, d = t[1] * U, h = t[2] * U;
                    townBox({ w: w, h: h, d: d, x: cx, y: y, z: cz, mat: mats((ci + k) % 6), uvScale: true });
                    townBox({ w: w + 2, h: 1.6, d: d + 2, x: cx, y: y + h - 1.6, z: cz, mat: trimMat });   // 楼层顶上一圈檐口，比墙宽一点
                    if (k === 0) townBox({ w: w * 0.32, h: 4, d: 4, x: cx, y: y + 15, z: cz + d / 2 + 2, mat: new THREE.MeshLambertMaterial({ color: 0xe58aa6 }) });   // 雨棚抬到猫头顶以上，也有碰撞   // 入口雨棚
                    y += h;
                });
                // 屋顶：空调机和水塔，大楼更多
                let top = tiers.filter(function (t) { return t[2]; }).pop(), tw = top[0] * U, td = top[1] * U;
                townBox({ w: 9, h: 6, d: 7, x: cx + tw * 0.25, y: y, z: cz - td * 0.2, mat: acMat });
                if (idx % 3 === 0) { let tank = new THREE.Mesh(new THREE.CylinderGeometry(5, 5, 9, 12), new THREE.MeshLambertMaterial({ color: 0xc9a27a })); tank.position.set(cx - tw * 0.22, y + 4.5, cz + td * 0.2); town.group.add(tank); town.meshes.push(tank); W.boxes.push({ x0: tank.position.x - 5, x1: tank.position.x + 5, y0: y, y1: y + 9, z0: tank.position.z - 5, z1: tank.position.z + 5 }); }
                W.roofs.push({ idx: idx, x: cx, z: cz, y: y, w: tw, d: td });
            });
            // 跳台：出生点旁边一组台阶，测走上去、跳上去
            let stepMat = new THREE.MeshLambertMaterial({ color: 0xffc9a8 });
            [0.5, 1, 1.5, 2, 3].forEach(function (hm, i) { townBox({ w: 16, h: hm * U, d: 16, x: -60 + i * 22, y: 0, z: 290, mat: stepMat }); });
            // 街边的东西：路灯、树、长椅
            let r = townLcg(31), lampG = new THREE.CylinderGeometry(0.7, 0.9, 30, 6), lampH = new THREE.SphereGeometry(2.6, 8, 6);
            let treeTrunk = new THREE.CylinderGeometry(1.1, 1.5, 16, 6), treeCrown = new THREE.IcosahedronGeometry(7, 1);
            let spots = [];
            [-60, 0, 60].forEach(function (p) { let off = p === 0 ? 10.4 : 9.2; for (let t = -90; t <= 90; t += 30) { spots.push([p + off, t, t]); spots.push([t, p + off, t]); } });
            spots = spots.filter(function (s) { return [-60, 0, 60].every(function (q) { return Math.abs(s[2] - q) > 7.6; }); });   // 沿路的那一格不能落在别的路和斑马线上
            let nTrees = spots.length, trunkI = new THREE.InstancedMesh(treeTrunk, new THREE.MeshLambertMaterial({ color: 0x8b6a4a }), nTrees), crownI = new THREE.InstancedMesh(treeCrown, new THREE.MeshLambertMaterial({ color: 0xffffff }), nTrees);
            let mtx = new THREE.Matrix4(), col = new THREE.Color();
            spots.forEach(function (s, i) {
                let x = s[0] * U, z = s[1] * U, sc = 0.85 + r() * 0.45;
                mtx.makeScale(sc, sc, sc).setPosition(x, 8 * sc, z); trunkI.setMatrixAt(i, mtx);
                mtx.makeScale(sc, sc * 0.92, sc).setPosition(x, 22 * sc, z); crownI.setMatrixAt(i, mtx);
                crownI.setColorAt(i, col.setHex([0x399b69, 0x4fb37a, 0x2f8a5d, 0x63c486][i % 4]));
                W.boxes.push({ x0: x - 1.6, x1: x + 1.6, y0: 0, y1: 16 * sc, z0: z - 1.6, z1: z + 1.6 });
                W.camBoxes.push({ x0: x - 6 * sc, x1: x + 6 * sc, y0: 15.5 * sc, y1: 29 * sc, z0: z - 6 * sc, z1: z + 6 * sc });   // 树冠：不挡人，但挡镜头
            });
            town.group.add(trunkI, crownI); town.meshes.push(trunkI, crownI);
            let lampPos = []; [-60, 0, 60].forEach(function (p) { for (let t = -84; t <= 84; t += 42) { let off = p === 0 ? 10.8 : 9.6; lampPos.push([p - off, t + 6, t + 6]); lampPos.push([t + 6, p - off, t + 6]); } });
            lampPos = lampPos.filter(function (s) { return [-60, 0, 60].every(function (q) { return Math.abs(s[2] - q) > 7.6; }); });
            let poleI = new THREE.InstancedMesh(lampG, new THREE.MeshLambertMaterial({ color: 0x6b7686 }), lampPos.length), headI = new THREE.InstancedMesh(lampH, new THREE.MeshBasicMaterial({ color: 0xfff1c4 }), lampPos.length);
            lampPos.forEach(function (s, i) {
                let x = s[0] * U, z = s[1] * U;
                mtx.makeTranslation(x, 15, z); poleI.setMatrixAt(i, mtx); mtx.makeTranslation(x, 31, z); headI.setMatrixAt(i, mtx);
                W.boxes.push({ x0: x - 0.9, x1: x + 0.9, y0: 0, y1: 30, z0: z - 0.9, z1: z + 0.9 });
            });
            town.group.add(poleI, headI); town.meshes.push(poleI, headI);
            // 长椅：有厚度的立体椅面加靠背，矮的能跳上去
            let benchMat = new THREE.MeshLambertMaterial({ color: 0xb98a5e });
            [[-16, -10], [16, -10], [-16, 10], [16, 10], [45, 0]].forEach(function (s) {
                let x = s[0] * U, z = s[1] * U;
                townBox({ w: 14, h: 2.4, d: 5, x: x, y: 4.2, z: z, mat: benchMat });
                townBox({ w: 14, h: 4.5, d: 1.4, x: x, y: 6.6, z: z - 2.4, mat: benchMat, solid: false });
                townBox({ w: 2, h: 4.2, d: 4, x: x - 5.5, y: 0, z: z, mat: benchMat, solid: false }); townBox({ w: 2, h: 4.2, d: 4, x: x + 5.5, y: 0, z: z, mat: benchMat, solid: false });
            });
            // 路的尽头：路障和牌子（初始区域外是以后的地图）。牌子有厚度
            let barMat = new THREE.MeshLambertMaterial({ color: 0xffb347 }), signTex = (function () { let c = document.createElement('canvas'); c.width = 256; c.height = 96; let g = c.getContext('2d'); g.fillStyle = '#ffd45a'; g.fillRect(0, 0, 256, 96); g.fillStyle = '#30394b'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.fillText('敬请期待', 128, 62); return new THREE.CanvasTexture(c); })();
            let signMat = [barMat, barMat, barMat, barMat, new THREE.MeshLambertMaterial({ map: signTex }), new THREE.MeshLambertMaterial({ map: signTex })];
            [[0, -1], [0, 1], [-1, 0], [1, 0]].forEach(function (d) {
                let x = d[0] * (TOWN_HALF - 8), z = d[1] * (TOWN_HALF - 8), alongX = d[1] !== 0;
                townBox({ w: alongX ? 72 : 6, h: 10, d: alongX ? 6 : 72, x: x, y: 0, z: z, mat: barMat });
                townBox({ w: alongX ? 40 : 3, h: 15, d: alongX ? 3 : 40, x: x, y: 12, z: z, mat: signMat });
            });
            // 楼顶 67 猫盾：站在最高楼顶上，靠近说 67（只是站着的彩蛋，没有别的用处）
            let roof = W.roofs[0], cat = raceMakeBody(0x9ad0ff, 0, true, null, myFace());
            cat.position.set(roof.x - roof.w * 0.15, roof.y, roof.z + roof.d * 0.1); cat.rotation.y = Math.PI * 0.8;
            town.group.add(cat); town.meshes.push(cat); town.cat67 = cat;
            W.mark67 = { x: cat.position.x, y: cat.position.y, z: cat.position.z };
        }

        function townSpawn() { return { x: 0, y: 0, z: 40 * TOWN_U, facing: Math.PI }; }   // 主路南段，朝北看

        // 碰撞：以脚为原点的竖直盒子（半宽 radius，高 height）对所有固定盒子。先 x、再 z，最后 y；矮台阶自动走上去
        function townHit(p, b, r, H) { return p.x + r > b.x0 && p.x - r < b.x1 && p.z + r > b.z0 && p.z - r < b.z1 && p.y + H > b.y0 + 0.001 && p.y < b.y1 - 0.001; }
        function townMoveAxis(P, axis, d) {
            if (!d) return;
            let C = TOWN_CFG, r = C.radius, H = C.height, boxes = town.world.boxes;
            P.p[axis] += d;
            for (let i = 0; i < boxes.length; i++) {
                let b = boxes[i];
                if (!townHit(P.p, b, r, H)) continue;
                if (P.onGround && P.vy <= 0 && b.y1 - P.p.y <= C.step && b.y1 - P.p.y > 0) {   // 矮台阶：直接走上去，头上要有地方
                    let up = b.y1, free = true;
                    for (let j = 0; j < boxes.length && free; j++) { if (j === i) continue; let q = boxes[j]; if (P.p.x + r > q.x0 && P.p.x - r < q.x1 && P.p.z + r > q.z0 && P.p.z - r < q.z1 && up + H > q.y0 && up < q.y1 - 0.001 && q.y0 > P.p.y) free = false; }
                    if (free) { P.p.y = up; continue; }
                }
                if (axis === 'x') P.p.x = d > 0 ? b.x0 - r : b.x1 + r; else P.p.z = d > 0 ? b.z0 - r : b.z1 + r;
                P.v[axis] = 0;
            }
        }
        function townMoveY(P, d) {
            let C = TOWN_CFG, r = C.radius, H = C.height, boxes = town.world.boxes;
            P.p.y += d; P.onGround = false;
            for (let i = 0; i < boxes.length; i++) {
                let b = boxes[i];
                if (!townHit(P.p, b, r, H)) continue;
                if (d <= 0) { P.p.y = b.y1; P.vy = 0; P.onGround = true; }
                else { P.p.y = b.y0 - H; P.vy = Math.min(P.vy, 0); }
            }
            if (P.p.y <= 0) { P.p.y = 0; if (P.vy < 0) P.vy = 0; P.onGround = true; }
        }
        // 脚下 0.05 有东西就算站着（站在盒子顶上不掉）
        function townGrounded(P) {
            if (P.p.y <= 0.001) return true;
            let C = TOWN_CFG, probe = { x: P.p.x, y: P.p.y - 0.06, z: P.p.z };
            return town.world.boxes.some(function (b) { return probe.x + C.radius > b.x0 && probe.x - C.radius < b.x1 && probe.z + C.radius > b.z0 && probe.z - C.radius < b.z1 && Math.abs(P.p.y - b.y1) < 0.08; });
        }

        // 一步：输入（世界方向 wx wz，跑，跳按下、跳按着）→ 速度、位置
        function townStep(P, inp, dt) {
            let C = TOWN_CFG;
            P.onGround = P.onGround || townGrounded(P);
            if (P.onGround) P.coyote = C.coyote; else P.coyote = Math.max(0, P.coyote - dt);
            P.buffer = inp.jumpPress ? C.buffer : Math.max(0, P.buffer - dt);
            let sp = inp.run ? C.run : C.walk, tx = inp.wx * sp, tz = inp.wz * sp, moving = Math.abs(tx) + Math.abs(tz) > 0.01;
            let k = Math.min(1, (moving ? C.accel : C.brake) * (P.onGround ? 1 : C.airCtl) * dt);
            P.v.x += (tx - P.v.x) * k; P.v.z += (tz - P.v.z) * k;
            if (P.buffer > 0 && P.coyote > 0) { P.vy = C.jumpV; P.onGround = false; P.coyote = 0; P.buffer = 0; P.jumped = true; }
            if (!inp.jumpHeld && P.vy > 0 && P.jumped) { P.vy *= Math.pow(C.cut, dt * 14); }   // 松手早，跳得矮一点
            P.vy -= C.grav * dt;
            townMoveAxis(P, 'x', P.v.x * dt); townMoveAxis(P, 'z', P.v.z * dt);
            townMoveY(P, P.vy * dt);
            if (P.onGround) P.jumped = false;
            let lim = TOWN_HALF - C.radius - 2;
            P.p.x = Math.max(-lim, Math.min(lim, P.p.x)); P.p.z = Math.max(-lim, Math.min(lim, P.p.z));
            if (moving) { let want = Math.atan2(inp.wx, inp.wz), dA = Math.atan2(Math.sin(want - P.facing), Math.cos(want - P.facing)); P.facing += Math.max(-C.turn * dt, Math.min(C.turn * dt, dA)); }
        }

        // 镜头：从头部往后、往上退，碰到盒子就收近，离开再慢慢退回去
        // 线段（起点 o，方向 d，长度 0 到 1）对盒子列表，返回最近的相交位置，没有返回 1。e 是盒子放大量
        function townRay(o, d, list, e0) {
            let best = 1;
            list.forEach(function (b) {
                let e = (e0 > 0 && o[0] > b.x0 - e0 && o[0] < b.x1 + e0 && o[1] > b.y0 - e0 && o[1] < b.y1 + e0 && o[2] > b.z0 - e0 && o[2] < b.z1 + e0) ? 0.02 : e0, lo = 0, hi = 1,
                    mn = [b.x0 - e, b.y0 - e, b.z0 - e], mx = [b.x1 + e, b.y1 + e, b.z1 + e];
                for (let a = 0; a < 3; a++) {
                    if (Math.abs(d[a]) < 1e-6) { if (o[a] < mn[a] || o[a] > mx[a]) return; continue; }
                    let t1 = (mn[a] - o[a]) / d[a], t2 = (mx[a] - o[a]) / d[a]; if (t1 > t2) { let s = t1; t1 = t2; t2 = s; }
                    lo = Math.max(lo, t1); hi = Math.min(hi, t2); if (lo > hi) return;
                }
                if (lo > 0.001 && lo < best) best = lo;
            });
            return best;
        }
        // 镜头：从头部沿鼠标方向往后、往上退；碰到楼或树冠就收近，收到最小距离后不再近，
        // 改成抬高、并把镜头朝向慢慢转到对准猫（挤得越紧越对准），所以猫整只都在画面里。鼠标设的朝向存着，画完还原。
        function townCamera(P, dt) {
            let C = TOWN_CFG, dir0 = chaseCamDir(), back = 30, up = 5;
            town.userEuler = camera.rotation.clone();
            let hx = P.p.x, hy = P.p.y + C.head, hz = P.p.z, list = town.world.boxes.concat(town.world.camBoxes);
            let rot = function (off) { let c = Math.cos(off), s = Math.sin(off); return { x: dir0.x * c + dir0.z * s, y: dir0.y, z: -dir0.x * s + dir0.z * c }; };
            let shoot = function (off) { let d = rot(off), tx = -d.x * back, ty = -d.y * back + up, tz = -d.z * back; return { tx: tx, ty: ty, tz: tz, len: Math.hypot(tx, ty, tz), t: Math.min(townRay([hx, hy, hz], [tx, ty, tz], list, 1.2), townRay([hx, P.p.y + 3, hz], [tx, ty, tz], list, 1.2)) }; };   // 头和腰两个起点都得通，猫身才不会被矮一点的东西挡住
            // 先看鼠标方向后面够不够宽敞；不够就从近到远试着往两边转，转到能退到足够远的那个方向（镜头绕到猫的侧面，而不是钻进墙）
            let want = 0, r0 = shoot(0);
            if (r0.t * r0.len < C.camGood) {
                let bestOff = 0, bestLen = r0.t * r0.len, found = false;
                [0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.4, -1.4, 1.75, -1.75, 2.1, -2.1, 2.5, -2.5].some(function (off) {
                    let r = shoot(off), l = r.t * r.len;
                    if (l > bestLen + 0.5) { bestLen = l; bestOff = off; }
                    if (l >= C.camGood) { want = off; found = true; return true; }
                });
                if (!found) want = bestOff;
                if (town.camWant !== undefined && Math.abs(town.camWant - want) < 0.36 && Math.abs(want) > 0) want = town.camWant;   // 别在两个方向之间来回跳
            }
            town.camWant = want;
            town.camOff = (town.camOff || 0) + (want - (town.camOff || 0)) * Math.min(1, dt * 5);
            let off = town.camOff, r = shoot(off), tx = r.tx, ty = r.ty, tz = r.tz, len = r.len;
            let wantK = Math.max(0.05, r.t - 0.04);
            town.camK = wantK < town.camK ? wantK : town.camK + (wantK - town.camK) * Math.min(1, dt * 3);
            let k = town.camK, minK = C.camMin / len, blend = Math.min(1, Math.abs(off) * 2), lift = 0;
            if (k < minK) { let sq = (minK - k) / minK; lift = Math.min(26, sq * len * 0.9); blend = Math.max(blend, Math.min(1, sq * 2.2)); k = minK; }
            camera.position.set(hx + tx * k, Math.max(1.5, hy + ty * k + lift), hz + tz * k);
            if (blend > 0) {
                let qU = camera.quaternion.clone(); camera.lookAt(P.p.x, P.p.y + 5.5, P.p.z);
                let qL = camera.quaternion.clone(); camera.quaternion.copy(qU.slerp(qL, blend));
            }
            town.body.visible = true;
        }

        function townInput() {
            let dir = new THREE.Vector3(); camera.getWorldDirection(dir); dir.y = 0; if (dir.lengthSq() < 1e-6) dir.set(0, 0, -1); dir.normalize();
            let side = new THREE.Vector3(-dir.z, 0, dir.x), fwd = 0, strafe = 0;
            if (keys['w']) fwd += 1; if (keys['s']) fwd -= 1; if (keys['a']) strafe -= 1; if (keys['d']) strafe += 1;
            if (fwd === 0 && strafe === 0) { fwd = -tMove.y; strafe = tMove.x; }
            let mx = dir.x * fwd + side.x * strafe, mz = dir.z * fwd + side.z * strafe, n = Math.hypot(mx, mz);
            let held = !!(keys[' '] || touchBtn.jump), press = held && !town.jumpWas; town.jumpWas = held;
            if (touchBtn.jump) touchBtn.jump = false;   // 触屏的跳是点一下，按一次算一次
            return { wx: n > 1 ? mx / n : mx, wz: n > 1 ? mz / n : mz, run: !!keys['shift'] || (n > 0.92 && Math.hypot(tMove.x, tMove.y) > 0.95), jumpPress: press, jumpHeld: held };
        }

        function townEnter() {
            if (town) return;
            nav('none');
            document.getElementById('ui-layer').classList.add('hidden');
            document.getElementById('night-hud').classList.add('hidden');
            document.getElementById('blaze-hud').classList.remove('hidden');
            if (blaze) { try { blazeExit(); } catch (e) { } }
            if (race) { try { raceExit(); } catch (e) { } }
            if (jail) { try { jailExit(); } catch (e) { } }
            if (dodge) { try { dodgeExit(); } catch (e) { } }
            if (nm) { try { nmTeardown(); } catch (e) { } }
            ensureScene(); clearMazeMeshes();
            scene.background = new THREE.Color(0x9fd3f2); scene.fog = new THREE.FogExp2(0xbfe3f5, 0.0008);
            town = { on: true, group: new THREE.Group(), meshes: [], world: { boxes: [], camBoxes: [], roofs: [] }, raf: null, last: performance.now(), camK: 1, jumpWas: false, hudT: 0, animT: 0, spd: 0 };
            scene.add(town.group);
            townBuildScene();
            let sp = townSpawn();
            town.P = { p: new THREE.Vector3(sp.x, sp.y, sp.z), v: { x: 0, z: 0 }, vy: 0, onGround: true, coyote: 0, buffer: 0, facing: sp.facing, jumped: false };
            town.body = raceMakeBody(mySkinColor(RACE_COLORS[0]), 0, true, gState.acc, myFace());
            town.group.add(town.body);
            camera.rotation.set(-0.22, sp.facing + Math.PI, 0);
            document.body.onmousedown = function (e) {
                if (!town) return;
                if (e.target && e.target.closest && (e.target.closest('button') || e.target.closest('#sys-modal'))) return;
                if (!document.pointerLockElement) safeLockPointer();
            };
            nmTouchUI(true);
            let jb = document.getElementById('race-jump-btn'); if (jb) { jb.innerText = '跳'; jb.style.display = gState.control === 'pad' ? 'flex' : 'none'; }
            let ex = document.getElementById('blaze-exit-btn'); if (ex) ex.onclick = townExit;
            nmHudText('猫盾小镇　丑版 0A', kTxt('WASD 走　Shift 跑　空格 跳　鼠标转视角', '摇杆走　跳按钮　右半屏拖动转视角'));
            bgmStart();
            townLoop();
        }
        function townLoop() {
            if (!town) return;
            town.raf = requestAnimationFrame(townLoop);
            if (introFrozen()) { town.last = performance.now(); return; }
            let now = performance.now(), dt = Math.min(0.5, (now - town.last) / 1000); town.last = now;   // 卡的时候按真实经过时间补，最多补半秒；物理一直按 1/60 秒一步
            townFrame(dt, false);
        }
        function townFrame(dt, noRender) {
            dt = Math.min(0.5, dt);
            let inp = townInput(), n = Math.max(1, Math.ceil(dt / (1 / 60))), h = dt / n, P = town.P;
            for (let i = 0; i < n; i++) { townStep(P, i === 0 ? inp : { wx: inp.wx, wz: inp.wz, run: inp.run, jumpPress: false, jumpHeld: inp.jumpHeld }, h); }
            town.spd = Math.hypot(P.v.x, P.v.z);
            let b = town.body; b.position.set(P.p.x, P.p.y, P.p.z); b.rotation.y = P.facing;
            let u = b.userData, run = Math.min(1, town.spd / TOWN_CFG.run); town.animT += dt * (2 + run * 16);
            if (u.legs) { let sw = P.onGround ? 1 : 0.2; u.legs[0].rotation.x = Math.sin(town.animT) * 0.9 * run * sw; u.legs[1].rotation.x = -Math.sin(town.animT) * 0.9 * run * sw; }
            if (u.arms) { u.arms[0].rotation.x = -Math.sin(town.animT) * 0.7 * run; u.arms[1].rotation.x = Math.sin(town.animT) * 0.7 * run; }
            try { tickAccStarOrbit(u, dt); } catch (e) { }
            townCamera(P, dt);
            // 楼顶的 67 猫盾：走近了头上冒 67（只是个彩蛋，没别的用）
            let m = town.world.mark67; if (m) { let d = Math.hypot(P.p.x - m.x, P.p.z - m.z, (P.p.y - m.y) * 0.5); town.say67 = d < 60; if (town.say67 && !town.bubble) { town.bubble = nightMakeLabel('67', 0xffd45a, false); town.bubble.position.set(m.x, m.y + 22, m.z); town.group.add(town.bubble); town.meshes.push(town.bubble); } if (town.bubble) town.bubble.visible = town.say67; }
            town.hudT -= dt;
            if (town.hudT <= 0) { town.hudT = 0.25; let e = document.getElementById('blaze-round'); if (e) e.innerText = '位置 ' + Math.round(P.p.x / TOWN_U) + ', ' + Math.round(P.p.z / TOWN_U) + ' 米　高 ' + (P.p.y / TOWN_U).toFixed(1) + ' 米　速度 ' + (town.spd / TOWN_U).toFixed(1) + ' 米每秒'; }
            if (!noRender) renderer.render(scene, camera);
            if (town.userEuler) camera.rotation.copy(town.userEuler);
        }
        function townExit() {
            if (!town) return;
            if (town.raf) cancelAnimationFrame(town.raf);
            if (document.pointerLockElement) document.exitPointerLock();
            scene.remove(town.group); town = null;
            nmTouchUI(false); bgmStop();
            document.body.onmousedown = null;
            document.getElementById('blaze-hud').classList.add('hidden');
            let ex = document.getElementById('blaze-exit-btn'); if (ex) ex.onclick = blazeExit;
            nav('screen-lobby');
        }
