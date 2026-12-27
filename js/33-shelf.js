        // ══════════════════════════════════════════════════════════
        //  寻宝展示架（作者 12-27）：仓库里一面 6 格的架子，摆宝物，3D 的，点一件拿起来转着看、能放大。
        //  摆上去的还是你的，不算卖，不占背包，能收回来。别人能来参观，能看不能拿。
        //  AI 路人也有自己的架子；AI 偶尔来看你的，冒一句话。
        //  存档 gState.shelf = [ {n,v,w,tex,c,at} 或 null ] × 6。联机：SHELF_REQ 问，SHELF 答。
        // ══════════════════════════════════════════════════════════
        const SHELF_N = 6;
        const SHELF_TIER = { purple: ['紫', '#ab47bc'], gold: ['金', '#ffb300'], red: ['红', '#e53935'] };
        function shelfClean(raw) {
            let out = new Array(SHELF_N).fill(null);
            if (!Array.isArray(raw)) return out;
            for (let i = 0; i < SHELF_N; i++) {
                let s = raw[i];
                if (!s || typeof s.n !== 'string' || !(s.v >= 0)) continue;
                out[i] = { n: s.n.slice(0, 20), v: +s.v, w: +s.w || 1, tex: typeof s.tex === 'string' ? s.tex.slice(0, 16) : 'generic', c: typeof s.c === 'number' ? s.c : 0x9b59b6, at: +s.at || 0 };
                if (s.type === 'wep') out[i].type = 'wep';
            }
            return out;
        }
        function shelfMine() { if (!Array.isArray(gState.shelf)) gState.shelf = new Array(SHELF_N).fill(null); return gState.shelf; }
        function shelfIsTreasure(it) { return !!it && !it.isShop && !it.chem && !it.bag && it.v >= 10000 && it.type !== 'bcrown' && it.type !== 'badge'; }

        // 3D 预览：一个共用的小渲染器，每次把一件宝物转到某个角度画到画布上
        let shelfR = null;
        function shelfRenderer() {
            if (shelfR) return shelfR;
            let r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
            r.setPixelRatio(1); r.setClearColor(0x000000, 0);
            let sc = new THREE.Scene(); sc.add(new THREE.AmbientLight(0xffffff, 0.9));
            let dl = new THREE.DirectionalLight(0xffffff, 0.8); dl.position.set(6, 10, 9); sc.add(dl);
            let cam = new THREE.PerspectiveCamera(32, 1, 0.5, 100);
            shelfR = { r: r, sc: sc, cam: cam, models: {}, raf: 0 };
            return shelfR;
        }
        function shelfDraw(cv, item, yaw, zoom) {
            let R = shelfRenderer(), key = item.n + '|' + item.tex;
            if (!R.models[key]) { try { R.models[key] = huntGroundMesh(item, 3); } catch (e) { return; } }
            let m = R.models[key]; R.sc.add(m);
            m.rotation.set(0.25, yaw, 0); m.position.set(0, 0, 0);
            let glow = m.getObjectByName('glow'); if (glow) glow.visible = false;
            let d = 10.5 / (zoom || 1);
            R.cam.position.set(0, 1.6 / (zoom || 1), d); R.cam.lookAt(0, 0, 0);
            R.r.setSize(cv.width, cv.height, false); R.cam.aspect = cv.width / cv.height; R.cam.updateProjectionMatrix();
            R.r.render(R.sc, R.cam); R.sc.remove(m);
            let c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(R.r.domElement, 0, 0, cv.width, cv.height);
        }
        function shelfTierName(it) { let t = slotTier(it); return SHELF_TIER[t] ? SHELF_TIER[t][0] : '紫'; }

        // ── 架子界面 ──
        let shelfView = null;   // { items, own, title, inspect, yaw, zoom }
        function shelfEnsureModal() {
            let el = document.getElementById('shelf-modal');
            if (el) return el;
            el = document.createElement('div'); el.id = 'shelf-modal'; el.className = 'hidden';
            el.style.cssText = 'position:fixed; inset:0; z-index:60; background:rgba(10,12,24,.82); display:flex; align-items:center; justify-content:center;';
            el.innerHTML = '<div id="shelf-box" style="width:min(520px,94vw); max-height:92vh; overflow-y:auto; background:linear-gradient(#5d4037,#3e2723); border:4px solid #8d6e63; border-radius:14px; padding:14px; color:#fff; box-sizing:border-box;"></div>';
            document.body.appendChild(el);
            el.addEventListener('mousedown', function (e) { if (e.target === el) shelfClose(); });
            return el;
        }
        function shelfClose() {
            let el = document.getElementById('shelf-modal'); if (el) el.classList.add('hidden');
            if (shelfR) shelfR.raf = 0; shelfView = null;
        }
        function shelfOpenMine() { shelfOpen({ items: shelfMine(), own: true, title: '我的展示架' }); }
        function shelfOpen(v) {
            shelfView = { items: v.items, own: !!v.own, title: v.title, inspect: -1, yaw: 0.6, zoom: 1, pick: false };
            shelfEnsureModal().classList.remove('hidden'); shelfRender();
            if (!shelfR || !shelfR.raf) { shelfRenderer().raf = requestAnimationFrame(shelfLoop); }
        }
        function shelfRender() {
            let V = shelfView; if (!V) return;
            let box = document.getElementById('shelf-box'), h = '<div style="display:flex; align-items:center; margin-bottom:8px;"><b style="flex:1; font-size:18px;">' + V.title + '</b><button onclick="shelfClose()" style="margin:0; padding:4px 12px;">关</button></div>';
            if (V.pick) {
                let list = gState.garage.map(function (it, i) { return shelfIsTreasure(it) ? '<div class="shop-item" onclick="shelfPlace(' + i + ')" style="background:#fffdf5; color:#432; margin:3px 0; padding:6px; border-radius:8px; cursor:pointer;">' + it.n + '　值 ' + itemValueText(it.v) + '</div>' : ''; }).join('');
                box.innerHTML = h + '<div style="font-size:13px; margin-bottom:6px;">挑一件摆上去，摆了还是你的，随时能收回来。</div>' + (list || '<div style="color:#bcaaa4;">仓库里没有能摆的宝物。</div>') + '<button onclick="shelfView.pick=false; shelfRender()" style="margin-top:8px;">算了</button>';
                return;
            }
            if (V.inspect >= 0 && V.items[V.inspect]) {
                let it = V.items[V.inspect], col = SHELF_TIER[slotTier(it)] ? SHELF_TIER[slotTier(it)][1] : '#ab47bc';
                box.innerHTML = h + '<canvas id="shelf-big" width="360" height="360" style="width:100%; max-width:360px; display:block; margin:0 auto; background:radial-gradient(#6d4c41,#3e2723); border-radius:10px; touch-action:none; cursor:grab;"></canvas>' +
                    '<div style="text-align:center; margin-top:8px;"><b style="font-size:18px; color:' + col + ';">' + it.n + '</b><div style="font-size:13px; color:#d7ccc8;">品质 ' + shelfTierName(it) + '　值 ' + itemValueText(it.v) + '　重 ' + it.w + (it.at ? '　摆上架：' + new Date(it.at).toLocaleDateString() : '') + '</div>' +
                    '<div style="font-size:12px; color:#bcaaa4; margin-top:4px;">拖动转，滚轮或双指放大。' + (V.own ? '' : '只能看，拿不走。') + '</div>' +
                    '<button onclick="shelfView.inspect=-1; shelfRender()" style="margin-top:6px;">放回去</button>' + (V.own ? '<button onclick="shelfTake(' + V.inspect + ')" style="margin-left:6px; background:#c62828; color:#fff; border:none;">收回仓库</button>' : '') + '</div>';
                let cv = document.getElementById('shelf-big'), drag = null;
                cv.onpointerdown = function (e) { drag = e.clientX; cv.setPointerCapture(e.pointerId); };
                cv.onpointermove = function (e) { if (drag !== null) { V.yaw += (e.clientX - drag) * 0.012; drag = e.clientX; } };
                cv.onpointerup = function () { drag = null; };
                cv.onwheel = function (e) { e.preventDefault(); V.zoom = Math.max(0.7, Math.min(3, V.zoom * (e.deltaY < 0 ? 1.12 : 0.9))); };
                return;
            }
            let cells = '';
            for (let i = 0; i < SHELF_N; i++) {
                let it = V.items[i];
                cells += '<div onclick="shelfCell(' + i + ')" style="height:150px; border-radius:8px; background:linear-gradient(#4e342e,#3e2723); border-bottom:8px solid #a1887f; display:flex; flex-direction:column; align-items:center; justify-content:center; cursor:pointer; position:relative;">' +
                    (it ? '<canvas class="shelf-cv" data-i="' + i + '" width="150" height="130" style="width:100%; height:112px;"></canvas><div style="font-size:11px; color:#efebe9;">' + it.n + '</div>' : '<div style="color:#8d6e63; font-size:13px;">' + (V.own ? '点一下摆一件' : '空着') + '</div>') + '</div>';
            }
            box.innerHTML = h + '<div style="display:grid; grid-template-columns:repeat(3,1fr); gap:10px;">' + cells + '</div>' +
                '<div style="font-size:12px; color:#bcaaa4; margin-top:8px;">' + (V.own ? '点架子上的宝物拿起来看，点空格子摆一件。别人来能看不能拿。' : '点一件拿起来看，只能看，拿不走。') + '</div>';
        }
        function shelfLoop() {
            let V = shelfView; if (!V) { if (shelfR) shelfR.raf = 0; return; }
            let t = performance.now() / 1000;
            if (V.inspect >= 0) { let cv = document.getElementById('shelf-big'), it = V.items[V.inspect]; if (cv && it) shelfDraw(cv, it, V.yaw + t * (V.zoom > 0 ? 0.25 : 0), V.zoom); }
            else document.querySelectorAll('canvas.shelf-cv').forEach(function (cv) { let it = V.items[+cv.getAttribute('data-i')]; if (it) shelfDraw(cv, it, t * 0.9 + (+cv.getAttribute('data-i')), 1); });
            shelfRenderer().raf = requestAnimationFrame(shelfLoop);
        }
        function shelfCell(i) {
            let V = shelfView; if (!V) return;
            if (V.items[i]) { V.inspect = i; V.yaw = 0.6; V.zoom = 1; shelfRender(); }
            else if (V.own) { V.pick = true; V.slot = i; shelfRender(); }
        }
        function shelfPlace(gi) {
            let V = shelfView, it = gState.garage[gi]; if (!V || !V.own || !shelfIsTreasure(it)) return;
            let slot = V.slot >= 0 && !V.items[V.slot] ? V.slot : V.items.indexOf(null); if (slot < 0) return;
            let c = shelfClean([Object.assign({}, it, { at: Date.now() })])[0]; if (!c) return;
            V.items[slot] = c; gState.garage[gi] = null; V.pick = false;
            saveProgress(); initGarage(); shelfRender();
        }
        function shelfTake(i) {
            let V = shelfView; if (!V || !V.own || !V.items[i]) return;
            let free = gState.garage.indexOf(null); if (free < 0) { blazeFlash('仓库满了，先清出一格'); return; }
            let it = V.items[i]; gState.garage[free] = { n: it.n, v: it.v, w: it.w, tex: it.tex, c: it.c, type: it.type };
            if (!it.type) delete gState.garage[free].type;
            V.items[i] = null; V.inspect = -1; saveProgress(); initGarage(); shelfRender();
        }

        // ── AI 的架子：按名字定的种子，摆几件，运气好摆金的 ──
        function shelfAiOf(name) {
            let h = 7; for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
            let rnd = function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; };
            let n = 2 + Math.floor(rnd() * 4), out = new Array(SHELF_N).fill(null), keys = ['purple', 'purple', 'purple', 'gold', 'gold', 'ultra'];
            for (let i = 0; i < n; i++) {
                let pool = itemPool[keys[Math.floor(rnd() * keys.length)]] || itemPool.purple, it = pool[Math.floor(rnd() * pool.length)];
                if (!it || out.some(function (o) { return o && o.n === it.n; })) continue;
                out[Math.floor(rnd() * SHELF_N)] = null; let slot = out.indexOf(null); out[slot] = { n: it.n, v: it.v, w: it.w, tex: it.tex || 'generic', c: it.c, at: 0 };
            }
            return out;
        }
        function shelfVisitAi(name) { shelfOpen({ items: shelfAiOf(name), own: false, title: name + ' 的展示架' }); }
        // 真人：问一声，对方把架子发回来
        function shelfVisit(id) {
            if (!id || id === gState.id) { shelfOpenMine(); return; }
            shelfPendingId = id;
            bc.postMessage({ type: 'SHELF_REQ', target: id, sender: gState.id });
            blazeFlash('去看 ' + dispNameText(id) + ' 的展示架');
            setTimeout(function () { if (shelfPendingId === id) { shelfPendingId = null; blazeFlash('对方没回应'); } }, 4000);
        }
        let shelfPendingId = null;
        function shelfOnMsg(m) {
            if (m.type === 'SHELF_REQ') {
                bc.postMessage({ type: 'SHELF', target: m.sender, sender: gState.id, items: shelfClean(shelfMine()) });
            } else if (m.type === 'SHELF' && shelfPendingId === m.sender) {
                shelfPendingId = null;
                shelfOpen({ items: shelfClean(m.items), own: false, title: dispNameText(m.sender) + ' 的展示架' });
            }
        }
        // AI 偶尔来看你的架子：站一会儿，说一句
        const SHELF_LINES = ['这个好亮', '哪捡的啊', '好东西啊', '我也想要这个', '这个值不少钱吧', '摆得挺好看'];
        setInterval(function () {
            try {
                if (typeof hub === 'undefined' || !hub || !hub.wanderers || !hub.wanderers.length) return;
                let mine = shelfMine().filter(function (x) { return x; }); if (!mine.length) return;
                if (Math.random() > 0.5) return;
                let w = hub.wanderers[Math.floor(Math.random() * hub.wanderers.length)], it = mine[Math.floor(Math.random() * mine.length)];
                blazeFlash(w.name + ' 在看你的展示架，说「' + SHELF_LINES[Math.floor(Math.random() * SHELF_LINES.length)] + '」');
               
            } catch (e) { }
        }, 75000);
