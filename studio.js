'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];
const onClick = (q,f) => all(q).forEach(el=>{ el.onclick=()=>f(el); });
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
const W=1672,H=941, view=$('picture'), ctx=view.getContext('2d');
const artwork = new Image();
const sound=window.inkSound,tone=sound.tone;
let plates, page='home', band='visible', tool='paint', active=-1, diameter=36;
let zoom=1, left=0, top=0, split=.5, complete=0, noticeTimer;
const evidence = new Set();
const clues = [
 {name:'江上孤舟',x:382,y:665,focus:[451,636],need:'infrared',
  visible:'画面上只有一条载着船夫的小舟。右上方的浅色水面下，会不会还有早期的线条？',
  infrared:'右上方多出了一条空船的墨线。这里模拟了浅色覆盖层下的含碳底稿，画家在成画时可能舍去了它。',
  uv:'船旁没有明显的荧光反差。寻找被设色覆盖的含碳线条，哪种方法更合适？'},
 {name:'山间亭阁',x:1320,y:505,focus:[1313,483],need:'uv',
  visible:'细看亭阁右侧的朱柱。颜色相近的地方，用料也一定相同吗？',
  infrared:'屋顶左上方有另一道檐线，提示构图可能调整过。再检查右侧朱柱表面的材料差异。',
  uv:'右侧朱柱附近出现一块青色荧光。它提示这里的材料可能不同，旧补、颜料差异或污染都值得查证。先记录，不擦除。'},
 {name:'溪上石桥',x:886,y:742,focus:[1020,776],need:'visible',
  visible:'沿桥向右看，青绿山石上有一道浅色裂损和三处小缺口。与预存的完整模拟图核对后，这些位置才适合数字补配。',
  infrared:'红外图能突出一些墨线。要检查石桥右边山石的色层是否脱落，还应回到表面记录。',
  uv:'桥拱处的细碎荧光只提示材料差异。可补配的缺损在哪里？回到日常光线下检查桥右的山石。'}
];
const bands={
 visible:['可见光','观察画面的色彩、笔触与<br>表面痕迹。'],
 infrared:['红外','红外反射成像可显出部分被颜料覆盖的含碳线条。'],
 uv:['紫外','紫外光激发的可见荧光，有助于发现材料差异。']
};
function say(text) {
 clearTimeout(noticeTimer);
 $('message').textContent=text;
 $('message').classList.add('on');
 noticeTimer=setTimeout(()=>$('message').classList.remove('on'),2800);
}

// The overlay is the only editable object. The painting and recorded damage stay immutable.
const patch={x:1100,y:710,w:145,h:192};
const patchCanvas=()=>Object.assign(document.createElement('canvas'),{width:patch.w,height:patch.h});
const scar=patchCanvas(), remain=patchCanvas(), rctx=remain.getContext('2d',{willReadFrequently:true});
const undoStack=[];
let originalAlpha=0;
function alpha() {
 const bytes=rctx.getImageData(0,0,patch.w,patch.h).data;
 let sum=0;
 for(let i=3;i<bytes.length;i+=4)sum+=bytes[i];
 return sum;
}
let prepared;
function fetchPainting(){
 if(window.scrollPainting)return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='assets/scroll.js?v=216';script.async=true;
  script.onload=()=>{script.remove();window.scrollPainting?resolve():reject()};
  script.onerror=()=>{script.remove();reject()};
  document.head.append(script)
 })
}
function loadPainting(){
 if(!prepared)prepared=fetchPainting().then(async()=>{
  artwork.src=window.scrollPainting;
  await artwork.decode();
  const ready=await window.preparePlates(artwork);
  scar.getContext('2d').drawImage(ready.damage,-patch.x,-patch.y);
  ready.damage.close?.();delete ready.damage;
  rctx.drawImage(scar,0,0);
  originalAlpha=alpha();plates=ready;
  document.documentElement.dataset.renderer=plates.backend;
  return true
 }).catch(()=>{prepared=null;return false});
 return prepared
}
function openPainting(){
 if(plates){draw();return}
 const loader=$('loading'),label=loader.querySelector('span');
 loader.hidden=false;label.textContent='正在展开画卷…';$('retry').hidden=true;
 $('work').setAttribute('aria-busy','true');
 for(const el of all('.deck,#panel,.toolrow,#picture,#pins'))el.inert=true;
 loadPainting().then(ok=>{
  loader.hidden=ok;
  if(!ok){
   if(tourPending)endFilm(false);
   label.textContent='画卷未能载入，请检查网络或本地素材。';
   $('retry').hidden=false;return
  }
  $('work').removeAttribute('aria-busy');
  for(const el of all('.deck,#panel,.toolrow,#picture,#pins'))el.inert=false;
  draw();
  if(tourPending&&page==='study')startFilm()
 })
}
$('retry').onclick=openPainting;
$('begin').addEventListener('pointerenter',loadPainting,{once:true});
$('begin').addEventListener('focus',loadPainting,{once:true});
window.addEventListener('load',()=>{
 const net=navigator.connection;
 if(net?.saveData||/2g/.test(net?.effectiveType))return;
 setTimeout(()=>{
  if(document.hidden||page!=='home'||prepared)return;
  if(window.requestIdleCallback)window.requestIdleCallback(loadPainting,{timeout:2000});
  else loadPainting()
 },1100)
},{once:true});
function progress(){
 dirty=false;
 complete=clamp(1-alpha()/originalAlpha,0,1);
 const percent=complete>=.99999?100:Math.floor(complete*100);
 if(lastPercent===percent)return;lastPercent=percent;
 $('advance').textContent='完成修复 · '+percent+'%';
 $('ratio').textContent=percent+'%';$('bar').value=percent;
}
function pushUndo(){undoStack.push(rctx.getImageData(0,0,patch.w,patch.h));if(undoStack.length>60)undoStack.shift()}
function resetPatch(){
 rctx.clearRect(0,0,patch.w,patch.h);rctx.drawImage(scar,0,0);progress();draw()
}
// 同一帧的指针事件共享一次绘制。笔触、对照分隔线只重画可能变化的矩形。
let repaint=0,full=false,dirty=false,lastPercent=0;
function draw(patchOnly=false){
 if(!plates||page==='home')return;
 if(!patchOnly)full=true;
 if(!repaint)repaint=requestAnimationFrame(paintFrame)
}
function paintFrame(){
 repaint=0;
 if(page==='home')return;
 if(dirty)progress();
 ctx.setTransform(zoom,0,0,zoom,-left*zoom,-top*zoom);
 const base=plates[page==='study'&&!scopeOn?band:'visible'];
 if(full)ctx.drawImage(base,0,0,W,H);
 else ctx.drawImage(base,patch.x,patch.y,patch.w,patch.h,patch.x,patch.y,patch.w,patch.h);
 const overlay=(img)=>ctx.drawImage(img,patch.x,patch.y);
 if(page==='study')overlay(scar);
 else if(tool==='compare'){
  const boundary=left+W*split/zoom;
  ctx.save();ctx.beginPath();ctx.rect(0,0,boundary,H);ctx.clip();overlay(scar);ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(boundary,0,W,H);ctx.clip();overlay(remain);ctx.restore()
 }else overlay(remain);
 if(!full)return;
 full=false;
 const scale=Math.round(zoom*100)+'%';
 if($('scale').value!==scale)$('scale').value=scale;
 $('pins').hidden=page!=='study'||active!==-1||film>=0;
 $('compare').hidden=page!=='repair'||tool!=='compare';
 const cursor=page==='repair'||scopeOn?'paint':zoom>1?'pan':'zoom';
 if(view.dataset.cursor!==cursor)view.dataset.cursor=cursor;
 if(!$('pins').hidden)for(const p of $('pins').children){
  const spot=clues[+p.dataset.spot],x=(spot.x-left)*zoom/W,y=(spot.y-top)*zoom/H;
  p.hidden=x<0||x>1||y<0||y>1;
  p.style.left=x*100+'%';p.style.top=y*100+'%'
 }
 if(scopeOn)drawScope()
}
const reduced=matchMedia('(prefers-reduced-motion:reduce)');
let glide=0,goal;
function stopGlide(){
 cancelAnimationFrame(glide);glide=0;goal=null
}
function frame(z,x=W/2,y=H/2,fx=.5,fy=.5,duration=0){
 curtain?.remove();stopGlide();z=clamp(z,1,5);
 const a=clamp(x-W*fx/z,0,W-W/z),b=clamp(y-H*fy/z,0,H-H/z);
 if(!duration||reduced.matches){zoom=z;left=a;top=b;draw();return}
 goal={z,a,b};
 const z0=zoom,x0=left*zoom,y0=top*zoom,start=performance.now();
 function step(now){
  const t=clamp((now-start)/duration,0,1),u=t*t*(3-2*t);
  zoom=z0+(z-z0)*u;
  left=(x0+(a*z-x0)*u)/zoom;top=(y0+(b*z-y0)*u)/zoom;
  if(t<1){glide=requestAnimationFrame(step)}else{goal=null;glide=0}
  draw()
 }
 glide=requestAnimationFrame(step)
}
function homeFrame(){frame(1,W/2,H/2,.5,.5,350)}
function changeZoom(factor,u=.5,v=.5,duration=200){
 const {z,a,b}=goal||{z:zoom,a:left,b:top};
 frame(z*factor,a+u*W/z,b+v*H/z,u,v,duration)
}

// 镜外保留可见光，镜内使用同一坐标的检测图，只取窗口中的一个小方块。
const scope=$('scope'),lens=scope.querySelector('canvas').getContext('2d');
let scopeOn=false,sx=.316,sy=.66,lensRAF=0;
function drawScope(){
 lensRAF=0;
 if(!scopeOn||!plates)return;
 const w=clamp(295*zoom,window.innerWidth<=600?486:295,520);
 const size=w/zoom,x=left+W*sx/zoom-size/2,y=top+H*sy/zoom-size/2;
 scope.style.width=(w/W*100)+'%';
 scope.style.transform='translate3d('+(sx*W/w*100-50)+'%,'+(sy*H/w*100-50)+'%,0)';
 const k=512/size;
 lens.setTransform(k,0,0,k,-x*k,-y*k);
 lens.drawImage(plates[band],0,0);
 lens.drawImage(scar,patch.x,patch.y)
}
function aim(u,v){
 sx=clamp(u,0,1);sy=clamp(v,0,1);
 if(!lensRAF)lensRAF=requestAnimationFrame(drawScope)
}
function toggleScope(on,reset=true){
 scopeOn=on;scope.hidden=!on;
 $('loupe').setAttribute('aria-pressed',String(on));
 if(on){
  if(active>=0)closeClue();
  if(band==='visible')setBand('infrared');
  if(reset)aim((band==='uv'?1375:528)/W,(band==='uv'?522:621)/H);
  homeFrame();
  scope.querySelector('span').textContent=bands[band][0]+' · 探照镜'
 }
 updateHint();draw()
}
$('loupe').onclick=()=>{
 if(scopeOn){toggleScope(false);setBand('visible')}
 else toggleScope(true)
};
function updateHint(){
 $('hint').textContent=page==='repair'?'只补有据可查的缺损，随时可撤销。':scopeOn?'移动光镜，比较镜内与镜外。':evidence.size===3?'证据已集齐，试着判断哪些痕迹可以补配。':['点画中圆点，寻找孤舟旁的秘密。','亭阁的屋檐与朱柱各藏着一处线索。','沿石桥向右找，山石上少了什么？'][clues.findIndex((_,i)=>!evidence.has(i))];
}
function closeClue(){active=-1;$('clue').hidden=true;draw()}
// 直接切换光源时，旧图沿金线退出，便于看清线条从哪个位置浮现。
let curtain;
function sweep(){
 curtain?.remove();
 const cover=document.createElement('div');
 cover.className='sweep';
 const snapshot=document.createElement('canvas');
 snapshot.width=W;snapshot.height=H;
 snapshot.getContext('2d').drawImage(view,0,0);
 cover.append(snapshot);view.after(cover);curtain=cover;
 const timing={duration:510,easing:'cubic-bezier(.32,0,.25,1)'};
 snapshot.animate([{transform:'translateX(0)'},{transform:'translateX(-100%)'}],timing);
 const run=cover.animate([{transform:'translateX(0)'},{transform:'translateX(100%)'}],timing);
 run.onfinish=()=>{cover.remove();if(curtain===cover)curtain=null}
}
function setBand(b){
 if(scopeOn&&b==='visible')toggleScope(false);
 const changed=band!==b;
 band=b;
 if(scopeOn){
  scope.querySelector('span').textContent=bands[b][0]+' · 探照镜';
  if(changed&&zoom===1)aim((b==='uv'?1375:528)/W,(b==='uv'?522:621)/H)
 }
 sound.scene(b);
 if(changed&&plates&&!reduced.matches&&!scopeOn&&!glide){
  if(film<0&&page==='study')sweep();
  else view.animate([{opacity:.68},{opacity:1}],{duration:260,easing:'ease-out'})
 }
 for(const el of all('[data-band]')) el.setAttribute('aria-pressed',String(el.dataset.band===b));
 $('bandText').innerHTML=bands[b][1];
 if(active>=0)showClue(active,false);
 draw()
}
function showClue(i,focus=true){
 if(scopeOn)toggleScope(false);
 active=i;
 if(focus)sound.scene(['boat','pavilion','bridge'][i]);
 const entry=clues[i],box=$('clue'),match=entry.need===band;
 box.hidden=false;box.classList.toggle('right',i===0);
 box.querySelector('h3').textContent=entry.name+' · '+bands[band][0];
 box.querySelector('p').textContent=entry[band];
 $('record').textContent=!match?'切换至'+bands[entry.need][0]:evidence.has(i)?'已记录，返回全图':'记下这条线索';
 if(focus)frame(i===2?1.82:2.45,...entry.focus,i===0?.31:.68,.5,470);
 else draw()
}
function updateRecords(){
 updateHint();
 $('count').value=evidence.size+' / 3';
 document.body.classList.toggle('allFound',evidence.size===3);
 for(const el of all('[data-spot]')){
  const has=evidence.has(+el.dataset.spot);
  el.classList.toggle('done',has);
  el.setAttribute('aria-label',clues[+el.dataset.spot].name+(has?'，已记录':'，待探查'))
 }
}
$('record').onclick=()=>{
 if(active<0)return;
 const need=clues[active].need;
 if(need!==band){setBand(need);tone(405);return}
 const fresh=!evidence.has(active);
 evidence.add(active);updateRecords();closeClue();homeFrame();
 if(fresh){tone(565);say(evidence.size===3?'三条线索已集齐。现在尝试修复山石。':'已记入探查记录，请继续寻找下一处线索。')}
};
onClick('[data-spot]',el=>{showClue(+el.dataset.spot);tone(320)});
onClick('[data-band]',el=>{setBand(el.dataset.band);tone(370)});
$('clue').querySelector('.cross').onclick=()=>{closeClue();homeFrame()};
$('more').onclick=()=>{if((goal?.z??zoom)>=5)return say('已放大至 500%');changeZoom(1.4)};
$('less').onclick=()=>{if((goal?.z??zoom)<=1)return say('已显示完整画面');changeZoom(1/1.4)};
$('fit').onclick=()=>{closeClue();homeFrame()};
function setTool(t){
 tool=t; $('pointer').hidden=true;
 for(const b of all('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===t));
 $('instruction').innerHTML=t==='paint'?'沿石桥右侧的缺损轻涂，<br>保留画中原有的笔墨。':t==='erase'?'轻涂已补色的区域，撤去补配。原画不会被擦掉。':'左右拖动分隔线，比较原有缺损与当前副本。';
 if(t==='compare'){split=.5;$('compare').style.setProperty('--split','50%');$('compare').querySelector('input').value=50}
 draw()
}
onClick('[data-tool]',b=>setTool(b.dataset.tool));
$('compare').querySelector('input').oninput=e=>{
 split=Number(e.target.value)/100;
 $('compare').style.setProperty('--split',e.target.value+'%');draw(true)
};
$('diameter').oninput=e=>{
 diameter=Number(e.target.value);e.target.nextElementSibling.value=diameter+' px'
};
$('undo').onclick=()=>{
 if(!undoStack.length)return say('暂时没有可撤销的笔触。');
 rctx.putImageData(undoStack.pop(),0,0);progress();draw()
};
$('reset').onclick=()=>{
 if(!complete)return say('当前仍是未补色的画面。');
 pushUndo();resetPatch();say('已恢复初始缺损，仍可撤销。')
};

const pointers=new Map();
let gesture=null,space=false;
function uv(e){
 const b=view.getBoundingClientRect();
 return [(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]
}
function point(e){const [x,y]=uv(e);return [left+x*W/zoom,top+y*H/zoom]}
function brushCursor(e){
 const ring=$('pointer');
 ring.hidden=page!=='repair'||tool==='compare'||space||e.pointerType==='touch'||gesture?.kind==='pan';
 if(ring.hidden)return;
 const [u,v]=uv(e);
 ring.style.cssText='left:'+u*100+'%;top:'+v*100+'%;width:'+diameter*zoom/W*100+'%;aspect-ratio:1';
}
function stroke(a,b){
 const [x,y]=a,[u,v]=b,r=diameter/2;
 if(Math.max(x,u)<patch.x-r||Math.min(x,u)>patch.x+patch.w+r||
    Math.max(y,v)<patch.y-r||Math.min(y,v)>patch.y+patch.h+r)return;
 if(!gesture.saved){pushUndo();gesture.saved=true}
 rctx.save();rctx.translate(-patch.x,-patch.y);
 rctx.globalCompositeOperation='destination-out';
 rctx.lineWidth=diameter;rctx.lineCap='round';rctx.beginPath();rctx.moveTo(x,y);rctx.lineTo(u+.001,v);rctx.stroke();rctx.restore();
 if(tool==='erase'){
  rctx.save();rctx.translate(-patch.x,-patch.y);rctx.beginPath();
  rctx.arc(x,y,r,0,Math.PI*2);rctx.moveTo(u+r,v);rctx.arc(u,v,r,0,Math.PI*2);
  const d=Math.atan2(v-y,u-x),dx=-Math.sin(d)*r,dy=Math.cos(d)*r;
  rctx.moveTo(x-dx,y-dy);rctx.lineTo(u-dx,v-dy);rctx.lineTo(u+dx,v+dy);rctx.lineTo(x+dx,y+dy);rctx.closePath();rctx.clip();
  rctx.clearRect(patch.x,patch.y,patch.w,patch.h);
  rctx.drawImage(scar,patch.x,patch.y);rctx.restore()
 }
 dirty=true;draw(true);sound.brush(Math.hypot(x-u,y-v))
}
function pinchInfo(){
 const [a,b]=[...pointers.values()];
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot((a[0]-b[0])*W,(a[1]-b[1])*H)]
}
view.onpointerdown=e=>{
 if(!plates||film>=0||(e.button!==0&&e.button!==1))return;
 stopGlide();
 const [u,v]=uv(e);view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[u,v]);
 if(pointers.size>1){
  if(gesture?.saved&&gesture.kind==='pen'&&!gesture.moved)$('undo').click();
  const [a,b,dist]=pinchInfo();gesture={kind:'pinch',x:left+a*W/zoom,y:top+b*H/zoom,dist:Math.max(1,dist),z:zoom};return
 }
 if(scopeOn&&!space&&e.button===0){gesture={kind:'scope'};aim(u,v);return}
 if(page==='study'||space||e.button===1){
  gesture={kind:'pan',u,v,x:left,y:top,moved:false};view.dataset.cursor='pan';return
 }
 gesture={kind:'pen',pos:point(e),before:complete};stroke(gesture.pos,gesture.pos)
};
view.onpointermove=e=>{
 if(scopeOn&&!space&&gesture?.kind!=='pinch')aim(...uv(e));
 if(page==='repair')brushCursor(e);
 if(!pointers.has(e.pointerId)||!gesture)return;
 const [u,v]=uv(e);pointers.set(e.pointerId,[u,v]);
 const g=gesture;
 if(g.kind==='pinch'&&pointers.size>=2){
  const [a,b,dist]=pinchInfo();frame(g.z*dist/g.dist,g.x,g.y,a,b)
 }else if(g.kind==='pan'){
  if(Math.abs(u-g.u)+Math.abs(v-g.v)>.006)g.moved=true;
  if(g.moved)frame(zoom,g.x+(g.u-u)*W/zoom,g.y+(g.v-v)*H/zoom,0,0)
 }else if(g.kind==='pen'){
  const p=point(e);g.moved=true;stroke(g.pos,p);g.pos=p
 }
};
function release(e){
 const g=gesture;
 pointers.delete(e.pointerId);
 if(!g)return;
 if(g.kind==='pinch'&&pointers.size)return;
 if(dirty)progress();
 if(e.type!=='pointercancel'){
  if(g.kind==='pan'&&!g.moved&&page==='study'&&!space){
   if(active!==-1){closeClue();homeFrame()}
   else if(zoom===1)frame(2,...point(e),.5,.5,350);else homeFrame()
  }
  if(g.kind==='pen'){
   if(g.saved&&g.before===complete)undoStack.pop();
   if(g.before===complete&&tool==='paint'&&complete<.99)say('笔刷只在右下方的裂纹和浅色缺口内生效。');
   if(g.before<.99999&&complete>=.99999){tone(655);say('缺损已补配。切换“对照”检查修改范围。')}
  }
 }
 gesture=null
}
view.onpointerup=release;view.onpointercancel=release;
view.onpointerleave=()=>{$('pointer').hidden=true};
view.addEventListener('wheel',e=>{
 if(e.ctrlKey||film>=0)return;
 e.preventDefault();changeZoom(Math.exp(-clamp(e.deltaY,-160,160)*.0025),...uv(e),0)
},{passive:false});

const modal=$('modal'),body=$('modalBody');
function popup(title,text,choices=[],sub='丹青探微'){
 body.replaceChildren();
 const block=(tag,content,cls='')=>{
  const e=document.createElement(tag);e.className=cls;e.textContent=content;body.append(e);return e
 };
 block('div',sub,'chapter');
 block('h2',title).id='modalTitle';
 block('p',text);
 const row=block('div','','choices');
 choices.forEach(([label,fn,secondary])=>{
  const b=document.createElement('button');b.className=secondary?'ghost':'jade small';b.textContent=label;
  b.onclick=()=>{modal.close();fn?.()};row.append(b)
 });
 modal.showModal();modal.scrollTop=0;return row
}
$('notes').onclick=()=>{
 body.replaceChildren($('notebook').content.cloneNode(true));modal.showModal();modal.scrollTop=0;setupCases()
};
modal.querySelector('button').onclick=()=>modal.close();
modal.onclick=e=>{
 const b=modal.getBoundingClientRect();
 if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close()
};
function goto(p){
 if(p===page)return;
 if(p==='repair'&&evidence.size<3){
  const n=clues.findIndex((_,i)=>!evidence.has(i));
  popup('先把依据找齐','还有 '+(3-evidence.size)+' 处线索待查。用画上的圆点查看「'+clues[n].name+'」，比较不同光线下的细节。',[
   ['查看下一处',()=>{navigate('study');showClue(n)}],
   ['先体验修复',()=>navigate('repair'),true]
  ]);return
 }
 navigate(p)
}
function navigate(p){
 location.hash=p;renderPage(p)
}
function renderPage(p){
 if(!['study','repair','home'].includes(p))p='home';
 if(modal.open)modal.close();
 if(film>=0||tourPending)endFilm(false);
 stopGlide();
 if(scopeOn)toggleScope(false);
 if(p==='home'&&immersed)setImmersive(false);
 curtain?.remove();band='visible';
 page=p;document.body.dataset.page=page;
 $('advance').textContent=p==='repair'?'完成修复 · '+$('ratio').value:'进入数字修复';
 sound.scene(page);updateHint();
 for(const id of ['home','study','repair'])$(id).hidden=id!==p;
 $('work').hidden=p==='home';
 for(const el of all('nav button')){
  if(el.dataset.go===p)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')
 }
 $('message').classList.remove('on');
 active=-1;$('clue').hidden=true;$('pointer').hidden=true;gesture=null;pointers.clear();
 zoom=1;left=top=0;
 if(page==='study')setBand('visible');
 if(page==='repair')setTool('paint');
 window.scrollTo(0,0);tone(p==='study'?392:p==='home'?294:523);
 if(page!=='home')openPainting()
}
onClick('[data-go]',el=>goto(el.dataset.go));
window.addEventListener('hashchange',()=>{if(location.hash.slice(1)!==page)renderPage(location.hash.slice(1))});
function focusPatch(){
 setTool('paint');frame(3.5,1168,802,.5,.5,440);say('只在裂纹和三个浅色缺口内轻涂。')
}
function finish(){
 if(complete<.99999){
  const choices=[['放大缺损',focusPatch],['继续手动补色',null,true]];
  if(complete>0)choices.push(['按参照补齐剩余',()=>{
   pushUndo();rctx.clearRect(0,0,patch.w,patch.h);progress();frame(1);setTool('compare');say('参照补配已完成，可拖动对比。完成后再作最后的判断。')
  },true]);
  popup('还有缺损未补配','已覆盖 '+$('ratio').value+' 的预设缺损。沿桥右山石上的浅色裂纹与三处斑点涂抹。完整模拟图是这次补配的依据。',choices,'核对修复范围');
  return
 }
 if(evidence.size<3){
  const n=clues.findIndex((_,i)=>!evidence.has(i));
  popup('再核对一次证据','补色已经完成。请回到画中查完三处痕迹，再决定哪些笔墨应当保留。走访画面不会丢失已补的颜色。',[
   ['查验'+clues[n].name,()=>{navigate('study');showClue(n)}],['查看对照',()=>setTool('compare'),true]
  ]);return
 }
 const row=popup('第二只船，要补回去吗？','红外反射示意图里，孤舟的右上方还藏着另一只空船。该让它出现在修复后的画面上吗？',[
  ['保留孤舟，记录底稿',summary],
  ['把另一只船也补回去',()=>popup('底稿也可能是舍弃的构思','这道墨线可能来自早期构思。成画中看不到它，也没有对应的缺口。把底稿画上去会改变原来的构图。',[['重新判断',finish],['重看底稿',()=>{navigate('study');setBand('infrared');showClue(0)},true]]),true]
 ],'最后的取舍');
 const strip=document.createElement('canvas');strip.width=860;strip.height=210;strip.setAttribute('aria-label','可见光下的一艘船与红外下多出的小舟底稿');
 const c=strip.getContext('2d');
 [plates.visible,plates.infrared].forEach((img,i)=>c.drawImage(img,295,569,340,167,i*432,0,428,210));
 body.insertBefore(strip,row)
}
$('finish').onclick=finish;
function summary(){
 sound.scene('complete');tone(660);
 popup('补好缺损，留下孤舟','你保留了画家最后画下的一只船，把另一只留在了探查记录里。对材料不同的朱柱不作猜测，只补配有完整图可核对的山石缺损。',[
  ['保存修复记录',()=>{saveRecord();say('已生成修复记录图，包含光谱对照与补配范围。')}],
  ['查看前后对照',()=>{frame(1);setTool('compare')},true],
  ['重新探画',()=>{evidence.clear();studied.clear();$('judge').querySelector('span').textContent='对照研判';updateRecords();undoStack.length=0;resetPatch();navigate('home')},true]
 ],'探查记录  3 / 3　·　数字副本修复完成')
}
function saveRecord(){
 const sheet=document.createElement('canvas');sheet.width=3840;sheet.height=2160;
 const c=sheet.getContext('2d');c.fillStyle='#f7ecd9';c.fillRect(0,0,3840,2160);
 function line(t,x,y,size,color='#2d291f'){
  c.fillStyle=color;c.font=size+'px "STZhongsong","Songti SC",SimSun,serif';c.fillText(t,x,y)
 }
 line('画里还有一幅画',138,182,106,'#164a39');line('《溪山访隐图》   探查与数字修复记录',2485,166,60);
 c.strokeStyle='#996e37';c.lineWidth=3;c.strokeRect(110,243,3620,1680);
 const crop=(image,x,y,w,h,dx,dy,dw,dh)=>c.drawImage(image,x,y,w,h,dx,dy,dw,dh);
 const restored=Object.assign(document.createElement('canvas'),{width:W,height:H});
 const rc=restored.getContext('2d');rc.drawImage(artwork,0,0);rc.drawImage(remain,patch.x,patch.y);
 crop(restored,0,0,W,H,160,298,2380,1340);
 line('一舟入画，一舟留在底稿。',173,1755,65,'#8d361f');
 line('只补配有参照的缺损。旧补疑点和创作改动，分别留在查验记录中。',173,1850,51);
 const original=Object.assign(document.createElement('canvas'),{width:W,height:H});
 const oc=original.getContext('2d');oc.drawImage(artwork,0,0);oc.drawImage(scar,patch.x,patch.y);
 crop(plates.infrared,285,555,365,143,2630,298,1045,410);
 line('红外反射　·　水面下的第二只船',2630,782,51);
 crop(plates.uv,1150,401,453,174,2630,844,1045,401);
 line('紫外诱导荧光　·　亭柱材料差异',2630,1314,51);
 [original,restored].forEach((img,i)=>crop(img,1042,701,259,208,2630+i*532,1373,513,412));
 line('可见光　·　补配前',2630,1850,46);line('数字副本　·　补配后',3160,1850,46);
 line('丹青探微    /    教学模拟画作与成像示意    ·    AI 辅助绘制    ·    非馆藏实测数据',132,2055,46,'#625038');
 sheet.toBlob(blob=>{
  if(!blob)return say('保存失败，请重新尝试。');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='溪山访隐图-数字修复记录.png';
  a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
}
document.addEventListener('keydown',e=>{
 if(modal.open)return;
 if(film>=0){
  if(e.key==='Escape')endFilm(true);
  else if(e.key==='ArrowRight')cue(film+1);
  else if(e.key==='ArrowLeft')cue(film-1);
  else if(e.code==='Space'){e.preventDefault();pauseShot()}
  return
 }
 if(e.key==='Escape'&&immersed){if(tourPending)endFilm(false);setImmersive(false);return}
 if(e.key==='Escape'&&scopeOn){toggleScope(false);setBand('visible');return}
 if(e.key==='Escape'&&active!==-1){closeClue();homeFrame();return}
 if(page==='home'||!plates)return;
 if(!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.target.matches('input')){
  if(e.key.toLowerCase()==='f')setImmersive(!immersed);
  if(page==='study'){
   if(e.key.toLowerCase()==='l')$('loupe').click();
   if(['1','2','3'].includes(e.key))setBand(['visible','infrared','uv'][+e.key-1])
  }
 }
 if(e.code==='Space'&&view.matches(':hover')){space=true;e.preventDefault();return} if(e.target.matches('button,input,a'))return;
 if(e.code==='Space'){space=true;e.preventDefault()}
 if(e.ctrlKey&&e.key.toLowerCase()==='z'&&page==='repair'){e.preventDefault();$('undo').click()}
 if(e.key==='+'||e.key==='=')changeZoom(1.4);
 if(e.key==='-')changeZoom(1/1.4);
 if(e.key.startsWith('Arrow')){
  e.preventDefault();
  frame(zoom,left+(e.key==='ArrowLeft'?-90:e.key==='ArrowRight'?90:0)/zoom,top+(e.key==='ArrowUp'?-80:e.key==='ArrowDown'?80:0)/zoom,0,0)
 }
});
document.addEventListener('keyup',e=>{if(e.code==='Space')space=false});
window.addEventListener('blur',()=>{space=false});

let immersed=false,film=-1,tourPending=false,timer,paused=false,elapsed=0,started=0;
let priorImmersion=false,priorSound=false,audioTouched=false;
function setImmersive(on){
 immersed=on;
 document.body.classList.toggle('immersed',on);
 $('immersive').setAttribute('aria-pressed',String(on));
 $('immersive').querySelector('span').textContent=on?'退出沉浸':'沉浸观画';
 if(on&&!document.fullscreenElement&&document.fullscreenEnabled){
  document.documentElement.requestFullscreen().catch(()=>{})
 }else if(!on&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});
 if(scopeOn)drawScope()
}
$('immersive').onclick=()=>setImmersive(!immersed);
document.addEventListener('fullscreenchange',()=>{
 if(!document.fullscreenElement&&immersed){
  if(film>=0||tourPending)endFilm(true);
  setImmersive(false)
 }
});
$('advance').onclick=()=>page==='repair'?finish():goto('repair');
$('locate').onclick=focusPatch;
const sounding=()=>$('sound').getAttribute('aria-pressed')==='true';
async function toggleAudio(){
 try{
  const on=await sound.toggle();
  $('sound').setAttribute('aria-pressed',String(on));$('sound').title=on?'关闭环境声':'打开环境声';
  $('sound').querySelector('span').textContent=on?'声音开':'声音';
  $('tourAudio').textContent=on?'静音':'开启声音'
 }catch{say('当前浏览器无法启用环境声。')}
}
$('sound').onclick=toggleAudio;
$('tourAudio').onclick=()=>{audioTouched=true;toggleAudio()};

const scenes=[
 ['可见光 · 一江空阔','先数数江上有几条船。再看船夫右上方，那片水面真的空着吗？','visible','boat',1.52,461,651],
 ['红外反射 · 水面浮舟','空篷下多出一道船舷。部分颜料让近红外光通过，吸收近红外光的含碳线条就可能显出暗影。','infrared','boat',3.15,470,639],
 ['红外反射 · 两重飞檐','目光移到山腰。亭顶左上方还有一重翘檐，像是画家曾试过另一个位置。','infrared','pavilion',2.75,1293,442],
 ['紫外诱导荧光 · 柱上微光','右边的朱柱泛起青光。不同材料受紫外光激发，发出的可见光可能不同。先标记，再查修复档案。','uv','pavilion',3.45,1340,512],
 ['可见光 · 桥边寻痕','回到日常光线。沿桥往右，青绿山石上有一道裂损和三个缺口。完整教学底图能帮你核对它们。','visible','bridge',3.05,1124,799],
 ['数字修复 · 一笔之问','缺口有参照，可以在副本上补配。那么，曾经画在底稿里的第二只船，也该回到江上吗？','visible','study',1,836,470]
];
const shotTime=10000;
function beginTour(){
 priorImmersion=immersed;priorSound=sounding();audioTouched=false;
 if(page!=='study')navigate('study');
 if(scopeOn)toggleScope(false);
 closeClue();tourPending=true;setImmersive(true);
 if(!priorSound)toggleAudio();
 if(plates)startFilm();
 else openPainting()
}
function startFilm(){
 tourPending=false;
 document.body.classList.add('playing');
 $('cinema').hidden=false;
 cue(0)
}
function scheduleShot(){
 started=performance.now();
 $('playback').textContent='暂停';paused=false;
 const track=$('cinema').querySelector('.track i');
 track.style.transition='none';
 track.style.width=(film+elapsed/shotTime)*100/scenes.length+'%';
 track.offsetWidth;
 track.style.transition='width '+(shotTime-elapsed)+'ms linear';
 track.style.width=(film+1)*100/scenes.length+'%';
 timer=setTimeout(()=>cue(film+1),shotTime-elapsed)
}
function cue(index){
 clearTimeout(timer);
 if(index>=scenes.length){endFilm(true);return}
 for(const a of view.getAnimations())a.cancel();
 film=Math.max(0,index);elapsed=0;
 const [name,text,b,scene]=scenes[film];
 const cap=$('caption');
 cap.querySelector('h3').textContent='0'+(film+1)+' / 06　'+name;
 cap.querySelector('p').textContent=text;
 $('prev').disabled=film===0;
 if(!reduced.matches)cap.animate([{opacity:.25,transform:'translateY(7px)'},{opacity:1,transform:'none'}],{duration:450});
 setBand(b);sound.scene(scene);tone([294,392,440,523,392,294][film]);
 composeScene(film===2?2000:1450);
 scheduleShot()
}
// 窄屏按本幕观察点取景。画布保留原宽高比，由外框裁切。
function composeScene(duration){
 const [, , , ,z,x,y]=scenes[film];
 const upright=innerHeight>innerWidth;
 const scale=upright?[1.05,1.48,1.65,2.24,1.55,1][film]:z;
 const targetX=upright&&film===5?455:x;
 const width=$('viewport').clientWidth,height=$('viewport').clientHeight;
 const rendered=height*W/H;
 const anchor=clamp(targetX*scale-W/2,0,W*(scale-1));
 const u=(targetX*scale-anchor)/W;
 const position=rendered>width?clamp((u*rendered-width/2)/(rendered-width),0,1):.5;
 view.style.objectPosition=position*100+'% 50%';
 frame(scale,targetX,y,.5,.5,duration)
}
window.addEventListener('resize',()=>{
 if(film>=0&&!paused)composeScene(0);
 else if(scopeOn)drawScope()
});
function pauseShot(){
 if(film<0)return;
 if(paused){
  for(const a of view.getAnimations())if(a.playState==='paused')a.play();
  composeScene(Math.max(0,(film===2?2000:1450)-elapsed));scheduleShot();return
 }
 stopGlide();
 for(const a of view.getAnimations())a.pause();
 paused=true;clearTimeout(timer);
 elapsed=clamp(elapsed+performance.now()-started,0,shotTime);
 $('playback').textContent='继续';
 const track=$('cinema').querySelector('.track i');
 track.style.transition='none';track.style.width=(film+elapsed/shotTime)*100/scenes.length+'%'
}
function endFilm(restore){
 clearTimeout(timer);film=-1;tourPending=false;view.style.objectPosition='';
 for(const a of view.getAnimations())a.cancel();
 $('cinema').hidden=true;document.body.classList.remove('playing');
 if(!priorSound&&!audioTouched&&sounding())toggleAudio();
 if(!priorImmersion&&immersed)setImmersive(false);
 if(restore){
  setBand('visible');homeFrame();sound.scene('study');
  if(!evidence.size)$('hint').textContent='轮到你了。点江上的圆点，亲自查验底稿。'
 }
}
$('tourStart').onclick=$('tour').onclick=beginTour;
$('prev').onclick=()=>cue(film-1);
$('next').onclick=()=>cue(film+1);
$('playback').onclick=pauseShot;
$('endTour').onclick=()=>endFilm(true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&film>=0&&!paused)pauseShot()});

// 每组比较沿用画卷坐标，不借助外部图片或网络。
const cases=[
 {title:'一处空白，能算丢失吗？',crop:[303,573,358,133],labels:['可见光','红外反射'],right:'infrared',
  look:'左右拖动金线，盯住船夫右上方的水面。那里显出了篷顶与船舷，却没有对应的破损边缘。',
  options:['底稿里的船是缺失的成画','可能是早期构思，先记入档案'],answer:1,
  why:'仅凭轮廓，无法确定它曾出现在成画中。近红外光可通过某些颜料层，遇到吸收较强的含碳线条时反射变弱。覆盖层较厚或底稿材料不合适时，线条也可能看不见。'},
 {title:'一块亮斑，能断定旧补吗？',crop:[1220,442,265,132],labels:['可见光','诱导荧光'],right:'uv',
  look:'把金线移过亭阁右边的柱脚。两根相似的朱柱，在紫外光照射下出现了不同的明暗。',
  options:['标出位置，再查修复档案','亮斑就是旧补，可以去掉'],answer:0,
  why:'这里观察的是材料受激发后发出的可见光。原颜料、表面附着物和后补材料都可能改变荧光。可以先比对不同时期的照片，再做显微观察。图中的青色只用于示意。'},
 {title:'山石该补到哪里？',crop:[1005,700,334,206],labels:['缺损现状','完整参照'],right:'visible',
  look:'把金线移到右侧山石，在裂损上下找出三处细小缺口。再看周围的青绿纹理，哪里有依据动笔？',
  options:['把色彩斑驳的山石全部重绘','只在有参照的缺损范围内补配'],answer:1,
  why:'本例预存了一张完整教学图。缺损蒙版像一张按缺口剪好的纸，限制笔刷能改变的范围。补配只作用于数字副本，原图始终保留。真实作品缺少参照时，要明确标出推测的部分。'}
];
const studied=new Set();
function review(i){
 const item=cases[i],row=popup(item.title,item.look,[],'对照研判　0'+(i+1)+' / 03　·　'+clues[i].name);
 const create=(tag,cls,text,parent=body)=>{
  const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e
 };
 const stage=create('div','testStrip','');
 row.before(stage);
 const [x,y,w,h]=item.crop;
 const cvs=create('canvas','','',stage);cvs.width=w*3;cvs.height=h*3;
 const c=cvs.getContext('2d');c.scale(3,3);
 for(const name of item.labels)create('span','',name,stage);
 const marker=create('i','','',stage);
 const slider=create('input','','',stage);slider.type='range';slider.value=i===1?44:40;
 slider.setAttribute('aria-label','移动金线对照两幅图');
 slider.oninput=()=>{
  const offset=w*slider.value/100;
  marker.style.left=slider.value+'%';
  c.drawImage(plates.visible,-x,-y);
  c.drawImage(scar,patch.x-x,patch.y-y);
  c.save();c.beginPath();c.rect(offset,0,w-offset,h);c.clip();c.drawImage(plates[item.right],-x,-y);c.restore()
 };
 slider.oninput();
 const explanation=create('p','explanation','');explanation.hidden=true;
 const footer=create('div','choices','');
 const forward=create('button','jade small',i===2?'回到画卷':'下一组对照 →',footer);
 forward.onclick=()=>{modal.close();if(i<2)review(i+1)};
 const back=create('button','ghost',i?'上一组':'返回画卷',footer);
 back.onclick=()=>{modal.close();if(i)review(i-1)};
 footer.hidden=true;
 item.options.forEach((answer,j)=>{
  const b=create('button','ghost',answer,row);
  b.onclick=()=>{
   const correct=j===item.answer;
   for(const el of row.children)el.className='ghost';
   b.className=correct?'jade small':'ghost miss';
   explanation.hidden=false;explanation.textContent=(correct?'判断有据。':'再想一想。')+item.why;
   if(correct){studied.add(i);$('judge').querySelector('span').textContent='对照研判 '+studied.size+'/3'}
   footer.hidden=!correct;
   tone(correct?523:247);
   (correct?footer:explanation).scrollIntoView({block:'nearest'})
  }
 });
 modal.scrollTop=0
}
$('reason').onclick=()=>review(active);
$('judge').onclick=()=>review(active>=0?active:page==='repair'?2:Math.max(0,cases.findIndex((_,i)=>!studied.has(i))));
function setupCases(){
 $('readCases').onclick=async()=>{
  modal.close();
  if(page==='home')navigate('study');
  if(await loadPainting())review(0)
 }
}
renderPage(location.hash.slice(1)||'home');
})();
