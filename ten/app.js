const el=id=>document.getElementById(id);
for(const [id,count] of [['month',12],['day',31]]){
  for(let n=1;n<=count;n++) el(id).add(new Option(n,n));
}
el('month').value='10';
el('day').value='21';
el('help').onclick=()=>el('info').showModal();
el('close').onclick=()=>el('info').close();
el('openTips').onclick=()=>{
  el('more').prepend(el('tips'));
  el('more').showModal();
};
el('done').onclick=()=>el('more').close();
el('more').onclose=()=>document.querySelector('.layout').append(el('tips'));
const DAY=86400000;
const mod=(a,b)=>(a%b+b)%b;
const term=(year,month=2)=>Date.UTC(year,month-1,terms[year][month/2-1]);
const date=t=>new Date(t).toLocaleDateString('ja-JP',{dateStyle:'long',timeZone:'UTC'});
const types=['戌亥','申酉','午未','辰巳','寅卯','子丑'];
const names=['いぬ・い','さる・とり','うま・ひつじ','たつ・み','とら・う','ね・うし'];
const profiles=[
  ['自分の価値観を大切にする探究派','周りが見過ごす小さな疑問も、納得できるまで掘り下げる人です。じっくり考える時間から、独自のアイデアが生まれます。考えがまとまる前でも、身近な人に話すと新しい視点が見つかりそうです。'],
  ['人を巻き込み、行動に移すのが得意な人','話し合いが止まったとき、すぐに「まずやってみよう」と動ける人です。相手の得意なことを見つけ、協力を引き出すのも上手。先を急ぎたくなったら、周りの意見を聞く時間をとってみましょう。'],
  ['物事を最後まで丁寧に仕上げる人','散らばった意見を整理して、みんなが納得できる形にまとめるのが得意です。細かいところまで目が届く分、仕事を抱え込みがち。仕上げを誰かと分担すると、気持ちにも余裕が生まれます。'],
  ['自由な発想で、新しい方法を試す人','慣れた手順にも「もっと面白い方法はないかな」と工夫を加える人です。変化の多い場面でも、柔軟に動けるのが強み。やり方を変えるときは、その理由を周りに伝えると協力を得やすくなります。'],
  ['目の前の課題を一つずつ解決する実務派','やることが多いときほど、優先順位をつけて着実に進められる人です。困っている人にすぐ手を差し伸べる頼もしさもあります。忙しいときこそ、自分の予定にも休む時間を入れてみましょう。'],
  ['自分で道を切り開く開拓者','前例がないことにも、自分で考えて一歩を踏み出せる人です。試行錯誤を重ねながら、自分に合ったやり方を見つけていきます。一人で頑張りすぎる前に、経験者の知恵を借りてみましょう。']
];
el('showProfile').onclick=()=>{
  el('person').prepend(el('profile'));
  el('person').showModal();
};
el('dismiss').onclick=()=>el('person').close();
el('person').onclose=()=>document.querySelector('.summary').append(el('profile'));
function read(birth,today){
  // 2000-01-07 was a 甲子 day. Each group of ten days omits two branches.
  const k=Math.floor(mod((birth-Date.UTC(2000,0,7))/DAY,60)/10);
  const y=new Date(today).getUTCFullYear();
  const current=today<term(y)?y-1:y;
  const phase=year=>mod(year-4-(10-2*k),12);
  const pos=phase(current);
  const first=pos<2?current-pos:current+12-pos;
  const month=k===5?12:10-2*k;
  const my=month===12 && today<term(y)?y-1:y;
  const from=term(my,month),to=month===12?term(my+1):term(my,month+2);
  el('trait').textContent=profiles[k][0];
  el('description').textContent=profiles[k][1];
  el('dob').textContent=date(birth)+'生まれ';
  el('type').innerHTML=types[k]+'天中殺<em>（'+names[k]+'）</em>';
  el('status').textContent=pos<2?'現在、年の天中殺'+(pos+1)+'年目です':pos===2?'今年は天中殺明けの年です':'現在、年の天中殺ではありません';
  el('period').textContent=(pos<2?'期間　':'次回　')+date(term(first))+' 〜 '+date(term(first+2)-DAY);
  el('monthly').textContent='月の天中殺　'+date(from)+' 〜 '+date(to-DAY)+(today>=from&&today<to?'（期間中）':'');
  const start=current-12;
  const birthYear=new Date(birth).getUTCFullYear();
  el('years').innerHTML=Array.from({length:25},(_,i)=>{
    const year=start+i,p=phase(year);
    return '<div class="'+(p<2?'active':p===2?'after':'')+(year===current?' now':'')+'"><b>'+year+'年'+'</b><span class="age">'+(year<birthYear?'出生前':(year-birthYear)+'歳')+'</span><br>'+(['天中殺1年目','天中殺2年目','天中殺明け'][p]||'通常期')+'</div>';
  }).join('');
  const advice=[
    [['気になる資格の勉強を始める','睡眠や食事のリズムを整える','使っていない物や予定を整理する','将来やりたいことを書き出す','身近な人に感謝を伝える'],['勢いだけで退職を決める','準備が整う前に独立する','予算を超える買い物をする','一人で大きな決断を抱え込む']],
    [['続けてきたことの成果を振り返る','働き方や暮らしの優先順位を見直す','来年始めたいことを小さく試す','信頼できる人に計画を話す'],['焦って結論を出す','休む時間を削って予定を詰め込む','条件をよく読まずに契約する']],
    [['温めていた計画を一つ選んで始める','興味のある分野の人に会う','新しい習慣を一週間試す'],['一度にいくつもの目標を追う','遅れを取り戻そうと無理をする','勢いで予算を増やす']],
    [['今年かなえたい目標を一つ決める','興味のある講座や集まりに参加する','毎月、進み具合を振り返る','支えてくれる人に感謝を伝える'],['周囲と比べて進路を決める','休息を後回しにする','費用や時間を確かめずに引き受ける']]
  ][Math.min(pos,3)];
  el('advice').textContent='今年のおすすめの過ごし方';
  ['yes','care'].forEach((id,i)=>el(id).innerHTML=advice[i].map(t=>'<li>'+t+'</li>').join(''));
}
el('birth').onsubmit=e=>{
  e.preventDefault();
  const raw=el('year').value.normalize('NFKC'), y=Number(raw),m=+el('month').value,d=+el('day').value;
  const birth=Date.UTC(y,m-1,d),today=Math.floor((Date.now()+9*3600000)/DAY)*DAY;
  if(!/^[1-9][0-9]{3}$/.test(raw)||!m||!d||new Date(birth).getUTCDate()!==d||birth>today){
    el('result').hidden=true;
    el('error').textContent='西暦4桁と、今日までの正しい月日を入力してください。';
    return;
  }
  el('error').textContent='';
  read(birth,today);
  el('result').hidden=false;
  window.scrollTo(0,0);
};
el('birth').requestSubmit();
