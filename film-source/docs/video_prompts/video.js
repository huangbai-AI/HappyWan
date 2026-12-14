(()=>{
const {groups,scenes,shots13}=window.movieRecords;
const $=q=>document.querySelector(q);
function add(root,tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;root.append(node);return node;
}
function link(root,label,url,current=false,cls=''){
 const a=add(root,'a',label,cls);a.href=url;if(current)a.setAttribute('aria-current','page');return a;
}
const pad=n=>String(n).padStart(3,'0');
const time=n=>new Date(Math.round(n*1000/24)).toISOString().slice(14,23);
const dlg=$('dialog');
dlg.querySelector('button').onclick=()=>dlg.close();
dlg.onclick=e=>{if(e.target===dlg)dlg.close()};
function photo(root,path,label){
 const b=add(root,'button','','photo');b.title='放大查看 · '+label;
 const img=add(b,'img');img.src=path;img.alt=label;
 b.onclick=()=>{const big=dlg.querySelector('img');big.src=path;big.alt=label;dlg.querySelector('span').textContent=label;dlg.querySelector('a').href=path;dlg.showModal()};
 return b;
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
 if(innerWidth<=1050)nav.scrollLeft+=active.getBoundingClientRect().left-nav.getBoundingClientRect().left-12;
 else {
  const box=nav.parentElement, rect=active.getBoundingClientRect();
  if(rect.bottom>innerHeight||rect.top<box.getBoundingClientRect().top)box.scrollTop=active.offsetTop-box.clientHeight/2;
 }
}
addEventListener('resize',alignScene);
const rows=groups.flatMap(g=>g.rows.map(r=>({...r,g,scene:g.scenes[0],url:'#video/'+r.name})));
const get=name=>rows.find(r=>r.name===name);
const retakes={'009':'01-2_1','010':'01-2_2','019':'03-2_1','020':'03-2_2','021':'03-2_4','022':'03-2_3','054':'07-3_1','055':'07-2_1','057':'07-3_2','063':'07-3_3','137':'14-2_1'};
const paired={...retakes,...Object.fromEntries(Object.entries(retakes).map(([a,b])=>[b,a]))};
const second=n=>n.toFixed(2);
const range=(a,b)=>second(a)+'–'+second(b)+' 秒';
const actualRange=r=>range(r.range[0]/24,r.range[1]/24);
function jump(root,label,url,cls='caption'){
 const a=link(root,label,url,false,cls);a.target='_blank';a.rel='noopener';return a;
}
function copyBtn(node,title,str){
 const b=add(node,'button',title,'copy');b.onclick=()=>copy(b,str);return b;
}
const offline=location.protocol==='file:';
const batchURL=g=>'#S'+g.id;
const retakeNames={'01-2':'窗外与回头','03-2':'走廊','07-2':'广场反打','07-3':'人群与母子','14-2':'暗影的笑'};
const titleOf=g=>retakeNames[g.id]?'补拍 · '+retakeNames[g.id]:g.title;
const nav=$('#chapters');
$('#stats').textContent='19 条直出视频 · 含 5 条补拍';
for(const g of groups){
 const a=link(nav,'',batchURL(g),false,retakeNames[g.id]?'extra':'');
 add(a,'span','S'+g.id);a.append(titleOf(g));
}
let real=true;
function buildTop(g,selected){
 const root=$('#input');
 const bar=add(root,'div','','bar');
 const h=add(bar,'h2','输入素材');
 add(h,'span',g.refs.length+' 张图'+(g.audio?' · 1 条音频':''),'count');
 jump(bar,'播放整条原片 ↗',g.video,'gold outlined');
 const images=add(root,'div','','refs');
 g.refs.forEach((p,i)=>{
  const f=add(images,'figure'),label='图 '+(i+1);
  photo(f,p,label+'　'+g.refNames[i]);
  const cap=add(f,'figcaption');add(cap,'span',label);cap.append(g.refNames[i]);
 });
 if(g.audio){
  const a=add(root,'div','','audio');
  add(a,'span',g.id==='09'?'音频 1 · 两位同学音色样本':'音频 1 · 参考人声');
  const sound=add(a,'audio');sound.controls=true;sound.preload='metadata';sound.src=g.audio;
  jump(a,'打开音频 ↗',g.audio,'small');
 }
 const strip=add(root,'div','','strip');
 const details=add(strip,'details');
 add(details,'summary','展开整条视频提示词');
 const full=add(details,'div','','text');full.id='full';
 if(selected){
  const i=g.prompt.indexOf(selected.text);
  full.append(g.prompt.slice(0,i));add(full,'mark',selected.text);full.append(g.prompt.slice(i+selected.text.length));
 }else full.textContent=g.prompt;
 copyBtn(strip,'复制全文',g.prompt);
 add(strip,'span',g.rows.length+' 镜 · '+g.rows.at(-1).end+' 秒','small');
}
function promptSection(root,text,kind){
 if(!text)return;
 const row=add(root,'section','','context '+kind);
 const side=add(row,'div','','contextLabel');
 const title=kind==='intro'?'整段设定':text.startsWith('【限制】')?'限制':text.includes('【限制】')?'声音与限制':'声音';
 add(side,'h2',title);
 copyBtn(side,'复制这部分',text);
 const content=add(row,'div','','sectionText');
 for(const word of text.split(/(【[^】\n]+】|@(?:图|音频)\d+)/g)){
  if(word.startsWith('【'))add(content,'strong',word);
  else if(word.startsWith('@'))add(content,'span',word,'gold');
  else content.append(word);
 }
}
function makeRow(root,g,r,selected,shotID){
 const row=add(root,'article','',selected?'selected':'');row.id='row-'+r.name;
 const media=add(row,'figure');
 photo(media,r.still,'S'+g.id+' · '+r.label+' 分镜图');
 const foot=add(media,'div','','bar mediaFoot');
 add(foot,'span','原片 '+actualRange(r));
 const down=link(foot,'保存图片',r.still,false,'gold');
 down.download='S'+g.id+'-'+r.name+'.jpg';
 const cuts=add(media,'div','','bar mediaFoot');
 const file=real?r.actual:r.plan;
 const play=jump(cuts,'看本镜 ↗',file,'small');
 const save=link(cuts,'保存视频',file,false,'small');
 function change(){
  play.href=save.href=real?r.actual:r.plan;
  save.download='S'+g.id+'-'+r.name+(real?'-画面':'-时间线')+'.mp4';
  play.textContent=real?'原片切片 ↗':'时间线切片 ↗';
 }
 const body=add(row,'div');
 if(selected&&shotID){
  const msg=add(body,'div','第十三版镜 '+pad(shotID)+' 对应的历史记录，内容可能有变化。','cross');
  link(msg,' 查看新版 →','#static/t/'+(shots13[shotID].start+.01).toFixed(4),false,'gold');
 }
 const bar=add(body,'div','','bar rowhead');
 add(link(bar,'','#video/'+r.name),'b',r.label);
 add(bar,'span','提示词 '+range(r.start,r.end),'small');
 copyBtn(bar,'复制本镜',[r.text,...r.speech].join('\n'));
 add(body,'p',r.text.replace(/^【[^】]+】/,''),'body');
 for(const line of r.speech)add(body,'p',line,'speech');
 if(r.note)add(body,'p',r.note,'note');
 const status=add(body,'div','','status');
 if(!r.used.length)add(status,'span','首拍画面未采用');
 for(const [a,b] of r.used){
  const label='成片 '+time(a)+' – '+time(b);
  link(status,label+' →','#film/t/'+((a+.1)/24).toFixed(5),false,'small');
 }
 const pair=get(paired[r.name]);
 if(pair)link(status,(r.name.includes('_')?'查看首拍 ':'查看')+pair.label+' →',pair.url,false,'gold');
 if(pair&&g.id.startsWith('03'))add(body,'p','走廊整段重拍，按动作或对白关联，镜头顺序有变化。','note');
 return change;
}
function buildList(g,selected,id){
 const root=$('#timeline');
 const cols=add(root,'div','','columns');
 add(cols,'span','分镜图');
 const bar=add(cols,'div','','bar');
 add(bar,'span','视频提示词');
 const mode=add(bar,'div','','mode');
 add(mode,'span','查看切片');
 const matched=add(mode,'button','按画面'), planned=add(mode,'button','按时间');
 matched.title='按原片实际切镜和动作分段';
 planned.title='按提示词时间分段，可能跨切镜';
 promptSection(root,g.intro,'intro');
 const changes=g.rows.map(r=>makeRow(root,g,r,r.name===selected?.name,id));
 promptSection(root,g.outro,'outro');
 function changeMode(value){
  real=value;
  matched.setAttribute('aria-pressed',real);planned.setAttribute('aria-pressed',!real);
  changes.forEach(fn=>fn());
 }
 matched.onclick=()=>changeMode(true);
 planned.onclick=()=>changeMode(false);
 changeMode(real);
}
const categories={cast:'人物',scene:'场景',props:'道具'};
const versions={actual:'第十一版 · 视频实投',v13:'第十三版 · 新版分镜素材',v12:'第十二版 · 西奥试选，尚未定妆',ref:'辅助参考'};
const gallery=$('#gallery'),pictureTab=$('#gallery-tab'),recordTab=$('#record-tab');
function showGallery(key){
 const cat=Object.hasOwn(categories,key)?key:'cast';
 const images=window.movieRecords.gallery;
 prev=next=null;
 pictureTab.href='#assets/'+cat;
 gallery.replaceChildren();
 const top=add(gallery,'div','','libraryBar');
 add(top,'h1','素材图');
 const tabs=add(top,'nav');tabs.setAttribute('aria-label','素材分类');
 for(const [kind,label] of Object.entries(categories)){
  const a=link(tabs,label,'#assets/'+kind,kind===cat);
  add(a,'span',images.filter(p=>p.category===kind).length);
 }
 for(const [version,title] of Object.entries(versions)){
  const list=images.filter(p=>p.category===cat&&p.version===version);
  if(!list.length)continue;
  const section=add(gallery,'section','','assetSet');
  add(section,'h2',title);
  const tiles=add(section,'div','','assetTiles '+cat);
  for(const item of list){
   const card=add(tiles,'figure');
   photo(card,item.file,item.title+' · '+title);
   const meta=add(card,'figcaption');
   add(meta,'span',item.code==='SC03_ANCHOR'?'SC03':item.code);
   add(meta,'b',item.title);
   const save=link(meta,'原图 ↗',item.file,false,'openAsset');save.target='_blank';save.rel='noopener';
   if(item.uses.length){
    const links=add(card,'div','','usedIn');
    for(const id of item.uses){
     const a=link(links,'S'+id,'#S'+id);
     a.title=titleOf(groups.find(g=>g.id===id));
    }
   }
  }
 }
 document.title='友善小镇 · '+categories[cat]+'素材图';
 window.scrollTo(0,0);
}
const views={film:$('#movie'),static:$('#still'),bgm:$('#bgm'),assets:gallery,records:$('#wrap')};
const tabs={film:$('#movie-tab'),static:$('#still-tab'),bgm:$('#bgm-tab'),assets:pictureTab,records:recordTab};
const media=window.movieRecords.media||{
 film:'build_cinema_v11/score3/film.mp4',static:'build_cinema_v13s/film.mp4',
 preview:'build_cinema_v11/score3/preview.mp4',opening:'build_cinema_v11/score3/opening.wav'
};
// 对照两版的场次、动作和共有台词。顺序不同或增删的台词在相邻锚点间估算。
const syncPairs=[
 [0,0],[10.3,10],[16.83,17.9],[24,25],[668/24,691/24],[33.3,34.9],[43.7,43.5],
 [47.9,46.1],[1223/24,1239/24],[57.3,57.6],[1477/24,1534/24],[69.5,73.7],[76.3,80.5],
 [84.8,88.8],[91.6,96.4],[2262/24,2390/24],[2599/24,2737/24],[110.9,114.7],[117.5,126.5],
 [131,146.8],[133.5,150.5],[3342/24,3781/24],[142.9,158.2],[151,169.9],[153.5,176.1],
 [160.8,183.7],[163.7,188.4],[168.3,191.3],[175.8,203.1],[179,206],[182.9,211],
 [4466/24,5127/24],[196.4,223.2],[210.4,237],[212.9,239.7],[216.1,242.5],
 [226.7,251.8],[232.8,259.5],[243.8,270.7],[6004/24,6704/24],[252.8,282.8],[258.8,286.3],
 [6615/24,7393/24],[282.3,311.9],[285.6,315.5],[290.7,321.5],[300.7,331.7],
 [7429/24,8240/24],[330.7,362.9],[337,368.4],[339.9,370.8],[341.2,372.8],
 [8210/24,8994/24],[347,377.6],[377.54,410],[9143/24,9922/24],[9254/24,10033/24]
];
function mapped(t,from,to){
 if(from===to)return t;
 const i=from==='film'?0:1,j=1-i;
 for(let n=1;n<syncPairs.length;n++){
  const a=syncPairs[n-1],b=syncPairs[n];
  if(t<=b[i])return a[j]+(t-a[i])*(b[j]-a[j])/(b[i]-a[i]);
 }
 return syncPairs.at(-1)[j];
}
const titles={film:'第十一版动态成片 · 新片头配乐',static:'第十三版静态分镜',bgm:'BGM · 纯配乐'};
let activeView,track='film',lastVersion='film',lastTime=0;
function player(view){
 const root=views[view];
 return root?.querySelector('iframe')?.contentDocument?.querySelector('#film-player')||root?.querySelector('video,audio');
}
function seekTo(el,t){
 if(!el)return;
 const move=()=>{el.currentTime=Math.min(el.duration,Math.max(t,0))};
 if(el.readyState)move();
 else el.addEventListener('loadedmetadata',move,{once:true});
}
function showMovie(view,t){
 const root=views[view];
 if(!root.firstElementChild){
  if(offline){
   add(root,'h1',titles[view]);
   const video=add(root,'video');
   video.controls=true;video.playsInline=true;
   video.src=media[view];
  }else{
   const review=add(root,'iframe');
   review.title='友善小镇 · '+titles[view];
   review.allowFullscreen=true;
   review.src=(view==='film'?'index.html?embed=1&score=3':'static13.html?embed=1')+'#film/t/'+t.toFixed(5);
   return;
  }
 }
 seekTo(player(view),t);
}
const musicCues=[
 ['小镇的规则',0,0],['片名与食堂',24,25],['走廊',44.5,45.7],['最后一颗肉丸',60,63.7],
 ['窗户另一边',86.85,90.75],['窗外的脚步',123.9,140.8],['广场',138.65,156.6],
 ['两个人的晴天',186.58,214.105],['妈妈的面具',268.96,299.08],
 ['妈妈归零',300.04,330.9167],['空街',319.94,350.8],['留给谁的位置',352.342,384.86]
];
function showMusic(version,t){
 const root=views.bgm;
 root.replaceChildren();
 track=version;
 const h=add(root,'div','','bar');
 add(h,'h1','纯配乐');
 const picker=add(h,'nav'); picker.ariaLabel='选择配乐版本';
 const a=add(root,'audio');a.controls=true;a.preload='metadata';
 for(const [key,title] of [['film','动态版 · 06:25'],['static','静态版 · 06:58']]){
  const b=add(picker,'button',title);
  b.setAttribute('aria-pressed',key===track);
  b.onclick=()=>{
   if(track===key)return;
   a.pause();showMusic(key,mapped(a.currentTime,track,key));
  };
 }
 a.src=(track==='film'?'build_cinema_v11/score3/dynamic.mp4':'build_cinema_v11/score2/static.mp4');
 seekTo(a,t);
 const row=add(root,'div','','bar');
 if(track==='static')add(row,'span','保留片中留白，点曲名可直接试听。');
 if(track==='film'){
  const preview=jump(row,'新片头试听 · 含对白 ↗',media.preview,'gold');
  preview.onclick=()=>a.pause();
  const opening=link(row,'下载片头 24 秒 ↓',media.opening,false,'gold');
  opening.download='友善小镇-片头纯配乐.wav';
 }
 const download=link(row,'下载全曲 ↓','#bgm',false,'gold');
 window.bindScoreDownload(download,track);
 download.download='友善小镇-'+(track==='film'?'动态':'静态')+'版纯配乐.wav';
 const list=add(root,'div','','cueList');
 const col=track==='film'?1:2;
 for(const cue of musicCues){
  const b=add(list,'button');
  add(b,'span',time(cue[col]*24).slice(0,5));add(b,'strong',cue[0]);
  b.onclick=()=>{a.currentTime=cue[col];a.play().catch(()=>{})};
 }
 a.ontimeupdate=()=>{
  const current=musicCues.findLastIndex(c=>a.currentTime>=c[col]);
  const gaps=track==='film'?[[11.34,14.0],[41.76,44.5],[137.7,138.65],[250.167,268.96],[285.42,300.04],[336.14,352.342],[380.958,386]]:
    [[11.37,17.95],[42.76,45.7],[154.6,156.6],[279.333,299.08],[315.46,330.916],[366.98,384.86],[413.416,419]];
  const silent=gaps.some(([s,e])=>s<=a.currentTime&&a.currentTime<e);
  [...list.children].forEach((b,i)=>b.classList.toggle('playing',current===i&&!silent));
 };
}
function switchView(type,key){
 const view=Object.hasOwn(titles,type)||type==='assets'?type:'records';
 if(Object.hasOwn(titles,activeView)){
  const old=player(activeView);
  old?.pause();
  if(old?.readyState){lastVersion=activeView==='bgm'?track:activeView;lastTime=old.currentTime}
 }
 activeView=view;
 for(const [id,root] of Object.entries(views)){
  root.hidden=id!==view;
  if(id===view)tabs[id].setAttribute('aria-current','page');
  else tabs[id].removeAttribute('aria-current');
 }
 if(view==='assets')showGallery(key);
 else if(view==='records')recordTab.href=location.hash||'#S01';
 else {
  prev=next=null;
  document.title='友善小镇 · '+titles[view];
  if(view==='bgm')showMusic(lastVersion,lastTime);
  else {
   const start=key==='t'?Number(location.hash.split('/')[2]):NaN;
   showMovie(view,Number.isFinite(start)?start:mapped(lastTime,lastVersion,view));
  }
  window.scrollTo(0,0);
 }
 return view!=='records';
}
function draw(){
 const [type,key]=(location.hash.slice(1)||'film').split('/');
 const id=type==='shot'?Number(key):0;
 const shot=shots13[id];
 const selected=shot?(shot.orig?get(pad(shot.orig)):null):type==='video'?get(key):null;
 const missing=shot&&!selected;
 const g=selected?.g||groups.find(o=>o.id===(type==='video'?key:type.replace(/^S/,'')))||groups[0];
 const head=$('#heading'),pager=$('#pager'),parts=$('#parts');
 for(const el of document.querySelectorAll('video,audio'))el.pause();
 if(switchView(type,key))return;
 for(const n of [head,pager,parts,$('#input'),$('#timeline')])n.replaceChildren();
 for(const a of nav.children){
  if(!missing&&a.hash===batchURL(g))a.setAttribute('aria-current','page');
  else a.removeAttribute('aria-current');
 }
 alignScene();
 const index=groups.indexOf(g);
 prev=shot?(id>1?'#shot/'+(id-1):null):index>0?batchURL(groups[index-1]):null;
 next=shot?(id<145?'#shot/'+(id+1):null):index<groups.length-1?batchURL(groups[index+1]):null;
 const unit=shot?'镜':'条';
 for(const [u,l] of [[prev,'上一'+unit],[next,'下一'+unit]])u?link(pager,l,u):add(pager,'span',l);
 if(missing){
  add(head,'span','第十三版');head.append('镜 '+pad(id));
  add(parts,'p','这是新版新增分镜，尚未生成动态视频，没有对应的实投记录。');
  add(parts,'p',shot.desc,'body');add(parts,'p',[shot.line,shot.sound].filter(Boolean).join('\n'),'note');
  link(parts,'看新版分镜 →','#static/t/'+(shot.start+.01).toFixed(4),false,'gold');
  const line=add(parts,'div','','strip');
  for(const v of groups.filter(v=>v.scenes.includes(shot.scene)))link(line,'S'+v.id+' '+titleOf(v),batchURL(v));
 }else{
  add(head,'span','S'+g.id);head.append(titleOf(g));
  buildTop(g,selected);
  buildList(g,selected,shot?id:0);
 }
 document.title='友善小镇 · '+(missing?'新版镜 '+pad(id):'S'+g.id+' '+titleOf(g))+' · 视频提示词与素材';
 const position=location.hash;
 requestAnimationFrame(()=>{
  if(position!==location.hash)return;
  if(selected&&(shot||selected.name!==g.rows[0].name))$('#row-'+selected.name).scrollIntoView({block:'start'});
  else window.scrollTo(0,0);
 });
}
document.addEventListener('play',e=>{
 if(e.target.matches('video,audio'))for(const el of document.querySelectorAll('video,audio'))if(el!==e.target&&!el.paused)el.pause();
},true);
addEventListener('keydown',e=>{
 if(dlg.open||e.altKey||e.metaKey||e.ctrlKey||['VIDEO','AUDIO'].includes(e.target.tagName))return;
 const url=e.key==='ArrowLeft'?prev:e.key==='ArrowRight'?next:null;
 if(url){e.preventDefault();location.hash=url}
});
addEventListener('hashchange',draw);draw();
})();
