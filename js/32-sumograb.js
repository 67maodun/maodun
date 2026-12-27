        // ══════════════════════════════════════════════════════════
        //  推推乐：掉下去能扒住台边爬回来（作者 12-27）
        //  被推出台边、离边很近，自动用爪子扒住，挂在边上。跳一下或往台里推就爬，约 1 秒爬上来。
        //  最多挂 3 秒会累掉下去。台上的人走到爪子旁边就能踩掉。
        //  同一个人 5 秒内只能扒一次；被大锤、弹簧、抱住、吹风机这种大力打飞的扒不住。
        //  谁归我模拟谁由我判；挂着的状态跟着 NM_ME、NM_W 的 h 字段带给别人，踩人走 NM_EV 的 stomp。
        //  所有人规则一样，AI 也会扒会爬会踩，踩谁看谁近，不专踩真人。
        // ══════════════════════════════════════════════════════════
        const SUMO_GRAB = { reach: 9, cd: 5, hangMax: 3, climbT: 1.0, bigGap: 1.2, stompR: 7.5, drop: 5 };

        function sumoEdgeGrab(g, a, dt) {
            if (a.hang) return true;
            if (a.p.y > -0.5 || a.p.y < -22 || a.vy > 0) return false;
            if (g.clock - (a.grabAt === undefined ? -99 : a.grabAt) < SUMO_GRAB.cd) return false;
            if (g.clock - (a.bigT === undefined ? -99 : a.bigT) < SUMO_GRAB.bigGap) return false;
            let best = null;
            for (let r = 3; r <= SUMO_GRAB.reach && !best; r += 3) for (let k = 0; k < 16; k++) {
                let an = k * Math.PI / 8, x = a.p.x + Math.cos(an) * r, z = a.p.z + Math.sin(an) * r;
                let y = NM_DEFS.sumo.groundAt(g, x, z, 0);
                if (y > -1e8) { best = { x: x, z: z, y: y, r: r }; break; }
            }
            if (!best) return false;
            let nx = best.x - a.p.x, nz = best.z - a.p.z, n = Math.hypot(nx, nz) || 1; nx /= n; nz /= n;
            a.grabAt = g.clock;
            a.hang = { t: 0, cl: 0, climbing: false, nx: nx, nz: nz, ex: best.x, ez: best.z, gy: best.y, aiGo: 0.5 + Math.random() * 1.4 };
            a.p.set(best.x - nx * 2.5, best.y - SUMO_GRAB.drop, best.z - nz * 2.5);
            a.vy = 0; a.kx = a.kz = a.mvx = a.mvz = 0; a.onGround = false;
            a.facing = Math.atan2(nx, nz);
            nmBurst(best.x, best.y, best.z, 0xffee58);
            if (a.isPlayer) { blazeFlash('扒住了！跳一下爬上去'); sfxChime(1); }
            return true;
        }

        function sumoHangStep(a, w, dt) {
            let g = nm, h = a.hang;
            a.kx = a.kz = a.mvx = a.mvz = 0; a.vy = 0;
            if (a.actCd > 0) a.actCd -= dt;
            if (!h.climbing) {
                h.t += dt;
                let up = !!w.jump || (w.x * h.nx + w.z * h.nz) > 0.5 || (!a.isPlayer && h.t > h.aiGo);
                if (h.t >= SUMO_GRAB.hangMax) { a.hang = null; a.vy = -5; if (a.isPlayer) blazeFlash('没力气了'); return; }
                if (up) { h.climbing = true; h.cl = 0; }
            } else {
                h.cl += dt / SUMO_GRAB.climbT;
                let c = Math.min(1, h.cl), x0 = h.ex - h.nx * 2.5, z0 = h.ez - h.nz * 2.5, y0 = h.gy - SUMO_GRAB.drop;
                let x1 = h.ex + h.nx * 5, z1 = h.ez + h.nz * 5;
                a.p.set(x0 + (x1 - x0) * c, y0 + (h.gy - y0) * Math.min(1, c * 1.15) + Math.sin(c * Math.PI) * 3, z0 + (z1 - z0) * c);
                if (c >= 1) {
                    a.hang = null; a.p.set(x1, h.gy, z1); a.onGround = true; a.coyote = 0.1;
                    if (a.isPlayer) blazeFlash('爬上来了');
                }
            }
        }

        function sumoHangPose(a) { return !!(a.hang || a.hangVis); }
        function sumoHangRelease(v, by, g) {
            if (nmMine(v)) {
                if (!v.hang) return;
                v.hang = null; v.vy = -12; v.lastHitBy = by.idx; v.lastHitT = g.clock;
                nmBurst(v.p.x, v.p.y, v.p.z, 0xffee58);
                if (v.isPlayer) blazeFlash('被踩了');
            } else if (g.net) bc.postMessage({ type: 'NM_EV', target: '*', sender: gState.id, mode: g.mode, ev: 'stomp', to: v.idx, by: by.idx });
        }
        // 台上的人走到爪子边上就踩：谁归我模拟，谁来判
        function sumoStompTick(g, dt) {
            g.actors.forEach(function (s) {
                if (s.out || !nmMine(s) || s.hang || !s.onGround) return;
                s.stompCd = (s.stompCd || 0) - dt; if (s.stompCd > 0) return;
                for (let i = 0; i < g.actors.length; i++) {
                    let v = g.actors[i];
                    if (v === s || v.out || !sumoHangPose(v)) continue;
                    if (Math.hypot(s.p.x - v.p.x, s.p.z - v.p.z) < SUMO_GRAB.stompR && s.p.y > v.p.y + 2) {
                        s.stompCd = 0.6; s.gestureT = 0.3; sumoHangRelease(v, s, g); break;
                    }
                }
            });
        }
        // AI：附近有人挂着，一半的 AI 脾气会去踩，走到爪子旁边（站在台上）就停
        function sumoAiStomp(g, a) {
            if (a.stompLike === undefined) a.stompLike = Math.random();
            if (a.stompLike < 0.45 || a.hang) return null;
            let best = null, bd = 30;
            g.actors.forEach(function (v) {
                if (v === a || v.out || !sumoHangPose(v)) return;
                let d = Math.hypot(v.p.x - a.p.x, v.p.z - a.p.z); if (d < bd) { bd = d; best = v; }
            });
            if (!best) return null;
            let dc = Math.hypot(a.p.x, a.p.z);
            let tx = best.p.x, tz = best.p.z, d = Math.hypot(tx - a.p.x, tz - a.p.z) || 1;
            let w = { x: 0, z: 0, jump: false, act: false, held: false, item: false };
            if (d > SUMO_GRAB.stompR - 1.2) { w.x = (tx - a.p.x) / d; w.z = (tz - a.p.z) / d; }
            return w;
        }
        function sumoGrabHangArms(u, a, t) {
            if (!u.arms) return;
            if (!u.arms) return;
            let climbing = a.hang && a.hang.climbing;
            u.arms.forEach(function (sh) {
                if (!sh.userData.hangArm) {
                    let g = new THREE.Group();
                    let bar = new THREE.Mesh(new THREE.BoxGeometry(1.5, 6.5, 1.5), new THREE.MeshLambertMaterial({ color: 0xffeb3b })); bar.position.y = -3.4; g.add(bar);
                    let claw = new THREE.Mesh(new THREE.SphereGeometry(1.9, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff })); claw.position.y = -7; g.add(claw);
                    [-0.9, 0, 0.9].forEach(function (x) { let t = new THREE.Mesh(new THREE.ConeGeometry(0.4, 1.6, 5), new THREE.MeshBasicMaterial({ color: 0xff1744 })); t.position.set(x, -8.4, 0); t.rotation.z = Math.PI; g.add(t); });
                    sh.add(g); sh.userData.hangArm = g;
                }
                sh.userData.hangArm.visible = true; sh.userData.hangT = nm.clock;
            });
            u.arms[0].rotation.x = -2.9 + (climbing ? Math.sin(t * 14) * 0.5 : Math.sin(t * 5) * 0.08);
            u.arms[1].rotation.x = -2.9 + (climbing ? -Math.sin(t * 14) * 0.5 : Math.sin(t * 5 + 1) * 0.08);
        }
