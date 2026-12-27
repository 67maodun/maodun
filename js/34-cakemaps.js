        // ══════════════════════════════════════════════════════════
        //  松饼大作战的几张地图（作者 12-27）：每局按种子挑一张，联机每台机器挑得一样。
        //  老广场（楼和矮台，原来那张）、小巷（一道道墙，留缺口，躲在墙后安全）、
        //  风车广场（中间一个大风车，四角小风车，扇叶转着推人）、台子堆（一堆矮台子，抢高处）。
        //  自由混战，没有队伍，不用量胜率。风车转得慢，看得出节奏，算准时机能穿过去。
        // ══════════════════════════════════════════════════════════
        const CAKE_MAPS = ['老广场', '小巷', '风车广场', '台子堆'];
        let cakeMills = [];
        function cakeMapPick() { return Math.floor(seededRandom() * CAKE_MAPS.length); }

        function cakeSetWall(x, z, h, col, topCol) {
            let old = maze[0][z] && maze[0][z][x];
            if (!old || old.type !== 0) return false;
            if (old.mesh) { scene.remove(old.mesh); let wi = walkableMeshes.indexOf(old.mesh); if (wi > -1) walkableMeshes.splice(wi, 1); }
            let g = new THREE.Group();
            let body = new THREE.Mesh(new THREE.BoxGeometry(TILE * 0.98, h, TILE * 0.98), new THREE.MeshLambertMaterial({ color: col }));
            body.position.y = h / 2; g.add(body);
            let cap = new THREE.Mesh(new THREE.BoxGeometry(TILE * 1.04, 1.6, TILE * 1.04), new THREE.MeshLambertMaterial({ color: topCol || 0x5d4037 }));
            cap.position.y = h + 0.8; g.add(cap);
            g.position.set(x * TILE, 0, z * TILE); scene.add(g);
            maze[0][z][x] = { type: 1, mesh: g };
            return true;
        }

        // 小巷：横竖几道墙，每道留 3 个缺口，缺口位置按种子定
        function cakeMapAlley() {
            let mid = Math.floor(mSize / 2), lines = [-10, -5, 0, 5, 10], cols = [0xa1887f, 0xbcaaa4, 0xef9a9a, 0x90a4ae, 0xffcc80];
            lines.forEach(function (off, li) {
                let gaps = [0, 1, 2].map(function () { return 4 + Math.floor(seededRandom() * (mSize - 8)); });
                for (let t = 4; t < mSize - 4; t++) {
                    if (gaps.some(function (g) { return Math.abs(t - g) <= 1; })) continue;
                    if (Math.hypot(t - mid, off) < 3) continue;   // 正中留空地
                    if (li % 2 === 0) cakeSetWall(t, mid + off, 16, cols[li % cols.length]);
                    else cakeSetWall(mid + off, t, 16, cols[li % cols.length]);
                }
            });
        }

        // 风车：中间一个大的，四角各一个小的。柱子是实心的，扇叶是转着的横条
        function cakeMakeMill(cx, cz, arm, spd, phase, col) {
            let g = new THREE.Group();
            let post = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.2, 22, 10), new THREE.MeshLambertMaterial({ color: 0xd7ccc8 }));
            post.position.y = 11; g.add(post);
            let hub = new THREE.Group(); hub.position.set(0, 20, 0); g.add(hub);
            for (let i = 0; i < 4; i++) {
                let b = new THREE.Mesh(new THREE.BoxGeometry(arm, 9, 2.2), new THREE.MeshLambertMaterial({ color: col }));
                b.position.set(arm / 2, 0, 0); let pv = new THREE.Group(); pv.rotation.y = i * Math.PI / 2; pv.add(b); hub.add(pv);
                let tip = new THREE.Mesh(new THREE.BoxGeometry(5, 9.6, 2.6), new THREE.MeshLambertMaterial({ color: 0xffffff })); tip.position.set(arm - 2.5, 0, 0); pv.add(tip);
            }
            g.position.set(cx, 0, cz); scene.add(g);
            cakeMills.push({ x: cx, z: cz, arm: arm, spd: spd, phase: phase, mesh: g, hub: hub });
        }
        function cakeMapMill() {
            let mid = Math.floor(mSize / 2);
            cakeSetWall(mid, mid, 22, 0xd7ccc8, 0xd7ccc8);
            cakeMakeMill(mid * TILE, mid * TILE, 58, 0.85, 0, 0xef5350);
            [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(function (q, i) {
                if (cakeSetWall(mid + q[0], mid + q[1], 22, 0xd7ccc8, 0xd7ccc8)) cakeMakeMill((mid + q[0]) * TILE, (mid + q[1]) * TILE, 34, (i % 2 ? 1 : -1) * 1.1, i, 0x42a5f5);
            });
        }
        // 一个角度下四片扇叶的端点（2D）
        function cakeMillAngle(m) { return m.phase + cake.clock * m.spd; }
        function cakeMillTick(dt) {
            if (!cakeMills.length || !cake) return;
            cakeMills.forEach(function (m) { m.hub.rotation.y = -cakeMillAngle(m); });
            cake.actors.forEach(function (a) {
                if (a.out || !cakeMine(a)) return;
                m_loop: for (let k = 0; k < cakeMills.length; k++) {
                    let m = cakeMills[k], dx = a.p.x - m.x, dz = a.p.z - m.z, d = Math.hypot(dx, dz);
                    if (d > m.arm + 4) continue;
                    if (!a.isPlayer && d < m.arm * 0.85) { blazeStep(a, dx / (d || 1) * 24 * dt, dz / (d || 1) * 24 * dt); }   // AI 别赖在风车底下
                    if (a.p.y > 10) continue;
                    let ang = cakeMillAngle(m);
                    for (let i = 0; i < 4; i++) {
                        let th = ang + i * Math.PI / 2, ux = Math.cos(th), uz = Math.sin(th);
                        let t = dx * ux + dz * uz; if (t < 3 || t > m.arm) continue;
                        let perp = -dx * uz + dz * ux;   // 点到这片叶子的有符号距离
                        if (Math.abs(perp) < 4.2) {
                            // 扇叶转着扫过：往它前进的那一侧推开
                            let sgn = (m.spd >= 0 ? 1 : -1) * (perp >= 0 ? -1 : 1) * -1;
                            let nx = -uz * sgn, nz = ux * sgn, push = 150 * dt;
                            blazeStep(a, nx * push, nz * push);
                            if (a.isPlayer && (a.millMsg || 0) < cake.clock) { a.millMsg = cake.clock + 3; blazeFlash('被风车扇叶推开了'); }
                            break m_loop;
                        }
                    }
                }
            });
        }
        function cakeMillsClear() { cakeMills.forEach(function (m) { scene.remove(m.mesh); disposeObject(m.mesh); }); cakeMills = []; }
