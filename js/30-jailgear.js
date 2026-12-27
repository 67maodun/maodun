        // ══════════════════════════════════════════════════════════
        //  监狱救援的场上道具和每局一个变化（作者 12-27）
        //  道具：烟雾弹、加速鞋、纸箱，场上固定几个点，中心对称，捡走 20 秒后又刷出来。
        //  变化：没变化局、停电局、多一扇门局、巡逻猫局。四种对两队都一样，所以不用量胜率。
        //  联机：变化编号跟着 JAIL_START 发；捡和用走 JAIL_EV（gpick、guse），谁拍板谁广播。
        // ══════════════════════════════════════════════════════════
        const JAIL_VARIANTS = [
            { id: 'none', name: '没变化局', tip: '这局没有变化，老老实实打。' },
            { id: 'dark', name: '停电局', tip: '停电了，只看得见身边。' },
            { id: 'door', name: '多一扇门局', tip: '监狱多了一扇门，两边都好救人。' },
            { id: 'cat', name: '巡逻猫局', tip: '场上多了一只巡逻猫，碰到谁谁被弹开。' }
        ];
        const JAIL_GEAR = {
            smoke: { name: '烟雾弹', col: 0x90a4ae, tip: '扔下一团烟，烟里看不见人。' },
            shoes: { name: '加速鞋', col: 0xffca28, tip: '5 秒跑得快。' },
            box: { name: '纸箱', col: 0xa1887f, tip: '钻进去站着不动，对面看不见你，一动就露馅。' }
        };
        const JAIL_GEAR_KINDS = ['smoke', 'shoes', 'box'];
        function jailPickVariant() { return Math.floor(Math.random() * JAIL_VARIANTS.length); }
        function jailVision() { return jail && jail.vision ? jail.vision : JAIL.aiVision; }

        function jailGearMesh(kind) {
            let g = new THREE.Group();
            let m = function (c) { return new THREE.MeshLambertMaterial({ color: c }); };
            let ringC = JAIL_GEAR[kind].col;
            let ring = new THREE.Mesh(new THREE.RingGeometry(4.5, 6, 20), new THREE.MeshBasicMaterial({ color: ringC, transparent: true, opacity: 0.8, side: THREE.DoubleSide }));
            ring.rotation.x = -Math.PI / 2; ring.position.y = 0.6; g.add(ring);
            let body = new THREE.Group(); body.position.y = 5; g.add(body);
            if (kind === 'smoke') {
                let bomb = new THREE.Mesh(new THREE.SphereGeometry(2.8, 12, 10), m(0x263238)); bomb.position.set(-1.2, -1, 0); body.add(bomb);
                let cap = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.2, 1.3, 8), m(0x546e7a)); cap.position.set(-1.2, 1.9, 0); body.add(cap);
                let fuse = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 2, 5), m(0x8d6e63)); fuse.position.set(-0.7, 3.3, 0); fuse.rotation.z = -0.6; body.add(fuse);
                let spark = new THREE.Mesh(new THREE.OctahedronGeometry(0.9), new THREE.MeshBasicMaterial({ color: 0xffc107 })); spark.position.set(0.1, 4.4, 0); body.add(spark);
                [[2.4, 1.6, 0.4, 2.4], [4.4, 0.2, -0.6, 2], [3.2, 3.2, -0.3, 1.9], [1.8, -0.8, 1.4, 1.8]].forEach(function (p) {
                    let puff = new THREE.Mesh(new THREE.SphereGeometry(p[3], 9, 7), new THREE.MeshLambertMaterial({ color: 0xffffff }));
                    puff.position.set(p[0], p[1], p[2]); body.add(puff);
                });
            } else if (kind === 'shoes') {
                let sole = new THREE.Mesh(new THREE.BoxGeometry(8, 1.2, 3.6), m(0xffffff)); sole.position.set(0.4, -2.4, 0); body.add(sole);
                let toe = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2, 3.4), m(0xe53935)); toe.position.set(2.6, -1.2, 0); body.add(toe);
                let back = new THREE.Mesh(new THREE.BoxGeometry(4.2, 4.4, 3.4), m(0xe53935)); back.position.set(-1.4, -0.2, 0); body.add(back);
                let tongue = new THREE.Mesh(new THREE.BoxGeometry(1, 1.6, 3), m(0xffffff)); tongue.position.set(0.9, 0.9, 0); tongue.rotation.z = -0.5; body.add(tongue);
                for (let i = 0; i < 2; i++) { let lace = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.4, 3.6), m(0xffffff)); lace.position.set(0.8 + i * 0.9, 0 - i * 0.5, 0); body.add(lace); }
                [-1, 1].forEach(function (s) {
                    let w = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.5, 1.6), m(0xfff176)); w.position.set(-3.8, 1.6, s * 2.3); w.rotation.z = 0.5; body.add(w);
                });
                [0.2, 1.4, 2.6].forEach(function (y, i) { let l = new THREE.Mesh(new THREE.BoxGeometry(3.4 - i * 0.6, 0.35, 0.35), new THREE.MeshBasicMaterial({ color: 0xb3e5fc })); l.position.set(-6.8 - i * 0.4, y - 1.4, 0); body.add(l); });
            } else {
                let box = new THREE.Mesh(new THREE.BoxGeometry(6.4, 5.2, 6.4), m(0xc9a26b)); body.add(box);
                let tape = new THREE.Mesh(new THREE.BoxGeometry(1.3, 5.3, 6.5), m(0x8d6e63)); body.add(tape);
                [-1, 1].forEach(function (s) {
                    let fl = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.3, 6.4), m(0xd7b98a)); fl.position.set(s * 3.3, 3.1, 0); fl.rotation.z = s * -0.7; body.add(fl);
                });
                let eye = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.3), m(0x212121)); eye.position.set(0, 0.5, 3.3); body.add(eye);
            }
            g.userData.body = body;
            return g;
        }

        function jailGearInit(variant) {
            let J = jail;
            J.variant = JAIL_VARIANTS[variant] ? variant : 0;
            J.gears = []; J.smokes = []; J.vision = null;
            let mid = (mSize - 1) / 2;
            [7, 15, 23].forEach(function (d, k) {
                let c = jailOpenCellsNear(Math.round(mid + d), Math.round(mid - d), 1)[0];
                [c, { x: mSize - 1 - c.x, z: mSize - 1 - c.z }].forEach(function (cell) {
                    let mesh = jailGearMesh(JAIL_GEAR_KINDS[k]);
                    mesh.position.set(cell.x * TILE, 0, cell.z * TILE); scene.add(mesh);
                    J.gears.push({ idx: J.gears.length, kind: JAIL_GEAR_KINDS[k], mesh: mesh, on: true, back: 0, x: cell.x * TILE, z: cell.z * TILE });
                });
            });
            let v = JAIL_VARIANTS[J.variant].id;
            if (v === 'dark') {
                scene.background = new THREE.Color(0x070a12); scene.fog = new THREE.FogExp2(0x070a12, 0.021);
                J.vision = 32;
            } else if (v === 'door') {
                J.doors = [];
                [[mSize - 10, mSize - 22, 0x42a5f5], [9, 21, 0xef5350]].forEach(function (q, t) {
                    let c = jailOpenCellsNear(q[0], q[1], 1)[0];
                    J.doors[t] = { x: c.x * TILE, z: c.z * TILE, mk: jailMakeMarker(c.x, c.z, q[2]) };
                });
            } else if (v === 'cat') {
                let body = raceMakeBody(0x9e9e9e, JAIL.handRange, false, aiRandomAcc(), aiRandomFace());
                body.scale.setScalar(1.25); scene.add(body);
                J.patrol = { mesh: body, x: 0, z: 0 };
            }
            // 开局给一句
            setTimeout(function () { if (jail === J) blazeFlash(JAIL_VARIANTS[J.variant].name + '，' + JAIL_VARIANTS[J.variant].tip); }, 300);
            let b = document.getElementById('jail-gear-btn');
            if (!b) {
                b = document.createElement('button'); b.id = 'jail-gear-btn';
                b.style.cssText = 'position:fixed; right:18px; bottom:150px; z-index:30; padding:10px 14px; border-radius:12px; border:2px solid #fff; background:rgba(30,40,50,.8); color:#fff; font-size:15px; display:none;';
                b.onclick = function () { if (jail) jailGearUse(jail.me); };
                document.body.appendChild(b);
            }
        }
        function jailGearExit() {
            let b = document.getElementById('jail-gear-btn'); if (b) b.style.display = 'none';
            if (!jail) return;
            (jail.gears || []).forEach(function (g) { scene.remove(g.mesh); });
            (jail.smokes || []).forEach(function (s) { scene.remove(s.mesh); });
            if (jail.patrol) scene.remove(jail.patrol.mesh);
            (jail.doors || []).forEach(function (d) { if (d && d.mk) scene.remove(d.mk); });
            jail.actors.forEach(function (a) { if (a.boxMesh) scene.remove(a.boxMesh); if (a.gearIcon) scene.remove(a.gearIcon); });
        }

        // 烟里的人、纸箱里的人，对面（烟外面的人）看不见
        function jailInSmoke(p) {
            let s = jail.smokes || [];
            for (let i = 0; i < s.length; i++) if (Math.hypot(p.x - s[i].x, p.z - s[i].z) < s[i].r) return s[i];
            return null;
        }
        function jailHidden(b, viewer) {
            if (b.boxOn) return true;
            let s = jailInSmoke(b.p);
            if (s && jailInSmoke(viewer.p) !== s) return true;
            return false;
        }
        function jailSees(a, b, d) { return d < jailVision() && !jailHidden(b, a); }

        function jailDoorGoal(a, jx, jz) {
            let d = jail.doors && jail.doors[a.team];
            if (d && Math.hypot(a.p.x - d.x, a.p.z - d.z) < Math.hypot(a.p.x - jx, a.p.z - jz)) return { x: d.x, z: d.z };
            return { x: jx, z: jz };
        }
        function jailNearRescue(team, p) {
            let j = jail.jails[team];
            if (Math.hypot(p.x - j.x * TILE, p.z - j.z * TILE) < JAIL.rescueRange) return true;
            let d = jail.doors && jail.doors[team];
            return !!(d && Math.hypot(p.x - d.x, p.z - d.z) < JAIL.rescueRange);
        }

        // 用道具：本机的人按键，AI 自己判断；效果走事件各端一起放
        function jailGearUse(a) {
            if (!jail || jail.over || !a || !a.gear || a.jailed) return;
            let kind = a.gear;
            jailGearApply(a.idx, kind);
            if (jail.netOn) bc.postMessage({ type: 'JAIL_EV', target: '*', sender: gState.id, ev: 'guse', by: a.idx, kind: kind });
        }
        function jailGearApply(byIdx, kind) {
            let a = jail.actors[byIdx]; if (!a) return;
            a.gear = null;
            if (a === jail.me) { sfxChime(2); blazeFlash(JAIL_GEAR[kind].name + '！'); }
            if (kind === 'smoke') {
                let mesh = new THREE.Group();
                for (let i = 0; i < 7; i++) {
                    let s = new THREE.Mesh(new THREE.SphereGeometry(6 + (i % 3) * 1.5, 9, 7), new THREE.MeshLambertMaterial({ color: 0xcfd8dc, transparent: true, opacity: 0.78 }));
                    s.position.set(Math.cos(i * 0.9) * (i ? 7 : 0), 5 + (i % 3) * 3, Math.sin(i * 0.9) * (i ? 7 : 0)); mesh.add(s);
                }
                mesh.position.set(a.p.x, 0, a.p.z); scene.add(mesh);
                jail.smokes.push({ x: a.p.x, z: a.p.z, r: 15, t: 7, mesh: mesh });
                jailBurst(a.p.x, a.p.z, 0xcfd8dc);
            } else if (kind === 'shoes') {
                a.perkSpeed = 0.55; a.shoesT = 5;
                jailBurst(a.p.x, a.p.z, 0xffca28);
            } else {
                a.boxOn = true; a.boxGrace = 0.35; a.holdT = 2.8;
                jailBurst(a.p.x, a.p.z, 0xc9a26b);
            }
        }
        function jailGearPick(gi, byIdx) {
            let g = jail.gears[gi], a = jail.actors[byIdx]; if (!g || !g.on || !a || a.gear) return;
            g.on = false; g.back = 20; g.mesh.visible = false;
            a.gear = g.kind;
            if (a === jail.me) { sfxChime(1); blazeFlash('捡到' + JAIL_GEAR[g.kind].name + '，按 E 用'); }
        }

        // AI：缺道具就顺路捡身边的；有道具看情况用
        function jailGearAi(a, dt) {
            if (a.boxOn && a.holdT > 0) { a.holdT -= dt; return true; }   // 躲在纸箱里不动
            let inEnemy = jailHome(a.p) !== a.team, ne = 1e9;
            jail.actors.forEach(function (b) {
                if (b.jailed || b.team === a.team) return;
                let d = Math.hypot(a.p.x - b.p.x, a.p.z - b.p.z);
                if (jailSees(a, b, d) && d < ne) ne = d;
            });
            if (a.gear) {
                a.gearT = (a.gearT || 0) - dt;
                if (a.gearT <= 0) {
                    a.gearT = 0.4;
                    let k = a.gear, go = false;
                    if (k === 'smoke') go = ne < 30 && (inEnemy || !!a.carrying);
                    else if (k === 'shoes') go = (ne < 38 && (inEnemy || !!a.carrying)) || (!!a.carrying && ne < 70);
                    else go = inEnemy && !a.carrying && ne < 55 && ne > JAIL.handRange * 2.5;
                    if (go) jailGearUse(a);
                }
            } else if (ne > 50) {
                let best = null, bd = 55;
                jail.gears.forEach(function (g) { if (!g.on) return; let d = Math.hypot(a.p.x - g.x, a.p.z - g.z); if (d < bd) { bd = d; best = g; } });
                if (best && !a.carrying) { blazeAdvance(a, best.x, best.z, dt); return true; }
            }
            return false;
        }

        function jailGearTick(dt) {
            let J = jail, amHost = !J.hostId || J.hostId === gState.id;
            J.gears.forEach(function (g) {
                if (!g.on) { g.back -= dt; if (g.back <= 0) { g.on = true; g.mesh.visible = true; } return; }
                g.mesh.userData.body.position.y = 5 + Math.sin(J.clock * 2 + g.idx) * 0.9;
                g.mesh.userData.body.rotation.y = J.clock * 1.3;
            });
            J.actors.forEach(function (a) {
                let mine = a.isPlayer || (!a.netId && amHost);
                if (mine && !a.jailed && !a.gear) {
                    for (let i = 0; i < J.gears.length; i++) {
                        let g = J.gears[i];
                        if (g.on && Math.hypot(a.p.x - g.x, a.p.z - g.z) < 8) {
                            jailGearPick(i, a.idx);
                            if (J.netOn) bc.postMessage({ type: 'JAIL_EV', target: '*', sender: gState.id, ev: 'gpick', g: i, by: a.idx });
                            break;
                        }
                    }
                }
                if (a.shoesT > 0) { a.shoesT -= dt; if (a.shoesT <= 0) a.perkSpeed = 0; }
                if (a.jailed) { a.boxOn = false; a.gear = null; }
                if (a.boxOn) {
                    if (a.boxGrace > 0) a.boxGrace -= dt;
                    else if (Math.hypot(a.mvx || 0, a.mvz || 0) > 3) a.boxOn = false;   // 一动就露馅
                }
                // 纸箱：身子藏起来换成箱子
                if (a.boxOn && !a.boxMesh) {
                    a.boxMesh = jailGearMesh('box').userData.body; a.boxMesh.scale.setScalar(2.1); scene.add(a.boxMesh);
                }
                if (a.boxMesh) { a.boxMesh.visible = !!a.boxOn; a.boxMesh.position.set(a.p.x, a.p.y + 5, a.p.z); }
                // 手里有道具：头顶冒个小图标
                if (a.gear && !a.boxOn) {
                    if (!a.gearIcon || a.gearIconKind !== a.gear) {
                        if (a.gearIcon) scene.remove(a.gearIcon);
                        a.gearIcon = jailGearMesh(a.gear).userData.body; a.gearIcon.scale.setScalar(0.5); a.gearIconKind = a.gear; scene.add(a.gearIcon);
                    }
                    a.gearIcon.visible = true; a.gearIcon.position.set(a.p.x, a.p.y + 17, a.p.z); a.gearIcon.rotation.y = J.clock * 2;
                } else if (a.gearIcon) a.gearIcon.visible = false;
            });
            // 烟
            J.smokes = J.smokes.filter(function (s) {
                s.t -= dt;
                if (s.t <= 0) { scene.remove(s.mesh); return false; }
                s.mesh.scale.setScalar(Math.min(1, (7 - s.t) * 3 + 0.3) * (s.t < 1 ? s.t : 1) + 0.001);
                s.mesh.rotation.y += dt * 0.3;
                return true;
            });
            // 看不见的人：藏起来（自己和自己在同一团烟里的除外；自己队友也看不见，保持一致）
            J.actors.forEach(function (a) {
                if (a === J.me) { a.mesh.visible = true; return; }
                a.mesh.visible = !jailHidden(a, J.me);
            });
            // 变化
            if (J.patrol) {
                let mid = (mSize - 1) / 2 * TILE, L = (mSize - 1) / 2 * TILE * 0.8, s = Math.sin(J.clock * 0.32) * L;
                let px = mid + s, pz = mid - s;   // 沿两队地盘的分界线来回走，对两队一样
                let nx = mid + Math.sin(J.clock * 0.32 + 0.05) * L;
                J.patrol.mesh.position.set(px, 0, pz);
                J.patrol.mesh.rotation.y = Math.atan2(nx - px, -(nx - px));
                J.patrol.x = px; J.patrol.z = pz;
                J.actors.forEach(function (a) {
                    let mine = a.isPlayer || (!a.netId && amHost);
                    if (!mine || a.jailed) return;
                    a.catCd = (a.catCd || 0) - dt;
                    let d = Math.hypot(a.p.x - px, a.p.z - pz);
                    if (d < 7 && a.catCd <= 0) {
                        a.catCd = 1.2;
                        let dx = (a.p.x - px) / (d || 1), dz = (a.p.z - pz) / (d || 1);
                        for (let k = 0; k < 6; k++) blazeStep(a, dx * 4, dz * 4);   // 弹开一截，撞墙就停
                        jailBurst(px, pz, 0xffffff);
                        if (a === J.me) { sfxThud(true); blazeFlash('巡逻猫把你弹开了'); }
                    }
                });
            }
            if (J.doors) J.doors.forEach(function (d, t) {
                if (!d) return;
                let occ = J.actors.some(function (a) { return a.team === t && a.jailed; });
                d.mk.userData.rescueRing.material.opacity = occ ? 0.84 + 0.15 * Math.sin(J.clock * 5) : 0.44;
            });
            let b = document.getElementById('jail-gear-btn');
            if (b) {
                let me = J.me;
                b.style.display = me.gear ? '' : 'none';
                b.innerText = me.gear ? '用' + JAIL_GEAR[me.gear].name + '  E' : '';
            }
            if (keys['e']) { keys['e'] = false; if (J.me.gear) jailGearUse(J.me); }
        }
        function jailGearOnEv(m) {
            if (m.ev === 'gpick') jailGearPick(m.g, m.by);
            else if (m.ev === 'guse') jailGearApply(m.by, m.kind);
        }
