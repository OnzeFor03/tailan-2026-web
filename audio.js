const melody = [
  [64,1],[64,1],[64,2],[64,1],[64,1],[64,2],[64,1],[67,1],[60,1.5],[62,.5],[64,3],[0,1],
  [65,1],[65,1],[65,1.5],[65,.5],[65,1],[64,1],[64,1],[64,.5],[64,.5],[67,1],[67,1],[65,1],[62,1],[60,3],[0,1],
];
export function holidayAudio(button) {
  let context, master, bells, voice, next, index, enabled=false, generation=0, greeting;
  const greetingFile=fetch(new URL('./santa.wav',import.meta.url)).then(response=>response.ok?response.arrayBuffer():null).catch(()=>null);
  const beat=.32;
  function note(pitch,time,duration,level){
    const oscillator=context.createOscillator(), envelope=context.createGain();
    oscillator.type='sine';oscillator.frequency.value=440*2**((pitch-69)/12);
    envelope.gain.setValueAtTime(.0001,time);
    envelope.gain.exponentialRampToValueAtTime(level,time+.022);
    envelope.gain.exponentialRampToValueAtTime(.0001,time+duration);
    oscillator.connect(envelope).connect(bells);oscillator.start(time);oscillator.stop(time+duration);
  }
  function queue(){
    if(context.state!=='running')return;
    if(next<context.currentTime)next=context.currentTime+.04;
    while(next<context.currentTime+.24){
      const [pitch,duration]=melody[index];
      if(pitch){note(pitch,next,.72,.095);note(pitch+12,next,.36,.022);if(index%4===0)note(pitch-12,next,1.05,.035);}
      next+=duration*beat;index=(index+1)%melody.length;
    }
  }
  function update(){
    button.textContent=enabled?'♫ Дуу унтраах':'♪ Дуу асаах';
    button.setAttribute('aria-pressed',String(enabled));
  }
  function enable(){
    if(enabled)return;
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    if(!context){
      context=new Audio();
      master=context.createGain();master.connect(context.destination);
      bells=context.createGain();bells.connect(master);
      voice=context.createGain();voice.gain.value=.68;voice.connect(master);
      greeting=greetingFile.then(bytes=>bytes?context.decodeAudioData(bytes):null).catch(()=>null);
    }
    enabled=true;update();
    const run=++generation;
    context.resume().then(()=>{
      if(!enabled||run!==generation)return;
      master.gain.setTargetAtTime(1,context.currentTime,.04);
      bells.gain.setTargetAtTime(1,context.currentTime,.08);
      next=context.currentTime+.04;index=0;queue();
      timer=window.setInterval(queue,90);
    }).catch(()=>{if(run===generation){enabled=false;update();}});
  }
  let timer;
  function silence(){
    enabled=false;++generation;if(timer)clearInterval(timer);
    if(context)master.gain.setTargetAtTime(.0001,context.currentTime,.04);
    update();
  }
  button.onclick=()=>enabled?silence():enable();
  async function santa(){
    if(!enabled||!greeting)return;
    const run=generation,buffer=await greeting;
    if(!buffer||!enabled||run!==generation||context.state!=='running')return;
    const source=context.createBufferSource(), now=context.currentTime;
    source.buffer=buffer;source.playbackRate.value=.88;source.connect(voice);
    bells.gain.cancelScheduledValues(now);bells.gain.setTargetAtTime(.22,now,.07);
    source.start();
    source.onended=()=>{if(run===generation&&enabled)bells.gain.setTargetAtTime(1,context.currentTime,.16);};
  }
  function effect(kind){
    if(!enabled||context?.state!=='running')return;
    const now=context.currentTime;
    if(kind==='spark'){
      toneEffect(76,now,.54);toneEffect(83,now+.08,.72);toneEffect(88,now+.16,.8);
      return;
    }
    const landing=kind==='land', length=landing?.51:.74;
    const buffer=context.createBuffer(1,Math.floor(context.sampleRate*length),context.sampleRate);
    const samples=buffer.getChannelData(0);
    for(let i=0;i<samples.length;i++){
      const t=i/context.sampleRate;
      samples[i]=(Math.random()*2-1)*Math.exp(-t*(landing?13:6))*(landing?1:.52+Math.sin(t*108)**4);
    }
    const source=context.createBufferSource(), filter=context.createBiquadFilter(), level=context.createGain();
    source.buffer=buffer;
    filter.type=landing?'lowpass':'bandpass';filter.frequency.value=landing?270:2200;
    level.gain.value=landing?.66:.25;
    source.connect(filter).connect(level).connect(master);source.start(now);
    if(landing)toneEffect(35,now,.17,.26);
  }
  function toneEffect(pitch,now,length,volume=.105){
    const voice=context.createOscillator(), gain=context.createGain();
    voice.frequency.value=440*2**((pitch-69)/12);
    gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(volume,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+length);
    voice.connect(gain).connect(master);voice.start(now);voice.stop(now+length);
  }
  return {enable,santa,effect};
}