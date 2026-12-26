'use strict';
// 每件道具用底图的相对坐标定位，窄屏横移时图与热区共同移动。
window.bindNight=function({get,save,open,go,prepare,media,gold,stamp}){
 const $=id=>document.getElementById(id),stage=$('stage'),tale=$('tale');
 const log=()=>get().shift||(get().shift={found:[],asked:[],answers:[]});
 let stop,turn=0,notice='',pending;
 const foley={};
 function hush(){Object.values(foley).forEach(a=>a.pause())}
 function sfx(k){
  if(get().muted||document.hidden)return;
  const a=foley[k]||(foley[k]=new Audio(window.caseMedia?.[k]||'assets/'+k+'.mp3'));
  a.volume=({ring:.32,drawer:.68,stamp:.48,click:.53,paper:.68})[k];
  a.currentTime=0;a.play().catch(()=>{})
 }
 function leave(){turn++;stop?.();stop=null;clearTimeout(pending);foley.ring?.pause();delete tale.dataset.shift}
 function time(){
  const s=get(),d=log();
  if(s.max>=13)return '09:00';
  if(s.max>=12)return '08:38';
  if(s.max>=9)return '06:12';
  if(s.max>=6)return '02:20';
  if(s.max>=4)return '00:45';
  if(s.max>=2)return '23:05';
  return d.called?'21:26':'21:10'
 }
 function saveStep(n){
  const s=get();s.at=n;s.max=Math.max(s.max,n);
  open('room')
 }
 function hint(){
  const d=log(),s=get();
  if(!d.called)return ['phone','接听电话','展厅来电。有人想在开幕前，往画里再添一只船。'];
  if(s.guess==null)return ['letter','拆开委托函','红绳下压着校样。展签上的四个字，让林禾慌了神。'];
  if(s.max<6)return ['painting',s.max<=2?'入画寻舟':'继续查画',s.max<=2?'对准江面。林禾说，船夫的右上方还有一条空船。':'回到画卷里，核对船影和屋檐。'];
  if(!d.photos&&(!d.note&&d.lead==='film'||d.note))return ['film','洗印底片','同样是黑白影像，旧照和红外图里会有一样的船吗？'];
  if(!d.note)return ['drawer','打开抽屉','林禾只抄了半句话。旧记录藏在右边的抽屉里。'];
  if(s.max<9)return ['painting','追踪荧光','手稿里说“待考”。去桥边看看，是否还有人动过这幅画。'];
  if(s.max<12)return ['painting','修补山石','天亮了，完整的参照图已送到。查验桥右的山石。'];
  if(s.max>=13)return d.found.length<4?['lens','拍摄特写','展厅送来了小观众的寻宝单。你能拍齐四张特写吗？']:['brush','重看展览','第一批观众已进馆。给自己留一张签名展签吧。'];
  return ['brush',d.approved?'签发展签':'提交证据','离开馆还有二十二分钟。林禾等你落笔。']
 }
 const labels={phone:'回拨林禾',letter:'查看来信',painting:'探查画卷',drawer:'拼合记录',film:'暗房印相',lens:'寻景相机',brush:'审签笔',jade:'窗边玉佩',lamp:'台灯'};
 const spots=[
  ['phone',12.2,48,18,24],['letter',16.1,81.3,27,20],['film',88.4,76.5,22,24],
  ['drawer',88.8,38.3,19,27],['painting',52,56,47,25],['lens',41.2,78,14,16],
  ['brush',61,82,21,15],['jade',8,26.4,7,13],['lamp',69.5,18,15,20]
 ];
 function route(k){
  const s=get(),d=log();
  if(k==='letter'){sfx('paper');go(s.guess==null?0:1)}
  if(k==='phone')open('phone');
  if(k==='painting'){
   if(s.guess==null){sfx('paper');go(0)}
   else go(s.at>=2&&s.at<12?s.at:s.max>=12?2:s.max)
  }
  if(k==='film'){sfx('click');open('film')}
  if(k==='drawer'){sfx('drawer');open('drawer')}
  if(k==='lens')open('lens');
  if(k==='brush'){sfx('paper');if(d.approved)go(s.max===13?13:12);else open('review')}
  if(k==='jade')open('jade');
  if(k==='lamp'){d.dim=!d.dim;tale.classList.toggle('lampOff',d.dim);save();$('roomLine').textContent=d.dim?'灯暗下去，雨声仿佛近了些。再碰一下灯罩就能点亮。':hint()[2]}
 }
 function room(){
  const d=log(),s=get(),[focus,action,line]=hint(),morning=s.max>=9;
  tale.classList.toggle('lampOff',!!d.dim);
  const copy=notice||line;notice='';
  const elapsed=time();
  $('shiftTime').textContent=elapsed;
  stage.innerHTML=`<div class="roomTrack"><div class="roomView">
    <img class="roomArt" fetchpriority="high" draggable="false" src="${media(morning?'sunrise':'workshop')}" alt="窗边修复台，左侧有电话和信封，中间是画卷、放大镜和笔，右边是抽屉和底片。">
    <div class="rain" aria-hidden="true"></div><div class="lampGlow"></div>
    ${spots.map(([id,x,y,w,h])=>`<button style="--x:${x}%;--y:${y}%;--w:${w}%;--h:${h}%" class="item ${focus===id?'current':''} ${['letter','film'].includes(id)&&s.max<2?'glint':''}" data-take="${id}" aria-label="${focus===id?action:labels[id]}"><span>${focus===id?action:labels[id]}</span><i></i></button>`).join('')}
   </div></div>
   <div class="roomSubs"><span id="roomLine" role="status">${copy}</span></div>
   <button id="lookAround" aria-pressed="false"><svg viewBox="0 0 28 20"><path d="M1 10Q14-6 27 10Q14 26 1 10Z"/><circle cx="14" cy="10" r="4"/></svg><span>提示</span></button>
   <div class="roomRail"><button id="panLeft" aria-label="向左看">‹</button><button id="panRight" aria-label="向右看">›</button></div>
   <div class="quickPlaces" hidden>${spots.map(([id])=>'<button data-goto="'+id+'">'+(id===focus?action:labels[id])+'</button>').join('')}</div>`;
  const rail=stage.querySelector('.roomTrack'),map=stage.querySelector('.roomView'),pic=stage.querySelector('.roomArt');
  if(!d.called)map.querySelector('[data-take=letter]').setAttribute('aria-label','拆开来信');
  const panTo=()=>{if(!rail.isConnected)return;const el=map.querySelector('.current');rail.scrollLeft=el.offsetLeft+el.offsetWidth/2-rail.clientWidth/2};
  const resize=new ResizeObserver(panTo);resize.observe(map);panTo();
  map.dataset.morning=String(morning);
  if(!morning&&!window.caseMedia){
   if(!pic.complete)map.classList.add('sketch');
   pic.addEventListener('load',()=>map.classList.remove('sketch'),{once:true})
  }
  if(!d.called){const next=new Image();next.fetchPriority='low';next.src=media('lin')}
  map.onpointermove=()=>{map.classList.add('hoverable');map.onpointermove=null};
  pic.onerror=()=>{$('roomLine').textContent='场景载入中断。点击提示，仍能从物件列表继续。';show(true)};
  for(const el of map.querySelectorAll('[data-take]'))el.onclick=()=>route(el.dataset.take);
  for(const el of stage.querySelectorAll('[data-goto]'))el.onclick=()=>route(el.dataset.goto);
  function show(on){
   $('lookAround').setAttribute('aria-pressed',String(on));map.classList.toggle('show',on);
   stage.querySelector('.quickPlaces').hidden=!on;
   $('lookAround').querySelector('span').textContent=on?'收起':'提示';
   $('roomLine').textContent=on?'建议先'+action+'。也可以查看其他物件。':line
  }
  $('lookAround').onclick=()=>show($('lookAround').getAttribute('aria-pressed')==='false');
  const shift=dir=>rail.scrollBy({left:dir*rail.clientWidth*.76,behavior:'smooth'});
  $('panLeft').onclick=()=>shift(-1);$('panRight').onclick=()=>shift(1);
  if(!morning){
   const rain=map.querySelector('.rain');
   for(let i=0;i<38;i++){
    const drop=document.createElement('b');
    drop.style.cssText='left:'+(i*43%101)+'%;animation-duration:'+(1.3+(i%6)*.23)+'s;animation-delay:-'+(i*.427)+'s';
    rain.append(drop)
   }
  }
  if(!d.called){sfx('ring');pending=setTimeout(()=>{if($('ledger').hidden)sfx('ring')},6500)}
  stop=()=>{resize.disconnect();tale.classList.remove('lampOff')};
 }
 function scene(k,t,body,cls=''){
  stage.innerHTML='<div class="nightDesk '+cls+'">'+stamp(k)+'<h2>'+t+'</h2>'+body+'</div>'
 }
 function act(label,fn,host,code){
  const b=document.createElement('button');b.textContent=label;b.onclick=fn;
  if(code)b.dataset.reply=code;host.append(b);return b
 }
 function phone(){
  const d=log(),s=get(),cur=d.called,at=time();
  let request,buttons;
  const topics=[
   ['film','你手里的黑白照片，是什么时候拍的？','这张是父亲在渡口拍的。他从前在馆里管底片。桌上那三张才是当年给画拍的，你能把它们印出来吗？'],
   ['record','谁最先写下了“双舟相迎”？','我。父亲留下的检查记录折坏了，我只读到“舟形墨线”。剩下的纸片……应该在你右手的抽屉里。'],
   ['memory','你为什么这么想让两只船相遇？','小时候父亲带我看画，总叫我等另一只船。我以为他见过完整的画。明天我也要带女儿来，她一定会问同样的问题。']
  ];
  const opening=!cur?'你到了吗？我是展陈组的林禾。印厂刚送来两百张展签，写着“双舟相迎”。可是，画上只有一只。你能帮我把另一只找回来吗？':
   s.max>=13?'刚才我女儿跑来，说要自己找那只船。她连放大镜都借好了。谢谢你给她留了这个问题。':
   d.photos&&d.note?'我把父亲写的“待考”两个字念了好多遍。原来他说的“等”，是等我们找到更多证据。现在还来得及改展签。':
   d.note?'“是否设色，待考”……我漏掉了最要紧的半句。你能再把老底片上的船数给我听吗？':
   d.photos?'旧照片也只有一只船？那父亲为什么会在纸上画两只？翻翻右手的抽屉，也许还有他当年的记录。':
   s.max>=4?'空船的确在红外图里？我把印厂的电话先压住了。你还需要什么？':'我还在展厅。你听，外面的雨好大。有什么要问我的吗？';
  function say(text){
   stage.innerHTML='<div class="storyCopy conversation">'+stamp('展陈组 · '+at)+'<h2>林禾</h2><p class="linWords" aria-live="polite"></p><div class="responses"></div></div><small class="fiction">虚构故事　·　艺术演绎</small>';
   request=stage.querySelector('.linWords');request.textContent=text;buttons=stage.querySelector('.responses');stage.scrollTop=0
  }
  function talk(id){
   const row=topics.find(t=>t[0]===id);
   if(id&&!d.asked.includes(id)){d.asked.push(id);if(id==='memory')d.memory=true;if(id!=='memory')d.lead=id;save()}
   say(row?row[2]:opening);
   for(const [key,label] of topics)if(key!==id&&!d.asked.includes(key))act(label,()=>talk(key),buttons,key);
   if(id&&d.asked.length===3)act('再问一遍',()=>{d.asked=[];talk()},buttons,'more');
   act(s.guess==null?'我先拆开信，核对校样。':'先挂了，我回桌边看一看。',()=>{sfx('paper');if(s.guess==null)go(0);else open('room')},buttons,'bye');
   if(d.asked.length===3&&!id)act('再听听父亲的事',()=>talk('memory'),buttons,'memory')
  }
  d.called=true;save();talk()
 }
 function jade(){
  const d=log();
  scene('窗边 · 青玉坠','藏在玉佩后的纸条','<article class="caseLetter"><div>给今晚值守的人</div><p>给孩子们留个寻宝游戏吧。带上那支放大镜，找一行雁、一根桨、一株松、一弯桥。按下快门，让他们看见平常会错过的东西。</p><footer>沈青　<span>青</span></footer></article><div class="returnRow">'+gold(d.found.length===4?'翻看相册':'拿起放大镜','takeLens')+'</div>','narrow');
  $('takeLens').onclick=()=>open('lens')
 }
 function lens({artwork}){
  const d=log(),picks=[
   [267,229,'雁阵','三点墨，斜过远山上方。','同一只雁的翼尖，可以用来检查不同影像是否对齐。'],
   [405,653,'船桨','船夫用它撑开水纹。','水面上细长的斜线是桨。先辨清它，才不会把倒影算成船。'],
   [1526,273,'松枝','朱亭背后，它的枝条横过天空。','枝杈的交点容易辨认，可和远处的雁翼一起核对影像。'],
   [882,764,'石桥','水从一道半圆的门里流过。','桥栏的石柱能作配准参照。看远近几处，比只对一处更可靠。']
  ];
  scene('给小观众的寻宝游戏 · 选拍','收集四张画中明信片',`
   <div class="labArea labSplit capture">
    <div><canvas id="finder" width="1672" height="941" tabindex="0" aria-label="拖动取景圈，方向键移动，回车拍照"></canvas><div class="miniShots"></div></div>
    <div class="labNote"><h3 id="shotTitle"></h3><p id="shotText" role="status"></p>
     <div class="labActions"><button id="focusHere">帮我定位</button><button id="camera">按下快门</button></div>
     <div class="returnRow" id="albumReady" hidden>${gold('保存四联明信片','downloadAlbum')}</div>
     <button id="leaveLens">收起放大镜　→</button></div>
   </div>`);
  const cv=$('finder'),a=cv.getContext('2d'),bar=stage.querySelector('.miniShots');
  let x=700,y=514,next=0,frame;
  const clamp=(n,cap)=>Math.min(cap,Math.max(0,n));
  function draw(){
   a.drawImage(artwork,0,0);
   a.fillStyle='#071a1c44';a.fillRect(0,0,1672,941);
   a.save();a.beginPath();a.arc(x,y,155,0,Math.PI*2);a.clip();
   a.drawImage(artwork,-x,-y,3344,1882);a.restore();
   a.lineWidth=13;a.strokeStyle='#221c0f';a.stroke();a.lineWidth=6;a.strokeStyle='#ffdb8a';a.stroke();
   a.beginPath();a.moveTo(x-14,y);a.lineTo(x+14,y);a.moveTo(x,y-14);a.lineTo(x,y+14);
   a.lineWidth=3;a.strokeStyle='white';a.stroke();frame=null
  }
  function update(){
   const rest=picks.findIndex((p,i)=>!d.found.includes(i));
   next=rest>=0?rest:0;
   $('shotTitle').textContent=rest>=0?'找一找 · '+picks[next][2]+'　'+d.found.length+'/4':'四景齐了　4/4';
   $('shotText').textContent=rest>=0?picks[next][3]+' 移动圆镜，把它对准镜心，再按快门。':'林禾把照片夹进导览册，给孩子们留了一个新问题。把两张画叠起来，怎么知道它们对齐了？';
   $('albumReady').hidden=rest>=0;$('camera').parentNode.hidden=rest<0;
   bar.replaceChildren();
   picks.forEach(([u,v,name],i)=>{
    const got=d.found.includes(i);
    const b=act(name,()=>{if(got){x=u;y=v;draw();$('shotText').textContent=picks[i][4]}else{next=i;$('shotTitle').textContent='找一找 · '+name;$('shotText').textContent=picks[i][3]}},bar);
    if(got){
     const t=document.createElement('canvas');t.width=284;t.height=132;t.getContext('2d').drawImage(artwork,u-142,v-66,284,132,0,0,284,132);b.prepend(t)
    }
   })
  }
  function take(){
   sfx('click');
   const hit=picks.findIndex(([u,v])=>Math.hypot(x-u,y-v)<114);
   if(hit<0){$('shotText').textContent='镜头偏了些。'+picks[next][3]+' 也可以用“帮我定位”对焦。';return}
   if(!d.found.includes(hit)){d.found.push(hit);save()}
   cv.animate([{filter:'brightness(1.9)'},{filter:'brightness(1)'}],{duration:260});update();
   $('shotText').textContent=picks[hit][4]+(d.found.length<4?' 下一张，'+picks[next][3]:' 四张照片都可以带走了。')
  }
  const move=e=>{const r=cv.getBoundingClientRect();x=clamp((e.clientX-r.left)*1672/r.width,1672);y=clamp((e.clientY-r.top)*941/r.height,941);if(!frame)frame=requestAnimationFrame(draw)};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);move(e)};
  cv.onpointermove=move;
  cv.onkeydown=e=>{
   const key={ArrowUp:[0,-30],ArrowRight:[30,0],ArrowDown:[0,30],ArrowLeft:[-30,0]}[e.key];
   if(key){e.preventDefault();x=clamp(x+key[0],1672);y=clamp(y+key[1],941);draw()}
   if(e.key==='Enter')take()
  };
  $('camera').onclick=take;$('focusHere').onclick=()=>{[x,y]=picks[next];draw()};
  $('leaveLens').onclick=()=>open('room');
  $('downloadAlbum').onclick=()=>{
   const sheet=document.createElement('canvas');sheet.width=3840;sheet.height=2160;
   const q=sheet.getContext('2d');q.fillStyle='#102926';q.fillRect(0,0,3840,2160);
   q.strokeStyle='#ba9556';q.lineWidth=3;q.strokeRect(56,56,3728,2048);
   q.textAlign='center';q.fillStyle='#ffda95';q.font='120px KaiTi,STKaiti,serif';q.fillText('溪 山 拾 景',1920,214);
   picks.forEach(([u,v,title],i)=>{
    const left=140+i%2*1820,top=310+Math.floor(i/2)*850;
    q.fillStyle='#efd7aa';q.fillRect(left,top,1740,798);
    q.drawImage(artwork,Math.min(u-180,1312),v-66,360,132,left+24,top+24,1692,620);
    q.font='81px KaiTi,STKaiti,serif';q.fillStyle='#412710';q.fillText('其'+['一','二','三','四'][i]+'　'+title,left+870,top+748)
   });
   q.fillStyle='#e8c88f';q.font='42px SimSun,serif';q.fillText('画里还有一幅画　·　取自 AI 辅助绘制的教学图《溪山访隐图》',1920,2052);
   sheet.toBlob(blob=>{if(!blob)return;const a=document.createElement('a');a.download='溪山拾景-四联明信片.png';a.href=URL.createObjectURL(blob);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)})
  };
  update();draw();stop=()=>cancelAnimationFrame(frame)
 }
 function review(ref){
  const s=get(),d=log();
  const questions=[
   ['“双舟相迎”是怎么写出来的？','旧手稿','林禾抄了“舟形墨线”，却漏掉“是否设色，待考”。','drawer',d.note],
   ['从前拍照时，江面有几只船？','旧照片','那次拍摄时，表面可辨一舟。更早的样子仍然未知。','film',d.photos],
   ['哪份影像能看出第二条船的轮廓？','红外图','船篷、船舷和桨都出现了，仍不能确定曾经设色。','painting',s.max>=4],
   ['什么提示柱脚和桥拱的材料可能有差别？','荧光图','亮斑值得进一步调查，无法据此认定有人盖住了船。','painting',s.max>=9],
   ['什么能限定山石补色的范围？','完整参照','有明确参照的四处缺损可以在副本上补配。江面没有船形缺口。','painting',s.max>=12]
  ];
  const current=questions.findIndex((_,i)=>!d.answers.includes(i));
  const ready=questions.every(q=>q[4])&&d.called;
  const exhibit=(b,i)=>{
   const t=document.createElement('canvas');t.width=384;t.height=204;const a=t.getContext('2d');
   if(i===0){
    a.fillStyle='#e1be84';a.fillRect(0,0,384,204);a.fillStyle='#42291c';a.font='40px KaiTi,serif';
    a.fillText('舟形墨线，',36,77);a.fillText('红外可见。',61,138);a.strokeStyle='#a2391a';a.lineWidth=5;a.strokeRect(289,121,54,56);a.fillStyle=a.strokeStyle;a.fillText('存',296,163)
   }else{
    if(i===1)a.filter='sepia(.55) grayscale(.84)';
    const img=[null,ref.artwork,ref.plates.infrared,ref.plates.uv,ref.artwork][i];
    a.drawImage(img,...(i===3?[1225,431,242,129]:i===4?[978,691,390,207]:[298,548,339,180]),0,0,384,204)
   }
   b.prepend(t)
  };
  scene('展签复核 · 展陈组连线',ready?'林禾在等你的证据':'还差哪些证据？',`
   <div class="caseReview"><p class="queryLine" id="queryLine"></p>
    <div class="proofRail"></div><div id="caseVerdict" aria-live="polite"></div>
    <div class="returnRow" id="proofAction"></div></div>`,'reviewDesk');
  const rail=stage.querySelector('.proofRail'),result=$('caseVerdict'),row=$('proofAction');
  function answer(i){
   if(!questions[i][4]){route(questions[i][3]);return}
   if(!ready){result.textContent=questions[i][2];return}
   if(i!==current){
    result.textContent='这份材料回答了另一个问题。'+questions[i][2];return
   }
   d.answers.push(i);save();sfx('stamp');
   review(ref);
   if(d.answers.length<5)$('caseVerdict').textContent='已核实　·　'+questions[i][2]
  }
  for(const i of [2,4,0,3,1]){
   const q=questions[i],correct=d.answers.includes(i);
   const b=act(q[4]?q[1]:'去查'+q[1],()=>answer(i),rail);
   b.dataset.proof=i;b.disabled=correct;
   if(q[4])exhibit(b,i);else b.insertAdjacentHTML('afterbegin','<span class="gapProof">待 查</span>');
   if(correct)b.insertAdjacentHTML('afterbegin','<i>核</i>')
  }
  if(!ready){
   $('queryLine').textContent='点选待查的材料，回到对应的现场。';
   result.textContent=!d.called?'先接听展陈组的电话。':'展签只能写有证据支持的内容。收齐后，林禾有五个问题要请你核对。';
   act('回修复室',()=>open('room'),row);return
  }
  if(current>=0){
   $('queryLine').textContent='林禾　·　'+questions[current][0];
   result.textContent='选一份最直接的材料交给林禾。　'+current+' / 5';return
  }
  $('queryLine').textContent='“我知道该怎么改了。请你在展签上留个名字吧。”';
  result.innerHTML='<label>署名　<input type="text" id="signName" maxlength="8" placeholder="夜班修复师" autocomplete="off"></label><small>可用化名，仅保存在本机和导出的展签上。</small>';
  $('signName').value=d.signature||'';
  row.innerHTML=gold('落印，审定展签','approve');
  $('approve').onclick=()=>{
   d.signature=$('signName').value.trim()||'夜班修复师';d.approved=true;save();sfx('stamp');go(12)
  }
 }
 function wall(ref){
  const d=log(),dual=get().verdict==='dual';
  scene('九时零五分 · 第一位小观众',dual?'在两种光之间':'一只船的展签',`
   <div class="wallPair">
    <button id="wallPrint" aria-label="放大查看署名展签"><small>轻点放大</small></button>
    <div id="youngGuest"></div>
   </div><div class="returnRow"><button id="wallReturn">回到开幕现场　→</button></div>`,'wallDesk');
  const sheet=window.exhibitPrint({...ref,ending:get().verdict,guess:get().guess,signature:d.signature});
  const host=$('youngGuest'),view=$('wallPrint');
  view.prepend(sheet);
  const zoom=document.createElement('dialog');
  zoom.className='proofZoom';zoom.innerHTML='<button autofocus>收起展签　×</button><div></div>';tale.append(zoom);
  zoom.querySelector('button').onclick=()=>zoom.close();
  zoom.onclose=()=>view.prepend(sheet);
  zoom.addEventListener('keydown',e=>e.stopPropagation());
  view.onclick=()=>{zoom.querySelector('div').append(sheet);zoom.showModal()};
  stop=()=>{zoom.close();zoom.remove()};
  $('wallReturn').onclick=()=>go(13);
  function response(i){
   d.child=i;save();host.replaceChildren();
   const text=document.createElement('p'),title=document.createElement('h3');
   title.textContent=i?'小满伸出手指':'她望着江面，摇了摇头';
   text.textContent=i?'“我知道了。可以把我想的那只船，画在自己的纸上！”她借走一支铅笔，给那只空篷添了一位戴眼镜的女孩。':'“可是，能看见线，就表示它真的涂过颜色吗？”你看看展签，又看看她手里的铅笔。';
   host.append(title,text);
   if(!i){act('和她再看一眼两种影像',ask,host);return}
   const p=document.createElement('p');p.className='heNote';
   p.textContent=d.memory?'林禾轻声说，“小时候，我也给这只空船画过一个人。是我父亲。”':'林禾在展签背后留了一行字。“谢谢你。今天这条江上，终于有了她自己的船。”';
   host.append(p);act('再听一遍她的问题',ask,host)
  }
  function ask(){
   host.innerHTML='<h3>小满抬头问你</h3><p>“妈妈说外公等过另一只船。你们找到了，为什么不把它画回去呢？”</p>';
   act('因为它画完以后，已经褪色了。',()=>response(0),host);
   act('我们找到了线，还不知道它有没有上过色。',()=>response(1),host)
  }
  if(d.child===1)response(1);else ask()
 }
 async function render(k){
  const now=turn;
  tale.dataset.shift=k;
  const d=log();
  if(k==='room'){room();return}
  if(k==='phone'){phone();return}
  if(k==='jade'){jade();return}
  stage.innerHTML='<div class="waitCase" role="status">正在取出档案…</div>';
  const ref=k==='drawer'?{}:await prepare();if(now!==turn)return;
  if(!ref){
   stage.innerHTML=gold('档案未载入，重试','tryCase');$('tryCase').onclick=()=>open(k);return
  }
  if(k==='wall'&&d.approved){wall(ref);return}
  if(k==='review'){review(ref);return}
  if(k==='lens'){lens(ref);return}
  const photo=k==='film';
  scene(photo?'暗房 · 模拟接触印相':'旧档案 · 纸页复原',photo?'暗房里的三张旧照':'手稿里遗失的半句话','<div id="annex" class="labArea"></div>');
  const key=photo?'photoCheckpoint':'noteCheckpoint';
  stop=(photo?window.darkBench:window.fragmentBench)($('annex'),{...ref,sfx,resume:d[key],checkpoint:v=>{d[key]=v;save()},done:()=>{
   if(now!==turn)return;
   delete d[key];d[photo?'photos':'note']=true;sfx('stamp');
   notice=photo?'旧照已入卷。那时水面只有一只船。':'手稿已入卷。林禾漏抄的两个字是“待考”。';
   save();open('room')
  }})
 }
 return {render,leave,hush,saveStep,sfx,log,hint}
};
