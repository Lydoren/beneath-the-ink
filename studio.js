'use strict';
(() => {
const $ = id => document.getElementById(id);
const all = q => [...document.querySelectorAll(q)];
const onClick = (q,f) => all(q).forEach(el=>{ el.onclick=()=>f(el); });
const clamp = (x,min,max) => Math.max(min,Math.min(max,x));
const W=1672,H=941, view=$('picture'), ctx=view.getContext('2d');
const artwork = new Image();
artwork.src=window.scrollPainting;
let plates, materials, page='home', band='visible', tool='paint', active=-1, diameter=36;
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
function loadPainting(){
 if(plates) return;
 materials=window.pigments(artwork);
 plates=window.createOptics(artwork,materials);
 scar.getContext('2d').drawImage(materials.damage,-patch.x,-patch.y);
 rctx.drawImage(scar,0,0);
 originalAlpha=alpha();
 document.documentElement.dataset.renderer=plates.backend;
}
const ready=artwork.decode().then(loadPainting).catch(()=>say('画卷载入失败，请检查素材文件是否齐全。'));
function progress(){
 complete=clamp(1-alpha()/originalAlpha,0,1);
 const percent=complete>=.99999?100:Math.floor(complete*100);
 $('ratio').textContent=percent+'%';$('bar').value=percent;
}
function pushUndo(){undoStack.push(rctx.getImageData(0,0,patch.w,patch.h));if(undoStack.length>60)undoStack.shift()}
function resetPatch(){
 rctx.clearRect(0,0,patch.w,patch.h);rctx.drawImage(scar,0,0);progress();draw()
}
function draw(){
 if(!plates||page==='home')return;
 ctx.setTransform(zoom,0,0,zoom,-left*zoom,-top*zoom);
 ctx.drawImage(plates[page==='study'?band:'visible'],0,0,W,H);
 const overlay=(img)=>ctx.drawImage(img,patch.x,patch.y);
 if(page==='study')overlay(scar);
 else if(tool==='compare'){
  const boundary=left+W*split/zoom;
  ctx.save();ctx.beginPath();ctx.rect(0,0,boundary,H);ctx.clip();overlay(scar);ctx.restore();
  ctx.save();ctx.beginPath();ctx.rect(boundary,0,W,H);ctx.clip();overlay(remain);ctx.restore()
 }else overlay(remain);
 $('scale').value=Math.round(zoom*100)+'%';
 $('pins').hidden=page!=='study'||active!==-1;
 $('compare').hidden=page!=='repair'||tool!=='compare';
 view.dataset.cursor=page==='repair'?'paint':zoom>1?'pan':'zoom';
 for(const p of $('pins').children){
  const spot=clues[+p.dataset.spot],x=(spot.x-left)*zoom/W,y=(spot.y-top)*zoom/H;
  p.hidden=x<0||x>1||y<0||y>1;
  p.style.left=x*100+'%';p.style.top=y*100+'%'
 }
}
function frame(z,x=W/2,y=H/2,fx=.5,fy=.5){
 zoom=clamp(z,1,5);
 left=clamp(x-W*fx/zoom,0,W-W/zoom);
 top=clamp(y-H*fy/zoom,0,H-H/zoom);
 draw()
}
function changeZoom(factor,u=.5,v=.5){
 frame(zoom*factor,left+u*W/zoom,top+v*H/zoom,u,v)
}
function closeClue(){active=-1;$('clue').hidden=true;draw()}
function setBand(b){
 band=b;
 for(const el of all('[data-band]')) el.setAttribute('aria-pressed',String(el.dataset.band===b));
 $('bandText').innerHTML=bands[b][1];
 if(active>=0)showClue(active,false);
 draw()
}
function showClue(i,focus=true){
 active=i;
 const entry=clues[i],box=$('clue'),match=entry.need===band;
 box.hidden=false;box.classList.toggle('right',i===0);
 box.querySelector('h3').textContent=entry.name+' · '+bands[band][0];
 box.querySelector('p').textContent=entry[band];
 $('record').textContent=!match?'切换至'+bands[entry.need][0]:evidence.has(i)?'已记录，返回全图':'记下这条线索';
 if(focus)frame(i===2?1.82:2.45,...entry.focus,i===0?.31:.68,.5);
 else draw()
}
function updateRecords(){
 $('count').value=evidence.size+' / 3';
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
 evidence.add(active);updateRecords();closeClue();frame(1);
 if(fresh){tone(565);say(evidence.size===3?'三条线索已集齐。现在尝试修复山石。':'已记入探查记录，请继续寻找下一处线索。')}
};
onClick('[data-spot]',el=>{showClue(+el.dataset.spot);tone(320)});
onClick('[data-band]',el=>{setBand(el.dataset.band);tone(370)});
$('clue').querySelector('.cross').onclick=()=>{closeClue();frame(1)};
$('more').onclick=()=>{if(zoom>=5)return say('已放大至 500%');changeZoom(1.4)};
$('less').onclick=()=>{if(zoom<=1)return say('已显示完整画面');changeZoom(1/1.4)};
$('fit').onclick=()=>{closeClue();frame(1)};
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
 $('compare').style.setProperty('--split',e.target.value+'%');draw()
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
 progress();draw()
}
function pinchInfo(){
 const [a,b]=[...pointers.values()];
 return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot((a[0]-b[0])*W,(a[1]-b[1])*H)]
}
view.onpointerdown=e=>{
 if(e.button!==0&&e.button!==1)return;
 const [u,v]=uv(e);view.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[u,v]);
 if(pointers.size>1){
  if(gesture?.saved&&gesture.kind==='pen'&&!gesture.moved)$('undo').click();
  const [a,b,dist]=pinchInfo();gesture={kind:'pinch',x:left+a*W/zoom,y:top+b*H/zoom,dist:Math.max(1,dist),z:zoom};return
 }
 if(page==='study'||space||e.button===1){
  gesture={kind:'pan',u,v,x:left,y:top,moved:false};view.dataset.cursor='pan';return
 }
 gesture={kind:'pen',pos:point(e),before:complete};stroke(gesture.pos,gesture.pos)
};
view.onpointermove=e=>{
 brushCursor(e);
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
 if(e.type!=='pointercancel'){
  if(g.kind==='pan'&&!g.moved&&page==='study'&&!space){
   if(active!==-1){closeClue();frame(1)}
   else if(zoom===1)frame(2,...point(e));else frame(1)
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
 if(e.ctrlKey)return;
 e.preventDefault();changeZoom(Math.exp(-clamp(e.deltaY,-160,160)*.0025),...uv(e))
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
 body.replaceChildren($('notebook').content.cloneNode(true));modal.showModal();modal.scrollTop=0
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
 page=p;document.body.dataset.page=page;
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
 ready.then(draw)
}
onClick('[data-go]',el=>goto(el.dataset.go));
window.addEventListener('hashchange',()=>{if(location.hash.slice(1)!==page)renderPage(location.hash.slice(1))});
function focusPatch(){
 setTool('paint');frame(3.5,1168,802);say('只在裂纹和三个浅色缺口内轻涂。')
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
 tone(660);
 popup('补好缺损，留下孤舟','你保留了画家最后画下的一只船，把另一只留在了探查记录里。对材料不同的朱柱不作猜测，只补配有完整图可核对的山石缺损。',[
  ['保存修复记录',()=>{saveRecord();say('已生成修复记录图，包含光谱对照与补配范围。')}],
  ['查看前后对照',()=>{frame(1);setTool('compare')},true],
  ['重新探画',()=>{evidence.clear();updateRecords();undoStack.length=0;resetPatch();navigate('home')},true]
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
 if(e.key==='Escape'&&active!==-1){closeClue();frame(1);return}
 if(page==='home')return; if(e.code==='Space'&&view.matches(':hover')){space=true;e.preventDefault();return} if(e.target.matches('button,input,a'))return;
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

// Original, opt-in synthesized stream and soft plucked tones.
let ac,master,sound=false;
function tone(freq){
 if(!sound||!ac)return;
 const now=ac.currentTime;
 [1,2,3.01].forEach((k,i)=>{
  const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=freq*k;
  g.gain.setValueAtTime(0,now);g.gain.linearRampToValueAtTime(.127/(i*3+1),now+.012);
  g.gain.exponentialRampToValueAtTime(.0001,now+1.9/(1+i*.5));o.connect(g).connect(master);o.start();o.stop(now+2)
 })
}
function setupAudio(){
 ac=new (window.AudioContext||window.webkitAudioContext)();master=ac.createGain();master.connect(ac.destination);master.gain.value=0;
 const data=ac.createBuffer(1,ac.sampleRate*7,ac.sampleRate),a=data.getChannelData(0);
 for(let i=0;i<a.length;i++)a[i]=(Math.random()-.5)*.22;
 const source=ac.createBufferSource(),water=ac.createBiquadFilter(),wave=ac.createOscillator(),swing=ac.createGain();
 source.buffer=data;source.loop=true;water.type='lowpass';water.frequency.value=720;
 wave.frequency.value=.124;swing.gain.value=220;wave.connect(swing).connect(water.frequency);
 source.connect(water).connect(master);wave.start();source.start()
}
$('sound').onclick=async()=>{
 try{
  if(!ac)setupAudio();await ac.resume();sound=!sound;
  master.gain.setTargetAtTime(sound?.46:0,ac.currentTime,.06);
  $('sound').setAttribute('aria-pressed',String(sound));$('sound').title=sound?'关闭环境声':'打开环境声';
  $('sound').querySelector('span').textContent=sound?'声音开':'声音';tone(440)
 }catch{say('当前浏览器无法启用环境声。')}
};
renderPage(location.hash.slice(1)||'home');
})();
