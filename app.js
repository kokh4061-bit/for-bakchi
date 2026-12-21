var afsWant=false,busyOn=false;
{
const $=i=>document.getElementById(i),E=Engine,main=$('main'),NS='http://www.w3.org/2000/svg';
pdfjsLib.GlobalWorkerOptions.workerSrc='pdf.worker.min.js';
const store={get(k,d){try{return JSON.parse(localStorage.getItem('bass.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('bass.'+k,JSON.stringify(v))}catch{}}};
let resume=null,song=null,doc=null,N=[],C=[],ord=[],loop=null,pick=null,zoom=store.get('zoom',1),editing=false,tool='bar',undo=[],pages=[],pos=0;
let clickSub=1,rate=1,base=100,solo=store.get('solo',100),cum=[],total=0,blocks=[];
const HB=['home','zo','zi','aud','edit','info'],ao=()=>!!song&&!song.bytes;
const PL='<svg viewBox="0 0 24 24"><path d="M5 2l17 10L5 22z"/></svg>',PA='<svg viewBox="0 0 24 24"><path d="M4 2h6v20H4zM14 2h6v20h-6z"/></svg>';
{const still=matchMedia('(prefers-reduced-motion:reduce)'),oc=HTMLDialogElement.prototype.close;
  HTMLDialogElement.prototype.close=function(v){if(!this.open||still.matches)return oc.call(this,v);if(this._cl)return;this._cl=1;this.classList.add('closing');this._ct=setTimeout(()=>{this._cl=0;this.classList.remove('closing');oc.call(this,v)},150)};
  const om=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){if(this._cl){clearTimeout(this._ct);this._cl=0;this.classList.remove('closing');return}return om.call(this)};
  document.addEventListener('cancel',e=>{if(e.target instanceof HTMLDialogElement&&!still.matches){e.preventDefault();e.target.close()}},true)}
let tt;const toast=(m,ms=3500,act)=>{$('toast').textContent=m;if(act){const b=document.createElement('button');b.textContent=act[0];b.onclick=()=>{$('toast').hidden=true;act[1]()};$('toast').append(b)}{const f=document.querySelector('footer'),r=f.getBoundingClientRect();$('toast').style.bottom=document.body.classList.contains('hm')||!r.height?'':Math.round(innerHeight-r.top+12)+'px'}$('toast').hidden=false;clearTimeout(tt);$('toast').classList.remove('out');tt=setTimeout(()=>{$('toast').classList.add('out');tt=setTimeout(()=>{$('toast').hidden=true;$('toast').classList.remove('out')},200)},ms)};

// ---- 이 기기에 저장 ----
const db=new Promise(r=>{try{const q=indexedDB.open('bass-scores',1);q.onupgradeneeded=()=>q.result.createObjectStore('songs',{keyPath:'id'});q.onsuccess=()=>r(q.result);q.onerror=()=>r(null)}catch{r(null)}});
const tx=async(m,f)=>{const d=await db;if(!d)return null;return new Promise(r=>{try{const t=d.transaction('songs',m),q=f(t.objectStore('songs'));t.oncomplete=()=>r(m==='readwrite'?true:q.result);t.onerror=t.onabort=()=>r(null)}catch{r(null)}})};
let saveWarned=false;
const save=async()=>{if(!song)return;song.rate=rate;song.at=Date.now();const s=song;if(!await tx('readwrite',o=>o.put(s))&&!saveWarned){saveWarned=true;toast('이 브라우저에는 악보를 저장할 수 없어요. 다음에 다시 열어 주세요.')}};
let organize=false;
// 메인 화면: 곡이 있으면 목록이 중심, 없으면 안내 그림
function foot(){const F=document.querySelector('footer');F.hidden=!song;if(!song){F.classList.remove('tempo','open');$('bpmc').setAttribute('aria-expanded',false);$('more').setAttribute('aria-pressed',false)}$('menu').hidden=!song;document.body.classList.toggle('hm',!song);if(song)$('org').hidden=true;else document.body.classList.remove('fs');$('about').hidden=!!song;$('full').hidden=!song&&!document.fullscreenEnabled}
const ago=t=>{const n=new Date(),d=new Date(t),m=Math.floor((n-d)/6e4),day=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()),k=Math.round((day(n)-day(d))/864e5),h=d.getHours();
  return k<1?(m<1?'방금 전':m<60?m+'분 전':Math.floor(m/60)+'시간 전'):k<2?`${h<12?'오전':'오후'} ${h%12||12}:${String(d.getMinutes()).padStart(2,'0')}`:k<7?k+'일 전':(d.getFullYear()===n.getFullYear()?'':d.getFullYear()+'년 ')+(d.getMonth()+1)+'월 '+d.getDate()+'일'};
// 연 날짜로 묶기
const dayOf=t=>{const a=new Date(),d=new Date(t);return Math.round((new Date(a.getFullYear(),a.getMonth(),a.getDate())-new Date(d.getFullYear(),d.getMonth(),d.getDate()))/864e5)},group=t=>{const k=dayOf(t);return k<1?'오늘':k<2?'어제':k<7?'최근 7일':'그 이전'};
let shown=new Date().toDateString();
setInterval(()=>{if(song||document.hidden)return;if(shown!==new Date().toDateString()){list();return}document.querySelectorAll('#songs time').forEach(e=>e.textContent=ago(+e.dataset.t))},30000);
// 옆으로 밀면 삭제 버튼이 나온다: 줄마다 가로 스크롤이고, 한 번에 하나만 열린다
const calmly=()=>matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',slide=(li,v)=>li.scrollTo({left:v?999:0,behavior:calmly()}),isOpen=li=>li.scrollLeft>30;
async function erase(s){await tx('readwrite',o=>o.delete(s.id));await list();toast(`"${s.title}" 곡을 삭제했어요.`,7000,['되돌리기',async()=>{await tx('readwrite',o=>o.put(s));if(!song)list()}])}
async function list(){const a=(await tx('readonly',o=>o.getAll())||[]).sort((x,y)=>(y.opened||y.at)-(x.opened||x.at)),ul=$('songs'),q=$('find').value.trim().toLowerCase();shown=new Date().toDateString();ul.textContent='';if(!a.length)organize=false;
  $('hero').classList.toggle('has',a.length>0);$('hh').hidden=a.length>0;$('org').hidden=!a.length||!!song;$('org').setAttribute('aria-label',organize?'편집 끝내기':'목록 편집');$('org').classList.toggle('done',organize);$('find').hidden=a.length<8;
  const mk=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};let g='';
  for(const s of a){if(q&&!$('find').hidden&&!s.title.toLowerCase().includes(q))continue;const at=s.opened||s.at,n=group(at);if(n!==g){g=n;ul.append(mk('li','gh',n))}
    const li=mk('li','sg'),b=mk('button','o'),w=mk('time','',ago(at)),x=mk('button','x');x.innerHTML='<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6.5h16M9.5 6.5V4h5v2.5M6 6.5l1 13.5h10l1-13.5M10 10.5v6M14 10.5v6"/></svg>';w.dataset.t=at;b.append(mk('b','',s.title),mk('small','',`${s.bytes?(s.audio?'악보 + 음원':'악보'):'음원'} · ♩=${dec(s.audio?s.audio.bpm:s.tempo)} · ${s.bars.length}마디`),w);
    b.onclick=()=>{if(isOpen(li)&&!organize){slide(li,false);return}if(!organize)show(s)};x.setAttribute('aria-label',s.title+' 삭제');x.onclick=()=>erase(s);
    li.addEventListener('pointerdown',()=>{if(!organize)ul.querySelectorAll('.sg').forEach(e=>{if(e!==li&&isOpen(e))slide(e,false)})});
    li.append(b,x);ul.append(li);if(organize)li.scrollLeft=999}
  if(q&&!ul.children.length&&a.length)ul.append(mk('li','gh','찾는 곡이 없어요.'))}

// ---- PDF 열기 ----
let bzT=0,bzF=0;const fitBusy=()=>{const b=$('busy'),r=document.getElementById('main').getBoundingClientRect();Object.assign(b.style,{position:'fixed',left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'})};new ResizeObserver(()=>{if(!$('busy').hidden)fitBusy()}).observe(document.getElementById('main'));addEventListener('resize',()=>{if(!$('busy').hidden)fitBusy()});
const trackBusy=()=>{if($('busy').hidden)return;fitBusy();requestAnimationFrame(trackBusy)};
const painted=()=>Promise.race([new Promise(r=>setTimeout(r,1500)),(async()=>{for(let k=0;k<3;k++)await new Promise(r=>requestAnimationFrame(r));await Promise.all(pages.filter(p=>p.vis&&p.task).map(p=>p.task.promise.catch(()=>{})));await new Promise(r=>requestAnimationFrame(r))})()]);
const busy=m=>{const b=$('busy');clearTimeout(bzF);busyOn=!!m;if(m){$('busyT').textContent=m;if(b.hidden&&!bzT)bzT=setTimeout(()=>{bzT=0;b.classList.remove('out');fitBusy();b.hidden=false;requestAnimationFrame(trackBusy)},300);else if(!b.hidden)b.classList.remove('out')}else{clearTimeout(bzT);bzT=0;if(!b.hidden)bzF=setTimeout(()=>{b.classList.add('out');bzF=setTimeout(()=>{b.hidden=true;b.classList.remove('out')},250)},150);if(afsWant)afsAfterLoad()}};
const load=bytes=>pdfjsLib.getDocument({data:bytes.slice(0),isEvalSupported:false,verbosity:0}).promise;
async function parse(d){const P=[];for(let i=1;i<=d.numPages;i++){busy(`악보를 읽는 중 (${i}/${d.numPages}쪽)`);const p=await d.getPage(i);const tc=await p.getTextContent().catch(()=>null);P.push(E.page(E.shapes(await p.getOperatorList(),pdfjsLib.OPS,p.view),E.lines(tc,p.view)))}return E.merge(P)}
function setForm(bars){for(const b of bars)delete b.sec;for(const x of E.form(bars)||[])bars[x.s].sec=x.name}
async function openFile(f){const host=ao()?song:null;stop();busy('악보를 읽는 중');try{
    const bytes=await f.arrayBuffer(),d=await load(new Uint8Array(bytes)),{bars,warn}=await parse(d),meta=await d.getMetadata().catch(()=>null);
    const tl=(meta?.info?.Title||'').replace(/\s*-\s*악보바다\s*$/,'').trim();
    const first=bars.find(b=>b.tempo),s={id:crypto.randomUUID?.()||String(Date.now()),title:tl||f.name.replace(/\.pdf$/i,''),bytes,bars,warn,tempo:first?first.tempo:100,custom:null,rate:1,fv:2};setForm(bars);if(host){s.id=host.id;s.audio=host.audio;s.rate=host.rate||1}
    if(first&&first===bars[0])delete bars[0].tempo;
    await show(s,d);if(host&&A&&bars.length)await findStart();save();
    if(!bars.length){setEdit(true);setTool('add');toast('마디를 자동으로 찾지 못했어요. 악보 한 줄씩 끌어서 표시해 주세요.',7000)}
    else if(host&&A){panel(true);toast(A.m.note||`음원에 악보를 붙였어요. 첫 박 ${A.m.off.toFixed(2)}초로 맞췄습니다.`,6000)}
    else if(!first)toast(`${bars.length}마디. 악보에서 템포를 찾지 못해 100으로 두었어요.`,12000,['템포 적기',()=>{$('info').click();$('iB').focus();$('iB').select()}]);
    else toast(`${bars.length}마디, ♩=${s.tempo}${warn.length?' · 마디 번호가 안 맞는 줄이 있어요. 곡 정보를 확인해 주세요':''}`,warn.length?7000:3500);
  }catch(e){console.error(e);toast(e?.name==='PasswordException'?'암호가 걸린 PDF는 열 수 없어요.':'이 파일을 읽지 못했어요. PDF 파일인지 확인해 주세요.',6000)}busy(null)}
// 안드로이드 설치 앱: 크롬·삼성 인터넷이 상태 표시줄 색을 바꿔 주지 않아서, 연습 화면에서는 상태 표시줄을 숨긴다
// 태블릿 크롬은 기본이 '데스크톱 사이트'라 UA에 Android가 없다 → 터치 되는 Linux도 안드로이드로 본다
const ANDROID=/Android/i.test(navigator.userAgent)||navigator.userAgentData?.platform==='Android'||(/Linux/.test(navigator.userAgent)&&!/CrOS/.test(navigator.userAgent)&&navigator.maxTouchPoints>0);
const AFS=ANDROID&&matchMedia('(display-mode: standalone)').matches&&!!document.fullscreenEnabled;
let afsPick=0;
// 로딩이 끝나고 연습 화면이 다 보인 다음에 전체 화면으로 들어간다
const afsAfterLoad=()=>setTimeout(()=>{if(afsWant&&!busyOn){afsWant=false;afsOn(1)}},40);
const afsOn=f=>{if(!AFS||!(song||f)||document.fullscreenElement||document.querySelector('dialog[open]'))return;document.documentElement.requestFullscreen({navigationUI:'hide'}).catch(()=>{})};
const afsOff=()=>{if(AFS&&document.fullscreenElement)document.exitFullscreen().catch(()=>{})};
if(AFS){
  // 파일 고르는 창을 열면 전체 화면이 풀릴 수 있어서, 그때는 뒤로 가기로 보지 않는다
  document.addEventListener('click',e=>{if(e.target.closest?.('input[type=file],label'))afsPick=Date.now()+600000},true);
  addEventListener('focus',()=>{if(afsPick)afsPick=Date.now()+1500});
  // 뒤로 가기를 누르면 크롬은 전체 화면만 풀고 popstate를 주지 않는다 → 그때 목록으로 돌아간다
  document.addEventListener('fullscreenchange',()=>{if(document.fullscreenElement||!song)return;const wasFs=document.body.classList.contains('fs');setTimeout(()=>{if(!song||document.fullscreenElement||document.visibilityState!=='visible'||Date.now()<afsPick)return;if(!wasFs)home()},350)});
  // 다른 앱에 다녀오면 상태 표시줄이 돌아오므로, 악보를 누를 때 다시 숨긴다
}
async function show(s,d){let found=0;afsWant=AFS;if(!history.state?.song)history.pushState({song:1},'');stop();busy('악보를 여는 중');try{doc=s.bytes?d||await load(new Uint8Array(s.bytes)):null}catch{busy(null);toast('저장된 파일을 열지 못했어요.');return}
  if(!s.fv){try{const q=await parse(doc);if(q.bars.length===s.bars.length)s.bars.forEach((b,i)=>{const z=q.bars[i];for(const k of['ch','mel','db'])if(z[k])b[k]=z[k]});setForm(s.bars)}catch(e){console.error(e)}}
  // 예전에 템포를 못 찾아 100으로 둔 곡은 한 번 다시 읽는다
  if(s.bytes&&(s.fv||0)<2){if(s.tempo===100)try{const q=await parse(doc),b=q.bars.find(b=>b.tempo);if(b){s.tempo=b.tempo;if(q.bars.length===s.bars.length)q.bars.forEach((z,i)=>{if(i&&z.tempo&&z!==b)s.bars[i].tempo=z.tempo});found=b.tempo}}catch(e){console.error(e)}s.fv=2}
  try{await useAudio(s.audio)}catch{if(!s.bytes){busy(null);return}delete s.audio}
  s.opened=Date.now();song=s;foot();rate=s.rate||1;document.body.classList.toggle('ao',!s.bytes);loop=null;pick=null;pos=0;undo=[];store.set('last',s.id);$('hero').hidden=true;$('pages').hidden=false;for(const i of HB)$(i).hidden=false;setEdit(false);$('title').textContent=s.title;showName(s.title);
  await build();refresh();main.scrollTop=0;await painted();busy(null);save();if(found)toast(`악보에서 템포를 다시 읽었어요. ♩=${found}`,6000)}
let nameT;function showName(t){const n=$('tName');if(!matchMedia('(max-height:500px) and (orientation:landscape)').matches){n.hidden=true;return}n.textContent=t;n.hidden=false;n.classList.remove('off');clearTimeout(nameT);nameT=setTimeout(()=>n.classList.add('off'),2000)}
let skipPop=false;
function home(){afsWant=false;afsOff();if(history.state?.song){skipPop=true;history.back()}$('tName').hidden=true;stop();dropAudio();song=null;document.body.classList.remove('ao');doc=null;loop=null;pos=0;store.set('last',null);$('hero').hidden=false;$('pages').hidden=true;$('pages').textContent='';pages=[];for(const i of HB)$(i).hidden=true;setEdit(false);$('title').textContent='박치테라피';$('toast').hidden=true;organize=false;$('find').value='';foot();list();ui()}

// ---- 쪽 그리기: 보이는 쪽만 ----
// 화면 1.5개 앞뒤까지 미리 그려 둔다. 재생 중 화면이 미끄러지는 동안에는 그리기를 미뤄서 움직임이 끊기지 않게 한다
const moving=()=>playing&&(!!glide||performance.now()<natUntil||tgtY!==null);
function drawSoon(p){if(!p.vis)return;if(moving()){clearTimeout(p.wait);p.wait=setTimeout(()=>drawSoon(p),120);return}draw(p)}
const seen=new IntersectionObserver(es=>es.forEach(e=>{const p=pages[e.target.dataset.i];if(p){p.vis=e.isIntersecting;p.vis?drawSoon(p):p.cv&&(clearTimeout(p.wait),p.cv.width=p.cv.height=0,p.w=0)}}),{root:main,rootMargin:'150% 0px'});
async function build(){seen.disconnect();$('pages').textContent='';pages=[];const mine=doc,n=doc?doc.numPages:Math.ceil(song.bars.length/PP);
  for(let i=0;i<n;i++){const p=doc?await doc.getPage(i+1):null;if(doc!==mine)return;const W=p?p.view[2]-p.view[0]:520,H=p?p.view[3]-p.view[1]:40+RH*Math.ceil(Math.min(PP,song.bars.length-i*PP)/4),el=document.createElement('div');el.className='pg';el.dataset.i=i;const cv=document.createElement('canvas'),sv=document.createElementNS(NS,'svg');sv.setAttribute('viewBox',`0 0 ${W} ${H}`);el.append(cv,sv);$('pages').append(el);pages.push({i,p,W,H,el,cv,sv,w:0})}
  const c=document.createElement('div');c.id='cur';c.hidden=true;$('pages').append(c);$('pages').style.position='relative';size();pages.forEach(p=>seen.observe(p.el))}
// 노치 여백: 악보 영역은 화면 끝까지 쓰되, 확대하지 않았을 때 악보는 여백 안쪽에 놓는다
const insets=()=>{let d=$('insProbe');if(!d){d=document.createElement('div');d.id='insProbe';d.style.cssText='position:fixed;visibility:hidden;pointer-events:none;padding-left:env(safe-area-inset-left);padding-right:env(safe-area-inset-right)';document.body.append(d)}const c=getComputedStyle(d);return[parseFloat(c.paddingLeft)||0,parseFloat(c.paddingRight)||0]};
function size(){const[il,ir]=insets(),cw=main.clientWidth-il-ir,w=Math.round(Math.max(280,Math.min(cw-(cw>1000?16:0),1400)*zoom));$('pages').style.width=(w+il+ir)+'px';for(const p of pages){p.el.style.width=w+'px';p.el.style.height=w*p.H/p.W+'px';if(p.vis)draw(p)}cursor()}
// 크게 확대해도 아이폰 그림 크기 한도(약 1,670만 화소)를 넘지 않게 해상도를 맞춘다
const ZMAX=4,PXMAX=12e6;
async function draw(p){const w=Math.round(Math.min(p.el.clientWidth*Math.min(2,devicePixelRatio||1),Math.sqrt(PXMAX*p.W/p.H)));if(!w||p.w===w)return;p.w=w;if(!p.p){wave(p,w);return}p.task?.cancel();const c=document.createElement('canvas'),v=p.p.getViewport({scale:w/p.W,rotation:0});c.width=v.width;c.height=v.height;p.task=p.p.render({canvasContext:c.getContext('2d'),viewport:v});
  try{await p.task.promise;if(p.w!==w)return;c.replaceWith;p.cv.replaceWith(c);p.cv=c}catch{if(p.w===w)p.w=0}}
// 파형은 지금 구간만 진하게
let hot=null;
const heat=()=>{if(!ao())return;let i=seq()[pos];if(i==null)return;const named=song.bars.some(b=>b.sec);while(i>0&&!song.bars[i].sec)i--;const h=named?[i,secEnd(i)]:null;if(String(h)===String(hot))return;hot=h;for(const p of pages){p.w=0;if(p.vis)draw(p)}};
// 음원만 있을 때: 한 줄에 네 마디, 여덟 줄을 한 쪽으로
const PP=32,RH=62,lay=a=>a.forEach((b,i)=>{const q=i%4,l=i/4|0,x=16+q*122,y=32+(l%8)*RH;Object.assign(b,{pg:i/PP|0,line:l,x0:x,x1:x+122,cx:x,y0:y,y1:y+28,notes:[]})});
function wave(p,w){const k=w/p.W,c=p.cv,g=c.getContext('2d');c.width=w;c.height=p.H*k;g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);if(!A)return;
  if(!A.pk){const b=A.buf,x=b.getChannelData(0),h=Math.round(b.sampleRate/200),o=new Float32Array(Math.ceil(x.length/h));let m=0;for(let i=0;i<o.length;i++){let v=0;for(let j=i*h,e=Math.min(x.length,j+h);j<e;j+=3)v=Math.max(v,Math.abs(x[j]));o[i]=v;m=Math.max(m,v)}for(let i=0;i<o.length;i++)o[i]/=m||1;A.pk=o}
  song.bars.forEach((b,i)=>{if(b.pg!==p.i)return;const t0=A.m.off+cum[i],D=(cum[i+1]??total)-cum[i],n=C[i].time[0],mid=(b.y0+b.y1)/2+1,X=b.x1-b.x0,st=2.4;
    g.fillStyle='#e4e1dc';for(let j=1;j<n;j++)g.fillRect((b.x0+X*j/n)*k,(b.y0-5)*k,Math.max(1,.5*k),38*k);
    g.fillStyle='#8d8883';g.fillRect((b.x0-.5)*k,(b.y0-10)*k,k,50*k);if(i%4===3||i===song.bars.length-1)g.fillRect((b.x1-.5)*k,(b.y0-10)*k,k,50*k);
    g.fillStyle=!hot||i>=hot[0]&&i<=hot[1]?'#16294a':'#c3d7d0';for(let x=0;x<X-1;x+=st){const a=(t0+x/X*D)*200|0,z=Math.max(a+1,(t0+(x+st)/X*D)*200|0);let v=0;for(let j=Math.max(0,a);j<z;j++)v=Math.max(v,A.pk[j]||0);const h=Math.max(.6,v**1.7*21);g.fillRect((b.x0+x+.7)*k,(mid-h)*k,1.5*k,2*h*k)}
    g.fillStyle='#4b474c';g.font=`600 ${7*k}px "IBM Plex Sans KR",sans-serif`;g.fillText(N[i],(b.x0+2.5)*k,(b.y0-3.5)*k)})}
let rz;new ResizeObserver(()=>{clearTimeout(rz);rz=setTimeout(()=>{if(song){size();follow(true)}},120)}).observe(main);

// ---- 마디 표시 ----
// 구간 반복: 고른 시작~끝 마디를 실제 연주 순서(도돌이표 반복 포함)에서 잘라 쓴다 — 음원 위치와 순서가 같아야 소리가 난다
let lrC={l:null,o:null,v:null,s:null};
function loopRange(){if(!loop)return null;if(lrC.l===loop&&lrC.o===ord)return lrC.v;let v=null;
  for(let j=0;j<ord.length&&!v;j++)if(ord[j]===loop[0])for(let k=j;k<ord.length;k++)if(ord[k]===loop[1]){v=[j,k];break}
  lrC={l:loop,o:ord,v,s:v?ord.slice(v[0],v[1]+1):Array.from({length:loop[1]-loop[0]+1},(_,i)=>loop[0]+i)};return v}
const seq=()=>{if(!loop)return ord;loopRange();return lrC.s};
function refresh(){N=E.nums(song.bars);C=E.carry(song.bars,song.tempo);ord=E.order(song.bars);if(song.custom){try{ord=E.fromText(song.custom,song.bars)}catch{song.custom=null;toast('마디가 바뀌어서 연주 순서를 자동으로 다시 만들었어요.')}}
  if(loop&&loop[1]>=song.bars.length)loop=null;pos=Math.min(pos,Math.max(0,seq().length-1));
  cum=[];let t=0;for(const i of ord){cum.push(t);t+=C[i].time[0]*(song.bars[i].rest||1)*240/C[i].time[1]/C[i].tempo}total=t;
  blocks=[];ord.forEach((i,o)=>{const c=blocks[blocks.length-1],sec=song.bars[i].sec,cut=sec||!c||ord[o-1]!==i-1;if(!cut){c.n++;return}let nm=sec,j=i;while(!nm&&j>0)nm=song.bars[--j].sec;blocks.push({o,i,n:1,name:nm||''})});
  {const m=[];for(const b of blocks){const c=m[m.length-1];if(c&&c.i===b.i&&c.len===b.n){c.x++;c.n+=b.n}else m.push({o:b.o,i:b.i,n:b.n,len:b.n,x:1,name:b.name})}blocks=m}
  segKey='';if(ao())for(const p of pages){p.w=0;if(p.vis)draw(p)}paint();ui()}
// 재생바에 구간을 그리고, 지금 구간과 이름이 같은 곳을 밝힌다
let segKey='',segs=[];
const LOOSE=/^(인트로|아웃트로|간주)$/,named=()=>!!song&&song.bars.some(b=>b.sec);
// 같은 이름이 몇 번 나오는지. 인트로, 간주, 아웃트로가 바로 이어지면 한 번으로 센다
function counts(L){const c={};L.forEach((b,k)=>{const p=L[k-1];if(!(p&&p.name===b.name&&LOOSE.test(b.name)))c[b.name]=(c[b.name]||0)+1;b.th=c[b.name]});L.forEach(b=>b.of=c[b.name]);return L}
function segbar(){const L=seq(),k=[song?.id,loop,L.length,total,rate].join();
  if(k!==segKey){segKey=k;counts(blocks);segs=[];if(named())L.forEach((i,o)=>{const c=segs[segs.length-1],sec=song.bars[i].sec;if(c&&!sec&&L[o-1]===i-1){c.e=o+1;return}let n=sec,j=i;while(!n&&j>0)n=song.bars[--j].sec;segs.push({o,e:o+1,name:n||''})});else segs=[{o:0,e:L.length,name:''}];
    const T=pre[pre.length-1]||1;$('trk').innerHTML=segs.map(g=>`<i style="left:${pre[g.o]/T*100}%;width:${(pre[g.e]-pre[g.o])/T*100}%"></i>`).join('')}
  const me=segs.find(g=>pos>=g.o&&pos<g.e),on=named()&&me;[...$('trk').children].forEach((e,x)=>e.classList.toggle('same',!!on&&segs[x].name===me.name));
  $('secb').hidden=!on;if(on){const o=loop?ord.indexOf(L[pos]):pos,b=blocks.find(b=>o>=b.o&&o<b.o+b.n);$('sn').textContent=me.name;$('sc').textContent=b&&b.of>1?`${b.th}/${b.of}`:'';$('secb').setAttribute('aria-label',`송폼 열기. 지금 ${me.name}${b&&b.of>1?`, ${b.of}번 중 ${b.th}번째`:''}`)}}
// 같은 구간끼리 한 줄에 모은 목록
const narrow=()=>matchMedia('(max-width:600px),(max-height:500px) and (orientation:landscape)').matches;
function lanes(){const el=$('lanes');el.textContent='';const nar=narrow();$('dSec').classList.toggle('nar',nar);const o=loop?ord.indexOf(seq()[pos]):pos,names=[...new Set(blocks.map(b=>b.name))],cur=blocks.find(b=>o>=b.o&&o<b.o+b.n);$('dsT').textContent=pick!==null?'반복할 구간을 고르세요':'송폼';$('dsM').hidden=pick===null;$('dsH').textContent=pick!==null?'칸을 누르면 그 구간만 반복합니다.':'칸의 숫자는 시작 마디입니다. 누르면 그 자리로 갑니다.';
  for(const n of names){const row=document.createElement('div'),a=document.createElement('span'),t=document.createElement('div'),c=document.createElement('small'),L=blocks.filter(b=>b.name===n);a.textContent=n||'구간';c.textContent=L[0].of+'번';if(cur&&cur.name===n)row.className='on';
    for(const b of L){const e=document.createElement('button'),x=cum[b.o]/total*100,w=((cum[b.o+b.n]??total)-cum[b.o])/total*100;e.textContent=N[b.i];if(nar){e.style.left=x+'%';e.style.width=`max(5px,calc(${w}% - 1px))`;const l=document.createElement('span');l.className='lb'+(b===cur?' cur':'');l.textContent=N[b.i];l.style.left=`clamp(8px,${x+w/2}%,100% - 8px)`;t.append(l)}else{e.style.left=`min(${x}%,100% - 30px)`;e.style.width=`max(30px,calc(${w}% - 2px))`}e._b=b;if(b===cur)e.setAttribute('aria-current','true');e.setAttribute('aria-label',`${n} ${N[b.i]}마디${b.x>1?`, ${b.x}번 반복`:''}`);e.onclick=()=>{$('dSec').close('ok');section(b)};t.append(e)}
    if(nar)t.onclick=ev=>{if(ev.target.tagName==='BUTTON')return;const r=t.getBoundingClientRect(),px=ev.clientX-r.left;let best=null,bd=1e9;for(const e of t.querySelectorAll('button')){const a=e.offsetLeft,z=a+e.offsetWidth,d=px<a?a-px:px>z?px-z:0;if(d<bd){bd=d;best=e}}if(best&&bd<=24)best.click()};
    row.append(a,t,c);el.append(row)}}
function placeLb(){for(const t of document.querySelectorAll('#lanes>div>div')){let last=-1e9,up=false;for(const l of t.querySelectorAll('.lb')){l.classList.remove('up');const r=l.getBoundingClientRect();if(r.left<last+4&&!up){l.classList.add('up');up=true}else{up=false;last=r.right}}}}
const openSec=()=>{lanes();$('dSec').returnValue='';$('dSec').showModal();placeLb()};
$('secb').onclick=openSec;$('dsM').onclick=()=>$('dSec').close('bars');$('dsX').onclick=()=>$('dSec').close();
$('dSec').onclick=e=>{if(e.target===$('dSec'))$('dSec').close()};
const secEnd=i=>{let j=i+1;while(j<song.bars.length&&!song.bars[j].sec)j++;return j-1};
function section(b){if(editing)setEdit(false);if(pick!==null){setLoop(b.i,Math.max(b.i,Math.min(secEnd(b.i),b.i+b.len-1)));return}if(loop){const p=playing;if(p)stop();loop=null;pos=b.o;paint();jump(pos);if(p)play();return}jump(b.o)}
function setLoop(a,z){pick=null;const p=playing;if(p)stop();loop=[a,z];pos=0;paint();cursor();follow(true);ui();if(p)play()}
function paint(){for(const p of pages)p.sv.textContent='';
  const mk=(t,a,sv,tx)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(tx!=null)e.textContent=tx;sv.append(e);return e};
  song.bars.forEach((b,i)=>{const sv=pages[b.pg]?.sv;if(!sv)return;b=song.bars[i];const r=mk('rect',{x:b.x0,y:b.y0-10,width:b.x1-b.x0,height:b.y1-b.y0+22,'data-b':i},sv);if(loop&&i>=loop[0]&&i<=loop[1]||pick===i)r.classList.add('lp');
    if(editing){const g=[];if(b.time)g.push(b.time.join('/'));if(b.tempo)g.push('♩='+b.tempo);if(b.sr)g.push('반복 시작');if(b.er)g.push('반복 끝'+(b.times?' ×'+b.times:''));if(b.end)g.push(b.end+'번 엔딩');if(b.sec)g.push('['+b.sec+']');if(b.rest>1)g.push(b.rest+'마디 쉼');if(g.length)r.classList.add('fix');mk('text',{class:'tag',x:b.x0+3,y:b.y0-3},sv,[N[i],...g].join(' · '))}
    if(b.sec&&!editing){mk('text',{class:'sec',x:b.x0,y:b.y0-(ao()?12:i?23:39)},sv,b.sec)}});mark()}
function mark(){document.querySelectorAll('.pg .now').forEach(e=>e.classList.remove('now'));const i=seq()[pos];if(song&&i!=null)document.querySelector(`.pg [data-b="${i}"]`)?.classList.add('now')}
function cursor(f=0){const c=$('cur');if(!c)return;const b=song?.bars[seq()[pos]];if(!b||editing||!pages[b.pg]){c.hidden=true;return}const p=pages[b.pg],k=p.el.clientWidth/p.W,nb=song.bars[seq()[pos+1]],end=nb&&nb.pg===b.pg&&nb.line===b.line&&nb.cx>b.cx&&Math.abs(nb.x0-b.x1)<12?nb.cx:b.x1;c.hidden=false;curX=p.el.offsetLeft+(b.cx+(end-b.cx)*Math.min(1,f))*k;c.style.left='0px';c.style.transform=`translate3d(${curX.toFixed(2)}px,0,0)`;c.style.top=p.el.offsetTop+(b.y0-10)*k+'px';c.style.height=(b.y1-b.y0+22)*k+'px'}
let lastLine=null,curX=0;const calm=matchMedia('(prefers-reduced-motion:reduce)');
function follow(force){const b=song?.bars[seq()[pos]];if(!b||editing)return;const p=pages[b.pg];if(!p)return;
  const key=b.pg+':'+b.line,nl=key!==lastLine;lastLine=key;if(nl&&!glide&&performance.now()>=natUntil)lastGlide=-1;
  const k=p.el.clientWidth/p.W,T=q=>pages[q.pg].el.offsetTop+(q.y0-32)*k,B=q=>pages[q.pg].el.offsetTop+(q.y1+14)*k,top=main.scrollTop,H=main.clientHeight,W=main.clientWidth,L=main.scrollLeft,il=insets()[0];
  // 위아래 여유: 화면 높이의 15% (36~140px). 다음 줄이 아래 여유 칸에 닿으면 미리 넘기고, 넘길 때도 현재 줄 위로 여유를 둔다
  const m=Math.min(140,Math.max(36,H*.15)),mx=Math.min(90,Math.max(24,W*.1)),wide=main.scrollWidth>W+4;
  let y=null,x=null;
  if(nl||force){
    // 한 쪽이 다 보이면 쪽 단위로 넘긴다
    if(p.el.clientHeight<=H+6)y=p.el.offsetTop-Math.max(0,(H-p.el.clientHeight)/2);
    else{const nx=song.bars.find(q=>q.line===b.line+1),ok=T(b)>=top-2&&B(nx||b)<=top+H-m;if(!ok||force)y=T(b)-m}
  }
  // 확대해서 옆으로 넘치면: 마디가 오른쪽 여유 칸에 닿거나 왼쪽으로 벗어나면 그 마디가 왼쪽에 오게 넘긴다
  // 앞을 미리 보이게: 다음 마디까지 화면에 다 들어오지 않으면 지금 마디를 왼쪽으로 붙여서 그 뒤를 넓게 보여 준다
  if(wide){const x0=p.el.offsetLeft+b.x0*k,x1=p.el.offsetLeft+b.x1*k,nb=song.bars[seq()[pos+1]],ahead=nb&&nb.pg===b.pg&&nb.line===b.line?p.el.offsetLeft+nb.x1*k:x1;if(force||nl||x0<L+il+4||Math.min(ahead,x0+W-2*mx)>L+W-mx)x=x0-mx-il}
  else if(L)x=0;
  if(y===null&&x===null)return;fx=x;
  if(playing&&!force&&(glide||performance.now()<natUntil))return;
  if(playing&&!force){if(y!==null){const Y=Math.max(0,Math.min(main.scrollHeight-H,y));if(wide){tgtY=Y;cY=top}else nat(L,Y)}cX=L;return}
  main.scrollTo({top:y===null?top:Math.max(0,y),left:x===null?L:Math.max(0,x),behavior:calm.matches||force||(x!==null&&(x<L-4||x-L>W*.8))?'auto':'smooth'})}
// 커서는 마디 끝에서 다음 마디 첫 박 자리까지 이어서 움직여, 마디가 바뀔 때 툭 튀지 않는다
// 재생 중 화면 이동: 마디마다 툭툭 넘기지 않고, 커서를 화면 왼쪽 35% 지점에 두고 계속 부드럽게 따라간다(앞쪽 65%가 미리 보임).
// 줄이 바뀌어 크게 움직일 때도 순간이동 대신 짧게 미끄러지듯 이동한다.
let fx=null,tgtX=null,tgtY=null,cX=0,cY=0,chT=0;
// 미리 출발: 줄의 마지막 마디가 끝나기 조금 전에, 다음 줄 첫 자리로 빠르게(거리와 상관없이 짧은 시간에) 옮겨 간다
// 위아래·줄 바꿈 이동은 브라우저 내장 부드러운 스크롤에 맡긴다(앱 작업과 따로 돌아서 바빠도 끊기지 않는다). 그동안은 앱이 스크롤을 건드리지 않는다
let natUntil=0;const nat=(x,y)=>{main.scrollTo({left:Math.max(0,x),top:Math.max(0,y),behavior:calm.matches?'auto':'smooth'});natUntil=calm.matches?0:performance.now()+700;cX=x;cY=y;tgtY=null};
main.addEventListener('scrollend',()=>{natUntil=0});
let glide=null,lastGlide=-1;const GL_LEAD=140,GL_LEAD_W=170,GL_MS=300,easeIO=t=>t<.5?2*t*t:1-2*(1-t)*(1-t);
function nextSpot(nb,W,H){const p=pages[nb.pg];if(!p)return null;const k=p.el.clientWidth/p.W,T=main.scrollTop,m=Math.min(140,Math.max(36,H*.15));
  const x=main.scrollWidth>W+4?Math.max(0,Math.min(main.scrollWidth-W,p.el.offsetLeft+nb.cx*k-W*.35-insets()[0]/2)):main.scrollLeft;
  let y=T;if(p.el.clientHeight<=H+6)y=p.el.offsetTop-Math.max(0,(H-p.el.clientHeight)/2);
  else{const Tn=p.el.offsetTop+(nb.y0-32)*k,nn=song.bars.find(q=>q.pg===nb.pg&&q.line===nb.line+1)||nb,Bn=pages[nn.pg].el.offsetTop+(nn.y1+14)*k;if(!(Tn>=T-2&&Bn<=T+H-m))y=Tn-m}
  return{x,y:Math.max(0,Math.min(main.scrollHeight-H,y))}}
function chase(rem){if(!playing)return;const now=performance.now(),dt=now-chT>200?16:now-chT;chT=now;
  const W=main.clientWidth,H=main.clientHeight,wide=main.scrollWidth>W+4,c=$('cur');
  if(now<natUntil)return;
  // 확대해서 옆으로 넘칠 때는 앱이 위아래·좌우를 한 번에 계산해서 움직인다(좌우 따라가기와 함께 움직여야 자연스럽다)
  if(glide){const e=easeIO(Math.min(1,(now-glide.t0)/glide.ms));cX=glide.x0+(glide.x1-glide.x0)*e;cY=glide.y0+(glide.y1-glide.y0)*e;main.scrollTo(cX,cY);if(e<1)return;glide=null;tgtY=null;tgtX=cX;return}
  if(rem!=null&&rem<=(wide?GL_LEAD_W:GL_LEAD)&&!calm.matches){const b=song.bars[seq()[pos]],nb=song.bars[seq()[pos+1]];
    if(b&&nb&&(nb.pg!==b.pg||nb.line!==b.line)&&lastGlide!==pos){const t=nextSpot(nb,W,H);
      if(t&&(Math.abs(t.x-main.scrollLeft)>4||Math.abs(t.y-main.scrollTop)>4)){if(wide)glide={from:pos,t0:now,ms:GL_MS,x0:main.scrollLeft,y0:main.scrollTop,x1:t.x,y1:t.y};else nat(t.x,t.y);lastGlide=pos;return}}}
  if(wide&&c&&!c.hidden)tgtX=Math.max(0,Math.min(main.scrollWidth-W,curX-W*.35-insets()[0]/2));else if(!wide)tgtX=null;
  if(tgtX===null&&tgtY===null)return;
  const L=main.scrollLeft,T=main.scrollTop;if(Math.abs(cX-L)>3)cX=L;if(Math.abs(cY-T)>3)cY=T;
  const ease=(cur,t,ms)=>{if(calm.matches)return t;const d=t-cur;return Math.abs(d)<.5?t:cur+d*(1-Math.exp(-dt/ms))};
  if(tgtX!==null)cX=ease(cX,tgtX,tgtX<cX-W*.5?60:120);
  if(tgtY!==null){cY=ease(cY,tgtY,170);if(cY===tgtY)tgtY=null}
  main.scrollTo(cX,cY)}

// ---- 메트로놈: 오디오 시계로 미리 예약 ----
let ac=null,bus=null,timer=0,raf=0,playing=false,nx=null,vis=[],lock=null;
const soloBar=()=>({time:[4,4],tempo:solo});
const inf=o=>{if(!song)return soloBar();const i=seq()[o];return{...C[i],tempo:C[i].tempo*ratio(),rest:song.bars[i].rest||1}};
// 클릭 소리: 박마다 오실레이터를 만드는 대신, 소리 종류별로 짧은 소리를 미리 만들어 두고 정확한 시각에 튼다.
// 세기는 예전 '삑' 소리와 같은 크기로 맞춘다(lv 0: 잘게 나눈 박, 1: 박, 2: 첫 박).
let tone=store.get('tone','wood'),cbuf=null;
function mkClicks(){if(cbuf&&cbuf.ac===ac&&cbuf.tone===tone)return cbuf.b;const sr=ac.sampleRate,N=Math.round(.12*sr),W=Math.round(.03*sr),P=Math.PI*2,k44=sr/44100;
  const gen=(kind,lv)=>{const a=new Float32Array(N);let seed=7+lv,prev=0;const rnd=()=>{seed=seed*16807%2147483647;return seed/1073741823.5-1};
    for(let i=0;i<N;i++){const t=i/sr;let y=0;
      if(kind==='beep'){const f=[900,1250,1900][lv],g=[.22,.5,.9][lv],d=lv===2?.07:.045;y=t>.08?0:(Math.sin(P*f*t)>=0?1:-1)*g*Math.exp(Math.log(.001/g)*Math.min(t/d,1))}
      else if(kind==='wood'){const[f1,f2]=[[950,2100],[1100,2450],[1500,3300]][lv],n=40*k44;y=Math.sin(P*f1*t)*Math.exp(-t/.022)+.45*Math.sin(P*f2*t)*Math.exp(-t/.012);if(i<n)y+=rnd()*(1-i/n)*.6;y*=Math.min(1,t/.0005)}
      else if(kind==='rim'){const z=rnd(),hp=z-prev;prev=z;y=hp*Math.exp(-t/.006)*.5+Math.sin(P*[300,330,420][lv]*t)*Math.exp(-t/.018)+.5*Math.sin(P*[1150,1300,1700][lv]*t)*Math.exp(-t/.009)}
      else{const f=[2300,2700,3600][lv],n=12*k44;y=Math.sin(P*f*t)*Math.exp(-t/.014);if(i<n)y+=(i%2?-1:1)*(1-i/n)}
      a[i]=y}return a};
  const rms=a=>{let s=0;for(let i=0;i<W;i++)s+=a[i]*a[i];return Math.sqrt(s/W)};
  const b=[0,1,2].map(lv=>{const ref=rms(gen('beep',lv)),a=gen(tone,lv);let pk=0;for(const v of a)pk=Math.max(pk,Math.abs(v));const k=tone==='beep'?1:Math.min(ref/(rms(a)||1),.95/(pk||1));for(let i=0;i<N;i++)a[i]*=k;const B=ac.createBuffer(1,N,sr);B.getChannelData(0).set(a);return B});
  cbuf={ac,tone,b};return b}
function click(t,lv,out=bus){const s=ac.createBufferSource();s.buffer=mkClicks()[lv];s.connect(out);s.start(t)}
function sched(){const ahead=document.hidden?1.6:A?.3:.14;while(nx&&nx.t<ac.currentTime+ahead){
    const q=inf(nx.o),[n,d]=q.time,bt=60/q.tempo*4/d/(song?rate:1),sub=d===8?1:clickSub,tot=n*(nx.c?1:(q.rest||1))*sub,dur=bt/sub,beat=nx.k/sub,whole=nx.k%sub===0,bi=beat%n;
    if(A&&!nx.c&&(nx.sync||A.dirty)){A.dirty=false;nx.sync=false;audioAt(nx.t,nx.o,beat*bt*rate)}
    if(nx.c||clickOn)click(nx.t,whole?(bi===0?2:(d===8&&n%3===0&&n>3?(bi%3===0?1:0):1)):0);
    vis.push({t:nx.t,o:nx.o,c:nx.c,beat,len:tot/sub,dur:1/sub,sec:dur,n});
    nx.t+=dur;nx.k++;
    if(nx.k>=tot){nx.k=0;if(nx.c)nx.c=0;else if(song){if(nx.o+1<seq().length)nx.o++;else if(loop){nx.o=0;nx.sync=true}else{vis.push({t:nx.t,end:1});nx=null}}}}}
function frame(){if(!playing)return;const now=ac.currentTime-(ac.outputLatency||0);let v=null;while(vis.length>1&&vis[1].t<=now)vis.shift();v=vis[0];
  if(v&&v.t<=now){if(v.end){stop();pos=0;mark();cursor();follow(true);ui();return}
    if(v.o!==pos){pos=v.o;mark();follow();ui()}
    const b=v.beat+Math.min(1,(now-v.t)/v.sec)*v.dur;lamp(Math.floor(v.beat)%v.n,v.n,v.c);if(song){const f=v.c?0:b/v.len;cursor(f);bar(f);chase(v.c?null:(v.len-b)*v.sec/v.dur*1000)}}
  raf=requestAnimationFrame(frame)}
let lampKey='';function lamp(i,n,c){const k=i+'/'+n+(c||'');if(k===lampKey)return;lampKey=k;const el=$('beats');if(el.children.length!==n)el.innerHTML=Array.from({length:n},(_,j)=>`<i${j?'':' class="s"'}></i>`).join('');[...el.children].forEach((e,j)=>e.classList.toggle('on',c?j<=i:j===i))}
// 아이폰은 무음 모드에서 웹 오디오를 끈다. 음악 재생으로 알려서 무음이어도 들리게 한다
let hushEl=null,quiet=0;
const IOS=/iP(hone|ad|od)/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1;
// 소리 없는 음악 파일을 같이 틀어 두면 무음 스위치의 영향을 받지 않는다. 누르는 순간에 바로 틀어야 한다
function loud(v){clearTimeout(quiet);if(!v){quiet=setTimeout(()=>{hushEl?.pause();try{if(navigator.audioSession)navigator.audioSession.type='auto'}catch{}},4000);return}
  try{if(navigator.audioSession)navigator.audioSession.type='playback'}catch{}
  if(!IOS)return;
  if(!hushEl){const R=44100,n=R*10*2,d=new DataView(new ArrayBuffer(44+n)),w=(o,t)=>[...t].forEach((c,i)=>d.setUint8(o+i,c.charCodeAt(0)));w(0,'RIFF');d.setUint32(4,36+n,true);w(8,'WAVEfmt ');d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,R,true);d.setUint32(28,R*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);w(36,'data');d.setUint32(40,n,true);
    hushEl=document.createElement('audio');hushEl.src=URL.createObjectURL(new Blob([d.buffer],{type:'audio/wav'}));hushEl.loop=true;hushEl.preload='auto';hushEl.setAttribute('playsinline','');hushEl.setAttribute('x-webkit-airplay','deny');hushEl.disableRemotePlayback=true;document.body.append(hushEl)}
  if(hushEl.paused)hushEl.play().catch(e=>console.warn('무음 해제 실패',e?.name))}
function sound(){if(ac)return;ac=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'interactive'});const me=ac;ac.onstatechange=()=>{if(me!==ac||!playing||ac.state==='running')return;me.resume().catch(()=>{});setTimeout(()=>{if(me===ac&&playing&&me.state!=='running')stop()},900)}}
// 전화나 다른 앱 때문에 멈춘 오디오는 새로 만든다
function resetSound(){try{ac?.close()}catch{}ac=null;bus=null;abus=null;src=null;st=null;stFor=null}
async function play(noCount){if(song&&!song.bars.length){toast('먼저 마디를 표시해 주세요.');return}if(editing)setEdit(false);
  loud(true);if(ac&&ac.state!=='running'&&ac.state!=='suspended')resetSound();const reused=!!ac;sound();
  const on=async(chk)=>{try{await Promise.race([ac.resume(),new Promise(r=>setTimeout(r,700))])}catch{}if(ac.state!=='running')return false;if(!chk)return true;const t=ac.currentTime;await new Promise(r=>setTimeout(r,90));return ac.currentTime>t};
  // 안 켜지면 오디오를 새로 만들어 한 번 더 시도한다
  if(!await on(reused)){resetSound();sound();if(!await on()){resetSound();loud(false);toast('소리를 켜지 못했어요. 재생을 한 번 더 눌러 주세요.',6000);return}}
  bus=ac.createGain();bus.gain.value=$('vol').value**2;bus.connect(ac.destination);vis=[];lastLine=null;if(pos>=seq().length)pos=0;
  if(A)await ready();if(playing||!ac)return;nx={sync:true,o:song?pos:0,k:0,t:ac.currentTime+(A?.35:.12),c:noCount!==true&&$('ci').getAttribute('aria-pressed')==='true'&&song?1:0};
  // 정지한 그 순간부터 이어서: 음원은 멈춘 위치에서 바로, 클릭은 다음 박부터
  if(song&&resume&&resume.o===pos&&resume.s===seq()){const r=resume,q=inf(r.o),[n,d]=q.time,bt=60/q.tempo*4/d/rate,sub=d===8?1:clickSub,dur=bt/sub,tot=n*(q.rest||1)*sub,kp=r.beat*sub,kc=Math.min(tot,Math.ceil(kp-1e-6)),t0=nx.t;
    nx={sync:false,o:r.o,k:kc,t:t0+(kc-kp)*dur,c:0};
    if(kc>=tot){nx.k=0;nx.sync=true;if(r.o+1<seq().length)nx.o=r.o+1;else if(loop)nx.o=0;else nx=null}
    vis.push({t:t0,o:r.o,c:0,beat:r.beat,len:tot/sub,dur:(kc-kp)/sub,sec:(kc-kp)*dur,n});if(!nx)vis.push({t:t0+(kc-kp)*dur,end:1});
    if(A)audioAt(t0,r.o,r.beat*bt*rate)}
  resume=null;playing=true;sched();timer=setInterval(sched,25);raf=requestAnimationFrame(frame);follow();ui();
  try{lock=await navigator.wakeLock?.request('screen')}catch{}}
function stop(){if(!playing)return;natUntil=0;glide=null;
  resume=null;if(song&&ac&&vis.length){const now=ac.currentTime-(ac.outputLatency||0);let v=vis[0];for(const w of vis)if(w.t<=now)v=w;if(v&&!v.end&&!v.c&&v.t<=now){const b=v.beat+Math.min(1,(now-v.t)/v.sec)*v.dur;if(b>.05&&b<v.len-.02)resume={o:v.o,beat:b,len:v.len,s:seq()}}}
  playing=false;glide=null;lastGlide=-1;clearInterval(timer);cancelAnimationFrame(raf);bus?.disconnect();nx=null;vis=[];hush();loud(false);lamp(-1,$('beats').children.length||4);lock?.release?.().catch(()=>{});lock=null;ui();if(song){mark();cursor(resume&&resume.o===pos?resume.beat/resume.len:0)}}
const jump=(o,noCount)=>{const p=playing;if(p)stop();resume=null;pos=Math.max(0,Math.min(o,seq().length-1));mark();cursor();follow(true);ui();if(p)play(noCount)};
document.addEventListener('visibilitychange',()=>{if(playing)sched();if(!document.hidden)wake()});
// 다른 앱에 다녀오면 아이폰은 오디오를 '중단' 상태로 두거나, '켜짐'이라면서 시계가 멈춰 있기도 하다 → 재생 중이 아니면 돌아온 순간 버리고, 재생을 누르면 새로 만든다
function wake(){if(!ac)return;if(playing&&ac.state==='running'){const me=ac,t=me.currentTime;setTimeout(()=>{if(me===ac&&playing&&me.currentTime<=t){stop();resetSound()}},150);return}if(playing)stop();resetSound()}
addEventListener('pageshow',e=>{if(e.persisted)wake()});

// ---- 음원: 악보 시간에 첫 박 위치를 더해 같은 시계로 재생 ----
let A=null,src=null,st=null,stFor=null,abus=null,loadNo=0;
const ratio=()=>A&&song?A.m.bpm/song.tempo:1;
function dropAudio(){loadNo++;hush();A=null;st=null;stFor=null;$('apanel').hidden=true}
async function useAudio(m){if(m&&A&&A.m===m)return;dropAudio();if(!m)return;const my=loadNo;sound();
  try{const b=await ac.decodeAudioData(m.bytes.slice(0));if(my===loadNo)A={m,buf:b,dirty:false}}catch(e){console.error(e);toast('음원을 열지 못했어요. MP3, M4A, WAV 파일인지 확인해 주세요.',6000);throw e}}
async function ready(){if(!abus){abus=ac.createGain();abus.connect(ac.destination)}abus.gain.value=$('avol').value**2;
  if((rate!==1||A.m.semi)&&stFor!==A){const a=A;try{const n=await SignalsmithStretch(ac,{numberOfInputs:1,numberOfOutputs:1,outputChannelCount:[2]});const L=a.buf.getChannelData(0),R=a.buf.numberOfChannels>1?a.buf.getChannelData(1):L;await n.addBuffers([L.slice(),R.slice()]);if(a!==A)return;st?.disconnect();n.connect(abus);st=n}catch(e){console.error(e);st=null;toast('이 브라우저에서는 배속할 때 음원의 높이도 함께 바뀌어요.',6000)}stFor=a}}
function audioAt(t,o,extra){let s=null;if(loop){const r=loopRange();if(r)s=cum[r[0]+o]}else s=cum[o];
  const at=s==null?null:A.m.off+(s)/ratio()+extra,useSt=st&&stFor===A&&(rate!==1||A.m.semi);
  if(src){try{src.stop(t)}catch{}src=null}if(st)st.schedule(useSt&&at!=null?{output:t,active:true,input:at,rate,semitones:A.m.semi||0}:{output:t,active:false});
  if(at==null||at>=A.buf.duration||useSt)return;src=ac.createBufferSource();src.buffer=A.buf;src.playbackRate.value=rate;src.connect(abus);src.start(at<0?t-at/rate:t,Math.max(0,at))}
function hush(){if(src){try{src.stop()}catch{}src=null}if(st&&ac)st.schedule({output:ac.currentTime,active:false})}
function marks(){const r=[];let last='';ord.forEach((i,o)=>{const D=(cum[o+1]??total)-cum[o],c=song.bars[i].ch||[],L=c.length?c:last?[last]:[];L.forEach((x,j)=>r.push({t:cum[o]+j*D/L.length,d:D/L.length,c:x}));last=L[L.length-1]||last});return r}
const breathe=()=>new Promise(r=>setTimeout(r,40));
async function pcm(){const b=A.buf,oc=new OfflineAudioContext(1,Math.ceil(b.duration*22050),22050),n=oc.createBufferSource();n.buffer=b;n.connect(oc.destination);n.start();return(await oc.startRendering()).getChannelData(0)}
async function feats(){if(!A.F){busy('음원을 분석하는 중');await breathe();const x=await pcm();await breathe();A.F=Align.features(x,22050)}return A.F}
// 음원만: 템포와 첫 박으로 마디를 깔고 송폼을 나눈다
function barsFor(old){const F=A.F,n=+$('abar').value,d=n*60/A.m.bpm,k=Math.max(1,Math.ceil((F.last-A.m.off)/d-.15)),a=Array.from({length:k},(_,i)=>{const b={ch:[]},t=old?.[i]?.time;if(t)b.time=t;return b});if(n!==4)a[0].time=[n,4];else if(a[0].time?.join()==='3,4')delete a[0].time;song.tempo=A.m.bpm;song.custom=null;lay(a);song.bars=a}
function formAudio(){const c=E.carry(song.bars,song.tempo),ts=[A.m.off];song.bars.forEach((b,i)=>ts.push(ts[i]+c[i].time[0]*240/c[i].time[1]/c[i].tempo));for(const b of song.bars)delete b.sec;for(const x of Align.sections(A.F,ts))if(song.bars[x.s])song.bars[x.s].sec=String.fromCharCode(65+x.g%26)}
async function relay(old){stop();await feats();busy('마디와 송폼을 나누는 중');await breathe();barsFor(old);formAudio();loop=null;pos=0;undo=[];await build();refresh();await painted();busy(null);save()}
function hear(){const T=Align.tempo(A.F),w=[];A.m.bpm=T.bpm;A.m.off=T.off;if(T.strength<3)w.push('박을 뚜렷하게 찾지 못했어요. 템포를 직접 적어 주세요');if(T.drift>.04)w.push('연주 템포가 조금씩 흔들려서 중간에 어긋날 수 있어요');A.m.note=w.join('. ')}
async function openSong(f){stop();busy('음원을 여는 중');const was=song;try{const m={name:f.name,bytes:await f.arrayBuffer(),off:0,bpm:100,semi:0};await useAudio(m);await feats();busy('템포와 첫 박을 찾는 중');await breathe();hear();$('abar').value='4';
    const s={id:ao()?was.id:crypto.randomUUID?.()||String(Date.now()),title:f.name.replace(/\.[^.]+$/,''),bytes:null,audio:m,opened:Date.now(),bars:[],tempo:m.bpm,custom:null,rate:1,fv:2};song=s;barsFor();formAudio();await show(s);panel(true);
    toast(m.note||`♩=${m.bpm}, ${s.bars.length}마디로 나눴어요. 클릭이 두 배로 빠르거나 느리면 ×2, ÷2를 눌러 주세요.`,7000)
  }catch(e){console.error(e);busy(null);if(!A)home();toast('음원을 열지 못했어요. MP3, M4A, WAV 파일인지 확인해 주세요.',6000)}}
async function findStart(){busy('음원에서 템포와 첫 박을 찾는 중');await breathe();const b=A.buf,x=await pcm();await breathe();
  const R=Align.align(x,22050,song.tempo,marks());Object.assign(A.m,{off:R.off,bpm:R.bpm});const len=total/ratio()+R.off-b.duration,w=[];if(R.strength<3)w.push('박을 뚜렷하게 찾지 못했어요');if(R.drift>.04)w.push('연주 템포가 조금씩 흔들려서 중간에 어긋날 수 있어요');if(Math.abs(len)>8)w.push(`악보와 음원 길이가 ${Math.round(Math.abs(len))}초 차이 나요. 연주 순서나 다른 버전인지 확인해 주세요`);A.m.note=w.join('. ');busy(null);return R}
async function openAudio(f){stop();busy('음원을 여는 중');try{const m={name:f.name,bytes:await f.arrayBuffer(),off:0,bpm:song.tempo,semi:0};await useAudio(m);song.audio=m;await findStart();panel(true);toast(A.m.note||`첫 박 ${m.off.toFixed(2)}초, ♩=${m.bpm}로 맞췄어요. 재생해서 확인해 보세요.`,A.m.note?8000:5000);save()}catch(e){console.error(e);song.audio=A?.m}busy(null);ui()}
function panel(v){$('apanel').hidden=!v||!A;$('aud').setAttribute('aria-pressed',!$('apanel').hidden);if(A){$('aname').textContent=A.m.name+(!ao()&&Math.abs(A.m.bpm-song.tempo)>=.05?` · 악보는 ♩=${dec(song.tempo)}, 이 음원은 ♩=${dec(A.m.bpm)}라서 음원 템포에 맞춰 재생해요`:'')+(A.m.note?' · '+A.m.note:'');$('aoff').value=A.m.off.toFixed(2);$('abpm').value=A.m.bpm;$('key').value=A.m.semi||0;if(ao())$('abar').value=song.bars[0]?.time?.[0]===3?'3':'4'}}
let av;const tune=()=>{panel(true);ui();if(playing)A.dirty=true;clearTimeout(av);av=setTimeout(save,500)};
$('key').innerHTML=Array.from({length:13},(_,i)=>6-i).map(v=>`<option value="${v}">${v?(v>0?'+':'−')+Math.abs(v)+' 반음':'원래 키'}</option>`).join('');
$('aud').onclick=()=>A?panel($('apanel').hidden):$('afile').click();$('rxGo').onclick=()=>$('add').click();$('aclose').onclick=()=>panel(false);$('anew').onclick=()=>$('afile').click();$('afile').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)song&&!ao()?openAudio(f):openSong(f)};
$('addpdf').onclick=()=>$('file').click();
const bpmTo=async v=>{await feats();A.m.bpm=Math.round(v*100)/100;A.m.off=Align.down(A.F,A.m.bpm,A.m.off,+$('abar').value).off;await relay();panel(true)};
for(const[i,k]of[['x2',2],['d2',.5]])$(i).onclick=()=>{const v=A.m.bpm*k;if(v<30||v>300){toast('템포는 30에서 300 사이여야 해요.');return}bpmTo(v)};$('abar').onchange=()=>bpmTo(A.m.bpm);
$('adel').onclick=()=>{stop();dropAudio();delete song.audio;$('aud').setAttribute('aria-pressed',false);save();ui();toast('음원을 뺐어요. 기기에 있는 원본 파일은 그대로예요.')};
$('afind').onclick=async()=>{stop();if(ao()){await feats();hear();await relay()}else await findStart();panel(true);toast(A.m.note||`첫 박 ${A.m.off.toFixed(2)}초로 맞췄어요.`);save();ui()};
document.querySelectorAll('[data-off]').forEach(b=>b.onclick=()=>{const[u,k]=b.dataset.off.split(':');A.m.off=Math.round((A.m.off+k*(u==='beat'?60/A.m.bpm:.01))*1000)/1000;if(ao()){if(u==='beat'){relay(song.bars).then(()=>panel(true));return}for(const p of pages){p.w=0;if(p.vis)draw(p)}}tune()});
$('aoff').onchange=e=>{const v=parseFloat(e.target.value);if(isFinite(v)){A.m.off=Math.max(-60,Math.min(A.buf.duration-2,v));if(ao()){relay(song.bars).then(()=>panel(true));return}}tune()};$('abpm').onchange=e=>{const v=parseFloat(e.target.value);if(v>=30&&v<=300){A.m.bpm=v;if(ao()){relay().then(()=>panel(true));return}}tune()};
$('key').onchange=async e=>{A.m.semi=+e.target.value;if(playing)await ready();tune()};$('avol').value=store.get('avol',.9);$('avol').oninput=e=>{store.set('avol',+e.target.value);if(abus)abus.gain.value=e.target.value**2};

// ---- 화면 상태 ----
const mmss=s=>`${s/60|0}:${String(Math.floor(s%60)).padStart(2,'0')}`;
// 재생바: 끄는 동안은 마디 번호만 보여 주고, 놓으면 그 마디부터 이어 간다
let pre=[0],drag=false;
const bar=f=>{if(drag||pre.length<=pos+1)return;const t=pre[pos]+(pre[pos+1]-pre[pos])*Math.min(1,f);$('seek').value=t;$('tc').textContent=mmss(t)};
const barAt=t=>{let o=0;while(o<pre.length-2&&pre[o+1]<=t+.001)o++;return o};
$('seek').oninput=e=>{drag=true;const t=+e.target.value,o=barAt(t);$('tc').textContent=mmss(pre[o]);$('bub').hidden=false;const g=named()&&segs.find(g=>o>=g.o&&o<g.e);$('bub').textContent=(g?g.name+' · ':'')+N[seq()[o]]+'마디';$('bub').style.left=`calc(12px + (100% - 24px) * ${t/(+e.target.max||1)})`};
$('seek').onchange=e=>{drag=false;$('bub').hidden=true;jump(barAt(+e.target.value),true)};
$('seek').onkeydown=e=>{const d={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key];if(d){e.preventDefault();jump(pos+d,true)}};
const dec=v=>String(Math.round(v*10)/10);
function ui(){$('play').innerHTML=playing?PA:PL;$('play').setAttribute('aria-label',playing?'멈춤':'재생');
  const q=song&&!seq().length?{tempo:song.tempo,time:[4,4]}:inf(Math.min(pos,Math.max(0,seq().length-1))),sl=$('sl');
  base=q.tempo;if(song){const v=Math.round(base*rate);sl.min=Math.ceil(base*.4);sl.max=Math.floor(base*1.3);sl.value=v;$('bpm').textContent=rate===1?dec(base):v;$('orig').textContent='원템포 '+dec(base);$('orig').disabled=rate===1}else{sl.min=40;sl.max=240;sl.value=solo;$('bpm').textContent=solo}$('orig').hidden=!song;
  for(const i of['loop','rew','clk'])$(i).hidden=!song;$('loop').setAttribute('aria-pressed',!!loop||pick!==null);$('pickbar').hidden=pick===null||!song;$('pkT').textContent=pick===-1?'악보에서 첫 마디를 누르세요':'끝 마디를 누르세요';$('pkS').hidden=!named();$('lpt').textContent=loop?`${N[loop[0]]}-${N[loop[1]]} 반복 해제`:'구간 반복';
  if(!playing)lampKey='',lamp(-1,q.time[0]);
  $('aud').textContent=A?'음원':'음원 넣기';$('avl').hidden=!A;
  const s=seq(),P=$('pos');P.textContent='';$('seekr').hidden=!song||!s.length;if(song&&s.length){pre=[0];s.forEach((i,k)=>{const c=C[i];pre.push(pre[k]+c.time[0]*(song.bars[i].rest||1)*240/c.time[1]/c.tempo/ratio()/rate)});$('seek').max=pre[s.length];$('tt').textContent=mmss(Math.round(pre[s.length]));if(!playing)bar(0);segbar();heat();
    const b=document.createElement('b');b.textContent=N[s[pos]];const nxt=s[pos+1],far=nxt!=null&&nxt!==s[pos]+1&&!loop;P.append(b,' 마디');if(far)P.append(document.createElement('br'),`다음은 ${N[nxt]}마디로`)}}

// ---- 수정 ----
const HINT={bar:'마디를 눌러 박자, 템포, 반복을 고칩니다.',split:'마디 안을 누르면 나누고, 마디선 가까이를 누르면 앞뒤 마디를 합칩니다.',add:'악보 한 줄을 왼쪽 위에서 오른쪽 아래로 끌면 마디 수만큼 고르게 나눕니다.',del:'지울 줄을 누르세요.'};
function setTool(t){tool=t;main.dataset.t=t;document.querySelectorAll('[data-tool]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.tool===t));$('hint').textContent=ao()?'마디를 눌러 박자와 구간 이름을 고칩니다.':HINT[t];$('cntl').hidden=t!=='add'}
function setEdit(v){if(v)stop();editing=v;pick=null;main.classList.toggle('ed',v);$('tools').hidden=!v;$('edit').setAttribute('aria-pressed',v);$('edit').textContent=v?'수정 끝':'수정';setTool('bar');if(song&&pages.length){paint();cursor();ui()}}
const keep=()=>{undo.push(JSON.stringify([song.bars,song.custom]));if(undo.length>50)undo.shift()};
function tidy(){const B=song.bars;B.sort((a,b)=>a.pg-b.pg||(Math.abs(a.y0-b.y0)<4?a.x0-b.x0:a.y0-b.y0));let l=-1,p=null;for(const b of B){if(!p||p.pg!==b.pg||Math.abs(p.y0-b.y0)>=4)l++;b.line=l;p=b}loop=null;song.warn=[];refresh();save()}
function tap(i,e){const b=song.bars[i];
  if(!editing){if(pick!==null){if(pick===-1){pick=i;paint();ui()}else setLoop(Math.min(pick,i),Math.max(pick,i));return}
    if(loop&&(i<loop[0]||i>loop[1])){stop();loop=null;paint()}
    const s=seq();let o=-1;s.forEach((v,j)=>{if(v===i&&(o<0||Math.abs(j-pos)<Math.abs(o-pos)))o=j});o<0?toast('연주 순서에 없는 마디예요.'):jump(o);return}
  if(tool==='bar'){barForm(i);return}
  if(tool==='del'){keep();song.bars=song.bars.filter(q=>q.line!==b.line);tidy();return}
  if(tool==='split'){const p=pages[b.pg],x=(e.clientX-p.el.getBoundingClientRect().left)*p.W/p.el.clientWidth,near=Math.min(10,(b.x1-b.x0)/4);const join=(l,r)=>{const L=song.bars[l],R=song.bars[r];if(!L||!R||L.line!==R.line)return;keep();L.x1=R.x1;L.notes=[...(L.notes||[]),...(R.notes||[])];for(const k of['er','times'])if(R[k])L[k]=R[k];song.bars.splice(r,1);tidy()};
    if(x-b.x0<near)join(i-1,i);else if(b.x1-x<near)join(i,i+1);else{keep();const z={pg:b.pg,y0:b.y0,y1:b.y1,x0:x,cx:x+5,x1:b.x1,notes:(b.notes||[]).filter(n=>n.x>=x)};for(const k of['er','times'])if(b[k]){z[k]=b[k];delete b[k]}b.x1=x;b.notes=(b.notes||[]).filter(n=>n.x<x);if(b.cx>x-8)b.cx=b.x0+3;song.bars.splice(i+1,0,z);tidy()}}}
let dg=null;$('pages').addEventListener('pointerdown',e=>{if(!editing||tool!=='add')return;const el=e.target.closest('.pg');if(!el)return;const r=el.getBoundingClientRect(),d=document.createElement('div');d.id='drag';el.append(d);dg={el,r,d,x:e.clientX-r.left,y:e.clientY-r.top};try{$('pages').setPointerCapture(e.pointerId)}catch{}e.preventDefault()});
const box=e=>{const x=Math.max(0,Math.min(dg.r.width,e.clientX-dg.r.left)),y=Math.max(0,Math.min(dg.r.height,e.clientY-dg.r.top));return{l:Math.min(x,dg.x),t:Math.min(y,dg.y),w:Math.abs(x-dg.x),h:Math.abs(y-dg.y)}};
$('pages').addEventListener('pointermove',e=>{if(!dg)return;const b=box(e);Object.assign(dg.d.style,{left:b.l+'px',top:b.t+'px',width:b.w+'px',height:b.h+'px'})});
$('pages').addEventListener('pointercancel',()=>{dg?.d.remove();dg=null});
$('pages').addEventListener('pointerup',e=>{if(!dg)return;const b=box(e),p=pages[dg.el.dataset.i],k=p.W/dg.r.width;dg.d.remove();dg=null;if(b.w<60||b.h<12){toast('한 줄 전체를 넓게 끌어 주세요.');return}const n=Math.max(1,Math.min(16,+$('cnt').value||4));keep();for(let i=0;i<n;i++){const w=b.w*k/n,x=b.l*k+w*i;song.bars.push({pg:p.i,x0:x,x1:x+w,cx:x+5,y0:b.t*k+10,y1:(b.t+b.h)*k-12,notes:[]})}tidy()});
$('pages').addEventListener('click',e=>{const i=e.target.dataset?.b;if(i!=null&&!(editing&&tool==='add'))tap(+i,e)});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
$('undo').onclick=()=>{const u=undo.pop();if(!u){toast('되돌릴 내용이 없어요.');return}[song.bars,song.custom]=JSON.parse(u);loop=null;refresh();save()};
const TS=['','4/4','3/4','2/4','5/4','6/4','7/4','3/8','5/8','6/8','7/8','9/8','12/8','2/2'];$('bT').innerHTML=TS.map(t=>`<option value="${t}">${t||'앞과 같음'}</option>`).join('');
let bi=0;function barForm(i){bi=i;const b=song.bars[i];$('bH').textContent=N[i]+'마디';const t=b.time?b.time.join('/'):'';if(!TS.includes(t)){TS.push(t);$('bT').add(new Option(t,t))}$('bT').value=t;$('bQ').value=b.tempo||'';$('bS').checked=!!b.sr;$('bR').checked=!!b.er;$('bN').value=b.times||'';$('bE').value=b.end||'';$('bM').value=b.rest>1?b.rest:'';$('bC').value=b.sec||'';$('dBar').showModal()}
$('fBar').onsubmit=e=>{e.preventDefault();keep();const b=song.bars[bi],set=(k,v)=>{if(v)b[k]=v;else delete b[k]};set('time',$('bT').value&&$('bT').value.split('/').map(Number));set('tempo',+$('bQ').value);set('sr',$('bS').checked);set('er',$('bR').checked);set('times',$('bR').checked&&+$('bN').value);set('end',+$('bE').value);set('sec',$('bC').value.trim().slice(0,12));set('rest',+$('bM').value>1&&+$('bM').value);$('dBar').close();if(song.custom)toast('직접 적은 연주 순서는 그대로 두었어요. 곡 정보에서 바꿀 수 있어요.');refresh();save()};
$('info').onclick=()=>{stop();$('iT').value=song.title;$('iB').value=song.tempo;$('iO').value=song.bars.length?E.toText(ord,song.bars):'';$('iE').textContent='';
  const w=song.warn||[];$('iS').textContent=(ao()?`음원만 있는 곡이고 ${song.bars.length}마디로 나눴습니다. `:`${song.bars.length}마디, 반복을 펼치면 ${ord.length}마디입니다. `)+(w.length?'인쇄된 번호와 안 맞는 줄: '+w.slice(0,5).map(x=>`${x.line+1}번째 줄(악보 ${x.printed}, 계산 ${x.counted})`).join(', ')+'. 앞줄에 여러 마디 쉼표나 빠진 마디선이 있는지 확인해 주세요.':'');$('dInfo').showModal()};
$('iF').onclick=async()=>{keep();if(ao()){await feats();busy(null);formAudio()}else setForm(song.bars);refresh();save();toast(song.bars.some(b=>b.sec)?'송폼을 다시 나눴어요.':'구간을 나눌 단서를 찾지 못했어요.')};
$('iA').onclick=()=>{$('iO').value=E.toText(E.order(song.bars),song.bars);$('iE').textContent=''};
$('fInfo').onsubmit=e=>{e.preventDefault();try{const t=$('iO').value.trim();if(song.bars.length){const o=E.fromText(t,song.bars);keep();song.custom=JSON.stringify(o)===JSON.stringify(E.order(song.bars))?null:t}}catch(x){$('iE').textContent=x.message;return}
  song.title=$('iT').value.trim()||song.title;const q=+$('iB').value;if(q>=30&&q<=300)song.tempo=q;$('title').textContent=song.title;loop=null;pos=0;$('dInfo').close();refresh();cursor();save()};
document.querySelectorAll('[data-x]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

// ---- 파일 넣기: 이름이 아니라 내용 앞부분을 보고 악보인지 음원인지 가린다 ----
async function kind(f){const b=new Uint8Array(await f.slice(0,1024).arrayBuffer()),t=String.fromCharCode(...b),a=t.slice(0,4);
  if(t.includes('%PDF-'))return'pdf';
  if(t.startsWith('ID3')||['RIFF','OggS','fLaC','FORM'].includes(a)||t.slice(4,8)==='ftyp'&&!/^(hei|mif|avi|msf)/.test(t.slice(8,11))||b[0]===0xFF&&(b[1]&0xE0)===0xE0&&b[1]!==0xFF||b[0]===0x1A&&b[1]===0x45)return'audio';
  return/^audio\//.test(f.type)?'audio':null}
async function addFiles(L){if(!L.length)return;const P=[],M=[],bad=[];for(const f of L){let k=null;try{k=await kind(f)}catch{}(k==='pdf'?P:k==='audio'?M:bad).push(f)}
  const no=(m='')=>bad.length&&toast(`${m}넣을 수 없는 파일이에요: ${bad.map(f=>f.name).slice(0,3).join(', ')}${bad.length>3?` 외 ${bad.length-3}개`:''}. PDF 악보나 음원만 넣을 수 있어요.`,8000);
  if(!P.length&&!M.length){no();return}
  if(song){if(P.length)await openFile(P[0]);if(M.length)await(song&&!ao()?openAudio(M[0]):openSong(M[0]));no();return}
  // 악보 하나와 음원 하나면 한 곡으로, 그보다 많으면 따로따로
  if(P.length+M.length===1||P.length===1&&M.length===1){if(P.length){await openFile(P[0]);if(M.length&&song)await openAudio(M[0])}else await openSong(M[0]);no();return}
  let n=0;for(const f of P){await openFile(f);if(song){n++;await save();home()}}for(const f of M){await openSong(f);if(song){n++;await save();home()}}
  await list();toast(`${n}곡을 따로 넣었어요. 악보와 음원을 한 곡으로 합치려면 하나씩만 골라 주세요.`,7000);no(`${n}곡을 따로 넣었어요. `)}
// ---- 조작 ----
// 폰: 템포 줄은 숫자를 눌러 펼치고, 위쪽 메뉴는 ⋯ 하나로 묶는다
{const F=document.querySelector('footer'),cp=()=>$('bpmc').textContent=$('bpm').textContent;new MutationObserver(cp).observe($('bpm'),{childList:true,characterData:true,subtree:true});cp();
$('bpmc').onclick=()=>{const v=F.classList.toggle('tempo');$('bpmc').setAttribute('aria-expanded',v)};
$('menu').onclick=()=>{const L=$('mList');L.textContent='';$('mTitle').textContent=song?song.title:'';const ao_=document.body.classList.contains('ao');
  for(const id of['aud','addpdf','info','edit','zi','zo']){const t=$(id);if(t.hidden||t.offsetParent||t.classList.contains('au')&&!ao_)continue;const b=document.createElement('button');b.textContent=t.textContent.trim()||t.getAttribute('aria-label');b.onclick=()=>{$('dMenu').close();t.click()};L.append(b)}
  $('dMenu').showModal()};
$('dMenu').onclick=e=>{if(e.target===$('dMenu'))$('dMenu').close()}}
$('org').onclick=()=>{organize=!organize;list()};$('find').oninput=list;
$('more').onclick=()=>{const v=document.querySelector('footer').classList.toggle('open');$('more').setAttribute('aria-pressed',v)};
// 상태 표시줄 색: iOS 홈 화면 앱은 theme-color 값만 바꾸면 다시 읽지 않아서, 태그를 통째로 갈아 끼운다
let tcSaved=null;const themeFs=on=>{const h=document.head;if(on){if(tcSaved)return;tcSaved=[...h.querySelectorAll('meta[name=theme-color]')];tcSaved.forEach(m=>m.remove());const m=document.createElement('meta');m.name='theme-color';m.content='#ffffff';m.id='tcFs';h.append(m)}else{if(!tcSaved)return;document.getElementById('tcFs')?.remove();tcSaved.forEach(m=>h.append(m));tcSaved=null;dispatchEvent(new Event('tcsync'))}};
// 크게 보기: 메뉴와 템포 줄을 접는다. 브라우저가 허락하면 진짜 전체 화면도 함께 쓴다
// 안드로이드 설치 앱이 처음부터 전체 화면(manifest display_override)으로 열렸으면 전체 화면 API를 다시 부르지 않는다 — 크롬의 '전체 화면 종료' 안내가 뜨지 않게
const FSAPP=matchMedia('(display-mode: fullscreen)').matches&&!document.fullscreenElement;
const can=()=>!!document.fullscreenEnabled&&!FSAPP,wide=v=>{if(v){if(editing)setEdit(false);panel(false)}const on=document.body.classList.toggle('fs',v&&!!song);themeFs(on);$('full').classList.toggle('done',on);$('full').setAttribute('aria-label',on?'전체 화면 끝내기':'크게 보기')};
const leave=async()=>{wide(false);if(document.fullscreenElement&&!(AFS&&song))try{await document.exitFullscreen()}catch{}};
$('full').onclick=async()=>{if(document.body.classList.contains('fs')){leave();return}const up=innerHeight>innerWidth;wide(true);if(can()&&!document.fullscreenElement)try{await document.documentElement.requestFullscreen();if(up)await screen.orientation?.lock?.('portrait')}catch{}};
$('exit').onclick=leave;
// 회전 뒤 iOS가 페이지 전체를 밀어 둔 채로 두는 경우가 있어서, 페이지는 늘 맨 위에 고정한다 (스크롤은 악보 영역만)
{const typing=()=>document.activeElement?.matches?.('input,textarea,select,[contenteditable]');const pin=()=>{if((scrollX||scrollY)&&!typing())scrollTo(0,0)};addEventListener('scroll',pin,{passive:true});addEventListener('resize',()=>{pin();setTimeout(pin,350)});addEventListener('orientationchange',()=>{setTimeout(pin,100);setTimeout(pin,500)});visualViewport?.addEventListener('resize',()=>setTimeout(pin,100))}
// 연습 화면 왼쪽 가장자리에서 오른쪽으로 쓸면 곡 목록으로 (아이폰의 뒤로 가기처럼)
{const B=document.body;let on=false,eng=false,sx=0,sy=0,lx=0,lt=0,vx=0;
const ok=()=>!!song&&!B.classList.contains('hm')&&!editing&&!document.querySelector('dialog[open]');
document.addEventListener('touchstart',e=>{if(e.touches.length!==1||!ok())return;const t=e.touches[0];if(t.clientX>24+insets()[0])return;on=true;eng=false;sx=lx=t.clientX;sy=t.clientY;lt=e.timeStamp;vx=0},{passive:true});
document.addEventListener('touchmove',e=>{if(!on)return;const t=e.touches[0],dx=t.clientX-sx,dy=t.clientY-sy;
  if(!eng){if(Math.abs(dy)>12&&Math.abs(dy)>dx){on=false;return}if(dx<10)return;eng=true;B.style.transition='none';B.classList.add('swiping')}
  e.preventDefault();B.style.transform=`translateX(${Math.max(0,dx)}px)`;const dt=e.timeStamp-lt;if(dt>0)vx=(t.clientX-lx)/dt;lx=t.clientX;lt=e.timeStamp},{passive:false});
const end=()=>{if(!on)return;on=false;if(!eng)return;eng=false;const d=lx-sx,go=d>innerWidth/3||(vx>.5&&d>40),rm=matchMedia('(prefers-reduced-motion:reduce)').matches;
  const done=()=>{if(go)home();requestAnimationFrame(()=>{B.style.transition='';B.style.transform='';B.classList.remove('swiping')})};
  if(rm){done();return}B.style.transition='transform .2s ease-out';B.style.transform=go?`translateX(${innerWidth}px)`:'translateX(0)';setTimeout(done,200)};
document.addEventListener('touchend',end);document.addEventListener('touchcancel',end)}
// 두 손가락: 화면 전체 확대(브라우저)는 막고, 악보만 확대·축소한다. 손가락 사이 지점은 제자리에 둔다
{const P=()=>$('pages');let pin=null;const dist=t=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY),mid=t=>[(t[0].clientX+t[1].clientX)/2,(t[0].clientY+t[1].clientY)/2];
for(const ev of['gesturestart','gesturechange','gestureend'])document.addEventListener(ev,e=>e.preventDefault(),{passive:false});
const live=()=>!!song&&!editing&&!P().hidden;
main.addEventListener('touchstart',e=>{if(e.touches.length!==2||!live())return;const r=P().getBoundingClientRect(),[cx,cy]=mid(e.touches);pin={d0:dist(e.touches),z0:zoom,cx,cy,ax:(cx-r.left)/r.width,ay:(cy-r.top)/r.height,k:1};P().style.transformOrigin=`${cx-r.left}px ${cy-r.top}px`;P().style.willChange='transform'},{passive:true});
main.addEventListener('touchmove',e=>{if(!pin)return;if(e.touches.length<2)return;e.preventDefault();const z=Math.max(.5,Math.min(ZMAX,pin.z0*dist(e.touches)/pin.d0));pin.k=z/pin.z0;P().style.transform=`scale(${pin.k})`},{passive:false});
const done=()=>{if(!pin)return;const p=pin;pin=null;const el=P();el.style.transform='';el.style.transformOrigin='';el.style.willChange='';
  const z=Math.round(Math.max(.5,Math.min(ZMAX,p.z0*p.k))*20)/20;if(z===zoom)return;zoom=z;store.set('zoom',zoom);size();
  const r=el.getBoundingClientRect();main.scrollLeft+=r.left+p.ax*r.width-p.cx;main.scrollTop+=r.top+p.ay*r.height-p.cy};
main.addEventListener('touchend',e=>{if(e.touches.length<2)done()});main.addEventListener('touchcancel',done)}
// 안드로이드 뒤로 가기: 창 → 전체화면 → 곡 목록 순서로 닫고, 앱은 끄지 않는다
addEventListener('popstate',()=>{if(skipPop){skipPop=false;return}const d=document.querySelector('dialog[open]');if(d&&song){d.close();history.pushState({song:1},'');return}if(song&&document.body.classList.contains('fs')){leave();history.pushState({song:1},'');return}if(song)home()});
// 안드로이드 상태 표시줄 색: 라이트/다크 두 줄 대신 지금 모드의 색 한 줄로 (iOS는 그대로)
if(ANDROID){const dk=matchMedia('(prefers-color-scheme: dark)'),sync=()=>{if(tcSaved)return;const h=document.head;h.querySelectorAll('meta[name=theme-color]').forEach(m=>m.remove());const m=document.createElement('meta');m.name='theme-color';m.content=dk.matches?'#0f1a2b':'#eaf4f0';h.append(m)};sync();dk.addEventListener('change',sync);addEventListener('tcsync',sync);addEventListener('fullscreenchange',()=>setTimeout(sync,0))}
// 휴대폰 세로 화면에서는 전체화면을 쓰지 않는다: 그 화면이 되면 바로 원래대로
{const ph=matchMedia('(max-width:600px) and (orientation:portrait)');ph.addEventListener('change',e=>{if(e.matches&&(document.body.classList.contains('fs')||document.fullscreenElement))leave()})}document.addEventListener('fullscreenchange',()=>{const f=!!document.fullscreenElement;if(!f)wide(false);});
$('add').onclick=()=>$('both').click();$('both').onchange=e=>{const L=[...e.target.files];e.target.value='';addFiles(L)};$('file').onchange=e=>{const f=e.target.files[0];e.target.value='';if(f)openFile(f)};
main.addEventListener('dragover',e=>e.preventDefault());main.addEventListener('drop',e=>{e.preventDefault();addFiles([...e.dataTransfer.files])});
$('home').onclick=()=>setTimeout(home,140);{let pb=null,pt=0;const off=()=>{if(!pb)return;const b=pb;pb=null;setTimeout(()=>b.classList.remove('pr'),Math.max(0,120-(Date.now()-pt)))};document.addEventListener('pointerdown',e=>{const b=e.target.closest('header button,.fab');if(!b)return;pb=b;pt=Date.now();b.classList.add('pr')},true);document.addEventListener('pointerup',off,true);document.addEventListener('pointercancel',off,true)}$('play').onclick=()=>playing?stop():play(false);$('rew').onclick=()=>jump(0);$('edit').onclick=()=>setEdit(!editing);
const spd=v=>{if(song){const o=rate;rate=v===Math.round(base)?1:Math.max(.4,Math.min(1.3,v/base));if(A&&playing&&o!==rate){if(stFor===A||rate===1)A.dirty=true;else ready().then(()=>{if(A)A.dirty=true})}}else{solo=Math.max(40,Math.min(240,v));store.set('solo',solo)}ui()};let sv;
$('orig').onclick=()=>{spd(Math.round(base));save()};
$('sl').oninput=e=>{spd(+e.target.value);clearTimeout(sv);sv=setTimeout(save,600)};$('dn').onclick=()=>{spd(+$('sl').value-1);save()};$('up').onclick=()=>{spd(+$('sl').value+1);save()};
$('loop').onclick=()=>{if(loop){const i=seq()[pos],p=playing;if(p)stop();loop=null;pos=Math.max(0,ord.indexOf(i));paint();ui();if(p)play()}else{if(editing)setEdit(false);pick=pick===null?-1:null;paint();ui()}};
$('pkS').onclick=openSec;$('pkX').onclick=()=>{pick=null;paint();ui()};
let clickOn=store.get('clk',true);$('clk').setAttribute('aria-pressed',clickOn);$('clk').onclick=()=>{clickOn=!clickOn;$('clk').setAttribute('aria-pressed',clickOn);store.set('clk',clickOn);toast(clickOn?'클릭 켬':'클릭 끔',1200)};
$('ci').onclick=()=>{const v=$('ci').getAttribute('aria-pressed')!=='true';$('ci').setAttribute('aria-pressed',v);store.set('ci',v)};$('ci').setAttribute('aria-pressed',store.get('ci',true));
$('vol').value=store.get('vol',.7);$('vol').oninput=e=>{store.set('vol',+e.target.value);if(bus)bus.gain.value=e.target.value**2};
$('tone').value=tone;$('tone').onchange=async e=>{tone=e.target.value;store.set('tone',tone);if(playing)return;sound();try{await ac.resume()}catch{}if(ac.state!=='running')return;const g=ac.createGain();g.gain.value=$('vol').value**2;g.connect(ac.destination);const t=ac.currentTime+.05;click(t,2,g);click(t+.32,1,g);click(t+.64,1,g)};
const subs=document.querySelectorAll('[data-sub]'),setSub=v=>{clickSub=[1,2,4].includes(+v)?+v:1;subs.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.sub===clickSub))};setSub(store.get('sub',1));subs.forEach(b=>b.onclick=()=>{if(+b.dataset.sub===clickSub)return;setSub(b.dataset.sub);store.set('sub',clickSub);if(playing)jump(pos,true)});

const zm=d=>{zoom=Math.max(.5,Math.min(ZMAX,+(zoom+d).toFixed(2)));store.set('zoom',zoom);size();follow(true)};$('zi').onclick=()=>zm(.1);$('zo').onclick=()=>zm(-.1);
addEventListener('keydown',e=>{if(e.target.closest('input,select,textarea,dialog'))return;const k=e.key;if(k==='Escape'&&document.body.classList.contains('fs')){leave();return}if(k===' '&&!song)return;if(k===' '){if(e.target.closest('button'))e.target.blur();e.preventDefault();playing?stop():play()}else if(song&&!editing&&['ArrowRight','PageDown','ArrowLeft','PageUp'].includes(k)){e.preventDefault();jump(pos+(k==='ArrowRight'||k==='PageDown'?1:-1))}else if(song&&k==='Home')jump(0)});

// ---- 첫 화면 그림: 지판 ----
{let h='<rect width="600" height="600" fill="#16294a"/><rect width="600" height="180" fill="#1e3560"/>';const fr=[-20,190,380,552];for(const x of fr)h+=`<rect x="${x}" width="14" height="600" fill="#8d8a86"/><rect x="${x}" width="5" height="600" fill="#e9e6e0"/>`;
for(const[x,y]of[[106,300],[476,300]])h+=`<circle cx="${x}" cy="${y}" r="27" fill="#d8d0c0"/><path d="M${x-27} ${y}a27 27 0 0 0 54 0a30 24 0 0 1-54 0" fill="#a99f8c"/>`;
[[90,7],[230,10],[370,14],[510,19]].forEach(([y,w])=>{h+=`<rect y="${y+w+7}" width="600" height="${w}" fill="#0c1830"/><rect y="${y}" width="600" height="${w}" fill="#9b978f"/><rect y="${y}" width="600" height="${w*.35}" fill="#f1eee8"/>`});
[[106,90,7,'C'],[476,230,10,'A'],[476,370,14,'E']].forEach(([x,y,w,t])=>{h+=`<circle cx="${x}" cy="${y+w/2}" r="36" fill="#d9482f"/><text x="${x}" y="${y+w/2+13}" text-anchor="middle" font-family="Barlow Condensed,Arial Narrow,sans-serif" font-weight="600" font-size="38" fill="#fff">${t}</text>`});$('neck').innerHTML=h}
if(AFS)document.addEventListener('pointerup',e=>{if(song&&!e.target.closest?.('#home,input,label,dialog'))afsOn()});foot();ui();list();const last=store.get('last',null);if(last)tx('readonly',o=>o.get(last)).then(s=>{if(s&&!song)show(s)});
// ---- 이스터에그: 박치 진단 — 목록 화면에서 로고를 빠르게 4번 누르면 열린다 ----
// 템포 60~180 무작위, 메트로놈 8번을 들려준 뒤 소리는 끄고 4박 표시만 계속 움직인다. 그동안 8번 두드린 시간을 재서 처방전을 준다.
(()=>{const lg=$('logo');if(!lg)return;let n=0,lt=0;
  lg.style.cursor='pointer';
  lg.addEventListener('pointerdown',()=>{if(song)return;const t=performance.now();n=t-lt<500?n+1:1;lt=t;if(n>=4){n=0;eggOpen()}});
  const ICON=`<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(50 50) scale(1.07) translate(-48.5 -49.5)"><ellipse cx="39" cy="71.5" rx="13.4" ry="9.8" transform="rotate(-22 39 71.5)" fill="#1A2B4C"/><rect x="49.2" y="16" width="5.8" height="56" rx="1.6" fill="#1A2B4C"/><path d="M54 16.5h1c2 10.2 18.4 12.7 17.4 30.1-.4 6.2-3.1 9.2-5.7 11.3 2.1-8.2 1-15.4-11.7-20.4H54z" fill="#1A2B4C"/><g class="band"><g transform="rotate(-28 52.1 43)"><rect x="32.6" y="35.4" width="39" height="15.2" rx="7.6" fill="#F2D2B4" stroke="#D9A77F" stroke-width=".9"/><rect x="46" y="35.85" width="12.2" height="14.3" fill="#E6BB93"/><g fill="#C9966E"><circle cx="49.4" cy="40.3" r="1"/><circle cx="54.8" cy="40.3" r="1"/><circle cx="49.4" cy="45.7" r="1"/><circle cx="54.8" cy="45.7" r="1"/><circle cx="37.6" cy="43" r=".8"/><circle cx="66.6" cy="43" r=".8"/></g></g></g></g></svg>`;
  let D=null,run=null;
  const build=()=>{D=document.createElement('dialog');D.id='dEgg';D.setAttribute('aria-label','박치 진단');
    D.innerHTML=`<div id="egRun"><p class="egT">박치 진단</p><p class="egD" id="egMsg">잘 들어 보세요</p><p class="egB">♩ = <b id="egBpm"></b></p>
      <div class="egDots"><i></i><i></i><i></i><i></i></div>
      <button id="egTap" aria-label="여기를 두드리세요">${ICON}</button>
      <div class="egTaps">${'<i></i>'.repeat(8)}</div><p class="egH" id="egCnt">메트로놈 8번을 들은 뒤, 같은 박자로 8번 두드려요</p></div>
     <div id="egRes" hidden></div>`;
    document.body.append(D);
    D.addEventListener('close',()=>{stopRun();if(history.state?.egg)history.back()});
    $('egTap').addEventListener('pointerdown',e=>{e.preventDefault();tap(e)});
    D.addEventListener('click',e=>{if(e.target===D)D.close()})};
  addEventListener('popstate',()=>{if(D?.open&&!history.state?.egg)D.close()});
  const stopRun=()=>{if(!run)return;cancelAnimationFrame(run.raf);try{run.g.disconnect()}catch{}run=null};
  // 소리가 실제로 나오는 시각 기준으로 맞춘다 (출력 지연 포함)
  const heard=pt=>{if(ac.getOutputTimestamp){const o=ac.getOutputTimestamp();if(o.contextTime&&o.performanceTime)return o.contextTime+(pt-o.performanceTime)/1000}return ac.currentTime-((ac.outputLatency||0)+(ac.baseLatency||0))+(pt-performance.now())/1000};
  async function eggOpen(){if(playing)return;if(!D)build();if(!D.open){history.pushState({egg:1},'');D.showModal()}await start()}
  async function start(){stopRun();$('egRun').hidden=false;$('egRes').hidden=true;$('egRes').innerHTML='';
    D.querySelectorAll('.egTaps i').forEach(i=>i.className='');D.querySelectorAll('.egDots i').forEach(i=>i.className='');
    const bpm=60+Math.floor(Math.random()*121),spb=60/bpm;$('egBpm').textContent=bpm;$('egMsg').textContent='잘 들어 보세요';$('egCnt').textContent='메트로놈 8번을 들은 뒤, 같은 박자로 8번 두드려요';$('egTap').classList.remove('go');
    sound();try{await ac.resume()}catch{}
    if(ac.state!=='running'){$('egMsg').textContent='소리를 켜지 못했어요. 닫았다가 다시 열어 주세요.';return}
    const g=ac.createGain();g.gain.value=Math.max(.15,$('vol').value**2);g.connect(ac.destination);
    const t0=ac.currentTime+.6;for(let i=0;i<8;i++)click(t0+i*spb,i%4===0?2:1,g);
    run={bpm,spb,t0,g,taps:[],raf:0,last:-1,done:false};const r=run;
    const dots=[...D.querySelectorAll('.egDots i')];
    const loop=()=>{if(run!==r)return;const h=heard(performance.now()),k=Math.floor((h-r.t0)/r.spb+1e-3);
      if(k!==r.last&&k>=0&&k<16){r.last=k;dots.forEach((d,i)=>d.className=i===k%4?(i===0?'on r':'on'):'');
        if(k===7){$('egMsg').textContent='다음 박부터 두드리세요';$('egTap').classList.add('go')}
        if(k===8)$('egMsg').textContent='지금! 소리 없이 박자를 이어 가세요'}
      if(h>r.t0+16.6*r.spb){finish();return}
      r.raf=requestAnimationFrame(loop)};
    r.raf=requestAnimationFrame(loop)}
  function tap(e){const r=run;if(!r||r.done||r.taps.length>=8)return;const h=heard(e.timeStamp||performance.now()),b=(h-r.t0)/r.spb;if(b<7.5)return;
    const idx=Math.min(15,Math.max(8,Math.round(b))),err=(h-(r.t0+idx*r.spb))*1000;r.taps.push(err);
    const el=D.querySelectorAll('.egTaps i')[r.taps.length-1],a=Math.abs(err);el.className=a<=30?'ok':a<=70?'mid':'bad';
    $('egCnt').textContent=`${r.taps.length} / 8 · 초록 = 정확, 노랑 = 살짝 어긋남, 빨강 = 많이 어긋남`;
    $('egTap').classList.remove('hit');void $('egTap').offsetWidth;$('egTap').classList.add('hit');
    if(r.taps.length>=8)setTimeout(()=>{if(run===r)finish()},250)}
  function finish(){const r=run;if(!r||r.done)return;r.done=true;stopRun();
    const t=r.taps,R=$('egRes');$('egRun').hidden=true;R.hidden=false;
    const btn=(a,b)=>`<div class="egBtns"><button class="eg2" id="egX">닫기</button><button class="eg1" id="egY">${b}</button></div>`;
    if(t.length<4){R.innerHTML=`<p class="egT">진단 불가</p><p class="egD">두드린 횟수가 부족해요 (${t.length}/8)<br>소리가 멈춘 뒤에도 같은 박자로 계속 두드려 주세요</p>${btn(0,'다시 진단')}`}
    else{const m=t.reduce((s,x)=>s+Math.abs(x),0)/t.length,bias=t.reduce((s,x)=>s+x,0)/t.length,sd=Math.sqrt(t.reduce((s,x)=>s+(x-bias)**2,0)/t.length),M=Math.round(m),Bi=Math.round(bias),S=Math.round(sd);
      const grade=m<=20?'cure':m<=45?'mild':'bad',trend=bias>12?`${bias>25?'많이':'조금'} 느림 (+${Bi} ms)`:bias<-12?`${bias<-25?'많이':'조금'} 빠름 (${Bi} ms)`:'고름';
      if(grade==='cure'){R.innerHTML=`<div class="egCure"><span class="egBig">${ICON}</span><span class="sp s1">✦</span><span class="sp s2">✧</span><span class="sp s3">✦</span></div>
        <p class="egT big">완치 판정 🎉</p><p class="egD">평균 오차 ${M} ms · 흔들림 ±${S} ms · ♩=${r.bpm}<br>반창고를 떼셔도 됩니다</p>${btn(0,navigator.share?'자랑하기':'다시 진단')}`;
        lg.classList.add('cured');setTimeout(()=>lg.classList.remove('cured'),15000)}
      else{const name=grade==='mild'?'경증 박치':'중증 박치',desc=grade==='mild'?(bias<-12?'박자는 대체로 맞지만 살짝 서두르는 편이에요':bias>12?'박자는 대체로 맞지만 살짝 끌리는 편이에요':'박자는 대체로 맞지만 조금씩 흔들려요'):(bias<-25?'박자가 앞으로 많이 쏠려요':bias>25?'박자가 뒤로 많이 처져요':'박자 감각이 아직 많이 흔들려요');
        const rx=grade==='mild'?'메트로놈 하루 10분 복용, 식후 30분':'메트로놈 하루 3회 복용 · 박치테라피 집중 치료',d=new Date();
        R.innerHTML=`<div class="egRx"><span class="egStamp">${grade==='mild'?'경증':'중증'}</span><h4>처 방 전 <span>${d.getFullYear()}. ${d.getMonth()+1}. ${d.getDate()}</span></h4>
          <p class="egN">${name}</p><p class="egS">${desc}</p>
          <div class="egRow"><span>템포</span><b>♩ = ${r.bpm}</b></div><div class="egRow"><span>평균 오차</span><b>${M} ms</b></div><div class="egRow"><span>경향</span><b>${trend}</b></div><div class="egRow"><span>흔들림</span><b>±${S} ms</b></div>
          <div class="egBar"><i style="width:${Math.max(4,Math.min(100,100-m))}%"></i></div><div class="egScale"><span>중증</span><span>경증</span><span>완치</span></div>
          <p class="egP"><b>처방</b> ${rx}<br><small>박치테라피 원장 🩹</small></p></div>${btn(0,'다시 진단')}`}
      r.res={M,S,bpm:r.bpm,grade}}
    $('egX').onclick=()=>D.close();
    $('egY').onclick=async()=>{if(r.res?.grade==='cure'&&navigator.share){try{await navigator.share({title:'박치테라피',text:`박치테라피 진단 결과: 완치 판정 🎉 (평균 오차 ${r.res.M} ms, ♩=${r.res.bpm})`})}catch{}return}start()}}
})();

// ---- 앱 정보: 지금 버전, 새 버전 확인과 바로 업데이트, 개발자에게 메일 ----
{const APP=self.APP||{v:'',notes:[]},dA=$('dAbout'),sv=v=>v.replace(/^20\d\d-/,'');let checking=false,latest=null;
  // 업데이트하고 다시 열렸으면 한 번 알려 준다
  try{const was=localStorage.getItem('bass.ver');if(APP.v&&was&&was!==APP.v)setTimeout(()=>toast(`${sv(APP.v)} 버전으로 업데이트했어요.`,4000),900);if(APP.v)localStorage.setItem('bass.ver',APP.v)}catch{}
  const st=(dot,txt,btn,hot)=>{$('abD').className=dot;$('abS').textContent=txt;$('abU').textContent=btn;$('abU').classList.toggle('new',!!hot)};
  const reg=async()=>{try{return await navigator.serviceWorker?.getRegistration()}catch{return null}};
  async function check(){if(checking)return;checking=true;$('abU').disabled=true;st('wait','확인하는 중…','업데이트 확인');
    try{if(!navigator.serviceWorker||!(await reg())){st('','항상 최신 버전으로 열려요','업데이트 확인');checking=false;$('abU').disabled=false;return}if(navigator.onLine===false)throw 0;const r=await fetch('sw.js?t='+Date.now(),{cache:'no-store'});if(!r.ok)throw 0;const m=/VERSION\s*=\s*'([^']+)'/.exec(await r.text());latest=m?m[1]:null;(await reg())?.update().catch(()=>{});
      if(latest&&APP.v&&latest!==APP.v)st('new',`새 버전 ${sv(latest)}이 있어요`,'업데이트',1);else st('','최신 버전이에요 · 방금 확인','업데이트 확인')}
    catch{latest=null;st('wait','인터넷에 연결되면 확인할 수 있어요','다시 확인')}
    checking=false;$('abU').disabled=false}
  async function apply(){$('abU').disabled=true;st('wait','새 버전을 받는 중…','업데이트',1);const R=await reg();
    const fail=()=>{st('wait','받지 못했어요. 잠시 뒤 다시 눌러 주세요','다시 확인');$('abU').disabled=false;latest=null};
    if(!R){location.reload();return}const go=w=>w.postMessage('skipWaiting');   // 새 버전이 자리 잡으면 pwa.js가 다시 연다
    if(R.waiting)return go(R.waiting);try{await R.update()}catch{return fail()}const w=R.installing||R.waiting;if(!w){location.reload();return}
    if(w.state==='installed')return go(w);w.addEventListener('statechange',()=>{if(w.state==='installed')go(w);else if(w.state==='redundant')fail()});setTimeout(()=>{if(dA.open&&$('abU').disabled)fail()},30000)}
  $('abU').onclick=()=>latest&&APP.v&&latest!==APP.v?apply():check();
  function dev(){const u=navigator.userAgent,tp=navigator.maxTouchPoints>1;let d='',o='',b='',m;
    if(/iPad/.test(u)||/Macintosh/.test(u)&&tp)d='iPad';else if(/iPhone|iPod/.test(u))d='iPhone';else if(ANDROID)d='Android';else if(/Windows/.test(u))d='Windows PC';else if(/Mac/.test(u))d='Mac';else if(/CrOS/.test(u))d='Chromebook';else d='기타 기기';
    if((m=/OS (\d+)[_.](\d+)/.exec(u))&&/iPhone|iPad/.test(d))o='iOS '+m[1]+'.'+m[2];else if(d==='iPad'&&(m=/Version\/(\d+(\.\d+)?)/.exec(u)))o='iPadOS '+m[1];else if(m=/Android (\d+(\.\d+)?)/.exec(u))o='Android '+m[1];
    b=/KAKAOTALK/i.test(u)?'카카오톡 브라우저':/NAVER/.test(u)?'네이버 앱':/SamsungBrowser/.test(u)?'삼성 인터넷':/Edg/.test(u)?'Edge':/Whale/.test(u)?'웨일':/FxiOS|Firefox/.test(u)?'Firefox':/CriOS|Chrome/.test(u)?'Chrome':/Safari/.test(u)?'Safari':'기타 브라우저';
    const md=matchMedia('(display-mode: fullscreen)').matches?'홈 화면 앱, 전체화면':matchMedia('(display-mode: standalone)').matches||navigator.standalone?'홈 화면 앱':'탭에서 열기';
    return`기기 ${d}${o?' · '+o:''}\r\n브라우저 ${b} (${md})\r\n화면 ${screen.width}×${screen.height}`}
  function mail(){const body=`불편한 점, 고장 난 것, 있으면 좋겠는 기능 무엇이든 편하게 적어 주세요.\r\n(문제라면 어떤 곡에서, 무엇을 눌렀을 때, 어떻게 됐는지 적어 주시면 더 빨리 고칠 수 있어요)\r\n\r\n\r\n\r\n──────────\r\n아래 정보는 지우지 말아 주세요\r\n버전 ${APP.v||'알 수 없음'}\r\n${dev()}`;
    $('abM').href='mailto:kokh4061@hanmail.net?subject='+encodeURIComponent('[박치테라피] 문제·의견')+'&body='+encodeURIComponent(body)}
  $('abM').onclick=mail;
  function open_(){$('abV').textContent='버전 '+(APP.v||'알 수 없음');const N=$('abN');N.textContent='';for(const t of APP.notes||[]){const li=document.createElement('li');li.textContent=t;N.append(li)}N.parentNode.hidden=!(APP.notes||[]).length;mail();
    if(!dA.open){history.pushState({about:1},'');dA.showModal();dA.focus({preventScroll:true})}check()}
  const close_=()=>{if(dA.open)dA.close()};
  // 위쪽(손잡이·제목)을 끌어내리면 닫힌다
  {const T=dA.querySelector('.top');let y0=null,t0=0,dy=0;
    T.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;y0=e.clientY;t0=performance.now();dy=0;dA.classList.add('drag');dA.classList.remove('back');T.setPointerCapture(e.pointerId)});
    T.addEventListener('pointermove',e=>{if(y0===null)return;dy=Math.max(0,e.clientY-y0);dA.style.transform=dy?`translateY(${dy}px)`:''});
    const end=()=>{if(y0===null)return;const v=dy/Math.max(1,performance.now()-t0);y0=null;dA.classList.remove('drag');dA.classList.add('back');
      if(dy>Math.min(140,dA.offsetHeight*.3)||v>.6&&dy>30){dA.style.transform=`translateY(${dA.offsetHeight+20}px)`;setTimeout(()=>{dA.classList.add('gone');close_()},190)}else dA.style.transform=''};
    T.addEventListener('pointerup',end);T.addEventListener('pointercancel',end)}
  $('about').onclick=open_;$('abX').onclick=close_;dA.addEventListener('click',e=>{if(e.target!==dA)return;const r=dA.getBoundingClientRect();if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close_()});
  dA.addEventListener('close',()=>{dA.classList.remove('gone','back','drag');dA.style.transform='';if(history.state?.about)history.back()});
  addEventListener('popstate',()=>{if(dA.open&&!history.state?.about)dA.close()});
}
}
