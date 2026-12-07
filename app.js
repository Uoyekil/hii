const pages=[...document.querySelectorAll('.page')];
const nav=[...document.querySelectorAll('.nav-item')];
function showPage(name){pages.forEach(p=>p.classList.toggle('active',p.dataset.page===name));nav.forEach(n=>n.classList.toggle('selected',n.dataset.target===name));window.mistSplashEnvironment?.({active:name==='intro'});window.siteMusic?.onPageChange(name);}
nav.forEach(n=>n.addEventListener('click',()=>showPage(n.dataset.target)));
// Light, low-density grayscale petals only appear while the Memories page is active.
const memoriesPage=document.querySelector('.memories');
const petalField=document.createElement('div');
petalField.className='petal-field';
petalField.setAttribute('aria-hidden','true');
memoriesPage.appendChild(petalField);
const petalSettings=[
  [4,11,18,17,-32,.48],[12,14,22,13,26,.64],[19,9,20,21,-18,.42],
  [27,13,25,16,34,.56],[35,10,19,12,-28,.52],[43,15,24,19,22,.44],
  [51,8,21,14,-36,.62],[59,12,23,18,30,.48],[67,9,18,13,-20,.55],
  [75,14,26,20,28,.42],[83,10,22,15,-30,.58],[92,13,24,18,24,.46],
  [23,17,28,23,38,.35],[71,16,27,22,-34,.38],[96,8,20,14,-24,.52],[2,16,29,24,32,.34]
];
petalSettings.forEach(([x,size,duration,delay,drift,alpha])=>{
  const petal=document.createElement('i');
  petal.className='falling-petal';
  petal.style.setProperty('--x',x+'%');
  petal.style.setProperty('--size',size+'px');
  petal.style.setProperty('--duration',duration+'s');
  petal.style.setProperty('--delay',(-delay)+'s');
  petal.style.setProperty('--drift',drift+'vw');
  petal.style.setProperty('--alpha',alpha);
  petalField.appendChild(petal);
});

window.addEventListener('mist:enter',()=>showPage('letter'));
// A single folded sheet unfolds into the full letter.
const letter=document.querySelector('.letter');
const foldedSheet=document.querySelector('#foldedSheet');
let opened=false;
foldedSheet.addEventListener('click',async()=>{
  if(opened)return;
  opened=true;
  document.querySelector('#openNote').style.opacity=0;
  letter.classList.add('opened');
  await wait(1050);
  letter.classList.add('unfolded');
});
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const letterPages=[
  `<p class="paper-date">A DAY TO REMEMBER</p><h2>To 亲爱的小缕缕缕缕缕：</h2><p>用手打出来的信怎么不算手写信呢（目移*。</p><p>主要是我想repo手写信没办法预制，想给宝宝的话就只能这样了😢而且我写字丑丑的，除了装忧郁也写不出别的东西。这样的话还可以加一些小巧思😉小蛋糕是因为生日！虽然不确定是不是今天，然后歌曲是我想分享给你和西米露露的，其他的差不多就这样啦。</p><p>哦对，说在前面，我基本是梦到哪说哪，所以可能会有点看不懂？这样的话看祝福就可以|･ω･｀)</p><p class="paper-sign">翻下一页继续看 →</p>`,
  `<p class="paper-date">ABOUT TODAY · 02</p><h2>然后我先夸夸！</h2><p>宝宝真的超级超级帅！很用心的COS，就像Simon真的站在我面前一样🥺超大只，非常有安全感的体型差。(/ω＼)还香香的，但是感觉这个香水在我身上跟在宝宝身上的味道不一样是怎么回事*</p><p>我一直在傻笑qwq然后行程也没有安排，希望小宝宝不会觉得无聊呀呀呀，然后照片可以下次多拍点，我要努力进化成不怕镜头版。居然已经开始想下次了吗*😈</p><p class="paper-sign">继续翻下一页 →</p>`,
  `<p class="paper-date">ALWAYS & FOREVER · 03</p><h2>一点点碎碎念 🥺🤲🏻🖤</h2><p>宝宝特别温柔特别有耐心，超级超级真诚！一直在夸我🥹(害羞.jpg）因为我想哭还一直抱抱…💧陪了我那么久，现在还在戒断中🤲🏻💧</p><p>真的感觉自己很幸运…因为没什么固定深入具体的属性所以一直都是单机人，在什么圈子都像老年人一样（悲。去年想过约委托，因为没有合适的老师所以就放弃了……今年再想起来的时候就刚好碰到宝宝，幸运的拥有了一次超幸福委托体验。</p><p class="paper-sign">最后希望Simon Reilly和你都能一直幸福…<br><span>From 某个很开心的人</span></p>`
];let pageNo=0;function renderLetter(){document.querySelector('#paperContent').innerHTML=letterPages[pageNo];document.querySelector('#pageCount').textContent=`0${pageNo+1} / 03`;document.querySelector('#prevPage').disabled=pageNo===0;document.querySelector('#nextPage').disabled=pageNo===2;}
document.querySelector('#prevPage').addEventListener('click',()=>{pageNo=Math.max(0,pageNo-1);renderLetter()});document.querySelector('#nextPage').addEventListener('click',()=>{pageNo=Math.min(2,pageNo+1);renderLetter()});renderLetter();
// PHOTO WALL REBUILD — independent of page-load timing and mobile canvas quirks.
const photoRail=document.getElementById('photoRail');
const photoCards=[...document.querySelectorAll('.reveal-card')];
const photoCounter=document.getElementById('photoCounter');
const scratchStates=new WeakMap();

function mountScratch(card){
  const canvas=card.querySelector('.scratch-foil');
  if(!canvas || scratchStates.has(canvas)) return;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  if(!ctx) return;
  const state={ctx,ready:false,drawing:false,mode:'',last:null,revealed:false};
  scratchStates.set(canvas,state);

  function paint(){
    if(state.revealed) return;
    const r=card.getBoundingClientRect();
    if(r.width<80 || r.height<120) return;
    const dpr=Math.min(window.devicePixelRatio||1,2);
    const w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
    if(canvas.width===w && canvas.height===h && state.ready) return;
    let previous=null;
    if(state.ready){
      previous=document.createElement('canvas');previous.width=canvas.width;previous.height=canvas.height;
      previous.getContext('2d').drawImage(canvas,0,0);
    }
    canvas.width=w;canvas.height=h;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    const g=ctx.createLinearGradient(0,0,r.width,r.height);
    g.addColorStop(0,'#aaa');g.addColorStop(.18,'#555');g.addColorStop(.42,'#929292');
    g.addColorStop(.68,'#444');g.addColorStop(1,'#777');
    ctx.globalCompositeOperation='source-over';ctx.fillStyle=g;ctx.fillRect(0,0,r.width,r.height);
    for(let y=0;y<r.height;y+=4){
      ctx.fillStyle=y%8===0?'rgba(255,255,255,.10)':'rgba(0,0,0,.08)';
      ctx.fillRect(0,y,r.width,1);
    }
    const shine=ctx.createLinearGradient(0,0,r.width,0);
    shine.addColorStop(0,'rgba(255,255,255,.02)');shine.addColorStop(.5,'rgba(255,255,255,.19)');shine.addColorStop(1,'rgba(255,255,255,.02)');
    ctx.fillStyle=shine;ctx.fillRect(0,0,r.width,r.height);
    ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.fillStyle='rgba(244,224,184,.96)';ctx.font='600 11px Georgia,serif';
    ctx.fillText('SCRATCH TO REVEAL',r.width/2,r.height*.48);
    ctx.fillStyle='rgba(255,255,255,.76)';ctx.font='9px Georgia,serif';
    ctx.fillText('141  ·  A MEMORY',r.width/2,r.height*.48+22);
    if(previous){
      ctx.globalCompositeOperation='destination-out';
      ctx.drawImage(previous,0,0,previous.width/dpr,previous.height/dpr);
    }
    ctx.globalCompositeOperation='source-over';state.ready=true;
  }
  function erase(x,y){
    const radius=Math.max(22,card.clientWidth*.075);
    ctx.globalCompositeOperation='destination-out';ctx.lineCap='round';ctx.lineJoin='round';
    ctx.lineWidth=radius*2;ctx.beginPath();
    if(state.last){ctx.moveTo(state.last.x,state.last.y);ctx.lineTo(x,y);}
    else ctx.arc(x,y,radius,0,Math.PI*2);
    ctx.stroke();state.last={x,y};ctx.globalCompositeOperation='source-over';
  }
  function clearRatio(){
    try{
      const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
      let clear=0,total=0;
      for(let i=3;i<data.length;i+=96){total++;if(data[i]<32)clear++;}
      return clear/Math.max(1,total);
    }catch(_){return 0;}
  }
  function finish(){
    if(!state.drawing)return;
    state.drawing=false;state.last=null;
    if(state.mode==='scratch' && clearRatio()>.34){
      state.revealed=true;canvas.classList.add('is-revealed');
      setTimeout(()=>{canvas.remove();},650);
    }
    state.mode='';
  }
  canvas.addEventListener('pointerdown',e=>{
    if(state.revealed||!state.ready)return;
    state.drawing=true;state.mode='pending';state.startX=e.clientX;state.startY=e.clientY;
    state.startScroll=photoRail.scrollLeft;state.last=null;
    if(e.pointerType!=='touch'){try{canvas.setPointerCapture(e.pointerId)}catch(_){}}
    if(e.pointerType==='touch') erase(e.offsetX,e.offsetY);
  });
  canvas.addEventListener('pointermove',e=>{
    if(!state.drawing||state.revealed)return;
    const dx=e.clientX-state.startX,dy=e.clientY-state.startY;
    if(state.mode==='pending' && Math.hypot(dx,dy)>6){
      state.mode=Math.abs(dx)>Math.abs(dy)*1.18?'scroll':'scratch';
    }
    if(state.mode==='scroll'){
      if(e.pointerType!=='touch')photoRail.scrollLeft=state.startScroll-dx;
      return;
    }
    if(state.mode==='scratch'){
      const r=canvas.getBoundingClientRect();erase(e.clientX-r.left,e.clientY-r.top);
    }
  });
  canvas.addEventListener('pointerup',finish);
  canvas.addEventListener('pointercancel',finish);
  canvas.addEventListener('lostpointercapture',finish);
  paint();
  if('ResizeObserver'in window){
    const ro=new ResizeObserver(()=>{if(!state.drawing)paint();});
    ro.observe(card);
  }
}
function updatePhotoCounter(){
  if(!photoRail||!photoCounter)return;
  const center=photoRail.scrollLeft+photoRail.clientWidth/2;
  let closest=0,dist=Infinity;
  photoCards.forEach((card,i)=>{
    const d=Math.abs(card.offsetLeft+card.offsetWidth/2-center);
    if(d<dist){dist=d;closest=i;}
  });
  photoCounter.textContent=`0${closest+1} / 0${photoCards.length}`;
}
function initializePhotoWall(){
  if(!photoRail)return;
  photoCards.forEach(mountScratch);
  updatePhotoCounter();
}
if(photoRail){
  photoRail.addEventListener('scroll',()=>requestAnimationFrame(updatePhotoCounter),{passive:true});
  window.addEventListener('resize',()=>requestAnimationFrame(initializePhotoWall));
  window.addEventListener('pageshow',()=>requestAnimationFrame(initializePhotoWall));
  document.querySelectorAll('.nav-item[data-target="memories"]').forEach(btn=>{
    btn.addEventListener('click',()=>{requestAnimationFrame(()=>requestAnimationFrame(initializePhotoWall));});
  });
  if(document.fonts?.ready)document.fonts.ready.then(()=>requestAnimationFrame(initializePhotoWall));
  window.addEventListener('load',()=>requestAnimationFrame(initializePhotoWall));
  initializePhotoWall();
}

// Cake interaction: tap flames or use the blow-out button. A small original
// music-box phrase is synthesized locally; no external audio asset is required.
const cakeScene=document.querySelector('#cakeScene');
const candles=[...document.querySelectorAll('.candle')];

// Animated 3D point-cloud cake, adapted from the supplied R reference.
// The cake geometry is drawn locally on canvas (no image or external library required).
(function renderParticleCake(){
  const canvas=document.getElementById('cakeParticles');
  if(!canvas||!cakeScene)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  let width=0,height=0,dpr=1,angle=0,raf=0;
  let seed=5200;
  const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  const points=[];
  const add=(x,y,z,color,size,type='cake',alpha=1)=>points.push({x,y,z,color,size,type,alpha});
  const cakeColors=['#090909','#17130D','#292016'];
  // Lower tier, upper tier and their soft, stippled cake surfaces.
  for(let i=0;i<3000;i++){
    const y=-.52+rand()*.37,r=.52*Math.sqrt(rand()),t=rand()*Math.PI*2;
    add(r*Math.cos(t),y,r*Math.sin(t),cakeColors[Math.floor(rand()*3)],.8+rand()*.9,'body',.96);
  }
  for(let i=0;i<2300;i++){
    const y=-.15+rand()*.33,r=.33*Math.sqrt(rand()),t=rand()*Math.PI*2;
    add(r*Math.cos(t),y,r*Math.sin(t),cakeColors[Math.floor(rand()*3)],.8+rand()*.8,'body',.97);
  }
  // Cream piping around each tier.
  for(let i=0;i<1250;i++){
    const t=rand()*Math.PI*2, r=.52+.025*Math.sin(16*t);
    add(r*Math.cos(t),-.15+.012*Math.cos(16*t),r*Math.sin(t),rand()>.35?'#E7C77E':'#B88A3E',1.6+rand()*1.1,'cream');
  }
  for(let i=0;i<900;i++){
    const t=rand()*Math.PI*2,r=.33+.018*Math.sin(12*t);
    add(r*Math.cos(t),.18+.01*Math.cos(12*t),r*Math.sin(t),rand()>.35?'#F1D99A':'#C79A4D',1.5+rand(),'cream');
  }
  // Plate.
  for(let i=0;i<1000;i++){
    const r=.75*Math.sqrt(rand()),t=rand()*Math.PI*2;
    add(r*Math.cos(t),-.56+(rand()-.5)*.018,r*Math.sin(t),rand()>.5?'#D5AE63':'#60451F',.8+rand(),'plate',.9);
  }
  // Tiny pearls and berries around both tiers.
  const decor=['#090909','#1B160D','#D7AE62','#F5D98F'];
  for(let i=0;i<620;i++){
    const upper=rand()>.52,t=rand()*Math.PI*2;
    const r=upper?.337:.528;
    const y=upper?-.12+rand()*.29:-.49+rand()*.33;
    add(r*Math.cos(t),y,r*Math.sin(t),decor[Math.floor(rand()*decor.length)],1.4+rand()*2.1,'decor');
  }
  // Seven candles, evenly spaced on the top tier.
  const candleCenters=[];
  for(let k=0;k<7;k++){
    const t=k*Math.PI*2/7, cx=.20*Math.cos(t),cz=.20*Math.sin(t);
    candleCenters.push({x:cx,z:cz});
    for(let i=0;i<105;i++){
      const y=.18+rand()*.20;
      add(cx+(rand()-.5)*.014,y,cz+(rand()-.5)*.014,rand()>.48?'#D9B45F':'#17130D',1.3+rand()*.8,'candle');
    }
  }
  // Flame points are redrawn each frame so the flame can flicker and be blown out.
  for(let i=0;i<220;i++){
    const x=rand()*1.8-.9,y=rand()*1.8-.3,z=rand()*1.8-.9;
    add(x,y,z,['#FF8C00','#FFFF00','#FFB347'][Math.floor(rand()*3)],1+rand()*1.5,'sparkle',.35+rand()*.55);
  }
  let flamesOn=true;
  const fit=()=>{
    const r=canvas.getBoundingClientRect();if(r.width<20||r.height<20)return;
    dpr=Math.min(window.devicePixelRatio||1,2);width=r.width;height=r.height;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  };
  const resizeObserver=('ResizeObserver'in window)?new ResizeObserver(fit):null;
  resizeObserver?.observe(canvas);window.addEventListener('resize',fit);fit();
  const frame=()=>{
    if(!width||!height){fit();raf=requestAnimationFrame(frame);return;}
    ctx.clearRect(0,0,width,height);
    const scale=Math.min(width/1.65,height/1.65),cx=width/2,cy=height*.56;
    const draw=[];
    for(const p of points){
      if(p.type==='sparkle')continue;
      const xr=p.x*Math.cos(angle)-p.z*Math.sin(angle);
      const zr=p.z*Math.cos(angle)+p.x*Math.sin(angle);
      const depth=1/(2.6-zr);
      draw.push({x:cx+xr*depth*2.1*scale,y:cy-p.y*depth*2.1*scale,z:zr,
        color:p.color,size:p.size*depth*1.45,alpha:p.alpha*((zr+1.2)/2.2)});
    }
    if(flamesOn){
      candleCenters.forEach((c,k)=>{
        const flicker=Math.sin(performance.now()/125+k*1.7)*.012;
        for(let j=0;j<46;j++){
          const y=.385+rand()*.09;
          const radius=(.46-y)*(.23+rand()*.3);
          const t=rand()*Math.PI*2;
          const x=c.x+radius*Math.cos(t)+flicker;
          const z=c.z+radius*Math.sin(t);
          const xr=x*Math.cos(angle)-z*Math.sin(angle),zr=z*Math.cos(angle)+x*Math.sin(angle);
          const depth=1/(2.6-zr);
          draw.push({x:cx+xr*depth*2.1*scale,y:cy-y*depth*2.1*scale,z:zr,
            color:rand()>.42?'#FF8C00':'#FFFF00',size:(1.6+rand()*2.2)*depth,alpha:.92});
        }
      });
    }
    draw.sort((a,b)=>a.z-b.z);
    draw.forEach(p=>{
      ctx.globalAlpha=Math.max(.12,Math.min(1,p.alpha));
      ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,Math.max(.55,p.size),0,Math.PI*2);ctx.fill();
    });
    ctx.globalAlpha=1;
    angle+=.0036;
    raf=requestAnimationFrame(frame);
  };
  frame();
  const syncFlames=()=>{flamesOn=candles.some(c=>!c.classList.contains('extinguished'));};
  candles.forEach(c=>c.addEventListener('click',()=>requestAnimationFrame(syncFlames)));
  document.getElementById('blowCandles')?.addEventListener('click',()=>setTimeout(syncFlames,0));
  document.getElementById('cakeScene')?.addEventListener('click',()=>setTimeout(syncFlames,0));
})();
function blowOut(){candles.forEach(c=>c.classList.add('extinguished'));cakeScene.classList.add('wished');}
candles.forEach(c=>c.addEventListener('click',()=>{c.classList.toggle('extinguished');if(candles.every(x=>x.classList.contains('extinguished')))cakeScene.classList.add('wished')}));
document.querySelector('#blowCandles').addEventListener('click',()=>{const allOff=candles.every(c=>c.classList.contains('extinguished'));if(allOff){candles.forEach(c=>c.classList.remove('extinguished'));cakeScene.classList.remove('wished')}else blowOut()});
let melodyContext=null,melodyTimer=null,melodyPlaying=false;
const melody=[523.25,659.25,783.99,659.25,587.33,698.46,880,783.99,659.25,587.33,523.25];
function stopMelody(){if(melodyTimer)clearInterval(melodyTimer);melodyTimer=null;melodyPlaying=false;document.querySelector('#cakePlay').textContent='♫ 播放旋律';if(melodyContext){melodyContext.close();melodyContext=null}}
document.querySelector('#cakePlay').addEventListener('click',async()=>{
  if(melodyPlaying){stopMelody();return}
  const AudioCtx=window.AudioContext||window.webkitAudioContext;if(!AudioCtx)return;
  melodyContext=new AudioCtx();await melodyContext.resume();melodyPlaying=true;document.querySelector('#cakePlay').textContent='Ⅱ 暂停旋律';let i=0;
  const playNote=()=>{if(!melodyContext)return;const osc=melodyContext.createOscillator(),gain=melodyContext.createGain();osc.type='sine';osc.frequency.value=melody[i%melody.length];gain.gain.setValueAtTime(.0001,melodyContext.currentTime);gain.gain.exponentialRampToValueAtTime(.09,melodyContext.currentTime+.025);gain.gain.exponentialRampToValueAtTime(.0001,melodyContext.currentTime+.42);osc.connect(gain);gain.connect(melodyContext.destination);osc.start();osc.stop(melodyContext.currentTime+.44);i++};playNote();melodyTimer=setInterval(playNote,480);
});
window.addEventListener('pagehide',stopMelody);
// Player controls are UI-only until the owner supplies an audio file.
