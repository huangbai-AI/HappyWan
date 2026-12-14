'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const video=$('video'), audio=$('audio'), range=$('#seek'), input=$('#input');
const VERSION='教程六剪', KEY='happywan-offline-v6', FULL='成片-'+VERSION, FPS=30;
const types={A:'A 录屏',B:'B 口播',C:'C 动画',D:'D 影片与实拍'};
let shots=[], current=0, mode=0, filter='', state, editId, frameLoop, voiceUrl;
const shot=()=>shots[current], key=()=>mode===1?VERSION+'-'+shot().id:FULL;
const bounds=()=>mode===1?[shot().start,shot().end]:[0,shots.at(-1).end];
const pad=n=>String(n).padStart(2,'0');
const frame=t=>Math.floor(t*FPS+.0001);
const tc=t=>[Math.floor(frame(t)/1800),Math.floor(frame(t)/30)%60,frame(t)%30].map(pad).join(':');
function el(tag,text,cls){
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function btn(text,fn,cls){
  const node=el('button',text,cls);
  node.onclick=fn;
  return node;
}
function notice(msg=''){
  $('#alert').textContent=msg;
  $('#alert').hidden=!msg;
}
function rowData(){
  return shots.flatMap(s=>(s.subs?.length?s.subs:[s]).map(piece=>({
    id:s.id,type:s.id[0],text:piece.text,desc:s.desc,start:piece.start,end:piece.end,source:s.id
  })));
}
function record(k=key()){
  return state.records[k] ||= {mark:'未审',comments:[],note:''};
}
function save(){
  try {
    localStorage.setItem(KEY,JSON.stringify(state));
    $('#saved').textContent='已保存到当前浏览器';
  } catch {
    $('#saved').textContent='存储不可用，刷新后修改会丢失';
  }
}
// 简易静态服务不一定支持按字节读取。把媒体读入本地后，浏览器即可自由定位。
async function mediaUrl(element,type){
  if(location.protocol==='file:') return element.dataset.file;
  const response=await fetch(element.dataset.file,{credentials:'omit'});
  if(!response.ok) throw Error();
  const data=await response.blob();
  return URL.createObjectURL(data.slice(0,data.size,type));
}
async function loadVoice(){
  if(!voiceUrl) voiceUrl=mediaUrl(audio,'audio/mp4');
  try{
    const src=await voiceUrl;
    if(mode===1) audio.src=src;
    $('#voiceError').hidden=true;
  }catch{
    voiceUrl=null;
    $('#voiceError').hidden=false;
  }
}
function showList(){
  const list=$('#list');
  list.replaceChildren();
  let n=0;
  shots.forEach((s,i)=>{
    if(mode===1&&((filter&&!s.id.split(' / ').some(code=>code.startsWith(filter)))||($('#only').checked&&state.records[VERSION+'-'+s.id]?.mark!=='需修改'))) return;
    const b=btn('',()=>select(i,true),'shot');
    b.dataset.index=i;
    const line=el('div',s.id,'line');
    line.append(el('span',s.stage),el('small',tc(s.start)));
    b.append(line,el('p',s.text));
    if(mode===1){
      b.append(el('span','剪映第六版','tag'),el('span',state.records[VERSION+'-'+s.id]?.mark||'未审','tag gray'));
    }
    list.append(b);
    n++;
  });
  $('#count').textContent=n+' 镜';
  if(!n) list.append(el('small','没有符合筛选条件的镜头'));
  highlight();
}
function highlight(){
  $$('.shot').forEach(b=>b.classList.toggle('active',+b.dataset.index===current));
  $('#chapters').value=shot().stage;
  const active=$('.shot.active');
  if(active){
    const list=$('#list'), r=list.getBoundingClientRect(), a=active.getBoundingClientRect();
    if(a.top<r.top||a.bottom>r.bottom) list.scrollTop+=a.top-r.top-30;
  }
}
function info(){
  const s=shot(), box=$('#info');
  const line=el('div',null,'line');
  line.append(el('strong',s.id+'　'+s.stage),el('small',tc(s.start)+' – '+tc(s.end)));
  box.replaceChildren(line,el('h3',s.text));
  if(mode===1){
    box.append(el('span',types[s.id[0]],'tag gray'),el('span','剪映第六版','tag'),el('span',state.records[VERSION+'-'+s.id]?.mark||'未审','tag gray'));
    box.append(el('div',s.desc,'detail'));
  }else box.append(btn('单看这个镜头',()=>switchTab(1),'time'));
  if(mode===1) return;
  const more=el('details');
  more.append(el('summary','画面说明'),el('p',s.desc));
  box.append(more);
}
function showReview(){
  editId=null;
  $('#save').textContent='添加批注';
  $('#point').textContent='教程 '+tc(video.currentTime);
  $('#reviewTitle').textContent=mode===1?shot().id+' 批注':'六剪批注';
  $('#mark').value=state.records[key()]?.mark||'未审';
  input.value=state.drafts?.[key()]||'';
  const comments=$('#comments'), ticks=$('#ticks');
  comments.replaceChildren();
  ticks.replaceChildren();
  const [start,end]=bounds();
  const items=Object.entries(state.records)
    .filter(([id])=>mode===0||id===key())
    .flatMap(([id,r])=>r.comments.map(c=>({id,c}))).sort((a,b)=>a.c.time-b.c.time);
  if(!items.length) comments.append(el('small','暂无批注。暂停后可用 ← → 逐帧查看。'));
  for(const {id,c} of items){
    const point=btn(tc(c.time)+'　'+(id===FULL?'教程':id.replace(VERSION+'-','')),()=>seek(c.time),'time');
    const line=el('div',null,'line');
    line.append(point);
    const ops=el('div');
    ops.append(btn('编辑',()=>{
      video.pause();
      seek(c.time);
      editId={id,c};
      input.value=c.text;
      $('#save').textContent='保存修改';
      $('#point').textContent='修改 '+tc(c.time);
      input.focus();
    },'remove'),btn('删除',()=>{
      if(!confirm('删除这条批注？')) return;
      const r=record(id);
      r.comments=r.comments.filter(x=>x.id!==c.id);
      save();
      showReview();
    },'remove'));
    line.append(ops);
    const item=el('div',null,'comment');
    item.append(line,el('p',c.text));
    comments.append(item);
    const tick=el('i');
    tick.style.left=((c.time-start)/(end-start)*100)+'%';
    ticks.append(tick);
  }
}
function update(){
  if(!shots.length||mode===2) return;
  const [start,end]=bounds(), t=video.currentTime;
  if(mode===1&&!video.seeking&&!video.paused&&t>=end-.003){
    video.pause();
    video.currentTime=Math.max(start,end-1/FPS+.0001);
    return;
  }
  if(mode===0){
    const index=shots.findLastIndex(s=>s.start<=t+.00001);
    if(index>=0&&index!==current){
      current=index;
      highlight();
      info();
    }
  }
  range.min=start;
  range.max=end;
  range.value=t;
  $('#clock').textContent=tc(t);
  $('#scope').textContent=mode===1?'本镜 '+tc(end-start):'总长 '+tc(end);
  if(!editId) $('#point').textContent='教程 '+tc(t);
}
function loop(){
  update();
  if(!video.paused) frameLoop=requestAnimationFrame(loop);
}
function playVideo(){
  video.play().catch(e=>{if(e.name!=='AbortError') notice('点击播放按钮重试')});
}
function seek(t,play=false){
  video.pause();
  const [start,end]=bounds();
  video.currentTime=Math.min(Math.max(start,t),Math.max(start,end-1/FPS+.0001));
  update();
  if(play) playVideo();
}
function select(i,play=false){
  video.pause();
  audio.pause();
  current=i;
  highlight();
  info();
  showReview();
  seek(shot().start+.0001,play);
}
function switchTab(next){
  const t=video.currentTime;
  video.pause();
  audio.pause();
  mode=next;
  $$('nav button').forEach((b,i)=>b.classList.toggle('selected',i===mode));
  $('#viewer').hidden=mode===2;
  $('#sheet').hidden=mode!==2;
  $('.filters').hidden=$('#audio').hidden=mode!==1;
  // 净口播只在分镜页可单独试听。退出该页时解除音源，完整教程只播放成片内的声音。
  if(mode===1) loadVoice();
  else if(audio.hasAttribute('src')){audio.removeAttribute('src');audio.load()}
  $('#listTitle').textContent=mode===1?'分镜列表':'镜头目录';
  if(mode===2){renderTable();return}
  if(mode===1){filter='';$('#only').checked=false;renderFilters()}
  showList();
  info();
  showReview();
  seek(mode===0?t:shot().start);
}
function renderFilters(){
  $('#types').replaceChildren(...['','A','B','C','D'].map(t=>btn(t||'全部',()=>{
    filter=t;
    renderFilters();
    applyFilter();
  },t===filter?'selected':'')));
}
function applyFilter(){
  showList();
  if(!$('.shot.active')&&$('.shot')) select(+$('.shot').dataset.index);
}
function renderTable(){
  const tbody=$('tbody');
  tbody.replaceChildren();
  const rows=state.rows;
  rows.forEach((row,i)=>{
    const tr=el('tr');
    for(const name of ['id','text','type','desc']){
      const cell=el('td'), input=el(name==='type'?'select':name==='id'?'input':'textarea');
      if(name==='type') for(const [value,label] of Object.entries(types)) input.add(new Option(label,value));
      input.value=row[name];
      input.setAttribute('aria-label','第'+(i+1)+'行'+({id:'编号',text:'口播',type:'类型',desc:'画面描述'})[name]);
      input.oninput=()=>{row[name]=input.value;save()};
      cell.append(input);
      tr.append(cell);
    }
    const time=el('td'), ops=el('td');
    time.append(btn(tc(row.start),()=>{switchTab(0);seek(row.start+.0001)},'time'),el('small','至 '+tc(row.end)));
    const merge=btn('合并下行',()=>{
      const next=rows[i+1];
      const joined={...row,text:row.text+next.text,desc:row.desc===next.desc?row.desc:row.desc+'\n'+next.desc,end:next.end,parts:[row,next]};
      rows.splice(i,2,joined);
      save();
      renderTable();
    });
    merge.disabled=i===rows.length-1;
    ops.append(merge);
    if(row.parts) ops.append(btn('拆回',()=>{
      rows.splice(i,1,...row.parts);
      save();
      renderTable();
    }));
    tr.append(time,ops);
    tbody.append(tr);
  });
}
async function init(){
  shots=window.tutorialTimeline;
  if(!Array.isArray(shots)||!shots.length) throw Error('缺少分镜表');
  state={records:{},drafts:{}};
  try{
    const saved=JSON.parse(localStorage.getItem(KEY));
    if(saved?.records&&saved.drafts) state=saved;
    $('#saved').textContent='批注仅保存在当前浏览器';
  }catch{
    $('#saved').textContent='存储不可用，刷新后修改会丢失';
  }
  state.rows ||= rowData();
  $$('nav button').forEach((b,i)=>b.onclick=()=>switchTab(i));
  const chapters=$('#chapters');
  for(const name of new Set(shots.map(s=>s.stage))){
    const first=shots.find(s=>s.stage===name);
    chapters.add(new Option(tc(first.start).slice(0,5)+'　'+name,name));
  }
  chapters.onchange=()=>{
    const idx=shots.findIndex(s=>s.stage===chapters.value);
    if(mode===1){filter='';$('#only').checked=false;renderFilters();showList()}
    select(idx,!video.paused);
  };
  $('#only').onchange=applyFilter;
  $('#mark').onchange=e=>{record().mark=e.target.value;save();showList();info()};
  input.onfocus=()=>video.pause();
  input.oninput=()=>{if(!editId){state.drafts[key()]=input.value;save()}};
  input.onkeydown=e=>{
    if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)) $('#save').click();
    if(e.key==='Escape'&&editId) showReview();
  };
  $('#save').onclick=()=>{
    const text=input.value.trim();
    if(!text){input.focus();return}
    if(editId) editId.c.text=text;
    else {
      record().comments.push({text,id:crypto.randomUUID?.()||Date.now().toString(36),time:Math.min(Math.round(bounds()[1]*FPS)-1,frame(video.currentTime))/FPS+.0001,created:new Date().toISOString(),variant:VERSION});
      delete state.drafts[key()];
    }
    save();
    showReview();
  };
  $('#save').disabled=false;
  audio.onplay=()=>{if(mode!==1||audio.paused){audio.pause();return}video.pause()};
  video.onplay=()=>{notice();audio.pause();$('#play').textContent='暂停';cancelAnimationFrame(frameLoop);loop()};
  video.onpause=()=>{$('#play').textContent='播放';cancelAnimationFrame(frameLoop);update()};
  video.ontimeupdate=video.onseeked=update;
  video.onerror=()=>{
    $('#error').textContent='视频读取失败，请检查教程文件是否完整。';
    $('#error').hidden=false;
  };
  video.onloadedmetadata=()=>{$('#error').hidden=true;update()};
  $('#play').onclick=video.onclick=()=>{
    if(!video.paused) video.pause();
    else if(video.currentTime>=bounds()[1]-1/FPS) seek(bounds()[0],true);
    else playVideo();
  };
  $('#prev').onclick=()=>seek((frame(video.currentTime)-1)/FPS+.0001);
  $('#next').onclick=()=>seek((frame(video.currentTime)+1)/FPS+.0001);
  $('#full').onclick=()=>video.requestFullscreen();
  $('#speed').onchange=e=>video.playbackRate=+e.target.value;
  $('#mute').onclick=()=>{video.muted=!video.muted;$('#mute').textContent=video.muted?'开声':'静音'};
  range.oninput=()=>seek(+range.value);
  window.addEventListener('keydown',e=>{
    if(mode===2||e.target.matches('textarea,select,input:not([type="range"])')||e.metaKey||e.ctrlKey||e.altKey) return;
    const target={ArrowLeft:'#prev',ArrowRight:'#next',Space:'#play'}[e.code];
    if(target){e.preventDefault();$(target).click()}
  });
  video.src=await mediaUrl(video,'video/mp4');
  switchTab(0);
}
init().catch(()=>{
  $('#error').textContent='未能读取教程。请把仓库完整解压，保留 outputs 和 tutorial 的目录结构，再打开本页。';
  $('#error').hidden=false;
});
