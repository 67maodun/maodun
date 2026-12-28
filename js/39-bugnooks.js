        // ── 好玩的 bug 角落（作者 12-28）：大厅西边三个专门留的口子，旁边各有一只猫，踩猫被打飞，猫会把人直接打进去。
        //    平时走路进不去，只能被打进去；里面能站能走，穿墙出来；掉进软垫会弹回来。主游戏其他墙照旧推不进（hubKnockOk 不管这里）。
        const BUGNOOKS = [
            { id: 'wall', kind: 'room', x: -170, z: -40, cat: [-170, -18], wall: 0x8d8a82, floor: 0xffe082, egg: '穿墙了', jump: '大厅西边：怪墙' },
            { id: 'exhibit', kind: 'room', x: -170, z: 60, cat: [-170, 82], wall: 0xd4af37, floor: 0xfff3c4, egg: '住进展品', jump: '大厅西边：金色大展品' },
            { id: 'pad', kind: 'pad', x: -225, z: 10, cat: [-203, 10], wall: 0x4fc3f7, floor: 0x81d4fa, egg: '掉出地图', jump: '大厅西边：圆软垫' }
        ];
        const BUG_IN = 5, BUG_OUT = 9, BUG_PAD = 7, BUG_FENCE = 10;
        // 这一点在哪一块：'in' 里面，'ring' 墙或围栏，null 外面
        function bugNookPart(x, z) {
            for (let i = 0; i < BUGNOOKS.length; i++) {
                let n = BUGNOOKS[i], dx = Math.abs(x - n.x), dz = Math.abs(z - n.z);
                if (n.kind === 'room') { if (dx < BUG_IN && dz < BUG_IN) return 'in'; if (dx < BUG_OUT && dz < BUG_OUT) return 'ring'; }
                else { let d = Math.hypot(x - n.x, z - n.z); if (d < BUG_PAD) return 'in'; if (d < BUG_FENCE) return 'ring'; }
            }
            return null;
        }
        // 走路：从外面走进墙或围栏不行；已经在里面的（被打进去的）往哪走都行
        function bugNookWalkBlocks(nx, nz, px, pz) { return bugNookPart(nx, nz) && !bugNookPart(px, pz); }
        function bugNooksBuild() {
            if (!hub || hub.bugBuilt) return; hub.bugBuilt = true;
            BUGNOOKS.forEach(function (n) {
                let parts = [];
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
                m.position.set(n.x, 0, n.z); m.frustumCulled = false; scene.add(m); hub.meshes.push(m);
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
            if (!hub.bugKnocked || performance.now() - hub.bugKnockAt > 3000 || hub.knock) return;
            let n = hub.bugKnocked, inside = n.kind === 'room' ? (Math.abs(hub.p.x - n.x) < BUG_IN - 0.5 && Math.abs(hub.p.z - n.z) < BUG_IN - 0.5) : Math.hypot(hub.p.x - n.x, hub.p.z - n.z) < BUG_PAD - 0.5;
            if (!inside) return;
            hub.bugKnocked = null;
            try { achEgg(n.egg); } catch (e) { }
            if (n.kind === 'pad') {
                let ax = n.cat[0] - n.x, az = n.cat[1] - n.z, l = Math.hypot(ax, az) || 1;
                hub.bounce = { n: n, t: 0, ex: n.x + ax / l * (BUG_FENCE + 4), ez: n.z + az / l * (BUG_FENCE + 4) };
                try { sfxPlay([260, 380, 560, 840], 0.22, 0.1, 'sine'); blazeFlash('软垫把你弹回来了'); } catch (e) { }
            } else { try { blazeFlash(n.id === 'wall' ? '你被打进墙里了' : '你住进展品里了'); } catch (e) { } }
        }
