// The soundscape is synthesized only after a listener opts in.
window.inkSound = (() => {
  'use strict';
  const scale = [146.83,164.81,185,220,246.94,293.66,329.63,369.99,440,493.88,587.33,659.26];
  // Stream, wind, stereo focal point, brush-string motif (D pentatonic).
  const places = {
    home:     [.058,.040, .05,[0,3,5,6]],
    study:    [.050,.035, .00,[1,3,6,5]],
    visible:  [.055,.040, .00,[0,4,3,5]],
    infrared: [.029,.070,-.17,[0,1,4,3]],
    uv:       [.028,.028, .16,[6,8,5,7]],
    boat:     [.092,.034,-.52,[0,5,3,1]],
    pavilion: [.024,.078, .48,[4,3,1,5]],
    bridge:   [.115,.045, .12,[0,2,3,5]],
    repair:   [.025,.024, .18,[0,2,1,3]],
    complete: [.055,.040, .00,[5,6,8,10]]
  };
  let ac, master, stream, wind, brushNoise, pan, echo, timer, fade;
  let enabled=false, key='home', step=0, lastNote=-1, lastBrush=-1, version=0;
  const live=()=>enabled && !document.hidden && ac?.state==='running';
  function level(to,value) {
    const node=ac.createGain();
    node.gain.value=value;
    node.connect(to);
    return node;
  }
  function stereo(to,position) {
    if (!ac.createStereoPanner) return to;
    const p=ac.createStereoPanner();
    p.pan.value=position;
    p.connect(to);
    return p;
  }
  function init() {
    ac=new (window.AudioContext||window.webkitAudioContext)();
    master=level(ac.destination,0);
    echo=ac.createDelay(.25);
    echo.delayTime.value=.174;
    echo.connect(level(stereo(master,-.32),.13));
    const noise=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);
    const samples=noise.getChannelData(0);
    for(let i=0;i<samples.length;i++) samples[i]=2*Math.random()-1;
    function bed(freq,rate,drift,position) {
      const source=ac.createBufferSource(), filter=ac.createBiquadFilter();
      const out=stereo(master,position), gain=level(out,0);
      source.buffer=noise;
      source.loop=true;
      source.playbackRate.value=rate;
      filter.type='bandpass';
      filter.frequency.value=freq;
      filter.Q.value=.78;
      if(drift) {
        const lfo=ac.createOscillator();
        lfo.frequency.value=drift;
        lfo.connect(level(filter.frequency,freq*.31));
        lfo.start();
      }
      source.connect(filter).connect(gain);
      source.start();
      return {out,gain:gain.gain};
    }
    const water=bed(850,.84,.093,-.2);
    pan=water.out.pan;
    stream=water.gain;
    wind=bed(192,.68,.057,.34).gain;
    brushNoise=bed(2120,1,0,.26).gain;
  }
  function voice(target,freq,vol,start,duration,end,attack=.009) {
    const osc=ac.createOscillator(), env=level(target,0);
    osc.frequency.setValueAtTime(freq,start);
    osc.frequency.exponentialRampToValueAtTime(end,start+duration*.6);
    env.gain.setValueAtTime(0,start);
    env.gain.linearRampToValueAtTime(vol,start+attack);
    env.gain.exponentialRampToValueAtTime(.00001,start+duration);
    osc.connect(env);
    osc.start(start);
    osc.stop(start+duration+.01);
  }
  function pluck(freq,amount,offset=0) {
    const bus=level(stereo(master,places[key][2]),amount);
    bus.connect(echo);
    const at=ac.currentTime+offset;
    voice(bus,freq*1.003,.12,at,2.3,freq);
    voice(bus,freq*2.001,.053,at,1.12,freq*2);
    voice(bus,freq*3.008,.023,at,.52,freq*3.003);
    voice(bus,freq*5.02,.012,at,.17,freq*5);
  }
  function tone(freq=440) {
    if(!live()||ac.currentTime-lastNote<.135)return;
    lastNote=ac.currentTime;
    const pitch=scale.reduce((a,b)=>Math.abs(a-freq)<Math.abs(b-freq)?a:b);
    pluck(pitch,.81);
    if(key==='complete') pluck(scale[5],.58,.33);
  }
  function wander() {
    if(!live())return;
    if(step%4===2 && ['home','boat','pavilion','bridge'].includes(key)) {
      const side=stereo(master,.63), at=ac.currentTime;
      voice(side,1480,.009,at,.20,1980,.046);
      voice(side,1860,.006,at+.27,.29,1330,.044);
    } else if(ac.currentTime-lastNote>2) {
      const motif=places[key][3];
      pluck(scale[motif[step%4]],.33);
      if(step%2===1)pluck(scale[motif[(step+1)%4]],.21,.79);
    }
    step++;
    timer=setTimeout(wander,6600+Math.random()*4600);
  }
  function scene(name) {
    if(!Object.hasOwn(places,name))return;
    key=name;
    if(!live())return;
    const [water,breeze,position]=places[key];
    stream.setTargetAtTime(water,ac.currentTime,.55);
    wind.setTargetAtTime(breeze,ac.currentTime,.68);
    pan?.setTargetAtTime(position,ac.currentTime,.45);
  }
  function brush(speed=5) {
    if(!live() || ac.currentTime-lastBrush<.04)return;
    lastBrush=ac.currentTime;
    const value=.018+Math.min(Math.abs(speed)||0,20)*.0019;
    brushNoise.setTargetAtTime(value,lastBrush,.012);
    brushNoise.setTargetAtTime(0,lastBrush+.038,.03);
  }
  async function sync() {
    const epoch=++version;
    clearTimeout(timer);
    clearTimeout(fade);
    if(!ac)return;
    if(!enabled || document.hidden) {
      master.gain.setTargetAtTime(0,ac.currentTime,.014);
      if(document.hidden)await ac.suspend();
      else fade=setTimeout(()=>ac.suspend(),105);
      return;
    }
    await ac.resume();
    if(epoch!==version||!live())return;
    master.gain.setTargetAtTime(.68,ac.currentTime,.052);
    scene(key);
    timer=setTimeout(wander,4300);
  }
  document.addEventListener('visibilitychange',()=>sync().catch(()=>{}));
  return Object.freeze({
    async toggle() {
      if(!ac)init();
      enabled=!enabled;
      try{await sync()}catch(error){enabled=false;throw error}
      if(live())tone(440);
      return enabled;
    },
    scene,tone,brush
  });
})();
