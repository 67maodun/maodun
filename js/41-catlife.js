        // ── 猫有活气（作者 12-29）：猫盾身体（raceMakeBody：大厅、竞速、监狱、躲避球等）自己会眨眼、呼吸、抖耳朵，
        // 落地压扁一下，转弯往里歪，急停往前倾。每只猫相位不同，不同步。
        // 全是视觉：只动身体、耳朵、脸的缩放和转角，不碰位置、碰撞，也不排在操作后面等（起跳不会因为它晚一帧）。
        // 每帧画图之前由 gfxHookRenderer 调 catLifeTick(now)。远处和低画质只动近处的。
        const CATLIFE = { list: [], last: 0 };
        function catLifeAttach(g) {
            let u = g.userData; if (u.life || !u.body) return;
            let body = u.body, bg = body.geometry, find = function (geo, skip) { return g.children.filter(function (o) { return o !== skip && o.geometry === geo && o.isMesh && o.material && o.material.side === THREE.BackSide && o.position.distanceTo(skip.position) < 0.01; })[0] || null; };
            let L = {
                g: g, body: body, bodyOut: find(bg, body), ph: Math.random() * 100,
                ears: (u.ears || []).map(function (e) { return { m: e, out: find(e.geometry, e), z0: e.rotation.z, oz0: 0 }; }),
                face: g.children.filter(function (o) { return o.geometry && o.geometry.type === 'PlaneGeometry' && o.material && o.material.map && o.position.y > 6 && o.position.y < 10; })[0] || null,
                blinkAt: 1 + Math.random() * 5, blinkT: -1, earAt: 2 + Math.random() * 5, earT: -1, earSide: 0,
                px: g.position.x, py: g.position.y, pz: g.position.z, yaw: g.rotation.y, hv: 0, vy: 0, tilt: 0, lean: 0, sq: 0, sqAmp: 0.1, brake: 0, lastScale: null, t0: performance.now() / 1000, gone: 0
            };
            L.ears.forEach(function (e) { if (e.out) e.out.rotation.z = e.out.rotation.z; e.oz0 = e.out ? e.out.rotation.z : 0; });
            L.bodyOut && (L.outK = L.bodyOut.scale.x / body.scale.x);
            // 眨眼：默认猫脸换一张闭眼的贴图（两条弯线），嘴不动；别的表情没有闭眼版，先不眨
            if (L.face && L.face.material && typeof catFaceTexture === 'function' && L.face.material.map === catFaceTexture() && typeof catFaceClosedTexture === 'function') { L.openMap = L.face.material.map; L.closedMap = catFaceClosedTexture(3); L.blinkMaps = [L.openMap, catFaceClosedTexture(1), catFaceClosedTexture(2), L.closedMap]; }
            // 头上的东西（脸、耳朵和耳朵的描边、帽子配饰）要跟着身体顶部一起动：身体压扁、前倾、歪的时候它们按同一个变换跟过去，缝不能裂开（作者 12-29）
            body.updateMatrix(); L.m0inv = body.matrix.clone().invert(); L.q0inv = body.quaternion.clone().invert();
            L.rig = g.children.filter(function (o) { return o !== body && o !== L.bodyOut && !o.isSprite && o.position.y >= 7.9 && o.position.y < 20 && !o.userData.ring; }).map(function (o) { return { o: o, p: o.position.clone(), q: o.quaternion.clone() }; });
            L.mv = new THREE.Matrix4(); L.qv = new THREE.Quaternion();
            u.life = L; CATLIFE.list.push(L);
        }
        function catLifeApply(L, dt, t, near) {
            let g = L.g, p = g.position, dx = p.x - L.px, dz = p.z - L.pz, dy = p.y - L.py;
            let hv = Math.hypot(dx, dz) / dt, vy = dy / dt, yr = Math.atan2(Math.sin(g.rotation.y - L.yaw), Math.cos(g.rotation.y - L.yaw)) / dt;
            L.px = p.x; L.py = p.y; L.pz = p.z; L.yaw = g.rotation.y;
            if (hv > 500 || Math.abs(dy) > 80) { L.hv = 0; L.vy = 0; hv = 0; vy = 0; yr = 0; }   // 传送，不算
            // 落地压扁：刚才在往下掉得挺快，现在停了
            if (L.vy < -14 && vy > -5 && L.sq <= 0) { L.sq = 1; L.sqAmp = Math.max(0.06, Math.min(0.18, 0.06 + (-L.vy - 14) / 260)); if (L.vy < -26) catDustPuff(p.x, p.y, p.z, Math.min(1, (-L.vy - 26) / 50)); }   // 压扁量跟着下落速度走；摔得够快才扬一小团灰
            if (L.sq > 0) L.sq = Math.max(0, L.sq - dt / 0.15 * 1.0);
            let sqEnv = L.sq > 0 ? Math.sin((1 - L.sq) * Math.PI) : 0;
            if (L.hv > 25 && hv < L.hv * 0.4) L.brake = 0.25;   // 急停
            L.brake = Math.max(0, L.brake - dt);
            let k = Math.min(1, dt * 10);
            let tiltT = Math.max(-0.14, Math.min(0.14, -yr * 0.04)); L.tilt += (tiltT - L.tilt) * k;   // 最多约 8 度
            let leanT = Math.min(1, hv / 40) * 0.05 + (L.brake > 0 ? 0.12 : 0); L.lean += (leanT - L.lean) * k;
            L.hv = hv; L.vy = vy;
            let b = L.body, s = b.scale;
            // 别的模式有时候自己改身体缩放：和我上次写的不一样就当它是新的底
            if (!L.lastScale || s.x !== L.lastScale.x || s.y !== L.lastScale.y || s.z !== L.lastScale.z) L.base = { x: s.x, y: s.y, z: s.z };
            let br = 0.015 * Math.sin(t * 2.3 + L.ph);   // 呼吸 ±1.5%
            let sy = L.base.y * (1 + br - sqEnv * L.sqAmp), sx = L.base.x * (1 - br * 0.5 + sqEnv * L.sqAmp * 0.5), sz = L.base.z * (1 - br * 0.5 + sqEnv * L.sqAmp * 0.5);
            s.set(sx, sy, sz); L.lastScale = { x: s.x, y: s.y, z: s.z };
            b.rotation.z = L.tilt; b.rotation.x = L.lean;
            if (L.bodyOut) { L.bodyOut.scale.set(sx * L.outK, sy * L.outK, sz * L.outK); L.bodyOut.rotation.z = L.tilt; L.bodyOut.rotation.x = L.lean; }
            b.updateMatrix(); L.mv.multiplyMatrices(b.matrix, L.m0inv); L.qv.copy(b.quaternion).multiply(L.q0inv);
            L.rig.forEach(function (r) { r.o.position.copy(r.p).applyMatrix4(L.mv); r.o.quaternion.copy(L.qv).multiply(r.q); });
            // 眨眼：隔 2 到 6 秒，闭 0.14 秒
            if (L.face) {
                if (L.blinkT < 0 && L.closedMap && t > L.t0 + L.blinkAt) { L.blinkT = 0; }
                if (L.blinkT >= 0) {   // 两只眼睛一起闭一起睁：闭 0.14 秒
                    L.blinkT += dt;
                    if (L.blinkMaps) L.face.material.map = L.blinkT < 0.14 ? L.closedMap : L.openMap;
                    if (L.blinkT >= 0.14) { L.blinkT = -1; L.blinkAt = (t - L.t0) + 2 + Math.random() * 4; }
                }
            }
            // 耳朵：偶尔抖一下
            if (L.earT < 0 && t > L.t0 + L.earAt) { L.earT = 0; L.earSide = Math.random() < 0.5 ? 0 : 1; }
            let w = 0;
            if (L.earT >= 0) { L.earT += dt; let u = L.earT / 0.32; w = u >= 1 ? 0 : Math.sin(u * Math.PI * 3) * (1 - u) * 0.45; if (u >= 1) { L.earT = -1; L.earAt = (t - L.t0) + 3 + Math.random() * 5; } }
            L.ears.forEach(function (e, i) {
                let a = i === L.earSide ? w : 0; L.ez = L.ez || new THREE.Quaternion(); L.ez.setFromAxisAngle(L.zAxis || (L.zAxis = new THREE.Vector3(0, 0, 1)), a);
                e.m.quaternion.multiply(L.ez); if (e.out) e.out.quaternion.multiply(L.ez);   // 在跟着身体的基础上再叠自己的小抖动
            });
            // 小爪子：站着不动时两只手轻轻晃一点点（±4 度），走路、攻击时不加，别的模式摆姿势时先把上一帧加的减掉再叠
            let arms = L.g.userData.arms;
            if (arms && arms.length) {
                L.armOff = L.armOff || [0, 0];
                arms.forEach(function (a, i) {
                    if (i === 0) L.pawK = (L.pawK || 0) + (((hv < 2 && Math.abs(vy) < 2) ? 1 : 0) - (L.pawK || 0)) * Math.min(1, dt * 5);   // 停下来慢慢晃起来，动起来慢慢收回，不突变
                    let off = 0.07 * L.pawK * Math.sin(t * 1.7 + L.ph + i * 2.1);
                    if (L.rig.some(function (r) { return r.o === a; })) {   // 肩膀每帧跟着身体顶部重算姿势，在这个基础上再叠一点
                        if (off) { L.ex = L.ex || new THREE.Quaternion(); L.ex.setFromAxisAngle(L.xAxis || (L.xAxis = new THREE.Vector3(1, 0, 0)), off); a.quaternion.multiply(L.ex); }
                    } else { a.rotation.x -= L.armOff[i] || 0; a.rotation.x += off; L.armOff[i] = off; }
                });
            }
        }
        // ── 假阴影（作者 12-30，先在大厅）：每只猫脚下一块软的半透明黑圆，不是实时阴影。
        // 所有猫共用一张圆形渐变贴图，InstancedMesh 一次画完（只多一次绘制）；离地越高圆越小越淡，落地恢复。
        // 脚下地面高度用大厅现成的碰撞信息（hubGroundYAt，平台算在内，影子不会穿进平台里）。远处不画，快到 70 渐变淡出。画质低档关。
        const CATSH = { max: 24, mesh: null, tex: null, dummy: null, cache: {} };
        function catShadowTex() {
            if (CATSH.tex) return CATSH.tex;
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(0.55, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
            c.fillStyle = g; c.fillRect(0, 0, 64, 64); return (CATSH.tex = new THREE.CanvasTexture(cv));
        }
        function catShadowUpdate(cam, q) {
            let on = q > 1 && typeof hub !== 'undefined' && hub && hub.platforms && typeof hubGroundYAt === 'function' && typeof scene !== 'undefined' && scene;
            if (!CATSH.mesh) {
                if (!on) return;
                let geo = new THREE.PlaneGeometry(1, 1); geo.rotateX(-Math.PI / 2);
                let mat = new THREE.MeshBasicMaterial({ map: catShadowTex(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexColors: false });
                let m = new THREE.InstancedMesh(geo, mat, CATSH.max); m.frustumCulled = false; m.renderOrder = 1; m.count = 0;
                m.instanceColor = null; CATSH.mesh = m; CATSH.dummy = new THREE.Object3D(); CATSH.op = new Float32Array(CATSH.max);
            }
            let m = CATSH.mesh;
            if (!on) { m.visible = false; m.count = 0; return; }
            if (m.parent !== scene) scene.add(m);
            let n = 0, cx = cam ? cam.x : 0, cz = cam ? cam.z : 0, list = [];
            CATLIFE.list.forEach(function (L) {
                if (!L.g.parent || !L.g.visible) return;
                let p = L.g.position, d = Math.hypot(p.x - cx, p.z - cz); if (d > 70) return;
                list.push({ L: L, d: d });
            });
            list.sort(function (a, b) { return a.d - b.d; });
            for (let i = 0; i < list.length && n < CATSH.max; i++) {
                let L = list[i].L, d = list[i].d, p = L.g.position, gy = 0;
                let c = L.shc;
                if (c && Math.abs(c.x - p.x) < 0.05 && Math.abs(c.z - p.z) < 0.05 && Math.abs(c.y - p.y) < 0.05) gy = c.gy;   // 站着不动的不重算
                else { gy = hubGroundYAt(p.x, p.z, p.y); L.shc = { x: p.x, y: p.y, z: p.z, gy: gy }; }
                let h = Math.max(0, p.y - gy), k = Math.max(0, 1 - h / 16);
                let fade = d < 50 ? 1 : Math.max(0, (70 - d) / 20);
                let sc = (L.g.scale && L.g.scale.x || 1);
                CATSH.dummy.position.set(p.x, gy + 0.08, p.z); CATSH.dummy.scale.setScalar(13 * sc * (0.45 + 0.55 * k)); CATSH.dummy.updateMatrix();
                m.setMatrixAt(n, CATSH.dummy.matrix);
                CATSH.op[n] = 0.6 * k * fade;
                n++;
            }
            // 不同的猫透明度不同：用整体透明度取最亮的，再靠缩放表现高度（InstancedMesh 没有每个实例的透明度）
            let op = 0; for (let i = 0; i < n; i++) op = Math.max(op, CATSH.op[i]);
            m.material.opacity = CATSH.cur = (CATSH.cur === undefined ? op : CATSH.cur + (op - CATSH.cur) * 0.2);
            m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
        }
        // 落地小灰尘：几团软软的小圆球，往四周散开、变大、变淡，半秒没了。共用一个池子，最多 24 团，画质低的时候不出
        const CATDUST = { pool: [], q: 3, geo: null };
        function catDustPuff(x, y, z, k) {
            if (CATDUST.q <= 1 || typeof scene === 'undefined' || !scene) return;
            if (!CATDUST.geo) CATDUST.geo = new THREE.SphereGeometry(1, 7, 5);
            let n = 3 + Math.round(k * 2);
            for (let i = 0; i < n; i++) {
                let d = null;
                for (let j = 0; j < CATDUST.pool.length; j++) if (!CATDUST.pool[j].on) { d = CATDUST.pool[j]; break; }
                if (!d) {
                    if (CATDUST.pool.length >= 24) return;
                    d = { m: new THREE.Mesh(CATDUST.geo, new THREE.MeshBasicMaterial({ color: 0xf5ecdc, transparent: true, opacity: 0, depthWrite: false })), on: false };
                    d.m.renderOrder = 2; d.m.frustumCulled = false; CATDUST.pool.push(d);
                }
                let a = Math.PI * 2 * (i + Math.random() * 0.6) / n, sp = 5 + 4 * k + Math.random() * 2;
                d.on = true; d.t = 0; d.life = 0.5 + 0.15 * k; d.vx = Math.cos(a) * sp; d.vz = Math.sin(a) * sp; d.r0 = 0.35 + 0.15 * k; d.op = 0.38 + 0.1 * k;
                d.m.position.set(x + Math.cos(a) * 1.2, y + 0.6, z + Math.sin(a) * 1.2); d.m.scale.setScalar(d.r0); d.m.material.opacity = d.op;
                if (d.m.parent !== scene) scene.add(d.m); d.m.visible = true;
            }
        }
        function catDustTick(dt) {
            for (let i = 0; i < CATDUST.pool.length; i++) {
                let d = CATDUST.pool[i]; if (!d.on) continue;
                d.t += dt; let u = d.t / d.life;
                if (u >= 1 || !d.m.parent) { d.on = false; d.m.visible = false; continue; }
                let e = 1 - u;
                d.m.position.x += d.vx * dt * e; d.m.position.z += d.vz * dt * e; d.m.position.y += 2.2 * dt * e;
                d.m.scale.setScalar(d.r0 * (1 + u * 2.2)); d.m.material.opacity = d.op * e * e;
            }
        }
        function catLifeTick(nowMs) {
            let now = nowMs || performance.now(), dt = (now - CATLIFE.last) / 1000; CATLIFE.last = now;
            if (!(dt > 0)) return;
            if (typeof introHolds === 'function' && introHolds()) return;   // 单人局提示卡片开着整局静止（R1）：呼吸、眨眼、耳朵也停
            dt = Math.min(dt, 0.1);
            let t = now / 1000, cam = (typeof camera !== 'undefined' && camera) ? camera.position : null, q = 3;
            try { q = graphicsQuality(); } catch (e) { }
            let lim = q <= 1 ? 90 : 220, lim2 = lim * lim;
            try { catShadowUpdate(cam, q); } catch (e) { }
            CATDUST.q = q; try { catDustTick(dt); } catch (e) { }
            for (let i = CATLIFE.list.length - 1; i >= 0; i--) {
                let L = CATLIFE.list[i];
                if (!L.g.parent) { if (++L.gone > 200) CATLIFE.list.splice(i, 1); continue; }
                L.gone = 0;
                if (!L.g.visible) continue;
                let d2 = 0; if (cam) { let ex = L.g.position.x - cam.x, ez = L.g.position.z - cam.z; d2 = ex * ex + ez * ez; }
                if (d2 > lim2) continue;
                catLifeApply(L, dt, t, true);
            }
        }
