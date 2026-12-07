/* Site soundtrack manager.
   Opening track: owner supplies music/opening.mp3.
   Cake track: original Web Audio instrumental arrangement of the public-domain
   "Happy Birthday to You" melody; no third-party recording is bundled.
*/
(() => {
  const toggle=document.getElementById('siteMusicToggle');
  if(!toggle)return;
  const label=toggle.querySelector('.music-toggle-label');
  const icon=toggle.querySelector('.music-toggle-icon');
  const opening=new Audio('music/opening.mp3');
  opening.loop=true;
  opening.preload='auto';
  opening.volume=0.62;

  let started=false;
  let mode='idle'; // idle | opening | birthday | paused
  let cakeContext=null;
  let cakeTimer=null;
  let cakeIndex=0;
  let cakePaused=false;

  // Notes are in concert pitch. A gentle, bell-like timbre is synthesized locally.
  const hz={
    C4:261.63,D4:293.66,E4:329.63,F4:349.23,G4:392.00,A4:440.00,Bb4:466.16,
    C5:523.25,D5:587.33,E5:659.25,F5:698.46,G5:783.99,A5:880.00
  };
  // Traditional melody in F major, arranged as a soft instrumental music box.
  const birthday=[
    ['C4',.42],['C4',.24],['D4',.66],['C4',.66],['F4',.66],['E4',1.0],
    ['C4',.42],['C4',.24],['D4',.66],['C4',.66],['G4',.66],['F4',1.0],
    ['C4',.42],['C4',.24],['C5',.66],['A4',.66],['F4',.66],['E4',.66],['D4',1.0],
    ['Bb4',.42],['Bb4',.24],['A4',.66],['F4',.66],['G4',.66],['F4',1.15]
  ];
  const sleep=ms=>new Promise(r=>setTimeout(r,ms));

  function setButton(text,playing){
    if(label)label.textContent=text;
    if(icon)icon.textContent=playing?'♫':'♪';
    toggle.setAttribute('aria-pressed',playing?'true':'false');
    toggle.classList.toggle('is-playing',playing);
  }
  function stopCake(){
    if(cakeTimer){clearTimeout(cakeTimer);cakeTimer=null;}
    cakePaused=false;
    cakeIndex=0;
    if(cakeContext){cakeContext.close().catch(()=>{});cakeContext=null;}
  }
  function stopOpening(){opening.pause();}
  async function startOpening(){
    stopCake();
    mode='opening';
    started=true;
    try{
      await opening.play();
      setButton('暂停音乐',true);
    }catch(_){
      setButton('添加开屏音乐',false);
      toggle.title='请把自己的 MP3 上传为 music/opening.mp3';
    }
  }
  function note(ctx,name,start,duration,velocity=.12){
    const f=hz[name];if(!f)return;
    const master=ctx.createGain();master.gain.setValueAtTime(.0001,start);
    master.gain.exponentialRampToValueAtTime(velocity,start+.035);
    master.gain.exponentialRampToValueAtTime(.0001,start+duration);
    master.connect(ctx.destination);
    // Fundamental plus a very quiet octave overtone for a warm music-box colour.
    [1,2].forEach((ratio,i)=>{
      const osc=ctx.createOscillator(),gain=ctx.createGain();
      osc.type=i?'sine':'triangle';osc.frequency.value=f*ratio;
      gain.gain.value=i?.13:1;
      osc.connect(gain);gain.connect(master);
      osc.start(start);osc.stop(start+duration+.03);
    });
  }
  function playBirthdayStep(){
    if(mode!=='birthday'||cakePaused||!cakeContext)return;
    if(cakeIndex>=birthday.length)cakeIndex=0;
    const [name,beats]=birthday[cakeIndex++];
    const now=cakeContext.currentTime;
    note(cakeContext,name,now,Math.max(.2,beats*.48),.105);
    // A soft bass note at the start of each musical phrase.
    if([0,6,12,19].includes(cakeIndex-1)){
      const bass=name==='Bb4'?'Bb4':(name==='G4'?'G4':'C4');
      note(cakeContext,bass,now,.62,.035);
    }
    cakeTimer=setTimeout(playBirthdayStep,beats*480);
  }
  async function startBirthday(){
    stopOpening();
    if(cakeContext){cakeContext.close().catch(()=>{});cakeContext=null;}
    if(cakeTimer)clearTimeout(cakeTimer);
    cakeTimer=null;cakeIndex=0;cakePaused=false;
    const AC=window.AudioContext||window.webkitAudioContext;
    if(!AC){mode='birthday';setButton('浏览器不支持音频',false);return;}
    try{
      cakeContext=new AC();
      await cakeContext.resume();
      mode='birthday';
      setButton('暂停生日歌',true);
      playBirthdayStep();
    }catch(_){mode='birthday';setButton('点击播放生日歌',false);}
  }
  function pauseAll(){
    if(mode==='opening'){opening.pause();mode='paused';setButton('继续音乐',false);}
    else if(mode==='birthday'){
      cakePaused=true;
      if(cakeTimer){clearTimeout(cakeTimer);cakeTimer=null;}
      if(cakeContext)cakeContext.suspend().catch(()=>{});
      mode='paused';setButton('继续生日歌',false);
    }
  }
  async function resumeCurrent(){
    if(mode==='paused'){
      if(cakeContext && cakeIndex>0){
        mode='birthday';cakePaused=false;
        try{await cakeContext.resume();setButton('暂停生日歌',true);playBirthdayStep();}
        catch(_){setButton('点击继续生日歌',false);}
      }else{
        mode='opening';
        try{await opening.play();setButton('暂停音乐',true);}
        catch(_){setButton('添加开屏音乐',false);}
      }
    }else if(mode==='opening'){
      try{await opening.play();setButton('暂停音乐',true);}
      catch(_){setButton('添加开屏音乐',false);}
    }else if(mode==='birthday'){
      if(cakeContext){cakePaused=false;await cakeContext.resume();playBirthdayStep();setButton('暂停生日歌',true);}
      else startBirthday();
    }else{
      // The first explicit tap is the browser-authorized gesture that starts audio.
      startOpening();
    }
  }

  toggle.addEventListener('click',()=>{
    if((mode==='opening'&& !opening.paused)||(mode==='birthday'&&!cakePaused))pauseAll();
    else resumeCurrent();
  });

  opening.addEventListener('error',()=>{
    if(mode==='opening')setButton('添加开屏音乐',false);
  });
  opening.addEventListener('playing',()=>{
    if(mode==='opening')setButton('暂停音乐',true);
  });

  function onPageChange(page){
    if(page==='music'){
      // Navigation to the cake page is a user gesture, so start the instrumental.
      startBirthday();
    }else if(page!=='intro'){
      if(mode==='birthday'||mode==='paused'&&cakeContext){
        stopCake();
        startOpening();
      }else if(!started){
        startOpening();
      }else if(mode==='opening'&&opening.paused){
        startOpening();
      }
    }
  }
  window.siteMusic={onPageChange,startOpening,startBirthday};
  setButton('开启音乐',false);
  window.addEventListener('pagehide',()=>{stopOpening();stopCake();});
})();