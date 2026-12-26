'use strict';
window.bindStory = ({prepare,before,visit,backTo})=>{
 const $=id=>document.getElementById(id), tale=$('tale'),stage=$('stage'),bar=$('caseBar');
 const file=$('ledger'),back=$('nightArt'),audio=new Audio();
 const storage='ink.night.1';
 const names=['studio','moon','artist','bridge','mineral','dawn'];
 const media=name=>window.caseMedia?.[name]||'assets/'+name+(name==='night'?'.mp3':'.webp');
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const book=[
  [0,'序章','闭馆之后'],[2,'第一章','月下寻舟'],[4,'第二章','画师停笔'],
  [6,'第三章','桥边微光'],[9,'第四章','青绿归山']
 ];
 const entries=[
  [0,'多出来的船'],[1,'展厅来信'],[2,'月下寻舟'],[3,'红外探照'],[4,'画师停笔'],[5,'对齐屋檐'],[6,'桥边微光'],[7,'荧光追踪'],[8,'决定去留'],[9,'青绿归山'],[10,'山石比色'],[11,'数字补配'],[12,'审定展签'],[13,'展厅开门']
 ];
 const fresh=()=>({at:0,max:0,guess:null,revise:false,verdict:null,muted:false});
 let state=fresh(),active=false,ref,seq=0,prior,previousFocus,disposing;
 try{
  const d=JSON.parse(localStorage.getItem(storage));
  if(d&&Number.isInteger(d.at)&&d.at>=0&&d.at<=d.max&&Number.isInteger(d.max)&&d.max<entries.length)state={...state,...d}
 }catch{}
 const save=()=>{
  try{localStorage.setItem(storage,JSON.stringify(state))}catch{}
  for(const b of [$('workStory'),$('storyStart')])b.querySelector('span').textContent=state.at===13?'回看故事':state.at||state.shift?.called?'继续夜班':'夜班探案'
 };
 const chapter=n=>book.filter(([i])=>i<=n).length-1;
 const bg=n=>names[n>=12?5:chapter(n)];
 function makeCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function art(n){
  const name=typeof n==='string'?n:bg(n);if(back.dataset.art===name)return;
  back.dataset.art=name;
  const pic=new Image();pic.alt='';pic.decoding='async';pic.src=media(name);
  pic.onload=()=>{
   if(back.dataset.art!==name||!active)return;
   const old=back.lastElementChild;back.append(pic);
   if(old)setTimeout(()=>old.remove(),620)
  };
  pic.onerror=()=>{back.dataset.art='';back.replaceChildren()};
 }
 function prefetch(n){if(n<names.length){const i=new Image();i.fetchPriority='low';i.src=media(names[n])}}
 function volume(on){
  $('caseSound').setAttribute('aria-pressed',String(on));
  $('caseSound').title=on?'关闭江上声景':'开启江上声景';
  if(!on){audio.pause();shift.hush();return}
  if(!audio.hasAttribute('src')){audio.src=media('night');audio.loop=true;audio.volume=.8}
  audio.play().catch(()=>{if(audio.paused)$('caseSound').setAttribute('aria-pressed','false')})
 }
 tale.addEventListener('click',e=>{
  if(!state.muted&&active&&audio.paused&&!e.target.closest('#caseSound,#endStory'))volume(true)
 },true);
 $('caseSound').onclick=()=>{state.muted=$('caseSound').getAttribute('aria-pressed')==='true';volume(!state.muted);save()};
 document.addEventListener('visibilitychange',()=>{if(active)volume(!document.hidden&&!state.muted)});
 $('caseFull').hidden=!document.fullscreenEnabled;
 $('caseFull').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await tale.requestFullscreen()}catch{}
 };
 function open(){
  if(active)return;
  active=true;before();prior=document.activeElement;
  tale.hidden=false;$('shell').inert=true;document.body.classList.add('reading');
  if(location.hash!=='#story'){try{history.pushState(null,'','#story')}catch{}}
  volume(!state.muted);if(!state.shift||state.where)enter(state.where||'room');else go(state.at)
 }
 function close(replace=true){
  if(!active)return;
  document.documentElement.classList.remove('openingRoom');
  active=false;++seq;shift.leave();shift.hush();disposing?.();disposing=null;
  if(document.fullscreenElement===tale)document.exitFullscreen().catch(()=>{});
  volume(false);hideFile();tale.hidden=true;stage.replaceChildren();back.replaceChildren();back.dataset.art='';
  $('shell').inert=false;document.body.classList.remove('reading');
  if(replace&&location.hash==='#story'){try{history.replaceState(null,'','#'+backTo())}catch{}}
  prior?.focus?.({preventScroll:true})
 }
 $('endStory').onclick=()=>close();
 for(const b of [$('storyStart'),$('workStory')]){
  b.onclick=open;
  b.addEventListener('pointerenter',()=>{if(!state.shift||state.where){const img=new Image();img.src=media(state.max>=9?'sunrise':'workshop')}else prefetch(names.indexOf(bg(state.at)))},{once:true})
 }
 document.addEventListener('keydown',e=>{
  if(!active||tale.querySelector('dialog[open]'))return;
  if(!file.hidden&&e.key==='Tab'){
   const btns=[...file.querySelectorAll('button:not(:disabled)')];
   if(e.shiftKey&&document.activeElement===btns[0]){e.preventDefault();btns.at(-1).focus()}
   if(!e.shiftKey&&document.activeElement===btns.at(-1)){e.preventDefault();btns[0].focus()}
  }
  if(e.key==='Escape'){if(!file.hidden)hideFile();else if(state.where&&state.where!=='room')enter('room');else close()}
  if(e.key==='Enter'&&document.activeElement===stage)stage.querySelector('.continue')?.click()
 });
 const stamp=(label)=>'<div class="actMark">'+label+'</div>';
 const gold=(t,id='continue')=>'<button class="caseGold '+id+'" id="'+id+'">'+t+'<svg><use href="#arrow"/></svg></button>';
 const once=(id,action)=>{$(id).onclick=action};
 const shift=window.bindNight({get:()=>state,save,open:enter,go,prepare,media,gold,stamp});
 function enter(k='room'){
  if(!active)return;
  hideFile();++seq;disposing?.();disposing=null;shift.leave();
  state.where=k;save();
  tale.dataset.step='case';tale.classList.toggle('atDesk',!['room','phone'].includes(k));
  if(k!=='room')art(k==='phone'?'lin':k==='wall'?'dawn':state.max>=9?'sunrise':'workshop');
  stage.replaceChildren();stage.scrollTop=0;stage.focus({preventScroll:true});
  shift.render(k)
 }
 $('toRoom').onclick=()=>enter();
 const sceneText=[
  [0,'序章 · 闭馆之后','多出来的船','明早九点，新展就要开幕。<br>可刚送来的红外图里，江上多了一只船。<br>展签已经印了两只，我们该信哪一张？','拆开委托函'],
  [2,'第一章 · 子夜的江面','桨声从哪来','你俯身贴近画绢，远处传来一声桨响。<br>船夫正向岸边撑去，身后只剩几道水纹。<br>沈青递来红外镜。“看看船夫的右上方。”','提灯寻舟'],
  [4,'第二章 · 画师的手','落笔又停笔','假如能回到他落笔的那一晚……<br>你看见画师抬起笔，把亭顶往下移了几分。<br>“等等，”沈青说，“也许是两张图没对齐。”','叠合两张图'],
  [6,'第三章 · 桥边的微光','谁来过这里','檐线还在。画师也许改过构图。<br>可如果空船是后来被人盖住的呢？<br>值班员说，紫外灯下，桥那头亮了两处。','沿桥查验'],
  [9,'第四章 · 晨光入室','少掉的青绿','天快亮了，库房送来一张完整的教学图。<br>桥右的山石上，果真少了几块颜色。<br>“这一次，我们有了能对照的底本。”','打开比色台']
 ];
 function cinema(item){
  const [n,part,headline,lines,action]=item;
  stage.innerHTML='<div class="nightDust" aria-hidden="true">'+Array.from({length:15},(_,i)=>'<i style="left:'+(18+(i*37)%77)+'%;top:'+(36+(i*23)%59)+'%;animation-delay:-'+(i*1.37)+'s;animation-duration:'+(6+i%7)+'s"></i>').join('')+'</div><div class="storyCopy">'+stamp(part)+'<h2>'+headline+'</h2><p>'+lines+'</p>'+gold(action)+'</div>'+
    (n===0?'<button id="envelope" aria-label="拆开桌上的委托函"><i></i></button>':'')+
    '<small class="fiction">虚构故事　·　艺术演绎</small>';
  once('continue',()=>go(n+1));if(!n)once('envelope',()=>go(1))
 }
 function desk(mark,title,html,cls=''){
  stage.innerHTML='<div class="nightDesk '+cls+'">'+stamp(mark)+'<h2>'+title+'</h2>'+html+'</div>'
 }
 function letter(){
  desk('博物馆 · 展陈组来函','请替我核实这四个字',`
   <article class="caseLetter">
    <div>致今晚值守的两位修复师</div>
    <p>校样上写着“山静水阔，<b>双舟相迎</b>”。这四个字，是我照着那张黑白图写的。可刚才挂画时，我只数出一只。</p>
    <p>江面是不是损掉了一块？若真有缺失，能在数字副本里补回来吗？明早第一批小观众到馆前，请给我一张能放心贴出去的展签。</p>
    <footer>展陈组　林禾　<span>急</span></footer>
   </article>
   <p class="promptLine">搭档沈青递来铅笔。“先写下猜想，天亮时再看。”</p>
   <div class="answers"><button id="lost">也许，第二只船损毁了</button><button id="draft">也许，它只是一份底稿</button></div>`,'narrow');
  for(const [i,id] of ['lost','draft'].entries())once(id,()=>{state.guess=i;shift.sfx('paper');shift.saveStep(2)})
 }
 function verdict(){
  desk('凌晨三时 · 现场记录','亮起来的地方，能动吗？',`
   <div class="twins"><figure><canvas width="514" height="290"></canvas><figcaption>朱柱 · 一片连续的青光</figcaption></figure><figure><canvas width="514" height="290"></canvas><figcaption>桥拱 · 几粒分散的微光</figcaption></figure></div>
   <p class="promptLine">两处亮斑都离空船很远。林禾来电问，能把它们当作旧补，先清除吗？</p>
   <div class="answers"><button id="remove">两处都亮，先去掉旧补</button><button id="keep">只记录边界，保留原状</button></div>
   <div class="reasonBox" role="status" id="result"></div>`,'narrow');
  stage.querySelectorAll('canvas').forEach((c,i)=>c.getContext('2d').drawImage(ref.plates.uv,...(i?[713,702]:[1204,431]),257,145,0,0,c.width,c.height));
  for(const id of ['remove','keep'])once(id,()=>{
   const keep=id==='keep';state.revise=!keep;save();
   for(const b of stage.querySelectorAll('.answers button'))b.setAttribute('aria-pressed',String(b.id===id));
   $('result').innerHTML=(keep?'你留下了两张标记图。':'沈青拦住了你。“先别动。你能从光里读出修补的年份吗？”')+
   '紫外光能激发某些材料发出可见光。原有颜料、表面附着物和补绘都可能造成差异。青色只表示模拟信号，不能据此断代，更不能断定空船被盖住。'+(keep?gold('封存记录'):'');
   if(keep)once('continue',()=>shift.saveStep(9));
   $('result').scrollIntoView({block:'nearest'})
  })
 }

 function bench(mark,title,inner){
  desk(mark,title,'<div class="labArea">'+inner+'</div>')
 }
 function scan(uv){
  const points=uv?[[1375,525,'亭柱'],[839,788,'桥拱']]:[[529,620,'空舟']];
  const [x,y,w,h]=uv?[630,380,904,510]:[235,503,466,250];
  const base=ref.plates.visible,other=ref.plates[uv?'uv':'infrared'];
  const focus=uv?104:71,found=new Set();
  let u=uv?1090:371,v=uv?675:665,compare=false,finished=false,pending=0;
  bench(uv?'第三章 · 紫外诱导可见荧光':'第一章 · 红外反射成像',uv?'寻找两处青光':'找到没有船夫的船',`
   <div class="labSplit"><canvas id="spotlight" tabindex="0" width="${w*2}" height="${h*2}" aria-label="探照镜。方向键移动，回车标记"></canvas>
   <div class="labNote"><h3 id="hitCount"></h3><p id="hitText" aria-live="polite"></p>
   <div class="labActions"><button id="guideLens">提示位置</button><button id="switchLens" aria-pressed="false">查看原画</button></div>
   <div id="toNext"></div></div></div>`);
  const c=$('spotlight'),ctx=c.getContext('2d');
  const draw=()=>{
   pending=0;ctx.setTransform(2,0,0,2,-2*x,-2*y);
   ctx.drawImage(base,0,0);if(compare)return;
   const circle=(a,b,r)=>{ctx.beginPath();ctx.arc(a,b,r,0,Math.PI*2)};
   const lens=(a,b,r,lock)=>{
    ctx.save();circle(a,b,r);ctx.clip();ctx.drawImage(other,0,0);
    ctx.restore();ctx.lineWidth=w*.008;ctx.strokeStyle='#282118bf';ctx.stroke();
    ctx.lineWidth=w*.003;ctx.strokeStyle=lock?'#95ffe3':'#fadd8e';ctx.stroke();
    if(!lock){circle(a,b,r+w*.009);ctx.lineWidth=w*.0019;ctx.strokeStyle='#ffedbf';ctx.stroke()}
   };
   found.forEach(k=>lens(points[k][0],points[k][1],focus,true));
   if(!finished)lens(u,v,focus,false)
  };
  const refresh=()=>{if(!pending)pending=requestAnimationFrame(draw)};
  disposing=()=>cancelAnimationFrame(pending);
  const say=(t)=>{$('hitText').textContent=t};
  function label(){$('hitCount').textContent=finished?(uv?'朱柱与桥拱':'篷顶、船舷和桨'):((uv?'荧光记录　':'船影记录　')+found.size+' / '+points.length)}
  function mark(){
   compare=false;toggle();if(finished)return;
   const hit=points.findIndex(([a,b],i)=>!found.has(i)&&Math.hypot(a-u,b-v)<focus*.87);
   if(hit===-1){say(uv?'再往红柱脚下或桥洞左上方看看。将亮斑对准镜心，轻点一下。':'这里看不到完整的空船。试试把镜心移到船夫右上方，点一下灰色船篷。');return}
   found.add(hit);finished=found.size===points.length;label();refresh();
   if(!finished){$('guideLens').textContent='提示位置';say('记下了'+points[hit][2]+'的微光。再去'+points[1-hit][2]+'旁查一查。');return}
   say(uv?'两处青光一大片、一小簇。切回原画，看看它们是否恰好对应同一种颜色。':'近红外光能穿过部分颜料层。含炭的线条吸收了较多红外光，在反射较强的底层上显暗。轮廓齐全，能证明它上过色吗？');
   $('guideLens').hidden=true;$('toNext').innerHTML=gold(uv?'记录差异':'检验我的猜想');
   once('continue',()=>uv?go(8):testTheory(state.guess===1))
  }
  function toggle(){
   $('switchLens').textContent=compare?'返回探照':'查看原画';
   $('switchLens').setAttribute('aria-pressed',String(compare));refresh()
  }
  function move(e){
   const r=c.getBoundingClientRect();u=x+clamp((e.clientX-r.left)/r.width,0,1)*w;v=y+clamp((e.clientY-r.top)/r.height,0,1)*h;
   if(!compare&&!finished)refresh()
  }
  c.onpointerdown=e=>{if(e.isPrimary){c.setPointerCapture(e.pointerId);move(e)}};
  c.onpointermove=e=>{if(e.isPrimary)move(e)};
  c.onpointerup=e=>{if(e.isPrimary){move(e);mark()}};
  c.onkeydown=e=>{
   if(e.key==='Enter'||e.key===' '){e.preventDefault();mark();return}
   const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
   if(d){e.preventDefault();u=clamp(u+d[0]*w/32,x,x+w);v=clamp(v+d[1]*w/32,y,y+h);refresh()}
  };
  once('guideLens',()=>{
   if($('guideLens').textContent==='标记镜中线索'){mark();$('guideLens').textContent='提示位置';return}
   [u,v]=points.find((_,i)=>!found.has(i));compare=false;toggle();
   $('guideLens').textContent='标记镜中线索';say('现在镜心对准了线索。点画中细节，或直接标记。')
  });
  once('switchLens',()=>{compare=!compare;toggle()});label();draw();
  say(uv?'移动镜头，分别在亭子的朱柱和石桥上找青光。点中两处亮斑，把它们留下来。':'移动或拖动圆镜，从船夫旁边向右上方探查。找到空船后，点一下它的篷顶。')
 }
 function testTheory(draft){
  disposing?.();disposing=null;stage.scrollTop=0;stage.focus({preventScroll:true});
  desk('第一章 · 检验猜想',draft?'隔着颜色，怎么看见底稿？':'如果船坏了，缺口在哪里？',`
   <div class="labArea labSplit theory">
    <div id="testTable"></div>
    <div class="labNote"><h3>${draft?'一层颜色，两种光':'水纹还是裂纹'}</h3>
    <p>${draft?'沈青取出一块试样。“把覆盖层调厚，再调薄。看看什么时候，连红外图里的船也会消失。”':'“把那只船放大看看。要是画面破了，水纹会断在哪儿？”<br>拖动分界线，再换到山石，比较真正的缺口。'}</p>
    <div class="labActions"><button id="otherTheory">${draft?'再查缺口':'再试光路'}</button></div>
    <p id="takeaway" role="status"></p>${gold('循线去看亭顶')}</div>
   </div>`,'hypothesis');
  once('otherTheory',()=>testTheory(!draft));once('continue',()=>go(4));
  const table=$('testTable'),note=$('takeaway');
  if(draft){
   window.lightLab(table);
   table.addEventListener('input',()=>{note.textContent='所以，没看到暗线也有多种解释。拍摄条件和材料同样重要。'});
   return
  }
  table.innerHTML=`<div class="labActions samplePick"><button id="sampleA">船旁的水</button><button id="sampleB">桥边的石</button></div>
  <canvas width="1024" height="510" id="inspect"></canvas><div class="shutter"><span id="aLabel"></span><input aria-label="对照图分界线" id="boundary" type="range" min="0" max="100" value="50"><span id="bLabel"></span></div>`;
  const c=$('inspect'),ctx=c.getContext('2d'),slider=$('boundary');
  let rock=false;
  function draw(){
   const x=rock?985:400,y=rock?699:552,w=rock?360:256,scale=c.width/w,edge=slider.value*c.width/100;
   ctx.setTransform(scale,0,0,scale,-x*scale,-y*scale);ctx.drawImage(ref.artwork,0,0);
   ctx.save();ctx.beginPath();ctx.rect(x,y,edge/scale,c.height/scale);ctx.clip();
   if(rock)ctx.drawImage(ref.scar,ref.patch.x,ref.patch.y);else ctx.drawImage(ref.plates.infrared,0,0);
   ctx.restore();ctx.resetTransform();ctx.fillStyle='#fff0aa';ctx.fillRect(edge-2,0,4,c.height);
   ctx.beginPath();ctx.arc(edge,c.height/2,27,0,Math.PI*2);ctx.fillStyle='#0b1b1b';ctx.strokeStyle='#ffe2a7';ctx.lineWidth=3;ctx.fill();ctx.stroke();
   for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(edge+s*7,246);ctx.lineTo(edge+s*16,255);ctx.lineTo(edge+s*7,264);ctx.stroke()}
  }
  function sample(b){
   rock=b;$('sampleA').setAttribute('aria-pressed',String(!b));$('sampleB').setAttribute('aria-pressed',String(b));
   $('aLabel').textContent=b?'缺损副本':'红外';$('bLabel').textContent=b?'完整参照':'可见光';
   note.textContent=b?'裂口打断了山石的颜色。把分界移过去，断开的地方就接上了。':'船篷的位置被水纹覆盖，没有看见与船形重合的缺口。';
   slider.value=50;draw()
  }
  const slide=e=>{const r=c.getBoundingClientRect();slider.value=(e.clientX-r.left)*100/r.width;draw()};
  c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);slide(e)};
  c.onpointermove=e=>{if(c.hasPointerCapture(e.pointerId))slide(e)};
  slider.oninput=draw;once('sampleA',()=>sample(false));once('sampleB',()=>sample(true));sample(false)
 }
 function restore(){
  const {scar,patch,artwork}=ref;
  bench('第四章 · 数字副本','只补回有依据的部分',`
   <div class="labSplit"><canvas id="inkPatch" width="1164" height="672" aria-label="在山石缺口处涂抹，按参照补齐也可使用键盘操作"></canvas>
   <div class="labNote"><h3 id="fixed" aria-live="polite"></h3><p id="patchText">白色裂口与三处小缺口都有完整参照。拖动笔刷，试着沿浅色裂口补回青绿。</p>
    <div class="labActions"><button id="caseUndo">撤销</button><button id="caseBefore" aria-pressed="false">对照原损</button><button id="fill">按参照补齐</button></div><div id="toNext"></div>
   </div></div>`);
  const c=$('inkPatch'),a=c.getContext('2d'),mask=makeCanvas(patch.w,patch.h),m=mask.getContext('2d',{willReadFrequently:true});
  const memory=[];let last=null,original=false;
  m.drawImage(scar,0,0);
  const snap=()=>m.getImageData(0,0,mask.width,mask.height);
  const backup=()=>{memory.push(snap());if(memory.length>40)memory.shift()};
  function alpha(){
   let count=0;const rgba=snap().data;
   for(let i=3;i<rgba.length;i+=4)count+=rgba[i];
   return count
  }
  const all=alpha();
  function paint(pos){
   a.setTransform(3,0,0,3,-978*3,-692*3);a.drawImage(artwork,0,0);
   a.drawImage(original?scar:mask,patch.x,patch.y);
   if(pos&&!original){
    a.beginPath();a.arc(pos[0]+patch.x,pos[1]+patch.y,17,0,Math.PI*2);
    a.lineWidth=1.6;a.strokeStyle='#162922';a.stroke();a.lineWidth=.8;a.strokeStyle='#ffe098';a.stroke()
   }
  }
  function check(){
   const amount=alpha()/all,done=amount<.001;
   if(done)m.clearRect(0,0,mask.width,mask.height);
   $('caseUndo').disabled=!memory.length;
   $('fixed').textContent='补配进度　'+(done?100:Math.floor((1-amount)*100))+'%';
   $('fill').hidden=done;$('toNext').innerHTML=done?gold('去审展签'):'';
   $('patchText').textContent=done?'裂口已合。笔刷只让完整参照在缺损范围内显现，旁边的树与水纹都没有改动。':'拖动笔刷，补回裂口和三个小缺口。未破损区域有蒙版保护，你可以放心落笔。';
   if(done)once('continue',()=>shift.saveStep(12));paint()
  }
  function stroke(e){
   const b=c.getBoundingClientRect(),x=(e.clientX-b.left)/b.width*388+978-patch.x,y=(e.clientY-b.top)/b.height*224+692-patch.y;
   if(last&&!original){
    m.save();m.globalCompositeOperation='destination-out';m.lineWidth=34;m.lineCap='round';
    m.beginPath();m.moveTo(...(last===true?[x,y]:last));m.lineTo(x+.01,y);m.stroke();m.restore();last=[x,y]
   }
   paint([x,y])
  }
  function end(){if(last){last=null;check()}else paint()}
  function beforePic(on){original=on;$('caseBefore').textContent=on?'回到副本':'对照原损';$('caseBefore').setAttribute('aria-pressed',String(on));paint()}
  c.onpointerdown=e=>{if(e.isPrimary){beforePic(false);c.setPointerCapture(e.pointerId);backup();last=true;stroke(e)}};
  c.onpointermove=e=>{if(e.isPrimary)stroke(e)};
  c.onpointerup=c.onpointercancel=c.onpointerleave=end;
  once('caseUndo',()=>{if(memory.length){beforePic(false);m.putImageData(memory.pop(),0,0);check()}});
  once('fill',()=>{beforePic(false);backup();m.clearRect(0,0,mask.width,mask.height);check()});
  once('caseBefore',()=>beforePic(!original));check()
 }

 function curate(){
  desk('开幕前二十分钟 · 展陈组','哪张展签，可以挂出去？',`
   <p>林禾摊开三份校样。“第一批孩子已经在门外了。请你来定稿。”</p>
   <div class="edition">
    <button data-ending="single"><canvas></canvas><b>一舟入画</b><span>展示一只船的原貌。附注红外图中另有船形暗线。</span></button>
    <button data-ending="repaint"><canvas></canvas><b>双舟相迎</b><span>把红外图里的船描回江上，作为已修复的画面展出。</span></button>
    <button data-ending="dual"><canvas></canvas><b>两次落笔</b><span>并置原貌和红外图，邀请观众自己找出不同。</span></button>
   </div><div class="reasonBox" id="result" role="status">选择一份校样，听听沈青的意见。</div>`,'editor');
  const line=window.pigments(ref.artwork).infrared;
  for(const b of stage.querySelectorAll('[data-ending]')){
   const cv=b.querySelector('canvas');cv.width=648;cv.height=306;
   const a=cv.getContext('2d'),key=b.dataset.ending;
   const print=source=>a.drawImage(source,302,561,324,153,0,0,648,306);
   print(ref.artwork);
   if(key==='repaint')print(line);
   if(key==='dual'){a.save();a.beginPath();a.rect(296,0,352,306);a.clip();print(ref.plates.infrared);a.restore();a.fillStyle='#f8d585';a.fillRect(294,0,4,306)}
   b.onclick=()=>{
    for(const el of b.parentElement.children)el.setAttribute('aria-pressed',String(el===b));
    $('result').innerHTML=key==='repaint'?'“再看，江面水纹连着，没有船形的缺损。把线稿描回来，会让孩子以为这只船画完过。”<br>林禾收回了这份校样。请选择一种能分清观察和推测的展法。':
     (key==='single'?'“让观众先看画，再读到它曾有另一种可能。”':'“把两种光下的同一片水并排放，孩子就能自己发现那只空船。”')+gold('签发这份展签');
    if(key!=='repaint')once('continue',()=>{if(state.verdict!==key)delete shift.log().child;state.verdict=key;shift.sfx('stamp');go(13)});
    $('result').scrollIntoView({block:'nearest'})
   }
  }
 }
 function morning(){
  const dual=state.verdict==='dual';
  stage.innerHTML=`<div class="storyCopy finale">${stamp('尾声 · 九时开馆')}<h2>${dual?'两次落笔':'一舟入画'}</h2>
   <p>${dual?'林禾的女儿把手指从彩色图移到红外图。<br>“看，这条船上还没人呢！”':'林禾的女儿读完展签，踮起脚问你。<br>“那，另一只船去哪儿了？”'}<br>你说，“它也许从没驶出过画师的草稿。”</p>
   <div class="recall">${state.guess===0?'昨夜你猜船已损毁。今天，你把没有缺口的江面留了下来。':'昨夜你猜它是底稿。今天，你把推测写进注释，给未来的证据留下余地。'}</div>
   ${gold('看我的展墙','showWall')}
   <div class="after"><button id="caseDownload">保存展签</button><button id="kidsAlbum">画中寻宝</button><button id="freely">自由探画</button><button id="reopen">更换展法</button></div>
   <output id="downloadState" aria-live="polite"></output></div><small class="fiction">虚构故事　·　艺术演绎</small>`;
  once('caseDownload',()=>{
   const btn=$('caseDownload'),out=$('downloadState');btn.disabled=true;out.textContent='正在排印展签…';
   requestAnimationFrame(()=>{
    try{
     const sheet=window.exhibitPrint({...ref,ending:state.verdict,guess:state.guess,signature:shift.log().signature});
     sheet.toBlob(blob=>{
      btn.disabled=false;
      if(!blob){out.textContent='未能生成，请重试';return}
      const a=document.createElement('a');a.download='溪山访隐图-'+(dual?'两次落笔':'一舟入画')+'-展签.png';a.href=URL.createObjectURL(blob);a.click();
      out.textContent='已生成 3840 × 2160 展签';setTimeout(()=>URL.revokeObjectURL(a.href),30000)
     })
    }catch{btn.disabled=false;out.textContent='未能排印，请重试'}
   })
  });
  once('showWall',()=>enter('wall'));once('kidsAlbum',()=>enter('lens'));once('freely',()=>{close();visit()});once('reopen',()=>go(12))
 }
 function hideFile(){
  if(file.hidden)return;
  file.hidden=true;bar.inert=stage.inert=false;previousFocus?.focus?.({preventScroll:true})
 }
 function showFile(){
  previousFocus=document.activeElement;
  file.hidden=false;bar.inert=stage.inert=true;
  const {max,guess}=state;
  const notes=[
   [2,'最初猜想',guess===0?'第二只船也许损毁了。':'也许只是底稿中的一只空舟。'],
   [4,'红外反射','空舟只有轮廓，可见光图中的水面没有船形缺损。'],
   [6,'影像配准','松枝、亭柱对上后还有两重檐线，构图可能改过。'],
   [9,'紫外荧光','柱脚与桥拱有不同的亮斑，年代和材料仍待查证。'],
   [11,'数字比色','明暗与冷暖都影响补色效果。屏幕上的相近颜色无法确定颜料成分。'],
   [12,'数字补配','只在副本的缺损蒙版内显现参照图。保留原始记录，修补才有据可查。'],
   [13,'签发展签',state.verdict==='dual'?'《两次落笔》 · 双图对读':'《一舟入画》 · 原貌附注']
  ].filter(([i])=>i<=max);
  const d=shift.log();
  if(d.called)notes.push([0,'展陈组来电',d.memory?'林禾小时候听父亲说过，要等另一只船。口述只是一条线索。':'林禾照着黑白图写了展签。']);
  if(!d.photos&&d.photoCheckpoint)notes.push([0,'暗房',d.photoCheckpoint+' / 3 张旧照已印好。回到暗房可继续。']);
  if(d.note)notes.push([0,'旧手稿','完整记录写着“舟形墨线，红外可见。是否设色，待考。”']);
  if(d.photos)notes.push([0,'三张旧照','当时拍下的江面只有一只船。旧照无法证明更早的情况。']);
  if(d.found.length)notes.push([0,'寻景相机',d.found.length+' / 4 张画中明信片。']);
  file.innerHTML=`<div class="caseSheet"><button id="dismiss" aria-label="合上卷宗">×</button>${stamp('夜间委托')}<h2>我的卷宗</h2>
  <div class="labActions"><button id="journalRoom">回到修复室</button><button id="journalProof">证据核对　${d.answers.length}/5</button></div>
  <p>画卷章节　${max+1} / ${entries.length}　·　已解锁段落可回看</p>
  <div class="indexList">${entries.map(([i,t])=>'<button '+(i>max?'disabled':'')+' data-go-case="'+i+'" aria-current="'+(i===state.at?'step':'false')+'">'+String(i+1).padStart(2,'0')+'　'+t+'</button>').join('')}</div>
  <h3>随手记　·　${notes.length} 则</h3>
  ${notes.length?notes.map(([,k,t])=>'<p><strong>'+k+'</strong>　'+t+'</p>').join(''):'<p>接下委托，你的猜想和发现就会记在这里。</p>'}
  <div class="sourceNote">委托、人物与场景均属虚构。画作及插图由 AI 辅助绘制，多光谱效果为教学模拟。自由探画的「科学手记」收录成像原理和真实馆藏案例。</div>
  <div class="labActions"><button id="resetStory">从头再来</button><button id="lastStory">${max>state.at?'回到最新进度':'合上卷宗'}</button></div></div>`;
  file.scrollTop=0;
  for(const b of file.querySelectorAll('[data-go-case]'))b.onclick=()=>go(+b.dataset.goCase);
  once('journalRoom',()=>enter());once('journalProof',()=>enter('review'));
  once('dismiss',hideFile);
  once('lastStory',()=>max>state.at?go(max):hideFile());
  once('resetStory',()=>{
   if($('resetStory').textContent!=='确认清空故事进度'){$('resetStory').textContent='确认清空故事进度';return}
   state={...fresh(),muted:state.muted};enter()
  });
  $('dismiss').focus()
 }
 file.onclick=e=>{if(e.target===file)hideFile()};once('caseFile',showFile);
 async function go(n){
  if(!active)return;
  if(n>=12&&!shift.log().approved){enter('review');return}
  state.where='';shift.leave();
  hideFile();const current=++seq;disposing?.();disposing=null;
  state.at=n;state.max=Math.max(state.max,n);save();
  tale.dataset.step=n;art(n);
  const part=chapter(n),scene=sceneText.find(([i])=>i===n);
  $('chapters').innerHTML=book.map(([start,_,title],i)=>'<button aria-label="'+title+'" title="'+title+'" data-chapter="'+start+'" aria-current="'+(part===i?'step':'false')+'" '+(state.max<start?'disabled':'')+'></button>').join('');
  for(const b of $('chapters').children)b.onclick=()=>go(+b.dataset.chapter);
  tale.classList.toggle('atDesk',!scene&&n!==13);
  stage.replaceChildren();stage.scrollTop=0;stage.focus({preventScroll:true});
  if(scene){cinema(scene);if(n>0)prepare();return}
  if(n===1){letter();prepare();prefetch(1);return}
  if(!ref){
   stage.innerHTML='<div class="waitCase" role="status">正在展开画卷…</div>';
   ref=await prepare();if(current!==seq)return;
   if(!ref){stage.innerHTML='<button class="caseGold" id="caseRetry">画卷未载入，重试</button>';once('caseRetry',()=>go(n));return}
  }
  prefetch(names.indexOf(bg(n))+1);
  if(n===3||n===7)scan(n===7);
  if(n===5||n===10){
   bench(n===5?'第二章 · 影像配准':'第四章 · 数字取色',n===5?'让远山与亭台重合':'试一笔山间的颜色','<div id="inset"></div>');
   disposing=(n===5?window.registerBench:window.colorBench)($('inset'),{plates:ref.plates,image:ref.artwork,done:()=>n===5?shift.saveStep(6):go(n+1)})
  }
  if(n===8)verdict();
  if(n===11)restore();
  if(n===12)curate();
  if(n===13)morning()
 }
 save();return {open,close}
};
