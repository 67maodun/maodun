        // ── 大厅道具（作者 12-28）：大厅 19 个刷新点，道具随机刷，捡走过一会儿再刷。
        //    七种：弹弹鞋、猫薄荷球、小风车帽、石头、鸡腿、小鱼干、盾牌。小鱼干和盾牌还是原来的喂猫和挡爪（js/28-sleepcat.js），只是改在这里刷、这里捡。
        //    都是立体的竖着放、会发光会转。远处只有一团光（一个 Points 一次画完），走近光团淡出、道具淡入，走远反过来。
        //    只在大厅，只对自己有用：别的真人看不到你拿的，路人 AI 不拿；刷新点每人自己的，不同步。进模式再回来重新刷。
        const PROPS = [
            { id: 'shoes', name: '弹弹鞋', tip: '走路一蹦一蹦，跳得更高，踩猫飞得更远', col: 0xff5252 },
            { id: 'catnip', name: '猫薄荷球', tip: '放地上，附近的猫醒来蹭它打滚', col: 0x69f0ae },
            { id: 'hat', name: '小风车帽', tip: '跳起来慢慢飘，按住跳跃往上飞一小会', col: 0x40c4ff },
            { id: 'stone', name: '大石头', tip: '拿着变重，踩猫打得更远，自己走慢一点也不容易被打飞', col: 0xcfd8dc },
            { id: 'chicken', name: '鸡腿', tip: '挥一下把路人打开，也可以吃掉，吃的时候自己往后退一小步', col: 0xffb74d },
            { id: 'fish', name: '小鱼干', tip: '拿去喂头上有小鱼干气泡的猫', col: 0xffe082 },
            { id: 'shield', name: '盾牌', tip: '举起来挡猫的一爪', col: 0xffd54f },
            { id: 'bulb', name: '灯泡', tip: '对睡觉的猫按右键装上，要和发电机一起才亮', col: 0xfff176, fixed: true },
            { id: 'gen', name: '发电机', tip: '对睡觉的猫按右键装上，要和灯泡一起才发电', col: 0xffa726, fixed: true }
        ];
        const LOOT_SPOTS = [[-20, -30], [-45, -45], [-72, -18], [-98, 12], [-62, 42], [-32, 72], [2, 98], [34, 112], [72, 92], [98, 62], [102, 26], [86, -22], [62, -48], [-104, -48], [-124, 36], [-88, 84], [-12, -78], [12, 52], [-132, -12]];
        const PROP_STACK_MAX = 3;   // 同种道具最多叠 3 个
        const PROP_FLY_MAX = 3, PROP_FLY_TOP = 45, PROP_BALL_LIFE = 18, PROP_BALL_CD = 25, PROP_W_STONE = 1.2;
        let LOOT_TEX = null;
        function lootGlowTex() {
            if (LOOT_TEX) return LOOT_TEX;
            let cv = document.createElement('canvas'); cv.width = cv.height = 64; let c = cv.getContext('2d'), g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
            g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.35, 'rgba(255,255,255,0.55)'); g.addColorStop(1, 'rgba(255,255,255,0)');
            c.fillStyle = g; c.fillRect(0, 0, 64, 64); return (LOOT_TEX = new THREE.CanvasTexture(cv));
        }
        function propModel(id) {
            let parts = [];
            if (id === 'shoes') {   // 运动鞋：长鞋底、红鞋面、鞋带，底下一根大弹簧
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
            } else if (id === 'hat') {   // 蓝色鸭舌帽，顶上一根杆，杆顶是转的叶子（叶子单独画）
                parts.push({ geo: new THREE.CylinderGeometry(2.6, 2.8, 1.0, 14), col: 0x1565c0, y: 0.5 });
                parts.push({ geo: new THREE.SphereGeometry(2.4, 12, 8, 0, 6.283, 0, 1.57), col: 0x1e88e5, y: 1.0 });
                parts.push({ geo: new THREE.BoxGeometry(3.6, 0.3, 2.2), col: 0x0d47a1, y: 0.6, z: 2.6 });
                parts.push({ geo: new THREE.CylinderGeometry(0.22, 0.22, 3.4, 6), col: 0xeeeeee, y: 3.4 });
            } else if (id === 'stone') {   // 灰石头：几块叠起来，带点棱角，上面一个笑脸
                parts.push({ geo: new THREE.DodecahedronGeometry(2.3, 0), col: 0x90a4ae, y: 2.2 });
                parts.push({ geo: new THREE.DodecahedronGeometry(1.4, 0), col: 0xb0bec5, x: 1.6, y: 4.0, z: 0.4 });
                parts.push({ geo: new THREE.BoxGeometry(0.4, 0.4, 0.3), col: 0x263238, x: -0.7, y: 2.6, z: 2.1 });
                parts.push({ geo: new THREE.BoxGeometry(0.4, 0.4, 0.3), col: 0x263238, x: 0.7, y: 2.6, z: 2.1 });
                parts.push({ geo: new THREE.BoxGeometry(1.2, 0.25, 0.3), col: 0x263238, y: 1.7, z: 2.1 });
            } else if (id === 'chicken') {   // 鸡腿：大块肉、一根骨头、骨头头上两个疙瘩
                parts.push({ geo: new THREE.SphereGeometry(2.1, 10, 8), col: 0xd2691e, y: 3.6, x: 0.4 });
                parts.push({ geo: new THREE.SphereGeometry(1.5, 10, 8), col: 0xe08a2e, y: 2.9, x: -0.2 });
                parts.push({ geo: new THREE.CylinderGeometry(0.4, 0.55, 3.2, 8), col: 0xfff3e0, y: 1.0, x: -0.6, rz: 0.3 });
                parts.push({ geo: new THREE.SphereGeometry(0.7, 8, 6), col: 0xfff3e0, y: -0.5, x: -1.0 });
                parts.push({ geo: new THREE.SphereGeometry(0.7, 8, 6), col: 0xfff3e0, y: -0.2, x: -1.6 });
            } else if (id === 'bulb') {   // 灯泡：灰灯头、螺纹、大玻璃球、里面一圈灯丝
                parts.push({ geo: new THREE.CylinderGeometry(0.9, 0.9, 0.5, 10), col: 0x757575, y: 0.5 });
                parts.push({ geo: new THREE.CylinderGeometry(1.1, 1.1, 0.3, 10), col: 0x9e9e9e, y: 1.0 });
                parts.push({ geo: new THREE.CylinderGeometry(1.2, 1.0, 0.9, 10), col: 0xbdbdbd, y: 1.6 });
                parts.push({ geo: new THREE.SphereGeometry(2.0, 14, 12), col: 0xfff59d, y: 3.9 });
                parts.push({ geo: new THREE.TorusGeometry(0.6, 0.12, 5, 12), col: 0xff9800, y: 3.7 });
                parts.push({ geo: new THREE.CylinderGeometry(0.1, 0.1, 1.6, 5), col: 0x8d6e63, y: 2.6, x: -0.35 });
                parts.push({ geo: new THREE.CylinderGeometry(0.1, 0.1, 1.6, 5), col: 0x8d6e63, y: 2.6, x: 0.35 });
            } else if (id === 'gen') {   // 发电机：橙色方盒、侧面转轮和摇把、正面黄色闪电牌、顶上一排散热条
                parts.push({ geo: new THREE.BoxGeometry(3.6, 2.6, 2.8), col: 0xff9800, y: 1.7 });
                parts.push({ geo: new THREE.BoxGeometry(3.8, 0.4, 3.0), col: 0xe65100, y: 3.1 });
                for (let k = 0; k < 3; k++) parts.push({ geo: new THREE.BoxGeometry(2.6, 0.16, 0.3), col: 0x5d4037, y: 3.4, z: -0.8 + k * 0.8 });
                parts.push({ geo: new THREE.BoxGeometry(1.5, 1.5, 0.2), col: 0xffeb3b, y: 1.8, z: 1.5 });
                let b1 = new THREE.BoxGeometry(0.35, 1.0, 0.1); b1.rotateZ(0.5); parts.push({ geo: b1, col: 0x37474f, y: 2.0, z: 1.62, x: 0.15 });
                let b2 = new THREE.BoxGeometry(0.35, 0.8, 0.1); b2.rotateZ(-0.5); parts.push({ geo: b2, col: 0x37474f, y: 1.45, z: 1.62, x: -0.1 });
                let wl = new THREE.CylinderGeometry(1.2, 1.2, 0.4, 12); wl.rotateZ(Math.PI / 2); parts.push({ geo: wl, col: 0x78909c, y: 1.9, x: -2.0 });
                parts.push({ geo: new THREE.BoxGeometry(0.3, 0.3, 1.6), col: 0x37474f, y: 1.9, x: -2.3, z: 0.7 });
                parts.push({ geo: new THREE.SphereGeometry(0.35, 6, 5), col: 0xd32f2f, y: 1.9, x: -2.3, z: 1.5 });
                parts.push({ geo: new THREE.BoxGeometry(0.7, 0.4, 0.7), col: 0x424242, y: 0.2, x: -1.3, z: -0.9 });
                parts.push({ geo: new THREE.BoxGeometry(0.7, 0.4, 0.7), col: 0x424242, y: 0.2, x: 1.3, z: 0.9 });
            } else if (id === 'fish') {   // 小鱼干：竖着立的干鱼，扁身子、分叉的尾巴、眼睛、几道纹
                let body = new THREE.SphereGeometry(1, 12, 10); body.scale(1.1, 2.3, 0.55);
                parts.push({ geo: body, col: 0xd9a35c, y: 4.2 });
                let t1 = new THREE.ConeGeometry(1.1, 2.2, 3); t1.rotateX(Math.PI); t1.scale(1, 1, 0.35);
                parts.push({ geo: t1, col: 0xc88c46, y: 1.2 });
                parts.push({ geo: new THREE.BoxGeometry(0.4, 0.4, 0.3), col: 0x3b2a1a, y: 5.9, x: 0.35, z: 0.65 });
                for (let k = 0; k < 3; k++) parts.push({ geo: new THREE.BoxGeometry(1.7 - k * 0.2, 0.18, 0.2), col: 0x8a6238, y: 3.2 + k * 0.7, z: 0.55 });
                parts.push({ geo: new THREE.BoxGeometry(0.15, 4.0, 0.2), col: 0x8a6238, y: 4.2, z: 0.55 });
            }
            return parts.length ? sleepCatMerge(parts) : null;
        }
        function propBlades() {
            let g = new THREE.Group(), cols = [0xff5252, 0xffeb3b, 0xff5252, 0xffeb3b];
            for (let k = 0; k < 4; k++) { let b = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 0.9), new THREE.MeshLambertMaterial({ color: cols[k] })); b.position.x = 1.4; let pv = new THREE.Group(); pv.rotation.y = k * Math.PI / 2; pv.add(b); g.add(pv); }
            let hb = new THREE.Mesh(new THREE.SphereGeometry(0.4, 8, 6), new THREE.MeshLambertMaterial({ color: 0xffffff })); g.add(hb);
            return g;
        }
        // 刷新点上的立体模型（一个类型一份，每个点克隆一份，各自一份材质好单独淡入淡出）
        function lootBuildModel(id) {
            let g = new THREE.Group();
            if (id === 'shield') { let m = sleepCatShieldMesh(); m.scale.setScalar(1.6); m.position.y = 3.2; g.add(m); }
            else {
                let m = propModel(id); if (id === 'chicken') m.rotation.z = -0.5; g.add(m);
                if (id === 'hat') { let bl = propBlades(); bl.scale.setScalar(1.1); bl.position.y = 5.2; g.add(bl); g.userData.bl = bl; }
            }
            g.scale.setScalar(id === 'shield' ? 1.5 : 1.9);
            g.userData.mats = [];
            g.traverse(function (o) { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; g.userData.mats.push(o.material); o.frustumCulled = false; } });
            return g;
        }
        function lootSetAlpha(g, a) { g.userData.mats.forEach(function (m) { m.opacity = a; }); g.visible = a > 0.02; }
        function lootTypeOk(id) {
            let R = SLEEPCAT.run; if (!R) return false;
            if (id === 'fish') return sleepCatFedLeft() > 0 && R.carry < 3;
            if (id === 'shield') return !!R.sh && !R.sh.has;
            return true;
        }
        function lootRoll(forceNeed) {
            let L = hub.loot, have = {}; L.spots.forEach(function (sp) { if (sp.type) have[sp.type] = 1; });
            if (forceNeed) { if (!have.shield && lootTypeOk('shield')) return 'shield'; if (!have.fish && lootTypeOk('fish')) return 'fish'; }
            let pool = PROPS.filter(function (d) { return !d.fixed && lootTypeOk(d.id); });
            return pool[Math.floor(Math.random() * pool.length)].id;
        }
        function lootSetType(sp, type) {
            if (sp.g) { scene.remove(sp.g); sp.g = null; }
            sp.type = type; sp.a = 0;
            if (type) { sp.g = lootBuildModel(type); sp.g.position.set(sp.x, 0, sp.z); lootSetAlpha(sp.g, 0); scene.add(sp.g); }
        }
        function lootBuild() {
            if (!hub || hub.loot) return;
            let L = hub.loot = { spots: [], pts: null, t: 0 };
            LOOT_SPOTS.forEach(function (q) { if (typeof bugNookPart === 'function' && (bugNookPart(q[0], q[1]) || bugNookPart(q[0] + 8, q[1]) || bugNookPart(q[0] - 8, q[1]) || bugNookPart(q[0], q[1] + 8) || bugNookPart(q[0], q[1] - 8))) return;   // 彩蛋圈里和圈边上不刷
                L.spots.push({ x: q[0], z: q[1], type: null, g: null, a: 0, orb: 0, wait: 0 }); });
            // 黑房子里固定刷灯泡和发电机，拿走隔一会儿原位再刷
            (typeof BUGNOOKS !== 'undefined' ? BUGNOOKS : []).forEach(function (n) {
                if (n.kind !== 'portal') return;
                L.spots.push({ x: n.x - 6, z: n.z - 6, type: null, g: null, a: 0, orb: 0, wait: 0, fixed: 'bulb' });
                L.spots.push({ x: n.x + 6, z: n.z - 6, type: null, g: null, a: 0, orb: 0, wait: 0, fixed: 'gen' });
            });
            let geo = new THREE.BufferGeometry(), pos = new Float32Array(L.spots.length * 3), col = new Float32Array(L.spots.length * 3);
            L.spots.forEach(function (sp, i) { pos[i * 3] = sp.x; pos[i * 3 + 1] = 5; pos[i * 3 + 2] = sp.z; });
            geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
            L.pts = new THREE.Points(geo, new THREE.PointsMaterial({ size: 13, map: lootGlowTex(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
            L.pts.frustumCulled = false; scene.add(L.pts); (hub.bugMeshes = hub.bugMeshes || []).push(L.pts);
            L.spots.forEach(function (sp) { lootSetType(sp, sp.fixed || lootRoll(false)); });
            // 一开始就保证有盾和鱼干（要是今天还能喂）
            lootEnsure();
        }
        function lootEnsure() {
            let L = hub.loot, have = {}; L.spots.forEach(function (sp) { if (sp.type) have[sp.type] = 1; });
            ['shield', 'fish'].forEach(function (id) {
                if (have[id] || !lootTypeOk(id)) return;
                let sp = L.spots.filter(function (x) { return !x.fixed && x.type && x.type !== 'shield' && x.type !== 'fish'; })[0] || L.spots.filter(function (x) { return !x.fixed && !x.type; })[0];
                if (sp) lootSetType(sp, id);
            });
        }
        // 立刻给自己一件（捡起来和测试都走这里）。返回是不是真的拿到了
        function lootGrab(id) {
            let R = SLEEPCAT.run; if (!hub || !R) return false;
            if (id === 'fish') {
                if (!lootTypeOk('fish')) return false;
                R.carry++; try { sfxPlay([880, 1100], 0.15, 0.04, 'sine'); blazeFlash('捡到小鱼干，拿去喂头上有小鱼干气泡的猫'); } catch (e) { }
                return true;
            }
            if (id === 'shield') return sleepCatShieldGrab(R);
            propEquip(id); return true;
        }
        function lootTick(dt) {
            let L = hub.loot, t = performance.now() / 1000, P = hub.props;
            if (!L) return;
            let pa = L.pts.geometry.attributes.color.array, col = new THREE.Color();
            L.spots.forEach(function (sp, i) {
                let d = Math.hypot(hub.p.x - sp.x, hub.p.z - sp.z);
                if (!sp.type) {
                    sp.wait -= dt;
                    if (sp.wait <= 0) lootSetType(sp, sp.fixed || lootRoll(true));
                    pa[i * 3] = pa[i * 3 + 1] = pa[i * 3 + 2] = 0; return;
                }
                let def = PROPS.filter(function (x) { return x.id === sp.type; })[0];
                let ma = d < 26 ? 1 : d > 40 ? 0 : (40 - d) / 14;   // 道具：26 以内全显示，26 到 40 淡出
                let far = d < 180 ? 1 : d > 280 ? 0 : (280 - d) / 100;   // 光团：180 以内全显示，到 280 淡没
                sp.a += (ma - sp.a) * Math.min(1, dt * 6);
                let oa = far * (1 - 0.7 * sp.a);
                col.setHex(def.col); pa[i * 3] = col.r * oa; pa[i * 3 + 1] = col.g * oa; pa[i * 3 + 2] = col.b * oa;
                if (sp.g) {
                    lootSetAlpha(sp.g, sp.a); sp.g.position.y = 4 + Math.sin(t * 2 + i) * 0.5; sp.g.rotation.y = t * 1.1 + i;
                    if (sp.g.userData.bl) sp.g.userData.bl.rotation.y = t * 5;
                }
                if (d < 5 && hub.p.y < 8 && !hub.tele && !hub.bounce && lootTypeOk(sp.type) && !(sp.type !== 'fish' && sp.type !== 'shield' && P && P.eq === sp.type && (P.n >= PROP_STACK_MAX || sp.fixed))) {
                    let id = sp.type;
                    if (lootGrab(id)) { lootSetType(sp, null); sp.wait = sp.fixed ? 12 : 22 + Math.random() * 20; pa[i * 3] = pa[i * 3 + 1] = pa[i * 3 + 2] = 0; }
                }
            });
            L.pts.geometry.attributes.color.needsUpdate = true;
            // 盾和鱼干被拿走又没人补的时候，下一个空出来的点优先刷它们（lootRoll 里 forceNeed）
        }
        function propsBuild() {
            if (!hub || hub.props) return;
            hub.props = { eq: null, n: 0, fuel: PROP_FLY_MAX, hop: 0, ball: null, ballCd: 0, held: false, vis: null, peak: 0, uses: 0, swingCd: 0 };
            if (!propsBuild.listen) {
                propsBuild.listen = true;
                window.addEventListener('keydown', function (e) { if (e.code === 'Space' && hub && hub.props) hub.props.held = true; });
                window.addEventListener('keyup', function (e) { if (e.code === 'Space' && hub && hub.props) hub.props.held = false; });
                window.addEventListener('blur', function () { if (hub && hub.props) hub.props.held = false; });
                let jb = document.getElementById('blaze-jump-btn');
                if (jb) { ['touchstart', 'mousedown', 'pointerdown'].forEach(function (ev) { jb.addEventListener(ev, function () { if (hub && hub.props) hub.props.held = true; }); }); ['touchend', 'touchcancel', 'mouseup', 'pointerup', 'pointerleave'].forEach(function (ev) { jb.addEventListener(ev, function () { if (hub && hub.props) hub.props.held = false; }); }); }
            }
            lootBuild();
        }
        function propBodyTop() {
            if (hub.props.top) return hub.props.top;
            let bx = new THREE.Box3().setFromObject(hub.mesh), sy = hub.mesh.scale.y || 1;
            return (hub.props.top = Math.max(4, (bx.max.y - hub.p.y) / sy));
        }
        // 叠加（作者 12-28）：同种道具捡一个加一个，最多 3 个。换另一种就把手上的放下。
        //  弹弹鞋：跳高 1.5 倍，每多一个再加 0.1，最多 1.7。
        //  大石头：重量 1.2，每多一个加 0.1，最多 1.4；自己走路慢 12%，每多一个再慢 4%；被打飞少 25%，每多一个再少 5%。
        //  小风车帽：能飞 3 秒，每多一个加 1.5 秒，最多 6 秒。猫薄荷球：一个球用一次，球之间隔 6 秒；用完最后一个冷却 25 秒。鸡腿：一个三下，吃一个少三下。
        function propN() { return hub && hub.props && hub.props.eq ? Math.max(1, hub.props.n || 1) : 0; }
        function propWeight() { return hub && hub.props && hub.props.eq === 'stone' ? PROP_W_STONE + 0.1 * (propN() - 1) : 1; }
        function propSpeedMul() { return hub && hub.props && hub.props.eq === 'stone' ? 0.88 - 0.04 * (propN() - 1) : 1; }
        function propRecvMul() { return hub && hub.props && hub.props.eq === 'stone' ? 0.75 - 0.05 * (propN() - 1) : 1; }
        function propJumpMul() { return hub && hub.props && hub.props.eq === 'shoes' ? 1.5 + 0.1 * (propN() - 1) : 1; }
        function propFlyMax() { return PROP_FLY_MAX + (hub && hub.props && hub.props.eq === 'hat' ? 1.5 * (propN() - 1) : 0); }
        function propEquip(id) {
            let P = hub.props, dn = PROPS.filter(function (x) { return x.id === id; })[0];
            if (P.eq === id) {   // 同种：叠一个
                if (P.n >= PROP_STACK_MAX || dn.fixed) return;   // 灯泡和发电机不叠
                P.n++; if (id === 'chicken') P.uses += 3; if (id === 'hat') P.fuel = propFlyMax();
                try { blazeFlash('又拿了一个' + dn.name + '，现在 ' + P.n + ' 个'); sfxPlay([660, 880, 1100], 0.14, 0.07, 'sine'); } catch (e) { }
                propHud(); return;
            }
            propUnequip(true); P.eq = id; P.n = 1; P.fuel = PROP_FLY_MAX; P.hop = 0; P.uses = id === 'chicken' ? 3 : 0;
            let g = null;
            if (id === 'shoes') { g = new THREE.Group(); let m = propModel('shoes'); m.scale.setScalar(0.25); g.add(m); g.position.y = 0.4; }
            else if (id === 'hat') { g = new THREE.Group(); let cap = propModel('hat'); cap.scale.setScalar(0.5); g.add(cap); let bl = propBlades(); bl.scale.setScalar(0.6); bl.position.y = 2.6; g.add(bl); g.userData.bl = bl; g.position.y = propBodyTop() - 0.4; }
            else if (id === 'stone') { g = new THREE.Group(); let m = propModel('stone'); m.scale.setScalar(0.45); g.add(m); g.position.set(0, 2.6, 3.4); }
            else if (id === 'bulb') { g = new THREE.Group(); let m = propModel('bulb'); m.scale.setScalar(0.38); g.add(m); g.position.set(3.2, 2.0, 1.4); }
            else if (id === 'gen') { g = new THREE.Group(); let m = propModel('gen'); m.scale.setScalar(0.34); g.add(m); g.position.set(0, 2.2, 3.6); }
            else if (id === 'chicken') { g = new THREE.Group(); let m = propModel('chicken'); m.scale.setScalar(0.4); m.rotation.z = -0.4; g.add(m); g.position.set(3.2, 2.2, 1.4); P.chick = g; }
            if (g) { hub.mesh.add(g); P.vis = g; }
            let d = PROPS.filter(function (x) { return x.id === id; })[0];
            try { blazeFlash('拿到了' + d.name + '，' + d.tip); sfxPlay([660, 990], 0.14, 0.07, 'sine'); } catch (e) { }
            propHud();
        }
        function propUnequip(silent) {
            let P = hub && hub.props; if (!P || !P.eq) return;
            if (P.vis && P.vis.parent) P.vis.parent.remove(P.vis); P.vis = null; P.eq = null; P.n = 0; P.chick = null;
            if (!silent) { try { blazeFlash('放下了'); } catch (e) { } }
            propHud();
        }
        // Q：丢掉手里的道具（盾牌走自己的丢法）。灯泡和发电机丢了会回原来的刷新点再刷
        function propDrop() {
            let P = hub && hub.props; if (!P || !P.eq) return false;
            propUnequip(); return true;
        }
        function propUse() {
            let P = hub && hub.props; if (!P || !P.eq) return false;
            if (P.eq === 'chicken') return propSwing();
            if (P.eq !== 'catnip') { propUnequip(); return true; }
            if (P.ballCd > 0) { try { blazeFlash('猫薄荷球还要等 ' + Math.ceil(P.ballCd) + ' 秒'); } catch (e) { } return true; }
            if (P.ball) { try { blazeFlash('上一个球还在，等它没了再放'); } catch (e) { } return true; }
            let m = propModel('catnip'); m.scale.setScalar(0.8); m.position.set(hub.p.x, 0, hub.p.z); scene.add(m); (hub.bugMeshes = hub.bugMeshes || []).push(m);
            P.ball = { m: m, x: hub.p.x, z: hub.p.z, t: PROP_BALL_LIFE };
            P.n--; P.ballCd = P.n > 0 ? 6 : PROP_BALL_CD;
            if (P.n <= 0) setTimeout(function () { if (hub && hub.props && hub.props.eq === 'catnip' && hub.props.n <= 0) propUnequip(true); }, 50);
            try { sfxPlay([500, 700, 900], 0.12, 0.07, 'triangle'); blazeFlash('放下猫薄荷球，附近的猫要醒了'); } catch (e) { }
            return true;
        }
        // 鸡腿：挥一下，把身边的路人打开 16；三下以后只剩骨头
        function propSwing() {
            let P = hub.props; if (P.swingCd > 0) return true;
            P.swingCd = 0.7; P.swingT = 0.35; P.uses--; P.n = Math.max(1, Math.ceil(P.uses / 3));
            let hit = 0;
            hub.wanderers.forEach(function (w) {
                let dx = w.p.x - hub.p.x, dz = w.p.z - hub.p.z, d = Math.hypot(dx, dz);
                if (d < 13 && d > 0.1) { w.kb = { x: dx / d * 16 / 0.3, z: dz / d * 16 / 0.3, t: 0.3 }; hit++; }
            });
            try { sfxPlay(hit ? [260, 140] : [420, 300], 0.14, 0.12, 'triangle'); if (hit) blazeFlash('啪'); } catch (e) { }
            if (P.uses <= 0) { setTimeout(function () { if (hub && hub.props && hub.props.eq === 'chicken' && hub.props.uses <= 0) { propUnequip(true); try { blazeFlash('鸡腿只剩骨头了'); } catch (e) { } } }, 450); }
            return true;
        }
        // 吃掉：自己往后退一小步（5），不伤血
        function propEat() {
            let P = hub && hub.props; if (!P || P.eq !== 'chicken') return false;
            let f = hub.faceDir || { x: 0, z: -1 };
            hub.knock = { x: -f.x * 5 / 0.25, z: -f.z * 5 / 0.25, t: 0.25 };
            P.uses = Math.max(0, (Math.ceil(P.uses / 3) - 1) * 3); P.n = Math.max(1, Math.ceil(P.uses / 3));
            if (P.uses <= 0) propUnequip(true); else propHud();
            try { sfxPlay([300, 360, 300, 380], 0.1, 0.09, 'sine'); blazeFlash('好吃，吃得往后退了一步'); } catch (e) { }
            return true;
        }
        keyRegister('hub', 'propUse', 'z', '用道具 / 放下道具', function (e) { if (hub && propUse() && e && e.preventDefault) e.preventDefault(); });
        keyRegister('hub', 'propEat', 'c', '吃鸡腿', function (e) { if (hub && propEat() && e && e.preventDefault) e.preventDefault(); });
        function propHud() {
            let P = hub && hub.props, e = document.getElementById('hub-prop-hud');
            if (!P || !P.eq) { if (e) e.style.display = 'none'; return; }
            if (!e) {
                e = document.createElement('div'); e.id = 'hub-prop-hud';
                e.style.cssText = 'position:fixed; right:14px; bottom:310px; z-index:40; background:rgba(0,0,0,.6); color:#fff; border:2px solid #fff; border-radius:12px; padding:6px 10px; font:bold 13px system-ui,sans-serif; text-align:center; min-width:96px;';
                document.body.appendChild(e);
            }
            let d = PROPS.filter(function (x) { return x.id === P.eq; })[0], k = String(keyOf('hub', 'propUse') || 'z').toUpperCase(), k2 = String(keyOf('hub', 'propEat') || 'c').toUpperCase();
            let a1 = P.eq === 'catnip' ? '放球 ' + k : P.eq === 'chicken' ? '挥 ' + k : '放下 ' + k;
            e.innerHTML = d.name + (P.n > 1 ? ' ×' + P.n : '') + '<div style="margin-top:3px;"><a href="javascript:void(0)" onclick="propUse()" style="color:#80deea; font-size:12px;">' + a1 + '</a>' + (P.eq === 'chicken' ? '　<a href="javascript:void(0)" onclick="propEat()" style="color:#ffcc80; font-size:12px;">吃 ' + k2 + '</a>' : '') + '</div>' + (P.eq === 'hat' ? '<div id="hub-prop-fuel" style="margin-top:4px; height:6px; background:#555; border-radius:3px;"><div style="height:6px; width:100%; background:#4fc3f7; border-radius:3px;"></div></div>' : '');
            e.style.display = 'block';
        }
        function propsTick(dt) {
            if (!hub) return; if (!hub.props) propsBuild(); let P = hub.props, t = performance.now() / 1000;
            lootTick(dt);
            let ground = hub.p.y <= hubGroundYAt(hub.p.x, hub.p.z, hub.p.y) + 0.5;
            if (ground) P.base = hub.p.y;   // 起跳那块地的高度（顶台 45）
            P.peak = ground ? hub.p.y : Math.max(P.peak || 0, hub.p.y);   // 这一跳里到过的最高处
            if (P.swingCd > 0) P.swingCd -= dt;
            if (P.chick) { P.swingT = Math.max(0, (P.swingT || 0) - dt); P.chick.rotation.x = P.swingT > 0 ? -Math.sin(P.swingT / 0.35 * Math.PI) * 1.6 : 0; }
            // 被鸡腿打开的路人：滑一小段，过墙的不动
            hub.wanderers.forEach(function (w) {
                if (!w.kb) return; let st = Math.min(dt, w.kb.t), nx = w.p.x + w.kb.x * st, nz = w.p.z + w.kb.z * st;
                if (!(typeof eggsHouseBlocks === 'function' && eggsHouseBlocks(nx, nz, true)) && !(typeof bugNookPart === 'function' && bugNookPart(nx, nz))) { w.p.x = nx; w.p.z = nz; }
                w.kb.t -= dt; if (w.kb.t <= 0) w.kb = null;
            });
            if (P.eq === 'shoes') {   // 走起来自己一蹦一蹦
                P.hop -= dt;
                if (ground && P.hop < 0.42) P.autoHop = false;
                if (ground && hub.spd > 6 && P.hop <= 0 && !hub.bounce && !hub.tele && !(performance.now() - (hub.lastJumpPressAt || -9999) <= 180)) { hub.vy = 30; P.hop = 0.5; P.autoHop = true; try { sfxPlay([420, 520], 0.07, 0.03, 'sine'); } catch (e) { } }
                if (P.vis) P.vis.scale.y = ground ? 1 : 1.35;
            }
            if (P.eq === 'hat') {
                let flying = false;
                if (ground) P.fuel = Math.min(propFlyMax(), P.fuel + dt * 0.5);
                else if (!hub.bounce && !hub.tele) {
                    if (P.held && P.fuel > 0 && hub.p.y < PROP_FLY_TOP) { hub.vy = Math.min(16, (hub.vy || 0) + 220 * dt); P.fuel -= dt; flying = true; }
                    else if ((hub.vy || 0) < -9) hub.vy = -9;   // 慢慢飘下来
                    if (hub.p.y > PROP_FLY_TOP && hub.vy > 0) hub.vy = 0;
                }
                if (P.vis && P.vis.userData.bl) P.vis.userData.bl.rotation.y += dt * (flying ? 30 : (ground ? 2 : 10));
                let f = document.getElementById('hub-prop-fuel'); if (f && f.firstChild) f.firstChild.style.width = Math.max(0, P.fuel / propFlyMax() * 100) + '%';
            }
            if (P.ballCd > 0) P.ballCd -= dt;
            if (P.ball) {
                let B = P.ball; B.t -= dt; B.m.rotation.y += dt * 2; B.m.position.y = Math.abs(Math.sin(t * 3)) * 0.4;
                let R = SLEEPCAT.run;
                if (R) R.cats.forEach(function (c) {
                    if (c.bugTo || c.portalCat || c.heaven || c.following || c.petT > 0) return;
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
            if (hub && hub.loot) hub.loot.spots.forEach(function (sp) { if (sp.g) scene.remove(sp.g); });
        }
