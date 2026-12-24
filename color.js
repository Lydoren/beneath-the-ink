// 桥边山石的数字比色练习。只在局部画布试色，参照图与修复蒙版始终分离。
window.colorBench = function colorBench(host,{image,done}){
  const shell=document.createElement('div');
  shell.className='inkBench';
  shell.innerHTML=`
  <style>
   .inkBench{container-type:inline-size;color:#f6ebcc;width:100%;max-width:1200px;margin:auto;text-align:left;letter-spacing:.02em;font:500 16px/1.5 var(--text,'Songti SC',SimSun,serif)}
   .inkBench *{box-sizing:border-box}
   .inkBench .ibLayout{display:grid;grid-template-columns:1.64fr 1fr;align-items:center;gap:3.2cqw}
   .inkBench .ibImage{position:relative;border:1px solid #b4965b;box-shadow:0 0 0 3px #182826,0 0 0 4px #b4965b66}
   .inkBench .ibImage canvas{display:block;width:100%;height:auto;max-width:none;cursor:crosshair;touch-action:none;border:0;user-select:none}
   .inkBench .ibImage canvas:focus-visible{outline:2px solid #f3ce77;outline-offset:4px}
   .inkBench .ibLabel{position:absolute;left:0;right:0;top:0;display:flex;justify-content:center;pointer-events:none;background:linear-gradient(#051d1eef,transparent);font-size:.9em;color:#fff0c5;letter-spacing:.18em;padding:.3em 0 1.2em;text-shadow:0 1px 5px #00130f}
   .inkBench .ibLabel span{width:18%;text-align:center}
   .inkBench .ibLabel span+span{border-left:1px solid #efd499}
   .inkBench .ibLegend{display:flex;align-items:center;justify-content:space-between;margin-top:.86em;font-size:.9em;gap:.5em}
   .inkBench .ibLegend span{color:#b9d3c5}
   .inkBench button{cursor:pointer;letter-spacing:.04em;line-height:1.45;font-size:1em;padding:.55em .85em;border:1px solid #bea162;color:#edcf91;min-height:2.45em;background:transparent}
   .inkBench button:hover{background:#f6d17b1a}
   .inkBench .ibLegend button{border:none;padding:0;color:#f5d690;text-decoration:underline;text-underline-offset:.3em;min-height:1.7em}
   .inkBench .ibMain{display:grid;gap:1em;min-width:0}
   .inkBench .ibSamples{display:flex;gap:.85em;align-items:center;border-bottom:1px solid #c9a86567;padding-bottom:.85em}
   .inkBench .ibSamples span{display:flex;gap:.42em;align-items:center;white-space:nowrap}
   .inkBench .ibSamples i{display:inline-block;width:1.38em;height:1.38em;border-radius:50%;box-shadow:0 0 0 2px #092825,0 0 0 3px #c8a862}
   .inkBench .ibSamples output{margin-left:auto;color:#ffce85;text-align:right}
   .inkBench.isMatch .ibSamples output{color:#ace7c5}
   .inkBench .ibControls{display:grid;gap:.55em}
   .inkBench .ibRow{display:flex;align-items:center;gap:.65em;font-size:1em;color:#f4deaf;white-space:nowrap}
   .inkBench .ibRow input{margin:0;flex:1;min-width:0;height:2em;appearance:none;cursor:ew-resize;background:transparent}
   .inkBench .ibRow input::-webkit-slider-runnable-track{height:6px;border-radius:4px;background:var(--ibTrack);box-shadow:0 0 0 1px #b1ad8e79}
   .inkBench .ibRow input::-moz-range-track{height:6px;border-radius:4px;background:var(--ibTrack);box-shadow:0 0 0 1px #b1ad8e79}
   .inkBench .ibRow input::-webkit-slider-thumb{appearance:none;width:18px;height:18px;margin-top:-6px;background:#fff1be;border:2px solid #bf9540;border-radius:100%;box-shadow:0 1px 4px #00110f}
   .inkBench .ibRow input::-moz-range-thumb{width:15px;height:15px;background:#fff1be;border:2px solid #bf9540;border-radius:100%}
   .inkBench [data-warm]{--ibTrack:linear-gradient(90deg,#4283b6,#a2c0ab,#e2a455)}
   .inkBench [data-light]{--ibTrack:linear-gradient(90deg,#08161c,#668483,#eee9cb)}
   .inkBench .ibTip{font-size:.9em;line-height:1.6;color:#bdd1c8;letter-spacing:0;margin:0}
   .inkBench .ibActions{display:grid;gap:.75em;grid-template-columns:1fr 1fr}
   .inkBench [data-ok]{border-color:#f5d490;color:#112b2b;background:linear-gradient(117deg,#e1b768,#ffe2a4)}
   .inkBench [data-ok]:disabled{opacity:.55;cursor:default}
   .inkBench [data-ok]:not(:disabled):hover{filter:brightness(1.09)}
   @container (min-width:1000px){.inkBench .ibLayout{font-size:18px}}
   @container (max-width:860px){.inkBench .ibLayout{font-size:14px;grid-template-columns:1.46fr 1fr}.inkBench .ibMain{gap:.64em}.inkBench .ibSamples{gap:.68em;padding-bottom:.54em}.inkBench .ibControls{gap:.28em}}
   @container (max-width:670px){.inkBench .ibLayout{display:grid;grid-template-columns:1fr;max-width:420px;margin:auto;gap:.72em}.inkBench .ibLegend{font-size:.94em;margin-top:.35em}.inkBench .ibMain{gap:.47em}.inkBench .ibControls{gap:.12em}.inkBench .ibSamples{padding-bottom:.35em}.inkBench .ibTip{font-size:.91em;line-height:1.45}.inkBench button{min-height:2.5em}.inkBench .ibRow input{height:2.25em}}
   @container (max-width:310px){.inkBench .ibLayout{font-size:13px}.inkBench .ibLegend{font-size:.86em}}
  </style>
  <div class="ibLayout">
    <div>
      <div class="ibImage">
       <canvas width="900" height="468" tabindex="0" aria-label="拖动白色取样环，从山石取色。也可按方向键移动。圆镜左侧是完整参照，右侧是试色。"></canvas>
       <div class="ibLabel"><span>参照</span><span>试色</span></div>
      </div>
      <div class="ibLegend"><span>拖动白环，在山石上取色</span><button type="button" data-origin aria-pressed="false">查看完整图</button></div>
    </div>
    <div class="ibMain">
     <div class="ibSamples"><span><i data-swatch></i>参照</span><span><i data-current></i>试色</span><output role="status"></output></div>
     <div class="ibControls">
      <label class="ibRow">冷<input data-warm type="range" min="-80" max="80" aria-label="试色冷暖">暖</label>
      <label class="ibRow">暗<input data-light type="range" min="0" max="255" aria-label="试色明暗">亮</label>
     </div>
     <div class="ibTip">调节滑杆，让镜中两半接近。这里只比数字图像的冷暖和明暗，无法辨认颜料成分。</div>
     <div class="ibActions"><button type="button" data-auto>自动校准</button><button type="button" data-ok disabled>确认试色 →</button></div>
    </div>
  </div>`;
  host.replaceChildren(shell);
  const $=s=>shell.querySelector(s);
  const canvas=$('canvas'),ctx=canvas.getContext('2d'),warm=$('[data-warm]'),light=$('[data-light]');
  const cut=document.createElement('canvas');
  cut.width=300;cut.height=156;
  const raw=cut.getContext('2d',{willReadFrequently:true});
  raw.drawImage(image,1025,722,300,156,0,0,300,156);
  // 以 11×11 像素平均值弱化丝纹与噪点。教学中的冷暖轴采用红蓝通道差的一半，
  // 明暗轴采用三个通道的算术平均。它们只用于屏幕练习，并非测色仪的色差或色温。
  function sample(x,y){
    const data=raw.getImageData(Math.round(x)-5,Math.round(y)-5,11,11).data;
    let r=0,g=0,b=0;
    for(let j=0;j<data.length;j+=4){r+=data[j];g+=data[j+1];b+=data[j+2]}
    return [r/121,g/121,b/121]
  }
  const temp=rgb=>Math.round((rgb[0]-rgb[2])/2);
  const level=rgb=>Math.round((rgb[0]+rgb[1]+rgb[2])/3);
  const center=[150,78],ref=sample(...center),tx=temp(ref),ty=level(ref);
  const clamp=(a,m,n)=>Math.max(m,Math.min(n,a));
  const fill=(node,rgb)=>{node.style.backgroundColor='rgb('+rgb.map(n=>clamp(Math.round(n),0,255)).join(',')+')'};
  fill($('[data-swatch]'),ref);
  let px=218,py=101,clean=false,finished=false;
  const lens=document.createElement('canvas');lens.width=lens.height=44;
  const lc=lens.getContext('2d'),tile=raw.getImageData(128,56,44,44),trial=lc.createImageData(44,44);
  function circle(x,y,r,color,w){
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()
  }
  function draw(){
    const dx=+warm.value-tx,dy=+light.value-ty;
    const dr=dy+dx,db=dy-dx;
    fill($('[data-current]'),[ref[0]+dr,ref[1]+dy,ref[2]+db]);
    const hint=[];
    if(Math.abs(dx)>5)hint.push(dx<0?'偏冷':'偏暖');
    if(Math.abs(dy)>6)hint.push(dy<0?'偏暗':'偏亮');
    $('output').textContent=hint.join(' · ')||'已接近参照';
    $('[data-ok]').disabled=finished||hint.length>0;
    shell.classList.toggle('isMatch',!hint.length);
    ctx.setTransform(3,0,0,3,0,0);
    ctx.drawImage(cut,0,0);
    $('.ibLabel').hidden=clean;
    $('[data-origin]').setAttribute('aria-pressed',String(clean));
    $('[data-origin]').textContent=clean?'返回试色':'查看完整图';
    if(clean)return;
    // 保留参照窗口内的笔触起伏，仅在右半镜叠加本次试色的通道偏移。
    const src=tile.data,dst=trial.data;
    for(let i=0;i<src.length;i+=4){
      const right=(i/4)%44>=22;
      dst[i]=src[i]+(right?dr:0);dst[i+1]=src[i+1]+(right?dy:0);
      dst[i+2]=src[i+2]+(right?db:0);dst[i+3]=255
    }
    lc.putImageData(trial,0,0);
    ctx.save();ctx.fillStyle='#021d2288';ctx.shadowColor='#03100e';ctx.shadowBlur=13;
    circle(150,78,47,'#351d0a',2);ctx.fill();ctx.shadowBlur=0;ctx.clip();
    ctx.drawImage(lens,102,30,96,96);
    ctx.fillStyle='#ffecbb';ctx.fillRect(149.6,30,.8,96);ctx.restore();
    circle(150,78,47,'#ffdd99',1.15);circle(150,78,49,'#f5c575',.46);
    for(const [paint,width] of [['#041913',2.25],['#fff5d7',1.1]]){
      circle(px,py,7,paint,width);
      ctx.beginPath();
      for(let n=0;n<4;n++){const t=n*Math.PI/2;ctx.moveTo(px+5*Math.cos(t),py+5*Math.sin(t));ctx.lineTo(px+11*Math.cos(t),py+11*Math.sin(t))}
      ctx.stroke()
    }
  }
  function pick(x,y){
    clean=false;
    px=clamp(Math.round(x),10,290);py=clamp(Math.round(y),10,146);
    const [sx,sy]=Math.hypot(px-150,py-78)<=47?[150+(px-150)*44/96,78+(py-78)*44/96]:[px,py];
    const rgb=sample(sx,sy);
    warm.value=temp(rgb);light.value=level(rgb);draw()
  }
  function pointer(e){
    const b=canvas.getBoundingClientRect();pick((e.clientX-b.left)/b.width*300,(e.clientY-b.top)/b.height*156)
  }
  canvas.onpointerdown=e=>{if(e.isPrimary&&e.button===0){canvas.setPointerCapture(e.pointerId);pointer(e)}};
  canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))pointer(e)};
  canvas.onkeydown=e=>{
    const moves={ArrowDown:[0,3],ArrowUp:[0,-3],ArrowLeft:[-3,0],ArrowRight:[3,0]};
    if(!moves[e.key])return;
    e.preventDefault();e.stopPropagation();const [x,y]=moves[e.key];pick(px+x,py+y)
  };
  warm.oninput=light.oninput=()=>{clean=false;draw()};
  $('[data-origin]').onclick=()=>{clean=!clean;draw()};
  $('[data-auto]').onclick=()=>{warm.value=tx;light.value=ty;clean=false;draw()};
  $('[data-ok]').onclick=()=>{if(!finished){finished=true;$('[data-ok]').disabled=true;done()}};
  pick(px,py);
  return ()=>shell.remove()
};
