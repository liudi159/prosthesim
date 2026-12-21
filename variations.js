/* Display values only. All grouped runs share their task's source frame times. */
(()=>{
'use strict';
const sets = {
  "cup-x": {
    "title": "起点位置",
    "axis": "X 偏移",
    "note": "固定杯口直径 72.10 mm，观察 Revo2 怎样改变接近路径，再把杯子移到同一个纸盒上方。",
    "rows": [
      [
        "K10_00518",
        "−36.55 mm",
        "Y +9.18 mm"
      ],
      [
        "K10_08135",
        "+0.57 mm",
        "Y +15.60 mm"
      ],
      [
        "K10_05704",
        "+36.94 mm",
        "Y +7.59 mm"
      ]
    ]
  },
  "cup-size": {
    "title": "杯口尺寸",
    "axis": "杯口直径",
    "note": "杯口从 70.65 mm 增至 74.87 mm。按相同纸张面密度缩放杯身，同时调整质量、惯量和碰撞几何。",
    "rows": [
      [
        "K00_30535",
        "70.65 mm",
        "质量 4.19 g"
      ],
      [
        "K16_04947",
        "72.98 mm",
        "质量 4.47 g"
      ],
      [
        "K29_11708",
        "74.87 mm",
        "质量 4.71 g"
      ]
    ]
  },
  "cup-light": {
    "title": "光照强度",
    "axis": "主光倍率",
    "note": "三只杯子的杯口均为 74.43 mm。对比杯内明暗与指尖阴影，光源方向和曝光也有变化。",
    "rows": [
      [
        "K26_16517",
        "0.796×",
        "曝光 −0.031 EV"
      ],
      [
        "K26_70533",
        "0.992×",
        "曝光 +0.149 EV"
      ],
      [
        "K26_07301",
        "1.237×",
        "曝光 +0.214 EV"
      ]
    ]
  },
  "cup-angle": {
    "title": "光源方向",
    "axis": "主光方位",
    "note": "三条轨迹的主光倍率约为 0.94–0.98 倍。切换到抓握阶段，观察杯沿和手背的受光差异。",
    "rows": [
      [
        "K04_09990",
        "−31.8°",
        "主光 0.944×"
      ],
      [
        "K11_10757",
        "−1.4°",
        "主光 0.980×"
      ],
      [
        "K15_06216",
        "+32.0°",
        "主光 0.947×"
      ]
    ]
  },
  "bulb-props": {
    "title": "场景干扰",
    "axis": "干扰物",
    "note": "看画面左边的色块和圆环。它们只出现在画面中，不参与碰撞，也不用于判断入座成功。",
    "rows": [
      [
        "001540",
        "0 个",
        "支撑 134 ms"
      ],
      [
        "000934",
        "1 个",
        "支撑 56 ms"
      ],
      [
        "001391",
        "3 个",
        "支撑 58 ms"
      ]
    ]
  },
  "bulb-y": {
    "title": "起点位置",
    "axis": "Y 偏移",
    "note": "三条轨迹的 X 偏移都约为 −15 mm。观察沿桌面 Y 轴移动灯泡后，腕部如何改变接近方向。",
    "rows": [
      [
        "000536",
        "−19.03 mm",
        "X −15.43 mm"
      ],
      [
        "001800",
        "−2.95 mm",
        "X −15.68 mm"
      ],
      [
        "002456",
        "+19.36 mm",
        "X −14.80 mm"
      ]
    ]
  },
  "bulb-size": {
    "title": "灯泡尺寸",
    "axis": "相对尺度",
    "note": "以基准灯泡为 100%。尺度变化约在 ±1% 内，视频里的大小还受机位影响，实际设定以标注为准。",
    "rows": [
      [
        "000874",
        "99.04%",
        "支撑 54 ms"
      ],
      [
        "000877",
        "99.95%",
        "支撑 54 ms"
      ],
      [
        "000697",
        "100.95%",
        "支撑 54 ms"
      ]
    ]
  },
  "bulb-light": {
    "title": "光照强度",
    "axis": "光源系数",
    "note": "三条轨迹都没有额外的视觉干扰物。观察灯泡表面的高光和手部投影，光色与背景也会变化。",
    "rows": [
      [
        "000444",
        "0.821×",
        "尺度 99.69%"
      ],
      [
        "002510",
        "1.044×",
        "尺度 99.54%"
      ],
      [
        "000270",
        "1.219×",
        "尺度 99.58%"
      ]
    ]
  }
};
const small = matchMedia('(max-width: 700px)');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const zoom = document.querySelector('#dr-zoom');
const players = [];
let expanded = null;
function stopOthers(video) {
  document.querySelectorAll('video').forEach(other => {if(other!==video && !other.paused)other.pause()});
}
function activePlayer(){
  if (expanded || document.hidden || document.querySelector('dialog[open]')) return;
  const best=players.filter(p=>p.ratio>.59).sort((a,b)=>b.ratio-a.ratio)[0];
  for(const item of players){
    if(item.ratio<.22)item.video.pause();
  }
  if(best && !reduced.matches && !navigator.connection?.saveData && !best.manual && best.video.paused &&
    ![...document.querySelectorAll('video')].some(v=>!v.paused)) best.play();
}
zoom.querySelector('button').onclick=()=>zoom.close();
zoom.addEventListener('click',ev=>{if(ev.target===zoom)zoom.close()});
zoom.addEventListener('close',()=>{expanded?.restore();expanded=null;document.documentElement.classList.remove('inspecting')});
for (const root of document.querySelectorAll('[data-dr]')){
  const base=root.querySelector('.dr-base'), board=base.querySelector('.dr-board');
  const one=s=>board.querySelector(s);
  const video=one('video'), button=one('.dr-play'), slider=one('input'), time=one('output');
  const note=root.querySelector('.dr-note'), hits=one('.dr-hit');
  const choices=[...board.querySelectorAll('[data-lane]')], openers=[...hits.children];
  const tabs=[...root.querySelectorAll('[data-set]')], name=root.querySelector('h3').lastChild.textContent;
  const end=Number(slider.max);
  let key=tabs[0].dataset.set, lane=0, wanted=null, lastTrigger=null;
  const state={video,manual:false,ratio:0,play,restore};
  players.push(state);
  video.muted=true;
  video.controls=false;
  hits.hidden=false;
  one('.dr-controls').hidden=false;
  const points=[...board.querySelectorAll('[data-jump]')];
  const single=()=>expanded===state || small.matches;
  function update(){
    const t=wanted??video.currentTime;
    time.value=t.toFixed(2);
    for (const point of points) point.toggleAttribute('data-at',Math.abs(t-Number(point.dataset.jump))<.06);
    slider.value=t;
    slider.style.setProperty('--progress',Math.min(t/end*100,100)+'%');
    slider.setAttribute('aria-valuetext',t.toFixed(2)+' 秒');
    button.dataset.playing=String(!video.paused);
    button.setAttribute('aria-label',(video.paused?'播放':'暂停')+name);
  }
  function showLane(i){
    lane=i; board.dataset.lane=i;

    const s=sets[key];
    choices.forEach((b,j)=>{
      if(single())b.setAttribute('aria-pressed',String(j===lane));
      else b.removeAttribute('aria-pressed');
      const text=s.rows[j];
      b.setAttribute('aria-label',(single()?'切换':'放大')+'第'+(j+1)+'条，'+s.axis+' '+text[1]+'，'+text[2]+'，样本 '+text[0]);
      openers[j].setAttribute('aria-label','放大'+name+'，'+s.axis+' '+text[1]);
      openers[j].hidden=single()&&j!==i;
    });
    if(expanded===state){
      zoom.querySelector('strong').textContent=name+' · '+s.axis+' '+s.rows[lane][1];
      hits.hidden=true;
    }else hits.hidden=false;
    video.setAttribute('aria-label','仿真 · '+name+' · '+s.axis+' · '+(single()?s.rows[i][1]:s.rows.map(r=>r[1]).join('、')));
  }
  function explain(){
    const s=sets[key];
    tabs.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.set===key)));
    note.firstElementChild.textContent=s.axis;
    note.lastElementChild.textContent=s.note;
    choices.forEach((b,i)=>{
      const [id,main,meta]=s.rows[i];
      b.querySelector('b').textContent=main;
      b.querySelector('span').textContent=meta;
      b.querySelector('small').textContent=id;
    });
    showLane(lane);
  }
  function play(){
    if(document.hidden)return;
    stopOthers(video);
    video.play().catch(()=>update());
  }
  function seek(t){
    wanted=Math.min(end-.048,Math.max(0,t));
    if(video.readyState>0){
      video.currentTime=wanted;
      wanted=null;
    }else if(video.networkState!==video.NETWORK_LOADING)video.load();
    update();
  }
  function expand(i,trigger){
    if(expanded || !zoom.showModal)return;
    lastTrigger=trigger;
    const running=!video.paused;
    base.style.height=base.getBoundingClientRect().height+'px';
    expanded=state;
    zoom.showModal();
    document.documentElement.classList.add('inspecting');
    if(zoom.moveBefore)zoom.moveBefore(board,null);else zoom.append(board);
    showLane(i);
    if(running)play();
  }
  function restore(){
    const running=!video.paused;
    if(base.moveBefore)base.moveBefore(board,null);else base.append(board);
    expanded=null; base.style.height='';showLane(lane);
    if(running && state.ratio>0)play();
    lastTrigger?.focus({preventScroll:true});
  }
  function jump(t){
    state.manual=true;video.pause();video.preload='auto';seek(t);
  }
  function choose(k){
    if(k===key)return;
    const pos=wanted??video.currentTime;
    const resume=!video.paused || (!state.manual&&!reduced.matches&&!navigator.connection?.saveData);
    video.pause();video.preload='auto';key=k;
    one('.dr-error').hidden=true;
    video.poster='assets/variations/'+k+'.jpg';
    video.src='assets/variations/'+k+'.mp4';
    one('.dr-error a').href=video.src;
    wanted=pos;
    video.load();explain();update();
    if(resume) play();
  }
  tabs.forEach(b=>b.onclick=()=>choose(b.dataset.set));
  openers.forEach((b,i)=>b.onclick=()=>expand(i,b));
  choices.forEach((b,i)=>b.onclick=()=>single()?showLane(i):expand(i,b));
  board.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>jump(Number(b.dataset.jump)));
  button.onclick=()=>{state.manual=true; if(video.paused)play();else video.pause()};
  slider.oninput=()=>jump(Number(slider.value));
  video.addEventListener('loadedmetadata',()=>{if(wanted!==null)seek(wanted);update()});
  video.addEventListener('error',()=>{one('.dr-error').hidden=false;update()});
  for(const ev of ['play','playing','pause','seeked','timeupdate','ended'])video.addEventListener(ev,update);
  video.addEventListener('play',()=>stopOthers(video));
  let start=null;
  const frame=one('.dr-frame');
  frame.addEventListener('touchstart',e=>{
    if(single()&&e.touches.length===1)start=[e.touches[0].clientX,e.touches[0].clientY];
  },{passive:true});
  frame.addEventListener('touchend',e=>{
    if(!start)return;
    const dx=e.changedTouches[0].clientX-start[0],dy=e.changedTouches[0].clientY-start[1];start=null;
    if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.5){e.preventDefault();showLane((lane+(dx<0?1:2))%3)}
  },{passive:false});
  board.addEventListener('keydown',e=>{
    if(!single()||e.target===slider||!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault(); showLane((lane+(e.key==='ArrowLeft'?2:1))%3);choices[lane].focus({preventScroll:true});
  });
  small.addEventListener('change',()=>showLane(lane));
  reduced.addEventListener('change',()=>{if(reduced.matches)video.pause()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)video.pause()});
  if(window.IntersectionObserver){
    new IntersectionObserver(([item])=>{state.ratio=item.intersectionRatio;activePlayer()},{threshold:[0,.2,.6,.8,1]}).observe(frame);
  }
  explain();update();
}


})();
