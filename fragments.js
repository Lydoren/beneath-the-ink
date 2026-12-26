// 一张虚构的旧检测记录。每条撕边只生成一次，供相邻的两片纸共用。
window.fragmentBench = function fragmentBench(host,{done,sfx,resume,checkpoint}) {
  const root=document.createElement('div');
  root.className='fragBench';
  root.innerHTML=`
   <style>
    .fragBench{container:frag / inline-size;width:100%;min-width:0;color:#f5eacb;text-align:left;font:500 16px/1.6 var(--song,"Songti SC",SimSun,serif);letter-spacing:.025em}
    .fragBench *{box-sizing:border-box}
    .fragBench [hidden]{display:none!important}
    .fragBench .fgGrid{display:grid;align-items:center;grid-template-columns:minmax(0,2.12fr) minmax(234px,1fr);gap:clamp(16px,2.6cqw,38px)}
    .fragBench .fgGrid>div{min-width:0}
    .fragBench .fgDesk{position:relative;aspect-ratio:1730/940;width:100%;isolation:isolate;overflow:hidden;border:1px solid #ac8754;background:repeating-linear-gradient(38deg,#f9dcb507 0px 1px,transparent 1px 4px),repeating-linear-gradient(145deg,#0002 0px 1px,transparent 1px 4px),radial-gradient(ellipse at 52% 35%,#38473c,#1a2a27 70%,#0c1a18);box-shadow:inset 0 0 35px #020d0c88;user-select:none;touch-action:none;-webkit-touch-callout:none}
    .fragBench .fgDesk::before{content:"";position:absolute;inset:2.8%;border:1px solid #d0a56165;pointer-events:none}
    .fragBench .fgDesk button{appearance:none;padding:0;margin:0;background:none!important;border:0;position:absolute;display:block;left:0;top:0;width:19.65318%;height:78.7234%;cursor:grab;isolation:isolate;outline:none;box-shadow:none;touch-action:none;transition:transform .34s cubic-bezier(.19,.78,.22,1.13);color:#efce8f;-webkit-tap-highlight-color:transparent}
    .fragBench .fgDesk button.fgDrag{cursor:grabbing;z-index:6;transition:none}
    .fragBench .fgDesk canvas{display:block;width:100%;max-width:none;height:100%;border:0;pointer-events:none;filter:drop-shadow(2px 4px 4px #0008);transition:filter .16s}
    .fragBench .fgDesk button:not(:disabled):hover canvas{filter:contrast(1.06) brightness(1.05) drop-shadow(0 4px 5px #0008)}
    .fragBench .fgDesk button:is(.fgPick,.fgDrag,:focus-visible) canvas{filter:drop-shadow(0 0 2px #ffefa5) drop-shadow(0 0 7px #e4ab38) brightness(1.09)}
    .fragBench .fgDesk button.fgTarget canvas{filter:drop-shadow(0 0 3px #a7ffe3) brightness(1.04)}
    .fragBench .fgDesk button:disabled{opacity:1;cursor:default}
    .fragBench .fgDesk button:disabled canvas{filter:none}
    .fragBench .fgDesk .fgRestored{position:absolute;inset:8.51% 13.873% auto auto;z-index:5;width:72.254%;height:74.468%;clip-path:inset(1.1% .68%);pointer-events:none;opacity:0;filter:none}
    .fragBench[data-solved=true] .fgRestored{transition:opacity .76s .4s;opacity:.92}
    .fragBench .fgDesk .fgNumber{position:absolute;left:0;bottom:3.7%;font:500 clamp(12px,2.18cqw,31px)/1.15 Georgia,serif;min-width:1.35em;text-align:center;transform:translateX(-50%);color:#f2d092;pointer-events:none;transition:left .3s}
    .fragBench .fgDesk .fgNumber.fgJoined{color:#91e2c8}
    .fragBench .fgDesk .fgJoined::after{content:"";position:absolute;width:.4em;height:.4em;transform:rotate(45deg);left:-.18em;top:.36em;background:#a9efd6}
    .fragBench .fgInfo{font-size:clamp(15px,1.78cqw,32px);display:grid;gap:1em}
    .fragBench .fgHead{display:flex;align-items:center;justify-content:space-between;gap:.5em;flex-wrap:wrap;border-bottom:1px solid #ae8b555e;color:#efd08c;font-size:.92em;padding-bottom:.5em}
    .fragBench .fgInfo h3{font:600 1.32em/1.36 var(--kai,"KaiTi","Songti SC",serif);margin:0 0 .42em;color:#ffebc7;letter-spacing:.055em}
    .fragBench .fgInfo p{line-height:1.68;letter-spacing:.022em;color:#e3e6d8;font-size:1em;margin:0}
    .fragBench .fgInfo blockquote{font:500 1.16em/1.6 var(--kai,"KaiTi",serif);color:#ffe5ae;border-left:1px solid #c59553;padding-left:.7em;margin:.6em 0;letter-spacing:.06em}
    .fragBench .fgFeedback{font-size:.89em;color:#9cdccf;line-height:1.55;min-height:3.1em}
    .fragBench .fgTools{display:flex;align-items:center;gap:.55em;flex-wrap:wrap}
    .fragBench .fgTools button{min-height:42px;padding:.5em .75em;display:inline-flex;align-items:center;justify-content:center;border:1px solid #ba945e;background:#172d29;color:#ffdc97;font:500 .92em/1.35 var(--song,"Songti SC",serif);letter-spacing:.05em;cursor:pointer;user-select:none}
    .fragBench .fgTools button:hover{filter:brightness(1.22)}
    .fragBench .fgTools button:disabled{opacity:.48;cursor:default}
    .fragBench .fgTools button:focus-visible{outline:2px solid #ffeeaa;outline-offset:2px}
    .fragBench .fgTools .fgNext{color:#132724;background:linear-gradient(108deg,#d8a755,#f9d998 66%,#eec884);padding:.62em 1.3em}
    .fragBench .fgTools .fgRestart{padding:.55em}
    @container frag (max-width:700px){
      .fragBench .fgGrid{display:block}
      .fragBench .fgDesk{max-width:500px;margin:auto}
      .fragBench .fgInfo{margin-top:1em;gap:.72em}
      .fragBench .fgInfo h3{font-size:1.24em;margin-bottom:.23em}
      .fragBench .fgInfo p{line-height:1.54}
      .fragBench .fgFeedback{min-height:1em}
      .fragBench .fgTools button{flex:1}
    }
    @container frag (max-width:350px){
      .fragBench .fgInfo{font-size:14px}
      .fragBench .fgDesk .fgNumber{bottom:2.6%;font-size:11px}
    }
    @media(prefers-reduced-motion:reduce){.fragBench *{transition:none!important}}
   </style>
   <div class="fgGrid">
    <div class="fgDesk" role="group" aria-label="旧记录的五片残页，拖动或点选两片交换位置。也可用方向键选择，按回车拿起或放下。"></div>
    <div class="fgInfo">
     <div class="fgHead"><span>旧检测记录 · 虚构档案</span><output></output></div>
     <div class="fgRead" aria-live="polite"></div>
     <div class="fgFeedback" role="status"></div>
     <div class="fgTools">
      <button type="button" class="fgHint">提示</button>
      <button type="button" class="fgUndo">撤销</button>
      <button type="button" class="fgAssist">帮拼一片</button>
      <button type="button" class="fgNext" hidden>收起手稿 →</button>
      <button type="button" class="fgRestart" hidden>重拼</button>
     </div>
    </div>
   </div>`;
  host.append(root);
  const $=selector=>root.querySelector(selector);
  const board=$('.fgDesk'),read=$('.fgRead'),feed=$('.fgFeedback');
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  // 起伏、纤维与印泥均按纸页坐标生成。重拼后裂口仍在相同位置。
  let seed=9832;
  const rnd=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  function manuscript(){
    const sheet=canvas(1250,700),g=sheet.getContext('2d');
    const base=g.createRadialGradient(573,300,85,685,361,745);
    base.addColorStop(0,'#f9e2b4');base.addColorStop(.72,'#efd29b');base.addColorStop(1,'#c8985c');
    g.fillStyle=base;g.fillRect(0,0,1250,700);
    for(let i=0;i<76;i++){
      const x=rnd()*1250,y=rnd()*700,r=22+rnd()*148;
      const blot=g.createRadialGradient(x,y,0,x,y,r);
      blot.addColorStop(0,i%3?'#8b471409':'#ffe4ab48');blot.addColorStop(1,'#885a1100');
      g.fillStyle=blot;g.fillRect(x-r,y-r,r*2,r*2)
    }
    // 旧纸背面的透字、针眼和装订边。
    g.fillStyle='#784b2b0b';g.font='42px KaiTi,serif';
    for(let i=0;i<6;i++)g.fillText('登 记  档 案　·　江 面 局 部  检 查  备 忘',180+rnd()*40,74+i*111);
    g.strokeStyle='#86512799';g.lineWidth=2;g.strokeRect(55,47,1140,607);
    g.lineWidth=1;g.strokeRect(63,55,1124,591);
    for(const y of [131,403,524]){
      g.beginPath();g.moveTo(64,y);g.lineTo(1187,y);g.stroke()
    }
    for(const y of [163,351,532]){
      g.beginPath();g.arc(27,y,10,0,Math.PI*2);g.fillStyle='#764e2760';g.fill();
      g.beginPath();g.arc(27,y,7,0,Math.PI*2);g.fillStyle='#413523';g.fill()
    }
    const kai='KaiTi,"Kaiti SC",STKaiti,FangSong,SimSun,serif';
    g.fillStyle='#633f24';g.textBaseline='middle';
    g.font='500 42px '+kai;g.fillText('溪山访隐图　　江面局部',103,96);g.fillText('检 字　〇 七',870,96);
    g.strokeStyle='#6c391e';g.beginPath();g.moveTo(799,55);g.lineTo(799,131);g.stroke();
    // 与红外教学片相同的船形，手抄重线只出现在记录上。
    g.save();g.translate(607,259);g.scale(7,6.25);g.translate(-527,-619);
    g.lineCap='round';g.lineJoin='round';
    const brush=(path,w,alpha)=>{
      const p=new Path2D(path);
      for(let i=0;i<8;i++){
        g.save();g.translate((rnd()-.5)*w*1.2,(rnd()-.5)*w*1.4);
        g.strokeStyle='#291f15';g.globalAlpha=alpha*(.16+rnd()*.24);g.lineWidth=w*(.28+rnd()*.59);g.stroke(p);g.restore()
      }
    };
    g.fillStyle='#75533329';g.fill(new Path2D('M499 627 Q500 607 511 606 Q529 603 546 606 Q557 609 555 627Z'));
    g.fillStyle='#39271888';g.fill(new Path2D('M536 627 Q542 587 554 622 L554 627Z'));
    brush('M471 622 Q493 628 518 628 Q562 629 585 623 L578 630 Q575 633 570 633 Q530 638 484 632 Q478 631 471 622',1.86,.9);
    brush('M481 629 C504 632 551 635 579 627 M490 624 L503 625 M553 625 L575 623',1.32,.65);
    brush('M500 627 C501 616 504 607 511 606 Q530 603 546 606 C553 607 555 619 555 627',1.83,.97);
    brush('M535 627 C536 608 544 602 549 609 Q554 615 553 626 M539 627 Q540 603 550 613',1.61,.86);
    brush('M508 627 C508 616 511 608 517 606 M520 627 Q521 607 529 605 M525 627 Q526 609 534 606',1.08,.63);
    brush('M505 613 Q514 610 537 611 M503 620 C511 618 526 619 534 619 M548 610 L542 625 M551 615 L546 626',.87,.51);
    brush('M500 620 L498 628 M477 622 L477 625 M562 621 L562 627 M557 614 L585 636 M577 631 L587 637',1.37,.92);
    brush('M461 634 Q485 634 501 637 M534 639 L573 636 M509 638 L530 638 M483 639 L490 639 M452 626 L468 627 M585 631 L603 630',1.05,.32);
    g.restore();
    function write(text,y,step){
      g.fillStyle='#241907';g.font='600 90px '+kai;
      for(let i=0;i<text.length;i++){
        g.save();g.translate(121+step*i+rnd()*5,y+rnd()*8-4);g.rotate((rnd()-.5)*.13);
        g.globalAlpha=.8+rnd()*.18;g.fillText(text[i],0,0);g.restore()
      }
    }
    write('舟形墨线，红外可见。',471,104);write('是否设色，待考。',589,101);
    g.save();g.translate(1018,583);g.rotate(-.08);g.fillStyle='#9c2716d6';g.fillRect(-98,-50,196,100);
    g.strokeStyle='#a73823';g.lineWidth=4;g.strokeRect(-105,-57,210,114);
    g.font='600 77px '+kai;g.fillStyle='#f5c58a';g.fillText('存档',-76,3);
    for(let i=0;i<580;i++)g.fillRect(rnd()*209-105,rnd()*114-57,rnd()*5,rnd()*2.5);
    g.restore();
    for(let i=0;i<15020;i++){
      const x=rnd()*1250,y=rnd()*700;
      g.fillStyle=i%2?'#97542e24':'#fff1cb42';g.fillRect(x,y,rnd()*7,rnd()*1.6)
    }
    for(let i=0;i<590;i++){
      g.beginPath();g.arc(rnd()*1250,rnd()*700,rnd()**5*5+.75,0,Math.PI*2);g.fillStyle='#965d243d';g.fill()
    }
    return sheet
  }
  const sheet=manuscript(),pieces=[],labels=[];
  const names=['有装订孔的左边','船头和半边篷顶','正中的篷顶','带半枚红印的船桨','带半枚红印的右边'];
  function makeEdge(i){
    // 内撕边的几组折线互不相同，线两侧共用一组毛边。
    const x=i*250,points=[];
    let a=rnd()*45-22,b=rnd()*56-28;
    for(let y=0;y<=700;y+=2){
      if(y&&y%70===0){a=b;b=rnd()*56-28}
      const bend=(i===0||i===5)?0:a+(b-a)*(y%70)/70;
      points.push([x+bend+(rnd()-.5)*12,y])
    }
    return points
  }
  const edges=Array.from({length:6},(_,i)=>makeEdge(i));
  for(let i=0;i<5;i++){
    const b=document.createElement('button'),tag=document.createElement('span');
    const c=canvas(340,740),g=c.getContext('2d'),p=new Path2D();
    g.translate(45-i*250,20);p.moveTo(...edges[i][0]);
    for(const [x,y] of edges[i])p.lineTo(x,y);
    for(let x=i*250;x<(i+1)*250;x+=3)p.lineTo(x,700-rnd()*5);
    for(const [x,y] of edges[i+1].slice().reverse())p.lineTo(x,y);
    for(let x=(i+1)*250;x>i*250;x-=3)p.lineTo(x,rnd()*5);
    p.closePath();g.clip(p);g.drawImage(sheet,0,0);
    g.strokeStyle='#67412344';g.lineWidth=15;g.stroke(p);
    g.strokeStyle='#fff0caeb';g.lineWidth=8;g.stroke(p);
    g.strokeStyle='#b7985e99';g.lineWidth=2;g.stroke(p);
    b.type='button';b.append(c);board.append(b);pieces.push(b);
    tag.className='fgNumber';tag.setAttribute('aria-hidden','true');tag.textContent=i+1;board.append(tag);labels.push(tag)
  }
  sheet.className='fgRestored';sheet.setAttribute('aria-hidden','true');board.append(sheet);
  const initial=[2,4,1,0,3],memory=[];
  let order=initial.slice(),picked=-1,grab,solved=false,ended=false;
  const coordinates=[];
  const count=()=>order.slice(1).filter((id,i)=>id===order[i]+1).length;
  const slot=id=>order.indexOf(id)+1;
  const sound=()=>sfx?.('paper');
  function layout(){
    checkpoint?.(order.slice());
    solved=count()===4;root.dataset.solved=String(solved);
    $('output').textContent=solved?'四道撕口已合':'撕口　'+count()+' / 4';
    $('.fgUndo').disabled=!memory.length;
    for(const selector of ['.fgHint','.fgUndo','.fgAssist'])$(selector).hidden=solved;
    $('.fgRestart').hidden=$('.fgNext').hidden=!solved;
    if(solved){
      read.innerHTML='<h3>林禾漏抄了后半句</h3><blockquote>舟形墨线，红外可见。<br>是否设色，待考。</blockquote><p>老记录只说看见了线条。林禾却在展签上写了“双舟相迎”。</p>';
      feed.textContent='把记录留作线索。船有没有画完，还得回到画面上查证。'
    }
    // 连续的碎片以整组的中点为锚吸附，不改变左右顺序。
    for(let i=0;i<5;){
      let j=i;while(j<4&&order[j+1]===order[j]+1)j++;
      for(let k=i;k<=j;k++){
        const id=order[k],b=pieces[id],tag=labels[k],cluster=j>i;
        const cx=205+330*k+((i+j)*.5-k)*80;
        const cy=430+(cluster?0:[-7,22,0,-16,13][id]);
        const angle=cluster?0:[-2.3,1.4,-.8,2.1,-1.2][id];
        const lift=id===picked;
        const transform='translate('+((cx-170)/340*100)+'%,'+((cy-370-(lift?45:0))/740*100)+'%) rotate('+angle+'deg)';
        coordinates[id]={cx,cy,transform};
        b.style.transform=transform;b.classList.toggle('fgPick',lift);b.style.zIndex=lift?3:1;
        b.setAttribute('aria-label','第'+(k+1)+'片，'+names[id]+(cluster?'，撕口相连':''));
        b.setAttribute('aria-pressed',String(lift));b.disabled=solved;
        tag.style.left=cx/1730*100+'%';tag.classList.toggle('fgJoined',cluster);
        tag.hidden=solved;
        // 保留 DOM 的初始次序，用方向键与位置号按视觉次序导航。
        b.tabIndex=k===0?0:-1
      }
      i=j+1
    }
  }
  function start(prior){
    picked=-1;order=(Array.isArray(prior)&&prior.slice().sort().join('')==='01234'?prior:initial).slice();memory.length=0;
    read.innerHTML='<h3>纸边能对上吗？</h3><p>值班员递来五片残页。“林禾写展签时，翻过这份记录。”</p>';
    feed.textContent='拖动一片盖到另一片上交换位置，也可依次点两片。撕口吻合会自动吸附。';
    layout()
  }
  function exchange(a,b){
    if(solved||a<0||b<0||a===b)return;
    const i=order.indexOf(a),j=order.indexOf(b),old=count();
    memory.push(order.slice());if(memory.length>40)memory.shift();
    [order[i],order[j]]=[order[j],order[i]];picked=-1;
    const n=count();
    feed.textContent=n>old?'撕口合上了！顺着船舷和笔画，再找下一片。':n<old?'刚才合上的撕口又分开了。可以撤销这一步。':'两片已互换。看一看纸边的起伏和断开的笔画。';
    sound();layout();
    if(solved)$('.fgNext').focus({preventScroll:true})
  }
  function select(id){
    if(solved)return;
    if(picked!==-1&&picked!==id){exchange(picked,id);return}
    picked=id===picked?-1:id;
    feed.textContent=picked<0?'已放下。另选两片就能交换位置。':'拿起第 '+slot(id)+' 片。点另一片交换，再点这片放下。';
    sound();layout()
  }
  const near=(x,y)=>y<0||y>940||x<0||x>1730?-1:order.reduce((a,b)=>Math.abs(coordinates[b].cx-x)<Math.abs(coordinates[a].cx-x)?b:a);
  function release(){
    if(!grab)return;
    const {id,pointer}=grab,b=pieces[id];grab=null;
    b.classList.remove('fgDrag');b.style.zIndex=id===picked?3:1;
    b.style.transform=coordinates[id].transform;
    pieces.forEach(piece=>piece.classList.remove('fgTarget'));
    if(b.hasPointerCapture(pointer))b.releasePointerCapture(pointer)
  }
  for(const [id,b] of pieces.entries()){
    b.oncontextmenu=e=>e.preventDefault();
    b.onpointerdown=e=>{
      if(grab||solved||!e.isPrimary||e.button!==0)return;
      const r=board.getBoundingClientRect();
      grab={id,pointer:e.pointerId,x:e.clientX,y:e.clientY,r,moved:false};
      b.setPointerCapture(e.pointerId);
    };
    b.onpointermove=e=>{
      if(!grab||grab.pointer!==e.pointerId||grab.id!==id)return;
      const {x,y,r}=grab;
      if(!grab.moved&&Math.hypot(e.clientX-x,e.clientY-y)<5)return;
      grab.moved=true;
      const cx=coordinates[id].cx+(e.clientX-x)/r.width*1730;
      const cy=coordinates[id].cy+(e.clientY-y)/r.height*940;
      b.classList.add('fgDrag');b.style.zIndex=6;
      b.style.transform='translate('+((Math.min(1630,Math.max(100,cx))-170)/340*100)+'%,'+((Math.min(590,Math.max(340,cy))-400)/740*100)+'%) rotate(-3deg)';
      const target=near((e.clientX-r.left)/r.width*1730,(e.clientY-r.top)/r.height*940);
      pieces.forEach((piece,i)=>piece.classList.toggle('fgTarget',i===target&&id!==target))
    };
    b.onpointerup=e=>{
      if(!grab||grab.pointer!==e.pointerId||grab.id!==id)return;
      const {r,moved}=grab,target=near((e.clientX-r.left)/r.width*1730,(e.clientY-r.top)/r.height*940);
      release();
      if(!moved)select(id);else if(target!==id&&target>=0)exchange(id,target)
    };
    b.onpointercancel=b.onlostpointercapture=e=>{if(grab?.pointer===e.pointerId)release()};
    b.onclick=e=>{if(e.detail===0&&!grab)select(id)}
  }
  board.onkeydown=e=>{
    if(grab||solved||e.altKey||e.ctrlKey||e.metaKey)return;
    const id=pieces.indexOf(e.target);
    if(id<0)return;
    const dir={ArrowLeft:-1,ArrowRight:1,ArrowDown:1,ArrowUp:-1}[e.key];
    if(dir){
      e.preventDefault();e.stopPropagation();pieces[order[(order.indexOf(id)+dir+5)%5]].focus()
    }else if(/^[1-5]$/.test(e.key)){
      e.preventDefault();e.stopPropagation();const next=order[+e.key-1];pieces[next].focus();select(next)
    }
  };
  $('.fgHint').onclick=()=>{
    release();
    const clues=['留有三个装订孔的纸边在最左侧。','弯起的船头应接在装订孔右边。','把船篷最高的部分放在正中。','斜伸的桨横在右半边，桨下有半枚印。','外框最右端连着半枚红印。'];
    const id=order.findIndex((v,i)=>v!==i);picked=id;
    feed.textContent=clues[id]+'试着交换第 '+slot(id)+' 片和第 '+(id+1)+' 片。';layout();
    pieces[id].focus({preventScroll:true})
  };
  $('.fgAssist').onclick=()=>{
    release();const id=order.findIndex((v,i)=>v!==i);if(id!==-1)exchange(id,order[id])
  };
  $('.fgUndo').onclick=()=>{
    release();if(!memory.length)return;order=memory.pop();picked=-1;feed.textContent='已撤销上一步。';sound();layout()
  };
  $('.fgNext').onclick=()=>{if(!ended&&solved){ended=true;sound();done()}};
  $('.fgRestart').onclick=()=>{start();sound();pieces[order[0]].focus({preventScroll:true})};
  start(resume);
  return ()=>{release();root.remove()}
};
