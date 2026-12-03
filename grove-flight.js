const sprite=new Image();
sprite.src=new URL('./santa-grove.webp',import.meta.url).href;
const ready=sprite.decode().then(()=>true,()=>false);
const outline=[[.722,.104],[.702,.166],[.673,.196],[.660,.238],[.633,.277],[.605,.335],[.589,.398],[.573,.471],[.557,.535],[.548,.608],[.534,.696],[.554,.748],[.689,.738],[.706,.79],[.758,.791],[.763,.746],[.897,.736],[.887,.675],[.885,.621],[.853,.569],[.856,.513],[.819,.459],[.856,.414],[.814,.367],[.820,.317],[.802,.266],[.806,.233],[.775,.201],[.764,.165],[.754,.134]];
const ease=t=>{const n=Math.max(0,Math.min(1,t));return n*n*(3-2*n);};

export async function flyGrove(scene,canvas,skip,onPass){
  if(!await ready)return false;
  const ctx=canvas.getContext('2d');
  if(!ctx)return false;
  const riderRatio=sprite.naturalWidth/sprite.naturalHeight;
  let frame,start,called=false;
  canvas.hidden=false;
  scene.classList.add('grove-flight');
  return new Promise(resolve=>{
    function end(event){
      cancelAnimationFrame(frame);
      skip.removeEventListener('click',end);canvas.hidden=true;
      scene.classList.remove('grove-flight');
      resolve(event?.type==='click');
    }
    skip.addEventListener('click',end,{once:true});
    function draw(now){
      start??=now;
      const t=(now-start)/1000;
      if(t>=4.7){end();return;}
      const {clientWidth:w,clientHeight:h}=canvas;
      const dpr=Math.min(devicePixelRatio,1.6);
      if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
        canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
      }
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const style=getComputedStyle(scene);
      const left=parseFloat(style.getPropertyValue('--image-left')), top=parseFloat(style.getPropertyValue('--image-top'));
      const width=parseFloat(style.getPropertyValue('--image-width')), height=parseFloat(style.getPropertyValue('--image-height'));
      const center=Math.min(w*.79,Math.max(w*.48,left+width*.725));
      const radius=Math.min(w*.31,300);
      function point(time){
        const u=Math.max(0,Math.min(1,(time-.27)/4.04));
        const angle=-.17+u*Math.PI*2.07;
        const depth=Math.sin(angle);
        const entry=1-ease(time/.68), exit=ease((time-4.13)/.57);
        return {x:center+radius*Math.cos(angle)+(entry+exit)*w*.44,
          y:Math.min(h*.44,Math.max(h*.25,top+.355*height))+depth*h*.085,
          depth,side:Math.tanh(Math.sin(angle)*13)};
      }
      const p=point(t), opacity=ease(t/.44)*(1-ease((t-4.2)/.49));
      if(!called&&t>2.92){called=true;onPass();}
      for(let i=1;i<38;i++){
        const q=point(t-i*.025);
        if(t<i*.025)break;
        const alpha=(1-i/39)**2*opacity*.62;
        ctx.fillStyle='rgba(255,209,136,'+alpha+')';
        ctx.beginPath();
        ctx.arc(q.x+Math.sin(i*7.1)*9,q.y+Math.cos(i*3.9)*8,1.1+(i%5)*.34,0,Math.PI*2);ctx.fill();
      }
      const size=Math.min(w*.64,480)*(.72-p.depth*.26);
      ctx.save();
      ctx.translate(p.x,p.y+Math.sin(t*8)*2.8);ctx.rotate(-Math.cos(t*2.7)*.085);
      ctx.scale(p.side,1);ctx.globalAlpha=opacity;
      ctx.shadowColor='#f0bf806e';ctx.shadowBlur=16*(1-p.depth*.5);
      ctx.drawImage(sprite,-size/2,-size/riderRatio/2,size,size/riderRatio);
      ctx.restore();
      if(p.depth>.15){
        ctx.save();ctx.globalCompositeOperation='destination-out';ctx.beginPath();
        outline.forEach(([x,y],index)=>{if(index)ctx.lineTo(left+x*width,top+y*height);else ctx.moveTo(left+x*width,top+y*height);});
        ctx.closePath();ctx.fill();ctx.restore();
      }
      frame=requestAnimationFrame(draw);
    }
    frame=requestAnimationFrame(draw);
  });
}