        // ═════════════════════════════════════════════════════
        //  猫盾追逃每局随机通道（作者 12-27）：每局从备选里开几条、关几条，路线每局不一样。
        //   近路洞：打穿建筑外墙上的一堵薄墙，多一个门，两边都能用。追的抄近路堵人，逃的钻进钻出甩开，绕去救人也近。
        //   这张图是一片空地加中间一栋楼，能开洞的只有楼墙上那几处，每局随机开 1 到 3 个。
        //   代码里还留着门口近道（帮逃的）和封路（帮追的），这张图上没有合适的位置，随机不出，只有测试能指定。
        //  按 gState.nightSeed 定，联机每台机器一样。AI 走格子找路，开了关了自己会绕。
        //  新手保护局和教程不出。左上角有张小地图，开的标绿，封的标红。
        // ═════════════════════════════════════════════════════
        const NPASS = { holeMin: 1, holeMax: 3, gateChance: 0, shutChance: 0, minDetour: 16, gateDetour: 12, shutDetour: 10, gateRange: 12, keep: 1 };
        let nightPass = null;

        function nightPassRng(seed) {
            let s = (((seed | 0) * 2654435761) + 977) >>> 0;
            return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; };
        }
        function nightPassOpen(x, z) {
            if (x < 1 || z < 1 || x >= mSize - 1 || z >= mSize - 1) return false;
            let c = maze[0][z] && maze[0][z][x];
            return !!c && c.type === 0;
        }
        // 从 a 走到 b 的格子数，blocked 那格当墙，走不到给 -1
        function nightPassDist(a, b, blocked) {
            if (a.x === b.x && a.z === b.z) return 0;
            let seen = {}, q = [[a.x, a.z, 0]], head = 0;
            seen[a.x + ',' + a.z] = 1;
            while (head < q.length) {
                let c = q[head++];
                for (let d = 0; d < 4; d++) {
                    let nx = c[0] + (d === 0 ? 1 : d === 1 ? -1 : 0), nz = c[1] + (d === 2 ? 1 : d === 3 ? -1 : 0), k = nx + ',' + nz;
                    if (seen[k] || !nightPassOpen(nx, nz) || (blocked && nx === blocked.x && nz === blocked.z)) continue;
                    if (nx === b.x && nz === b.z) return c[2] + 1;
                    seen[k] = 1; q.push([nx, nz, c[2] + 1]);
                }
            }
            return -1;
        }
        function nightPassBusy(x, z, deck) {
            let near = function (list) { return (list || []).some(function (o) { return Math.abs(o.x - x) <= NPASS.keep && Math.abs(o.z - z) <= NPASS.keep; }); };
            if (near(gState.machines) || near(gState.chairs) || near(gState.doors) || near(gState.pallets)) return true;
            for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
                let k = (x + dx) + ',' + (z + dz);
                if (deck && deck.stairs[k] !== undefined) return true;
                let c = maze[0][z + dz] && maze[0][z + dz][x + dx];
                if (c && c.roof4) return true;
            }
            return false;
        }
        // 备选：墙上的薄墙（两边是空地，另两边是墙）和窄路上的一格（两边是墙，另两边通）
        function nightPassCands() {
            let deck = gState.nightDeck, out = [];
            for (let z = 3; z < mSize - 3; z++) for (let x = 3; x < mSize - 3; x++) {
                let c = maze[0][z] && maze[0][z][x];
                if (!c || nightPassBusy(x, z, deck)) continue;
                let ox = nightPassOpen(x + 1, z) && nightPassOpen(x - 1, z), oz = nightPassOpen(x, z + 1) && nightPassOpen(x, z - 1);
                let wx = !nightPassOpen(x + 1, z) && !nightPassOpen(x - 1, z), wz = !nightPassOpen(x, z + 1) && !nightPassOpen(x, z - 1);
                if (c.type === 1 && !c.crate && c.mesh) {
                    if (ox && wz && maze[1] && maze[1][z] && maze[1][z][x] && maze[1][z][x].type === 1) {
                        let d = nightPassDist({ x: x - 1, z: z }, { x: x + 1, z: z }, null);
                        out.push({ x: x, z: z, kind: 'wall', det: d < 0 ? 99 : d });
                    } else if (oz && wx && maze[1] && maze[1][z] && maze[1][z][x] && maze[1][z][x].type === 1) {
                        let d = nightPassDist({ x: x, z: z - 1 }, { x: x, z: z + 1 }, null);
                        out.push({ x: x, z: z, kind: 'wall', det: d < 0 ? 99 : d });
                    }
                } else if (c.type === 0 && !c.crate) {
                    if (ox && wz) { let d = nightPassDist({ x: x - 1, z: z }, { x: x + 1, z: z }, { x: x, z: z }); if (d > 0) out.push({ x: x, z: z, kind: 'floor', det: d }); }
                    else if (oz && wx) { let d = nightPassDist({ x: x, z: z - 1 }, { x: x, z: z + 1 }, { x: x, z: z }); if (d > 0) out.push({ x: x, z: z, kind: 'floor', det: d }); }
                }
            }
            return out;
        }

        function nightPassDoOpen(p) {
            let old = maze[0][p.z][p.x];
            let floorSrc = walkableMeshes[0];
            let f = new THREE.Mesh(floorSrc.geometry, floorSrc.material);
            f.rotation.x = -Math.PI / 2; f.position.set(p.x * TILE, 0, p.z * TILE); scene.add(f);
            scene.remove(old.mesh);
            nightPass.undo.push({ x: p.x, z: p.z, old0: old, old1: maze[1][p.z][p.x], added: [f] });
            maze[0][p.z][p.x] = { type: 0, mesh: f, pass: true }; walkableMeshes.push(f);
            maze[1][p.z][p.x] = { type: 0 };
        }
        function nightPassDoShut(p) {
            let old = maze[0][p.z][p.x];
            let g = new THREE.Group();
            let mat = new THREE.MeshLambertMaterial({ color: 0xc99a5b }), band = new THREE.MeshLambertMaterial({ color: 0x8d6e63 });
            [[0, 0, 0], [0.4, 1, 0.3], [-0.5, 2, -0.2]].forEach(function (q, i) {
                let b = new THREE.Mesh(new THREE.BoxGeometry(TILE * 0.9, TILE * 0.5, TILE * 0.9), mat);
                b.position.set(q[0], TILE * 0.25 + q[1] * TILE * 0.5, q[2]); b.rotation.y = i * 0.35; g.add(b);
                let s = new THREE.Mesh(new THREE.BoxGeometry(TILE * 0.95, 1.2, TILE * 0.95), band); s.position.set(q[0], TILE * 0.25 + q[1] * TILE * 0.5, q[2]); s.rotation.y = i * 0.35; g.add(s);
            });
            g.position.set(p.x * TILE, 0, p.z * TILE); scene.add(g);
            nightPass.undo.push({ x: p.x, z: p.z, old0: old, old1: null, added: [g] });
            maze[0][p.z][p.x] = { type: 1, crate: true, mesh: g, roof: old.mesh, pass: true };
        }
        function nightPassMarker(p, col) {
            let g = new THREE.Group();
            let ring = new THREE.Mesh(new THREE.RingGeometry(TILE * 0.32, TILE * 0.5, 20), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85, side: THREE.DoubleSide }));
            ring.rotation.x = -Math.PI / 2; ring.position.y = 0.7; g.add(ring);
            let beam = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 36, 8, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.2, side: THREE.DoubleSide }));
            beam.position.y = 18; g.add(beam);
            g.position.set(p.x * TILE, 0, p.z * TILE); scene.add(g); nightPass.marks.push(g);
        }

        function nightPassPick(list, rnd, take, filter) {
            let pool = list.filter(filter);
            let out = [];
            while (out.length < take && pool.length) {
                let i = Math.floor(rnd() * pool.length), c = pool.splice(i, 1)[0];
                if (out.some(function (o) { return Math.abs(o.x - c.x) + Math.abs(o.z - c.z) < 2; })) continue;
                out.push(c);
            }
            return out;
        }

        // force 给测试用：{hole: n, gate: 0/1, shut: 0/1}，不给就按种子随机
        function nightPassStart(force) {
            nightPassStop(true);
            if (!night || (!force && (night.friendly || gState.tutorial))) return;
            if (!maze[0] || !maze[1]) return;
            let rnd = nightPassRng(gState.nightSeed || 1);
            let want = force || {
                hole: NPASS.holeMin + Math.floor(rnd() * (NPASS.holeMax - NPASS.holeMin + 1)),
                gate: rnd() * 100 < NPASS.gateChance ? 1 : 0, shut: rnd() * 100 < NPASS.shutChance ? 1 : 0
            };
            if (!force && want.hole + want.gate + want.shut < 2) want.hole++;
            nightPass = { undo: [], marks: [], items: [], el: null, timer: null, want: want };
            let cands = nightPassCands(), doors = gState.doors || [];
            let nearDoor = function (c) { return doors.some(function (d) { return Math.abs(d.x - c.x) + Math.abs(d.z - c.z) <= NPASS.gateRange; }); };
            let picks = [];
            nightPassPick(cands, rnd, want.gate, function (c) { return c.kind === 'wall' && c.det >= NPASS.gateDetour && nearDoor(c); }).forEach(function (c) { c.role = 'gate'; picks.push(c); });
            nightPassPick(cands, rnd, want.shut, function (c) { return c.kind === 'floor' && c.det >= NPASS.shutDetour; }).forEach(function (c) { c.role = 'shut'; picks.push(c); });
            nightPassPick(cands, rnd, want.hole, function (c) { return c.kind === 'wall' && c.det >= NPASS.minDetour; }).forEach(function (c) { c.role = 'hole'; picks.push(c); });
            picks.forEach(function (p) {
                if (p.role === 'shut') {
                    // 封上以后整张图还得连着：试封，不通就不封
                    nightPassDoShut(p);
                    nightResetFlowCache();
                    let ok = nightPassConnected();
                    if (!ok) { nightPassUndoOne(nightPass.undo.pop()); return; }
                    nightPassMarker(p, 0xff5252);
                } else { nightPassDoOpen(p); nightPassMarker(p, 0x66ff88); }
                nightPass.items.push(p);
            });
            nightPass.sky = null;
            let skyWant = force ? force.sky : (rnd() * 100 < NSKY.chance);
            if (skyWant) { let sk = nightSkyPlan(rnd); if (sk) { nightSkyBuild(sk); nightPass.sky = sk; } }
            nightResetFlowCache();
            nightPassHud();
        }
        function nightPassConnected() {
            let start = null, total = 0;
            for (let z = 1; z < mSize - 1; z++) for (let x = 1; x < mSize - 1; x++) if (nightPassOpen(x, z)) { total++; if (!start) start = { x: x, z: z }; }
            if (!start) return false;
            let seen = {}, q = [[start.x, start.z]], n = 1; seen[start.x + ',' + start.z] = 1;
            while (q.length) {
                let c = q.pop();
                for (let d = 0; d < 4; d++) {
                    let nx = c[0] + (d === 0 ? 1 : d === 1 ? -1 : 0), nz = c[1] + (d === 2 ? 1 : d === 3 ? -1 : 0), k = nx + ',' + nz;
                    if (seen[k] || !nightPassOpen(nx, nz)) continue;
                    seen[k] = 1; n++; q.push([nx, nz]);
                }
            }
            return n === total;
        }
        function nightPassUndoOne(u) {
            u.added.forEach(function (m) { scene.remove(m); let wi = walkableMeshes.indexOf(m); if (wi > -1) walkableMeshes.splice(wi, 1); });
            if (u.old0.mesh) scene.add(u.old0.mesh);
            maze[0][u.z][u.x] = u.old0;
            if (u.old1) maze[1][u.z][u.x] = u.old1;
        }

        function nightPassStop(restore) {
            if (!nightPass) return;
            if (nightPass.timer) clearInterval(nightPass.timer);
            if (nightPass.el && nightPass.el.parentNode) nightPass.el.parentNode.removeChild(nightPass.el);
            nightPass.marks.forEach(function (g) { scene.remove(g); disposeObject(g); });
            if (restore && nightPass.sky) nightSkyRemove(nightPass.sky);
            if (restore) { while (nightPass.undo.length) nightPassUndoOne(nightPass.undo.pop()); nightResetFlowCache(); }
            nightPass = null;
        }

        // 左上角小地图：墙深灰，箱子棕，通道开了绿、封了红，黄点矿机，蓝点逃生门，白点是你
        const NPASS_NAME = { hole: '近路洞', gate: '门口近道', shut: '封路' };
        function nightPassHud() {
            let hud = document.getElementById('night-hud'); if (!hud || !nightPass) return;
            let el = document.createElement('div');
            el.id = 'night-pass';
            el.style.cssText = 'position:absolute; top:120px; left:10px; background:rgba(0,0,0,0.62); color:#fff; padding:6px 8px; border-radius:6px; font:12px system-ui,sans-serif;';
            let cnt = { hole: 0, gate: 0, shut: 0 };
            nightPass.items.forEach(function (p) { cnt[p.role]++; });
            let line = function (c, t) { return '<div style="margin-top:2px;"><span style="display:inline-block;width:9px;height:9px;background:' + c + ';margin-right:5px;"></span>' + t + '</div>'; };
            el.innerHTML = '<div style="font-weight:bold; margin-bottom:4px;">这局通道</div><canvas id="night-pass-cv" width="132" height="132" style="display:block; background:#cfd8dc; border-radius:3px;"></canvas>' +
                (cnt.hole + cnt.gate ? line('#66ff88', '新开的门 ' + (cnt.hole + cnt.gate) + ' 个') : '') + (cnt.shut ? line('#ff5252', '封上的路 ' + cnt.shut + ' 条') : '') +
                (nightPass.sky ? line('#42a5f5', '高空通道，走上坡能上去') : '');
            hud.appendChild(el); nightPass.el = el;
            nightPassDraw();
            nightPass.timer = setInterval(nightPassDraw, 500);
            let big = document.createElement('div');
            big.style.cssText = 'position:fixed; left:0; right:0; top:36%; text-align:center; font:900 34px system-ui,sans-serif; color:#a5ffb8; text-shadow:0 3px 12px #000; pointer-events:none; z-index:30; transition:opacity .6s;';
            big.textContent = '这局' + [(cnt.hole + cnt.gate) ? '多了 ' + (cnt.hole + cnt.gate) + ' 个新门' : '', cnt.shut ? '封了 ' + cnt.shut + ' 条路' : '', nightPass.sky ? '有高空通道' : ''].filter(function (x) { return x; }).join('，');
            document.body.appendChild(big); setTimeout(function () { big.style.opacity = '0'; }, 2600); setTimeout(function () { if (big.parentNode) big.parentNode.removeChild(big); }, 3300);
        }
        function nightPassDraw() {
            let cv = document.getElementById('night-pass-cv'); if (!cv || !nightPass || !night) return;
            let ctx = cv.getContext('2d'), W = cv.width, k = W / mSize;
            ctx.fillStyle = '#cfd8dc'; ctx.fillRect(0, 0, W, W);
            for (let z = 0; z < mSize; z++) for (let x = 0; x < mSize; x++) {
                let c = maze[0][z] && maze[0][z][x]; if (!c || c.type !== 1) continue;
                ctx.fillStyle = c.crate ? '#a1887f' : '#455a64'; ctx.fillRect(x * k, z * k, k + 0.5, k + 0.5);
            }
            if (nightPass.sky) nightPass.sky.deck.forEach(function (c) { ctx.fillStyle = '#42a5f5'; ctx.fillRect(c.x * k, c.z * k + k * 0.25, k + 0.5, k * 0.5); });
            nightPass.items.forEach(function (p) { ctx.fillStyle = p.role === 'shut' ? '#ff5252' : '#2ecc71'; ctx.fillRect(p.x * k - 1, p.z * k - 1, k + 2, k + 2); });
            (gState.machines || []).forEach(function (m) { ctx.fillStyle = '#fbc02d'; ctx.fillRect(m.x * k + k * 0.15, m.z * k + k * 0.15, k * 0.7, k * 0.7); });
            (gState.doors || []).forEach(function (d) { ctx.fillStyle = '#1e88e5'; ctx.fillRect(d.x * k, d.z * k, k + 1, k + 1); });
            let me = night.side === 'hunter' ? night.hunter : night.survivors[0];
            if (me && me.p) { ctx.fillStyle = '#fff'; ctx.strokeStyle = '#000'; ctx.beginPath(); ctx.arc(me.p.x / TILE * k + k / 2, me.p.z / TILE * k + k / 2, 3, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
        }

        // ══ 高空通道（作者 12-27）：院子上空架一条高 24 的走道，两头各一段 4 格的坡。
        //  走道上的人在高层，地上的追捕者打不到（高低差大不算同层），要上坡才能上来；
        //  追的从上面绕过去偷袭，或者从边上跳下去，落到逃的背后；逃的也能在上面看着追捕者的位置，
        //  找机会从上面跳下去救椅子上的人。两边都能用，不偏哪边。
        //  用的就是原来楼里的高台那套：gState.nightDeck.cells 是高层的格子，stairs 是坡格和它的高度。
        // ══════════════════════════════════════════════════════════
        const NSKY = { chance: 60, rampN: 4, lenMin: 6, lenMax: 9 };
        function nightSkyCells(horiz, a, b, line, len) {
            // 返回 { ramps: [{x,z,h}], deck: [{x,z}] }，a 是走道起点（高层第一格）沿方向走 len 格，两头各接 rampN 格坡
            let ramps = [], deck = [], n = NSKY.rampN, step = DECK_H / n;
            let at = function (i) { return horiz ? { x: a + i, z: line } : { x: line, z: a + i }; };
            for (let i = 0; i < len; i++) deck.push(at(i));
            for (let i = 1; i <= n; i++) { let c = at(-i); c.h = Math.round(step * (n - i + 1)); ramps.push(c); }
            for (let i = 0; i < n; i++) { let c = at(len + i); c.h = Math.round(step * (n - i)); ramps.push(c); }
            return { ramps: ramps, deck: deck };
        }
        function nightSkyFree(c, deck, strict) {
            if (c.x < 2 || c.z < 2 || c.x > mSize - 3 || c.z > mSize - 3) return false;
            let cell = maze[0][c.z] && maze[0][c.z][c.x];
            if (!cell || cell.type !== 0) return false;
            let k = c.x + ',' + c.z;
            if (deck.cells[k] || deck.stairs[k] !== undefined || cell.roof2 || cell.roof3) return false;
            if (!strict) return true;
            let on = function (list) { return (list || []).some(function (o) { return o.x === c.x && o.z === c.z; }); };
            return !(on(gState.machines) || on(gState.chairs) || on(gState.doors) || on(gState.pallets));
        }
        function nightSkyBuild(sk) {
            let d = gState.nightDeck, floorM = new THREE.MeshLambertMaterial({ color: 0xcfd8dc }), edgeM = new THREE.MeshLambertMaterial({ color: 0xff9800 });
            let added = [];
            sk.deck.forEach(function (c) {
                let k = c.x + ',' + c.z, cell = maze[0][c.z][c.x];
                d.cells[k] = true;
                let g = new THREE.Group();
                let slab = new THREE.Mesh(new THREE.BoxGeometry(TILE, 2.5, TILE), floorM); g.add(slab);
                [-1, 1].forEach(function (s) {
                    let e = sk.horiz ? new THREE.Mesh(new THREE.BoxGeometry(TILE, 1.4, 1), edgeM) : new THREE.Mesh(new THREE.BoxGeometry(1, 1.4, TILE), edgeM);
                    if (sk.horiz) e.position.set(0, 1.5, s * (TILE / 2 - 0.5)); else e.position.set(s * (TILE / 2 - 0.5), 1.5, 0);
                    g.add(e);
                });
                g.position.set(c.x * TILE, DECK_H - 1.25, c.z * TILE); scene.add(g);
                cell.roof2 = g; added.push({ cell: cell, key: 'roof2', k: k, kind: 'cells' });
            });
            sk.ramps.forEach(function (c) {
                let k = c.x + ',' + c.z, cell = maze[0][c.z][c.x];
                d.stairs[k] = c.h;
                let g = new THREE.Group();
                let st = new THREE.Mesh(new THREE.BoxGeometry(TILE, c.h, TILE), new THREE.MeshLambertMaterial({ color: 0xb0bec5 })); st.position.y = c.h / 2; g.add(st);
                let top = new THREE.Mesh(new THREE.BoxGeometry(TILE, 0.6, TILE), edgeM); top.position.y = c.h + 0.1; top.scale.set(0.98, 1, 0.98); g.add(top);
                g.position.set(c.x * TILE, 0, c.z * TILE); scene.add(g);
                cell.roof2 = g; added.push({ cell: cell, key: 'roof2', k: k, kind: 'stairs' });
            });
            gState._stairList = null; gState._stairSeed = null;
            sk.added = added;
        }
        function nightSkyRemove(sk) {
            let d = gState.nightDeck;
            (sk.added || []).forEach(function (a) {
                if (a.cell[a.key]) { scene.remove(a.cell[a.key]); disposeObject(a.cell[a.key]); a.cell[a.key] = null; }
                delete d[a.kind][a.k];
            });
            gState._stairList = null; gState._stairSeed = null;
        }
        function nightSkyPlan(rnd) {
            let d = gState.nightDeck; if (!d) return null;
            let opts = [];
            for (let horiz = 0; horiz < 2; horiz++) {
                for (let line = 3; line < mSize - 3; line++) {
                    for (let len = NSKY.lenMin; len <= NSKY.lenMax; len++) {
                        for (let a = 2 + NSKY.rampN; a + len + NSKY.rampN <= mSize - 3; a++) {
                            let sk = nightSkyCells(!!horiz, a, 0, line, len);
                            sk.horiz = !!horiz;
                            if (!sk.ramps.every(function (c) { return nightSkyFree(c, d, true); })) continue;
                            if (!sk.deck.every(function (c) { return nightSkyFree(c, d, false) || (maze[0][c.z] && maze[0][c.z][c.x] && maze[0][c.z][c.x].crate && !d.cells[c.x + ',' + c.z]); })) continue;
                            opts.push(sk);
                        }
                    }
                }
            }
            if (!opts.length) return null;
            return opts[Math.floor(rnd() * opts.length)];
        }
