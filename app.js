import {regions} from './regions.js';
import {holidayAudio} from './audio.js';
import {flyGrove} from './grove-flight.js';
const get = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const region of regions) get('region').add(new Option(region,region));
const dialog = get('letter'), envelope = get('envelope'), sound = get('sound');
const audio=holidayAudio(sound), scene=get('scene'), skip=get('skipHearth');
let opening=false, introPlayed=false, soundChosen=false;
const backdrop=scene.querySelector('.backdrop');
function placeScene(){
  const {width,height}=scene.getBoundingClientRect();
  const mobile=width<=640;
  const scale=Math.max(width/1536,height/1024);
  const imageWidth=1536*scale, imageHeight=1024*scale;
  const imageLeft=(width-imageWidth)*(mobile?.76:.64);
  const imageTop=(height-imageHeight)*.5;
  const branch=imageLeft+imageWidth*.701;
  for(const [key,value] of Object.entries({left:imageLeft,top:imageTop,width:imageWidth,height:imageHeight})){
    scene.style.setProperty('--image-'+key,value+'px');
  }
  scene.style.setProperty('--branch-x',Math.max(56,Math.min(width-36,branch))+'px');
  scene.style.setProperty('--branch-y',imageTop+imageHeight*.485+'px');
}
placeScene();
new ResizeObserver(placeScene).observe(backdrop);

function envelopePath(){
  const {width,height}=scene.getBoundingClientRect();
  const style=getComputedStyle(scene);
  const x=parseFloat(style.getPropertyValue('--branch-x'));
  const y=parseFloat(style.getPropertyValue('--branch-y'));
  const middleX=width*.50, middleY=height*.49;
  const scale=Math.min(width*.68,340)/envelope.offsetWidth;
  const key=(left,top,angle,turn,size,offset,easing)=>({
    left:left+'px',top:top+'px',offset,easing,
    transform:'translate(-50%,-50%) perspective(580px) rotate('+angle+'deg) rotateY('+turn+'deg) scale('+size+')'
  });
  return [
    key(x,y,-7,-13,1,0,'cubic-bezier(.25,.15,.42,1)'),
    key(x-6,y+13,7,-5,1.04,.18,'ease-in'),
    key(x+(middleX-x)*.52,y+(middleY-y)*.44+24,-11,-24,1+(scale-1)*.36,.50,'cubic-bezier(.15,.62,.3,1)'),
    key(middleX,middleY,1,2,scale,1,'ease-out')
  ];
}
let arrived=false;
let parked;
async function revealLetter(){
  if(!reduced){
    scene.classList.add('letter-away');
    parked=envelope.animate(envelopePath(),{duration:1420,fill:'forwards'});
    try{await parked.finished;}catch{}
    arrived=true;
    scene.classList.add('letter-reading');
  }
  dialog.showModal();
}
dialog.addEventListener('close',async()=>{
  try{
    if(arrived){
      const path=envelopePath().reverse().map((frame,index)=>({...frame,offset:1-frame.offset,easing:index===0?'cubic-bezier(.4,.05,.8,.4)':'ease-in-out'}));
      scene.classList.remove('letter-reading');
      parked?.cancel();
      const returning=envelope.animate(path,{duration:1160,fill:'both'});
      try{await returning.finished;}catch{}finally{returning.cancel();}
    }
  }finally{
    parked=null;arrived=false;scene.classList.remove('letter-away','letter-reading');opening=false;
    get('open').disabled=false;envelope.disabled=false;
  }
});
function openLetter(){
  if(opening||dialog.open)return;
  if(!soundChosen)audio.enable();
  opening=true;get('open').disabled=true;envelope.disabled=true;
  if(introPlayed||reduced){revealLetter();return;}
  introPlayed=true;
  approachTree();
}
async function approachTree(){
  skip.hidden=false;
  const skipped=await flyGrove(scene,get('groveFlight'),skip,()=>{audio.santa();audio.effect('spark');});
  if(skipped){skip.hidden=true;await revealLetter();return;}
  scene.classList.add('grove-approach');
  audio.effect('spark');
  await new Promise(resolve=>{
    const ready=()=>{
      clearTimeout(timer);skip.removeEventListener('click',ready);resolve();
    };
    const timer=setTimeout(ready,1700);
    skip.addEventListener('click',ready,{once:true});
  });
  skip.hidden=true;
  try{await revealLetter();}finally{scene.classList.remove('grove-approach');}
}
const soundToggle=sound.onclick;
sound.onclick=()=>{soundChosen=true;soundToggle();};
get('open').onclick=envelope.onclick=openLetter;
get('close').onclick=()=>dialog.close();
get('accept').onclick=()=>{get('invite').hidden=true;get('registration').hidden=false;get('region').focus();};
const decline=get('decline');
let dodgeArmed=true;
function dodge(){
  decline.classList.toggle('dodged');
}
dialog.addEventListener('pointermove',event=>{
  if(event.pointerType!=='mouse'||get('invite').hidden)return;
  const bounds=decline.getBoundingClientRect();
  const near=event.clientX>=bounds.left-18 && event.clientX<=bounds.right+18 &&
    event.clientY>=bounds.top-12 && event.clientY<=bounds.bottom+12;
  if(!near){dodgeArmed=true;return;}
  if(dodgeArmed){dodgeArmed=false;dodge();}
});
decline.addEventListener('pointerdown',event=>{
  event.preventDefault();
  if(event.pointerType==='mouse')dodge();
});
decline.addEventListener('click',event=>{
  event.preventDefault();
  if(!event.detail)dodge();
});
dialog.addEventListener('close',()=>{decline.classList.remove('dodged');dodgeArmed=true;});
get('seeGift').onclick=()=>{dialog.close();const gift=get('gift');gift.hidden=false;};
get('rsvp').onsubmit=async event=>{
  event.preventDefault();const form=event.currentTarget, button=form.querySelector('button'), status=form.querySelector('.status');
  button.disabled=true;status.textContent='Баталгаажуулж байна…';
  try{
    const response=await fetch('https://shidet-shunu-2026.remarkablepear3.chatgpt.site/api/rsvp',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
    const data=await response.json();if(!response.ok)throw new Error(data.error);
    get('registration').hidden=true;get('thanks').hidden=false;
    get('confirmation').textContent=data.name+', бүртгэлээ баталгаажууллаа. Таны азын дугаар №'+data.lucky+'.';
    get('giftNumber').textContent='№'+data.lucky;get('seeGift').focus();
  }catch(error){status.textContent=error.message||'Дахин оролдоно уу.';}finally{button.disabled=false;}
};
const canvas=get('snow'), ctx=canvas.getContext('2d');
if(ctx&&!reduced){
  let width,height, flakes,last;
  const resize=()=>{
    width=canvas.clientWidth;height=canvas.clientHeight;
    const ratio=Math.min(devicePixelRatio,2);
    canvas.width=width*ratio;canvas.height=height*ratio;ctx.scale(ratio,ratio);
    flakes=Array.from({length:Math.min(105,Math.round(width/12))},()=>{
      const depth=Math.random()**2;
      return {x:Math.random()*width,y:Math.random()*height,depth,phase:Math.random()*6};
    });
  };
  resize();new ResizeObserver(resize).observe(canvas);
  function frame(time){
    const elapsed=Math.min(.04,(time-(last??time))/1000);last=time;
    ctx.clearRect(0,0,width,height);
    const wind=6+Math.sin(time/3100)*8;
    for(const f of flakes){
      f.y+=elapsed*(9+f.depth*44);
      f.x+=elapsed*(wind*(1+f.depth)+Math.sin(time/1500+f.phase)*6);
      if(f.y>height+6){f.y=-6;f.x=Math.random()*width;}
      if(f.x>width+6)f.x=-6;
      if(f.x< -6)f.x=width+6;
      ctx.fillStyle='rgba(234,239,245,'+(.11+f.depth*.4)+')';
      ctx.beginPath();ctx.ellipse(f.x,f.y,.43+f.depth*1.35,.48+f.depth*1.8,-.25,0,Math.PI*2);ctx.fill();
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
