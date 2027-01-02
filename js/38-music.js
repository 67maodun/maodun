        // ══ 背景音乐（作者 12-28：别像蚊子嗡嗡嗡，要多种乐器）══
        // 每个模式的背景乐都有四个声部：低音线、和弦垫、旋律、打击（底鼓、军鼓、踩镲、沙锤）。
        // 低音和旋律走不同的波形加低通滤波，每个音有自己的起音和衰减；旋律是在音阶上上下走的短句，每小节往和弦音上靠；没有一直不变的长音。
        // 每个风格一套调子、速度、和弦、鼓点，平静和紧张两套（追逃里有人追近了就切）照旧。
        // bgmSchedStep 只管往 ctx 里排一个十六分音符的所有声部，游戏里用 AudioContext、冒烟里用 OfflineAudioContext 渲染几十秒来数。
        // 作者 12-28：胆子小，所有音乐不恐怖：音阶全是五声（没有半音、没有三全音），和弦只有大三和小三，没有不协和的长音、低沉嗡鸣、尖高音、突然变大声、心跳、警报。紧张只靠节奏快、鼓点密、小调。
        // 换风格时先淡出再淡入，不会突然响。
        // 音量走 bgm.master（0.42 乘 audioVol('music')），BGM_ENABLED 开关照旧。
        const BGM_STYLES = {
            // 大厅、乐园、密室：慢，轻，C 大调五声
            // 四段共 32 小节，约一分半才回头：A 主题、A' 加钢琴琶音、B 走到 F 和 Dm 换色、A'' 收回来，B 段旋律换成木琴
            calm: { bpm: 88, sc: [0, 2, 4, 7, 9], root: 60, md: 0.32, ml: [3, 6], mw: 'triangle', bw: 'triangle', bq: 420, mq: 2200,
                prog: [[48, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]], [43, [0, 4, 7]], [48, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]], [43, [0, 4, 7]],
                       [48, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]], [43, [0, 4, 7]], [48, [0, 4, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]], [43, [0, 4, 7]],
                       [41, [0, 4, 7]], [43, [0, 4, 7]], [40, [0, 3, 7]], [45, [0, 3, 7]], [38, [0, 3, 7]], [43, [0, 4, 7]], [48, [0, 4, 7]], [48, [0, 4, 7]],
                       [41, [0, 4, 7]], [43, [0, 4, 7]], [40, [0, 3, 7]], [45, [0, 3, 7]], [38, [0, 3, 7]], [43, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]],
                bass: '1.....2.1.....3.', arp: '1.2.3.2.1.2.3.2.', marBars: [16, 24],
                k: 'o.......o.......', s: '................', h: '..............o.', sh: 'x.x.x.x.x.x.x.x.' },
            // 猫盾追逃没人追：A 小调，更暗更稀
            nightcalm: { bpm: 72, sc: [0, 3, 5, 7, 10], root: 57, md: 0.26, ml: [3, 7], mw: 'sine', bw: 'triangle', bq: 380, mq: 1800,
                prog: [[45, [0, 3, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]], [43, [0, 4, 7]]], bass: '1.......2.......',
                k: 'o...............', s: '................', h: '................', sh: '..x...x...x...x.' },
            // 猫盾追逃有人追近了：快，低音一直推，军鼓重
            tense: { bpm: 122, sc: [0, 3, 5, 7, 10], root: 57, md: 0.38, ml: [1, 2], mw: 'square', bw: 'sawtooth', bq: 560, mq: 1500,
                prog: [[45, [0, 3, 7]], [45, [0, 3, 7]], [41, [0, 4, 7]], [40, [0, 4, 7]]], bass: '1.11.1.21.11.1.2',
                k: 'x.......x.......', s: '........x.......', h: 'o.o.o.o.o.o.o.o.', sh: '' },
            // 猫盾寻宝：D 多利亚，中速探索
            hunt: { bpm: 100, sc: [0, 2, 5, 7, 9], root: 62, md: 0.4, ml: [2, 4], mw: 'triangle', bw: 'triangle', bq: 480, mq: 2000,
                prog: [[38, [0, 3, 7]], [36, [0, 4, 7]], [34, [0, 4, 7]], [36, [0, 4, 7]]], bass: '1..1..2.1..1..3.',
                k: 'x.......x.o.....', s: '........x.......', h: 'o.o.o.o.o.o.o.o.', sh: '' },
            // 竞速：快，D 大调往上冲
            race: { bpm: 150, sc: [0, 2, 4, 7, 9], root: 66, md: 0.5, ml: [1, 2], mw: 'square', bw: 'sawtooth', bq: 620, mq: 2600,
                prog: [[50, [0, 4, 7]], [45, [0, 4, 7]], [47, [0, 3, 7]], [43, [0, 4, 7]]], bass: '1.1.2.1.1.1.3.2.',
                k: 'x...x...x...x...', s: '....x.......x...', h: '..x...x...x...x.', sh: 'x.x.x.x.x.x.x.x.' },
            // 猫盾竞技：G 大调，四拍底鼓
            fight: { bpm: 136, sc: [0, 2, 4, 7, 9], root: 67, md: 0.48, ml: [1, 3], mw: 'square', bw: 'sawtooth', bq: 600, mq: 2400,
                prog: [[43, [0, 4, 7]], [40, [0, 3, 7]], [36, [0, 4, 7]], [38, [0, 4, 7]]], bass: '1..1..1.2..1..3.',
                k: 'x...x...x...x...', s: '....x.......x.x.', h: '..o...o...o...o.', sh: '' },
            // 监狱、躲避球、松饼、推推乐：C 混合利底亚，欢快
            party: { bpm: 112, sc: [0, 2, 4, 7, 9], root: 60, md: 0.44, ml: [1, 3], mw: 'triangle', bw: 'sawtooth', bq: 520, mq: 2300,
                prog: [[48, [0, 4, 7]], [46, [0, 4, 7]], [41, [0, 4, 7]], [48, [0, 4, 7]]], bass: '1..2..1.1..2..3.',
                k: 'x.....x.x.......', s: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', sh: '..x...x...x...x.' }
        };
        function bgmFreq(m) { return 440 * Math.pow(2, (m - 69) / 12); }
        function bgmRng(seed) { let a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
        function bgmNoise(ctx) {
            if (ctx.__noise) return ctx.__noise;
            let n = Math.floor(ctx.sampleRate * 1), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), r = bgmRng(7);
            for (let i = 0; i < n; i++) d[i] = r() * 2 - 1;
            return (ctx.__noise = b);
        }
        // 一整套共用的节点：低音、旋律、和弦垫各过一个低通，再进总音量
        function bgmBuild(ctx, vol) {
            let master = ctx.createGain(); master.gain.value = vol; master.connect(ctx.destination);
            let mk = function (f) { let l = ctx.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = f; l.connect(master); return l; };
            return { ctx: ctx, master: master, bassLP: mk(500), melLP: mk(2000), padLP: mk(900), S: { step: 0, deg: 3, style: '', rng: bgmRng(1234), melEnd: 0 } };
        }
        function bgmVoice(B, dest, type, f, t, len, peak, att, log, name) {
            let ctx = B.ctx, o = ctx.createOscillator(), g = ctx.createGain();
            o.type = type; o.frequency.setValueAtTime(f, t);
            g.gain.setValueAtTime(0.0001, t);
            g.gain.linearRampToValueAtTime(peak, t + att);
            g.gain.exponentialRampToValueAtTime(0.0005, t + len);
            o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.05);
            if (log) log.push({ t: t, v: name, f: f });
        }
        // 钢琴和木琴：一个音一下敲出来就衰减，不是一直拉长的电子音。钢琴是三角波加高八度正弦，拖得长；木琴是正弦加四倍频，很短
        function bgmPluck(B, kind, f, t, peak, log) {
            let ctx = B.ctx, piano = kind === 'piano', len = piano ? 1.3 : 0.4, dest = piano ? B.padLP : B.melLP;
            [[f, 'triangle', 1], [f * (piano ? 2 : 4), 'sine', piano ? 0.35 : 0.3]].forEach(function (x) {
                let o = ctx.createOscillator(), g = ctx.createGain(); o.type = x[1]; o.frequency.setValueAtTime(x[0], t);
                g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak * x[2], t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + len * (x[2] < 1 ? 0.6 : 1));
                o.connect(g); g.connect(dest); o.start(t); o.stop(t + len + 0.05);
            });
            if (log) log.push({ t: t, v: kind, f: f });
        }
        function bgmHit(B, t, kind, amp, log) {
            let ctx = B.ctx, g = ctx.createGain();
            if (kind === 'kick') {
                let o = ctx.createOscillator(); o.type = 'sine';
                o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.12);
                g.gain.setValueAtTime(0.17 * amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
                o.connect(g); g.connect(B.master); o.start(t); o.stop(t + 0.22);
            } else {
                let src = ctx.createBufferSource(), fl = ctx.createBiquadFilter();
                src.buffer = bgmNoise(ctx);
                // 军鼓：中频噪声，稍长；踩镲：高频噪声，很短，很轻；沙锤：中高频，软
                if (kind === 'snare') { fl.type = 'bandpass'; fl.frequency.value = 1900; fl.Q.value = 0.8; g.gain.setValueAtTime(0.09 * amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.14); }
                else if (kind === 'hat') { fl.type = 'highpass'; fl.frequency.value = 6500; g.gain.setValueAtTime(0.028 * amp, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.045); }
                else { fl.type = 'bandpass'; fl.frequency.value = 4200; fl.Q.value = 1.2; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03 * amp, t + 0.012); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09); }
                src.connect(fl); fl.connect(g); g.connect(B.master);
                src.start(t, (t * 0.37) % 0.7, 0.2);
            }
            if (log) log.push({ t: t, v: kind, f: 0 });
        }
        // 排一个十六分音符里所有声部。t 是这一步开始的时间
        function bgmSchedStep(B, id, t, log) {
            let st = BGM_STYLES[id], S = B.S, ctx = B.ctx;
            if (S.style !== id) { S.style = id; S.step = 0; S.melEnd = 0; S.deg = st.sc.length; }
            let sd = 60 / st.bpm / 4, k = S.step % 16, bar = Math.floor(S.step / 16), ch = st.prog[bar % st.prog.length], rng = S.rng;
            // 低音线
            let bc = st.bass.charAt(k);
            if (bc !== '.') {
                let m = ch[0] + (bc === '2' ? 7 : bc === '3' ? 12 : 0);
                B.bassLP.frequency.value = st.bq;
                bgmVoice(B, B.bassLP, st.bw, bgmFreq(m), t, sd * (bc === '1' ? 2.2 : 1.6), 0.085, 0.01, log, 'bass');
            }
            // 和弦垫：每小节头，三个音从轻到响，一个小节慢慢收
            if (k === 0) {
                ch[1].forEach(function (iv, i) {
                    bgmVoice(B, B.padLP, 'triangle', bgmFreq(ch[0] + 12 + iv + (i === 2 ? 0 : 0)), t + i * 0.012, sd * 15, 0.024, 0.35, log, 'pad');
                });
            }
            // 钢琴琶音：第二段起每个八分音符弹一个和弦音，第一遍主题里不弹，听着有层次
            if (st.arp && st.arp.charAt(k) !== '.' && bar % st.prog.length >= 8) {
                let ai = +st.arp.charAt(k) - 1; bgmPluck(B, 'piano', bgmFreq(ch[0] + 24 + ch[1][ai]), t, 0.03, log);
            }
            // 旋律：音阶上上下走，小节头往和弦音靠
            if (t >= S.melEnd - 1e-6) {
                let w = (k % 4 === 0 ? 1.7 : k % 2 === 0 ? 1 : 0.55) * st.md;
                if (rng() < w) {
                    let n = st.sc.length, lo = n - 1, hi = n * 2 + 1, steps = [-2, -1, -1, 0, 1, 1, 2];
                    S.deg += steps[Math.floor(rng() * steps.length)];
                    if (S.deg < lo) S.deg = lo + 1; if (S.deg > hi) S.deg = hi - 1;
                    let pitch = function (d) { return st.root + st.sc[((d % n) + n) % n] + 12 * Math.floor(d / n); };
                    if (k % 4 === 0) {   // 每拍头：找最近的和弦音，不让旋律跟和弦撞半音
                        for (let off of [0, 1, -1, 2, -2, 3, -3]) {
                            let d = S.deg + off, pc = ((pitch(d) - ch[0]) % 12 + 12) % 12;
                            if (ch[1].indexOf(pc) >= 0 && d >= lo && d <= hi) { S.deg = d; break; }
                        }
                    }
                    let len = st.ml[0] + Math.floor(rng() * (st.ml[1] - st.ml[0] + 1));
                    S.melEnd = t + sd * len - 1e-6;
                    B.melLP.frequency.value = st.mq;
                    if (st.marBars && bar % st.prog.length >= st.marBars[0] && bar % st.prog.length < st.marBars[1]) { bgmPluck(B, 'marimba', bgmFreq(pitch(S.deg) + 12), t, 0.06, log); if (log) log.push({ t: t, v: 'mel', f: bgmFreq(pitch(S.deg)) }); }
                    else bgmVoice(B, B.melLP, st.mw, bgmFreq(pitch(S.deg)), t, sd * len * 1.15, 0.05, 0.012, log, 'mel');
                }
            }
            // 打击
            if (st.k.charAt(k) !== '.') bgmHit(B, t, 'kick', st.k.charAt(k) === 'o' ? 0.55 : 1, log);
            if (st.s.charAt(k) !== '.') bgmHit(B, t, 'snare', 1, log);
            if (st.h.charAt(k) !== '.') bgmHit(B, t, 'hat', st.h.charAt(k) === 'o' ? 0.6 : 1, log);
            if (st.sh && st.sh.charAt(k) !== '.') bgmHit(B, t, 'shaker', 1, log);
            S.step++;
            return sd;
        }

        let bgmPlay = null;   // 游戏里正在响的 { B, next }
        function bgmStart() {
            if (!BGM_ENABLED || bgm) return;
            let AC = window.AudioContext || window.webkitAudioContext;
            if (!AC) return;
            let ctx;
            try { ctx = new AC(); } catch (e) { return; }
            let B = bgmBuild(ctx, 0.0001);
            B.S.rng = bgmRng((Math.random() * 1e9) | 0);
            bgm = { ctx: ctx, master: B.master, B: B, next: 0, style: '' };
            try { ctx.resume(); } catch (e) { }
            B.master.gain.linearRampToValueAtTime(0.42 * audioVol('music'), ctx.currentTime + 3);
        }
        function bgmStop() {
            if (!bgm) return;
            try { bgm.ctx.close(); } catch (e) { }
            bgm = null;
        }
        // 现在该放哪个风格
        function bgmStyleNow() {
            if (bgmFightMode()) return 'fight';
            if (bgmRaceMode()) return 'race';
            if (bgmHuntMode()) return 'hunt';
            if (night && !night.over) return bgmDanger() ? 'tense' : 'nightcalm';
            if (typeof nm !== 'undefined' && nm && !nm.over) return 'party';
            if (jail && !jail.over) return 'party';
            if (dodge && !dodge.over) return 'party';
            if (cake && !cake.over) return 'party';
            return 'calm';
        }
        // 每帧调一次：往前排 0.3 秒的音符，不用每帧新建别的东西
        function bgmTick() {
            if (!bgm) return;
            let ctx = bgm.ctx, now = ctx.currentTime;
            let id = bgmStyleNow();
            if (bgm.next < now - 0.4) bgm.next = now + 0.05;   // 页面卡过，别一口气补一堆音
            if (!bgm.style) { bgm.style = id; bgm.next = Math.max(bgm.next, now + 0.05); }
            else if (!bgm.fade && id !== bgm.style) {            // 换风格：旧的淡出，淡完再换新的淡入
                bgm.fade = { to: id, at: now + 0.6 };
                try { bgm.master.gain.cancelScheduledValues(now); bgm.master.gain.setTargetAtTime(0.0001, now, 0.15); } catch (e) { }
            } else if (bgm.fade) {
                bgm.fade.to = id;
                if (now >= bgm.fade.at) {
                    bgm.style = bgm.fade.to; bgm.fade = null; bgm.next = now + 0.05;
                    try { bgm.master.gain.cancelScheduledValues(now); bgm.master.gain.setTargetAtTime(0.42 * audioVol('music'), now, 0.6); } catch (e) { }
                }
            }
            let guard = 0;
            while (bgm.next < now + 0.3 && guard++ < 8) bgm.next += bgmSchedStep(bgm.B, bgm.style, bgm.next, null);
        }
