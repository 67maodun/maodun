        // ── 好玩的 bug 角落（作者 12-28）：大厅西边三个专门留的口子，旁边各有一只猫，踩猫被打飞，猫会把人直接打进去。
        //    平时走路进不去，只能被打进去；里面能站能走，穿墙出来；掉进软垫会弹回来。主游戏其他墙照旧推不进（hubKnockOk 不管这里）。
        const BUGNOOKS = [
            { id: 'wall', kind: 'room', x: -170, z: -40, cat: [-170, -18], wall: 0x8d8a82, floor: 0xffe082, egg: '穿墙了', jump: '大厅西边：怪墙' },
            { id: 'portal', kind: 'portal', x: -170, z: 60, door: 2.6, wall: 0x141418, floor: 0x1b1b22, egg: '猫猫天堂', jump: '大厅西边：黑房子' },
            { id: 'pad', kind: 'pad', x: -225, z: 10, cat: [-203, 10], wall: 0x4fc3f7, floor: 0x81d4fa, egg: '掉出地图', jump: '大厅西边：圆软垫' },
            { id: 'yard', kind: 'yard', x: 23, z: -172, cat: [23, -172], egg: '飞檐走壁', jump: '跑酷最高处' }
        ];
        const YARD_IN = 14, YARD_OUT = 20;   // 墙圈：里面半径 14，墙厚 6
        const BUG_IN = 5, BUG_OUT = 9, BUG_PAD = 7, BUG_FENCE = 10;
        // 这一点在哪一块：'in' 里面，'ring' 墙或围栏，null 外面
        function bugNookPart(x, z) {
            for (let i = 0; i < BUGNOOKS.length; i++) {
                let n = BUGNOOKS[i], dx = Math.abs(x - n.x), dz = Math.abs(z - n.z);
                if (n.kind === 'room') { if (dx < BUG_IN && dz < BUG_IN) return 'in'; if (dx < BUG_OUT && dz < BUG_OUT) return 'ring'; }
                else if (n.kind === 'yard') { let d = Math.hypot(x - n.x, z - n.z); if (d < YARD_IN) return 'in'; if (d < YARD_OUT) return 'ring'; }
                else if (n.kind === 'portal') {   // 黑房子：墙挡着，朝南（z 大的那边）开了个门，里面能走
                    if (dx < BUG_OUT && dz < BUG_OUT && !(dx < BUG_IN && dz < BUG_IN) && !(z - n.z > 0 && dx < n.door)) return 'ring';
                } else { let d = Math.hypot(x - n.x, z - n.z); if (d < BUG_PAD) return 'in'; if (d < BUG_FENCE) return 'ring'; }
            }
            return null;
        }
        // 走路：从外面走进墙或围栏不行；已经在里面的（被打进去的）往哪走都行
        function bugNookWalkBlocks(nx, nz, px, pz) { return bugNookPart(nx, nz) && !bugNookPart(px, pz); }
        function bugNooksBuild() {
            if (!hub || hub.bugBuilt) return; hub.bugBuilt = true;
            BUGNOOKS.forEach(function (n) {
                let parts = [];
                if (n.kind === 'portal') { bugPortalBuild(n); return; }
                if (n.kind === 'yard') { bugYardBuild(n); return; }
                if (n.kind === 'room') {
                    let h = 12, t = BUG_OUT - BUG_IN;
                    parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2, 0.4, BUG_OUT * 2), col: n.floor, y: 0.2 });
                    parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2, h, t), col: n.wall, y: h / 2, z: -(BUG_OUT + BUG_IN) / 2 });
                    parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2, h, t), col: n.wall, y: h / 2, z: (BUG_OUT + BUG_IN) / 2 });
                    parts.push({ geo: new THREE.BoxGeometry(t, h, BUG_IN * 2), col: n.wall, y: h / 2, x: -(BUG_OUT + BUG_IN) / 2 });
                    parts.push({ geo: new THREE.BoxGeometry(t, h, BUG_IN * 2), col: n.wall, y: h / 2, x: (BUG_OUT + BUG_IN) / 2 });
                    if (n.id === 'wall') {   // 墙上一道裂缝，一块脱落的砖
                        parts.push({ geo: new THREE.BoxGeometry(0.8, h - 2, 0.5), col: 0x3e3b36, y: h / 2, x: 1.5, z: -BUG_OUT - 0.1 });
                        parts.push({ geo: new THREE.BoxGeometry(2.4, 1.2, 0.5), col: 0x3e3b36, y: h / 2 + 2, x: 0.4, z: -BUG_OUT - 0.1 });
                    } else {   // 展品：金底座、两只猫耳朵、一块牌子
                        parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2 + 3, 1.2, BUG_OUT * 2 + 3), col: 0x6d4c41, y: 0.6 });
                        parts.push({ geo: new THREE.ConeGeometry(3.4, 6, 4), col: n.wall, y: h + 3, x: -6, ry: 0.78 });
                        parts.push({ geo: new THREE.ConeGeometry(3.4, 6, 4), col: n.wall, y: h + 3, x: 6, ry: 0.78 });
                        parts.push({ geo: new THREE.BoxGeometry(5, 2.4, 0.5), col: 0xffffff, y: 3, z: -BUG_OUT - 1.2 });
                    }
                } else {
                    parts.push({ geo: new THREE.CylinderGeometry(BUG_PAD, BUG_PAD, 0.8, 24), col: n.floor, y: 0.4 });
                    parts.push({ geo: new THREE.CylinderGeometry(2.2, 2.2, 0.9, 16), col: 0xffffff, y: 0.5 });
                    parts.push({ geo: new THREE.TorusGeometry(BUG_PAD + 1.6, 0.5, 6, 28), col: 0xff7043, y: 3.5, rx: 1 });
                    for (let k = 0; k < 10; k++) { let a = k / 10 * 6.283; parts.push({ geo: new THREE.BoxGeometry(0.7, 3.5, 0.7), col: 0xff7043, x: Math.cos(a) * (BUG_PAD + 1.6), z: Math.sin(a) * (BUG_PAD + 1.6), y: 1.75 }); }
                }
                let m = sleepCatMerge(parts);
                if (n.kind === 'pad') m.geometry.applyMatrix4(new THREE.Matrix4());
                m.position.set(n.x, 0, n.z); m.frustumCulled = false; scene.add(m); (hub.bugMeshes = hub.bugMeshes || []).push(m);
                if (n.kind === 'pad') {   // 围栏圈是躺着的圆环：单独转一下
                    let ring = m; ring.userData.bug = 1;
                }
            });
        }
        // 猫把人直接打进去（猫盾没挡住时调用）。直线飞过去，墙不拦
        function bugNookPush(c) {
            if (!hub || !c.bugTo) return false;
            let n = c.bugTo, dx = n.x - hub.p.x, dz = n.z - hub.p.z;
            hub.knock = { x: dx / 0.45, z: dz / 0.45, t: 0.45, bug: n }; hub.bugKnocked = n; hub.bugKnockAt = performance.now();
            return true;
        }
        function bugNooksTick(dt) {
            if (!hub) return;
            if (!hub.bugBuilt) bugNooksBuild();
            let b = hub.bounce;
            if (b) {
                b.t += dt; let n = b.n;
                if (b.t < 0.7) { let u = b.t / 0.7; hub.p.x = n.x; hub.p.z = n.z; hub.p.y = -1 - 7 * Math.sin(u * Math.PI / 2); }
                else if (b.t < 1.9) { let u = (b.t - 0.7) / 1.2; hub.p.x = n.x + (b.ex - n.x) * u; hub.p.z = n.z + (b.ez - n.z) * u; hub.p.y = Math.sin(u * Math.PI) * 26; }
                else { hub.p.x = b.ex; hub.p.z = b.ez; hub.p.y = 0; hub.vy = 0; hub.bounce = null; }
                hub.vy = 0; return;
            }
            if (bugSinkTick(dt)) return;
            bugHeavenTick(dt); bugSecretTick(dt);
            if (hub.tele) return;
            if (hub.bugKnocked && hub.bugKnocked.kind === 'yard' && !hub.knock) {
                let yn = hub.bugKnocked; hub.bugKnocked = null;
                if (Math.hypot(hub.p.x - yn.x, hub.p.z - yn.z) > YARD_OUT + 1) { try { achEgg(yn.egg); } catch (e) { } bugSecretGo('wall'); }
                return;
            }
            if (!hub.bugKnocked || performance.now() - hub.bugKnockAt > 3000 || hub.knock) return;
            let n = hub.bugKnocked, inside = n.kind === 'room' ? (Math.abs(hub.p.x - n.x) < BUG_IN - 0.5 && Math.abs(hub.p.z - n.z) < BUG_IN - 0.5) : Math.hypot(hub.p.x - n.x, hub.p.z - n.z) < BUG_PAD - 0.5;
            if (!inside) return;
            hub.bugKnocked = null;
            try { achEgg(n.egg); } catch (e) { }
            if (n.kind === 'pad') {
                let ax = n.cat[0] - n.x, az = n.cat[1] - n.z, l = Math.hypot(ax, az) || 1;
                hub.bounce = { n: n, t: 0, ex: n.x - ax / l * (BUG_FENCE + 5), ez: n.z - az / l * (BUG_FENCE + 5) };   // 落在软垫另一边，离猫远，不会又被踩一次
                try { sfxPlay([260, 380, 560, 840], 0.22, 0.1, 'sine'); blazeFlash('软垫把你弹回来了'); } catch (e) { }
            } else { try { blazeFlash(n.id === 'wall' ? '你被打进墙里了' : '你住进展品里了'); } catch (e) { } }
        }

        // ── 黑房子和猫猫天堂（作者 12-28）──
        // 大厅西边一座黑房子，朝南有个门，里面黑乎乎看不见，地上其实是一个转着的传送门。踩上去白光一闪，到了一片白云上的猫猫天堂：
        // 十几只醒着的小猫随便逛，能摸；有个按钮按了天上下小鱼干雨，自己和猫都能吃。粉色的出口踩一下回黑房子门口，复位键也回得去。
        const HEAVEN = { x: -440, z: 440, r: 46 };
        function bugFade(on, cb) {
            let e = document.getElementById('hub-fade');
            if (!e) { e = document.createElement('div'); e.id = 'hub-fade'; e.style.cssText = 'position:fixed; left:0; top:0; right:0; bottom:0; background:#fff; opacity:0; pointer-events:none; z-index:60; transition:opacity .35s;'; document.body.appendChild(e); }
            e.style.opacity = on ? '1' : '0';
            if (cb) setTimeout(cb, on ? 380 : 0);
        }
        function bugPortalBuild(n) {
            let h = 14, t = BUG_OUT - BUG_IN, parts = [];
            parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2, 0.4, BUG_OUT * 2), col: n.floor, y: 0.2 });
            parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2, h, t), col: n.wall, y: h / 2, z: -(BUG_OUT + BUG_IN) / 2 });
            parts.push({ geo: new THREE.BoxGeometry(t, h, BUG_IN * 2), col: n.wall, y: h / 2, x: -(BUG_OUT + BUG_IN) / 2 });
            parts.push({ geo: new THREE.BoxGeometry(t, h, BUG_IN * 2), col: n.wall, y: h / 2, x: (BUG_OUT + BUG_IN) / 2 });
            let sw = BUG_OUT - n.door;   // 南墙：门两边各一段
            parts.push({ geo: new THREE.BoxGeometry(sw, h, t), col: n.wall, y: h / 2, z: (BUG_OUT + BUG_IN) / 2, x: -(BUG_OUT + n.door) / 2 });
            parts.push({ geo: new THREE.BoxGeometry(sw, h, t), col: n.wall, y: h / 2, z: (BUG_OUT + BUG_IN) / 2, x: (BUG_OUT + n.door) / 2 });
            parts.push({ geo: new THREE.BoxGeometry(n.door * 2, h - 8, t), col: n.wall, y: h - (h - 8) / 2, z: (BUG_OUT + BUG_IN) / 2 });   // 门上面
            parts.push({ geo: new THREE.BoxGeometry(BUG_OUT * 2 + 1, 1.2, BUG_OUT * 2 + 1), col: 0x0c0c10, y: h + 0.6 });   // 屋顶
            parts.push({ geo: new THREE.BoxGeometry(6, 1.6, 0.5), col: 0xffffff, y: 9.6, z: BUG_OUT + 0.4, x: 0 });   // 门楣上一块白牌子
            parts.push({ geo: new THREE.BoxGeometry(1, 0.9, 0.5), col: 0x141418, y: 9.6, z: BUG_OUT + 0.7, x: -1.6 });
            let m = sleepCatMerge(parts); m.position.set(n.x, 0, n.z); m.frustumCulled = false; scene.add(m); (hub.bugMeshes = hub.bugMeshes || []).push(m);
            // 地上转着的传送门：自己亮（不受光），转着转着变色
            let sw2 = new THREE.Mesh(new THREE.CylinderGeometry(3, 3, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0xff80ab }));
            sw2.position.set(n.x, 0.55, n.z); scene.add(sw2); (hub.bugMeshes = hub.bugMeshes || []).push(sw2); n.swirl = sw2;
            let sw3 = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.35, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffffff }));
            sw3.rotation.x = Math.PI / 2; sw3.position.set(n.x, 0.8, n.z); scene.add(sw3); (hub.bugMeshes = hub.bugMeshes || []).push(sw3); n.swirl2 = sw3;
        }
        // 第一次进才建：白云地面、彩虹、十几只醒着的猫、粉色出口
        function bugHeavenBuild() {
            if (hub.heaven) return hub.heaven;
            let H = { g: new THREE.Group(), cats: [], fish: [], rain: 0, rainCd: 0, eaten: 0, btn: null, exit: null };
            let parts = [{ geo: new THREE.CylinderGeometry(HEAVEN.r, HEAVEN.r + 2, 0.3, 36), col: 0xfff7fb, y: 0.15 },
                { geo: new THREE.CylinderGeometry(HEAVEN.r - 6, HEAVEN.r - 6, 0.4, 36), col: 0xffe6f0, y: 0.2 }];
            for (let k = 0; k < 9; k++) { let a = k / 9 * 6.283 + 0.3, rr = HEAVEN.r + 8 + (k % 3) * 5; parts.push({ geo: new THREE.SphereGeometry(7 + (k % 3) * 2, 8, 6), col: 0xffffff, x: Math.cos(a) * rr, z: Math.sin(a) * rr, y: 3 + (k % 2) * 3 }); }
            for (let k = 0; k < 6; k++) { let a = k / 6 * 6.283; parts.push({ geo: new THREE.SphereGeometry(3.5, 8, 6), col: 0xffffff, x: Math.cos(a) * 20, z: Math.sin(a) * 20 - 6, y: 30 + (k % 3) * 5 }); }
            let cols = [0xff5252, 0xffa726, 0xffee58, 0x66bb6a, 0x42a5f5, 0xab47bc];
            cols.forEach(function (c, i) { parts.push({ geo: new THREE.TorusGeometry(40 - i * 2.2, 1.1, 5, 24, Math.PI), col: c, z: -HEAVEN.r + 2, y: 0.5 }); });
            let ground = sleepCatMerge(parts); H.g.add(ground);
            let ex = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.2, 0.3, 20), new THREE.MeshBasicMaterial({ color: 0xf06292 })); ex.position.set(0, 0.5, HEAVEN.r - 10); H.g.add(ex); H.exit = ex;
            let ring = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.4, 6, 18), new THREE.MeshBasicMaterial({ color: 0xffffff })); ring.rotation.x = Math.PI / 2; ring.position.set(0, 0.9, HEAVEN.r - 10); H.g.add(ring); H.ring = ring;
            H.g.position.set(HEAVEN.x, 0, HEAVEN.z); scene.add(H.g); (hub.bugMeshes = hub.bugMeshes || []).push(H.g);
            let R = SLEEPCAT.run;
            for (let k = 0; k < 14; k++) {
                let a = Math.random() * 6.283, rr = 6 + Math.random() * 28;
                let c = sleepCatAddCat(R, { x: HEAVEN.x + Math.cos(a) * rr, y: 0.4, z: HEAVEN.z + Math.sin(a) * rr, rot: Math.random() * 6.283, sc: 2.4 });
                c.heaven = true; c.awake = true; c.swatCd = 1e9; c.hx = HEAVEN.x; c.hz = HEAVEN.z; c.wt = Math.random() * 3; c.tx = c.g.position.x; c.tz = c.g.position.z;
                H.cats.push(c);
            }
            let b = document.createElement('button'); b.id = 'heaven-rain-btn'; b.type = 'button';
            b.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:96px; z-index:40; display:none; padding:9px 18px; border:2px solid #fff; border-radius:22px; background:#ff8a65; color:#fff; font:bold 16px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35); cursor:pointer;';
            b.innerText = '下小鱼干雨'; b.onclick = function () { bugHeavenRain(); };
            document.body.appendChild(b); H.btn = b;
            let c2 = document.createElement('div'); c2.id = 'heaven-count';
            c2.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:140px; z-index:40; display:none; color:#fff; font:bold 15px system-ui,sans-serif; text-shadow:0 1px 3px rgba(0,0,0,.6);';
            document.body.appendChild(c2); H.cnt = c2;
            hub.heaven = H; return H;
        }
        function bugHeavenRain() {
            let H = hub && hub.heaven; if (!H || H.rain > 0 || H.rainCd > 0) return false;
            H.rain = 9; H.rainCd = 12; try { blazeFlash('下鱼干雨啦'); sfxPlay([660, 880, 1100, 1320], 0.2, 0.08, 'sine'); } catch (e) { }
            return true;
        }
        function bugInHeaven() { return !!(hub && hub.heaven && Math.hypot(hub.p.x - HEAVEN.x, hub.p.z - HEAVEN.z) < HEAVEN.r + 4); }
        function bugTeleport(x, z, cb) {
            if (hub.tele) return; hub.tele = true; hub.knock = null;
            try { sfxPlay([520, 780, 1040], 0.25, 0.08, 'sine'); } catch (e) { }
            bugFade(true, function () { if (!hub) return; hub.p.set(x, hub.p.y > 0.5 ? 0 : 0, z); hub.vy = 0; if (cb) cb(); bugFade(false); setTimeout(function () { if (hub) hub.tele = false; }, 400); });
        }
        function bugHeavenGo() {
            let H = bugHeavenBuild();
            bugTeleport(HEAVEN.x, HEAVEN.z, function () { try { achEgg('猫猫天堂'); blazeFlash('猫猫天堂到了，摸摸小猫，下鱼干雨'); } catch (e) { } });
        }
        function bugHeavenTick(dt) {
            let n = BUGNOOKS.filter(function (q) { return q.kind === 'portal'; })[0];
            if (n && n.swirl) {
                let t = performance.now() / 1000; n.swirl.rotation.y = t * 2; n.swirl2.rotation.y = -t * 3; n.swirl.material.color.setHSL((t * 0.3) % 1, 0.8, 0.65);
                if (!hub.tele && Math.hypot(hub.p.x - n.x, hub.p.z - n.z) < 3.2 && hub.p.y < 3) bugHeavenGo();
            }
            let H = hub.heaven; if (!H) return;
            let inH = bugInHeaven(), R = SLEEPCAT.run;
            H.g.visible = Math.hypot(hub.p.x - HEAVEN.x, hub.p.z - HEAVEN.z) < 220;
            if (H.btn) H.btn.style.display = inH && H.rainCd <= 0 && H.rain <= 0 ? 'block' : 'none';
            if (H.cnt) { H.cnt.style.display = inH ? 'block' : 'none'; H.cnt.innerText = '吃到 ' + H.eaten + ' 条小鱼干'; }
            if (H.ring) { let t = performance.now() / 1000; H.exit.material.color.setHSL(0.92, 0.7, 0.6 + 0.1 * Math.sin(t * 4)); H.ring.rotation.z = t * 2; }
            if (H.rainCd > 0) H.rainCd -= dt;
            if (!inH) { H.fish.forEach(function (f) { f.m.visible = false; }); return; }
            if (!hub.tele && Math.hypot(hub.p.x - (HEAVEN.x), hub.p.z - (HEAVEN.z + HEAVEN.r - 10)) < 3.4 && hub.p.y < 4) {
                let pn = n; bugTeleport(pn.x, pn.z + BUG_OUT + 5, function () { blazeFlash('回大厅了'); });
            }
            // 下雨：每秒 5 条，从天上掉下来
            if (H.rain > 0) {
                H.rain -= dt; H.rainAcc = (H.rainAcc || 0) + dt * 5;
                while (H.rainAcc >= 1 && H.fish.length < 60) {
                    H.rainAcc -= 1; let m = sleepCatFishMesh(); m.scale.setScalar(0.8);
                    let a = Math.random() * 6.283, rr = Math.random() * (HEAVEN.r - 8);
                    m.position.set(HEAVEN.x + Math.cos(a) * rr, 70, HEAVEN.z + Math.sin(a) * rr); scene.add(m); H.fish.push({ m: m, vy: 0, t: 0, land: false });
                }
            }
            for (let i = H.fish.length - 1; i >= 0; i--) {
                let f = H.fish[i]; f.m.visible = true; f.m.rotation.y += dt * 3;
                if (!f.land) { f.vy -= 60 * dt; f.m.position.y += f.vy * dt; if (f.m.position.y <= 0.9) { f.m.position.y = 0.9; f.land = true; } }
                else f.t += dt;
                let eatenBy = null;
                if (f.land || f.m.position.y < 8) {
                    if (Math.hypot(hub.p.x - f.m.position.x, hub.p.z - f.m.position.z) < 3.2 && Math.abs(hub.p.y - f.m.position.y) < 9) eatenBy = 'me';
                    else H.cats.forEach(function (c) { if (!eatenBy && Math.hypot(c.g.position.x - f.m.position.x, c.g.position.z - f.m.position.z) < 4 && f.land) eatenBy = c; });
                }
                if (eatenBy || f.t > 12) {
                    scene.remove(f.m); H.fish.splice(i, 1);
                    if (eatenBy === 'me') { H.eaten++; try { sfxPlay([880, 1320], 0.12, 0.07, 'sine'); } catch (e) { } }
                    else if (eatenBy) { eatenBy.eatT = 1.4; eatenBy.baseRot = eatenBy.g.rotation.y; eatenBy.baseY = eatenBy.g.position.y; try { sfxPlay([700, 900], 0.1, 0.04, 'triangle'); } catch (e) { } }
                }
            }
            // 猫随便逛：走一小段、停一下
            H.cats.forEach(function (c) {
                c.wt -= dt;
                if (c.wt <= 0) { let a = Math.random() * 6.283, rr = Math.random() * (HEAVEN.r - 12); c.tx = HEAVEN.x + Math.cos(a) * rr; c.tz = HEAVEN.z + Math.sin(a) * rr; c.wt = 2 + Math.random() * 4; }
                if (c.petT > 0 || c.eatT > 0) { c.walkT = 0; return; }
                let r = sleepCatStep2(c, c.tx, c.tz, 6, dt); if (r > 0) c.walkT = 0.2;
            });
        }
        // 天堂里走路不管墙，只管走向目标
        function sleepCatStep2(c, tx, tz, v, dt) {
            let dx = tx - c.g.position.x, dz = tz - c.g.position.z, d = Math.hypot(dx, dz); if (d < 0.5) return 0;
            let st = Math.min(d, v * dt); c.g.position.x += dx / d * st; c.g.position.z += dz / d * st;
            let ty = Math.atan2(dx, dz), r = c.g.rotation.y; c.g.rotation.y = r + Math.atan2(Math.sin(ty - r), Math.cos(ty - r)) * Math.min(1, dt * 5);
            return st;
        }

        // ── 隐藏小房间（作者 12-28）：飞出墙圈、或者举着盾站在猫身上陷下去，都会掉出地图掉进这里。
        // 云下面的小房间：明亮、有灯、软垫、小猫；绿色弹簧一踩就弹回广场，复位键也回得去。
        // 联机：别人那边看你消失（HUB_ME 带 hid），回来再出现；路人 AI 走不到这里。
        const SECRET = { x: 440, z: -440, r: 24 };
        function bugHidden() { return !!(hub && (Math.hypot(hub.p.x - SECRET.x, hub.p.z - SECRET.z) < SECRET.r + 6 || (typeof bugInHeaven === 'function' && bugInHeaven()))); }
        function bugSecretBuild() {
            if (hub.secret) return hub.secret;
            let S = { g: new THREE.Group(), cats: [], spring: null }, parts = [];
            parts.push({ geo: new THREE.CylinderGeometry(SECRET.r, SECRET.r + 1.5, 0.6, 32), col: 0xfffaf0, y: 0.3 });
            parts.push({ geo: new THREE.CylinderGeometry(SECRET.r - 4, SECRET.r - 4, 0.7, 32), col: 0xffd9e8, y: 0.35 });
            parts.push({ geo: new THREE.CylinderGeometry(7, 7, 0.8, 24), col: 0xfff3b0, y: 0.4 });
            for (let k = 0; k < 20; k++) {
                let a = k / 20 * 6.283, rr = SECRET.r + 1.2;
                parts.push({ geo: new THREE.BoxGeometry(5.2, 14, 1.6), col: k % 2 ? 0xd1c4e9 : 0xe1bee7, x: Math.cos(a) * rr, z: Math.sin(a) * rr, y: 7, ry: -a + Math.PI / 2 });
            }
            [[-9, -8, 0xf48fb1], [10, -6, 0x90caf9], [-4, 11, 0xffe082]].forEach(function (q) {
                parts.push({ geo: new THREE.CylinderGeometry(4.2, 4.6, 2.2, 14), col: q[2], x: q[0], z: q[1], y: 1.5 });
                parts.push({ geo: new THREE.SphereGeometry(4.0, 12, 8, 0, 6.283, 0, 1.57), col: q[2], x: q[0], z: q[1], y: 2.5 });
            });
            for (let k = 0; k < 14; k++) { let a = k / 14 * 6.283; parts.push({ geo: new THREE.SphereGeometry(0.7, 6, 5), col: 0xfff59d, x: Math.cos(a) * (SECRET.r - 1.5), z: Math.sin(a) * (SECRET.r - 1.5), y: 11 + Math.sin(k * 1.7) * 1.2 }); }
            for (let k = 0; k < 7; k++) { let a = k / 7 * 6.283 + 0.4; parts.push({ geo: new THREE.SphereGeometry(5 + (k % 3), 8, 6), col: 0xffffff, x: Math.cos(a) * (SECRET.r + 6), z: Math.sin(a) * (SECRET.r + 6), y: 17 + (k % 2) * 4 }); }
            let ground = sleepCatMerge(parts); S.g.add(ground);
            let sp = new THREE.Group();
            let padm = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.8, 0.8, 20), new THREE.MeshLambertMaterial({ color: 0x66bb6a })); padm.position.y = 0.8; sp.add(padm);
            for (let k = 0; k < 4; k++) { let c = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.3, 6, 16), new THREE.MeshLambertMaterial({ color: 0xcfd8dc })); c.rotation.x = Math.PI / 2; c.position.y = 1.5 + k * 0.7; sp.add(c); }
            let top = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, 0.4, 16), new THREE.MeshLambertMaterial({ color: 0xff7043 })); top.position.y = 4.5; sp.add(top);
            sp.position.set(0, 0, SECRET.r - 8); S.g.add(sp); S.spring = sp;
            S.g.position.set(SECRET.x, 0, SECRET.z); scene.add(S.g); (hub.bugMeshes = hub.bugMeshes || []).push(S.g);
            let R = SLEEPCAT.run;
            [[-9, -8], [10, -6], [-4, 11]].forEach(function (q, i) {
                let c = sleepCatAddCat(R, { x: SECRET.x + q[0], y: 4.6, z: SECRET.z + q[1], rot: i * 2, sc: 1.6 }); c.swatCd = 1e9; c.secret = true; S.cats.push(c);
            });
            hub.secret = S; return S;
        }
        function bugSecretGo(why) {
            bugSecretBuild();
            bugTeleport(SECRET.x, SECRET.z + 2, function () {
                hub.p.y = 0; hub.faceDir = { x: 0, z: -1 };
                try { blazeFlash(why === 'head' ? '你陷进猫里掉出地图了，下面有个小房间' : '你飞出去掉出地图了，下面有个小房间'); } catch (e) { }
            });
        }
        function bugSecretTick(dt) {
            let S = hub.secret; if (!S) return;
            let near = Math.hypot(hub.p.x - SECRET.x, hub.p.z - SECRET.z) < 260;
            S.g.visible = near;
            if (!near || hub.tele || hub.bounce) return;
            let t = performance.now() / 1000; S.spring.scale.y = 1 + 0.06 * Math.sin(t * 5);
            if (Math.hypot(hub.p.x - SECRET.x, hub.p.z - (SECRET.z + SECRET.r - 8)) < 3.6 && hub.p.y < 4) {
                bugTeleport(HUB_PK_START.x, HUB_PK_START.z + 16, function () { try { blazeFlash('弹回广场了'); sfxPlay([400, 700, 1000, 1400], 0.18, 0.06, 'sine'); } catch (e) { } });
            }
        }
        // 举着盾站在猫身上，猫那一爪被挡住，人一点点陷进猫里，陷到底掉出地图
        function bugHeadSink(c) {
            if (!hub || hub.sink || hub.tele || hub.bounce || c.heaven || c.secret) return;
            hub.sink = { t: 0, c: c, x: hub.p.x, z: hub.p.z };
            try { blazeFlash('你陷进猫里了'); sfxPlay([300, 240, 180], 0.2, 0.1, 'sine'); } catch (e) { }
        }
        function bugSinkTick(dt) {
            let S = hub.sink; if (!S) return false;
            S.t += dt; hub.p.x = S.x; hub.p.z = S.z; hub.vy = 0; hub.knock = null; hub.p.y = -Math.min(S.t, 1.2) * 6;
            if (S.t >= 1.2) { hub.sink = null; hub.p.y = 0; try { achEgg('猫猫不是地'); } catch (e) { } bugSecretGo('head'); }
            return true;
        }
        function bugHeavenCleanup() {
            ['heaven-rain-btn', 'heaven-count', 'hub-fade'].forEach(function (id) { let e = document.getElementById(id); if (e) e.remove(); });
            if (hub && hub.heaven) hub.heaven.fish.forEach(function (f) { scene.remove(f.m); });
            if (hub && hub.bugMeshes) hub.bugMeshes.forEach(function (m) { scene.remove(m); });
        }

        // ── 飞檐走壁（作者 12-28）：跑酷最高处旁边一圈厚墙，圈里一只猫。穿弹弹鞋从最高处跳下来踩这只猫，刚好被打出墙圈，落在圈外的空地。
        //    普通走路和别的高度踩都出不去（墙厚 6，打不穿）。高度定死：顶台高 45。力度 = 0.0585 × 峰值² × 重量²，顶台穿鞋跳（峰值 63.5）236，拿石头跳（53.2，重量 1.2）238，够 215；下一台穿鞋跳（58.5）200，石头（48.2）196，顶台不穿不拿（53.2）166，都不够。
        const WALLFLY_FORCE = 215;   // 力度 = K × 峰值高度² × 重量²，够 215 才打得出墙圈
        function bugYardBuild(n) {
            let parts = [], h = 12;
            for (let k = 0; k < 24; k++) {   // 一圈厚墙：24 块方块围成圆
                let a = k / 24 * 6.283, r = (YARD_IN + YARD_OUT) / 2;
                parts.push({ geo: new THREE.BoxGeometry(YARD_OUT - YARD_IN, h, 2 * 3.14159 * YARD_OUT / 24 + 0.8), col: k % 2 ? 0xa1887f : 0x8d6e63, x: Math.cos(a) * r, z: Math.sin(a) * r, y: h / 2, ry: -a });
            }
            parts.push({ geo: new THREE.CylinderGeometry(YARD_IN, YARD_IN, 0.3, 24), col: 0xc8e6c9, y: 0.15 });
            let m = sleepCatMerge(parts); m.position.set(n.x, 0, n.z); m.frustumCulled = false; scene.add(m); (hub.bugMeshes = hub.bugMeshes || []).push(m);
        }
        // 弹弹鞋踩猫：打飞距离 = 峰值高度 × 力度平方 × 常数，平地踩不比原来近，封顶 45。返回距离
        // 打飞：力度 = 常数 × 峰值高度² × 重量²，飞的距离跟力度成正比（距离 = 力度）。平地普通踩不比原来近（至少 base），封顶 45
        const KNOCK_K = 0.0585, KNOCK_CAP = 45;
        function bugKnockForce(peak, w) { return KNOCK_K * peak * peak * w * w; }
        function bugKnockDist(peak, w, base) { return Math.min(KNOCK_CAP, Math.max(base, bugKnockForce(peak, w))); }
        // 圈里那只猫：够高的鞋跳直接穿墙落在圈外 6 的地方，不够的在圈里。返回 true 表示处理了
        function bugWallPush(c, nx, nz) {
            if (!hub || !c.wallCat) return false;
            let n = c.wallCat, force = bugKnockForce(c.swatPeak || 0, c.swatW || 1);
            let rx = hub.p.x - n.x, rz = hub.p.z - n.z, r = Math.hypot(rx, rz);
            let dx = r > 0.1 ? rx / r : nx, dz = r > 0.1 ? rz / r : nz;
            if (force >= WALLFLY_FORCE && (c.swatBase || 0) >= 44 && r < YARD_IN) {   // 力度够，而且是从顶台（高 45）起跳的
                let rd = YARD_OUT + 6, D = rd - r;
                hub.knock = { x: dx * D / 0.45, z: dz * D / 0.45, t: 0.45, bug: n, wallfly: true };
                hub.bugKnocked = n; hub.bugKnockAt = performance.now();
                return true;
            }
            return false;
        }
