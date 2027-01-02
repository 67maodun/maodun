        // ════════════════════════════════════════════════════════
        //  睡觉的方块猫（作者 12-26）：摆设，蜷着睡，走近停下来半秒出一个小按钮，点它或按 Enter 就是摸摸。
        //  样子照对战丑版的方块猫。纯动画：不给钱、不影响任何数值、不进碰撞、AI 和追捕者不理它、联机不发消息。
        //  成就 cat lover：对同一只猫连续摸 10 下（两下之间不超过 3 秒、不走开、不换猫），摸完才算，次数不存。
        //  用法：sleepCatStart({ scene, spots: [{ x, y, z, rot, sc }], pos: () => {x,y,z}, range, busy: () => 要不要藏, alive: () => 模式还在不在 })
        //  各模式开局调一次，模式结束 alive 变假它自己收场。别的地方想让按钮让开，busy 里返回真。
        // ════════════════════════════════════════════════════════
        const SLEEPCAT = { run: null, tex: {}, cols: [0xf0a64a, 0x9e9e9e, 0xeceff1, 0x6d4c41, 0xffcc80, 0x90a4ae, 0xffab91, 0xd7ccc8], pets: { cat: null, n: 0, t: 0 } };
        function sleepCatTex(kind) {
            if (SLEEPCAT.tex[kind]) return SLEEPCAT.tex[kind];
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d');
            if (kind === 'fish') {
                cv.width = 96; cv.height = 96; c.fillStyle = '#fff'; c.strokeStyle = '#7ec8e3'; c.lineWidth = 5; c.beginPath(); c.arc(48, 44, 36, 0, 6.3); c.fill(); c.stroke();
                c.beginPath(); c.moveTo(30, 76); c.lineTo(22, 92); c.lineTo(46, 80); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = '#d9a35c'; c.strokeStyle = '#6d4c2f'; c.lineWidth = 3; c.beginPath(); c.moveTo(24, 44); c.quadraticCurveTo(40, 26, 62, 38); c.lineTo(76, 28); c.lineTo(70, 44); c.lineTo(76, 60); c.lineTo(62, 50); c.quadraticCurveTo(40, 62, 24, 44); c.closePath(); c.fill(); c.stroke();
                c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(32, 41, 2.5, 0, 6.3); c.fill();
            } else if (kind === 'bang') {
                c.fillStyle = '#ff5252'; c.strokeStyle = '#fff'; c.lineWidth = 5; c.beginPath(); c.arc(32, 32, 26, 0, 6.3); c.fill(); c.stroke();
                c.fillStyle = '#fff'; c.fillRect(28, 14, 8, 22); c.beginPath(); c.arc(32, 46, 4.5, 0, 6.3); c.fill();
            } else if (kind === 'z') {
                c.font = 'bold 46px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#3d4a7a'; c.strokeText('z', 32, 34); c.fillStyle = '#fff'; c.fillText('z', 32, 34);
            } else {
                c.fillStyle = '#ff6b8a'; c.strokeStyle = '#fff'; c.lineWidth = 4; c.beginPath(); c.moveTo(32, 54); c.bezierCurveTo(2, 32, 8, 6, 32, 20); c.bezierCurveTo(56, 6, 62, 32, 32, 54); c.fill(); c.stroke();
            }
            return (SLEEPCAT.tex[kind] = new THREE.CanvasTexture(cv));
        }
        function sleepCatSprite(kind, size) {
            let s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sleepCatTex(kind), transparent: true, depthWrite: false }));
            s.scale.set(size, size, 1); s.visible = false; return s;
        }
        function sleepCatBox(w, h, d, col, x, y, z, parent) {
            let m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col }));
            m.position.set(x, y, z); parent.add(m); return m;
        }
        // 造一只：返回 { g, ... }。大小按 1 米左右画，sc 是缩放。
        // 把几块不一起动的小零件合成一个网格（顶点上色），少画几次。parts: [{ geo, col, x, y, z, ry }]
        function sleepCatMerge(parts) {
            let pos = [], nor = [], colr = [], idx = [], base = 0;
            parts.forEach(function (pt) {
                let g = pt.geo.index ? pt.geo : pt.geo.toNonIndexed(), m = new THREE.Matrix4().makeRotationY(pt.ry || 0); m.setPosition(pt.x || 0, pt.y || 0, pt.z || 0);
                g = g.clone(); g.applyMatrix4(m);
                let P = g.attributes.position, Nn = g.attributes.normal, c = new THREE.Color(pt.col);
                for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(Nn.getX(i), Nn.getY(i), Nn.getZ(i)); colr.push(c.r, c.g, c.b); }
                if (g.index) { for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + base); } else { for (let i = 0; i < P.count; i++) idx.push(base + i); }
                base += P.count;
            });
            let geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); geo.setIndex(idx);
            return new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true }));
        }
        function sleepCatMake(sc, col) {
            col = col || SLEEPCAT.cols[Math.floor(Math.random() * SLEEPCAT.cols.length)];
            let g = new THREE.Group();
            let body = sleepCatMerge([{ geo: new THREE.BoxGeometry(1.1, 0.55, 1.3), col: col }, { geo: new THREE.BoxGeometry(0.28, 0.2, 0.36), col: 0xffffff, x: -0.26, y: -0.18, z: 1.02 }, { geo: new THREE.BoxGeometry(0.28, 0.2, 0.36), col: 0xffffff, x: 0.26, y: -0.18, z: 1.02 }]); body.position.y = 0.3; g.add(body);
            let head = new THREE.Group(); head.position.set(0, 0.36, 0.62); g.add(head);
            let hm = sleepCatMerge([{ geo: new THREE.BoxGeometry(0.85, 0.6, 0.75), col: col, y: 0.06 }, { geo: new THREE.ConeGeometry(0.18, 0.36, 4), col: col, x: -0.26, y: 0.5, ry: 0.78 }, { geo: new THREE.ConeGeometry(0.18, 0.36, 4), col: col, x: 0.26, y: 0.5, ry: 0.78 }, { geo: new THREE.BoxGeometry(0.12, 0.08, 0.05), col: 0xff8fa3, y: -0.02, z: 0.385 }]);
            head.add(hm);
            let em = sleepCatMerge([{ geo: new THREE.BoxGeometry(0.22, 0.045, 0.04), col: 0x222222, x: -0.2 }, { geo: new THREE.BoxGeometry(0.22, 0.045, 0.04), col: 0x222222, x: 0.2 }]); em.position.set(0, 0.1, 0.385); head.add(em);
            let eyes = [em];
            let tail = new THREE.Group(); tail.position.set(0, 0.3, -0.62); tail.rotation.y = 2.4; g.add(tail);
            sleepCatBox(0.16, 0.16, 0.95, col, 0, 0, -0.45, tail);
            let sh = new THREE.Mesh(new THREE.CircleGeometry(0.95, 14), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false }));
            sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
            let zs = [0, 1, 2].map(function () { let s = sleepCatSprite('z', 0.4); g.add(s); return s; });
            let hs = [0, 1, 2, 3, 4].map(function () { let s = sleepCatSprite('h', 0.4); g.add(s); return { s: s, t: 0, vx: 0 }; });
            let bub = sleepCatSprite('bang', 1.1); bub.position.set(0, 1.9, 0.3); g.add(bub);
            // 前爪：肩膀在身体侧前方，一根胳膊加一个爪垫，绕肩膀转（抬起来再往下拍），不是飘在脸旁边的一小块
            let hand = new THREE.Group(); sleepCatBox(0.2, 0.2, 0.62, col, 0, 0, 0.3, hand); sleepCatBox(0.27, 0.21, 0.24, 0xf2c9a0, 0, -0.01, 0.68, hand); hand.position.set(0.5, 0.18, 0.4); hand.visible = false; g.add(hand);
            g.scale.setScalar(sc || 1);
            return { g: g, sh: sh, body: body, head: head, tail: tail, eyes: eyes, zs: zs, hs: hs, bub: bub, hand: hand, ph: Math.random() * 6, petT: 0, petK: 0, flip: 0, hi: 0, scale: sc || 1, col: col };
        }
        // 开始以后再加一只猫（大厅的 bug 角落用）
        function sleepCatAddCat(R, sp) {
            let c = sleepCatMake(sp.sc || 1); c.g.position.set(sp.x, sp.y || 0, sp.z); c.g.rotation.y = sp.rot || 0; c.sc = sp.sc || 1;
            R.o.scene.add(c.g); R.cats.push(c); return c;
        }
        function sleepCatStart(o) {
            sleepCatStop();
            let R = { o: o, cats: [], hint: null, last: performance.now(), still: 0, px: null, py: null, pz: null, shown: null, raf: null };
            (o.spots || []).forEach(function (sp) {
                let c = sleepCatMake(sp.sc || 1); c.g.position.set(sp.x, sp.y || 0, sp.z); c.g.rotation.y = sp.rot || 0; c.sc = sp.sc || 1;
                o.scene.add(c.g); R.cats.push(c);
            });
            let b = document.createElement('button');
            b.id = 'sleepcat-btn'; b.type = 'button';
            b.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:150px; z-index:40; display:none; padding:8px 14px; border:2px solid #fff; border-radius:20px; background:#ff6b8a; color:#fff; font:bold 15px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35);';
            b.innerText = (gState.control === 'pad' ? '摸摸' : '摸摸 ' + String(keyOf('all', 'sleepcat') || 'v').toUpperCase());
            b.onclick = function () { sleepCatPetNear(); };
            document.body.appendChild(b); R.hint = b;
            if (o.follow) {
                let fb = document.createElement('button'); fb.id = 'sleepcat-follow-btn'; fb.type = 'button';
                fb.style.cssText = 'position:fixed; right:14px; bottom:260px; z-index:40; display:none; padding:8px 12px; border:2px solid #fff; border-radius:18px; background:#7e57c2; color:#fff; font:bold 14px system-ui,sans-serif; box-shadow:0 2px 6px rgba(0,0,0,.35); cursor:pointer;';
                fb.innerText = (gState.control === 'pad' ? '让猫睡觉' : '让猫睡觉 ' + String(keyOf('hub', 'catSleep') || 'x').toUpperCase() + ' 或 ' + String(keyOf('hub', 'hubReset') || 'r').toUpperCase());
                fb.onclick = function () { sleepCatFollowStop(R); };
                document.body.appendChild(fb); R.followBtn = fb;
            }
            if (o.shieldCfg) sleepCatShieldInit(R);
            if (o.feed) {
                let f = document.createElement('button');
                f.id = 'sleepcat-feed-btn'; f.type = 'button';
                f.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:196px; z-index:40; display:none; padding:8px 14px; border:2px solid #fff; border-radius:20px; background:#f5a623; color:#fff; font:bold 15px system-ui,sans-serif; box-shadow:0 2px 8px rgba(0,0,0,.35);';
                f.onclick = function () { sleepCatFeedNear(); };
                document.body.appendChild(f); R.feedBtn = f;
                R.fish = []; R.carry = 0; R.fishT = 0; R.fat = R.cats[o.feed.cat | 0] || null;
                if (R.fat) R.fat.fat = true;
                sleepCatFeedLook(R);
                if (R.fat && sleepCatFedLeft() > 0) sleepCatFishTopUp(R, 3);
            }
            SLEEPCAT.run = R;
            // 钟和小房子、屋里的猫一开始就摆好，不等循环第一帧（不然晚几秒才冒出来）
            if (o.clockPos && typeof eggsLobbyTick === 'function') { try { let p0 = o.pos && o.pos(); if (p0) eggsLobbyTick(R, 0, performance.now() / 1000, p0); } catch (e) { } }
            R.raf = requestAnimationFrame(sleepCatLoop);
        }
        function sleepCatStop() {
            let R = SLEEPCAT.run; if (!R) return;
            SLEEPCAT.run = null;
            if (R.raf) cancelAnimationFrame(R.raf);
            if (typeof EGGX !== 'undefined') { EGGX.win = null; if (EGGX.clockBtn && EGGX.clockBtn.parentNode) EGGX.clockBtn.parentNode.removeChild(EGGX.clockBtn); EGGX.clockBtn = null; if (EGGX.xh && EGGX.xh.parentNode) EGGX.xh.parentNode.removeChild(EGGX.xh); EGGX.xh = null; }
            // 彩蛋的小房子和钟也要从场景里拿掉：以前只清了变量，房子留在场景里，进了爬塔这些模式，开局视野里还立着一栋红屋顶的房子，每回大厅一次还多盖一栋
            if (R.eggs) { [R.eggs.win && R.eggs.win.g, R.eggs.clock].forEach(function (o) { if (o && o.parent) o.parent.remove(o); }); }
            if (typeof catPowerStop === 'function') catPowerStop();
            R.cats.forEach(function (c) { if (c.g.parent) c.g.parent.remove(c.g); if (c.arm && c.arm.parent) c.arm.parent.remove(c.arm); });
            if (R.hint && R.hint.parentNode) R.hint.parentNode.removeChild(R.hint);
            if (R.sh) { if (R.sh.item && R.sh.item.parent) R.sh.item.parent.remove(R.sh.item); if (R.sh.mesh && R.sh.mesh.parent) R.sh.mesh.parent.remove(R.sh.mesh); if (R.sh.btn && R.sh.btn.parentNode) R.sh.btn.parentNode.removeChild(R.sh.btn); if (R.sh.dbtn && R.sh.dbtn.parentNode) R.sh.dbtn.parentNode.removeChild(R.sh.dbtn); if (R.sh.plat && R.sh.plat.parent) R.sh.plat.parent.remove(R.sh.plat); if (R.sh.cdEl && R.sh.cdEl.parentNode) R.sh.cdEl.parentNode.removeChild(R.sh.cdEl); }
            if (R.feedBtn && R.feedBtn.parentNode) R.feedBtn.parentNode.removeChild(R.feedBtn);
            if (R.followBtn && R.followBtn.parentNode) R.followBtn.parentNode.removeChild(R.followBtn);
            (R.fish || []).forEach(function (f) { if (f.m.parent) f.m.parent.remove(f.m); });
            SLEEPCAT.pets = { cat: null, n: 0, t: 0 };
        }
        function sleepCatNear(R) {
            let p = R.o.pos && R.o.pos(); if (!p) return null;
            let best = null, bd = R.o.range || 3.2;
            R.cats.forEach(function (c) {
                let d = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z);
                if (d < bd && Math.abs((c.g.position.y || 0) - (p.y || 0)) < (R.o.dy || 40)) { bd = d; best = c; }
            });
            // 手上有小鱼干、今天还能喂，馋猫在范围里就先选它，别被旁边另一只抢走
            if (R.fat && R.carry > 0 && sleepCatFedLeft() > 0 && best !== R.fat) {
                let d2 = Math.hypot(R.fat.g.position.x - p.x, R.fat.g.position.z - p.z);
                if (d2 < (R.o.range || 3.2) && Math.abs((R.fat.g.position.y || 0) - (p.y || 0)) < (R.o.dy || 40)) best = R.fat;
            }
            return best;
        }
        function sleepCatLoop() {
            let R = SLEEPCAT.run; if (!R) return;
            R.raf = requestAnimationFrame(sleepCatLoop);
            if (R.o.alive && !R.o.alive()) { sleepCatStop(); return; }
            if (R.o.swat === false && typeof introFrozen === 'function' && introFrozen()) { R.last = performance.now(); return; }   // 单人局卡片开着整局静止
            // 低帧率别变慢动作：一帧隔得久就拆成几小步各走 ≤0.05 秒，最多补 0.25 秒（猫的踩、挠、推计时跟玩家同速）
            let now = performance.now(), total = Math.min(0.25, (now - R.last) / 1000), n = Math.max(1, Math.ceil(total / 0.05 - 1e-6)); R.last = now;
            for (let i = 0; i < n && SLEEPCAT.run === R; i++) sleepCatLoopStep(R, total / n, now / 1000 - total * (n - 1 - i) / n, i === 0, total);
        }
        function sleepCatLoopStep(R, dt, tsec, first, total) {
            let p = R.o.pos && R.o.pos();
            if (p && first) {   // 站定的计时按整帧算，不按每一小步
                let moved = R.px === null ? 99 : Math.hypot(p.x - R.px, p.z - R.pz) / Math.max(total, 0.001);
                R.px = p.x; R.py = p.y; R.pz = p.z;
                if (moved > (R.o.still || 1.5)) R.still = 0; else R.still += total;
            }
            let near = sleepCatNear(R);
            let busy = R.o.busy ? !!R.o.busy() : false;
            let show = !!near && R.still >= 0.5 && !busy;
            R.shown = show ? near : null;
            R.hint.style.display = show ? 'block' : 'none';
            if (R.o.follow && p) sleepCatFollowTick(R, dt, tsec, p);
            R.cats.forEach(function (c) { sleepCatAnim(c, dt, tsec); });
            if (typeof catPowerTick === 'function' && typeof hub !== 'undefined' && hub && R.o.follow) catPowerTick(R, dt, tsec);
            if (R.ghostT > 0) R.ghostT -= dt;
            if (p) R.cats.forEach(function (c) { let dd = Math.hypot(c.g.position.x - p.x, c.g.position.z - p.z); c.g.visible = dd < 60 || !!c.following; c.far = c.following ? false : dd > 30; c.farz = c.following ? true : dd > 55; c.sh.visible = !c.far; c.tail.visible = !c.far; c.eyes.forEach(function (e) { e.visible = !c.far; }); });
            if (p) {
                (R.fish || []).forEach(function (f) { f.m.visible = Math.hypot(f.x - p.x, f.z - p.z) < 45; });
                if (R.eggs) { if (R.eggs.win) R.eggs.win.g.visible = Math.hypot(R.eggs.win.g.position.x - p.x, R.eggs.win.g.position.z - p.z) < 110; if (R.eggs.clock) R.eggs.clock.visible = Math.hypot(R.eggs.clock.position.x - p.x, R.eggs.clock.position.z - p.z) < 110; }
            }
            if (R.o.feed) sleepCatFeedTick(R, dt, tsec, p, busy);
            if (R.sh) sleepCatShieldTick(R, dt, tsec, p);
            if (R.o.clockPos && typeof eggsLobbyTick === 'function') eggsLobbyTick(R, dt, tsec, p);
            if (p && R.o.swat !== false) sleepCatSwatTick(R, dt, p);
        }
        const SLEEPCAT_PET_LEN = 6.7;
        const SLEEPCAT_RUBBER_D = 85;   // 大厅里走路每秒 44，离猫 16 以内能摸，走开不到两秒就拉到这么长
        // 手臂拉到头：手臂啪地缩回来（用收手那一段），猫被带得翻一下，叫一声，不吓人
        function sleepCatRubber(c) {
            c.rubber = true; c.petT = SLEEPCAT_PET_LEN * 0.07; c.flip = 0.7;
            try { sfxPlay([260, 520, 330], 0.3, 0.06, 'triangle'); blazeFlash('手拉太长，啪地弹回来了'); } catch (e) { }
            try { achEgg('橡胶人'); } catch (e) { }
        }
        // 摸猫、踩猫的时候自己的身体变半透明，别挡住手和猫
        function sleepCatGhost(R, dt, on) {
            let body = R.o.shieldCfg && R.o.shieldCfg.body ? R.o.shieldCfg.body() : null; if (!body) return;
            R.gk = (R.gk || 0) + ((on || 0) - (R.gk || 0)) * Math.min(1, dt * 8);
            let shm = R.sh ? R.sh.mesh : null;
            if (body.userData.gsh !== shm) { (body.userData.gms || []).forEach(function (x) { x.m.opacity = x.o; x.m.transparent = x.t; }); body.userData.gms = null; body.userData.gsh = shm; }
            if (!body.userData.gms) { let list = []; body.traverse(function (o) { if (o.isMesh && o.material && list.indexOf(o.material) < 0) list.push(o.material); }); body.userData.gms = list.map(function (m) { return { m: m, o: m.opacity, t: m.transparent }; }); }
            let k = R.gk < 0.02 ? 0 : R.gk;
            body.userData.gms.forEach(function (x) { x.m.opacity = x.o * (1 - 0.72 * k); x.m.transparent = k > 0 ? true : x.t; });
        }
        // ── 猫跟随（作者 12-28，只在大厅 o.follow）：摸过的猫醒来，一直慢慢跟在你后面，一次一只；按"让猫睡觉"它走回原来的地方睡下 ──
        // 复位：猫留在原地，慢慢走过来，隔得太远（超过 90）就直接蹦到你旁边。进房子：猫进不去，在门外等。离开大厅（进模式）：猫都睡回原位，回来重新摸。
        const SLEEPCAT_FOLLOW_V = 14;
        const SWAT_PUSH = 15;   // 猫拍一下把人推开的基础距离（作者 12-29：被击飞不够远，原来 9 现在 15；弹弹鞋高处踩的系数见 js/39 的 KNOCK_K，封顶 45 不变）
        function sleepCatFollowSet(R, c) {
            if (c.bugTo || c.portalCat || c.following || c.heaven) return;
            if (typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(c.g.position.x, c.g.position.z, true)) return;   // 屋里的猫不跟
            R.cats.forEach(function (x) { if (x.following) { x.following = false; x.goHome = true; } });
            if (!c.home) c.home = { x: c.g.position.x, z: c.g.position.z, rot: c.g.rotation.y };
            c.following = true; c.goHome = false; c.stuck = 0;
            try { sleepCatMeow(0.7); blazeFlash('猫醒了，跟着你走'); } catch (e) { }
        }
        function sleepCatFollowStop(R) {
            R = R || SLEEPCAT.run; if (!R) return;
            R.cats.forEach(function (c) { if (c.following) { c.following = false; c.goHome = true; } });
            SLEEPCAT.pets.n = 0;   // 取消之后重新数
            try { blazeFlash('猫回去睡觉了'); } catch (e) { }
        }
        function sleepCatCanStand(x, z) {
            if (typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(x, z, true)) return false;
            if (typeof bugNookPart === 'function' && bugNookPart(x, z)) return false;
            if (typeof hubInHill === 'function' && hubInHill(x, 0, z)) return false;
            return true;
        }
        function sleepCatStep(c, tx, tz, v, dt) {
            let dx = tx - c.g.position.x, dz = tz - c.g.position.z, d = Math.hypot(dx, dz); if (d < 0.01) return 0;
            let st = Math.min(d, v * dt), nx = c.g.position.x + dx / d * st, nz = c.g.position.z + dz / d * st;
            if (!sleepCatCanStand(nx, nz)) {
                if (sleepCatCanStand(nx, c.g.position.z)) nz = c.g.position.z; else if (sleepCatCanStand(c.g.position.x, nz)) nx = c.g.position.x; else return -1;
            }
            let mv = Math.hypot(nx - c.g.position.x, nz - c.g.position.z);
            c.g.position.x = nx; c.g.position.z = nz;
            if (mv > 0.001) { let ty = Math.atan2(dx, dz), r = c.g.rotation.y, df = Math.atan2(Math.sin(ty - r), Math.cos(ty - r)); c.g.rotation.y = r + df * Math.min(1, dt * 8); }
            return mv;
        }
        function sleepCatFollowTick(R, dt, t, p) {
            let any = false;
            R.cats.forEach(function (c) {
                c.walkT = Math.max(0, (c.walkT || 0) - dt);
                if (c.following) {
                    any = true;
                    let d = Math.hypot(p.x - c.g.position.x, p.z - c.g.position.z);
                    if (d > 90 && !(c.petT > 0)) {   // 隔太远（复位、传送之后）：蹦到你旁边
                        for (let k = 0; k < 12; k++) { let a = k / 12 * 6.283, x = p.x + Math.cos(a) * 10, z = p.z + Math.sin(a) * 10; if (sleepCatCanStand(x, z)) { c.g.position.x = x; c.g.position.z = z; break; } }
                        c.stuck = 0; return;
                    }
                    if (d > 4.5) {   // 贴在脚边跟着
                        let r = sleepCatStep(c, p.x, p.z, SLEEPCAT_FOLLOW_V, dt);
                        if (r > 0) c.walkT = 0.2;
                        if (r > SLEEPCAT_FOLLOW_V * dt * 0.4) c.stuck = 0; else {   /* 贴着障碍边蹭着走、一帧只挪一点点，也算卡住 */ c.stuck = (c.stuck || 0) + dt; if (c.stuck > 4 && d < 40) { for (let k = 0; k < 12; k++) { let a = k / 12 * 6.283, x = p.x + Math.cos(a) * 9, z = p.z + Math.sin(a) * 9; if (sleepCatCanStand(x, z)) { c.g.position.x = x; c.g.position.z = z; c.stuck = 0; break; } } } }
                    } else { let dx = p.x - c.g.position.x, dz = p.z - c.g.position.z, ty = Math.atan2(dx, dz), rr = c.g.rotation.y; c.g.rotation.y = rr + Math.atan2(Math.sin(ty - rr), Math.cos(ty - rr)) * Math.min(1, dt * 4); }
                } else if (c.goHome && c.home) {
                    let r = sleepCatStep(c, c.home.x, c.home.z, SLEEPCAT_FOLLOW_V, dt);
                    if (r > 0) c.walkT = 0.2;
                    if (r === 0 || r < 0 || Math.hypot(c.home.x - c.g.position.x, c.home.z - c.g.position.z) < 0.4) { c.g.position.x = c.home.x; c.g.position.z = c.home.z; c.g.rotation.y = c.home.rot; c.goHome = false; }
                }
            });
            if (R.followBtn) R.followBtn.style.display = any ? 'block' : 'none';
        }
        // 醒着走路的样子：身子一颠一颠，睁眼，尾巴摆，不冒 zzz
        function sleepCatWalkAnim(c, dt, t) {
            let awake = c.following || c.goHome || c.awake;
            if (!awake) return false;
            let w = c.walkT > 0 ? 1 : 0;
            c.body.scale.y = 1; c.body.position.y = 0.3 + Math.abs(Math.sin(t * 9)) * 0.07 * w;
            c.head.position.y = 0.4 + Math.abs(Math.sin(t * 9 + 1)) * 0.05 * w;
            c.tail.rotation.y = 2.4 + Math.sin(t * 5) * 0.5;
            c.eyes.forEach(function (e) { e.scale.y += (3 - e.scale.y) * 0.3; });
            return true;
        }
        function sleepCatAnim(c, dt, t) {
            let breath = Math.sin(t * 1.8 + c.ph), awk = sleepCatWalkAnim(c, dt, t);
            if (!awk) {
                c.body.scale.y = 1 + breath * 0.06; c.body.position.y = 0.3 + breath * 0.015;
                c.head.position.y = 0.36 + breath * 0.02;
                c.tail.rotation.y = 2.4 + Math.sin(t * 0.9 + c.ph) * 0.35 * (Math.sin(t * 0.3 + c.ph) > 0.4 ? 1.6 : 0.4);
            }
            let pet = c.petT > 0;
            if (pet) c.petT = Math.max(0, c.petT - dt);
            let u = pet ? 1 - c.petT / SLEEPCAT_PET_LEN : 0;
            c.hand.visible = false;
            if (!pet) c.rubber = false;
            else if (!c.rubber && SLEEPCAT.run && SLEEPCAT.run.o.pos) {   // 摸着摸着往后走，手臂拉到最长就啪地弹回来：彩蛋橡胶人
                let pp = SLEEPCAT.run.o.pos();
                if (pp && Math.hypot(pp.x - c.g.position.x, pp.z - c.g.position.z) > SLEEPCAT_RUBBER_D) sleepCatRubber(c);
            }
            sleepCatArm(c, pet ? u : -1);
            if (pet) {
                let s = Math.sin(Math.min(1, u) * Math.PI);
                c.head.rotation.z = Math.sin(u * 10) * 0.12 * s; c.head.rotation.x = -0.18 * s;
                c.eyes.forEach(function (e) { e.scale.y = 1 + s * 1.2; });
            } else { c.head.rotation.z *= 0.85; c.head.rotation.x *= 0.85; if (!awk) c.eyes.forEach(function (e) { e.scale.y += (1 - e.scale.y) * 0.2; }); }
            if (c.swatT > 0) {
                c.swatT = Math.max(0, c.swatT - dt); let u2 = 1 - c.swatT / 1.1, s2 = Math.sin(Math.min(1, u2) * Math.PI);
                c.eyes.forEach(function (e) { e.scale.y = 1 + s2 * 3.5; });
                // 前摇：胳膊绕肩膀往上抬过头顶（身子也往后一缩），然后狠狠往前下方拍下去，再收回
                let up = u2 < 0.55 ? u2 / 0.55 : Math.max(0, 1 - (u2 - 0.55) / 0.12), hit = u2 < 0.55 ? 0 : u2 < 0.67 ? (u2 - 0.55) / 0.12 : Math.max(0, 1 - (u2 - 0.67) / 0.33);
                c.hand.visible = true; c.hand.position.set(0.5, 0.18, 0.4); c.hand.rotation.x = -2.5 * up * (1 - hit) + 0.55 * hit; c.hand.rotation.z = -0.25 * up;
                c.head.rotation.x = -0.25 * s2;
                let pf = u2 < 0.75 ? Math.min(1, u2 / 0.15) : Math.max(0, (1 - u2) / 0.25);   // 炸毛：很快鼓起来，爪子打完慢慢消
                c.pulse = 1 + 0.08 * s2 + 0.24 * pf * (1 + 0.06 * Math.sin(t * 55));
                c.tail.scale.setScalar(1 + 0.9 * pf);
                if (!c.fur) sleepCatFurMake(c);
                c.fur.visible = pf > 0.05; c.fur.scale.setScalar(0.4 + 0.6 * pf);
            } else { c.pulse = 1; if (!pet) { c.hand.rotation.z = 0; c.hand.rotation.x = 0; } if (c.fur && c.fur.visible) { c.fur.visible = false; c.tail.scale.setScalar(1); } }
            if (c.dazeT > 0) { c.dazeT = Math.max(0, c.dazeT - dt); c.head.rotation.z = Math.sin(t * 9) * 0.22 * Math.min(1, c.dazeT * 2); }
            if (c.eatT > 0) { c.eatT = Math.max(0, c.eatT - dt); let u3 = 1 - c.eatT / 1.4; c.g.rotation.y = c.baseRot + u3 * Math.PI * 4; c.g.position.y = c.baseY + Math.abs(Math.sin(u3 * Math.PI * 3)) * 0.8 * c.scale; if (c.eatT === 0) { c.g.rotation.y = c.baseRot; c.g.position.y = c.baseY; } }
            sleepCatFitScale(c);
            if (c.flip > 0) { c.flip = Math.max(0, c.flip - dt); c.g.rotation.z = Math.sin((1 - c.flip / 0.7) * Math.PI) * 0.5; } else c.g.rotation.z *= 0.8;
            c.zs.forEach(function (s, i) {
                let k = ((t * 0.35 + i / 3 + c.ph) % 1);
                s.visible = !c.farz && !c.awake && !c.following && !c.goHome; s.position.set(0.15 + k * 0.7 + (i - 1) * 0.15, 0.9 + k * 1.7, 0.7); s.material.opacity = Math.min(1, Math.sin(k * Math.PI) * 1.4); s.scale.set(0.65 + k * 0.7, 0.65 + k * 0.7, 1);
            });
            if (c.bangT > 0) { c.bangT -= dt; c.bub.visible = true; c.bub.material.depthTest = false; c.bub.scale.setScalar((1.1 + Math.sin(t * 16) * 0.12) * 1.9); } else c.bub.visible = false;
            c.hs.forEach(function (h) {
                if (h.t > 0) { h.t -= dt; h.s.visible = true; h.s.position.y += dt * 0.9; h.s.position.x += h.vx * dt; h.s.material.opacity = Math.min(1, h.t * 2); if (h.t <= 0) h.s.visible = false; }
            });
        }
        // 摸猫的手臂：从猫盾的肩膀伸到猫头上，来回摸三下再收回（u 是 0 到 1 的进度，-1 是没在摸）
        function sleepCatArm(c, u) {
            let R = SLEEPCAT.run; if (!R) return;
            let body = R.o.shieldCfg && R.o.shieldCfg.body ? R.o.shieldCfg.body() : null, hnd = body && body.userData && body.userData.hands ? body.userData.hands[1] : null;
            if (u < 0 || !R.o.pos) { if (c.arm) c.arm.visible = false; if (c.armHand) { c.armHand.visible = true; c.armHand = null; } return; }
            let p = R.o.pos(); if (!p) return;
            if (!c.arm) {
                let g = new THREE.Group(), col = new THREE.MeshLambertMaterial({ color: 0xf2c9a0 });
                let bar = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), col); bar.position.z = 0.5; g.add(bar);
                let paw = new THREE.Mesh(new THREE.SphereGeometry(0.95, 10, 8), col); g.add(paw);
                g.userData.bar = bar; g.userData.paw = paw; c.arm = g; R.o.scene.add(g);
            }
            let hp = c.g.position, sc = c.scale || 1;
            let sx = p.x, sy = (p.y || 0) + 8, sz = p.z;
            if (hnd) {
                // 手从猫盾自己的手（右手）的位置伸出去，颜色跟那只手一样（跟着皮肤色走）；伸的时候原来那只手先藏起来
                let wp = new THREE.Vector3(); hnd.getWorldPosition(wp); sx = wp.x; sy = wp.y; sz = wp.z;
                if (hnd.material && hnd.material.color) c.arm.userData.bar.material.color.copy(hnd.material.color);
                hnd.visible = false; c.armHand = hnd;
            }
            let ext = u < 0.1 ? u / 0.1 : u > 0.92 ? (1 - u) / 0.08 : 1;   // 伸出去、摸、收回来
            let wob = Math.sin(Math.max(0, Math.min(1, (u - 0.1) / 0.82)) * Math.PI * 14) * 1.4 * sc;
            let tx = hp.x, ty = (hp.y || 0) + 1.6 * sc, tz = hp.z;
            let dx = tx - sx, dz = tz - sz, d = Math.hypot(dx, dz) || 1, nx = -dz / d, nz = dx / d;
            let ex = sx + (tx + nx * wob - sx) * ext, ey = sy + (ty - sy) * ext, ez = sz + (tz + nz * wob - sz) * ext;
            let g = c.arm, len = Math.max(0.1, Math.hypot(ex - sx, ey - sy, ez - sz));
            g.position.set(sx, sy, sz); g.lookAt(ex, ey, ez); g.visible = true;
            g.userData.bar.scale.set(1.5, 1.5, len); g.userData.bar.position.z = len / 2; g.userData.paw.position.z = len;
        }
        // 摸摸：手伸过去、猫蹭一下眯眼冒小心心叫一声；第三下起翻个身；连摸十下是成就
        function sleepCatPetNear() {
            let R = SLEEPCAT.run; if (!R || !R.shown) return false;
            sleepCatPet(R.shown); return true;
        }
        function sleepCatPet(c) {
            let P = SLEEPCAT.pets, now = performance.now();
            if (c.petT > 0 && now - (c.petAt || 0) < 350) return;   // 连点太快不算
            c.petAt = now;
            if (P.cat !== c || now - P.t > 3000) P.n = 0;
            P.cat = c; P.t = now; P.n++;
            if (P.n === 6 && SLEEPCAT.run && SLEEPCAT.run.o.follow) sleepCatFollowSet(SLEEPCAT.run, c);   // 连着摸 6 下才跟着走，按 R 或让猫睡觉键取消（作者 12-29）
            // 一下摸 6.7 秒；摸的时候再按，继续摸、照样数一下（连摸十下的成就不用等十个 6.7 秒）
            if (c.petT > 0) { if (c.petT < SLEEPCAT_PET_LEN * 0.2) c.petT = SLEEPCAT_PET_LEN * 0.2; } else c.petT = SLEEPCAT_PET_LEN;
            c.petK++;
            let k = 0; c.hs.forEach(function (h) { if (k < 3 && h.t <= 0) { h.t = 1.1 + Math.random() * 0.4; h.s.position.set((Math.random() - 0.5) * 0.5, 0.9, 0.6); h.vx = (Math.random() - 0.5) * 0.5; k++; } });
            if (P.n % 3 === 0) c.flip = 0.7;
            try { sfxPlay(P.n % 3 === 0 ? [660, 880, 740] : [740, 560], 0.28, 0.05, 'sine'); } catch (e) { }
            if (P.n >= 10) { P.n = 0; sleepCatLover(); }
        }
        function sleepCatLover() {
            let A = achState();
            if (!A.c.catlover) { A.c.catlover = 1; achCheck('catlover'); }
        }
        keyRegister('all', 'sleepcat', 'v', '摸猫、喂猫', null);
        keyRegister('hub', 'catSleep', 'x', '让猫睡觉', function (e) { if (SLEEPCAT.run && SLEEPCAT.run.cats.some(function (c) { return c.following; })) { sleepCatFollowStop(SLEEPCAT.run); if (e && e.preventDefault) e.preventDefault(); } });
        keyRegister('hub', 'sleepcatDrop', 'q', '丢盾和丢手里的道具', function (e) { if ((sleepCatShieldDrop() || (typeof propDrop === 'function' && propDrop())) && e && e.preventDefault) e.preventDefault(); });
        (function () {
            let k = keyEntry('all', 'sleepcat');
            if (k) k.def = 'v';   // 猫盾工业那份先登记了回车，这里改成全游戏没人用的 V，跟聊天不抢
            if (k) k.fn = function (e) { if ((sleepCatFeedNear() || sleepCatPetNear()) && e && e.stopImmediatePropagation) { e.stopImmediatePropagation(); e.preventDefault(); } };
        })();

        // ── 跳到猫身上，猫惊醒挠一爪，把人往外推一小下（只在休闲的地方，o.swat 不是 false 才挠；比赛里 o.swat 设 false，猫只抖耳朵翻身）──
        // 踩猫一套动作（作者 12-28）：先软软地喵一声，猫炸毛（身子鼓起来、背上竖起小毛、尾巴蓬起来），再伸爪子打一下，配击飞的声音把人打飞。
        // 自己踩、AI 踩、联机来的真人踩，猫的反应一样；被打飞的只有踩猫的本机玩家，别人在他们自己那台机器上被打飞。
        function sleepCatCtx() {
            try {
                if (!sfxCtx) sfxCtx = new (window.AudioContext || window.webkitAudioContext)();
                if (sfxCtx.state === 'suspended' && !document.hidden) sfxCtx.resume();
                return sfxCtx;
            } catch (e) { return null; }
        }
        // 软软的一声喵：三角波从低往高再往下滑，过低通滤波，轻轻的，不尖
        function sleepCatMeow(vol) {
            let v = (vol || 1) * 0.1 * audioVol('sfx'); if (v <= 0.00001 || !SFX_ENABLED) return;
            let ctx = sleepCatCtx(); if (!ctx) return;
            try {
                let t = ctx.currentTime, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
                o.type = 'triangle'; o2.type = 'sine';
                o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(860, t + 0.14); o.frequency.linearRampToValueAtTime(640, t + 0.4);
                o2.frequency.setValueAtTime(1040, t); o2.frequency.linearRampToValueAtTime(1720, t + 0.14); o2.frequency.linearRampToValueAtTime(1280, t + 0.4);
                lp.type = 'lowpass'; lp.frequency.value = 1800;
                g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.linearRampToValueAtTime(v * 0.8, t + 0.2); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.45);
                let g2 = ctx.createGain(); g2.gain.value = 0.25;
                o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(ctx.destination);
                o.start(t); o2.start(t); o.stop(t + 0.5); o2.stop(t + 0.5);
            } catch (e) { }
        }
        // 爪子打中、把人打飞：一声闷闷的"啪"加一下往上飞的滑音
        function sleepCatHitSfx(vol) {
            try { sfxPlay([300, 170, 100], 0.22, 0.26 * (vol || 1), 'triangle'); sfxNoise(0.12, 0.1 * (vol || 1), 1700, 600, 1.1); sfxPlay([380, 560, 820], 0.16, 0.12 * (vol || 1), 'sine'); } catch (e) { }
        }
        // 背上竖起来的小毛，平时看不见（第一次踩猫才建）
        function sleepCatFurMake(c) {
            let g = new THREE.Group(), geo = new THREE.ConeGeometry(0.1, 0.34, 4), mat = new THREE.MeshLambertMaterial({ color: c.col || 0xcfcfcf });
            let pts = [[0, 0.62, -0.4, 0, 1, -0.2], [0, 0.66, 0, 0, 1, 0], [0, 0.62, 0.4, 0, 1, 0.2], [-0.4, 0.58, -0.3, -0.8, 0.8, -0.2], [0.4, 0.58, -0.3, 0.8, 0.8, -0.2], [-0.4, 0.58, 0.3, -0.8, 0.8, 0.2], [0.4, 0.58, 0.3, 0.8, 0.8, 0.2], [-0.56, 0.36, 0, -1, 0.3, 0], [0.56, 0.36, 0, 1, 0.3, 0], [0, 0.4, -0.68, 0, 0.3, -1]];
            pts.forEach(function (q) {
                let m = new THREE.Mesh(geo, mat); m.position.set(q[0], q[1], q[2]);
                m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(q[3], q[4], q[5]).normalize()); g.add(m);
            });
            g.visible = false; c.g.add(g); c.fur = g;
        }
        function sleepCatSwatStart(R, c, who) {
            c.swatCd = 2.2; c.swatT = 1.1; c.bangT = 3; c.dazeT = 6.7;
            if (who === 'me' && typeof hub !== 'undefined' && hub && hub.props) { c.swatPeak = hub.props.peak || 0; c.swatBase = hub.props.base || 0; c.swatW = typeof propWeight === 'function' ? propWeight() : 1; }
            if (who === 'me') { R.ghostT = 2.2; SLEEPCAT.pets = { cat: null, n: 0, t: 0 }; }
            if (R.o.swat === false) { c.flip = 0.7; return; }
            c.swatPend = 0.9; c.swatWho = who;
            sleepCatMeow(who === 'me' ? 1 : 0.6);
            if (who === 'me') { try { blazeFlash(R.sh && R.sh.has ? '猫要挠你了，快举盾！' : '猫要挠你了！'); } catch (e) { } }
        }
        function sleepCatSwatTick(R, dt, p) {
            R.cats.forEach(function (c) {
                if (c.swatCd > 0) c.swatCd -= dt;
                let top = 3.2 * c.scale, rad = 2.6 * c.scale;
                let dx = p.x - c.g.position.x, dz = p.z - c.g.position.z, d = Math.hypot(dx, dz);
                let air = (R.o.air ? R.o.air() : null) || { up: p.y - (c.g.position.y || 0), vy: 0 };
                let pu = c.pd !== undefined && c.pd < rad + 8 ? c.pu : undefined; c.pu = air.up; c.pd = d;   // 上一帧的高度：帧很慢时一帧掉很远，跨过了判定段也算踩中
                let hit = d < rad && (air.up > 0.8 || (pu !== undefined && pu > 0.8)) && air.up < top + 3 && air.vy <= 0;
                if (!hit || c.swatCd > 0) return;
                if (c.bugTo && hub && (hub.bounce || hub.tele)) return;
                sleepCatSwatStart(R, c, 'me');
            });
            // 别人（大厅路人 AI、联机来的真人）踩猫：猫一样喵、炸毛、伸爪；位置往下掉才算踩
            if (R.o.others) {
                R.opy = R.opy || {};
                R.o.others().forEach(function (q, i) {
                    let key = q.id || i, py = R.opy[key]; R.opy[key] = q.y;
                    if (py === undefined || q.y >= py) return;
                    R.cats.forEach(function (c) {
                        if (c.swatCd > 0) return;
                        let top = 3.2 * c.scale, rad = 2.6 * c.scale, up = q.y - (c.g.position.y || 0);
                        if (Math.hypot(q.x - c.g.position.x, q.z - c.g.position.z) < rad && up > 0.8 && up < top + 3) sleepCatSwatStart(R, c, 'other');
                    });
                });
            }
            R.cats.forEach(function (c) {
                if (!(c.swatPend > 0)) return;
                c.swatPend -= dt; if (c.swatPend > 0) return;
                if (c.swatWho === 'other') { sleepCatHitSfx(0.5); return; }
                let dx = p.x - c.g.position.x, dz = p.z - c.g.position.z, d = Math.hypot(dx, dz);
                let k = d < 0.1 ? 0 : 1, nx = k ? dx / d : 1, nz = k ? dz / d : 0, f = c.knock || 1;   // 下面按峰值高度和重量重算
                if (sleepCatShieldBlock(R, nx, nz)) { c.dazeT = 1.2; try { sfxPlay([1500, 2100], 0.25, 0.05, 'triangle'); } catch (e) { } if (typeof bugHeadSink === 'function' && d < 1.2 * c.scale) bugHeadSink(c); return; }
                if (c.bugTo && typeof bugNookPush === 'function' && bugNookPush(c)) { sleepCatHitSfx(1); return; }
                if (typeof bugKnockDist === 'function' && c.swatPeak) { f = bugKnockDist(c.swatPeak, c.swatW || 1, SWAT_PUSH * (c.knock || 1)) / SWAT_PUSH; }
                if (R.o.push) R.o.push(nx, nz, SWAT_PUSH * f);
                sleepCatHitSfx(1);
            });
        }

        function sleepCatFitScale(c) {
            let n = c.fatN | 0, sc = c.scale, pu = c.pulse || 1;
            let fx = 1 + 0.09 * n + (n >= 10 ? 0.35 : 0), fy = 1 + 0.05 * n + (n >= 10 ? 0.35 : 0);
            c.g.scale.set(sc * fx * pu, sc * fy * pu, sc * fx * pu);
        }
        // ── 喂小鱼干：大厅只有一只馋猫，每天最多喂 10 次，每次 +10 币，猫胖一圈，第 10 次拿成就"大肥猫"。次数和日期存 gState.catFeed ──
        function sleepCatToday() { let d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
        function sleepCatFed() {
            let t = sleepCatToday();
            if (!gState.catFeed || gState.catFeed.d !== t) gState.catFeed = { d: t, n: 0 };
            return gState.catFeed.n | 0;
        }
        function sleepCatFedLeft() { return 10 - sleepCatFed(); }
        function sleepCatFeedLook(R) {
            if (!R.fat) return;
            R.fat.fatN = sleepCatFed();
            if (!R.bubble) {
                R.bubble = sleepCatSprite('fish', 0.9); R.fat.g.add(R.bubble); R.bubble.position.set(-0.7, 1.8, 0.4);
            }
            R.bubble.visible = sleepCatFedLeft() > 0;
        }
        function sleepCatFishTex() {
            if (SLEEPCAT.tex.fishdry) return SLEEPCAT.tex.fishdry;
            let cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; let c = cv.getContext('2d');
            c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = '#6d4c2f';
            c.fillStyle = '#d9a35c'; c.beginPath(); c.moveTo(14, 32); c.quadraticCurveTo(40, 6, 92, 24); c.lineTo(122, 8); c.lineTo(112, 32); c.lineTo(122, 56); c.lineTo(92, 40); c.quadraticCurveTo(40, 58, 14, 32); c.closePath(); c.fill(); c.stroke();
            c.strokeStyle = '#8a6238'; c.lineWidth = 2;
            for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(38 + i * 10, 20 + i); c.lineTo(42 + i * 10, 44 - i); c.stroke(); }
            c.beginPath(); c.moveTo(30, 32); c.lineTo(96, 32); c.stroke();
            c.fillStyle = '#3b2a1a'; c.beginPath(); c.arc(28, 28, 3.5, 0, 6.3); c.fill();
            return (SLEEPCAT.tex.fishdry = new THREE.CanvasTexture(cv));
        }
        function sleepCatFishMesh() {
            let top = new THREE.MeshBasicMaterial({ map: sleepCatFishTex(), transparent: true }), sd = new THREE.MeshLambertMaterial({ color: 0xd9a35c });
            let m = new THREE.Mesh(boxTwoMats(new THREE.BoxGeometry(3.2, 0.5, 1.6), 2), [sd, top]);
            return m;
        }
        function sleepCatFishTopUp(R, n) {
            if (R.o.feed && R.o.feed.noSpot) return;   // 小鱼干也由大厅道具刷新点刷
            if (sleepCatFedLeft() <= 0) return;
            while (R.fish.length < n && R.fish.length + R.carry < 3) {
                let sp = R.o.freeSpot ? R.o.freeSpot() : null; if (!sp) return;
                let m = sleepCatFishMesh(); m.position.set(sp.x, (sp.y || 0) + 0.25, sp.z); m.rotation.y = Math.random() * 6.28;
                R.o.scene.add(m); R.fish.push({ m: m, x: sp.x, z: sp.z, y: sp.y || 0 });
            }
        }
        function sleepCatFeedTick(R, dt, t, p, busy) {
            if (!R.fat) return;
            let left = sleepCatFedLeft();
            R.fish.forEach(function (f, i) { f.m.position.y = f.y + 0.3 + Math.sin(t * 3 + i) * 0.1; f.m.rotation.y += dt * 0.6; });
            if (R.pend && R.pend.length) { for (let i = R.pend.length - 1; i >= 0; i--) { if ((R.pend[i] -= dt) <= 0) { R.pend.splice(i, 1); sleepCatFishTopUp(R, 3); } } }
            if (p && left > 0) {
                for (let i = R.fish.length - 1; i >= 0; i--) {
                    let f = R.fish[i];
                    if (Math.hypot(p.x - f.x, p.z - f.z) < 4 && Math.abs((p.y || 0) - f.y) < 6 && R.carry < 3) {
                        R.o.scene.remove(f.m); R.fish.splice(i, 1); R.carry++;
                        (R.pend = R.pend || []).push(60);
                        try { sfxPlay([880, 1100], 0.15, 0.04, 'sine'); blazeFlash('捡到小鱼干，拿去喂头上有小鱼干气泡的猫'); } catch (e) { }
                    }
                }
            }
            let near = R.shown === R.fat && R.carry > 0 && left > 0;
            R.feedBtn.style.display = (near && R.still >= 0.5 && !busy) ? 'block' : 'none';
            R.feedBtn.innerText = '喂小鱼干' + (R.carry > 1 ? ' x' + R.carry : '') + (gState.control === 'pad' ? '' : ' Enter');
            R.feedShown = R.feedBtn.style.display === 'block';
            if (R.bubble && R.bubble.visible) { let k = Math.sin(t * 2.2) * 0.06; R.bubble.position.y = 1.8 + k; }
            if (R.plus) { R.plus.t -= dt; R.plus.s.position.y += dt * 1.6; R.plus.s.material.opacity = Math.min(1, R.plus.t * 1.5); if (R.plus.t <= 0) { R.plus.s.parent && R.plus.s.parent.remove(R.plus.s); R.plus = null; } }
        }
        function sleepCatFeedNear() {
            let R = SLEEPCAT.run; if (!R || !R.fat || !R.feedShown) return false;
            if (R.carry <= 0 || sleepCatFedLeft() <= 0) return false;
            R.carry--;
            let n = sleepCatFed() + 1; gState.catFeed.n = n;
            coinsAdd(null, 10);
            R.fat.fatN = n; R.fat.eatT = 1.4; R.fat.baseRot = R.fat.g.rotation.y; R.fat.baseY = R.fat.g.position.y;
            R.fat.petT = 0.9;
            let k = 0; R.fat.hs.forEach(function (h) { if (k < 4) { h.t = 1.4; h.s.position.set((Math.random() - 0.5) * 0.6, 1, 0.6); h.vx = (Math.random() - 0.5) * 0.6; k++; } });
            let cv = document.createElement('canvas'); cv.width = 128; cv.height = 64; let c = cv.getContext('2d');
            c.font = 'bold 44px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 7; c.strokeStyle = '#7a4b00'; c.strokeText('+10', 64, 34); c.fillStyle = '#ffd54f'; c.fillText('+10', 64, 34);
            let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthWrite: false })); sp.scale.set(2.2, 1.1, 1); sp.position.set(0, 2.2, 0);
            if (R.plus && R.plus.s.parent) R.plus.s.parent.remove(R.plus.s);
            R.fat.g.add(sp); R.plus = { s: sp, t: 1.4 };
            try { sfxPlay([660, 880, 1040], 0.3, 0.06, 'sine'); } catch (e) { }
            if (n >= 10) {
                let A = achState(); if (!A.c.fatcat) { A.c.fatcat = 1; achCheck('fatcat'); }
                if (R.bubble) R.bubble.visible = false;
                R.fish.forEach(function (f) { R.o.scene.remove(f.m); }); R.fish = []; R.carry = 0; R.pend = [];
            }
            saveProgress();
            return true;
        }

        // ── 盾牌：一面蓝底白十字金边的盾，大厅里捡起来，举盾正对着猫挡住那一爪 ──
        function sleepCatShieldMesh() {
            let sh = new THREE.Shape();
            sh.moveTo(-1, 1.2); sh.lineTo(1, 1.2); sh.lineTo(1, 0); sh.quadraticCurveTo(1, -1.2, 0, -1.9); sh.quadraticCurveTo(-1, -1.2, -1, 0); sh.lineTo(-1, 1.2);
            let g = new THREE.Group();
            let rim = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: 0xf2b632 }));
            g.add(rim);
            let inner = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: 0x2f6fd0 }));
            inner.scale.set(0.82, 0.82, 1); inner.position.set(0, 0.08, 0.22); g.add(inner);
            let w = new THREE.MeshLambertMaterial({ color: 0xffffff });
            let v = new THREE.Mesh(new THREE.BoxGeometry(0.34, 2.0, 0.1), w); v.position.set(0, 0.1, 0.46); g.add(v);
            let h = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.1), w); h.position.set(0, 0.55, 0.46); g.add(h);
            let inner2 = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.2, bevelEnabled: false }), new THREE.MeshLambertMaterial({ color: 0x2f6fd0 }));
            inner2.scale.set(0.82, 0.82, 1); inner2.position.set(0, 0.08, -0.17); g.add(inner2);
            let v2 = v.clone(); v2.position.z = -0.22; g.add(v2); let h2 = h.clone(); h2.position.z = -0.22; g.add(h2);
            return g;
        }
        // 火花：挡住的那一下，在盾前面炸几颗小亮点
        function sleepCatSpark(scene, x, y, z) {
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d');
            c.fillStyle = '#fff6b0'; c.strokeStyle = '#ffb300'; c.lineWidth = 3; c.beginPath();
            for (let i = 0; i < 8; i++) { let a = i * Math.PI / 4, r = i % 2 ? 11 : 28; c.lineTo(32 + Math.cos(a) * r, 32 + Math.sin(a) * r); }
            c.closePath(); c.fill(); c.stroke();
            let tex = new THREE.CanvasTexture(cv), list = [];
            for (let i = 0; i < 6; i++) {
                let sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })); sp.scale.set(1.4, 1.4, 1); sp.position.set(x, y, z); scene.add(sp);
                let a = Math.random() * 6.28; list.push({ s: sp, vx: Math.cos(a) * 9, vy: 4 + Math.random() * 6, vz: Math.sin(a) * 9, t: 0.5 });
            }
            let last = performance.now();
            (function step() {
                let now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now; let alive = false;
                list.forEach(function (q) { if (q.t <= 0) return; q.t -= dt; alive = true; q.s.position.x += q.vx * dt; q.s.position.y += q.vy * dt; q.s.position.z += q.vz * dt; q.vy -= 14 * dt; q.s.material.opacity = Math.max(0, q.t * 2); if (q.t <= 0) scene.remove(q.s); });
                if (alive) requestAnimationFrame(step);
            })();
        }

        // 盾牌的状态：R.sh = { item 刷新点上那面, plat 小台子, mesh 拿在手上那面, has 拿了没, up 举着没, upT 还能举多久, cd 冷却, k 举起的程度 }
        // 大厅地上固定一个点一直刷盾（立在小台子上慢慢转），走过去就拿到，拿走几秒后同一位置再刷；每个人自己屏幕上的刷新点都在，联机里谁都拿得到。
        // 点一下右键（手机点盾按钮）举 2 秒自己放下，冷却 3 秒；按 Q 丢盾，盾直接消失，想要再去刷新点拿。
        const SLEEPCAT_SHIELD = { upT: 2, cd: 3, respawn: 4 };
        function sleepCatShieldInit(R) {
            let cfg = R.o.shieldCfg, it = sleepCatShieldMesh();
            it.scale.setScalar(1.5); it.position.set(cfg.x, 3.6, cfg.z); R.o.scene.add(it);
            let plat = new THREE.Group();
            let base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.0, 1.0, 14), new THREE.MeshLambertMaterial({ color: 0x8d6e63 })); base.position.y = 0.5; plat.add(base);
            let top = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.4, 0.5, 14), new THREE.MeshLambertMaterial({ color: 0xffd54f })); top.position.y = 1.25; plat.add(top);
            plat.position.set(cfg.x, 0, cfg.z); plat.visible = !cfg.noSpot; R.o.scene.add(plat);
            R.sh = { item: it, plat: plat, mesh: null, has: false, up: false, upT: 0, cd: 0, k: 0, btn: null, dbtn: null, t: 0, respawn: 0 };
            if (!SLEEPCAT.mouse) {
                SLEEPCAT.mouse = true;
                window.addEventListener('mousedown', function (e) { let R2 = SLEEPCAT.run; if (R2 && R2.sh && R2.sh.has && e.button === 2) sleepCatShieldRaise(R2); });
                window.addEventListener('contextmenu', function (e) { let R2 = SLEEPCAT.run; if (R2 && R2.sh && R2.sh.has) e.preventDefault(); });
            }
            let b = document.createElement('button');
            b.id = 'sleepcat-shield-btn'; b.type = 'button'; b.innerText = '盾';
            b.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:250px; width:56px; height:56px; z-index:40; display:none; border:3px solid #fff; border-radius:50%; background:#2f6fd0; color:#fff; font:bold 17px system-ui,sans-serif; padding:0;';
            b.addEventListener('touchstart', function (e) { e.preventDefault(); sleepCatShieldRaise(R); }, { passive: false });
            b.onclick = function () { sleepCatShieldRaise(R); };
            document.body.appendChild(b); R.sh.btn = b;
            let d = document.createElement('button');
            d.id = 'sleepcat-drop-btn'; d.type = 'button'; d.innerText = '丢盾';
            d.style.cssText = 'position:fixed; left:calc(50% + 84px); transform:translateX(-50%); bottom:256px; width:44px; height:44px; z-index:40; display:none; border:3px solid #fff; border-radius:50%; background:#8d6e63; color:#fff; font:bold 13px system-ui,sans-serif; padding:0;';
            d.addEventListener('touchstart', function (e) { e.preventDefault(); sleepCatShieldDrop(); }, { passive: false });
            d.onclick = function () { sleepCatShieldDrop(); };
            document.body.appendChild(d); R.sh.dbtn = d;
            let cdEl = document.createElement('div');
            cdEl.id = 'sleepcat-shield-cd'; cdEl.style.cssText = 'position:fixed; left:50%; transform:translateX(-50%); bottom:318px; z-index:40; display:none; padding:4px 12px; border-radius:12px; background:rgba(20,20,30,0.75); color:#fff; font:bold 14px system-ui,sans-serif; pointer-events:none;';
            document.body.appendChild(cdEl); R.sh.cdEl = cdEl;
        }
        // 举盾：点一下举 2 秒，冷却 3 秒
        function sleepCatShieldRaise(R) {
            R = R || SLEEPCAT.run; let S = R && R.sh; if (!S || !S.has || S.up || S.cd > 0) return false;
            S.up = true; S.upT = SLEEPCAT_SHIELD.upT; try { sfxPlay([500, 700], 0.15, 0.04, 'triangle'); } catch (e) { }
            return true;
        }
        // 丢盾：盾直接消失，不留在地上，也不会自己长出来；想要再去刷新点拿
        function sleepCatShieldDrop() {
            let R = SLEEPCAT.run; if (!R || !R.sh || !R.sh.has) return false;
            let S = R.sh;
            if (S.mesh && S.mesh.parent) S.mesh.parent.remove(S.mesh);
            S.mesh = null; S.has = false; S.up = false; S.k = 0; S.cd = 0;
            try { sfxPlay([500, 360, 240], 0.25, 0.06, 'triangle'); blazeFlash('盾丢了，刷新点那里能再拿'); } catch (e) { }
            return true;
        }
        // 拿到盾牌（刷新点上捡起来、测试直接给，都走这里）
        function sleepCatShieldGrab(R) {
            R = R || SLEEPCAT.run; let S = R && R.sh, cfg = R && R.o.shieldCfg; if (!S || S.has) return false;
            S.has = true; S.item.visible = false; S.respawn = cfg.noSpot ? 1e9 : SLEEPCAT_SHIELD.respawn; S.cd = 0; S.up = false; S.k = 0;
            let body = cfg.body && cfg.body();
            if (body) { S.mesh = sleepCatShieldMesh(); S.mesh.scale.setScalar(1.7); body.add(S.mesh); }
            try { sfxPlay([700, 900, 1200], 0.2, 0.05, 'triangle'); blazeFlash(gState.control === 'pad' ? '拿到盾牌，点盾按钮举盾' : '拿到盾牌，点右键举盾'); } catch (e) { }
            return true;
        }
        function sleepCatShieldTick(R, dt, t, p) {
            let S = R.sh, cfg = R.o.shieldCfg;
            // 刷新点：没被拿走就一直立在台子上转；拿走后几秒同一位置再刷
            if (cfg.noSpot) S.item.visible = false;   // 刷新点交给大厅道具刷新（js/40-props.js）
            if (S.respawn > 0 && !cfg.noSpot) { S.respawn -= dt; if (S.respawn <= 0) S.item.visible = true; }
            if (S.item.visible) {
                S.item.position.y = 3.6 + Math.sin(t * 2.4) * 0.3; S.item.rotation.y = t * 1.1;
                if (!S.has && p && Math.hypot(p.x - cfg.x, p.z - cfg.z) < 4.5) sleepCatShieldGrab(R);
            }
            let busy = R.o.busy ? R.o.busy() : false;
            if (!S.has) { S.btn.style.display = 'none'; S.dbtn.style.display = 'none'; S.cdEl.style.display = 'none'; return; }
            // 举 2 秒自己放下，再冷却 3 秒（上举的 up 被别处直接设成 true、没设 upT 时当作一直举，测试用）
            if (S.up && S.upT !== undefined && S.upT > 0) { S.upT -= dt; if (S.upT <= 0) { S.up = false; S.cd = SLEEPCAT_SHIELD.cd; } }
            else if (!S.up && S.cd > 0) S.cd = Math.max(0, S.cd - dt);
            let pad = gState.control === 'pad' && !busy;
            S.btn.style.display = pad ? 'flex' : 'none'; S.dbtn.style.display = pad ? 'block' : 'none';
            S.btn.style.opacity = S.cd > 0 ? '0.45' : '1'; S.btn.innerText = S.cd > 0 ? String(Math.ceil(S.cd)) : '盾';
            S.cdEl.style.display = (!busy && S.cd > 0) ? 'block' : 'none'; if (S.cd > 0) S.cdEl.innerText = '盾冷却 ' + S.cd.toFixed(1) + ' 秒';
            S.k += ((S.up ? 1 : 0) - S.k) * Math.min(1, dt * 9);
            if (S.mesh) {
                // 平时拿在身体前斜方，举起来正对正前方（身体朝哪盾面朝哪）
                let k = S.k;
                S.mesh.position.set(-5.2 * (1 - k), 6.4 + 0.8 * k + Math.sin(t * 3) * 0.2 * (1 - k), 3.2 + 3.3 * k);
                S.mesh.rotation.set(0, -0.75 * (1 - k), 0);
                S.mesh.scale.setScalar(1.7 + 0.9 * k);
                if (S.cd > 0) S.mesh.scale.multiplyScalar(0.92);
            }
        }
        // 举着盾的时候，不管猫从哪个方向挠都挡得住（站在猫身上踩时猫从下面挠，也挡得住）
        function sleepCatShieldBlock(R, nx, nz) {
            let S = R.sh, cfg = R.o.shieldCfg; if (!S || !S.has || !S.up || S.k < 0.5) return false;
            let f = cfg.face ? cfg.face() : { x: 0, z: 1 }, p = R.o.pos();
            sleepCatSpark(R.o.scene, p.x + f.x * 2.6, p.y + 3.4, p.z + f.z * 2.6);
            try { blazeFlash('无效！'); } catch (e) { }
            let A = achState(); if (!A.c.nope) { A.c.nope = 1; achCheck('nope'); }
            return true;
        }
