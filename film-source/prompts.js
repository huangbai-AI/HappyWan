(()=>{
const {shots,jobs,scenes,dynamic}=window.production;
function missing(media, box, label) {
 media.addEventListener('error',()=>{
  document.getElementById('missing').hidden=false;
  const hint=document.createElement('span');
  hint.className='placeholder';
  hint.textContent=label;
  box.replaceWith(hint);
 },{once:true});
}
const $=q=>document.querySelector(q);
function add(root,tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;root.append(node);return node;
}
function link(root,label,url,current=false,cls=''){
 const a=add(root,'a',label,cls);a.href=url;if(current)a.setAttribute('aria-current','page');return a;
}
const coords=['左上','右上','左下','右下'], labels={C01:'少年',C02:'妈妈',C17:'纯黑暗影',C04:'西奥 · 初版',C04_B:'西奥 · 第二版',C07:'市长',C14:'男邻居',C15:'女邻居',SC01:'住宅街与公交站',SC03:'学校食堂',SC14:'市政厅广场',SC09:'雨夜门廊'};
const nameOf=p=>{let name=p.split('/').pop().split('.')[0];return labels[name]||labels[name.slice(0,4)]||name};
const pad=n=>String(n).padStart(3,'0');
const time=n=>new Date(Math.round(n*1000/24)).toISOString().slice(14,23);
const dlg=$('dialog');
dlg.querySelector('button').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
function photo(root,path,label){
 const b=add(root,'button','','photo');b.title='放大查看 · '+label;
 const img=add(b,'img');missing(img,b,label);img.src=path;img.alt=label;
 b.onclick=()=>{const big=dlg.querySelector('img');big.src=path;big.alt=label;dlg.querySelector('span').textContent=label;dlg.querySelector('a').href=path;dlg.showModal()};
 return b;
}
const statics=Object.entries(shots).map(([id,s])=>({scene:s.scene,url:'#shot/'+id,id:+id,name:pad(id),s}));
const videos=dynamic.flatMap(v=>{
 const rows=v.prompt.split('\n').filter(x=>/｜镜\d+】/.test(x));
 return (rows.length?rows:['']).map(row=>{
  const id=row.match(/｜镜(\d+)】/)?.[1];
  return {scene:v.scenes[0],url:'#video/'+(id||v.id),id,name:id||'补拍 '+v.id,v,row};
 });
});
function excerpt(prompt,quad){
 if(prompt.includes('精确修改给出的'))return [1,2].includes(quad)?prompt.match(/右上格汤碗特写[^。]+。/)?.[0]||'':prompt.split('右上格汤碗特写')[0];
 const orderEnd=prompt.indexOf('顺序左上右上左下右下。')+11;
 const positions=[...prompt.matchAll(/左上|右上|左下|右下/g)].filter(m=>m.index>=orderEnd&&!['角','方'].includes(prompt[m.index+2])&&!['到','复'].includes(prompt[m.index-1]));
 if(positions.map(m=>m[0]).join('')!==coords.join(''))return '';
 return prompt.slice(positions[quad].index,positions[quad+1]?.index).trim();
}
async function copy(button,text){
 const old=button.textContent;
 try{await navigator.clipboard.writeText(text);button.textContent='已复制'}
 catch{const box=add(document.body,'textarea');box.value=text;box.select();button.textContent=document.execCommand('copy')?'已复制':'请选中原文复制';box.remove()}
 setTimeout(()=>button.textContent=old,1400);
}
let prev,next;
function alignScene(){
 const nav=$('#chapters'), active=nav.querySelector('[aria-current]');
 if(!active)return;
 if(innerWidth<=1000)nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-12;
 else if(active.offsetTop+active.offsetHeight>nav.parentElement.clientHeight+nav.parentElement.scrollTop||active.offsetTop<nav.parentElement.scrollTop)nav.parentElement.scrollTop=active.offsetTop-nav.parentElement.clientHeight/2;
}
addEventListener('resize',alignScene);
function draw(){
 const video=location.hash.startsWith('#video/');
 const list=video?videos:statics;
 const item=list.find(o=>location.hash===o.url||location.hash.startsWith(o.url+'/'))||list[0];
 const scene=scenes.find(s=>s.code===item.scene), index=list.indexOf(item);
 const find=arr=>arr.find(o=>o.scene===item.scene);
 const head=$('#heading'),left=$('#result'),right=$('#input'),rail=$('#rail'),modes=$('#modes'),chap=$('#chapters'),pager=$('#pager'),parts=$('#parts');
 for(const n of [head,left,right,rail,modes,chap,pager,parts])n.replaceChildren();
 link(modes,'第十三版 · 生图',video?find(statics).url:item.url,!video);
 link(modes,'第十一版 · 视频生成',video?item.url:find(videos).url,video);
 $('#stats').textContent=video?'12 场 · 14 段首拍 + 5 段补拍':'12 场 · 145 镜 · 33 组图';
 for(const sc of scenes){
  const a=link(chap,'',list.find(o=>o.scene===sc.code).url,scene===sc);
  add(a,'span',sc.code);a.append(sc.title);

 }
 alignScene();
 add(head,'span',scene.code);head.append(scene.title);
 prev=list[index-1]?.url;next=list[index+1]?.url;
 for(const [url,label] of [[prev,'上一镜'],[next,'下一镜']])url?link(pager,label,url):add(pager,'span',label);
 for(const o of list.filter(o=>o.scene===scene.code))link(rail,o.name,o.url,o===item);
 const title=add(left,'div','','bar');
 let batch,focus,info;
 if(!video){
  const s=item.s,partidx=Math.max(0,Math.min(s.parts.length-1,Number(location.hash.split('/')[2])||0))|0;
  if(s.parts.length>1)s.parts.forEach((p,k)=>link(parts,'画面 '+(k+1)+' · '+(p.fx||time(p.start)),item.url+'/'+k,partidx===k));
  const part=s.parts[partidx];batch=jobs[part.grid];focus=excerpt(batch.prompt,part.quad);
  add(title,'h2','第 '+item.id+' 镜');
  link(title,time(part.start)+' · 回看 ↗','build_cinema_v13s/film.mp4#t='+((part.start+.1)/24).toFixed(5),false,'caption');
  photo(left,part.img,'第 '+item.id+' 镜 · 分镜原图');
  if(s.line)add(left,'p',s.line,'line');
  add(left,'p',[part.fx,'取自'+coords[part.quad]+'格',batch.ver==='13'?'第十三版生成':'沿用第十二版'].filter(Boolean).join('  ·  '),'note');
  const sheet=add(left,'div');sheet.id='sheet';
  const grid=photo(sheet,part.grid,'本次生成的完整四宫格');
  const mask=add(grid,'i');mask.style.left=(part.quad%2)*50+'%';mask.style.top=Math.floor(part.quad/2)*50+'%';
  const txt=add(sheet,'div');add(txt,'b','生成原图 · '+coords[part.quad]+'格');
  add(txt,'p','同组用于第 '+batch.used.join('、')+' 镜。','note');
  info='每组共用一段提示词和一套参考图。';
 }else{
  batch=item.v;focus=item.row;
  add(title,'h2',item.id?'原镜号 '+item.id:'补拍 '+batch.id);
  link(title,'原片 '+batch.id+' ↗',batch.video,false,'caption');
  const clip=add(left,'video');missing(clip,clip,'原片 '+batch.id);clip.src=batch.video;clip.controls=true;clip.preload='metadata';clip.playsInline=true;
  add(left,'p',batch.title,'line');add(left,'p',batch.note.replace('实投用','生成时用'),'note');
  if(batch.audio){
   const sound=add(left,'audio');
   sound.controls=true;sound.preload='none';sound.src=batch.audio;
   sound.setAttribute('aria-label','参考音频');
   add(left,'p','本段参考音频','note');
   missing(sound,sound,'参考音频');
  }
  add(left,'p','原片按整段显示，镜号沿用第十一版的提示词。','note');
  info='参考图按生成时的顺序排列。';
 }
 const bar=add(right,'div','','bar');
 add(bar,'h2','输入参考图 · '+batch.refs.length+' 张');add(bar,'span',batch.refs.length?'点击图片放大':'纯文字生成','small');
 const refs=add(right,'div','','refs');
 batch.refs.forEach((p,i)=>{
  const fig=add(refs,'figure'),label='图 '+(i+1)+'　'+(batch.refNames?.[i]||nameOf(p));
  photo(fig,p,label);add(fig,'figcaption',label);
 });
 if(!batch.refs.length)add(refs,'p','这一组没有输入参考图。','note');
 if(focus){
  add(right,'div',focus,'text focus');
 }
 const bar2=add(right,'div','','bar');
 add(bar2,'h2',video?'第 '+batch.id+' 段 · 提示词原文':'整组提示词原文');
 const btn=add(bar2,'button','复制全文','copy');btn.onclick=()=>copy(btn,batch.prompt);
 add(right,'p',info,'note');
 if(batch.prompt.startsWith('undefined'))add(right,'p','原文开头误带了 undefined，缺少通用风格说明。复用时请删除这个词，并补上需要的风格。','line');
 const full=add(right,'div','','text');full.id='full';
 const start=focus?batch.prompt.indexOf(focus):-1;
 if(start<0)full.textContent=batch.prompt;
 else{full.append(batch.prompt.slice(0,start));add(full,'mark',focus);full.append(batch.prompt.slice(start+focus.length))}
 document.title='友善小镇 · '+scene.code+' · '+item.name+' 生成记录';
 window.scrollTo(0,0);
}
addEventListener('keydown',e=>{
 if(dlg.open||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='VIDEO')return;
 const url=e.key==='ArrowLeft'?prev:e.key==='ArrowRight'?next:null;
 if(url){e.preventDefault();location.hash=url}
});
addEventListener('hashchange',draw);draw();
})();
