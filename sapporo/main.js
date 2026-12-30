const cameras=[
 ['JR札幌駅','STV','I1kJB1jdGo0',1],
 ['JR札幌駅','HBC','4PaId8khce8',1],
 ['JR札幌駅','HTB','gaNLXSEUVRw',1],
 ['札幌市中央区','STV','z3OUPSoABJk',1],
 ['創世スクエア','SODANE','kfIQBC0hrII',1],
 ['すすきの交差点','SODANE','T8K4Lp_AY9s',2],
 ['狸小路8丁目','北海道暮らし','TPIzbMwlrOI',2],
 ['国道36号・創成川','技研工房','6DhFMy_i8bg',2],
 ['手稲山・山頂','テイネ','E1HhzY5UYAc',3],
 ['白樺ゲレンデ','テイネ','xDwEdlGaE8U',3],
 ['札幌国際・山頂','札幌国際','VAk7UFCmtkc',3],
 ['新千歳・離着陸','STVニュース','3SKn4LgGJk8',4],
 ['新千歳空港','HTB','Azbdr5jbN6o',4]
];
const $=id=>document.getElementById(id);
const paths={
 video:'M3 5h12v14H3z M15 10l6-4v12l-6-4z',
 cloud:'M6 19a5 5 0 0 1-1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8z',
 pin:'M12 22S4 14 4 9a8 8 0 0 1 16 0c0 5-8 13-8 13z M15 9a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0 M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
 moon:'M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11z',
 mute:'M3 9h4l5-4v14l-5-4H3z M16 10l5 5m0-5-5 5',
 sound:'M3 9h4l5-4v14l-5-4H3z M16 9q3 3 0 6m3-9q6 6 0 12',
 play:'M6 3l14 9-14 9z',stop:'M5 5h14v14H5z',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6M9 21H3v-6',
 back:'M9 3v6H3m12-6v6h6M3 15h6v6m12-6h-6v6',
 link:'M14 3h7v7m0-7L10 14M9 5H4v15h15v-5'
};
function icon(name){
 let path=paths[name];
 if(typeof name==='number'){
  path='M2 2h20v20H2z';
  const n=Math.ceil(Math.sqrt(name));
  for(let i=1;i<n;i++){const x=2+20*i/n;path+='M'+x+' 2v20M2 '+x+'h20'}
 }
 return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+path+'"/></svg>';
}
document.querySelectorAll('i').forEach(i=>i.outerHTML=icon(i.dataset.icon));
function theme(light){
 document.documentElement.classList.toggle('light',light);
 $('theme').innerHTML=icon(light?'moon':'sun');
 $('theme').title=light?'ダークモード':'ライトモード';
 $('theme').setAttribute('aria-label',$('theme').title);
}
theme(localStorage.camTheme==='light');
$('theme').onclick=()=>{const light=!document.documentElement.classList.contains('light');theme(light);localStorage.camTheme=light?'light':'dark'};
function tick(){
 const now=new Date(),timeZone='Asia/Tokyo';
 $('clock').textContent=now.toLocaleTimeString('ja-JP',{timeZone,hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'});
 $('date').textContent=now.toLocaleDateString('ja-JP',{timeZone,month:'numeric',day:'numeric',weekday:'short'});
}
tick();setInterval(tick,1000);
async function weather(){
 try{
  const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude=43.062&longitude=141.354&current=temperature_2m,weather_code&timezone=Asia%2FTokyo',{signal:AbortSignal.timeout(10000)});
  const {temperature_2m:t,weather_code:c}=(await r.json()).current;
  const w=c===0?'快晴':c===1?'晴れ':c===2?'晴れ時々曇り':c===3?'曇り':c<50?'霧':c<60?'霧雨':c<70?'雨':c<80?'雪':c<85?'にわか雨':c<90?'にわか雪':'雷雨';
  $('weather').textContent=t.toFixed(1)+'℃　'+w;
 }catch{$('weather').textContent='天気取得不可'}
}
weather();setInterval(weather,900000);
let size=cameras.length,page=0,playing=false,previous=cameras.length,group=cameras,version=0;
const players=new Map();
let apiReady=false,returnPlaying=false;
window.onYouTubeIframeAPIReady=()=>{apiReady=true;document.querySelectorAll('.screen iframe').forEach(connect)};
const script=document.createElement('script');script.src='https://www.youtube.com/iframe_api';document.head.append(script);
function controls(){
 $('play').hidden=playing||size===1;
 $('play').innerHTML=icon('play')+'一括再生';
 $('wall').classList.toggle('playing',playing);
}
function failure(box){
 if(!box.isConnected)return;
 box.innerHTML='<p><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+box.dataset.id+'">YouTubeで確認する</a></p>';
 players.delete(box.dataset.id);
}
function connect(frame){
 const box=frame.parentElement,id=box.dataset.id,run=version;
 new YT.Player(frame,{events:{
  onReady:e=>{
   if(run!==version||!box.isConnected)return;
   players.set(id,e.target);
   if(e.target.getPlayerState()===-1){e.target.mute();e.target.playVideo()}
  },
  onError:()=>failure(box),
  onAutoplayBlocked:()=>{if(run===version)$('message').textContent='動画内の再生ボタンを押してください。'}
 }});
}
function mount(box){
 const frame=document.createElement('iframe');
 frame.title=box.closest('article').querySelector('.name').textContent;
 frame.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';
 frame.allowFullscreen=true;
 frame.src='https://www.youtube.com/embed/'+box.dataset.id+'?autoplay=1&mute=1&playsinline=1&rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin);
 box.replaceChildren(frame);
 if(apiReady)connect(frame);
}
const firstVisible=new IntersectionObserver(entries=>{
 for(const entry of entries){
  if(entry.intersectionRatio>.5&&entry.target.isConnected&&!entry.target.querySelector('iframe')){
   firstVisible.disconnect();mount(entry.target);break;
  }
 }
},{threshold:.51});
function render(){
 firstVisible.disconnect();
 version++;
 for(const player of players.values())player.destroy();
 players.clear();
 const wall=$('wall'),start=page*size,visible=group.slice(start,start+size);
 wall.replaceChildren();wall.dataset.size=size;
 wall.style.setProperty('--rows',Math.ceil(visible.length/Math.ceil(Math.sqrt(size))));
 $('message').textContent=playing?'映像下の名前で拡大・縮小':'画像をクリックして拡大再生';
 $('count').textContent=(start+1)+(visible.length>1?'–'+(start+visible.length):'')+' / '+group.length;
 $('prev').disabled=$('next').disabled=group.length<=size;
 for(const b of $('modes').children)b.setAttribute('aria-pressed',String(+b.value===size));
 controls();
 visible.forEach(([name,source,id],i)=>{
  const card=document.createElement('article');
  const label=size===1?'一覧に戻る':name+'を拡大';
  card.innerHTML='<div class="screen" data-id="'+id+'"></div><div class="caption"><button class="name" title="'+label+'"><span>'+name+'</span><small>'+source+'</small></button><a target="_blank" rel="noopener" href="https://www.youtube.com/watch?v='+id+'" aria-label="'+name+'をYouTubeで開く">'+icon('link')+'</a><button class="zoom" aria-label="'+label+'">'+icon(size===1?'back':'expand')+'</button></div>';
  const box=card.firstChild;
  function zoom(){
   if(size===1){size=previous;page=Math.floor(start/size);playing=returnPlaying}
   else{returnPlaying=playing;previous=size;size=1;page=start+i;playing=true}
   render();window.scrollTo(0,0);
  }
  card.querySelectorAll('button').forEach(b=>b.onclick=zoom);
  wall.append(card);
  if(playing)mount(box);
  else if(i===0)firstVisible.observe(box);
  else{
   box.innerHTML='<button class="preview" aria-label="'+name+'を再生"><img alt="'+name+'" src="https://i.ytimg.com/vi/'+id+'/hqdefault_live.jpg"></button>';
   const img=box.querySelector('img');
   img.onerror=()=>{img.onerror=null;img.src='https://i.ytimg.com/vi/'+id+'/hqdefault.jpg'};
   box.firstChild.onclick=()=>{if(size===1){playing=true;render()}else zoom()};
  }
 });
}
for(const n of [1,4,9,cameras.length]){
 const b=document.createElement('button');b.value=n;b.innerHTML=icon(n)+n+'画面';
 b.onclick=()=>{if(n===size)return;if(n===1){previous=size;returnPlaying=playing;}page=Math.floor(page*size/n);size=n;render()};
 $('modes').append(b);
}
$('area').onchange=()=>{const area=$('area').selectedIndex;group=cameras.filter(c=>!area||c[3]===area);page=0;size=area?group.length<=4?4:9:cameras.length;render()};
$('play').onclick=()=>{
 firstVisible.disconnect();
 playing=true;
 controls();
 $('message').textContent='映像下の名前で拡大・縮小';
 for(const p of players.values()){p.mute();p.playVideo()}
 document.querySelectorAll('.screen:not(:has(iframe))').forEach(mount);
};
function move(d){const n=Math.ceil(group.length/size);page=(page+d+n)%n;render();window.scrollTo(0,0)}
$('prev').onclick=()=>move(-1);$('next').onclick=()=>move(1);
document.onkeydown=e=>{if(e.key==='Escape'&&size===1)document.querySelector('.zoom').click()};
render();
