// 仅用于演示反射、吸收和荧光的定性剖面，界面数值不代表材料实测常数。
window.lightLab = function lightLab(container) {
  const root=document.createElement('div');
  root.className='labBox';
  const key='lightLab'+Math.random().toString(36).slice(2,10);
  root.innerHTML=`
    <style>
      .labBox{display:block;box-sizing:border-box;position:relative;width:100%;min-width:0;text-align:left;color:#f4e7cf;background:radial-gradient(ellipse at 22% 32%,#19393a,transparent 52%),#0d2224;border:1px solid #ad915d;padding:clamp(12px,2vw,22px);font:normal clamp(15px,1.25vw,20px)/1.65 "Songti SC","STZhongsong","SimSun",serif;letter-spacing:.02em}
      .labBox *{box-sizing:border-box}
      .labBox .labModes{display:flex;border-bottom:1px solid #d8bd833f;justify-content:space-between;gap:2px}
      .labBox .labModes button{color:#c9d7cb;min-height:42px;font:inherit;font-size:.94em;flex:auto;position:relative;letter-spacing:0;display:block;padding:0 2px 8px;background:none;border:0;border-radius:0;cursor:pointer;white-space:nowrap}
      .labBox .labModes button[aria-pressed=true],.labBox .labModes button:hover{color:#efd09b}
      .labBox .labModes button[aria-pressed=true]::after{content:"";position:absolute;bottom:-1px;left:15%;right:15%;height:2px;background:#e1bd80}
      .labBox button:focus-visible,.labBox input:focus-visible{outline:2px solid #e9c781;outline-offset:2px}
      .labBox svg{stroke:none;fill:none;color:#eed6a7;display:block;width:100%;max-width:none;height:auto;aspect-ratio:500/246;border:0;margin:.2em 0;padding:0;stroke-width:1;stroke-linecap:round;stroke-linejoin:round}
      .labBox svg text{font:20px "Songti SC","STZhongsong","SimSun",serif;letter-spacing:0;fill:currentColor;stroke:none}
      .labBox .labSwitch{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:.45em 1em;border-top:1px solid #d8bd833f;padding-top:.65em;font-size:.94em}
      .labBox .labSwitch label{display:flex;align-items:center;gap:.45em;white-space:nowrap;color:#f8e7c5;flex:1;min-width:0;cursor:pointer;line-height:2}
      .labBox .labSwitch label:first-child{flex:1 1 12em}
      .labBox .labSwitch label:last-child{flex:none}
      .labBox .labSwitch input{appearance:auto;accent-color:#9cdec3;margin:0;cursor:pointer;flex:auto;min-width:3em;width:6em;height:28px}
      .labBox .labSwitch input[type=checkbox]{width:1.17em;height:1.17em;min-width:0}
      .labBox .labSwitch output{font:inherit;color:#a9e5cc;min-width:2em}
      .labBox .labResult{border-left:2px solid #d5b783;padding-left:.8em;margin:.7em 0 .45em;color:#f2e6d1;font-size:.96em}
      .labBox .labResult b{color:#a8e2ca;font-weight:normal}
      .labBox .labFine{color:#b6c7c0;font-size:.79em;line-height:1.55}
      .labBox .labBeam{animation:labBeamMove 2.6s linear infinite}
      @keyframes labBeamMove{to{stroke-dashoffset:-70}}
      @media(prefers-reduced-motion:reduce){.labBox .labBeam{animation:none}}
    </style>
    <div class="labModes" role="group" aria-label="成像方法">
      <button type="button">可见光</button><button type="button">红外反射</button><button type="button" aria-label="紫外诱导可见荧光">紫外荧光</button>
    </div>
    <svg viewBox="0 0 500 246" role="img" aria-label="成像光路及观测示意">
      <defs>
        <linearGradient id="${key}pig" x2="0" y2="1">
          <stop stop-color="#508576"/><stop offset="1" stop-color="#265652"/>
        </linearGradient>
        <linearGradient id="${key}silk" x2="0" y2="1">
          <stop stop-color="#ecd7ab"/><stop offset="1" stop-color="#926f48"/>
        </linearGradient>
        <pattern id="${key}thread" width="10" height="5" patternUnits="userSpaceOnUse">
          <path d="M0 1h10M2 2v3m6-6v4" stroke="#493b2a" opacity=".35"/>
        </pattern>
        <pattern id="${key}stone" width="29" height="16" patternUnits="userSpaceOnUse">
          <path d="m0 5 7-2 4 4-1 4-6-2zm16 1 5-3 6 6-4 4-6-2z" fill="#c1d19a" opacity=".16"/>
          <path d="m11 1 2 6m2 6 7 3M0 12l7 3M24 0l4 4" stroke="#ead7a4" opacity=".24"/>
        </pattern>
        <radialGradient id="${key}emit">
          <stop stop-color="#f0fdd7"/><stop offset=".35" stop-color="#84f3c9" stop-opacity=".78"/><stop offset="1" stop-color="#51d1c7" stop-opacity="0"/>
        </radialGradient>
        <clipPath id="${key}ring"><circle cx="403" cy="116" r="74"/></clipPath>
      </defs>
      <path d="M298 24v201" stroke="#d5bd803d"/>
      <text x="10" y="30" data-source=""></text>
      <text x="281" y="30" text-anchor="end">探测器</text>
      <text x="403" y="26" text-anchor="middle">成像示意</text>
      <g stroke="#dcbf86" stroke-width="1.6" fill="#1e3736">
        <g transform="translate(48 55) rotate(41)">
          <path d="M-28-6h14l15-8v28l-15-8h-14z"/><path d="M3-14V14M-16-6V6"/>
        </g>
        <g transform="translate(238 55) rotate(-47)">
          <rect x="-14" y="-14" width="31" height="29" rx="2"/>
          <path d="M-22-9h8V9h-8zM-24-11v22M-5-15v-4h13v4M-5-8H9V8H-5z"/>
        </g>
      </g>
      <g data-section=""></g>
      <g clip-path="url(#${key}ring)">
        <rect x="324" y="40" width="160" height="155" data-water=""/>
        <g opacity=".34" stroke-width="1.75" data-ripple="">
          <path d="M330 90q16-4 38 0t29 1m21-9q18-3 50-2M315 105q20-2 41 2m72-3q40-6 70 4M328 136q22-3 40 0m57 1q23-4 57 1m-135 9q24-4 51 1t47 0M382 158h52m-50-86h29m-71 26h21m76 10h24m-49 34h27m-79 12h6m-2-69h14"/>
        </g>
        <g data-boat="" stroke="#181f22" stroke-width="2.4">
          <path d="M344 118q64 11 119 0l-10 10q-48 6-92 0zm25 4q1-24 13-25h29q14-1 15 24m-19 1q1-22 8-23m-34 22q1-21 9-23m-2 23q1-21 7-23M442 114l17 20"/>
          <path d="m371 110 35-1m-37 7 33-2m-54 16 54 4m10 0 43-3" stroke-width="1.3"/>
        </g>
        <g data-glow="">
          <ellipse cx="403" cy="114" rx="66" ry="53" fill="url(#${key}emit)"/>
          <path d="m373 109 11-9 7 1 14-8 14 6 13 1-5 11 8 6-15 9-11-2-6 8-5-5-17 4-1-11-12-4z" fill="#9dffda" opacity=".64"/>
        </g>
      </g>
      <circle cx="403" cy="116" r="74" stroke="#ceae75" stroke-width="1.5"/>
      <path d="M324 110a79 79 0 0 1 73-73m85 85a79 79 0 0 1-73 73M403 40v7m0 138v7m-76-76h7m138 0h7" stroke="#e6c789"/>
      <text x="403" y="229" text-anchor="middle" data-observe=""></text>
    </svg>
    <div class="labSwitch">
      <label><span>覆盖厚度</span><input type="range" min="0" max="100" value="32"><output></output></label>
      <label><input type="checkbox" checked><span>含碳底稿</span></label>
    </div>
    <div class="labResult" role="status" aria-live="polite" aria-atomic="true"></div>
    <div class="labFine">剖面、光线颜色与成像均为定性示意。实际结果还受颜料、基底和仪器波段影响。</div>
  `;
  container.replaceChildren(root);
  const $=q=>root.querySelector(q);
  const pieces=name=>$('[data-'+name+']');
  const slider=$('input[type=range]'),check=$('input[type=checkbox]');
  const tabs=[...root.querySelectorAll('.labModes button')];
  let mode=1;
  const values=[32,70], choices=[true,true];
  function ray(start,end,color,alpha=1){
    const d='M'+start.join(' ')+'L'+end.join(' ');
    return `<g stroke="${color}" opacity="${alpha}"><path d="${d}" stroke-width="8" opacity=".08"/><path d="${d}" stroke-width="1.6" opacity=".55"/><path class="labBeam" d="${d}" stroke-width="3.8" stroke-dasharray="6 29"/></g>`;
  }
  function update(){
    const uv=mode===2,ir=mode===1,ix=+uv;
    const val=values[ix]/100,enabled=choices[ix];
    const top=140-Math.round(38*values[0]/100),ground=155;
    const tint=uv?'#c6a3ff':ir?'#ffae83':'#ffe5a2';
    const exit=uv?'#97ffd2':tint;
    const transmission=ir?Math.pow(1-val,1.5):Math.pow(1-val,9)*.45;
    const signal=uv?(enabled?.15+val*.85:0):(enabled?transmission:0);
    const level=uv?(val<.33?'弱':val<.67?'中':'强'):(val<.33?'薄':val<.67?'中':'厚');
    $('output').textContent=level;
    slider.setAttribute('aria-valuetext',level);
    const image=uv?(signal===0?'无明显亮斑':signal<.48?'荧光较弱':'局部有荧光'):signal<.045?'未见轮廓':signal<.3?'线条隐约':'船形显现';
    pieces('observe').textContent=image;
    pieces('source').textContent=['可见光','近红外光','紫外光'][mode];
    pieces('source').style.fill=tint;
    pieces('water').setAttribute('fill',['#c7c6a5','#d8d8d1','#283359'][mode]);
    pieces('ripple').setAttribute('stroke',['#4a665b','#645f5b','#8192c4'][mode]);
    pieces('glow').setAttribute('opacity',uv?signal:0);
    pieces('boat').setAttribute('opacity',uv?0:signal);
    const area=[136,top],hit=[136,ground-4],sensor=[222,71];
    const layers=`
      <rect x="14" y="${top}" width="264" height="${ground-top}" fill="url(#${key}pig)"/>
      <rect x="14" y="${top}" width="264" height="${ground-top}" fill="url(#${key}stone)"/>
      <rect x="14" y="${ground}" width="264" height="19" fill="url(#${key}silk)"/>
      <rect x="14" y="${ground}" width="264" height="19" fill="url(#${key}thread)"/>
      <path d="M14 ${top}h264M14 174h264" stroke="#d3ba87"/>
      ${choices[0]?'<path d="M95 155q12-4 16-6t15 1q9-5 22-1l11 1 12 5z" fill="#0b1717"/>':''}
      <path d="M37 ${(top+ground)/2}v54m99-52v52m110-32v32" stroke="#f2d39a" opacity=".78"/>
      <g text-anchor="middle"><text x="37" y="229">颜料</text><text x="136" y="229">${choices[0]?'含碳线':'无底稿'}</text><text x="246" y="229">浅底</text></g>`;
    const path=uv?ray([51,58],area,tint)+
      (enabled?`<ellipse cx="136" cy="${top}" rx="49" ry="24" fill="url(#${key}emit)" opacity="${signal}"/>`+
       ray(area,sensor,exit,signal)+ray(area,[146,top-37],exit,signal*.47)+ray(area,[107,top-35],exit,signal*.44):''):
      ray([51,58],area,tint)+ray(area,sensor,exit,1-transmission)+
      ray(area,hit,tint,transmission)+ray(hit,sensor,tint,transmission*(enabled?.08:1));
    pieces('section').innerHTML=layers+path;
    const tip=uv?(enabled?'表面材料吸收紫外光后，可能发出可见光。改变发光强弱，看看亮斑的边界是否还清楚。亮度本身无法给修补断代。':'没有明显荧光时，即使材料发生过变化，也可能看不出亮斑。试试勾选发光材料。'):
      !enabled?'这里已去掉含碳线。加回底稿并加厚覆盖层，两种情况都可能看不到线条。仅凭一张图能排除底稿吗？':
      ir?(signal<.045?'厚涂层让抵达底稿又返回探测器的光变少，线条与周围的反差随之减弱。薄一点，再观察。':'在这个样本中，近红外光较容易穿过颜料。浅底反光较多，含碳线吸收较多，探测器便记录下暗色的船形。试试加厚颜料。'):
      (signal<.045?'这层颜料遮住了船形。保持厚度不变，切换到红外反射，观察探测器能否分辨线条。':'颜料很薄时，底稿也可能在可见光下透出来。试试加厚覆盖层，再对比红外影像。');
    const result=$('.labResult'),summary='<b>'+image+'。</b>'+tip;
    if(result.innerHTML!==summary)result.innerHTML=summary;
  }
  function setMode(m){
    mode=m;
    const ix=+(m===2);
    tabs.forEach((button,i)=>button.setAttribute('aria-pressed',String(m===i)));
    slider.value=values[ix];check.checked=choices[ix];
    slider.previousElementSibling.textContent=ix?'荧光强度':'覆盖厚度';
    check.nextElementSibling.textContent=ix?'发光材料':'含碳底稿';
    slider.disabled=!!ix&&!check.checked;
    update()
  }
  tabs.forEach((button,i)=>button.onclick=()=>setMode(i));
  slider.oninput=()=>{values[+(mode===2)]=+slider.value;update()};
  check.onchange=()=>{choices[+(mode===2)]=check.checked;setMode(mode)};
  setMode(1)
};
