// ── 鼠标左右键当操作键（作者 12-30）：用道具、互动、技能能点鼠标就别非要按键。键盘老按键全留着，设置里登记的按键照旧。
// 左键只有「按下和松开几乎没移动」才算点击；拖动照旧是转视角或瞄准。点在按钮、格子、弹窗、聊天框上不算。
// 竞速：左键用道具，右键用技能（原来 Q、E）。推推乐、爬塔：右键用道具（原来 Q），爬塔左键推（E，推推乐左键本来就是推）。
// 大厅：左键摸猫喂猫，附近没有猫就用手里的道具（原来 V、Z）；右键的拉伸和盾在 42-catpower.js。
// 没接的模式：寻宝、夜晚（左键已经是攻击和瞄准）、竞技、监狱、躲避球、松饼、合作密室，见 docs/mouse-actions.md。
const MOUSEACT = { down: null, moved: 0 };
function mouseActUiTarget(t) {
    return !!(t && t.closest && t.closest('button, .slot, .action-btn, #sys-modal, input, textarea, select, #chat-panel, #chat-toggle, #minimap-container, #largemap, #backpack-grid-box'));
}
function mouseActLeft() {
    if (typeof introHolds === 'function' && introHolds()) return;
    if (typeof race !== 'undefined' && race && !race.over) { touchBtn.item = true; return; }
    if (typeof nm !== 'undefined' && nm && !nm.over) { if (nm.mode === 'tower') touchBtn.nmAct = true; return; }
    if (typeof hub !== 'undefined' && hub && typeof SLEEPCAT !== 'undefined') {
        if (typeof sleepCatPetNear === 'function' && sleepCatPetNear()) return;
        if (typeof propUse === 'function') propUse();
    }
}
function mouseActRight() {
    if (typeof introHolds === 'function' && introHolds()) return false;
    if (typeof race !== 'undefined' && race && !race.over) { touchBtn.interact = true; return true; }
    if (typeof nm !== 'undefined' && nm && !nm.over) { touchBtn.item = true; return true; }
    return false;
}
(function () {
    window.addEventListener('mousedown', function (e) {
        if (e.button === 0) { MOUSEACT.down = mouseActUiTarget(e.target) ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; MOUSEACT.moved = 0; }
        else if (e.button === 2 && !mouseActUiTarget(e.target)) { if (mouseActRight() && e.preventDefault) e.preventDefault(); }
    });
    window.addEventListener('mousemove', function (e) { if (MOUSEACT.down) MOUSEACT.moved += Math.abs(e.movementX || 0) + Math.abs(e.movementY || 0); });
    window.addEventListener('mouseup', function (e) {
        if (e.button !== 0 || !MOUSEACT.down) return;
        let d = MOUSEACT.down; MOUSEACT.down = null;
        let far = Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6 || MOUSEACT.moved > 8;
        if (!far && performance.now() - d.t < 350) mouseActLeft();
    });
    window.addEventListener('contextmenu', function (e) {
        if (typeof race !== 'undefined' && race && !race.over || typeof nm !== 'undefined' && nm && !nm.over) e.preventDefault();
    });
})();
