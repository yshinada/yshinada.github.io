const $=id=>document.getElementById(id);
const places={札幌:[43.062,141.354],小樽:[43.19,140.99],千歳:[42.82,141.65],岩見沢:[43.2,141.77],苫小牧:[42.63,141.61],函館:[41.77,140.73],北斗:[41.82,140.65],七飯:[41.89,140.69],江差:[41.87,140.13],長万部:[42.51,140.38],旭川:[43.77,142.36],稚内:[45.42,141.67],名寄:[44.36,142.46],富良野:[43.34,142.38],留萌:[43.94,141.64],帯広:[42.92,143.2],釧路:[42.98,144.38],北見:[43.8,143.9],網走:[44.02,144.27],根室:[43.33,145.58]};
const city=$('city'),wall=$('wall'),dialog=$('modal');
let favorites=new Set(JSON.parse(localStorage.roadFav||'[]')),area='全道',type='すべて',size=9,page=0,onlySaved=false,results=[],visible=[],playing=false;
const camera=id=>cameras.find(c=>c.id===id);
const video=c=>c.kind==='動画';
const saved=c=>favorites.has(c.id);
const isPass=c=>c.name.includes('峠');
const ext=(url,label)=>'<a href="'+url+'" target="_blank" rel="noopener">'+label+' ↗</a>';
const mlit='https://www.road-info-prvs.mlit.go.jp/roadinfo/';
const drive='https://www.driveplaza.com/traffic/camera/hokkaido.html';
const officialMap=c=>mlit+'content.php?mode=sp&lang=jp&area=00&page=30&table=0&zoom=15&ido='+c.lat+'&keido='+c.lon;
const dataSource='https://www.road-info-prvs.mlit.go.jp/roadinfo/sp/spImageList_81_1.html';
function theme(light){
 document.documentElement.classList.toggle('light',light);
 $('theme').textContent=light?'☾':'☀';
 $('theme').setAttribute('aria-label',light?'ダークモード':'ライトモード');
 localStorage.roadLight=String(light);
}
theme(localStorage.roadLight==='true');
$('theme').onclick=()=>theme(!document.documentElement.classList.contains('light'));
function clock(){document.querySelector('time').textContent=new Date().toLocaleTimeString('ja-JP',{timeZone:'Asia/Tokyo',hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'})}
clock();setInterval(clock,1000);
const weatherCache=new Map();
async function weather(coords,node){
 const [lat,lon]=coords,key=lat+','+lon;
 node.dataset.key=key;
 node.textContent='気象データ取得中';
 try{
  let item=weatherCache.get(key);
  if(!item||Date.now()-item.ts>840000){
   const response=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+lat+'&longitude='+lon+'&current=temperature_2m,snowfall,wind_speed_10m,weather_code&wind_speed_unit=ms&timezone=Asia%2FTokyo',{signal:AbortSignal.timeout(10000)});
   if(!response.ok)throw Error();
   const {current:w}=await response.json();
   if(![w.temperature_2m,w.snowfall,w.wind_speed_10m,w.weather_code].every(Number.isFinite))throw Error();
   item={w,ts:Date.now()};weatherCache.set(key,item);
  }
  if(node.dataset.key!==key)return;
  const w=item.w,k=w.weather_code;
  const sky=k<=1?'晴れ':k<=3?'曇り':k<50?'霧':k<60?'霧雨':k<70?'雨':k<80?'雪':k<85?'にわか雨':k<90?'雪':'雷雨';
  node.textContent=sky+' '+w.temperature_2m.toFixed(1)+'℃　風速 '+w.wind_speed_10m.toFixed(1)+'m/s　降雪 '+Number(w.snowfall.toFixed(2))+'cm';
  node.title=w.time.replace('T',' ')+'（日本時間） 降雪は直近'+w.interval/60+'分間の推定値';
 }catch{if(node.dataset.key===key)node.textContent='気象データを取得できません'}
}
Object.keys(places).forEach(n=>city.add(new Option(n,n)));
city.value=localStorage.roadCity in places?localStorage.roadCity:'札幌';
city.onchange=()=>{localStorage.roadCity=city.value;weather(places[city.value],$('conditions'))};
city.onchange();setInterval(city.onchange,900000);
const map=L.map('map',{scrollWheelZoom:false,zoomSnap:.25,minZoom:5,maxZoom:17,attributionControl:true});
map.attributionControl.setPrefix(false);
L.tileLayer('https://cyberjapandata.gsi.go.jp/xyz/pale/{z}/{x}/{y}.png',{maxZoom:18,attribution:'<a href="https://maps.gsi.go.jp/development/ichiran.html" target="_blank" rel="noopener">地理院タイル（淡色地図・色調調整）</a>'}).addTo(map);
const cluster=L.markerClusterGroup({maxClusterRadius:26,showCoverageOnHover:false,iconCreateFunction:g=>L.divIcon({className:'group',html:String(g.getChildCount()),iconSize:[29,29]})});
function home(){map.fitBounds([[41.35,139.65],[45.65,145.94]],{padding:[9,9],animate:false})}
home();map.addLayer(cluster);
map.on('resize',()=>{if(results.length===cameras.length)home()});
$('resetMap').onclick=home;
function pins(){
 cluster.clearLayers();
 const list=results.map(c=>{
  const marker=L.marker([c.lat,c.lon],{title:c.name,alt:c.name,icon:L.divIcon({className:'marker '+(video(c)?'movie':c.kind==='高速'?'express':''),iconSize:[16,16]})});
  marker.bindTooltip(c.route+'　'+c.name).on('click',()=>details(c));return marker;
 });
 cluster.addLayers(list);
 if(results.length&&results.length<cameras.length)map.fitBounds(list.map(m=>m.getLatLng()),{padding:[32,32],maxZoom:11,animate:false});else home();
}
function show(html,wide=false){
 $('detail').innerHTML=html;dialog.classList.toggle('video',wide);
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
}
dialog.onclose=()=>{$('detail').replaceChildren();if(!playing)observeFirst()};
$('close').onclick=()=>dialog.close();
dialog.onclick=e=>{const r=dialog.getBoundingClientRect();if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()};
function frame(c){
 const f=document.createElement('iframe');
 f.src='https://www.youtube.com/embed/'+c.id+'?playsinline=1&autoplay=1&mute=1&rel=0';
 f.title=c.name;f.allow='autoplay; encrypted-media; picture-in-picture; fullscreen';f.allowFullscreen=true;return f;
}
// Only one visible preview starts automatically. Other streams need a user action.
const autoObserver=new IntersectionObserver(entries=>{
 for(const entry of entries){
  const tile=entry.target;
  if(!tile.isConnected||playing||dialog.open||entry.intersectionRatio<=.5)continue;
  const preview=tile.querySelector('.thumb');
  if(!preview)continue;
  autoObserver.disconnect();
  preview.replaceWith(frame(camera(tile.dataset.camera)));
  break;
 }
},{threshold:.51});
function observeFirst(){
 autoObserver.disconnect();
 const tile=wall.querySelector('.firstVideo');
 if(tile&&!dialog.open&&!playing)autoObserver.observe(tile);
}
function details(c){
 autoObserver.disconnect();
 const running=wall.querySelector('.firstVideo iframe');
 if(running&&!playing)running.replaceWith(firstPreview);
 if(playing){playing=false;cards()}
 show('<h2>'+c.name+'</h2><p>'+c.area+'　'+c.route+'　'+c.sub+'</p><div id="viewer"></div><div class="meta"><strong id="weatherHere"></strong><button id="fav"></button></div>'+ext(c.url,video(c)?'YouTubeで開く':c.kind==='高速'?'ドラぷらで「'+c.name+'」の道路画像を見る':'国土交通省で道路画像を見る')+(c.kind==='画像'?ext(officialMap(c),'画像が出ない場合は国交省の地図で中央のカメラを選択'):'')+'<p>位置は'+(c.kind==='画像'?'国土交通省の公開座標':'撮影エリアの目安')+'です。降雪は直近15分間の推定値です。</p>',video(c));
 if(video(c))$('viewer').append(frame(c));
 weather([c.lat,c.lon],$('weatherHere'));
 const update=()=>{$('fav').textContent=saved(c)?'★ 登録を解除':'☆ お気に入りに追加'};
 update();$('fav').onclick=()=>{toggle(c);update()};
}
$('traffic').onclick=()=>show('<h2>通行止め・道路規制</h2><p>出発前に道路管理者の最新情報をご確認ください。</p>'+ext(mlit+'content.php?mode=sp&lang=jp&area=00&page=10&table=0&zoom=9&ido=43.3&keido=142.8','国道・道道の通行規制（国土交通省）')+ext('https://www.drivetraffic.jp/','高速道路の交通情報（ドラとら）')+ext('https://www.jartic.or.jp/','日本道路交通情報センター')+ext('https://northern-road.ceri.go.jp/navi/touge/index_touge.htm','北の道ナビ・峠情報')+ext('https://www.roadconcierges.jp/','知床横断道路・開通情報'));
$('source').onclick=()=>show('<h2>使い方とデータ提供元</h2><p>地図の数字は周辺の件数です。数字を押して拡大し、地点を選ぶと詳細が開きます。赤は動画、白は国道、黄は高速道路です。☆でこのブラウザに保存できます。</p><p>動画はYouTubeの配信です。一括再生は表示中の動画だけをミュートで再生します。公式の定期更新画像は各提供元で確認してください。撮影時刻と現地の状況は異なる場合があります。</p><p>気温・風速と直近15分間の降雪量はOpen-Meteoの推定値です。上部は選択した市町、詳細は選択地点の周辺を示します。</p>'+ext(dataSource,'国土交通省 道路情報提供システム（地点・座標を加工）')+ext(drive,'NEXCO東日本 ドラぷら')+ext('https://maps.gsi.go.jp/development/ichiran.html','国土地理院 地理院タイル（淡色地図）')+ext('https://open-meteo.com/','Weather data by Open-Meteo')+ext('https://leafletjs.com/','Leaflet'));
function toggle(c){
 saved(c)?favorites.delete(c.id):favorites.add(c.id);
 localStorage.roadFav=JSON.stringify([...favorites]);
 if(onlySaved)filter(false);else{
  document.querySelectorAll('.star').forEach(b=>star(b,camera(b.dataset.id)));bookmarks();
 }
}
function star(b,c){
 b.dataset.id=c.id;b.classList.toggle('on',saved(c));b.textContent=saved(c)?'★':'☆';
 b.setAttribute('aria-label',c.name+(saved(c)?'をお気に入りから削除':'をお気に入りに追加'));
 b.onclick=()=>toggle(c);
}
function bookmarks(){
 const list=$('bookmarks');list.replaceChildren();
 for(const c of cameras.filter(saved)){
  const b=document.createElement('button');b.textContent='★　'+c.route+'　'+c.name;b.onclick=()=>details(c);list.append(b);
 }
 if(!list.childElementCount)list.textContent='カメラの ☆ を押すとここに保存できます。';
 $('saved').textContent='☆ お気に入り '+list.childElementCount;
 $('saved').setAttribute('aria-pressed',onlySaved);
}
let firstPreview;
function cards(){
 autoObserver.disconnect();
 firstPreview=null;
 const pages=Math.max(1,Math.ceil(results.length/size));
 page=Math.min(page,pages-1);
 visible=results.slice(page*size,(page+1)*size);
 wall.replaceChildren();wall.dataset.n=size;wall.style.setProperty('--cols',Math.sqrt(size));wall.classList.toggle('playing',playing);
 $('page').textContent=(page+1)+' / '+pages;
 $('total').textContent=results.length+'件のカメラ';
 $('prev').disabled=page===0;$('next').disabled=page>=pages-1;
 $('start').hidden=!visible.some(video);$('start').textContent=playing?'一覧に戻る':'一括再生';
 if(!visible.length)wall.innerHTML='<p class="empty">'+(onlySaved&&!favorites.size?'☆ でカメラをお気に入りに追加してください。':'条件に合うカメラがありません。検索条件を変更してください。')+'</p>';
 for(const c of visible){
  const item=document.createElement('article');item.className='card';
  if(video(c)&&playing)item.append(frame(c));
  else{
   const button=document.createElement('button');button.className=video(c)?'thumb':'still';
   button.setAttribute('aria-label',c.name+'の詳細');
   if(video(c)){
    button.innerHTML='<img alt="" src="https://i.ytimg.com/vi/'+c.id+'/hqdefault_live.jpg"><span class="tag">● LIVE</span>';
    const img=button.firstChild;img.onerror=()=>{img.onerror=null;img.src='https://i.ytimg.com/vi/'+c.id+'/hqdefault.jpg'};
   }else button.innerHTML='<em>'+c.area+'　'+c.route+'</em><b>'+c.name+'</b><span>'+c.sub+'</span>';
   if(video(c)){
    item.dataset.camera=c.id;
    if(!firstPreview){firstPreview=button;item.classList.add('firstVideo')}
   }
   button.onclick=()=>details(c);item.append(button);
  }
  const cap=document.createElement('div');cap.className='caption';
  if(video(c)){
   cap.innerHTML='<span class="route">'+c.route.split('・')[0]+'</span><button class="title">'+c.name+'</button>';
   cap.lastChild.onclick=()=>details(c);
  }else cap.innerHTML='<a class="title" href="'+c.url+'" target="_blank" rel="noopener">'+(c.kind==='高速'?'ドラぷら':'国交省')+'で画像を見る ↗</a>';
  const b=document.createElement('button');b.className='star';star(b,c);cap.append(b);item.append(cap);wall.append(item);
 }
 observeFirst();
}
function filter(reset=true){
 if(reset)page=0;
 playing=false;
 const route=$('route').value,q=$('query').value.normalize('NFKC').trim().toLowerCase();
 results=cameras.filter(c=>(!onlySaved||saved(c))&&(area==='全道'||c.area===area)&&(!route||c.route.split('・').includes(route))&&
 (type==='すべて'||(type==='動画'&&video(c))||(type==='定期更新画像'&&!video(c))||(type==='峠'&&isPass(c))||(type==='高速道路'&&c.kind==='高速')||(type==='道道'&&c.route.includes('道道')))&&
 [c.name,c.route,c.sub,c.area].join(' ').normalize('NFKC').toLowerCase().includes(q));
 for(const [id,val] of [['areas',area],['types',type],['sizes',String(size)]])for(const b of $(id).children)b.setAttribute('aria-pressed',b.value===val);
 bookmarks();cards();pins();
}
for(const [id,values] of [['areas',['全道','道央','道南','道北','道東']],['types',['すべて','動画','定期更新画像','峠','道道','高速道路']],['sizes',[4,9,16]]]){
 for(const value of values){
  const b=document.createElement('button');b.value=value;b.textContent=value;
  if(id==='sizes'){
   const n=Math.sqrt(value);let rects='';
   for(let i=0;i<value;i++)rects+='<rect x="'+i%n*5+'" y="'+Math.floor(i/n)*5+'" width="4" height="4" rx=".6"/>';
   b.innerHTML='<svg viewBox="0 0 '+n*5+' '+n*5+'" fill="currentColor">'+rects+'</svg>'+value;b.setAttribute('aria-label',value+'分割');
  }
  b.onclick=()=>{if(id==='areas')area=value;else if(id==='types')type=value;else size=value;filter()};
  $(id).append(b);
 }
}
$('route').add(new Option('すべての路線',''));
[...new Set(cameras.flatMap(c=>c.route.split('・')))].sort(new Intl.Collator('ja',{numeric:true}).compare).forEach(r=>$('route').add(new Option(r,r)));
$('route').onchange=()=>filter();$('query').oninput=()=>filter();
$('saved').onclick=()=>{onlySaved=!onlySaved;filter()};
$('clear').onclick=()=>{onlySaved=false;area='全道';type='すべて';$('route').value=$('query').value='';filter()};
$('prev').onclick=()=>{page--;cards()};$('next').onclick=()=>{page++;cards()};
$('start').onclick=()=>{
 if(playing){playing=false;cards();return}
 autoObserver.disconnect();
 playing=true;
 wall.classList.add('playing');
 wall.querySelectorAll('.thumb').forEach(button=>button.replaceWith(frame(camera(button.parentElement.dataset.camera))));
 $('start').textContent='一覧に戻る';
};
filter();
