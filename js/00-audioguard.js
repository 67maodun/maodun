        // ══ 页面切到后台、切标签页、切应用、锁屏时，所有声音自动暂停，切回来接着放（作者 12-28）══
        // 做法：把 AudioContext 的构造换成会登记的版本，游戏里、猫盾工业里、小游戏的 iframe 里新建的都进同一张表；
        // 页面隐藏时把正在响的 suspend，并记下是我们暂停的；回来只 resume 这些，不新建、不开关音乐，所以不会开出两份，
        // 用户自己静音（音量设成 0）或关了音乐的，状态一点没变。联机语音走 audio 标签，通话不能断，不管。
        const AUDIO_CTXS = [];
        function audioGuardWin(win) {
            try {
                ['AudioContext', 'webkitAudioContext'].forEach(function (n) {
                    let O = win[n]; if (!O || O.__guard) return;
                    let G = class extends O { constructor(a) { super(a); AUDIO_CTXS.push(this); } };
                    G.__guard = true;
                    win[n] = G;
                });
            } catch (e) { }
        }
        function audioGuardSet(hidden) {
            for (let i = AUDIO_CTXS.length - 1; i >= 0; i--) {
                let c = AUDIO_CTXS[i];
                if (c.state === 'closed') { AUDIO_CTXS.splice(i, 1); continue; }
                try {
                    if (hidden) { if (c.state === 'running') { c.__susp = true; c.suspend(); } }
                    else if (c.__susp || c.state === 'interrupted') { c.__susp = false; c.resume(); }
                } catch (e) { }
            }
        }
        audioGuardWin(window);
        document.addEventListener('visibilitychange', function () { audioGuardSet(document.hidden); });
        window.addEventListener('pagehide', function () { audioGuardSet(true); });
        window.addEventListener('pageshow', function () { if (!document.hidden) audioGuardSet(false); });
        // 小游戏、对战放在 iframe 里（同域），它们自己建的 AudioContext 也要管
        (function () {
            let hook = function (fr) {
                if (!fr || fr.__ag) return; fr.__ag = true;
                let go = function () { try { if (fr.contentWindow) { audioGuardWin(fr.contentWindow); if (document.hidden) audioGuardSet(true); } } catch (e) { } };
                fr.addEventListener('load', go); go();
            };
            try {
                document.querySelectorAll('iframe').forEach(hook);
                new MutationObserver(function (ms) {
                    ms.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.nodeType === 1) { if (n.tagName === 'IFRAME') hook(n); else if (n.querySelectorAll) n.querySelectorAll('iframe').forEach(hook); } }); });
                }).observe(document.documentElement, { childList: true, subtree: true });
            } catch (e) { }
        })();
