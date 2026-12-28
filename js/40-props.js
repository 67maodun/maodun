        // ── 大厅三个小道具（作者 12-28）：弹弹鞋、猫薄荷球、小风车帽。大厅西南角三个台子，走近拿起来，一次只带一个，拿另一个就换。
        //    只在大厅，只对自己有用：别的真人看不到你穿的，路人 AI 不拿。进模式或离开大厅就没了，台子上永远有。
        const PROPS = [
            { id: 'shoes', name: '弹弹鞋', x: -40, z: -10, tip: '走路一蹦一蹦，跳得更高，踩猫飞得更远' },
            { id: 'catnip', name: '猫薄荷球', x: -54, z: -10, tip: '放地上，附近的猫醒来蹭它打滚' },
            { id: 'hat', name: '小风车帽', x: -68, z: -10, tip: '跳起来慢慢飘，按住跳跃往上飞一小会' }
        ];
        const PROP_FLY_MAX = 3, PROP_FLY_TOP = 45, PROP_BALL_LIFE = 18, PROP_BALL_CD = 25;
        function propModel(id) {
            let parts = [];
            if (id === 'shoes') {   // 运动鞋：长鞋底、鞋头、鞋带，底下一根大弹簧
                [-1.3, 1.3].forEach(function (sx) {
                    for (let k = 0; k < 5; k++) parts.push({ geo: new THREE.TorusGeometry(0.75, 0.2, 5, 12), col: 0x90a4ae, x: sx, y: 0.2 + k * 0.42, rx: 1 });
                    parts.push({ geo: new THREE.BoxGeometry(1.9, 0.4, 3.6), col: 0xffffff, x: sx, y: 2.5 });
                    parts.push({ geo: new THREE.BoxGeometry(1.7, 1.2, 2.2), col: 0xe53935, x: sx, y: 3.3, z: 0.6 });
                    parts.push({ geo: new THREE.BoxGeometry(1.7, 2.2, 1.2), col: 0xe53935, x: sx, y: 3.8, z: -1.1 });
                    parts.push({ geo: new THREE.BoxGeometry(1.8, 0.5, 1.3), col: 0xffffff, x: sx, y: 4.8, z: -1.1 });
                    for (let k = 0; k < 3; k++) parts.push({ geo: new THREE.BoxGeometry(1.2, 0.12, 0.2), col: 0xffffff, x: sx, y: 3.95, z: 0.1 + k * 0.45 });
                });
            } else if (id === 'catnip') {
                parts.push({ geo: new THREE.SphereGeometry(1.5, 10, 8), col: 0x66bb6a, y: 1.5 });
                [0, 1, 2].forEach(function (k) { parts.push({ geo: new THREE.TorusGeometry(1.52, 0.1, 5, 14), col: 0x2e7d32, y: 1.5, rx: 1, ry: k * 1.05 }); });
                [0, 1, 2].forEach(function (k) { let a = k * 2.1; parts.push({ geo: new THREE.ConeGeometry(0.5, 1.6, 4), col: 0x43a047, x: Math.cos(a) * 0.5, z: Math.sin(a) * 0.5, y: 3.4 }); });
            } else {   // 风车帽：蓝色鸭舌帽，顶上一根杆，杆顶是转的叶子（叶子单独画）
                parts.push({ geo: new THREE.CylinderGeometry(2.6, 2.8, 1.0, 14), col: 0x1565c0, y: 0.5 });
                parts.push({ geo: new THREE.SphereGeometry(2.4, 12, 8, 0, 6.283, 0, 1.57), col: 0x1e88e5, y: 1.0 });
                parts.push({ geo: new THREE.BoxGeometry(3.6, 0.3, 2.2), col: 0x0d47a1, y: 0.6, z: 2.6 });
                parts.push({ geo: new THREE.CylinderGeometry(0.22, 0.22, 3.4, 6), col: 0xeeeeee, y: 3.4 });
            }
            return sleepCatMerge(parts);
        }
        // 风车叶子单独一块，好转
        function propBlades() {
            let g = new THREE.Group(), cols = [0xff5252, 0xffeb3b, 0xff5252, 0xffeb3b];
            for (let k = 0; k < 4; k++) { let b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.9), new THREE.MeshLambertMaterial({ color: cols[k] })); b.position.x = 1.4; let pv = new THREE.Group(); pv.rotation.y = k * Math.PI / 2; pv.add(b); g.add(pv); }
            let hub0 = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(hub0);
            return g;
        }
        function propLabel(txt) {
            let cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; let c = cv.getContext('2d');
            c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(0, 8, 256, 48); c.fillStyle = '#fff'; c.font = 'bold 30px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(txt, 128, 44);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false })); sp.scale.set(10, 2.5, 1); return sp;
        }
        function propsBuild() {
            if (!hub || hub.props) return;
            hub.props = { eq: null, items: [], fuel: PROP_FLY_MAX, hop: 0, ball: null, ballCd: 0, held: false, vis: null };
            PROPS.forEach(function (d) {
                let g = new THREE.Group(), base = new THREE.Mesh(new THREE.CylinderGeometry(3, 3.4, 1, 14), new THREE.MeshLambertMaterial({ color: 0x8d6e63 })); base.position.y = 0.5; g.add(base);
                let m = propModel(d.id); m.scale.setScalar(d.id === 'shoes' ? 2 : 2.4); m.position.y = 1.4; m.frustumCulled = false; g.add(m);
                if (d.id === 'hat') { let bl = propBlades(); bl.scale.setScalar(2.9); bl.position.y = 1.4 + 5.1 * 2.4; g.add(bl); d.bl = bl; }
                let lb = propLabel(d.name); lb.position.y = 16; g.add(lb); d.lb = lb;
                g.position.set(d.x, 0, d.z); scene.add(g); (hub.bugMeshes = hub.bugMeshes || []).push(g); d.g = g; d.m = m;
                hub.props.items.push(d);
            });
            if (!propsBuild.listen) {
                propsBuild.listen = true;
                window.addEventListener('keydown', function (e) { if (e.code === 'Space' && hub && hub.props) hub.props.held = true; });
                window.addEventListener('keyup', function (e) { if (e.code === 'Space' && hub && hub.props) hub.props.held = false; });
                window.addEventListener('blur', function () { if (hub && hub.props) hub.props.held = false; });
                let jb = document.getElementById('blaze-jump-btn');
                if (jb) { ['touchstart', 'mousedown', 'pointerdown'].forEach(function (ev) { jb.addEventListener(ev, function () { if (hub && hub.props) hub.props.held = true; }); }); ['touchend', 'touchcancel', 'mouseup', 'pointerup', 'pointerleave'].forEach(function (ev) { jb.addEventListener(ev, function () { if (hub && hub.props) hub.props.held = false; }); }); }
            }
        }
        function propBodyTop() {
            if (hub.props.top) return hub.props.top;
            let bx = new THREE.Box3().setFromObject(hub.mesh), sy = hub.mesh.scale.y || 1;
            return (hub.props.top = Math.max(4, (bx.max.y - hub.p.y) / sy));
        }
        function propEquip(id) {
            let P = hub.props; if (P.eq === id) return;
            propUnequip(true); P.eq = id; P.fuel = PROP_FLY_MAX; P.hop = 0;
            if (id === 'shoes') {
                let g = new THREE.Group(); g.add(propModel('shoes')); g.scale.setScalar(0.5); g.position.y = 0.4; hub.mesh.add(g); P.vis = g;
            } else if (id === 'hat') {
                let g = new THREE.Group(), cap = propModel('hat'); cap.scale.setScalar(0.5); g.add(cap); let bl = propBlades(); bl.scale.setScalar(0.6); bl.position.y = 2.6; g.add(bl); g.userData.bl = bl;
                g.position.y = propBodyTop() - 0.4; hub.mesh.add(g); P.vis = g;
            }
            let d = PROPS.filter(function (x) { return x.id === id; })[0];
            try { blazeFlash('拿到了' + d.name + '，' + d.tip); sfxPlay([660, 990], 0.14, 0.07, 'sine'); } catch (e) { }
            propHud();
        }
        function propUnequip(silent) {
            let P = hub && hub.props; if (!P || !P.eq) return;
            if (P.vis && P.vis.parent) P.vis.parent.remove(P.vis); P.vis = null; P.eq = null;
            if (!silent) { try { blazeFlash('放下了'); } catch (e) { } }
            propHud();
        }
        function propUse() {
            let P = hub && hub.props; if (!P || !P.eq) return false;
            if (P.eq !== 'catnip') { propUnequip(); return true; }
            if (P.ballCd > 0) { try { blazeFlash('猫薄荷球还要等 ' + Math.ceil(P.ballCd) + ' 秒'); } catch (e) { } return true; }
            if (P.ball) return true;
            let m = propModel('catnip'); m.scale.setScalar(0.8); m.position.set(hub.p.x, 0, hub.p.z); scene.add(m); (hub.bugMeshes = hub.bugMeshes || []).push(m);
            P.ball = { m: m, x: hub.p.x, z: hub.p.z, t: PROP_BALL_LIFE }; P.ballCd = PROP_BALL_CD;
            try { sfxPlay([500, 700, 900], 0.12, 0.07, 'triangle'); blazeFlash('放下猫薄荷球，附近的猫要醒了'); } catch (e) { }
            return true;
        }
        keyRegister('hub', 'propUse', 'z', '用道具 / 放下道具', function (e) { if (hub && propUse() && e && e.preventDefault) e.preventDefault(); });
        function propHud() {
            let P = hub && hub.props, e = document.getElementById('hub-prop-hud');
            if (!P || !P.eq) { if (e) e.style.display = 'none'; return; }
            if (!e) {
                e = document.createElement('div'); e.id = 'hub-prop-hud';
                e.style.cssText = 'position:fixed; right:14px; bottom:310px; z-index:40; background:rgba(0,0,0,.6); color:#fff; border:2px solid #fff; border-radius:12px; padding:6px 10px; font:bold 13px system-ui,sans-serif; cursor:pointer; text-align:center; min-width:96px;';
                e.onclick = function () { propUse(); }; document.body.appendChild(e);
            }
            let d = PROPS.filter(function (x) { return x.id === P.eq; })[0], k = String(keyOf('hub', 'propUse') || 'z').toUpperCase();
            e.innerHTML = d.name + '<div style="font-size:11px; font-weight:normal;">' + (P.eq === 'catnip' ? '点这里放球 ' : '点这里放下 ') + k + '</div>' + (P.eq === 'hat' ? '<div id="hub-prop-fuel" style="margin-top:4px; height:6px; background:#555; border-radius:3px;"><div style="height:6px; width:100%; background:#4fc3f7; border-radius:3px;"></div></div>' : '');
            e.style.display = 'block';
        }
        function propJumpMul() { return hub && hub.props && hub.props.eq === 'shoes' ? 1.5 : 1; }
        function propKnockMul() { return hub && hub.props && hub.props.eq === 'shoes' ? 1.8 : 1; }
        function propsTick(dt) {
            if (!hub) return; if (!hub.props) propsBuild(); let P = hub.props, t = performance.now() / 1000;
            P.items.forEach(function (d) {
                d.m.rotation.y = t * 1.2; if (d.bl) d.bl.rotation.y = t * 4;
                d.lb.visible = Math.hypot(hub.p.x - d.x, hub.p.z - d.z) < 70;
                if (!hub.tele && P.eq !== d.id && Math.hypot(hub.p.x - d.x, hub.p.z - d.z) < 5 && hub.p.y < 4) propEquip(d.id);
            });
            let ground = hub.p.y <= hubGroundYAt(hub.p.x, hub.p.z, hub.p.y) + 0.5;
            P.peak = ground ? hub.p.y : Math.max(P.peak || 0, hub.p.y);   // 这一跳里到过的最高处
            if (P.eq === 'shoes') {   // 走起来自己一蹦一蹦
                P.hop -= dt;
                if (ground && hub.spd > 6 && P.hop <= 0 && !hub.bounce && !hub.tele) { hub.vy = 30; P.hop = 0.5; try { sfxPlay([420, 520], 0.07, 0.03, 'sine'); } catch (e) { } }
                if (P.vis) P.vis.scale.y = 0.5 * (ground ? 1 : 1.35);
            }
            if (P.eq === 'hat') {
                let flying = false;
                if (ground) P.fuel = Math.min(PROP_FLY_MAX, P.fuel + dt * 0.5);
                else if (!hub.bounce && !hub.tele) {
                    if (P.held && P.fuel > 0 && hub.p.y < PROP_FLY_TOP) { hub.vy = Math.min(16, (hub.vy || 0) + 220 * dt); P.fuel -= dt; flying = true; }
                    else if ((hub.vy || 0) < -9) hub.vy = -9;   // 慢慢飘下来
                    if (hub.p.y > PROP_FLY_TOP && hub.vy > 0) hub.vy = 0;
                }
                if (P.vis && P.vis.userData.bl) P.vis.userData.bl.rotation.y += dt * (flying ? 30 : (ground ? 2 : 10));
                let f = document.getElementById('hub-prop-fuel'); if (f && f.firstChild) f.firstChild.style.width = Math.max(0, P.fuel / PROP_FLY_MAX * 100) + '%';
            }
            if (P.ballCd > 0) P.ballCd -= dt;
            if (P.ball) {
                let B = P.ball; B.t -= dt; B.m.rotation.y += dt * 2; B.m.position.y = Math.abs(Math.sin(t * 3)) * 0.4;
                let R = SLEEPCAT.run;
                if (R) R.cats.forEach(function (c) {
                    if (c.bugTo || c.wallCat || c.heaven || c.following || c.petT > 0) return;
                    let d = Math.hypot(c.g.position.x - B.x, c.g.position.z - B.z);
                    if (!c.nip && d < 70 && B.t > 1 && !(typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(c.g.position.x, c.g.position.z, true))) {
                        c.nip = true; c.awake = true; if (!c.home) c.home = { x: c.g.position.x, z: c.g.position.z, rot: c.g.rotation.y };
                    }
                    if (!c.nip) return;
                    if (d > 3) { let r = sleepCatStep(c, B.x, B.z, 12, dt); if (r > 0) c.walkT = 0.2; }
                    else {   // 在球边上打滚、冒小心心
                        c.g.rotation.z = Math.sin(t * 7 + c.ph) * 0.7; c.g.position.y = Math.abs(Math.sin(t * 5 + c.ph)) * 0.5 * (c.scale || 1) * 0.3;
                        c.hs.forEach(function (h) { if (h.t <= 0 && Math.random() < dt * 1.2) { h.t = 1.1; h.s.position.set((Math.random() - 0.5) * 0.5, 0.9, 0.6); h.vx = (Math.random() - 0.5) * 0.6; } });
                    }
                });
                if (B.t <= 0) {   // 球没了，猫打个哈欠走回去睡
                    scene.remove(B.m); P.ball = null;
                    if (R) R.cats.forEach(function (c) { if (c.nip) { c.nip = false; c.awake = false; c.g.rotation.z = 0; c.g.position.y = c.baseY || 0; c.goHome = true; } });
                }
            }
        }
        function propsCleanup() {
            let e = document.getElementById('hub-prop-hud'); if (e) e.remove();
            if (hub && hub.props && hub.props.ball) scene.remove(hub.props.ball.m);
        }
