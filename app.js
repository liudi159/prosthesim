'use strict';
(()=>{
 const q=s=>document.querySelector(s),all=s=>Array.from(document.querySelectorAll(s));
 const video=q('#film'),reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const texts={
  bulb:{file:'bulb',label:'灯泡入座',left:'#4078',right:'#000000',scope:'手指同指令 · 腕轨单独求解',timing:[4.607,8.687,11.039,14.399],names:['接近','提起','移至灯座','撤手'],duration:'14.83',description:q('#compare').textContent},
  cup:{file:'cup-reference',label:'纸杯入盒',left:'#3280',right:'K00_00504',scope:'跨场景 · 非配对',timing:[3.1,5.4,7.8,9.65],names:['接近','提起','移至盒口','撤手'],duration:'10.20',description:'左侧 #3280 杯中有物品，右侧 K00_00504 是参考 #85 的空杯仿真。两侧仅供比较动作流程。实拍在 9.40 秒结束，最后 0.80 秒保持末帧。'}
 };
 const cues=all('#cues button');
 let mode='bulb',played=false;
 function mark(){
  const times=texts[mode].timing,t=video.currentTime;
  q('.hold').hidden=!(mode==='cup'&&t>=9.4);
  cues.forEach((b,i)=>b.classList.toggle('now',t>=times[i]-.015 && (i===3 || t<times[i+1]-.015)));
 }
 function start(){video.play().catch(()=>{});}
 function choose(id){
  if(mode===id){video.currentTime=0;start();return}
  mode=id;
  let x=texts[mode];
  video.pause();video.poster='assets/'+x.file+'.jpg';video.src='assets/'+x.file+'.mp4';
  video.setAttribute('aria-label',x.label+'，左侧真实遥操，右侧仿真。'+x.scope);
  q('#left-id').textContent=x.left;q('#right-id').textContent=x.right;q('#pairing').textContent=x.scope;
  q('#pairing').classList.toggle('cross',mode==='cup');
  q('#direct').href=video.src;q('#direct').textContent='单独打开视频 ↗';
  q('#compare').textContent=x.description;
  all('[data-task]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.task===mode));
  cues.forEach((b,i)=>b.textContent=x.names[i]);mark();start();
 }
 video.addEventListener('play',()=>{played=true});
 for(let ev of ['timeupdate','seeking','seeked','loadedmetadata','ended'])video.addEventListener(ev,mark);
 all('[data-task]').forEach(btn=>btn.onclick=()=>choose(btn.dataset.task));
 cues.forEach((b,i)=>b.onclick=()=>{video.pause();video.currentTime=texts[mode].timing[i];mark()});
 const bar=q('.transport'),play=q('.play'),full=q('.full'),cinema=q('.cinema'),slider=q('#timeline');
 function position(){
   const d=Number.isFinite(video.duration)?video.duration:+texts[mode].duration;
   const t=Math.min(video.currentTime||0,d);
   slider.max=d;
   slider.value=t;
   slider.style.setProperty('--at',100*t/d+'%');
   slider.setAttribute('aria-valuetext',t.toFixed(2)+' 秒，共 '+d.toFixed(2)+' 秒');
   q('.clock').textContent=t.toFixed(2).padStart(5,'0');
   q('.endtime').textContent=d.toFixed(2)+' s';
   bar.classList.toggle('running',!video.paused);
   play.setAttribute('aria-label',video.ended?'重播':video.paused?'播放':'暂停');
 }
 for(const ev of ['timeupdate','seeking','seeked','loadedmetadata','play','pause','ended','emptied'])video.addEventListener(ev,position);
 play.onclick=video.onclick=()=>video.paused?start():video.pause();
 slider.oninput=()=>{if(video.readyState>0){video.currentTime=Number(slider.value);position()}};
 const big=document.createElement('dialog');
 big.className='theater';big.setAttribute('aria-label','视频放大查看');
 document.body.appendChild(big);
 const parent=cinema.parentElement,ref=cinema.nextElementSibling;
 function moveTo(box,before=null){
   const resume=!video.paused;
   if(box.moveBefore)box.moveBefore(cinema,before);else box.insertBefore(cinema,before);
   if(resume&&video.paused)start();
 }
 function theater(){
   moveTo(big);big.showModal();document.documentElement.classList.add('inspecting');
   full.setAttribute('aria-label','退出放大');full.focus();
 }
 big.onclose=()=>{
  moveTo(parent,ref);document.documentElement.classList.remove('inspecting');
  full.setAttribute('aria-label','全屏观看');full.focus({preventScroll:true});
 };
 full.onclick=async()=>{
   if(big.open){big.close();return}
   if(document.fullscreenElement){await document.exitFullscreen();return}
   if(!cinema.requestFullscreen){theater();return}
   try{await cinema.requestFullscreen()}catch{theater()}
 };
 document.addEventListener('fullscreenchange',()=>full.setAttribute('aria-label',document.fullscreenElement?'退出全屏':'全屏观看'));
 video.controls=false;bar.hidden=false;position();

 if(window.IntersectionObserver)new IntersectionObserver(([e])=>{
  if(e.intersectionRatio<.08)video.pause();
  if(e.intersectionRatio>=.45&&!played&&!reduce.matches&&!document.hidden){played=true;start()}
 },{threshold:[0,.08,.45]}).observe(video);
 reduce.addEventListener('change',()=>{if(reduce.matches)video.pause()});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
 const toggle=b=>{
   b.closest('[data-picker]').querySelectorAll('button').forEach(s=>{
    document.getElementById(s.getAttribute('aria-controls')).hidden=s!==b;s.setAttribute('aria-pressed',b===s);
   });
 };
 all('[data-picker] button').forEach(b=>b.onclick=()=>{toggle(b);current()});
 all('.more').forEach(b=>b.onclick=()=>{
   let el=b.previousElementSibling,on=el.classList.toggle('open');
   b.setAttribute('aria-expanded',on);
   b.textContent=on?'收起图解 ↑':'展开完整图解 ↓';
   if(!on)el.closest('figure').scrollIntoView({block:'start'});
 });
 const wipe=q('#wipe input');
 wipe.oninput=()=>q('#wipe').style.setProperty('--cut',wipe.value+'%');
 const links=all('nav a');
 function current(){
   const extent=document.documentElement.scrollHeight-innerHeight;
   q('.reader').style.transform='scaleX('+(extent?Math.min(1,Math.max(0,scrollY/extent)):0)+')';
   const atEnd=scrollY+innerHeight>=document.documentElement.scrollHeight-5;
   const a=atEnd?links.at(-1):links.filter(item=>q(item.hash).getBoundingClientRect().top<Math.min(215,innerHeight*.45)).pop()||links[0];
   links.forEach(l=>{if(l===a)l.setAttribute('aria-current','location');else l.removeAttribute('aria-current')});
 }
 function deep(){
   const key=location.hash.slice(1),mapping={system:'atlas',data:'collection',vla:'training',real:'alignment',videos:'demo'};
   const anchor=document.getElementById(mapping[key]||key);
   if(!anchor)return;
   const picker=anchor.closest('figure.plate,article')||anchor;
   const b=all('[data-picker] button').find(s=>s.getAttribute('aria-controls')===picker.id);
   if(b)toggle(b);
   const lab=anchor.closest('[data-lab]');
   if(lab){const control=all('[data-picker] button').find(s=>s.getAttribute('aria-controls')===lab.id);if(control)toggle(control);}
   for(let parent=anchor;parent;parent=parent.parentElement)if(parent.matches('details'))parent.open=true;
   if(b||lab||anchor.closest('details')||anchor.id!==key)requestAnimationFrame(()=>anchor.scrollIntoView({block:'start'}));
 }
 window.addEventListener('hashchange',deep);
 window.addEventListener('scroll',current,{passive:true});
 window.addEventListener('resize',current);
 deep();current();document.documentElement.classList.add('ready');
})();

;(()=>{
  const dialog = document.getElementById('focus-figure');
  if (!dialog.showModal) return;
  const pan = dialog.querySelector('.pan'), img = pan.querySelector('img');
  let magnification=1, ratio=1, narrow=false;
  function zoom(delta) {
    const x=img.width<=pan.clientWidth ? .5 : (pan.scrollLeft+pan.clientWidth/2)/Math.max(1,img.width);
    const y=img.height<=pan.clientHeight ? .5 : (pan.scrollTop+pan.clientHeight/2)/Math.max(1,img.height);
    magnification=delta===0?1:Math.min(4,Math.max(1,magnification*Math.pow(1.5,delta)));
    const width=narrow?Math.min(pan.clientWidth,520):Math.min(pan.clientWidth,pan.clientHeight*ratio);
    img.style.width=Math.round(width*magnification)+'px';
    pan.scrollLeft=delta===0?0:img.width*x-pan.clientWidth/2;
    pan.scrollTop=delta===0?0:img.height*y-pan.clientHeight/2;
    dialog.querySelector('[data-size="-1"]').disabled=magnification<=1;
    dialog.querySelector('[data-size="1"]').disabled=magnification>=4;
  }
  document.querySelectorAll('.zoomable').forEach(pic=>pic.addEventListener('click',()=>{
    pic.closest('.plate').querySelector('.zoom').click();
  }));
  document.querySelectorAll('.zoom').forEach(a=>a.addEventListener('click',e=>{
    if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
    e.preventDefault();
    const figure=a.closest('figure'), src=figure.querySelector('img');
    narrow=src.currentSrc.endsWith('-narrow.svg');
    ratio=src.naturalWidth/src.naturalHeight;
    img.alt=src.alt; img.src=src.currentSrc || src.src;
    img.style.aspectRatio=String(ratio);
    dialog.querySelector('#focus-title').textContent=figure.querySelector('figcaption b').textContent+'  '+a.getAttribute('aria-label').slice(4);
    dialog.querySelector('#vector-file').href=img.src;
    dialog.showModal(); zoom(0);
    document.documentElement.classList.add('inspecting');
    pan.focus();
  }));
  dialog.querySelectorAll('[data-size]').forEach(btn=>btn.addEventListener('click',()=>zoom(+btn.dataset.size)));
  dialog.querySelector('#focus-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
  dialog.addEventListener('close',()=>document.documentElement.classList.remove('inspecting'));
  window.addEventListener('resize',()=>{if(dialog.open)zoom(0)});
})();

// The overlays contain only coordinates from the static figures. No live device or model inputs.
;(() => {
  if (!window.matchMedia || !window.IntersectionObserver || !window.ResizeObserver) return;
  const small = matchMedia('(max-width: 820px)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const routes = {"architecture":{"box":"0 0 1600 1352","nodes":{"video":[43,414,350,104],"asset":[43,544,350,104],"teleop":[43,674,350,104],"camera":[431,414,350,104],"model":[431,544,350,104],"scene":[431,674,350,104],"render":[819,414,350,104],"gate":[819,544,350,104],"solver":[819,674,350,104],"frozen":[1207,414,350,104],"train":[1207,544,350,104],"client":[1207,674,350,104],"matched":[43,828,350,104],"fit":[431,828,350,104],"held":[819,828,350,104],"realtest":[1207,828,350,104],"draw":[260,1072,202,80],"code":[505,1035,238,68],"ppo":[505,1121,238,68],"choose":[786,1072,222,80],"compare":[1048,1072,227,80],"fallback":[1315,1072,234,80],"clock":[245,1238,225,76],"sysid":[502,1238,225,76],"lock":[759,1238,225,76],"blind":[1016,1238,225,76]},"edges":{"video/camera":"M393,466.0L431,466.0","camera/render":"M781,466.0L819,466.0","asset/model":"M393,596.0L431,596.0","model/scene":"M606.0,648L606.0,674","teleop/scene":"M393,726.0L431,726.0","scene/solver":"M781,726.0L819,726.0","solver/gate":"M994.0,674L994.0,648","gate/render":"M994.0,544L994.0,518","render/frozen":"M1169,466.0L1207,466.0","frozen/train":"M1382.0,518L1382.0,544","matched/fit":"M393,880.0L431,880.0","fit/held":"M781,880.0L819,880.0"}},"architecture-narrow":{"box":"0 0 404 4052","nodes":{"video":[27,504,350,104],"asset":[27,631,350,104],"teleop":[27,758,350,104],"camera":[27,1116,350,104],"model":[27,1243,350,104],"scene":[27,1370,350,104],"solver":[27,1728,350,104],"gate":[27,1855,350,104],"render":[27,1982,350,104],"frozen":[27,2340,350,104],"train":[27,2467,350,104],"client":[27,2594,350,104],"realtest":[27,2721,350,104],"matched":[27,2940,350,104],"fit":[27,3070,350,104],"held":[27,3200,350,104],"draw":[27,3401,350,61],"code":[27,3488,166,70],"ppo":[211,3488,166,70],"choose":[27,3584,350,61],"fallback":[27,3669,350,60],"sysid":[27,3819,350,70],"blind":[27,3915,350,70]},"edges":{"model/scene":"M202.0,1347L202.0,1370","solver/gate":"M202.0,1832L202.0,1855","gate/render":"M202.0,1959L202.0,1982","frozen/train":"M202.0,2444L202.0,2467","video/camera":"M27,560L6,560L6,1150L27,1150","asset/model":"M377,687L397,687L397,1277L377,1277","teleop/scene":"M27,814L16,814L16,1404L27,1404","scene/solver":"M27,1426L6,1426L6,1762L27,1762","render/frozen":"M27,2038L16,2038L16,2374L27,2374","matched/fit":"M202.0,3044L202.0,3070","fit/held":"M202.0,3174L202.0,3200"}},"vla":{"box":"0 0 1360 856","nodes":{"obs":[32,107,294,211],"sig":[366,107,294,211],"stage":[700,107,294,211],"select":[1034,107,294,211],"client":[32,416,294,211],"chunk":[366,416,294,211],"flow":[700,416,294,211],"prefix":[1034,416,294,211]},"edges":{"obs/sig":"M326,212L366,212","sig/stage":"M660,212L700,212","stage/select":"M994,212L1034,212","sig/prefix":"M513,318L513,361L1096,361L1096,416","select/prefix":"M1249,318L1249,416","prefix/flow":"M1034,518L994,518","flow/chunk":"M700,518L660,518","chunk/client":"M366,518L326,518"}},"vla-narrow":{"box":"0 0 404 1648","nodes":{"obs":[18,98,340,181],"sig":[18,314,340,116],"stage":[18,465,340,139],"select":[18,639,340,116],"prefix":[18,790,340,116],"flow":[18,941,340,116],"chunk":[18,1092,340,194],"client":[18,1321,340,116]},"edges":{"obs/sig":"M182,279L182,314","sig/stage":"M182,430L182,465","stage/select":"M182,604L182,639","select/prefix":"M182,755L182,790","prefix/flow":"M182,906L182,941","flow/chunk":"M182,1057L182,1092","chunk/client":"M182,1286L182,1321","sig/prefix":"M358,372L379,372L379,848L358,848"}},"alignment":{"box":"0 0 1360 1010","nodes":{"source":[32,171,307,234],"replay":[455,171,307,234],"metrics":[878,171,450,234]},"edges":{"source/metrics":"M184,171L184,137L1103,137L1103,171","source/replay":"M339,290L455,290","replay/metrics":"M762,290L878,290"}},"alignment-narrow":{"box":"0 0 404 1632","nodes":{"source":[18,140,340,115],"replay":[18,310,340,115],"metrics":[18,480,340,146]},"edges":{"source/replay":"M99,255L99,310","replay/metrics":"M99,425L99,480","source/metrics":"M358,197.5L379,197.5L379,553L358,553"}},"twins":{"box":"0 0 1600 1090","nodes":{"source":[32,153,354,154],"timing":[426,153,354,154],"ctrl":[820,153,354,154],"resid":[1214,153,354,154],"object":[32,400,354,154],"body":[426,400,354,154],"assemble":[820,400,354,154],"solver":[1214,400,354,154],"visual":[32,647,354,154],"rgb":[426,647,354,154],"pass":[820,647,354,154],"rules":[1214,647,354,154],"real":[32,901,354,154],"pack":[426,901,354,154],"windows":[820,901,354,154],"adapt":[1214,901,354,154]},"edges":{"source/timing":"M386,230.0L426,230.0","timing/ctrl":"M780,230.0L820,230.0","object/body":"M386,477.0L426,477.0","body/assemble":"M780,477.0L820,477.0","ctrl/assemble":"M997.0,307L997.0,400","assemble/solver":"M1174,477.0L1214,477.0","solver/resid":"M1391.0,400L1391.0,307","solver/rules":"M1391.0,554L1391.0,647","rules/pass":"M1214,724.0L1174,724.0","pass/rgb":"M820,724.0L780,724.0","visual/rgb":"M386,724.0L426,724.0","rgb/pack":"M603.0,801L603.0,901","real/pack":"M386,978.0L426,978.0","pack/windows":"M780,978.0L820,978.0","windows/adapt":"M1174,978.0L1214,978.0"}},"twins-narrow":{"box":"0 0 404 3330","nodes":{"source":[16,135,354,150],"timing":[16,325,354,150],"ctrl":[16,515,354,150],"object":[16,752,354,150],"body":[16,942,354,150],"assemble":[16,1132,354,150],"solver":[16,1322,354,150],"resid":[16,1512,354,150],"rules":[16,1746,354,150],"pass":[16,1936,354,150],"visual":[16,2170,354,150],"rgb":[16,2360,354,150],"real":[16,2582,354,150],"pack":[16,2772,354,150],"windows":[16,2962,354,150],"adapt":[16,3152,354,150]},"edges":{"source/timing":"M193.0,285L193.0,325","timing/ctrl":"M193.0,475L193.0,515","object/body":"M193.0,902L193.0,942","body/assemble":"M193.0,1092L193.0,1132","assemble/solver":"M193.0,1282L193.0,1322","solver/resid":"M193.0,1472L193.0,1512","rules/pass":"M193.0,1896L193.0,1936","visual/rgb":"M193.0,2320L193.0,2360","real/pack":"M193.0,2732L193.0,2772","pack/windows":"M193.0,2922L193.0,2962","windows/adapt":"M193.0,3112L193.0,3152"}},"harness":{"box":"0 0 1600 1090","nodes":{"video":[54,151,288,111],"geo":[440,151,306,111],"match":[835,151,306,111],"parts":[1230,151,314,111],"cond":[54,414,251,111],"program":[354,388,264,65],"ppo":[354,477,264,65],"pick":[672,414,258,111],"trial":[981,414,247,111],"prior":[1277,414,267,111],"probe":[54,650,258,125],"sys":[362,650,258,125],"dev":[670,650,258,125],"blind":[978,650,258,125],"verdict":[1286,650,258,125],"version":[54,886,258,116],"offline":[362,886,258,116],"live":[670,886,258,116],"diag":[978,886,258,116],"back":[1286,886,258,116]},"edges":{"cond/program":"M305,469L329,469L329,420L354,420","program/pick":"M618,420L645,420L645,469L672,469","cond/ppo":"M305,469L329,469L329,510L354,510","ppo/pick":"M618,510L645,510L645,469L672,469","pick/trial":"M930,469.5L981,469.5","trial/prior":"M1228,469.5L1277,469.5"}},"harness-narrow":{"box":"0 0 404 3350","nodes":{"video":[25,214,331,110],"geo":[25,356,331,110],"match":[25,498,331,110],"parts":[25,640,331,110],"cond":[25,941,331,108],"program":[25,1092,158,93],"ppo":[207,1092,149,93],"pick":[25,1228,331,115],"trial":[25,1380,331,110],"prior":[25,1527,331,110],"probe":[25,1818,331,105],"sys":[25,1953,331,105],"dev":[25,2088,331,105],"blind":[25,2223,331,105],"verdict":[25,2358,331,105],"version":[25,2634,331,105],"offline":[25,2769,331,105],"live":[25,2904,331,105],"diag":[25,3039,331,105],"back":[25,3174,331,105]},"edges":{"cond/program":"M104,1049L104,1092","program/pick":"M104,1185L104,1228","cond/ppo":"M282,1049L282,1092","ppo/pick":"M282,1185L282,1228","pick/trial":"M190.5,1343L190.5,1380","trial/prior":"M190.5,1490L190.5,1527"}}};
  // Target, short reading guide, colour. Never trace proposed, holdout or sandbox connectors.
  const guide = {
    architecture: [["teleop","区分目标位置与编码器读回"],["scene","组装驱动、物体与控制序列"],["solver","两种实现，各两档时间步",1],["gate","按任务检查接触和释放",1],["render","合格轨迹与相机共同出图",1],["frozen","按物理轨迹、腕轨和视频去重",1],["train","两版各训练 30,000 步 · 保存点 29999",1]],
    twins: [["source","区分目标与读回"],["timing","核对动作时钟"],["ctrl","按任务处理目标"],["object","选择物体与条件",1],["body","同步物理参数",1],["assemble","场景装配",1],["solver","同条件四路回放",1],["rules","检查任务事件",1],["pass","保留验收状态",1],["rgb","视觉合成",1],["pack","按轨迹关联数据"],["windows","只取因果观测"],["adapt","构造双任务样本"]],
    harness: [["cond","相同扰动，配对比较"],["pick","平局时先试程序",1],["trial","失败时试 PPO",1],["prior","仅 3 / 5，未推荐切换"]],
    alignment: [
      ['source','灯泡遥操 #4078'], ['replay','固定六路目标，重求腕轨',1],
      ['metrics','核对指令与反馈误差',1]
    ],
    vla: [
      ['obs','图像和文本输入'], ['sig','共享冻结视觉特征'],
      ['stage','预测阶段概率',1], ['select','选择文本提示',1],
      ['prefix','复用视觉记忆',1], ['flow','动作专家推理',1],
      ['chunk','还原六路位置',1], ['client','客户端只取首步',1]
    ]
  };
  const mk = (name, attrs) => {
    const el=document.createElementNS('http://www.w3.org/2000/svg', name);
    for(const [key,val] of Object.entries(attrs)) el.setAttribute(key,val);
    return el;
  };
  const boards=[];
  let frame=0;
  function updateAll(){
    frame=0;
    for(const read of boards)read();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(updateAll);}
  for(const figure of document.querySelectorAll('.plate')){
    const name=figure.id.slice(4), steps=guide[name];
    const pane=figure.querySelector('.sheet'), button=figure.querySelector('.flow-control');
    if(!steps||!pane||!button)continue;
    const caption=figure.querySelector('.flow-note');
    const idle=caption.textContent, image=pane.querySelector('img');
    const svg=mk('svg',{'aria-hidden':true, 'class':'flow-overlay', focusable:'false'});
    pane.appendChild(svg);
    let route, id=-1, timer=0, played=false, enabled=true, visible=false;
    function label(){
      button.textContent=small.matches?(enabled?'关闭动效':'开启动效'):(timer?'停止演示':'演示流向');
      button.dataset.mode=small.matches?(enabled?'on':'off'):(timer?'stop':'play');
    }
    function reset(){
      clearTimeout(timer); timer=0; id=-1;
      svg.replaceChildren(); caption.textContent=idle; label();
    }
    function highlight(i){
      if(i===id)return;
      svg.replaceChildren();id=i;
      if(i<0){caption.textContent=idle;return;}
      const [target,txt,teal]=steps[i];
      caption.textContent=(i+1)+' / '+steps.length+'　'+txt;
      const [x,y,w,h]=route.nodes[target];
      svg.style.color=teal?'#00847d':'#375cde';
      for (const [key,d] of Object.entries(route.edges)) {
        if(!key.endsWith('/'+target))continue;
        // Avoid tracing through printed captions on the long reference branch.
        if((name==='twins' && key==='pass/pack')||key==='source/metrics'||(small.matches&&key==='sig/prefix'))continue;
        svg.appendChild(mk('path',{d,'data-edge':key,pathLength:100,'class':'flow-dash'}));
      }
      svg.appendChild(mk('rect',{x:x+2,y:y+2,width:w-4,height:h-4,rx:14,'class':'flow-halo','data-focus':target}));
    }
    function run(){
      reset(); played=true;
      const duration = name === "twins" ? 900 : Math.min(1200,Math.floor(4720/steps.length));
      function next(i){
        if(i===steps.length||!visible||reduced.matches||document.hidden||small.matches){reset();return;}
        highlight(i);timer=setTimeout(()=>next(i+1),duration);label();
      }
      next(0);
    }
    function read(){
      if(reduced.matches||document.hidden||!visible||figure.hidden||document.querySelector('dialog[open]')){
        if(timer||id!==-1)reset();
        return;
      }
      const r=pane.getBoundingClientRect();
      if(!r.width||!r.height)return;
      if(!small.matches){
        // A single, short pass while the drawing is in view. No continuous loop.
        if(name!=="twins" && !played && r.top<innerHeight*.49 && r.bottom>innerHeight*.55)run();
      }else if(enabled){
        const height=+route.box.split(' ')[3];
        const focusY=(innerHeight*.52-r.top)*height/r.height;
        const index=steps.findIndex(([k])=>{
          const [,y,,h]=route.nodes[k];return focusY>=y-16 && focusY<y+h+16;
        });
        highlight(index);
      }
    }
    function layout(){
      reset();
      route=routes[name+(small.matches?'-narrow':'')];
      svg.setAttribute('viewBox',route.box);
      label();schedule();
    }
    button.addEventListener('click',()=>{
      if(reduced.matches)return;
      if(small.matches){enabled=!enabled;reset();schedule();}
      else if(timer){reset();}
      else if(visible)run();
    });
    new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;schedule();}).observe(pane);
    new ResizeObserver(schedule).observe(pane);
    image.addEventListener('load',schedule);
    small.addEventListener('change',layout);
    reduced.addEventListener('change',layout);
    boards.push(read);
    layout();
    figure.classList.add('guided');
  }
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  document.addEventListener('visibilitychange',schedule);
  document.addEventListener('click',schedule);
  document.addEventListener('close',schedule,true);
})();



;(()=>{
  const id=s=>document.getElementById(s), all=s=>Array.from(document.querySelectorAll(s));
  const means={"exported": ["7.56", "6.37"], "reference": ["0.25", "4.88"]}, routes={"preserve00": "cycles_mesh", "preserve01": "cycles_mesh", "preserve10": "cycles_mesh", "preserve11": "cycles_mesh", "relight00": "cycles_mesh", "relight01": "cycles_mesh", "relight10": "cycles_mesh", "relight11": "cycles_mesh", "shared00": "blocked", "shared01": "blocked", "shared10": "rtx_mesh", "shared11": "rtx_native_field", "interactive00": "cycles_mesh", "interactive01": "cycles_mesh", "interactive10": "rtx_mesh", "interactive11": "rtx_mesh", "external00": "blocked", "external01": "cycles_gs", "external10": "blocked", "external11": "rtx_gs"};
  const poses=all('[data-pose]'),modes=all('[data-want]');

  function pressed(buttons, selected) {
    for (const item of buttons) item.setAttribute('aria-pressed',String(item===selected));
  }
  const chart=document.querySelector('.scope12'), objects=all('[data-object13]');
  const dev={"reference": "0.46", "exported": "9.31"};
  function draw(){
     const p=chart.dataset.view, alt=chart.dataset.obj==='removed';
     [id('sockDev').textContent,id('bulbDev').textContent]=means[p];
     if(alt) id('bulbDev').textContent=dev[p];
     const hints={exported:['记录的训练机位与随机摆位。','仅扣除物体偏移，误差反而变大。'],
                  reference:['只还原机位，灯泡仍偏离。','两项同时还原，仅为反事实投影。']};
     id('hint13').textContent=hints[p][Number(alt)];
  }
  for(const b of poses)b.addEventListener('click',()=>{pressed(poses,b);chart.dataset.view=b.dataset.pose;draw()});
  for(const b of objects)b.addEventListener('click',()=>{pressed(objects,b);chart.dataset.obj=b.dataset.object13;draw()});
  const readings={"mae": {"metric": "位置 MAE · SDK 刻度", "cases": {"4079": {"percent": "较 V12 降 10.7%", "values": [["4.979", 82.9792], ["4.724", 78.7342], ["4.220", 70.328]]}, "4081": {"percent": "较 V12 降 4.0%", "values": [["3.962", 66.0306], ["2.916", 48.6068], ["2.800", 46.6667]]}}}, "velocity_mae": {"metric": "差分速度 MAE · 刻度/秒", "cases": {"4079": {"percent": "较 V12 降 22.5%", "values": [["34.26", 85.6418], ["21.03", 52.5692], ["16.31", 40.7667]]}, "4081": {"percent": "较 V12 降 7.8%", "values": [["37.21", 93.0318], ["28.04", 70.0922], ["25.85", 64.621]]}}}, "peak_gap": {"metric": "速度峰值绝对差 · 刻度/秒", "cases": {"4079": {"percent": "较 V12 降 55.6%", "values": [["48.79", 37.5284], ["20.85", 16.035], ["9.26", 7.123]]}, "4081": {"percent": "较 V12 降 57.5%", "values": [["121.42", 93.4007], ["81.82", 62.9407], ["34.78", 26.7534]]}}}};
  const meters=all('[data-meter]');
  for(const b of meters)b.addEventListener('click',()=>{
     pressed(meters,b);
     const info=readings[b.dataset.meter];
     id('metric13').textContent=info.metric;
     for(const card of all('[data-record13]')){
       const result=info.cases[card.dataset.record13];
       card.querySelector('strong').textContent=result.percent;
       card.querySelectorAll('.readout12').forEach((row,i)=>{
          const [txt,len]=result.values[i];row.querySelector('b').textContent=txt;
          row.querySelector('s').style.width=len+'%';
       });
     }
  });
  const ages=all('[data-age13]');
  function clockView(b){
     pressed(ages,b);
     const t=43-Number(b.dataset.age13);
     id('past13').textContent=t-1;id('exact13').textContent=t;
     for(const tick of all('[data-tick]')){
        const j=Number(tick.dataset.tick);
        tick.className=j===t?'exact':j===t-1?'past':j>t?'between':'';
     }
  }
  ages.forEach(b=>b.addEventListener('click',()=>clockView(b)));
  clockView(ages[0]);
  const recipes={
   rtx_native_field:['Omniverse RTX','静态 3DGS','共享 USD · 原生混合','交互物体保留网格，静态背景以高斯场放进同一场景。首帧需要验证高斯场确实出现在画面中。'],
   cycles_mesh:['Blender Cycles','背景网格','Mesh · 路径追踪','沿用已有网格和材质，便于控制光源、阴影与反射。原来的物理状态和动作标签保持不变。'],
   rtx_mesh:['Omniverse RTX','背景网格','Mesh · 实时模式','用实时光照模式检查取景和遮挡。此处不预测运行帧率。'],
   cycles_gs:['Blender Cycles + gsplat','静态 3DGS','分层 · 深度合成','Cycles 输出网格前景，gsplat 输出背景。在相同机位下按深度合成，遮挡边缘需单独核对。'],
   rtx_gs:['Omniverse RTX + gsplat','静态 3DGS','分层 · 深度合成','RTX 生成前景，gsplat 单独生成背景。期望深度会受遮挡影响，需要检查手指边缘的穿透和残影。'],
   blocked:['当前条件不足','缺少必需条件','停止','']
  };
  function update(){
    const k=modes.find(b=>b.getAttribute('aria-pressed')==='true').dataset.want;
    const pick=routes[k+Number(id('rtx12').checked)+Number(id('field12').checked)];
    const [title,field,out,copy]=recipes[pick];
    const panel=document.querySelector('.routecanvas12');
    panel.dataset.result=pick;
    id('engine12').textContent=title;
    id('inputs12').querySelector('span').textContent=field;
    const label=k==='shared'&&pick==='rtx_mesh'?'Mesh · 路径追踪':out;
    id('compose12').replaceChildren(...label.split(' · ').map(s=>{const x=document.createElement('span');x.textContent=s;return x}));
    let why=copy;
    if(pick==='blocked')why=k==='shared'?'同一 USD 场景要求 RTX 可用。未启用这个条件，无法按指定路径运行。':'分层预览需要已配准的静态 3DGS 背景，当前没有可用的背景。';
    else if(k==='relight')why='高斯背景保留了采集时的照明。随机改变光源和色温时，选择可重新布光的网格。';
    else if(k==='shared'&&pick==='rtx_mesh')why='未提供 3DGS，采用同一 USD 中的纯网格。若任务强制要求原生混合，接口会拒绝降级。';
    else if(k==='interactive'&&pick==='cycles_mesh')why='未启用 RTX，改用 Cycles 网格检查构图。没有实时帧率保证。';
    id('why12').textContent=why;
  }
  modes.forEach(b=>b.addEventListener('click',()=>{modes.forEach(other=>other.setAttribute('aria-pressed',other===b));update()}));
  ['rtx12','field12'].forEach(k=>id(k).addEventListener('change',update));
  update();
})();
