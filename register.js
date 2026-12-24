// 从同一画卷取两块影像，仅给红外片加入平移误差。坐标单位均为原教学图像素。
window.registerBench = function registerBench(host, { plates, done }) {
  const el = document.createElement('div');
  el.className = 'regBench';
  el.dataset.aligned = 'false';
  el.innerHTML = `
    <style>
      .regBench{width:100%;container:regBench / inline-size;color:#f5eacf;letter-spacing:.04em;font:500 16px/1.6 "Noto Serif SC","STZhongsong","Songti SC",SimSun,serif;text-align:left}
      .regBench *{box-sizing:border-box}
      .regBench .rbGrid{display:grid;grid-template-columns:minmax(0,1.95fr) minmax(235px,1fr);align-items:center;gap:clamp(16px,3cqw,38px);width:min(100%,1020px);margin:auto}
      .regBench .rbMount{position:relative;isolation:isolate;padding:4px;border:1px solid #af8d58;background:#001d1d;min-width:0}
      .regBench .rbMount::before,.regBench .rbMount::after{content:"";position:absolute;border:2px solid #f4d58d;width:17px;height:17px;pointer-events:none}
      .regBench .rbMount::before{top:-1px;left:-1px;border-right:0;border-bottom:0}
      .regBench .rbMount::after{bottom:-1px;right:-1px;border-left:0;border-top:0}
      .regBench .rbGlass{display:block;width:100%;height:auto;aspect-ratio:436/274;touch-action:none;cursor:grab;outline-offset:3px;user-select:none;-webkit-user-select:none;border:0}
      .regBench .rbGlass:active{cursor:grabbing}
      .regBench[data-aligned=true] .rbGlass{cursor:help}
      .regBench .rbGlass:focus-visible,.regBench button:focus-visible{outline:2px solid #ffe4a4;outline-offset:2px}
      .regBench .rbPlate{position:absolute;top:12px;left:12px;padding:.22em .65em;font-size:clamp(12px,1.45cqw,15px);color:#ffe3a8;background:#062326e8;border:1px solid #bd996eaa;pointer-events:none}
      .regBench .rbNotes{display:grid;gap:clamp(13px,1.9cqw,22px);font-size:clamp(15px,1.85cqw,19px);min-width:0}
      .regBench .rbCaption{display:flex;justify-content:space-between;gap:.5em;align-items:center;color:#efd08c;border-bottom:1px solid #bc98598a;padding-bottom:.55em;font-size:.92em}
      .regBench .rbCaption output{font:500 1em/1.25 Georgia,serif;letter-spacing:.035em;white-space:nowrap}
      .regBench .rbNotes h3{font:600 1.38em/1.35 "Noto Serif SC","STZhongsong","Songti SC",SimSun,serif;padding:0;margin:0;letter-spacing:.06em;color:#fff1cd}
      .regBench .rbNotes p{margin:.55em 0 0;line-height:1.7;font-size:1em;letter-spacing:.03em;color:#dbdecf}
      .regBench .rbTools{display:flex;flex-wrap:wrap;gap:.55em;align-items:center}
      .regBench button{appearance:none;margin:0;min-height:42px;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;font:600 .94em/1.4 "Noto Serif SC","STZhongsong","Songti SC",SimSun,serif;color:#f6d591;border:1px solid #ac8a4f;background:#0a2b2bb0;padding:.57em .8em;letter-spacing:.04em;white-space:nowrap;border-radius:2px;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;touch-action:none}
      .regBench button:hover{filter:brightness(1.16)}
      .regBench .rbNext,.regBench .rbHold[aria-pressed=true]{color:#0a2221;background:linear-gradient(110deg,#d6ab64,#f7db97,#ecc47c)}
      .regBench .rbHint{font-size:.78em;color:#adbfba;letter-spacing:.02em}
      .regBench [hidden]{display:none!important}
      .regBench[data-aligned=true] .rbCaption output{font-family:inherit;color:#93dfc6}
      @container regBench (max-width:680px){
        .regBench .rbGrid{grid-template-columns:1fr;gap:12px}
        .regBench .rbMount{width:min(100%,420px);margin:auto}
        .regBench .rbNotes{gap:10px;font-size:15px}
        .regBench .rbNotes h3{font-size:1.18em}
        .regBench .rbCaption{padding-bottom:6px}
        .regBench .rbNotes p{margin-top:.3em;line-height:1.55}
        .regBench .rbHint{display:none}
        .regBench .rbTools button{flex:1}
      }
      @container regBench (max-width:365px){
        .regBench .rbNotes{font-size:14px}
        .regBench .rbTools button{padding:.45em .48em}
      }
    </style>
    <div class="rbGrid">
      <div class="rbMount">
        <canvas class="rbGlass" width="872" height="548" role="application" tabindex="0" aria-label="平移红外片，使两处青色十字与金圈重合。可拖动，也可用方向键或辅助对齐。"></canvas>
        <span class="rbPlate">可见光 ＋ 红外</span>
      </div>
      <div class="rbNotes">
        <div class="rbCaption"><span>亭阁局部　·　影像配准</span><output aria-live="off"></output></div>
        <div aria-live="polite"><h3>是改稿，还是重影？</h3><p>我把红外片移偏了一点。拖动画面，让松枝和亭柱旁的两枚青色十字落入金圈，再看屋顶。</p></div>
        <div class="rbTools">
          <button type="button" class="rbAssist">辅助对齐</button>
          <button type="button" class="rbReset">复位</button>
          <button type="button" class="rbHold" aria-pressed="false" hidden>按住看原画</button>
          <button type="button" class="rbNext" hidden>收录檐线 →</button>
        </div>
        <div class="rbHint">方向键可微调。偏差以原图像素计。</div>
      </div>
    </div>`;
  host.replaceChildren(el);
  const $ = sel => el.querySelector(sel);
  const glass = $('.rbGlass'), c = glass.getContext('2d');
  const x = 1086, y = 303, w = 436, h = 274;
  const marks = [[1160,478],[1376,526]];
  const assist = $('.rbAssist'), reset = $('.rbReset'), hold = $('.rbHold');
  let dx=42, dy=-32, ready=false, compare=false, drag=null;
  function draw(){
    c.setTransform(2,0,0,2,0,0);
    c.globalAlpha=1;
    c.drawImage(plates.visible,x,y,w,h,0,0,w,h);
    if(!compare){
      c.globalAlpha=ready?.77:.53;
      c.drawImage(plates.infrared,x-dx,y-dy,w,h,0,0,w,h);
      c.globalAlpha=1
    }
    if(ready)return;
    c.save();c.lineCap='round';
    for(const [mx,my] of marks){
      const a=mx-x, b=my-y;
      c.beginPath();c.arc(a,b,10,0,2*Math.PI);
      c.lineWidth=3.4;c.strokeStyle='#412404ce';c.stroke();
      c.lineWidth=1.8;c.strokeStyle='#ffdf69';c.stroke();
      c.beginPath();c.moveTo(a+dx-7,b+dy);c.lineTo(a+dx+7,b+dy);
      c.moveTo(a+dx,b+dy-7);c.lineTo(a+dx,b+dy+7);
      c.lineWidth=4;c.strokeStyle='#042726f0';c.stroke();
      c.lineWidth=2;c.strokeStyle='#68fff0';c.stroke()
    }
    c.restore();
    $('output').textContent='偏差 '+Math.round(Math.hypot(dx,dy))+' px'
  }
  function setCompare(on){
    if(!ready)return;
    compare=on;
    $('.rbPlate').textContent=compare?'原画 · 可见光':'配准叠片 · 红外';
    hold.setAttribute('aria-pressed',String(on));
    draw()
  }
  function finish(){
    if(ready)return;
    ready=true;dx=dy=0;drag=null;
    el.dataset.aligned='true';
    assist.hidden=reset.hidden=true;
    hold.hidden=$('.rbNext').hidden=false;
    $('output').textContent='✓ 已对齐';
    $('h3').textContent='左上方还有一重檐';
    $('p').textContent='松枝与亭柱已经重合，亭顶却还多出一套翘檐和柱线。它可能是早期构思。试着按住原画，看看哪些线消失了。';
    $('.rbHint').textContent='这次只校正平移。真实影像还可能有旋转或形变。';
    glass.setAttribute('aria-label','已校正平移。按住画面或空格查看可见光原画，松开查看红外叠片。');
    setCompare(false);
    if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
      $('.rbMount').animate([{boxShadow:'0 0 0 transparent'},{boxShadow:'0 0 24px #f4cb7e99'},{boxShadow:'0 0 0 transparent'}],{duration:640});
    }
    if(document.activeElement===assist)hold.focus({preventScroll:true})
  }
  function shift(u,v){
    if(ready)return;
    dx=Math.round(Math.max(-64,Math.min(u,64)));
    dy=Math.round(Math.max(-72,Math.min(v,52)));
    if(Math.hypot(dx,dy)<=6)finish();else draw()
  }
  function move(e){
    if(!drag||e.pointerId!==drag.id)return;
    shift(drag.dx+(e.clientX-drag.x)*w/drag.w,drag.dy+(e.clientY-drag.y)*h/drag.h)
  }
  glass.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0)return;
    glass.setPointerCapture(e.pointerId);
    if(ready){setCompare(true);return}
    const rect=glass.getBoundingClientRect();
    drag={x:e.clientX,y:e.clientY,dx,dy,w:rect.width,h:rect.height,id:e.pointerId}
  };
  glass.onpointermove=move;
  glass.onpointerup=e=>{move(e);drag=null;setCompare(false)};
  glass.onlostpointercapture=glass.onpointercancel=()=>{drag=null;setCompare(false)};
  glass.onkeydown=e=>{
    e.stopPropagation();
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(delta&&!ready){e.preventDefault();const step=e.shiftKey?1:4;shift(dx+delta[0]*step,dy+delta[1]*step)}
    if(ready&&[' ','Enter'].includes(e.key)){e.preventDefault();setCompare(true)}
  };
  hold.onpointerdown=e=>{if(e.isPrimary&&e.button===0){hold.setPointerCapture(e.pointerId);setCompare(true)}};
  hold.onpointerup=hold.onpointercancel=hold.onlostpointercapture=()=>setCompare(false);
  hold.onkeydown=e=>{if([' ','Enter'].includes(e.key)){e.stopPropagation();e.preventDefault();setCompare(true)}};
  hold.onclick=e=>{if(!e.detail)setCompare(!compare)};
  for(const target of [glass,hold]){
    target.onkeyup=e=>{if([' ','Enter'].includes(e.key)){e.preventDefault();e.stopPropagation();setCompare(false)}};
    target.onblur=()=>setCompare(false);
    target.oncontextmenu=e=>e.preventDefault()
  }
  reset.onclick=()=>{drag=null;shift(42,-32)};
  assist.onclick=finish;
  $('.rbNext').onclick=()=>{if(ready)done()};
  draw()
};
