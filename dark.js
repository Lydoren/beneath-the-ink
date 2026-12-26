// 虚构的玻璃底片档案。摇动显影盘只是表达显影进展的手势。
// 不把旧玻璃底片放进药水。控制的是接触印相的曝光，省略了停显、定影与水洗。
window.darkBench = function darkBench(host,{artwork,done,sfx,resume,checkpoint}){
  const root=document.createElement('div');
  root.className='dPhoto';root.dataset.phase='negative';
  const times=[2,4,8,16,32];
  const scenes=[
    {name:'山中亭',box:[1025,311,537,261],time:8,
      find:'亭檐',start:'沈青找到了三张旧玻璃底片。先比较下方的曝光试条，选一张能看清暗处梁柱、又保留亮处山纹的。',
      clue:'檐角向上翘，梁柱也很清楚。这张普通黑白照片只拍下当时可见的屋顶。把它和红外图对照，才好分辨藏在颜色下面的线。'},
    {name:'石拱桥',box:[596,626,520,252],time:16,
      find:'桥栏',start:'第二张玻璃底片挡住了更多光。上一次的曝光够吗？看石桥的栏杆和桥洞里的暗部，再选试条。',
      clue:'桥栏一根根分开了。负片的深色处挡住更多光，相纸曝光较少，洗出后就显得更浅。'},
    {name:'江心舟',box:[231,533,427,207],time:4,
      find:'船篷',start:'最后一张是江面。船篷的墨色很重，身后的水波却细得像线。试着让两处都留下来。',
      clue:'只有一只船。旧照能说明拍摄时的表面景象，不能排除底下有别的线稿。要追那只空船，还得看红外图。'}
  ];
  root.innerHTML=`
   <style>
    .dPhoto{container:dplate / inline-size;--dp-gold:#f4cb84;--dp-cream:#f9ecd1;--dp-line:#bd9f636e;--dp-ice:#acd4cb;width:100%;font:500 16px/1.6 var(--song,"Songti SC",SimSun,serif);color:var(--dp-cream);letter-spacing:.04em}
    .dPhoto *{box-sizing:border-box}
    .dPhoto button{font:inherit;border:0;padding:0;background:none;white-space:normal;color:inherit;cursor:pointer;text-align:center;letter-spacing:.035em}
    .dPhoto button:focus-visible,.dPhoto canvas:focus-visible{outline:2px solid var(--dp-ice);outline-offset:3px}
    .dPhoto button:disabled{cursor:default}
    .dPhoto .dpLayout{display:grid;gap:clamp(20px,3cqw,52px);grid-template-columns:minmax(0,1.86fr) minmax(276px,1fr);align-items:center;font-size:clamp(15px,1.64cqw,36px)}
    .dPhoto .dpLeft,.dPhoto .dpSide{min-width:0}
    .dPhoto .dpTray{padding:1.15%;position:relative;isolation:isolate;border-radius:1.1em;border:1px solid #080d0e;background:linear-gradient(130deg,#b6c3b3,#5a685f 12%,#243938 44%,#657670 79%,#192b2d 88%,#93937c);box-shadow:inset 0 0 0 1px #dee7c856,inset 0 -.21em .1em #0e212260,0 .45em .9em #0009;transition:transform .16s ease}
    .dPhoto .dpTray:after{content:"";position:absolute;inset:2% 1%;box-shadow:inset 0 0 .6em #000a,inset 0 .14em .11em #0008;border-radius:.85em;pointer-events:none}
    .dPhoto .dpTray canvas{display:block;width:100%;height:auto;border-radius:.79em;outline-offset:5px}
    .dPhoto[data-phase=develop] .dpTray canvas{touch-action:none;cursor:ew-resize}
    .dPhoto .dpFilmMark{display:flex;align-items:center;justify-content:space-between;margin:.58em 0 .55em;font-size:.88em;color:#d0dfd3}
    .dPhoto .dpFilmMark span:last-child{color:var(--dp-gold)}
    .dPhoto .dpStrip{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;background:#d8c9ac;padding:4px;box-shadow:0 .18em .34em #0008}
    .dPhoto button.dpTime{display:grid;grid-template-columns:100%;position:relative;font-size:.91em;line-height:1.4;gap:2px;font-family:Georgia,"Songti SC",SimSun,serif;color:#28201c;border:0;}
    .dPhoto .dpStrip canvas{display:block;width:100%;height:auto;aspect-ratio:2.05}
    .dPhoto button.dpTime:after{content:"";position:absolute;inset:-2px;pointer-events:none}
    .dPhoto button.dpTime:hover:not(:disabled):after,.dPhoto button.dpTime:focus-visible:after{border:2px solid #c77f36}
    .dPhoto button.dpTime[aria-checked=true]:after{border:3px solid #b33c25;inset:-3px;box-shadow:inset 0 0 0 1px #ffdfa6}
    .dPhoto button.dpTime[aria-checked=true] span{color:#802417;font-weight:700}
    .dPhoto .dpHead{display:flex;align-items:center;gap:.58em;color:var(--dp-gold);border-bottom:1px solid var(--dp-line);padding-bottom:.6em;margin-bottom:1.06em}
    .dPhoto .dpLed{width:.65em;height:.65em;border-radius:50%;background:radial-gradient(circle at 40% 26%,#ffc38a,#df6640 40%,#8c1b0c 80%);box-shadow:0 0 .6em #fb572780}
    .dPhoto .dpCount{font:500 .98em Georgia;letter-spacing:.1em;margin-left:auto}
    .dPhoto .dpLabel{font-family:var(--kai,KaiTi,serif);font-weight:500;font-size:1.5em;letter-spacing:.05em;line-height:1.3;margin:0}
    .dPhoto .dpGuide{font:inherit;line-height:1.8;letter-spacing:.02em;margin:.68em 0;min-height:5.4em;color:#f3e6cb}
    .dPhoto .dpMeter{position:relative;height:.32em;background:#223e3d;overflow:hidden;margin:.6em 0}
    .dPhoto .dpMeter span{display:block;width:0;height:100%;background:#acd4cb}
    .dPhoto .dpMsg{min-height:1.6em;margin:.5em 0 .75em;font-size:.92em;color:var(--dp-ice)}
    .dPhoto .dpKeys{display:flex;align-items:stretch;gap:.55em}
    .dPhoto .dpKeys button{flex:1;padding:.5em .35em;line-height:1.45;min-height:2.52em;color:var(--dp-gold);border:1px solid #ab935a}
    .dPhoto button.dpMain{flex:1.28;color:#212318;background:linear-gradient(120deg,#d6ac63,#ffdda0 63%,#efc077);border-color:var(--dp-gold)}
    .dPhoto button.dpMain:disabled{opacity:.52}
    .dPhoto .dpKeys button:not(:disabled):hover{filter:brightness(1.13)}
    .dPhoto .dpFine{margin:.98em 0 0;color:#b6c4bd;font-size:.79em;letter-spacing:.02em}
    @container dplate (max-width:725px){
     .dPhoto .dpLayout{display:block;font-size:15px}
     .dPhoto .dpSide{margin-top:1.1em}
     .dPhoto .dpHead{margin:0 0 .65em;padding-bottom:.46em}
     .dPhoto .dpLabel{font-size:1.32em}
     .dPhoto .dpGuide{line-height:1.6;min-height:0;margin:.54em 0}
     .dPhoto .dpMsg{margin:.54em 0 .68em}
     .dPhoto .dpStrip canvas{aspect-ratio:1.65}
     .dPhoto .dpFilmMark{font-size:.9em;letter-spacing:0}
     .dPhoto .dpFine{margin:.65em 0 0}
     .dPhoto .dpLeft{max-width:500px;margin:auto}
    }
    @container dplate (max-width:298px){
     .dPhoto .dpLayout{font-size:14px}
     .dPhoto .dpFilmMark{font-size:.84em}
    }
    @media (prefers-reduced-motion:reduce){.dPhoto .dpTray{transition:none}}
   </style>
   <div class="dpLayout">
    <div class="dpLeft">
     <div class="dpTray"><canvas width="1216" height="628" tabindex="0" role="img"></canvas></div>
     <div class="dpFilmMark"><span class="dpMode"></span><span>曝光试条 ↓</span></div>
     <div class="dpStrip" role="radiogroup" aria-label="选择相纸曝光时间">
      ${times.map(t=>'<button class="dpTime" type="button" role="radio" aria-checked="false"><canvas width="230" height="112" aria-hidden="true"></canvas><span>'+t+' 秒</span></button>').join('')}
     </div>
    </div>
    <div class="dpSide">
     <div class="dpHead"><i class="dpLed"></i><span class="dpFile"></span><span class="dpCount"></span></div>
     <h3 class="dpLabel"></h3>
     <p class="dpGuide"></p>
     <div class="dpMeter" hidden><span></span></div>
     <div class="dpMsg" role="status"></div>
     <div class="dpKeys"><button type="button" class="dpExtra">给点提示</button><button type="button" class="dpMain" disabled>接触印相</button></div>
     <p class="dpFine">虚构档案 · 印相流程与时间均为简化示意。</p>
    </div>
   </div>`;
  host.append(root);
  const $=name=>root.querySelector('.dp'+name),tray=$('Tray'),c=tray.querySelector('canvas'),a=c.getContext('2d');
  const buttons=[...root.querySelectorAll('.dpTime')],main=$('Main'),extra=$('Extra'),meter=$('Meter'),progress=meter.querySelector('span');
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  let i=[1,2].includes(resume)?resume:0,stop=false,selected=-1,mode='negative',viewNeg=false,frame=0,target=0,level=0,tilt=0,drag=null;
  let seed=22,glass,preview;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const clamp=x=>Math.min(1,Math.max(0,x));
  const tone=name=>sfx?.(name);
  const text=(name,t)=>{$(name).textContent=t};
  const canvas=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
  const setMode=m=>{mode=m;root.dataset.phase=m;meter.hidden=m!=='develop'};

  // 每一片的密度用它自己的灰度分布校准。比例只供游戏试条比较。
  function plate(){
    const raw=canvas(1080,524),g=raw.getContext('2d',{willReadFrequently:true});
    g.drawImage(artwork,...scenes[i].box,0,0,1080,524);
    const data=g.getImageData(0,0,1080,524),b=data.data,hist=new Uint32Array(256);
    for(let n=0;n<b.length;n+=4){
      const y=Math.round(.24*b[n]+.68*b[n+1]+.08*b[n+2]);hist[y]++;b[n]=y
    }
    function percentile(p){
      let sum=0;
      for(let k=0;k<256;k++){sum+=hist[k];if(sum>=p*1080*524)return k}
      return 255
    }
    const min=percentile(.006),range=Math.max(1,percentile(.996)-min);
    seed=473+i;
    for(let n=0;n<b.length;n+=4){
      const x=n/4%1080/540-1,y=(Math.floor(n/4320)/262)-1;
      const v=clamp((b[n]-min)/range-.033*(x*x+y*y));
      const base=18+218*v+(rand()+rand()-1)*18;
      b[n]=b[n+1]=b[n+2]=base
    }
    g.putImageData(data,0,0);
    for(let n=0;n<410;n++){
      const x=rand()*1080,y=rand()*524;
      g.fillStyle=rand()<.5?'rgba(20,20,20,.33)':'rgba(255,255,255,.52)';
      g.fillRect(x,y,rand()*2.2,.5+rand()*2)
    }
    for(let n=0;n<10;n++){
      const x=rand()*1080,y=rand()*524;
      g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+18,y-6,x+55,y-50*rand());
      g.strokeStyle='rgba(255,255,255,.26)';g.lineWidth=.55;g.stroke()
    }
    return raw
  }
  function print(raw,negative,ratio,w=1080,h=524){
    const im=canvas(w,h),ctx=im.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(raw,0,0,w,h);
    const pix=ctx.getImageData(0,0,w,h),p=pix.data,lut=[];
    for(let k=0;k<256;k++){
      const t=negative?1-k/255:Math.pow(k/255,ratio);
      lut.push(negative?[9+t*199,22+t*212,27+t*219]:[24+t*218,23+t*212,21+t*199])
    }
    for(let n=0;n<p.length;n+=4){
      const v=lut[p[n]];p[n]=v[0];p[n+1]=v[1];p[n+2]=v[2]
    }
    ctx.putImageData(pix,0,0);return im
  }
  function draw(){
    const neg=mode==='negative'||viewNeg,wet=mode==='develop';
    a.setTransform(1,0,0,1,0,0);
    const trayPaint=a.createLinearGradient(40,0,1200,620);
    trayPaint.addColorStop(0,'#4a211d');trayPaint.addColorStop(.29,'#1a2628');
    trayPaint.addColorStop(.78,'#111d1d');trayPaint.addColorStop(1,'#584238');
    a.fillStyle=trayPaint;a.fillRect(0,0,1216,628);
    a.save();a.translate(608,314);a.rotate(neg?-.011:.009);
    a.shadowBlur=12;a.shadowOffsetY=9;a.shadowColor='#000a';
    a.fillStyle=neg?'#172a2e':'#ebdfc7';a.fillRect(-562,-282,1124,564);
    a.shadowBlur=0;a.shadowOffsetY=0;
    a.strokeStyle=neg?'#a2adb2':'#baa07d';a.lineWidth=2;a.strokeRect(-560,-280,1120,560);
    if(neg){
      a.drawImage(glass,-540,-262);a.fillStyle='#0a10139c';
      for(let j=0;j<4;j++){
        a.save();a.scale(j%2?-1:1,j>1?-1:1);
        a.beginPath();a.moveTo(-547,-265);a.lineTo(-493,-265);a.lineTo(-544,-232);a.fill();a.restore()
      }
      const sheen=a.createLinearGradient(-438,-270,452,271);
      for(const [k,v] of [[0,'#a6e9ff12'],[.19,'#ffffff17'],[.23,'#ccffff06'],[.76,'#ffffee00'],[.78,'#ffffee17'],[.88,'#ffffee06']])sheen.addColorStop(k,v);
      a.fillStyle=sheen;a.fillRect(-548,-271,1096,542)
    }else{
      a.globalAlpha=wet?level:1;a.drawImage(preview,-540,-262);a.globalAlpha=1
    }
    a.restore();
    if(wet){
      const dark=a.createLinearGradient(0,0,1216,0);
      dark.addColorStop(0,'#57201567');dark.addColorStop(.5,'#843b181e');dark.addColorStop(1,'#1d372f4c');
      a.fillStyle=dark;a.fillRect(0,0,1216,628);
      const slosh=motion?tilt:0;
      for(let j=0;j<4;j++){
        const x=180+270*j+slosh*170;
        const glow=a.createLinearGradient(x,0,x+136,31);
        glow.addColorStop(0,'#fff7d200');glow.addColorStop(.52,'#fff7d219');glow.addColorStop(.62,'#fff7d247');glow.addColorStop(1,'#fff7d200');
        a.fillStyle=glow;a.fillRect(0,0,1216,628)
      }
      for(let k=0;k<2;k++){
        const h=19+12*k;a.lineWidth=k?1.5:3;a.strokeStyle=k?'#ffebce7a':'#ecd1b1ac';
        a.beginPath();a.moveTo(0,h+tilt*17);a.bezierCurveTo(430,1,900,47,1216,h-tilt*17);a.stroke()
      }
    }
  }
  function pick(n){
    if(mode!=='negative')return;
    selected=n;
    buttons.forEach((b,k)=>{b.setAttribute('aria-checked',String(k===n));b.tabIndex=k===n?0:-1});
    main.disabled=false;text('Msg','试条选定　·　曝光 '+times[n]+' 秒')
  }
  function reset(retry=false){
    setMode('negative');selected=-1;viewNeg=false;level=target=tilt=0;drag=null;
    const s=scenes[i];text('File','玻璃底片　·　'+s.name);text('Count','0'+(i+1)+' / 03');
    text('Label','选定相纸曝光时间');text('Mode','负片 · 明暗反转');
    text('Guide',retry?'换一张新相纸。比较五张试条，明暗两端的细节都保留下来了吗？':s.start);
    text('Msg','点击试条，选曝光时间');text('Extra','给点提示');text('Main','接触印相');
    main.disabled=true;extra.disabled=false;
    const raw=plate();glass=print(raw,true,1);
    buttons.forEach((b,k)=>{
      const test=print(raw,false,times[k]/s.time,230,112);
      b.querySelector('canvas').getContext('2d').drawImage(test,0,0);
      b.setAttribute('aria-checked','false');b.tabIndex=k===0?0:-1;b.disabled=false
    });
    c.tabIndex=-1;c.setAttribute('aria-label',s.name+'，明暗反转的玻璃底片');draw()
  }
  function finishTray(){
    setMode('result');drag=null;tray.style.transform='';
    const s=scenes[i],t=times[selected],correct=t===s.time;
    text('Mode','正片 · 曝光 '+t+' 秒');c.tabIndex=-1;c.setAttribute('aria-label',s.name+'的黑白正片');
    text('Label',correct?'相纸上浮出了'+s.find:t<s.time?'曝光偏短，影像太浅':'曝光偏长，暗处连成片');
    text('Guide',correct?s.clue:t<s.time?'相纸接受的光太少，浅色部分几乎印不出来。把时间延长一些，再印一张看看。':'相纸接受的光太多，深色部分的层次难以分辨。换一张相纸，试试更短的曝光。');
    text('Msg',correct?'旧照留档　·　'+(i+1)+' / 3':'底片完好，可以重新印相');
    text('Extra','翻看负片');text('Main',correct?(i===2?'收好三张旧照':'换下一张底片'):'重新印相');
    extra.disabled=main.disabled=false;draw();
    if(document.activeElement===c||document.activeElement===extra)main.focus({preventScroll:true})
  }
  function animate(){
    frame=0;if(stop||mode!=='develop')return;
    level=motion?Math.min(target,level+.012+(target-level)*.09):target;
    tilt*=.91;
    tray.style.transform=motion?'perspective(780px) rotateY('+(-tilt*6)+'deg)':'';
    const percent=Math.round(level*100);
    progress.style.width=percent+'%';text('Mode','相纸显影　'+percent+'%');
    draw();
    if(level>=1){finishTray();return}
    if(level<target||Math.abs(tilt)>.008)frame=requestAnimationFrame(animate)
  }
  function push(amount,dir){
    if(mode!=='develop')return;
    target=clamp(target+amount);tilt=dir;
    if(!frame)frame=requestAnimationFrame(animate)
  }
  function develop(){
    if(selected<0)return;
    setMode('develop');tone('click');c.tabIndex=0;c.setAttribute('aria-label','显影盘，拖动或按左右方向键轻摇');
    preview=print(plate(),false,times[selected]/scenes[i].time);
    buttons.forEach(b=>b.disabled=true);
    text('Label','左右轻摇显影盘');text('Mode','相纸显影　0%');progress.style.width='0';
    text('Guide','负片已收好，盘里是接触曝光后的相纸。按住画面左右来回拖动，看看影像怎样一点点浮出来。');
    text('Msg','也可用左右方向键轻摇');text('Extra','辅助摇盘');text('Main','显影中…');main.disabled=true;
    draw();c.focus({preventScroll:true});
    if(motion&&c.animate)c.animate([{filter:'brightness(1.4)'},{filter:'brightness(1)'}],{duration:360})
  }

  c.onpointerdown=e=>{
    if(!e.isPrimary||mode!=='develop')return;
    drag={id:e.pointerId,x:e.clientX,width:c.getBoundingClientRect().width};
    c.setPointerCapture(e.pointerId);push(.035,e.clientX<c.getBoundingClientRect().left+drag.width/2?-1:1)
  };
  c.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return;
    const dx=(e.clientX-drag.x)/drag.width;
    if(Math.abs(dx)<.002)return;
    drag.x=e.clientX;push(Math.abs(dx)/2.25,Math.sign(dx)*Math.max(.28,Math.min(1,Math.abs(dx)*28)))
  };
  c.onpointerup=c.onpointercancel=c.onlostpointercapture=()=>{drag=null};
  c.onkeydown=e=>{
    if(mode!=='develop'||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();push(.17,e.key==='ArrowLeft'?-1:1)
  };
  buttons.forEach((b,n)=>{
    b.onclick=()=>pick(n);
    b.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
      e.preventDefault();e.stopPropagation();
      const k=(n+(['ArrowLeft','ArrowUp'].includes(e.key)?4:1))%times.length;
      buttons[k].focus({preventScroll:true});pick(k)
    }
  });
  main.onclick=()=>{
    if(mode==='negative'){develop();return}
    if(mode!=='result')return;
    if(times[selected]!==scenes[i].time){reset(true);buttons[0].focus({preventScroll:true});return}
    if(i===2){main.disabled=true;done();return}
    i++;checkpoint?.(i);reset();buttons[0].focus({preventScroll:true})
  };
  extra.onclick=()=>{
    if(mode==='negative'){
      pick(times.indexOf(scenes[i].time));
      text('Msg','试试 '+scenes[i].time+' 秒，看看'+scenes[i].find+'的层次。')
    }else if(mode==='develop'){
      push(1,1)
    }else{
      viewNeg=!viewNeg;text('Mode',viewNeg?'负片 · 明暗反转':'正片 · 曝光 '+times[selected]+' 秒');
      text('Extra',viewNeg?'回看正片':'翻看负片');c.setAttribute('aria-label',scenes[i].name+(viewNeg?'的玻璃负片':'的黑白正片'));draw()
    }
  };
  reset();
  return ()=>{stop=true;cancelAnimationFrame(frame);root.remove()}
};
