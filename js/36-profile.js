        // ══════════════════════════════════════════════════════════
        //  个人主页（作者 12-27，先做小一点的在线版）：点人看主页，写名字、称号、段位、展示架、成就数、彩蛋数，
        //  能点赞、留言、加好友。段位、展示架、留言板各有一个开关，关了别人只看到"不给看"。
        //  没有服务器：对方在线才看得到；点赞留言要两边都在线才送到；好友存在这台设备（friends，TH_friends）。
        //  AI 也有主页，按名字定，能点赞留言；AI 偶尔给你点赞留一句。
        //  存档 gState.profile = { likes, likedBy, msgs }。联机：PROF_REQ 问，PROF 答，PROF_MSG、PROF_LIKE 送，PROF_ACK 回执。
        // ══════════════════════════════════════════════════════════
        const PROF_MAX_MSG = 20, PROF_TXT = 30;
        const PROF_AI_LINES = ['你的主页真好看', '来蹭个赞', '加油啊', '打得不错', '路过，留个名', '展示架好亮'];
        settingsRegister({ group: '主页', id: 'prof_lad', label: '别人能看我的段位', type: 'toggle', def: true });
        settingsRegister({ group: '主页', id: 'prof_shelf', label: '别人能看我的展示架', type: 'toggle', def: true });
        settingsRegister({ group: '主页', id: 'prof_msgs', label: '别人能在我的主页留言', type: 'toggle', def: true });

        function profMine() {
            let p = gState.profile;
            if (!p || typeof p !== 'object') p = gState.profile = { likes: 0, likedBy: {}, msgs: [] };
            if (!(p.likes >= 0)) p.likes = 0;
            if (!p.likedBy || typeof p.likedBy !== 'object') p.likedBy = {};
            if (!Array.isArray(p.msgs)) p.msgs = [];
            return p;
        }
        function profClean(raw) {
            let p = { likes: 0, likedBy: {}, msgs: [] };
            if (!raw || typeof raw !== 'object') return p;
            p.likes = Math.max(0, Math.min(99999, raw.likes | 0));
            if (raw.likedBy && typeof raw.likedBy === 'object') Object.keys(raw.likedBy).slice(0, 200).forEach(function (k) { p.likedBy[String(k).slice(0, 40)] = 1; });
            if (Array.isArray(raw.msgs)) p.msgs = raw.msgs.slice(-PROF_MAX_MSG).filter(function (m) { return m && typeof m.t === 'string'; }).map(function (m) { return { n: String(m.n || '').slice(0, 24), t: profText(m.t), at: +m.at || 0 }; });
            return p;
        }
        // 留言文字：去括号、去 emoji 样子的符号、别写保底、限长
        function profText(s) {
            s = String(s || '').replace(/[()（）【】\[\]]/g, '').replace(/[\u2190-\u2BFF\u{1F000}-\u{1FFFF}\uFE0F]/gu, '').replace(/保底|必出/g, '').replace(/\s+/g, ' ').trim();
            return s.slice(0, PROF_TXT);
        }
        function profHash(s) { let h = 7; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }

        // 我的主页资料（给别人看的那份，按开关裁掉）
        function profPublic() {
            let p = profMine(), T = TITLES[gState.title] && titleOwned(gState.title) ? TITLES[gState.title].name : '';
            let o = { name: gState.id, title: T, face: myFace(), acc: gState.acc || null, skin: mySkinColor(0xfdd835), likes: p.likes,
                ach: Object.keys((gState.ach && gState.ach.done) || {}).length, eggs: typeof eggCount === 'function' ? eggCount() : 0 };
            if (settingsGet('prof_lad')) { o.lad = ladderOf(); o.nlad = ladderNightOf(); }
            if (settingsGet('prof_shelf')) o.shelf = shelfClean(shelfMine());
            if (settingsGet('prof_msgs')) o.msgs = p.msgs.slice(-PROF_MAX_MSG);
            return o;
        }
        // AI 的主页：按名字定，同一个名字每次一样
        function profAi(name) {
            let h = profHash(name), st = (gState.aiProf = gState.aiProf || {});
            st[name] = st[name] || { likes: 0, msgs: [] };
            let t = h % LADDER_TIERS.length, nt = (h >>> 3) % NIGHT_TIERS.length;
            return { name: name, ai: true, title: (h % 5 === 0 && Object.keys(TITLES).length) ? TITLES[Object.keys(TITLES)[h % Object.keys(TITLES).length]].name : '',
                face: 'cat', acc: (h % 3 === 0) ? { head: ACCESSORY_DEFS.head[h % ACCESSORY_DEFS.head.length].id, waist: null } : null, skin: aiSkinColor(0xfdd835),
                likes: 3 + (h % 40) + st[name].likes, ach: 4 + (h % 30), eggs: h % 7, lad: { t: t, s: (h >>> 5) % 5 }, nlad: { t: nt, s: (h >>> 7) % 5 },
                shelf: shelfAiOf(name), msgs: st[name].msgs };
        }

        // ── 界面 ──
        let profView = null;   // { d: 资料, own, id, ai, raf }
        function profEnsure() {
            let el = document.getElementById('prof-modal');
            if (el) return el;
            el = document.createElement('div'); el.id = 'prof-modal'; el.className = 'hidden';
            el.style.cssText = 'position:fixed; inset:0; z-index:60; background:rgba(10,12,24,.82); display:flex; align-items:center; justify-content:center;';
            el.innerHTML = '<div id="prof-box" style="width:min(460px,94vw); max-height:92vh; overflow-y:auto; background:linear-gradient(#37474f,#263238); border:4px solid #607d8b; border-radius:14px; padding:14px; color:#eceff1; font:14px system-ui,sans-serif;"></div>';
            document.body.appendChild(el);
            el.addEventListener('mousedown', function (e) { if (e.target === el) profClose(); });
            return el;
        }
        function profClose() { let el = document.getElementById('prof-modal'); if (el) el.classList.add('hidden'); if (profView) profView.raf = 0; profView = null; }
        function profEsc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
        function profOpenMine() { profOpen({ d: profPublic(), own: true, id: gState.id }); }
        function profOpen(v) {
            profView = { d: v.d, own: !!v.own, id: v.id, ai: !!v.d.ai, raf: 0, yaw: 0.4 };
            profEnsure().classList.remove('hidden'); profRender();
            profView.raf = requestAnimationFrame(profLoop);
        }
        function profTierRow(label, tiers, r, hidden) {
            if (hidden) return '<div style="margin:4px 0;">' + label + '：<span style="color:#90a4ae;">不给看</span></div>';
            let T = tiers[Math.min(r.t, tiers.length - 1)], stars = '';
            for (let i = 0; i < LADDER_STARS; i++) stars += '<span style="display:inline-block; width:10px; height:10px; margin-right:3px; background:' + (i < r.s ? '#ffd54f' : '#546e7a') + '; clip-path:polygon(50% 0,62% 36%,100% 38%,70% 60%,80% 100%,50% 76%,20% 100%,30% 60%,0 38%,38% 36%);"></span>';
            return '<div style="margin:4px 0;">' + label + '：<b style="color:' + T.col + ';">' + T.name + '</b> ' + stars + '</div>';
        }
        function profRender() {
            let V = profView; if (!V) return;
            let d = V.d, box = document.getElementById('prof-box'), isFriend = friends.some(function (f) { return f.id === V.id; });
            let h = '<div style="display:flex; align-items:center; margin-bottom:8px;"><b style="flex:1; font-size:18px;">' + (V.own ? '我的主页' : profEsc(dispNameText(d.name)) + ' 的主页') + '</b><button onclick="profClose()" style="margin:0; padding:4px 12px;">关</button></div>';
            h += '<div style="display:flex; gap:12px; align-items:center;"><canvas id="prof-cv" width="150" height="170" style="background:radial-gradient(#546e7a,#37474f); border-radius:10px; flex:none;"></canvas><div style="flex:1; min-width:0;">' +
                '<div style="font-size:17px; font-weight:bold;">' + profEsc(dispNameText(d.name)) + (d.ai ? ' <span style="font-size:11px; color:#90a4ae;">路人</span>' : '') + '</div>' +
                (d.title ? '<div style="color:#ffd54f; margin:2px 0;">' + profEsc(d.title) + '</div>' : '') +
                profTierRow('竞技', LADDER_TIERS, d.lad || { t: 0, s: 0 }, !d.lad) + profTierRow('追逃', NIGHT_TIERS, d.nlad || { t: 0, s: 0 }, !d.nlad) +
                '<div style="margin:4px 0;">成就 ' + (d.ach | 0) + '　彩蛋 ' + (d.eggs | 0) + '</div></div></div>';
            h += '<div style="margin:8px 0;"><button onclick="profLike()" style="margin:0 6px 0 0; background:#ec407a; color:#fff; border:none; padding:6px 14px;">点赞 ' + (d.likes | 0) + '</button>';
            if (!V.own) h += (isFriend ? '<button onclick="friendRemove(\'' + profEsc(V.id) + '\'); profRender();" style="margin:0 6px 0 0;">删好友</button>' : (d.ai ? '' : '<button onclick="friendAdd(\'' + profEsc(V.id) + '\'); profRender();" style="margin:0 6px 0 0;">加好友</button>')) +
                (isFriend && !d.ai ? '<button onclick="teamInvite(\'' + profEsc(V.id) + '\')" style="margin:0 6px 0 0; background:#00acc1; color:#fff; border:none; padding:6px 14px;">邀请组队</button>' : '');
            h += d.shelf ? '<button onclick="profShelf()" style="margin:0; background:#8d6e63; color:#fff; border:none; padding:6px 14px;">看展示架 ' + d.shelf.filter(function (x) { return x; }).length + ' 件</button>' : '<span style="color:#90a4ae;">展示架：不给看</span>';
            h += '</div><div style="background:rgba(0,0,0,.25); border-radius:8px; padding:8px;"><b>留言板</b>';
            if (!d.msgs && !V.own) h += '<div style="color:#90a4ae; margin-top:4px;">不给看</div>';
            else {
                let ms = d.msgs || [];
                h += ms.length ? ms.slice(-8).reverse().map(function (m, i) { return '<div style="margin-top:4px;"><span style="color:#80cbc4;">' + profEsc(dispNameText(m.n)) + '</span>：' + profEsc(m.t) + (V.own ? ' <a href="javascript:void(0)" onclick="profDelMsg(' + (ms.length - 1 - i) + ')" style="color:#ef9a9a; font-size:12px;">删</a>' : '') + '</div>'; }).join('') : '<div style="color:#90a4ae; margin-top:4px;">还没有留言</div>';
                if (!V.own) h += '<div style="display:flex; gap:6px; margin-top:8px;"><input id="prof-in" maxlength="' + PROF_TXT + '" placeholder="留一句话" style="flex:1; padding:5px; border-radius:6px; border:none;"><button onclick="profSend()" style="margin:0; padding:5px 12px;">留言</button></div>';
            }
            h += '</div>';
            if (V.own) {
                h += '<div style="margin-top:10px;"><b>好友</b>' + (friends.length ? friends.map(function (f) {
                    let on = !!roomPeers[f.id];
                    return '<div style="margin-top:4px;"><span style="display:inline-block; width:8px; height:8px; border-radius:50%; background:' + (on ? '#66bb6a' : '#607d8b') + '; margin-right:6px;"></span>' + profEsc(dispNameText(f.id)) +
                        (on ? ' <a href="javascript:void(0)" onclick="profVisit(\'' + profEsc(f.id) + '\')" style="color:#90caf9; font-size:12px;">主页</a> <a href="javascript:void(0)" onclick="teamInvite(\'' + profEsc(f.id) + '\')" style="color:#80deea; font-size:12px;">邀请组队</a>' : ' <span style="color:#78909c; font-size:12px;">不在线</span>') + '</div>';
                }).join('') : '<div style="color:#90a4ae; margin-top:4px;">还没有好友，点人的主页能加</div>') +
                    '</div><div style="margin-top:8px; color:#90a4ae; font-size:12px;">段位、展示架、留言板能在设置里关。</div>';
            }
            box.innerHTML = h;
            profDrawAvatar();
        }
        // 头像：猫盾身体，戴对方的外观，慢慢转
        let profBody = null, profBodyKey = '';
        function profDrawAvatar() {
            let V = profView; if (!V) return;
            let cv = document.getElementById('prof-cv'); if (!cv) return;
            let d = V.d, key = JSON.stringify([d.face, d.acc, d.skin]);
            if (key !== profBodyKey) {
                profBody = null; profBodyKey = key;
                try { profBody = raceMakeBody(typeof d.skin === 'number' ? d.skin : 0xfdd835, 0, true, d.acc || null, d.face || 'cat'); } catch (e) { profBody = null; }
            }
            if (!profBody) return;
            let R = shelfRenderer(); R.sc.add(profBody);
            profBody.rotation.y = V.yaw; profBody.position.set(0, -5.5, 0); profBody.scale.setScalar(0.8);
            R.cam.position.set(0, 3, 30); R.cam.lookAt(0, 0.5, 0);
            R.r.setSize(cv.width, cv.height, false); R.cam.aspect = cv.width / cv.height; R.cam.updateProjectionMatrix();
            R.r.render(R.sc, R.cam); R.sc.remove(profBody);
            let c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.drawImage(R.r.domElement, 0, 0, cv.width, cv.height);
        }
        function profLoop() {
            if (!profView) return;
            profView.t = (profView.t || 0) + 0.03; profView.yaw = Math.sin(profView.t) * 0.7; profDrawAvatar();
            profView.raf = requestAnimationFrame(profLoop);
        }
        function profShelf() {
            let V = profView; if (!V || !V.d.shelf) return;
            shelfOpen({ items: shelfClean(V.d.shelf), own: V.own, title: (V.own ? '我' : dispNameText(V.d.name)) + ' 的展示架' });
        }

        // ── 点赞、留言 ──
        function profLike() {
            let V = profView; if (!V) return;
            if (V.own) { blazeFlash('不能给自己点赞'); return; }
            if (V.liked) { blazeFlash('已经赞过了'); return; }
            if (V.ai) {
                let st = profAi(V.id); V.liked = true; gState.aiProf[V.id].likes++; V.d.likes++; saveProgress(); profRender(); return;
            }
            bc.postMessage({ type: 'PROF_LIKE', target: V.id, sender: gState.id });
            V.liked = true; V.d.likes++; profRender();
        }
        function profSend() {
            let V = profView, el = document.getElementById('prof-in'); if (!V || !el) return;
            let t = profText(el.value); if (!t) { blazeFlash('写点什么再留言'); return; }
            if (V.ai) {
                let st = profAi(V.id); gState.aiProf[V.id].msgs.push({ n: gState.id, t: t, at: Date.now() }); gState.aiProf[V.id].msgs = gState.aiProf[V.id].msgs.slice(-PROF_MAX_MSG);
                V.d.msgs = gState.aiProf[V.id].msgs; saveProgress(); profRender(); return;
            }
            bc.postMessage({ type: 'PROF_MSG', target: V.id, sender: gState.id, text: t });
            blazeFlash('留言送出去了'); if (V.d.msgs) V.d.msgs.push({ n: gState.id, t: t, at: Date.now() }); profRender();
        }
        function profDelMsg(i) { let p = profMine(); p.msgs.splice(i, 1); saveProgress(); profView.d = profPublic(); profRender(); }

        // ── 看别人的：真人问一声，AI 直接出 ──
        let profPending = null;
        function profVisit(id) {
            if (!id || id === gState.id) { profOpenMine(); return; }
            profPending = id;
            bc.postMessage({ type: 'PROF_REQ', target: id, sender: gState.id });
            blazeFlash('去看 ' + dispNameText(id) + ' 的主页');
            setTimeout(function () { if (profPending === id) { profPending = null; blazeFlash('对方没回应'); } }, 4000);
        }
        function profVisitAi(name) { profOpen({ d: profAi(name), own: false, id: name }); }
        function profOnMsg(m) {
            if (m.type === 'PROF_REQ') bc.postMessage({ type: 'PROF', target: m.sender, sender: gState.id, d: profPublic() });
            else if (m.type === 'PROF' && profPending === m.sender) {
                profPending = null;
                let d = m.d || {}; d.name = m.sender; d.title = profText(d.title); d.shelf = d.shelf ? shelfClean(d.shelf) : undefined;
                d.msgs = Array.isArray(d.msgs) ? d.msgs.slice(-PROF_MAX_MSG).map(function (x) { return { n: String(x.n || '').slice(0, 24), t: profText(x.t), at: 0 }; }) : undefined;
                d.likes = Math.max(0, d.likes | 0); d.ach = Math.max(0, d.ach | 0); d.eggs = Math.max(0, d.eggs | 0);
                if (d.lad) d.lad = { t: Math.max(0, Math.min(LADDER_TIERS.length - 1, d.lad.t | 0)), s: Math.max(0, Math.min(LADDER_STARS, d.lad.s | 0)) };
                if (d.nlad) d.nlad = { t: Math.max(0, Math.min(NIGHT_TIERS.length - 1, d.nlad.t | 0)), s: Math.max(0, Math.min(LADDER_STARS, d.nlad.s | 0)) };
                d.ai = false; d.face = typeof d.face === 'string' ? d.face.slice(0, 20) : 'cat';
                profOpen({ d: d, own: false, id: m.sender });
            } else if (m.type === 'PROF_LIKE') {
                let p = profMine();
                if (!p.likedBy[m.sender]) { p.likedBy[m.sender] = 1; p.likes++; saveProgress(); blazeFlash(dispNameText(m.sender) + ' 给你的主页点了赞'); }
            } else if (m.type === 'PROF_MSG') {
                if (!settingsGet('prof_msgs')) return;
                let p = profMine(), t = profText(m.text), now = Date.now();
                if (!t) return;
                let last = p.msgs.filter(function (x) { return x.n === m.sender; }).pop();
                if (last && now - last.at < 10000) return;
                p.msgs.push({ n: String(m.sender).slice(0, 24), t: t, at: now }); p.msgs = p.msgs.slice(-PROF_MAX_MSG);
                saveProgress(); blazeFlash(dispNameText(m.sender) + ' 在你的主页留言：' + t);
            }
        }
        function hubViewProfile() {
            if (!hub || !hub.nearby) return;
            if (hub.nearby.isAI) profVisitAi(hub.nearby.name); else profVisit(hub.nearby.name);
        }
        // AI 偶尔给你点赞、留一句
        setInterval(function () {
            try {
                if (typeof hub === 'undefined' || !hub || !hub.wanderers || !hub.wanderers.length || Math.random() > 0.35) return;
                let w = hub.wanderers[Math.floor(Math.random() * hub.wanderers.length)], p = profMine();
                p.likes++;
                if (settingsGet('prof_msgs') && Math.random() < 0.4) {
                    let t = PROF_AI_LINES[Math.floor(Math.random() * PROF_AI_LINES.length)];
                    p.msgs.push({ n: w.name, t: t, at: Date.now() }); p.msgs = p.msgs.slice(-PROF_MAX_MSG);
                    blazeFlash(w.name + ' 给你的主页点了赞，留言：' + t);
                } else blazeFlash(w.name + ' 给你的主页点了赞');
                saveProgress();
            } catch (e) { }
        }, 100000);
