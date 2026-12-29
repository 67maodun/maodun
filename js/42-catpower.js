        // ── 发电机和灯泡（作者 12-29）：黑房子里刷灯泡和发电机，两样都拿出来，各对一只猫按一次右键装上，才通电。
        //    装好以后对这只猫继续按右键，猫伸懒腰（不醒），按得越快灯泡越亮，停手慢慢暗；连按 10 下手臂出残影，成就「发电机」。
        //    空手对猫按右键就是伸懒腰；拿着灯泡或发电机按右键是装上；手里有盾牌时右键还是举盾。再按 G 把猫身上的东西取下来拿回手里。
        //    灯泡亮的时候，大厅里每个真人的屏幕都慢慢亮一些：离灯泡越近越亮，K 键可以关，不闪。联机时亮度和位置同步（HUB_ME 的 gl 字段）。
        //    只在大厅，AI 不参与。猫是每个人自己那边随机摆的，所以别人那边没有这只猫，只看到一团光和屏幕变亮。
        const CATPOWER = { glowA: 0, glowOn: true, overlay: null, orbs: {}, btn: null, takeBtn: null, glowBtn: null, peers: {} };
        function catPowerHeld() { let P = typeof hub !== 'undefined' && hub && hub.props; return P && P.eq; }
        function catRigDone(c) { return !!(c && c.rig && c.rig.gen && c.rig.bulb); }
        function catRigBuild(c) {
            if (c.rigG) return;
            let g = new THREE.Group(); c.g.add(g); c.rigG = g;
            // 灯泡：头顶上一个灰色灯头加玻璃球，亮的时候球变亮黄、外面一圈光
            let bulb = new THREE.Group(); bulb.position.set(0, 0.34, 0); c.head.add(bulb);
            let cap = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 8), new THREE.MeshLambertMaterial({ color: 0x9e9e9e })); cap.position.y = 0.08; bulb.add(cap);
            let glass = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: 0x6d6a4a })); glass.position.y = 0.34; bulb.add(glass);
            let halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: lootGlowTex(), color: 0xfff59d, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
            halo.position.y = 0.34; halo.scale.setScalar(1.2); bulb.add(halo);
            // 发电机：橙色方盒，侧面一个转轮加摇把，正面黄色闪电牌
            let gen = new THREE.Group(); gen.position.set(-0.74, 0.0, 0.05); g.add(gen);
            let gb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.52), new THREE.MeshLambertMaterial({ color: 0xff9800 })); gb.position.y = 0.34; gen.add(gb);
            let top = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.06, 0.42), new THREE.MeshLambertMaterial({ color: 0xe65100 })); top.position.y = 0.58; gen.add(top);
            let plate = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.04), new THREE.MeshLambertMaterial({ color: 0xffeb3b })); plate.position.set(0, 0.36, 0.28); gen.add(plate);
            let wheel = new THREE.Group(); wheel.position.set(-0.3, 0.36, 0); gen.add(wheel);
            let disk = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.07, 12), new THREE.MeshLambertMaterial({ color: 0x78909c })); disk.rotation.z = Math.PI / 2; wheel.add(disk);
            let crank = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.3), new THREE.MeshLambertMaterial({ color: 0x37474f })); crank.position.set(-0.07, 0, 0.0); wheel.add(crank);
            let knob = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5), new THREE.MeshLambertMaterial({ color: 0xd32f2f })); knob.position.set(-0.1, 0, 0.15); wheel.add(knob);
            // 线：从发电机顶上拱过背，接到灯头
            let curve = new THREE.CatmullRomCurve3([new THREE.Vector3(-0.74, 0.6, 0.05), new THREE.Vector3(-0.55, 1.0, 0.25), new THREE.Vector3(-0.2, 1.08, 0.55), new THREE.Vector3(0, 0.78, 0.62)]);
            let wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.028, 5, false), new THREE.MeshLambertMaterial({ color: 0x212121 })); g.add(wire);
            c.rigM = { bulb: bulb, glass: glass, halo: halo, gen: gen, wheel: wheel, wire: wire };
            c.rigG.visible = true;
        }
        function catRigShow(c) {
            if (!c.rig) return; catRigBuild(c);
            c.rigM.bulb.visible = !!c.rig.bulb; c.rigM.gen.visible = !!c.rig.gen; c.rigM.wire.visible = catRigDone(c);
        }
        // 对猫按右键（或点屏幕上的按钮）：拿着灯泡或发电机是装上，别的时候是伸懒腰
        function catRightClick() {
            let R = SLEEPCAT.run; if (!R || !hub || hub.tele || hub.bounce || hub.sink) return false;
            if (R.sh && R.sh.has) return false;   // 手里有盾牌：右键还是举盾
            if (R.o.busy && R.o.busy()) return false;
            let c = sleepCatNear(R); if (!c || c.bugTo || c.heaven) return false;
            let held = catPowerHeld(), t = performance.now() / 1000;
            if (held === 'bulb' || held === 'gen') {
                c.rig = c.rig || { gen: false, bulb: false };
                if (c.rig[held]) { try { blazeFlash('这只猫已经装了' + (held === 'bulb' ? '灯泡' : '发电机')); } catch (e) { } return true; }
                c.rig[held] = true; propUnequip(true); catRigShow(c);
                try { sfxPlay([520, 780], 0.14, 0.06, 'triangle'); blazeFlash(catRigDone(c) ? '通电了，对猫使劲连按右键' : (held === 'bulb' ? '灯泡装上了，还差发电机' : '发电机装上了，还差灯泡')); } catch (e) { }
                return true;
            }
            catStretchClick(c, t);
            return true;
        }
        function catStretchClick(c, t) {
            c.clk = c.clk || []; c.clk.push(t); while (c.clk.length && t - c.clk[0] > 1.5) c.clk.shift();
            let gap = t - (c.lastClk || -9); c.lastClk = t; c.streak = gap < 1.3 ? (c.streak || 0) + 1 : 1;
            let rate = c.clk.length / 1.5;
            if (c.st && c.st.ph < 1) c.st.q = true; else c.st = { ph: 0, dur: Math.max(0.2, Math.min(0.6, 0.62 - 0.07 * rate)), q: false };
            if (catRigDone(c) && c.streak >= 10) {
                c.ghostUntil = t + 3;
                try { achEgg('发电机'); } catch (e) { }
            }
        }
        // 取下猫身上的灯泡和发电机：一次拿回一样，先灯泡
        function catRigTake() {
            let R = SLEEPCAT.run; if (!R || !hub) return false;
            let c = sleepCatNear(R); if (!c || !c.rig || (!c.rig.bulb && !c.rig.gen)) return false;
            if (catPowerHeld()) { try { blazeFlash('手里有东西，先按 Q 丢掉'); } catch (e) { } return true; }
            let k = c.rig.bulb ? 'bulb' : 'gen'; c.rig[k] = false; catRigShow(c); propEquip(k);
            return true;
        }
        function catPowerGhosts(c) {
            if (c.ghosts) return c.ghosts;
            c.ghosts = [0.34, 0.24, 0.16, 0.1].map(function (op) {
                let g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: 0xffe0b2, transparent: true, opacity: op, depthWrite: false });
                let a = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.62), m); a.position.z = 0.3; g.add(a);
                let b = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.21, 0.24), m); b.position.z = 0.68; g.add(b);
                g.position.set(0.5, 0.18, 0.4); g.visible = false; c.g.add(g); return g;
            });
            return c.ghosts;
        }
        function catPowerTick(R, dt, t) {
            let srcs = [];
            R.cats.forEach(function (c) {
                if (!c.st && !c.rig && !(c.pw > 0.001)) return;
                // 伸懒腰：胳膊绕肩膀往上伸直、拉长，再放下；一直按就一下接一下
                let s = 0;
                if (c.st) {
                    c.st.ph += dt / c.st.dur;
                    if (c.st.ph >= 1) { if (c.st.q) { c.st.ph = 0; c.st.q = false; c.st.dur = Math.max(0.2, Math.min(0.6, 0.62 - 0.07 * ((c.clk ? c.clk.length : 0) / 1.5))); } else c.st = null; }
                    if (c.st) s = Math.sin(Math.min(1, c.st.ph) * Math.PI);
                }
                if (s > 0.001 && !(c.swatT > 0) && !(c.petT > 0)) {
                    c.hand.visible = true; c.hand.position.set(0.5, 0.18, 0.4); c.hand.rotation.x = -1.62 * s; c.hand.rotation.z = 0; c.hand.scale.set(1, 1, 1 + 1.0 * s);
                    c.head.rotation.x = -0.3 * s;
                } else if (c.hand.scale.z !== 1) c.hand.scale.set(1, 1, 1);
                c.body.scale.z = 1 + 0.1 * s;
                c.hist = c.hist || []; c.hist.push({ t: t, a: s > 0.001 ? -1.62 * s : 0, z: 1 + s }); while (c.hist.length > 2 && t - c.hist[0].t > 0.5) c.hist.shift();
                // 残影：几个半透明的立体手臂，落在前几十毫秒的姿势上
                if (c.ghostUntil && t < c.ghostUntil) {
                    let gs = catPowerGhosts(c);
                    gs.forEach(function (g, k) {
                        let lag = 0.06 * (k + 1), h = null; for (let i = c.hist.length - 1; i >= 0; i--) { if (c.hist[i].t <= t - lag) { h = c.hist[i]; break; } }
                        if (!h || Math.abs(h.a) < 0.05) { g.visible = false; return; }
                        g.visible = true; g.rotation.x = h.a; g.scale.set(1, 1, h.z);
                    });
                } else if (c.ghosts) c.ghosts.forEach(function (g) { g.visible = false; });
                // 电：按得越快越亮，停手慢慢暗
                if (c.clk) { while (c.clk.length && t - c.clk[0] > 1.5) c.clk.shift(); }
                let target = catRigDone(c) && c.clk ? Math.min(1, c.clk.length / 1.5 / 4.5) : 0;
                c.pw = (c.pw || 0) + (target - (c.pw || 0)) * (1 - Math.exp(-dt * (target > (c.pw || 0) ? 5 : 0.7)));
                if (c.pw < 0.002 && target === 0) c.pw = 0;
                if (c.rigM) {
                    let pw = catRigDone(c) ? c.pw : 0;
                    c.rigM.glass.material.color.setRGB(0.43 + 0.57 * pw, 0.42 + 0.53 * pw, 0.29 + 0.18 * pw);
                    c.rigM.halo.material.opacity = 0.75 * pw; c.rigM.halo.scale.setScalar(0.9 + 1.3 * pw);
                    c.rigM.wheel.rotation.x += dt * (0.5 + pw * 16);
                }
                if (c.pw > 0.02 && catRigDone(c)) srcs.push({ x: c.g.position.x, z: c.g.position.z, lv: c.pw });
            });
            hub.catSrc = srcs;
            catPowerScreen(dt, srcs);
            catPowerUi(R);
        }
        // 屏幕变亮：每个真人只在自己屏幕上盖一层淡淡的暖光，离灯泡越近越亮，上限很低，慢慢变，不闪
        function catPowerScreen(dt, mine) {
            let now = performance.now(), all = mine.slice();
            Object.keys(CATPOWER.peers).forEach(function (id) {
                let q = CATPOWER.peers[id]; if (!q) return;
                if (now - q.at > 2500) { catPowerOrb(id, null); delete CATPOWER.peers[id]; return; }
                all.push(q); catPowerOrb(id, q);
            });
            let best = 0;
            all.forEach(function (q) { let d = Math.hypot(hub.p.x - q.x, hub.p.z - q.z); best = Math.max(best, q.lv * Math.max(0.2, 1 - d / 320)); });
            let target = CATPOWER.glowOn ? 0.2 * best : 0;
            CATPOWER.glowA += (target - CATPOWER.glowA) * Math.min(1, dt * 1.2);
            let e = CATPOWER.overlay;
            if (!e) {
                e = CATPOWER.overlay = document.createElement('div'); e.id = 'hub-glow';
                e.style.cssText = 'position:fixed; left:0; top:0; right:0; bottom:0; z-index:5; pointer-events:none; background:#ffe9b8; mix-blend-mode:screen; opacity:0;';
                document.body.appendChild(e);
            }
            e.style.opacity = CATPOWER.glowA < 0.004 ? '0' : String(+CATPOWER.glowA.toFixed(3));
            CATPOWER.any = all.length > 0;
        }
        function catPowerOrb(id, q) {
            let o = CATPOWER.orbs[id];
            if (!q) { if (o) { scene.remove(o); delete CATPOWER.orbs[id]; } return; }
            if (!o) {
                o = new THREE.Sprite(new THREE.SpriteMaterial({ map: lootGlowTex(), color: 0xfff59d, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
                scene.add(o); CATPOWER.orbs[id] = o;
            }
            o.position.set(q.x, 9, q.z); o.scale.setScalar(5 + 9 * q.lv); o.material.opacity = Math.min(1, 0.25 + 0.75 * q.lv);
        }
        // 屏幕上的按钮（手机没有右键）：装上或伸懒腰、取下、亮度开关
        function catPowerUi(R) {
            let near = (R.o.busy && R.o.busy()) || (R.sh && R.sh.has) ? null : sleepCatNear(R);
            if (near && (near.bugTo || near.heaven)) near = null;
            let mk = function (id, bottom, bg) {
                let b = document.createElement('button'); b.id = id; b.type = 'button';
                b.style.cssText = 'position:fixed; left:calc(50% + 62px); bottom:' + bottom + 'px; z-index:40; display:none; padding:8px 12px; border:2px solid #fff; border-radius:20px; background:' + bg + '; color:#fff; font:bold 14px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35);';
                document.body.appendChild(b); return b;
            };
            if (!CATPOWER.btn) { CATPOWER.btn = mk('hub-rig-btn', 150, '#f9a825'); CATPOWER.btn.onclick = function () { catRightClick(); }; }
            if (!CATPOWER.takeBtn) { CATPOWER.takeBtn = mk('hub-rig-take-btn', 196, '#6d4c41'); CATPOWER.takeBtn.onclick = function () { catRigTake(); }; }
            if (!CATPOWER.glowBtn) {
                let b = mk('hub-glow-btn', 410, '#455a64'); b.style.left = 'auto'; b.style.right = '14px';
                b.onclick = function () { catGlowToggle(); }; CATPOWER.glowBtn = b;
            }
            let held = catPowerHeld(), rk = String(keyOf('hub', 'rigTake') || 'g').toUpperCase(), pad = gState.control === 'pad';
            CATPOWER.btn.style.display = near ? 'block' : 'none';
            if (near) CATPOWER.btn.innerText = (held === 'bulb' || held === 'gen') ? '装上' + (pad ? '' : ' 右键') : '伸懒腰' + (pad ? '' : ' 右键');
            let canTake = near && near.rig && (near.rig.bulb || near.rig.gen);
            CATPOWER.takeBtn.style.display = canTake ? 'block' : 'none';
            if (canTake) CATPOWER.takeBtn.innerText = '取下' + (pad ? '' : ' ' + rk);
            CATPOWER.glowBtn.style.display = CATPOWER.any ? 'block' : 'none';
            CATPOWER.glowBtn.innerText = (CATPOWER.glowOn ? '关亮度 ' : '开亮度 ') + String(keyOf('hub', 'glowToggle') || 'k').toUpperCase();
        }
        function catGlowToggle() { CATPOWER.glowOn = !CATPOWER.glowOn; try { blazeFlash(CATPOWER.glowOn ? '屏幕亮度开了' : '屏幕亮度关了'); } catch (e) { } return true; }
        // 联机：自己在发电就把位置和亮度发出去，别人那边画一团光、屏幕也亮
        function catPowerNetFields() {
            let s = hub && hub.catSrc && hub.catSrc[0]; if (!s) return null;
            return [Math.round(s.x), Math.round(s.z), Math.round(s.lv * 100)];
        }
        function catPowerOnPeer(id, gl) {
            if (!gl || !gl.length) { if (CATPOWER.peers[id]) { catPowerOrb(id, null); delete CATPOWER.peers[id]; } return; }
            CATPOWER.peers[id] = { x: gl[0], z: gl[1], lv: Math.max(0, Math.min(1, gl[2] / 100)), at: performance.now() };
        }
        function catPowerStop() {
            ['overlay', 'btn', 'takeBtn', 'glowBtn'].forEach(function (k) { let e = CATPOWER[k]; if (e && e.parentNode) e.parentNode.removeChild(e); CATPOWER[k] = null; });
            Object.keys(CATPOWER.orbs).forEach(function (id) { catPowerOrb(id, null); });
            CATPOWER.peers = {}; CATPOWER.glowA = 0;
        }
        keyRegister('hub', 'rigTake', 'g', '取下猫身上的灯泡和发电机', function (e) { if (hub && catRigTake() && e && e.preventDefault) e.preventDefault(); });
        keyRegister('hub', 'glowToggle', 'k', '开关灯泡的屏幕亮度', function (e) { if (hub && CATPOWER.any && catGlowToggle() && e && e.preventDefault) e.preventDefault(); });
        (function () {
            window.addEventListener('mousedown', function (e) {
                if (e.button !== 2 || typeof hub === 'undefined' || !hub || !SLEEPCAT.run) return;
                if (catRightClick() && e.preventDefault) e.preventDefault();
            });
            window.addEventListener('contextmenu', function (e) {
                let R = SLEEPCAT.run; if (!R || typeof hub === 'undefined' || !hub) return;
                if (!(R.sh && R.sh.has) && sleepCatNear(R)) e.preventDefault();
            });
        })();
