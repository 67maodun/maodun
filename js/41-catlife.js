        // ── 猫有活气（作者 12-29）：猫盾身体（raceMakeBody：大厅、竞速、监狱、躲避球等）自己会眨眼、呼吸、甩尾巴、抖耳朵，
        // 落地压扁一下，转弯往里歪，急停往前倾。每只猫相位不同，不同步。
        // 全是视觉：只动身体、耳朵、脸、尾巴的缩放和转角，不碰位置、碰撞，也不排在操作后面等（起跳不会因为它晚一帧）。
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
            // 尾巴：一小截细圆锥，挂在身体后面，跟身体共用颜色材质，所以队伍换色时一起变
            // 眨眼只动眼睛：改脸贴图的取样，眼睛那一带（上面约 40%）往眼睛中线压扁，嘴巴不动
            if (L.face && L.face.material) {
                let fm = L.face.material; L.bu = { value: 0 };
                fm.onBeforeCompile = function (sh) {
                    sh.uniforms.uBlink = L.bu;
                    sh.fragmentShader = 'uniform float uBlink;\n' + sh.fragmentShader.replace('#include <map_fragment>',
                        '#ifdef USE_MAP\n vec2 uvB = vUv; if (uvB.y > 0.62) uvB.y = 0.70 + (uvB.y - 0.70) / max(0.1, 1.0 - uBlink);\n vec4 texelColor = texture2D( map, uvB ); texelColor = mapTexelToLinear( texelColor ); diffuseColor *= texelColor;\n#endif');
                };
                fm.customProgramCacheKey = function () { return 'catblink'; };
                fm.needsUpdate = true;
            }
            let pivot = new THREE.Group(); pivot.position.set(0, 3.4, -2.9);
            let tail = new THREE.Mesh(catColorGeometry(new THREE.CylinderGeometry(0.45, 0.85, 5.2, 6)), body.material);
            tail.position.y = 2.4; pivot.add(tail); pivot.rotation.x = -0.55; g.add(pivot); L.tail = pivot;
            u.life = L; CATLIFE.list.push(L);
        }
        function catLifeApply(L, dt, t, near) {
            let g = L.g, p = g.position, dx = p.x - L.px, dz = p.z - L.pz, dy = p.y - L.py;
            let hv = Math.hypot(dx, dz) / dt, vy = dy / dt, yr = Math.atan2(Math.sin(g.rotation.y - L.yaw), Math.cos(g.rotation.y - L.yaw)) / dt;
            L.px = p.x; L.py = p.y; L.pz = p.z; L.yaw = g.rotation.y;
            if (hv > 500 || Math.abs(dy) > 80) { L.hv = 0; L.vy = 0; hv = 0; vy = 0; yr = 0; }   // 传送，不算
            // 落地压扁：刚才在往下掉得挺快，现在停了
            if (L.vy < -14 && vy > -5 && L.sq <= 0) { L.sq = 1; L.sqAmp = Math.max(0.08, Math.min(0.12, 0.08 + (-L.vy - 14) / 600)); }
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
            // 眨眼：隔 2 到 6 秒，闭 0.14 秒
            if (L.face) {
                if (L.blinkT < 0 && t > L.t0 + L.blinkAt) { L.blinkT = 0; }
                if (L.blinkT >= 0) { L.blinkT += dt; let u = L.blinkT / 0.14; if (L.bu) L.bu.value = u >= 1 ? 0 : 0.88 * Math.sin(u * Math.PI); else L.face.scale.y = u >= 1 ? 1 : 1 - 0.85 * Math.sin(u * Math.PI); if (u >= 1) { L.blinkT = -1; L.blinkAt = (t - L.t0) + 2 + Math.random() * 4; } }
            }
            // 耳朵：偶尔抖一下
            if (L.earT < 0 && t > L.t0 + L.earAt) { L.earT = 0; L.earSide = Math.random() < 0.5 ? 0 : 1; }
            let w = 0;
            if (L.earT >= 0) { L.earT += dt; let u = L.earT / 0.32; w = u >= 1 ? 0 : Math.sin(u * Math.PI * 3) * (1 - u) * 0.45; if (u >= 1) { L.earT = -1; L.earAt = (t - L.t0) + 3 + Math.random() * 5; } }
            L.ears.forEach(function (e, i) { let a = i === L.earSide ? w : 0; e.m.rotation.z = e.z0 + a; if (e.out) e.out.rotation.z = e.oz0 + a; });
            // 尾巴：跑得越快甩得越快，转弯往外带一点
            let sp = Math.min(hv, 44);
            L.tail.rotation.y = Math.sin(t * (2.2 + sp * 0.09) + L.ph) * (0.22 + sp * 0.008) - L.tilt * 2;
            L.tail.rotation.x = -0.55 + Math.min(1, sp / 40) * 0.35 + Math.sin(t * 1.3 + L.ph) * 0.04;
        }
        function catLifeTick(nowMs) {
            let now = nowMs || performance.now(), dt = (now - CATLIFE.last) / 1000; CATLIFE.last = now;
            if (!(dt > 0)) return;
            dt = Math.min(dt, 0.1);
            let t = now / 1000, cam = (typeof camera !== 'undefined' && camera) ? camera.position : null, q = 3;
            try { q = graphicsQuality(); } catch (e) { }
            let lim = q <= 1 ? 90 : 220, lim2 = lim * lim;
            let near = [];
            for (let i = CATLIFE.list.length - 1; i >= 0; i--) {
                let L = CATLIFE.list[i];
                if (!L.g.parent) { if (++L.gone > 200) CATLIFE.list.splice(i, 1); continue; }
                L.gone = 0;
                if (!L.g.visible) { L.tail.visible = false; continue; }
                let d2 = 0; if (cam) { let ex = L.g.position.x - cam.x, ez = L.g.position.z - cam.z; d2 = ex * ex + ez * ez; }
                L.d2 = d2; near.push(L);
                if (d2 > lim2) { L.tail.visible = false; continue; }
                catLifeApply(L, dt, t, true);
            }
            // 尾巴每根要多一次绘制：只给最近的 6 只、而且 80 以内的画，别把大厅的绘制次数顶上去
            near.sort(function (a, b) { return a.d2 - b.d2; });
            near.forEach(function (L, k) { L.tail.visible = k < 6 && L.d2 < 80 * 80; });
        }
