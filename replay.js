(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const film = $('clip'), panel = $('comparison-player'), choose = $('episode');
  const mobile = matchMedia('(max-width: 820px)');
  const slider = $('clip-seek'), play = $('clip-play'), rate = $('clip-speed');
  const canvas = $('clip-lines'), ctx = canvas.getContext('2d');
  const clips=window.revoReplays;
  let id='76',cup=id,cover=new Image(),ticker=0,showingCover=true;
  const frame=()=>showingCover?clips[id].poster:Math.min(clips[id].frames-1,Math.floor(film.currentTime*20+.0005));
  const models=['sim','mix'];
  const palette=['#335daf','#aa6200','#904c9c','#d3dce6'];
  function stages(){return ['抓取抬起',id==='4081'?'对准入座':'移至纸盒','松手撤回']}
  function summary(p) {
    return p ? stages()[p[0]]+' · 置信度 '+(p[2+p[0]]/10).toFixed(1)+'%'+(p[1]?' · 整句回退':'') : '未计分';
  }
  function probabilities(i){
    const pair=clips[id].stage[i];
    if(!pair)return '未计分帧';
    return pair.map((p,m)=>(m?'混合':'纯仿真')+'：'+stages().map((v,j)=>v+' '+(p[j+2]/10).toFixed(1)+'%').join(' · ')+(p[1]?'（整句回退）':'')).join('\n');
  }
  let lastPoint=-1;
  function updateStage(i){
    if(i===lastPoint)return;
    lastPoint=i;
    const {stage,frames}=clips[id];
    for(const [m,model] of models.entries()){
      const p=stage[i]?.[m],cell=$(model+'-state'),bar=$(model+'-phases');
      cell.textContent=summary(p);
      cell.style.color=p?palette[p[0]]:'#566574';
      bar.setAttribute('aria-label',(m?'混合':'纯仿真')+'预测：'+summary(p));
      if(!mobile.matches) continue;
      const c=bar.getContext('2d'),w=bar.width/frames;
      stage.forEach((pair,j)=>{
        const a=pair?.[m],l=Math.round(j*w),r=Math.round((j+1)*w);
        c.fillStyle=palette[a?a[0]:3];c.fillRect(l,0,r-l,48);
        if(a?.[1]){c.fillStyle='#12253a';c.fillRect(l,36,r-l,12)}
      });
      const x=(i+.5)*w;
      c.fillStyle='white';c.fillRect(x-9,0,18,48);
      c.fillStyle='#12253a';c.fillRect(x-4,0,8,48);
    }
  }
  const tabs = document.querySelectorAll('[data-replay]');
  function redraw() {
    if (!mobile.matches) return;
    const src = showingCover ? cover : film;
    if (src===cover ? !cover.naturalWidth : film.readyState<2) return;
    // Rearrange the existing movie pixels so labels stay legible in portrait.
    ctx.fillStyle='white';
    ctx.fillRect(0,0,1056,1080);
    const centers=[1240,1500,1760];
    for(let i=0;i<6;i++){
      const y=103+149*i,top=81+163*i;
      ctx.drawImage(src,900,y-7,124,35,28,top,169,47);
      for(const [j,x] of centers.entries()){
        ctx.drawImage(src,x-48,y-7,96,34,324+j*270,top,136,47);
      }
      ctx.drawImage(src,890,y+29,992,108,24,top+46,1008,110);
    }
    ctx.font='bold 36px sans-serif';
    ctx.textAlign='center';
    for(const [j,label] of ['SDK','遥操指令','纯仿真','混合'].entries()){
      ctx.fillStyle=['#52667c','#162e49','#ba4905','#007569'][j];
      ctx.fillText(label,[104,392,662,932][j],51);
    }
    panel.classList.add('stacked');
  }
  function sync(){
    const point = frame(), total = clips[id].frames;
    updateStage(point);
    slider.value = point;
    const elapsed = (film.ended ? total : point)/20;
    $('clip-time').textContent = elapsed.toFixed(2)+' / '+(total/20).toFixed(2)+' s';
    slider.setAttribute('aria-valuetext','第 '+point+' 帧，'+elapsed.toFixed(2)+' 秒');
    $('clip-prev').disabled = !point;
    $('clip-next').disabled = point>=total-1;
    const title=showingCover?'从头播放':film.ended?'重播':film.paused?'播放':'暂停';
    play.dataset.state = film.ended?'end':film.paused?'start':'playing';
    play.title=title; play.setAttribute('aria-label', title);
    redraw();
  }
  function loop(){
    cancelAnimationFrame(ticker);
    sync();
    if (!film.paused && !film.ended) ticker=requestAnimationFrame(loop);
  }
  function load(n) {
    if (!clips[n]) return;
    film.pause();
    id=choose.value=String(n);
    const bulb=id==='4081';
    if(!bulb)cup=id;
    tabs.forEach(b=>b.setAttribute('aria-pressed',b.dataset.replay===(bulb?'bulb':'cup')));
    const label=bulb?'灯泡':'纸杯';
    const {frames:length,metrics}=clips[id];
    lastPoint=-1;
    $('clip-note').hidden=true;
    $('phase-middle').textContent=stages()[1];
    $('sim-score').textContent=metrics[0];
    $('mix-score').textContent=metrics[1];
    showingCover=true;
    ctx.clearRect(0,0,canvas.width,canvas.height);
    cover = new Image();
    cover.onload=redraw;
    film.poster=cover.src='assets/poster-'+id+'.jpg';
    const path='assets/replay-'+id+'.mp4';
    if(film.getAttribute('src')!==path)film.src=path;
    else film.load();
    film.defaultPlaybackRate=film.playbackRate=Number(rate.value);
    film.setAttribute('aria-label',label+' #'+id+' 遥操录像和双模型六通道预测');
    $('download-clip').href=path;


    slider.max=length-1;
    sync();
  }
  function toggle(){
    showingCover=false;
    if(film.paused)film.play().catch(e=>{
      if(e.name!=='AbortError'){$('clip-note').hidden=false;$('clip-note').textContent='浏览器无法播放此片段，可下载 MP4 查看。';}
    });
    else film.pause();
  }
  function seek(i) {
    showingCover=false;
    film.pause();
    film.currentTime=(Math.min(Math.max(0,i),clips[id].frames-1)+.05)/20;
    sync();
  }
  function plotSeek(ev) {
    const stageAt=phaseIndex(ev);
    if(ev.currentTarget===film && stageAt!==null){seek(stageAt);return}
    const rect=ev.currentTarget.getBoundingClientRect();
    const ratio=(ev.clientX-rect.left)/rect.width;
    const x=ev.currentTarget===film?1920*ratio:890+(1056*ratio-24)*992/1008;
    if (x>=978 && x<=1862 && !panel.matches(':fullscreen') && !(ev.currentTarget===film && mobile.matches)) {
      seek(Math.round((x-978)/884*(clips[id].frames-1)));
    } else if(ev.currentTarget===film)toggle();
  }
  choose.onchange=()=>load(choose.value);
  tabs.forEach(b=>b.onclick=()=>{ if(b.getAttribute('aria-pressed')!=='true')load(b.dataset.replay==='cup'?cup:'4081'); });
  // The desktop movie contains two phase strips; on narrow screens they
  // are redrawn with the same per-frame data to keep each label readable.
  function phaseIndex(ev) {
    const r=ev.currentTarget.getBoundingClientRect();
    let t=(ev.clientX-r.left)/r.width;
    if(ev.currentTarget===film){
      if(mobile.matches||panel.matches(':fullscreen'))return null;
      const y=(ev.clientY-r.top)*1080/r.height;
      if(y<901||y>1004)return null;
      t=(t*1920-160)/664;
    }
    return t>=0&&t<=1 ? Math.min(clips[id].frames-1,Math.floor(t*clips[id].frames)):null;
  }
  for(const elem of [film,$('sim-phases'),$('mix-phases')]){
    elem.addEventListener('pointermove',e=>{
      const i=phaseIndex(e);
      elem.title=i===null ? '' : probabilities(i);
      elem.style.cursor=i===null?'pointer':'crosshair';
    });
    if(elem!==film)elem.onclick=e=>{const i=phaseIndex(e);if(i!==null)seek(i)};
  }
  play.onclick=toggle;
  film.onclick=canvas.onclick=plotSeek;
  $('clip-prev').onclick=()=>seek(frame()-1);
  $('clip-next').onclick=()=>seek(frame()+1);
  rate.onchange=()=>film.defaultPlaybackRate=film.playbackRate=Number(rate.value);
  slider.oninput=()=>seek(Number(slider.value));
  $('clip-max').onclick=async ()=>{
    try{
      if(document.fullscreenElement) await document.exitFullscreen();
      else if (panel.requestFullscreen && document.fullscreenEnabled) await panel.requestFullscreen();
      else if (film.webkitEnterFullscreen) film.webkitEnterFullscreen();
      else window.open(film.src,'_blank','noopener');
    }catch{window.open(film.src,'_blank','noopener')}
  };
  document.addEventListener('fullscreenchange',()=>{
    const t=document.fullscreenElement===panel?'退出全屏':'全屏播放';
    $('clip-max').title=t;$('clip-max').setAttribute('aria-label',t);redraw();
  });
  film.addEventListener('play',()=>{showingCover=false; $('film').pause(); loop()});
  for(const ev of ['pause','ended','seeked','loadedmetadata','loadeddata','timeupdate'])film.addEventListener(ev,sync);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)film.pause()});
  new IntersectionObserver(entries=>{
    if(!entries[0].isIntersecting && !document.fullscreenElement)film.pause();
  }).observe(panel);
  mobile.addEventListener('change',()=>{lastPoint=-1;sync()});
  panel.querySelector('.mobile-trace').hidden=false;
  film.controls=false;
  panel.querySelector('.clip-controls').hidden=false;
  load('76');
})();

// The four additional episodes share one offline video, not the comparison scores.
(() => {
  const video = document.getElementById('sim-film');
  if (!video) return;
  const player = document.getElementById('sim-player');
  const bar = player.querySelector('.transport');
  const seek = bar.querySelector('input'), clock = bar.querySelector('.clock');
  const play = bar.querySelector('.play'), full = bar.querySelector('.full');
  const chapters = Array.from(document.querySelectorAll('.sim-chapters a'));
  const offsets = chapters.map(link => Number(link.hash.slice(3)));
  function sync() {
    const t = video.currentTime;
    const current = offsets.filter(time => t >= time).length - 1;
    chapters.forEach((link, i) => {
      if (i === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });
    seek.value = t;
    seek.style.setProperty('--at', (100 * t / seek.max) + '%');
    clock.textContent = t.toFixed(2).padStart(5,'0');
    bar.classList.toggle('running', !video.paused);
    play.title = video.ended ? '重播' : video.paused ? '播放' : '暂停';
    play.setAttribute('aria-label', play.title);
  }
  function start() {
    video.play().catch(err => {
      if (err.name !== 'AbortError') {
        video.controls = true;
        bar.hidden = true;
      }
    });
  }
  play.onclick = video.onclick = () => video.paused ? start() : video.pause();
  seek.oninput = () => {
    video.currentTime = Number(seek.value);
    if (video.readyState === 0) video.preload = 'auto';
    sync();
  };
  full.onclick = async () => {
    try {
      if (document.fullscreenElement === player) await document.exitFullscreen();
      else if (document.fullscreenEnabled && player.requestFullscreen) await player.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
      else window.open(video.src,'_blank','noopener');
    } catch { window.open(video.src,'_blank','noopener'); }
  };
  document.addEventListener('fullscreenchange', () => {
    full.title = document.fullscreenElement === player ? '退出全屏' : '全屏观看';
    full.setAttribute('aria-label', full.title);
  });
  chapters.forEach((link, i) => link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || video.error) return;
    event.preventDefault();
    video.currentTime = offsets[i];
    start();
  }));
  for (const name of ['timeupdate','seeked','loadedmetadata','play','pause','ended']) video.addEventListener(name,sync);
  for (const other of document.querySelectorAll('#film, #clip')) {
    video.addEventListener('play', () => other.pause());
    other.addEventListener('play', () => video.pause());
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) video.pause(); });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !document.fullscreenElement && !video.webkitDisplayingFullscreen) video.pause();
  }).observe(video);
  video.controls = false;
  bar.hidden = false;
  sync();
})();

