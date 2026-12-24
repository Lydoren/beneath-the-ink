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
const clues=window.folio;
const bands={
 visible:['可见光','江上几只船？点击画中金色标记，或从下方选择一处，查验它的另一面。'],
 infrared:['红外反射','部分颜料会透过近红外光。试着找出水面上的空船与山亭上方的另一重檐。'],
 uv:['紫外荧光','留意朱柱和桥拱上的青光。荧光差异能提示材料有别，成因还需查证。']
};
const total=clues.length;
const number=n=>String(n).padStart(2,'0');
for(const [i,item] of clues.entries()){
 const pin=document.createElement('button'),list=document.createElement('button');
 pin.dataset.spot=list.dataset.spot=i;
 pin.title=item.name;
 list.innerHTML='<em>'+number(i+1)+'</em><span>'+item.name+'</span><i></i>';
 $('pins').append(pin);$('records').append(list);
 for(const el of [pin,list]){
  const pair=el===pin?list:pin;
  for(const [ev,v] of [['pointerenter',true],['pointerleave',false],['focus',true],['blur',false]]){
   el.addEventListener(ev,()=>pair.classList.toggle('linked',v))
  }
 }
}
const patchView=$('patchPreview').querySelector('canvas').getContext('2d');
function depictPatch(){
 patchView.setTransform(2.3,0,0,2.3,400-1172*2.3,131-800*2.3);
 patchView.drawImage(artwork,0,0);
 patchView.drawImage(remain,patch.x,patch.y)
}
function previews(){
 for(const b of all('[data-band]')){
  const c=b.querySelector('canvas').getContext('2d');
  c.drawImage(plates[b.dataset.band],1030,550,390,262,0,0,250,168)
 }
 depictPatch()
}
function positionGuide(){
 const g=$('scarGuide');
 g.hidden=page!=='repair'||tool==='compare'||zoom>1.65||complete>.999;
 if(g.hidden)return;
 g.style.left=(1175-left)*zoom/W*100+'%';
 g.style.top=(805-top)*zoom/H*100+'%';
 g.style.width=zoom*12+'%'
}
let saveTimer,canStore=true;
function saveMask(){
 clearTimeout(saveTimer);
 if(!originalAlpha)return;
 try{
  if(complete===0)localStorage.removeItem('ink.mask.v3');
  else localStorage.setItem('ink.mask.v3',remain.toDataURL())
 }catch{canStore=false}
}
async function restoreMask(){
 try{
  const url=localStorage.getItem('ink.mask.v3');
  if(!url?.startsWith('data:image/png;base64,'))return;
  const stored=new Image();stored.src=url;await stored.decode();
  if(stored.naturalWidth!==patch.w||stored.naturalHeight!==patch.h)return;
  rctx.clearRect(0,0,patch.w,patch.h);rctx.drawImage(stored,0,0);
  progress()
 }catch{canStore=false}
}
window.addEventListener('pagehide',()=>{if(saveTimer)saveMask()});
function restart(){
 evidence.clear();updateRecords();undoStack.length=0;resetPatch();saveMask();navigate('home')
}
function saveStudy(){
 try{localStorage.setItem('ink.folio.v3',JSON.stringify([...evidence]))}catch{canStore=false}
}
try{
 for(const i of JSON.parse(localStorage.getItem('ink.folio.v3')||'[]')){
  if(Number.isInteger(i)&&clues[i])evidence.add(i)
 }
}catch{}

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
  script.src='assets/scroll.js?v=310';script.async=true;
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
  originalAlpha=alpha();await restoreMask();plates=ready;
  previews();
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
 depictPatch();positionGuide();
 clearTimeout(saveTimer);saveTimer=setTimeout(saveMask,340);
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
 positionGuide();
 const scale=Math.round(zoom*100)+'%';
 if($('scale').value!==scale)$('scale').value=scale;
 $('pins').hidden=page!=='study'||active!==-1||film>=0;
 $('compare').hidden=page!=='repair'||tool!=='compare';
 const cursor=page==='repair'||scopeOn?'paint':zoom>1?'pan':'zoom';
 if(view.dataset.cursor!==cursor)view.dataset.cursor=cursor;
 if(!$('pins').hidden)for(const p of $('pins').children){
  const i=+p.dataset.spot,spot=clues[i];
  const x=((i===2?1128:spot.x)-left)*zoom/W,y=((i===2?807:spot.y)-top)*zoom/H;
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
 $('hint').textContent=scopeOn?'移动探照镜查看局部。':'点击金色标记查验画中线索。'
}
function closeClue(){
 active=-1;$('clue').hidden=true;
 $('bandText').textContent=bands[band][1];
 for(const b of $('records').children)b.classList.remove('current');
 draw()
}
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
 if(focus)sound.scene(['boat','pavilion','bridge','pavilion','bridge','study'][i]);
 const entry=clues[i],box=$('clue'),match=entry.need===band;
 box.hidden=false;box.classList.toggle('right',i===0||i===5);
 box.querySelector('h3').textContent=number(i+1)+'　'+entry.name;
 box.querySelector('p').textContent=entry[band];
 $('record').textContent=!match?'切换至'+bands[entry.need][0]:evidence.has(i)?'重读研判':'对照研判 →';
 $('reason').textContent='再看一处';
 $('bandText').textContent=match?'对照已就绪。拖动研判图上的金线，试着给这处痕迹下个结论。':'目前是'+bands[band][0]+'。试试'+bands[entry.need][0]+'，看看这里还藏着什么。';
 for(const el of $('records').children)el.classList.toggle('current',+el.dataset.spot===i);
 if(focus){
  const z=[2.62,2.65,1.95,2.55,3.5,3.65][i];
  const mobile=!immersed&&matchMedia('(max-width:900px),(max-aspect-ratio:1/1),(max-height:520px)').matches;
  const compact=mobile&&innerWidth>innerHeight&&innerHeight<=545;
  frame(z,...entry.focus,mobile&&!compact?.5:i===0||i===5?.31:.68,.5,465);
  if(mobile&&!compact)$('work').scrollIntoView({block:'start',behavior:'instant'});
  if(compact)view.scrollIntoView({block:'center',behavior:'instant'})
 }else draw()
}
function updateRecords(){
 updateHint();
 $('count').value=evidence.size+' / '+total;
 document.body.classList.toggle('allFound',evidence.size===total);
 for(const el of all('[data-spot]')){
  const i=+el.dataset.spot,has=evidence.has(i);
  el.classList.toggle('done',has);
  el.setAttribute('aria-label',clues[i].name+(has?'，已记录':'，待探查'))
 }
 $('judge').querySelector('span').textContent=evidence.size?'研判簿 '+evidence.size+'/'+total:'对照研判';
 saveStudy()
}
function nextEntry(i){
 for(let n=1;n<total;n++)if(!evidence.has((i+n)%total))return (i+n)%total;
 return (i+1)%total
}
$('record').onclick=()=>{
 if(active<0)return;
 const need=clues[active].need;
 if(need!==band){setBand(need);tone(405);return}
 review(active)
};
$('reason').onclick=()=>showClue(nextEntry(active));
onClick('[data-spot]',el=>{showClue(+el.dataset.spot);tone(320)});
onClick('[data-band]',el=>{setBand(el.dataset.band);tone(370)});
$('clue').querySelector('.cross').onclick=()=>{closeClue();homeFrame()};
$('more').onclick=()=>{if((goal?.z??zoom)>=5)return say('已放大至 500%');changeZoom(1.4)};
$('less').onclick=()=>{if((goal?.z??zoom)<=1)return say('已显示完整画面');changeZoom(1/1.4)};
function fitView(){
 closeClue();homeFrame();
 if(!immersed){
  const rect=view.getBoundingClientRect();
  if(rect.top<0||rect.bottom>innerHeight)view.scrollIntoView({block:'center',behavior:'instant'})
 }
}
$('fit').onclick=fitView;
function setTool(t){
 tool=t; $('pointer').hidden=true;
 for(const b of all('[data-tool]'))b.setAttribute('aria-pressed',String(b.dataset.tool===t));
 $('instruction').innerHTML=t==='paint'?'点上方局部图放大，沿裂纹与三处缺口轻涂。补色只留在缺损范围内。':t==='erase'?'轻涂已补色的区域，撤去补配。原画不会被擦掉。':'左右拖动分隔线，比较原有缺损与当前副本。';
 if(t==='compare'){
  split=clamp((1174-left)*zoom/W,.1,.9);
  $('compare').style.setProperty('--split',split*100+'%');$('compare').querySelector('input').value=Math.round(split*100)
 }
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
 modal.showModal();body.scrollTop=0;return row
}
$('notes').onclick=()=>{
 body.replaceChildren($('notebook').content.cloneNode(true));modal.showModal();body.scrollTop=0;setupCases()
};
modal.querySelector('button').onclick=()=>modal.close();
modal.onclick=e=>{
 const b=modal.getBoundingClientRect();
 if(e.target===modal&&(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom))modal.close()
};
function goto(p){
 if(p===page)return;
 if(p==='repair'&&evidence.size<total){
  const n=clues.findIndex((_,i)=>!evidence.has(i));
  popup('先把依据找齐','还有 '+(total-evidence.size)+' 处线索待查。用画上的金色标记查看「'+clues[n].name+'」，比较不同光线下的细节。',[
   ['查看下一处',()=>{navigate('study');showClue(n)}],
   ['先体验修复',()=>navigate('repair'),true]
  ]);return
 }
 navigate(p)
}
function navigate(p){
 try{history.pushState(null,'','#'+p)}catch{location.hash=p}
 renderPage(p)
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
 closeClue();$('pointer').hidden=true;gesture=null;pointers.clear();
 zoom=1;left=top=0;
 if(page==='study')setBand('visible');
 if(page==='repair')setTool('paint');
 window.scrollTo(0,0);tone(p==='study'?392:p==='home'?294:523);
 if(page!=='home')openPainting()
}
onClick('[data-go]',el=>goto(el.dataset.go));
function followLink(){
 const target=location.hash.slice(1)||'home';
 if(target==='story')return story.open();
 story.close(false);
 if(target!==page)renderPage(target)
}
window.addEventListener('hashchange',followLink);
window.addEventListener('popstate',followLink);
window.addEventListener('load',()=>{
 if(page!=='home'&&innerWidth<=900)requestAnimationFrame(()=>window.scrollTo(0,0))
},{once:true});
function focusPatch(){
 setTool('paint');
 const data=rctx.getImageData(0,0,patch.w,patch.h).data;
 let x=0,y=0,weight=0;
 for(let i=3;i<data.length;i+=4){
  const a=data[i],n=i>>2;
  x+=n%patch.w*a;y+=Math.floor(n/patch.w)*a;weight+=a
 }
 const aimX=weight?patch.x+x/weight:1168,aimY=weight?patch.y+y/weight:802;
 frame(complete>.8?5:3.5,aimX,aimY,.5,.5,445);
 if(!immersed&&innerHeight<=545)view.scrollIntoView({block:'center',behavior:'instant'});
 else if(!immersed&&innerWidth<=900)$('work').scrollIntoView({block:'start'});
 if(complete>.8&&weight)say('已放大剩余缺损，沿浅色边缘检查。')
}
function finish(){
 if(complete<.99999){
  const choices=[['放大缺损',focusPatch],['继续手动补色',null,true]];
  if(complete>.65)choices.push(['按参照补齐剩余',()=>{
   pushUndo();rctx.clearRect(0,0,patch.w,patch.h);progress();frame(1);setTool('compare');say('参照补配已完成，可拖动对比。完成后再作最后的判断。')
  },true]);
  popup('还有缺损未补配','已覆盖 '+$('ratio').value+' 的预设缺损。沿桥右山石上的浅色裂纹与三处斑点涂抹。完整模拟图是这次补配的依据。',choices,'核对修复范围');
  return
 }
 if(evidence.size<total){
  const n=clues.findIndex((_,i)=>!evidence.has(i));
  popup('再核对一次证据','补色已经完成。请回到画中查完六处痕迹，再决定哪些笔墨应当保留。走访画面不会丢失已补的颜色。',[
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
 const sheet=window.paintArchive({artwork,plates,scar,remain,clues,patch});
 const row=popup('补好缺损，留下孤舟','你保留了画家最后画下的一只船，把另一只留在了探查记录里。对材料不同的朱柱不作猜测，只补配有完整图可核对的山石缺损。',[
  ['保存 4K 修复档案',()=>saveRecord(sheet)],
  ['查看前后对照',()=>{frame(1);setTool('compare')},true],
  ['重新探画',restart,true]
 ],'探查记录  6 / 6　·　数字副本修复完成');
 sheet.setAttribute('aria-label','数字修复档案，含六处局部与补配前后对照');
 row.before(sheet)
}
function saveRecord(sheet){
 sheet.toBlob(blob=>{
  if(!blob)return say('保存失败，请重新尝试。');
  const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='溪山访隐图-数字修复记录.png';
  a.click();say('已生成修复记录图，包含六处探查结果与前后对照。');setTimeout(()=>URL.revokeObjectURL(a.href),30000)
 })
}
document.addEventListener('keydown',e=>{
 if(modal.open||!$('tale').hidden)return;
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
 if(e.code==='Space'&&view.matches(':hover')){space=true;e.preventDefault();return}
 if(e.target.matches('input,a')||(e.target.matches('button')&&e.code==='Space'))return;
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
  if(!evidence.size)$('hint').textContent='轮到你了。点江上的金色标记，亲自查验底稿。'
 }
}
$('tourStart').onclick=$('tour').onclick=beginTour;
$('prev').onclick=()=>cue(film-1);
$('next').onclick=()=>cue(film+1);
$('playback').onclick=pauseShot;
$('endTour').onclick=()=>endFilm(true);
document.addEventListener('visibilitychange',()=>{if(document.hidden&&film>=0&&!paused)pauseShot()});

// 每组比较沿用画卷坐标，不借助外部图片或网络。
const create=(tag,cls,text,parent=body)=>{
 const e=document.createElement(tag);e.className=cls;e.textContent=text;parent.append(e);return e
};
// 以雁翼为旋转中心，同时查看两个相距很远的局部，理解单点配准的局限。
function alignment(stage){
 stage.className='alignExperiment';
 const panels=create('div','pairs','',stage);
 const windows=[[267,229,'雁翼 · 固定点'],[894,755,'桥栏 · 核验点']].map(([x,y,text])=>{
  const pane=create('div','','',panels);
  const canvas=create('canvas','','',pane);canvas.width=432;canvas.height=264;
  create('span','',text,pane);return {x,y,ctx:canvas.getContext('2d')}
 });
 const label=create('label','alignCtl','旋转红外图',stage);
 const slider=create('input','','',label);
 Object.assign(slider,{type:'range',min:'-24',max:'24',step:'1',value:'17'});
 slider.setAttribute('aria-label','绕雁翼旋转红外影像');
 const out=create('output','','',label);
 const desc=create('p','','',stage);desc.setAttribute('role','status');
 function rotate(){
  const theta=Number(slider.value)/10;
  out.textContent=theta.toFixed(1)+'°';
  for(const {ctx:c,x,y} of windows){
   c.save();c.translate(216,132);c.scale(2.45,2.45);c.translate(-x,-y);
   c.drawImage(plates.visible,0,0);
   c.translate(267,229);c.rotate(theta*Math.PI/180);c.translate(-267,-229);
   c.globalAlpha=.5;c.drawImage(plates.infrared,0,0);c.restore()
  }
  const drift=Math.round(2*Math.hypot(894-267,755-229)*Math.abs(Math.sin(theta*Math.PI/360)));
  stage.classList.toggle('aligned',!drift);
  desc.textContent=drift?'桥栏错开约 '+drift+' 个原图像素。试着让两排栏杆重合。':'两处已重合。真实检测还要核对更多位置，排查镜头畸变等影响。'
 }
 slider.oninput=rotate;rotate()
}
function pairedGlow(stage){
 stage.className='pairs';
 for(const [n,title] of [[1,'亭阁 · 柱脚'],[4,'石桥 · 拱圈']]){
  const pane=create('div','','',stage);
  const canvas=create('canvas','','',pane);canvas.width=432;canvas.height=252;
  canvas.getContext('2d').drawImage(plates.uv,...clues[n].crop,0,0,432,252);
  create('span','',title,pane)
 }
}
function compareCrop(i,item,stage,right){
 const [x,y,w,h]=item.crop;
 const cvs=create('canvas','','',stage);cvs.width=w*2;cvs.height=h*2;
 const c=cvs.getContext('2d');c.scale(2,2);
 for(const name of i===2?['缺损现状','完整参照']:['可见光',bands[right][0]])create('span','',name,stage);
 const marker=create('i','','',stage);
 const slider=create('input','','',stage);slider.type='range';slider.value=[43,45,60,43][i];
 slider.setAttribute('aria-label','移动金线对照两幅图');
 const compare=()=>{
  const offset=w*slider.value/100;
  marker.style.left=slider.value+'%';
  c.drawImage(plates.visible,-x,-y);
  c.drawImage(scar,patch.x-x,patch.y-y);
  c.save();c.beginPath();c.rect(offset,0,w-offset,h);c.clip();c.drawImage(plates[right],-x,-y);c.restore()
 };
 slider.oninput=compare;compare()
}
function review(i){
 const item=clues[i],right=i===5?'infrared':item.need;
 const guide=i===5?'试着绕雁翼旋转红外图，再观察远处的桥栏。这里人为加入了角度偏差。':i===4?'两处青光会是同一次修补留下的吗？比较它们的形状、边缘和位置。':'拖动金线，仔细看两侧相同位置的差异。';
 const row=popup(item.question,guide,[],'对照研判　'+number(i+1)+' / 06　·　'+item.name);
 const stage=create('div','testStrip','');
 row.before(stage);
 if(i===5)alignment(stage);
 else if(i===4)pairedGlow(stage);
 else compareCrop(i,item,stage,right);
 row.classList.add('answers');
 const explanation=create('div','explanation','');explanation.hidden=true;
 explanation.setAttribute('aria-live','polite');
 const footer=create('div','choices','');
 function accept(){
  const fresh=!evidence.has(i);
  evidence.add(i);updateRecords();
  explanation.hidden=false;footer.hidden=false;
  explanation.replaceChildren();
  create('strong','', '已入册　'+item.verdict,explanation);
  create('p','',item.why,explanation);
  const more=create('details','','',explanation);
  create('summary','','再做一次观察',more);create('p','',item.method,more);
  const next=create('button','jade small',evidence.size===total?'进入数字修复 →':'下一处 · '+clues[nextEntry(i)].short,footer);
  next.onclick=()=>{
   modal.close();closeClue();
   if(evidence.size===total){if(page==='repair')focusPatch();else goto('repair')}
   else{if(page!=='study')navigate('study');setBand('visible');showClue(nextEntry(i))}
  };
  const back=create('button','ghost','返回画卷',footer);
  back.onclick=()=>{modal.close();closeClue();homeFrame()};
  const journal=create('button','ghost','研判簿',footer);
  journal.onclick=()=>{modal.close();showJournal()};
  for(const [j,b] of [...row.children].entries()){
   b.disabled=true;
   b.className=j===item.answer?'jade small':'ghost';
  }
  if(fresh)tone(523)
 }
 footer.hidden=true;
 item.options.forEach((answer,j)=>{
  const b=create('button','ghost',answer,row);
  b.onclick=()=>{
   if(j===item.answer)accept();
   else{
    tone(247);b.classList.add('miss');
    explanation.hidden=false;
    explanation.textContent='再看一眼。'+item.why;
   }
   (footer.hidden?explanation:footer).scrollIntoView({block:'nearest'})
  }
 });
 if(evidence.has(i))accept();
 body.scrollTop=0
}
function showJournal(){
 const row=popup('探画研判簿',canStore?'选择一处重看。浏览器会在本机保留研判记录和补色进度。':'当前浏览器限制存储，本次记录可能在关闭页面后丢失。',[],'溪山访隐图　·　已入册 '+evidence.size+' / 6');
 row.className='journal';
 clues.forEach((item,i)=>{
  const b=create('button',evidence.has(i)?'saved':'','',row);
  const c=create('canvas','','',b);c.width=250;c.height=146;
  const [x,y,w,h]=item.crop;
  const ink=c.getContext('2d');ink.scale(250/w,146/h);
  ink.drawImage(plates[evidence.has(i)?item.need:'visible'],-x,-y);
  ink.drawImage(scar,patch.x-x,patch.y-y);
  const desc=create('span','','',b);
  create('strong','',number(i+1)+'　'+item.name,desc);
  create('small','',evidence.has(i)?item.verdict:item.question,desc);
  create('em','',evidence.has(i)?'已录':'探查',b);
  b.onclick=()=>{modal.close();if(evidence.has(i))review(i);else{if(page!=='study')navigate('study');setBand('visible');showClue(i)}}
 })
 if(evidence.size||complete){
  const reset=create('button','ghost resetStudy','清空进度，重新探画');
  reset.onclick=()=>{
   modal.close();
   popup('从开卷重新开始？','此浏览器保存的研判与补色进度将清空。已下载的记录图会保留。',[
    ['保留进度',showJournal],['清空并重新开始',restart,true]
   ])
  }
 }
}
function showLab(){
 if(modal.open)modal.close();
 const host=popup('光是怎样看进画里的？','改变覆盖层和底稿，观察返回探测器的光如何变化。',[],'光路实验　·　剖面示意');
 host.className='labHost';window.lightLab(host);
 if(page==='study'&&band==='uv')host.querySelector('.labModes button:last-child').click();
 const links=create('div','choices','');
 const btn=create('button','jade small','回画里验证 →',links);
 btn.onclick=()=>{
  const n=[...host.querySelectorAll('.labModes button')].findIndex(b=>b.getAttribute('aria-pressed')==='true');
  modal.close();if(page!=='study')navigate('study');
  setBand('visible');showClue([2,0,1][n]??0)
 };
 const notes=create('button','ghost','查阅手记',links);
 notes.onclick=()=>{modal.close();$('notes').click()}
}
$('lab').onclick=showLab;
$('judge').onclick=()=>active>=0?review(active):showJournal();
$('patchPreview').onclick=focusPatch;
function setupCases(){
 $('openLab').onclick=showLab;
 $('museum').onclick=()=>{const d=body.querySelector('details');d.open=true;$('actual').scrollIntoView({block:'start'})};
 $('readCases').onclick=$('archives').onclick=async()=>{
  modal.close();
  if(page==='home')navigate('study');
  if(await loadPainting())showJournal()
 }
}
// 角落的小山线与画面共用色调，手绘折线用多层细笔错落排开。
function scenery(){
 const lines=[[[0,54],[23,60],[54,79],[109,68],[135,76],[178,67],[246,96],[299,101],[368,108],[505,110]],[[1075,110],[1210,108],[1346,92],[1408,74],[1450,80],[1516,60],[1550,52],[1590,27],[1640,8],[1672,14]]];
 let seed=116;
 const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
 for(const points of lines){
  for(let j=0;j<13;j++){
   let path='';
   for(let n=1;n<points.length;n++){
    const [a,b]=points[n-1],[x,y]=points[n];
    for(let xx=a;xx<x;xx+=2){
     const t=(xx-a)/(x-a),yy=b+(y-b)*t+j*(3.6+1.6*Math.sin(xx/40))+Math.sin(xx/4+j/4)*1.4+Math.sin(xx/12)*2+rnd()*2;
     path+=(path?'L':'M')+xx+' '+yy.toFixed(1)
    }
   }
   const p=document.createElementNS('http://www.w3.org/2000/svg','path');p.setAttribute('d',path);
   p.setAttribute('opacity',j%4===0?'.55':'.14');$('ridge').append(p)
  }
 }
 for(let n=0;n<24;n++){
  const p=create('i','','',$('fireflies'));
  p.style.cssText='left:'+(38+rnd()*60)+'%;top:'+(45+rnd()*53)+'%;animation-delay:-'+rnd()*9+'s;animation-duration:'+(7+rnd()*9)+'s'
 }
}
// 以检测视图和实际补配蒙版绘制记录，所有图像均从同一教学画卷取样。
window.paintArchive = function paintArchive({artwork,plates,scar,remain,clues,patch}){
 const sheet=document.createElement('canvas');
 sheet.width=3840;sheet.height=2160;
 const c=sheet.getContext('2d',{alpha:false});
 const gold='#f5ca76',ivory='#f9edd4',pale='#d5d7c1',rule='#947c50';
 const family='"Noto Serif SC","STZhongsong","Songti SC",SimSun,serif';
 const write=(text,x,y,size,color=ivory,weight=500,align='left',max=3600)=>{
  c.font=weight+' '+size+'px '+family;
  c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(text,x,y,max)
 };
 function line(x,y,x2,y2,color=rule,width=2){
  c.beginPath();c.moveTo(x,y);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke()
 }
 function diamond(x,y,r){
  c.save();c.translate(x,y);c.rotate(Math.PI/4);c.fillStyle=gold;c.fillRect(-r,-r,r*2,r*2);c.restore()
 }
 function frame(x,y,w,h){
  c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(x-10,y-10,w+20,h+20);
  c.strokeStyle=rule;c.lineWidth=1.8;c.strokeRect(x-18,y-18,w+36,h+36);
  for(const dx of [1,-1])for(const dy of [1,-1]){
   c.save();c.translate(dx===1?x-18:x+w+18,dy===1?y-18:y+h+18);
   c.scale(dx,dy);c.fillStyle='#042326';c.fillRect(-6,-6,39,39);
   c.strokeStyle=gold;c.lineWidth=3;c.strokeRect(0,0,26,26);
   c.stroke(new Path2D('M10 10H46V0M10 10V46H0'));c.restore()
  }
 }
 function print(image,crop,x,y,width,height,mask=null){
  const [u,v,w,h]=crop;
  const scale=Math.max(width/w,height/h);
  c.save();c.beginPath();c.rect(x,y,width,height);c.clip();
  c.translate(x+width/2,y+height/2);c.scale(scale,scale);c.translate(-u-w/2,-v-h/2);
  c.drawImage(image,0,0);if(mask)c.drawImage(mask,patch.x,patch.y);
  c.restore();c.strokeStyle=rule;c.lineWidth=2;c.strokeRect(x,y,width,height)
 }
 const bg=c.createLinearGradient(0,0,3840,2160);
 bg.addColorStop(0,'#0c3030');bg.addColorStop(.49,'#021c1e');bg.addColorStop(1,'#092728');
 c.fillStyle=bg;c.fillRect(0,0,3840,2160);c.imageSmoothingQuality='high';
 c.strokeStyle='#856f45';c.lineWidth=2;c.strokeRect(44,44,3752,2072);
 c.save();c.translate(115,102);c.scale(2.9,2.9);c.fillStyle='#b1381f';c.fillRect(0,0,42,42);
 c.strokeStyle='#ffeac1';c.lineWidth=1.6;c.strokeRect(4,4,34,34);
 const seal=document.querySelector('#seal path');
 if(seal)c.stroke(new Path2D(seal.getAttribute('d')));
 c.restore();
 write('画里还有一幅画',284,163,111,gold,600);
 line(1120,116,1120,207);
 write('《溪山访隐图》',1170,163,61);
 write('数字修复档案',1650,163,57,pale);
 write('探 查 记 录',2510,163,74,ivory,600);
 write('06  /  06',3705,163,52,gold,500,'right');
 line(116,257,3724,257);line(2440,257,2440,1980);diamond(2440,257,10);
 print(artwork,[0,0,1672,941],135,330,2228,1254,remain);
 frame(135,330,2228,1254);
 const detail=[1025,701,294,199];
 for(const [i,mask] of [scar,remain].entries()){
  const x=122+i*446;
  print(artwork,detail,x,1665,414,258,mask);
  c.fillStyle='#042022e6';c.fillRect(x,1665,146,52);
  write(i?'补配后':'补配前',x+73,1691,37,ivory,500,'center')
 }
 write('一舟入画，一舟留在底稿。',1065,1707,74,gold,600);
 write('青绿山石有完整教学图可供核对，只在副本上补配',1067,1823,48,pale);
 write('一道裂损与三处缺口。藏在水面下的墨线留作记录。',1067,1899,48,pale);
 const notes=['空船轮廓可能是早期构思','朱柱荧光差异仍待查证','桥右山石有四处缺损','另有檐线，可能改过构图','微光不足以判断修补年代','用雁翼与远处桥栏核对配准'];
 const names={visible:'可见光',infrared:'红外反射',uv:'紫外荧光'};
 clues.forEach((entry,i)=>{
  const x=2510+(i%2)*620,y=317+Math.floor(i/2)*551;
  print(plates[entry.need],entry.crop,x,y,578,315,i===2?scar:null);
  write('0'+(i+1),x+1,y+388,45,gold);
  write(entry.name,x+90,y+388,53,ivory,600);
  write(names[entry.need],x+578,y+388,39,gold,500,'right');
  write(notes[i],x,y+468,43,pale,500,'left',578)
 });
 line(116,1980,3724,1980);diamond(2440,1980,10);
 write('丹 青 探 微',119,2045,46,gold,600);
 write('AI 辅助绘制  ·  教学模拟画作与成像示意  ·  未对真实文物进行检测',3707,2045,42,pale,500,'right');
 return sheet
};
scenery();updateRecords();
const story=window.bindStory({
 prepare:async()=>await loadPainting()?{artwork,plates,scar,patch}:null,
 before:()=>{if(film>=0||tourPending)endFilm(false);stopGlide();if(sounding())toggleAudio()},
 visit:()=>navigate('study'), backTo:()=>page
});
renderPage(location.hash.slice(1)||'home');
if(location.hash==='#story')story.open();
})();
