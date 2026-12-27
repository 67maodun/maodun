        // ══════════════════════════════════════════════════════════
        //  躲避球大场地（作者 12-27）：更宽，场上有掩体、柱子，每边一块高地。
        //  经典场地照旧留着，每场开局随机一种，房主把 big 放进 DODGE_START。
        //  摆法全是按场地大小算出来的定值，各机器一样，不用联机同步。
        //  两队按点对称（x、z 都取反）摆，一样多一样高。
        // ══════════════════════════════════════════════════════════
        const DODGE_BIG = { W: 360, ramp: 22, platH: 6, platHx: 24, platHz: 24 };

        function dodgeBigLayout(W, L) {
            let Lh = L / 2, boxes = [], plats = [];
            // [x, z, 半宽, 半深, 高, 种类]，只写队伍0 这半边（z<0），下面按点对称搬到对面
            [[-0.27, -0.30, 8, 8, 9, 'crate'], [0.27, -0.30, 8, 8, 9, 'crate'], [0, -0.55, 11, 6, 9, 'crate'],
            [-0.30, -0.78, 6, 6, 9, 'crate'], [0.12, -0.14, 2.6, 2.6, 18, 'pillar'], [-0.12, -0.14, 2.6, 2.6, 18, 'pillar']].forEach(function (q) {
                let b = { x: q[0] * W, z: q[1] * Lh, hx: q[2], hz: q[3], h: q[4], kind: q[5] };
                boxes.push(b, { x: -b.x, z: -b.z, hx: b.hx, hz: b.hz, h: b.h, kind: b.kind });
            });
            plats.push({ x: 0.34 * W, z: -0.45 * Lh, hx: DODGE_BIG.platHx, hz: DODGE_BIG.platHz, h: DODGE_BIG.platH, dir: 1 });   // 斜坡朝中线（z 变大）
            plats.push({ x: -0.34 * W, z: 0.45 * Lh, hx: DODGE_BIG.platHx, hz: DODGE_BIG.platHz, h: DODGE_BIG.platH, dir: -1 });
            return { boxes: boxes, plats: plats };
        }

        // 脚下地面高度：高地平台上是 h，斜坡上线性往下
        function dodgeGroundH(x, z) {
            if (!dodge || !dodge.plats) return 0;
            let best = 0;
            for (let i = 0; i < dodge.plats.length; i++) {
                let p = dodge.plats[i];
                if (Math.abs(x - p.x) > p.hx) continue;
                let edge = p.z + p.dir * p.hz, beyond = (z - edge) * p.dir;   // 超出中线那一边的距离
                let h = 0;
                if (Math.abs(z - p.z) <= p.hz) h = p.h;
                else if (beyond > 0 && beyond < DODGE_BIG.ramp) h = p.h * (1 - beyond / DODGE_BIG.ramp);
                if (h > best) best = h;
            }
            return best;
        }

        // 人撞掩体：矮过箱子高度就被推出去（跳起来高过去就能踩上去）；高地侧面是悬崖，斜坡那面进得去
        function dodgeObstPush(a) {
            let r = 3.2;
            dodge.obst.forEach(function (b) {
                if (a.p.y >= b.h - 1.2) return;
                let dx = a.p.x - b.x, dz = a.p.z - b.z, ox = b.hx + r - Math.abs(dx), oz = b.hz + r - Math.abs(dz);
                if (ox <= 0 || oz <= 0) return;
                if (ox < oz) a.p.x += (dx >= 0 ? 1 : -1) * ox; else a.p.z += (dz >= 0 ? 1 : -1) * oz;
            });
            dodge.plats.forEach(function (p) {
                if (a.p.y >= p.h - 1.2) return;
                let dx = a.p.x - p.x, dz = a.p.z - p.z, ox = p.hx + r - Math.abs(dx), oz = p.hz + r - Math.abs(dz);
                if (ox <= 0 || oz <= 0) return;
                if (dz * p.dir > 0 && Math.abs(dx) < p.hx) return;   // 从斜坡那一面上去
                if (ox < oz) a.p.x += (dx >= 0 ? 1 : -1) * ox; else a.p.z += (dz >= 0 ? 1 : -1) * oz;
            });
        }

        // 球撞掩体：弹开、变慢，球速太小就落地
        function dodgeBallObst(b) {
            if (!dodge || !dodge.obst) return;
            let hit = function (bx, bz, hx, hz, h) {
                if (b.p.y > h + 3.5) return;
                let dx = b.p.x - bx, dz = b.p.z - bz, ox = hx + 3.5 - Math.abs(dx), oz = hz + 3.5 - Math.abs(dz);
                if (ox <= 0 || oz <= 0) return;
                if (ox < oz) { b.p.x += (dx >= 0 ? 1 : -1) * ox; b.vel.x *= -0.45; } else { b.p.z += (dz >= 0 ? 1 : -1) * oz; b.vel.z *= -0.45; }
                b.vel.y *= 0.6;
            };
            dodge.obst.forEach(function (o) { hit(o.x, o.z, o.hx, o.hz, o.h); });
            dodge.plats.forEach(function (p) { if (b.p.y < p.h - 1) hit(p.x, p.z, p.hx, p.hz, p.h); });
        }

        // AI 卡在掩体后面：停了快一秒就往旁边绕一小段
        function dodgeAiUnstick(a, dt) {
            if (!dodge.obst) return;
            a.stuckT = (a.stuckT || 0) + dt;
            if (a.sideT > 0) { a.sideT -= dt; a.p.x += a.sideDir * blazeSpeed(a) * dt; dodgeClampCourt(a); return; }
            if (a.stuckT >= 0.8) {
                let moved = Math.hypot(a.p.x - (a.lastSx || 0), a.p.z - (a.lastSz || 0));
                a.lastSx = a.p.x; a.lastSz = a.p.z; a.stuckT = 0;
                if (moved < 2 && !a.holdStill) { a.sideT = 0.8; a.sideDir = Math.random() < 0.5 ? -1 : 1; }
            }
        }

        function dodgeBuildBig(court) {
            let L = DODGE.courtL, W = DODGE.courtW, lay = dodgeBigLayout(W, L);
            dodge.obst = lay.boxes; dodge.plats = lay.plats;
            let mat = function (c) { return new THREE.MeshLambertMaterial({ color: c }); };
            let add = function (geo, m, x, y, z) { let o = new THREE.Mesh(geo, m); o.position.set(x, y, z); court.add(o); return o; };
            lay.boxes.forEach(function (b) {
                if (b.kind === 'pillar') {
                    add(new THREE.CylinderGeometry(b.hx, b.hx * 1.15, b.h, 10), mat(0x78909c), b.x, b.h / 2, b.z);
                    add(new THREE.CylinderGeometry(b.hx * 1.25, b.hx * 1.25, 1.2, 10), mat(0xffb74d), b.x, b.h, b.z);
                } else {
                    add(new THREE.BoxGeometry(b.hx * 2, b.h, b.hz * 2), mat(0xc9a26b), b.x, b.h / 2, b.z);
                    add(new THREE.BoxGeometry(b.hx * 2 + 0.6, 1, b.hz * 2 + 0.6), mat(0x8d6e63), b.x, b.h, b.z);
                    add(new THREE.BoxGeometry(b.hx * 2 + 0.2, 1.1, b.hz * 2 + 0.2), mat(0x8d6e63), b.x, b.h * 0.45, b.z);
                }
            });
            lay.plats.forEach(function (p) {
                let col = p.dir > 0 ? 0x42758b : 0xae655a;
                add(new THREE.BoxGeometry(p.hx * 2, p.h, p.hz * 2), mat(0x546e7a), p.x, p.h / 2, p.z);
                add(new THREE.BoxGeometry(p.hx * 2 + 1, 0.8, p.hz * 2 + 1), mat(col), p.x, p.h + 0.2, p.z);
                let rl = Math.hypot(DODGE_BIG.ramp, p.h), ang = Math.atan2(p.h, DODGE_BIG.ramp);
                let ramp = add(new THREE.BoxGeometry(p.hx * 2, 0.8, rl), mat(0x90a4ae), p.x, p.h / 2, p.z + p.dir * (p.hz + DODGE_BIG.ramp / 2));
                ramp.rotation.x = p.dir * ang;
            });
            setTimeout(function () { if (dodge) blazeFlash('大场地：有掩体，每边一块高地'); }, 400);
        }
