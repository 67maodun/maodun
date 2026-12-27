/* 小游戏公用小库：全屏画布、循环、指针和键盘、开始和结束卡片。用法：Lite.run({title,text,start,update,draw,down,up}) */
var Lite=(function(){
var L={W:0,H:0,t:0,keys:{},p:{x:0,y:0,d:false},on:false,best:0,g:null};
var cv=document.createElement('canvas'),c=cv.getContext('2d');
document.body.style.cssText='margin:0;overflow:hidden;background:#11152b;touch-action:none;user-select:none;-webkit-user-select:none;font-family:system-ui,"PingFang SC","Noto Sans SC",sans-serif';
cv.style.cssText='position:fixed;left:0;top:0;width:100%;height:100%;display:block';document.body.appendChild(cv);
var card=document.createElement('div');card.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:rgba(20,26,56,.94);border:1px solid #34407a;border-radius:16px;padding:18px 22px;max-width:min(84vw,360px);text-align:center;color:#eef1fb;z-index:5;line-height:1.6';document.body.appendChild(card);
function size(){var r=cv.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1);L.W=r.width;L.H=r.height;cv.width=r.width*d;cv.height=r.height*d;c.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);size();
function pos(e){var r=cv.getBoundingClientRect();L.p.x=e.clientX-r.left;L.p.y=e.clientY-r.top}
cv.addEventListener('pointerdown',function(e){pos(e);L.p.d=true;if(L.on&&L.g.down)L.g.down(L.p.x,L.p.y)});
cv.addEventListener('pointermove',pos);
addEventListener('pointerup',function(){L.p.d=false;if(L.on&&L.g.up)L.g.up()});
addEventListener('keydown',function(e){if(e.key==='Escape'&&parent!==window){try{parent.dispatchEvent(new parent.KeyboardEvent('keydown',{key:'Escape',bubbles:true}))}catch(x){}return}L.keys[e.key.toLowerCase()]=1;if(L.on&&L.g.key)L.g.key(e.key.toLowerCase());if(e.key===' '||e.key.indexOf('Arrow')===0)e.preventDefault()});
addEventListener('keyup',function(e){L.keys[e.key.toLowerCase()]=0;if(L.on&&L.g.keyup)L.g.keyup(e.key.toLowerCase())});
L.show=function(h,btn){card.innerHTML=h+'<div style="margin-top:12px"><button id="lt-go" style="font:inherit;font-weight:700;border:0;border-radius:10px;padding:8px 22px;background:#ffc857;color:#2a1d00;cursor:pointer">'+btn+'</button></div>';card.style.display='block';document.getElementById('lt-go').onclick=function(){card.style.display='none';L.on=true;L.g.start()}};
L.end=function(score,msg){L.on=false;if(score>L.best)L.best=score;L.show('<div style="font-size:18px;font-weight:700;color:#ffc857">'+msg+'</div><div>得分 '+score+'　最好 '+L.best+'</div>','再来一次')};
L.rr=function(x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()};
L.txt=function(s,x,y,sz,col,al){c.font='700 '+sz+'px system-ui,"PingFang SC","Noto Sans SC",sans-serif';c.fillStyle=col||'#eef1fb';c.textAlign=al||'center';c.textBaseline='middle';c.fillText(s,x,y)};
L.cat=function(x,y,u,o){try{Maodun.draw(c,x,y,u,o)}catch(e){}};
L.c=c;
L.run=function(g){L.g=g;var last=performance.now();
 function f(n){var dt=Math.min(.05,(n-last)/1000);last=n;L.t+=dt;c.clearRect(0,0,L.W,L.H);if(L.on)g.update(dt);g.draw(c,L.W,L.H);requestAnimationFrame(f)}
 g.idle&&g.idle();L.show('<div style="font-size:20px;font-weight:700;color:#ffc857">'+g.title+'</div><div>'+g.text+'</div>','开始');requestAnimationFrame(f)};
return L})();
