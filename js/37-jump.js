        // ══ 一键测试跳转（作者 12-28）══
        // 网址带 ?dev=1、?proto=1 或 ?bossdebug=1，大厅里出一个一键测试按钮。网址带 ?t=list：进大厅后弹一张清单，每条一个按钮，点了直接进那个模式或界面。
        // 网址带 ?t=编号：进大厅后直接跳。以后每次发版，把还没人看过的新东西加一条进 JUMP_LIST，看过的删掉。
        const JUMP_LIST = [
            { id: 'kit', name: '寻宝仓库：带上次的', tip: '先出发一回再回来，点带上次的', go: function () { selectGameMode('hunt'); requestStartGame(); } },
            { id: 'daily', name: '竞速：今日赛道', tip: '每天一条，不进记录榜', go: function () { selectGameMode('race'); raceMapStart(10); } },
            { id: 'esc4', name: '合作密室第 4 关：隐藏小屋', tip: '拿着钥匙走到左边墙，墙会打开', go: function () { selectGameMode('escape'); escapeBegin(null, null, 4); } },
            { id: 'sumo', name: '推推乐：AI 性格', tip: '看 AI 有的冲、有的躲边上、有的捡道具', go: function () { selectGameMode('sumo'); nmBegin('sumo', [{ id: gState.id }], gState.id, 5, {}); } },
            { id: 'feed', name: '大厅：喂馋猫', tip: '捡小鱼干，拿去喂头上有小鱼干气泡的猫', go: function () { nav('screen-lobby'); } },
            { id: 'rubber', name: '大厅：摸猫往后走', tip: '按 V 摸猫，摸的时候往后走开', go: function () { nav('screen-lobby'); let R = SLEEPCAT.run; if (R && R.cats && R.cats[0] && typeof hub !== 'undefined' && hub) { let g = R.cats[0].g.position; hub.p.set(g.x + 8, g.y || 0, g.z + 8); } } },
            { id: 'bug0', name: '大厅西边：怪墙', tip: '跳到猫身上，猫会把你打进去，黑房子是走进去', go: function () { nav('screen-lobby'); bugJump(0); } },
            { id: 'bug1', name: '大厅西边：黑房子', tip: '黑房子没有门，跳到南边那只猫的北半边，被挠穿墙进去', go: function () { nav('screen-lobby'); bugJump(1); } },
            { id: 'bug2', name: '大厅西边：圆软垫', tip: '跳到猫身上，猫会把你打进去，黑房子是走进去', go: function () { nav('screen-lobby'); bugJump(2); } },
            { id: 'power', name: '大厅：发电机和灯泡', tip: '已经给身边的猫装好了，站近对着猫使劲连按右键，屏幕会慢慢变亮', go: function () { nav('screen-lobby'); setTimeout(function () { if (!hub || !SLEEPCAT.run) return; let c = SLEEPCAT.run.cats.filter(function (x) { return !x.bugTo && !x.portalCat && !x.heaven; })[0]; if (!c) return; c.rig = { gen: true, bulb: true }; catRigShow(c); hub.p.set(c.g.position.x + 4, 0, c.g.position.z + 5); }, 1500); } },
            { id: 'catsink', name: '大厅：陷进猫里掉出地图', tip: '拿着盾踩猫的头，陷下去掉进云下面的小房间，绿弹簧弹回来', go: function () { nav('screen-lobby'); setTimeout(function () { if (!hub) return; bugSecretGo('head'); }, 1500); } },
            { id: 'town', name: '猫盾小镇：阶段 0A 丑版', tip: '走、跑、跳、转视角，出生点旁边有一排跳台，最高楼顶上有只猫', go: function () { townEnter(); } },
            { id: 'proto', name: '打开测试页 proto/', tip: '还没做完的试玩放那里', go: function () { location.href = 'proto/'; } },
            { id: 'egg', name: '大厅：成就页彩蛋提示', tip: '没拿到的彩蛋有一句提示', go: function () { openAchievements('ach'); } }
        ];
        function jumpGo(id) {
            let j = JUMP_LIST.filter(function (x) { return x.id === id; })[0]; if (!j) return;
            try { document.getElementById('sys-modal').classList.add('hidden'); introQ.length = 0; introOpen = false; sysModalWait.length = 0; } catch (e) { }
            try { j.go(); } catch (e) { console.error(e); }
            try { blazeFlash(j.tip); } catch (e) { }
        }
        function jumpShowList() {
            showSysModal('测试跳转', '点一条直接过去。', JUMP_LIST.map(function (j) { return { label: j.name, onClick: function () { jumpGo(j.id); } }; }).concat([{ label: '关掉', color: '#888' }]));
        }
        (function () { if (typeof DEV_MODE !== 'undefined' && DEV_MODE) { let b = document.getElementById('lobby-jump-btn'); if (b) b.classList.remove('hidden'); } })();
        function jumpWanted() { try { return new URLSearchParams(location.search).get('t'); } catch (e) { return null; } }
        (function () {
            if (!jumpWanted()) return;
            let orig = proceedToLobby;
            proceedToLobby = function (pid) {
                orig(pid);
                let t = jumpWanted(); if (!t) return;
                setTimeout(function () { if (t === 'list') jumpShowList(); else jumpGo(t); }, 1200);
            };
        })();

        function bugJump(i) { setTimeout(function () { if (!hub || !SLEEPCAT.run) return; let n = BUGNOOKS[i], c = SLEEPCAT.run.cats.filter(function (x) { return x.bugTo === n || x.portalCat === n; })[0]; if (!c) { hub.p.set(n.x, 0, n.z + 22); return; } hub.p.set(c.g.position.x, 14, c.g.position.z - (c.portalCat ? 1.5 : 0)); hub.vy = -30; }, 1500); }
