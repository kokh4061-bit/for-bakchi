// 악보 PDF의 벡터 도형에서 마디, 타브, 템포, 박자, 반복을 읽는 엔진
(function(root){
const GW=12,GH=16;
// ---- 1. pdf.js 연산 목록 -> 도형 ----
function shapes(opl,OPS,view){
  const H=view[3]-view[1],out=[],seen=new Set();let m=[1,0,0,1,0,0],st=[],lw=1,fc=0,path=null;
  const mul=(a,b)=>[a[0]*b[0]+a[2]*b[1],a[1]*b[0]+a[3]*b[1],a[0]*b[2]+a[2]*b[3],a[1]*b[2]+a[3]*b[3],a[0]*b[4]+a[2]*b[5]+a[4],a[1]*b[4]+a[3]*b[5]+a[5]];
  const T=(x,y)=>[m[0]*x+m[2]*y+m[4]-view[0],H-(m[1]*x+m[3]*y+m[5]-view[1])];
  const O=OPS,F=opl.fnArray,A=opl.argsArray;
  const emit=(fill,stroke)=>{ if(!path||!path.length){path=null;return}
    let x0=1e9,y0=1e9,x1=-1e9,y1=-1e9,np=0;
    for(const p of path)for(const q of p){if(q[0]<x0)x0=q[0];if(q[0]>x1)x1=q[0];if(q[1]<y0)y0=q[1];if(q[1]>y1)y1=q[1];np++}
    const s={f:fill,w:stroke?lw*Math.sqrt(Math.abs(m[0]*m[3]-m[1]*m[2])):0,g:fill?fc:0,x0,y0,x1,y1,np,p:path};
    const k=[fill?1:0,s.g>200?1:0,x0.toFixed(1),y0.toFixed(1),x1.toFixed(1),y1.toFixed(1),np].join();
    if(!seen.has(k)){seen.add(k);out.push(s)} path=null};
  const lum=a=>{const v=a.length?a:[a[0],a[1],a[2]];return ((v[0]||0)+(v[1]||0)+(v[2]||0))/3};
  for(let i=0;i<F.length;i++){const f=F[i],a=A[i];
    if(f===O.save)st.push([m,lw,fc]);
    else if(f===O.restore){if(st.length)[m,lw,fc]=st.pop()}
    else if(f===O.transform)m=mul(m,a);
    else if(f===O.setLineWidth)lw=a[0];
    else if(f===O.setFillRGBColor)fc=lum(a);
    else if(f===O.setFillGray)fc=a[0]*255;
    else if(f===O.constructPath){path=path||[];let cur=null,c=0;const v=a[1];let lx=0,ly=0;
      const bez=(x1,y1,x2,y2,x3,y3)=>{for(let t=1;t<=5;t++){const u=t/5,w=1-u;cur.push(T(w*w*w*lx+3*w*w*u*x1+3*w*u*u*x2+u*u*u*x3,w*w*w*ly+3*w*w*u*y1+3*w*u*u*y2+u*u*u*y3))}lx=x3;ly=y3};
      for(const op of a[0]){
        if(op===O.moveTo){cur=[T(lx=v[c++],ly=v[c++])];path.push(cur)}
        else if(op===O.lineTo){if(!cur)path.push(cur=[]);cur.push(T(lx=v[c++],ly=v[c++]))}
        else if(op===O.curveTo){bez(v[c],v[c+1],v[c+2],v[c+3],v[c+4],v[c+5]);c+=6}
        else if(op===O.curveTo2){bez(lx,ly,v[c],v[c+1],v[c+2],v[c+3]);c+=4}
        else if(op===O.curveTo3){bez(v[c],v[c+1],v[c+2],v[c+3],v[c+2],v[c+3]);c+=4}
        else if(op===O.rectangle){const x=v[c++],y=v[c++],w=v[c++],h=v[c++];path.push([T(x,y),T(x+w,y),T(x+w,y+h),T(x,y+h)]);cur=null}
      }}
    else if(f===O.fill||f===O.eoFill)emit(true,false);
    else if(f===O.stroke||f===O.closeStroke)emit(false,true);
    else if(f===O.fillStroke||f===O.eoFillStroke||f===O.closeFillStroke||f===O.closeEOFillStroke)emit(true,true);
    else if(f===O.endPath)path=null;
  }
  return out}
// ---- 2. 글리프 비교 ----
function raster(s){const W=s.x1-s.x0,H=s.y1-s.y0,g=new Float32Array(GW*GH),S=3;
  for(let j=0;j<GH*S;j++){const y=s.y0+(j+.5)/(GH*S)*H,xs=[];
    for(const p of s.p)for(let i=0,n=p.length;i<n;i++){const a=p[i],b=p[(i+1)%n];if((a[1]<=y)!==(b[1]<=y))xs.push([a[0]+(y-a[1])/(b[1]-a[1])*(b[0]-a[0]),a[1]<=y?1:-1])}
    xs.sort((a,b)=>a[0]-b[0]);let w=0;
    for(let i=0;i<xs.length-1;i++){w+=xs[i][1];if(w)for(let k=Math.max(0,Math.ceil((xs[i][0]-s.x0)/W*GW*S-.5));k<GW*S&&(k+.5)/(GW*S)*W+s.x0<xs[i+1][0];k++)g[(j/S|0)*GW+(k/S|0)]+=1/(S*S)}}
  return g}
const enc=g=>Array.from(g,v=>Math.round(Math.min(1,v)*15).toString(16)).join('');
let TPL=null;
function load(t){TPL=t.map(([c,set,ar,h])=>({c,set,ar,g:Float32Array.from(h,x=>parseInt(x,16)/15)}))}
function read(s,sets,max=.17,gap=.01){if(s.r===undefined)s.r=raster(s);const ar=(s.x1-s.x0)/(s.y1-s.y0);let b=null,be=max,b2=9;
  for(const t of TPL){if(!sets.includes(t.set))continue;let e=Math.abs(Math.log(ar/t.ar))*.12;let d=0;for(let i=0;i<t.g.length;i++)d+=Math.abs(t.g[i]-s.r[i]);e+=d/t.g.length;if(e<be){if(b!==t.c)b2=be;be=e;b=t.c}else if(t.c!==b&&e<b2)b2=e}
  return b!==null&&b2-be<gap?null:b}
// 같은 줄에 붙어 있는 숫자들을 왼쪽부터 읽는다
function number(gs,sets,gap=2.2){gs=gs.slice().sort((a,b)=>a.x0-b.x0);let t='',last=null;for(const s of gs){const c=read(s,sets,.3);if(c===null||!/\d/.test(c)){if(t)break;continue}if(last&&s.x0-last.x1>gap)break;t+=c;last=s}return t?+t:null}
// 여러 글자가 한 도형으로 묶여 있으면 가로로 떨어진 덩어리마다 나눈다
function pieces(s){if(s.p.length<3)return[s];const B=s.p.map(p=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const q of p){a=Math.min(a,q[0]);b=Math.max(b,q[0]);c=Math.min(c,q[1]);d=Math.max(d,q[1])}return{p,x0:a,x1:b,y0:c,y1:d}}).sort((a,b)=>a.x0-b.x0),o=[];
  for(const b of B){const c=o[o.length-1];if(c&&b.x0<c.x1-.15*Math.min(c.x1-c.x0,b.x1-b.x0)){c.p.push(b.p);c.x1=Math.max(c.x1,b.x1);c.y0=Math.min(c.y0,b.y0);c.y1=Math.max(c.y1,b.y1)}else o.push({f:true,g:s.g,p:[b.p],x0:b.x0,x1:b.x1,y0:b.y0,y1:b.y1})}
  for(const c of o)c.np=c.p.reduce((n,q)=>n+q.length,0);return o}
// 템포: "= 120" 모양을 찾는다. 글자로 저장된 PDF는 글자에서 바로 읽는다
function tempos(blk,tx,a,ceil){const out=[],lo=Math.max(ceil,a.top-110);
  for(const t of tx||[]){if(t.y<lo||t.y>a.top+2)continue;const m=/(?:[=≒≈]|BPM|Tempo|템포)\s*[:=.]?\s*(?:ca\.?|c\.)?\s*(\d{2,3})(?!\d)/i.exec(t.s)||/(?:^|[^\d])(\d{2,3})\s*BPM/i.exec(t.s);if(m&&+m[1]>=30&&+m[1]<=300)out.push({x:t.x,n:+m[1]})}
  if(out.length)return out;
  const G=blk.filter(s=>s.y1<a.top+1&&s.y0>lo&&s.y1-s.y0<22).flatMap(pieces),bars=G.filter(s=>{const w=s.x1-s.x0,h=s.y1-s.y0;return h<1.8&&w>2&&w<12&&w>h*2.5}),eq=G.filter(s=>{const w=s.x1-s.x0,h=s.y1-s.y0;return s.p.length===2&&w>2&&w<12&&h>.8&&h<6&&h<w&&s.np<=14});
  for(const p of bars)for(const q of bars)if(q.y0>p.y1&&q.y0-p.y1<4&&Math.abs(p.x0-q.x0)<.6&&Math.abs(p.x1-q.x1)<.6)eq.push({x0:p.x0,x1:p.x1,y0:p.y0,y1:q.y1});
  for(const e of eq){const cy=(e.y0+e.y1)/2,D=G.filter(s=>s.x0>e.x1-.2&&s.x0<e.x1+60&&s.y1-s.y0>3.4&&s.y1-s.y0<16&&Math.abs((s.y0+s.y1)/2-cy)<(s.y1-s.y0)*.55).sort((p,q)=>p.x0-q.x0);
    let t='',last=null;for(const s of D){const H=s.y1-s.y0;if(last&&s.x0-last.x1>H*.62||!last&&s.x0-e.x1>H*1.6||last&&Math.abs(H-(last.y1-last.y0))>H*.25)break;const c=read(s,['text','tmp'],.3,.003);if(c===null||!/\d/.test(c))break;t+=c;last=s;if(t.length===3)break}
    if(t.length>1&&+t>=30&&+t<=300&&!out.some(o=>Math.abs(o.x-e.x0)<3))out.push({x:e.x0,n:+t})}
  return out}
// ---- 3. 페이지 구조 ----
function page(sh,tx){
  const hl=[],vl=[],blk=[],dots=[],br=[];
  for(const s of sh){const w=s.x1-s.x0,h=s.y1-s.y0;
    if(!s.f&&h<.3&&w>2)hl.push(s);
    else if(!s.f&&w>25&&h>4&&h<22&&s.p.length===1&&s.np>=3&&s.np<=4){if(s.p[0].some(q=>q[0]<s.x0+.5&&q[1]>s.y1-.5))br.push({...s,hook:true})}
    else if(!s.f&&w<.3&&h>2)vl.push(s);
    else if(s.f&&s.g<100){
      if(w<1.6&&h>12)vl.push({...s,w});else if(w>120&&h<1.3)hl.push(s);
      else{blk.push(s);if(w>1&&w<2.6&&h>1&&h<2.6&&Math.abs(w-h)<.5)dots.push(s)}}}
  const L=hl.filter(s=>s.x1-s.x0>120).sort((a,b)=>a.y0-b.y0);
  let g=[];const staves=[];
  const flush=()=>{if(g.length>=4&&g.length<=6){const sp=(g[g.length-1].y0-g[0].y0)/(g.length-1);staves.push({ys:g.map(s=>s.y0),x0:Math.min(...g.map(s=>s.x0)),x1:Math.max(...g.map(s=>s.x1)),top:g[0].y0,bot:g[g.length-1].y0,sp,tab:g.length!==5||sp>5.2})}g=[]};
  for(const s of L){const p=g[g.length-1];if(p){const d=s.y0-p.y0;if(d<.5)continue;const sp=g.length>1?g[1].y0-g[0].y0:d;if(d>9||Math.abs(d-sp)>.8||Math.abs(s.x0-p.x0)>3)flush()}g.push(s)}flush();
  // 왼쪽 세로줄로 이어진 보표를 한 단으로 묶기
  const sys=[];
  for(const s of staves){const c=sys[sys.length-1],p=c&&c[c.length-1];
    if(p&&vl.some(v=>Math.abs(v.x0-s.x0)<2.5&&v.y0<p.bot&&v.y1>s.top+1))c.push(s);else sys.push([s])}
  return sys.map((st,si)=>{const a=st[0],ceil=si?sys[si-1][sys[si-1].length-1].bot+4:0,z=st[st.length-1],S={x0:a.x0,x1:a.x1,y0:a.top,y1:z.bot,tabs:st.filter(s=>s.tab),bars:[]};
    let xs=vl.filter(v=>v.x0>a.x0+3&&st.every(t=>vl.some(u=>Math.abs(u.x0-v.x0)<.8&&u.y0<=t.top+.7&&u.y1>=t.bot-.7))).map(v=>({x:v.x0,w:v.w})).sort((p,q)=>p.x-q.x);
    const gr=[];for(const v of xs){const c=gr[gr.length-1];if(c&&v.x-c.x1<6){c.x1=v.x;c.thick=c.thick||v.w>1.8}else gr.push({x0:v.x,x1:v.x,thick:v.w>1.8})}
    for(const c of gr){const D=(l,r)=>dots.filter(d=>d.x0>l&&d.x1<r&&d.y0>a.top&&d.y1<a.bot).length>=2;c.db=!c.thick&&c.x1-c.x0>1.4;c.sr=c.thick&&D(c.x1,c.x1+6);c.er=c.thick&&D(c.x0-6,c.x0)}
    // 타브 숫자
    const notes=[];
    for(const t of S.tabs)for(let li=0;li<t.ys.length;li++){const row=blk.filter(s=>{const h=s.y1-s.y0,w=s.x1-s.x0;return Math.abs((s.y0+s.y1)/2-t.ys[li])<.8&&h>4&&h<7.2&&w>1.7&&w<7&&s.x0>t.x0+12}).sort((p,q)=>p.x0-q.x0);
      let last=null;for(const s of row){const c=read(s,['tab']);if(c===null)continue;
        if(last&&last.t==='1'&&/\d/.test(c)&&s.x0-last.x1<1.7){last.t+=c;last.x1=s.x1}else{last={x0:s.x0,x1:s.x1,y:t.ys[li],s:li,n:t.ys.length,t:c};notes.push(last)}}}
    notes.sort((p,q)=>p.x0-q.x0);
    let left=a.x0,sr=false;
    for(const c of gr){
      if(c.x0-a.x0<90&&!c.er&&c.sr&&!notes.some(n=>n.x0<c.x0)){left=c.x1;sr=true;continue}
      S.bars.push({x0:left,x1:c.x0,sr,er:c.er,db:c.db});left=c.x1;sr=c.sr}
    if(a.x1-left>40)S.bars.push({x0:left,x1:a.x1,sr,er:false});
    for(const b of S.bars)b.notes=notes.filter(n=>n.x0>b.x0-1&&n.x0<b.x1);
    const at=x=>S.bars.find(b=>x<b.x1-2)||S.bars[S.bars.length-1];
    if(!S.bars.length)return S;
    // 박자표
    const sp=a.sp,stg=blk.filter(s=>s.x1-s.x0>4&&s.x1-s.x0<11&&s.y0>a.top-1.2&&s.y1<a.bot+1.2);
    for(const s of stg){const h=s.y1-s.y0,cy=(s.y0+s.y1)/2,mid=(a.top+a.bot)/2;
      if(Math.abs(h-2*sp)<1.1&&Math.abs(cy-mid)<.9){const c=read(s,['time'],.2);if(c==='C')at(s.x0).time=[4,4]}
      if(Math.abs(h-2*sp)<1&&Math.abs(cy-(a.top+sp))<.9){const lo=stg.find(u=>Math.abs((u.x0+u.x1-s.x0-s.x1)/2)<1.8&&Math.abs((u.y0+u.y1)/2-(a.bot-sp))<.9&&Math.abs(u.y1-u.y0-2*sp)<1);
        if(lo){const n=+read(s,['time'],.22),d=+read(lo,['time'],.22);if(n>0&&[2,4,8].includes(d))at(s.x0).time=[n,d]}}}
    // 위쪽 글자: 템포, 마디 번호, 엔딩, 반복 횟수
    const up=blk.filter(s=>s.y1<a.top+1&&s.y0>a.top-48);
    for(const q of tempos(blk,tx,a,ceil))at(q.x).tempo=q.n;
    const bn=up.filter(s=>s.x0>a.x0-4&&s.x1<a.x0+24&&s.y0>a.top-18&&s.y1-s.y0>3.5&&s.y1-s.y0<8);S.no=bn.length?number(bn,['ital']):null;
    for(const l of [...hl,...br]){if(l.y0<a.top-2&&l.y0>a.top-32&&l.x1-l.x0>25&&l.x1-l.x0<400){const hook=l.hook||vl.some(v=>Math.abs(v.x0-l.x0)<1&&Math.abs(v.y0-l.y0)<1&&v.y1-v.y0>4);if(!hook)continue;
        const n=number(blk.filter(s=>s.x0>l.x0&&s.x0<l.x0+16&&s.y0>l.y0-1&&s.y1<l.y0+14&&s.y1-s.y0>3),['text'],1);if(n&&n<10){const b=S.bars.find(b=>l.x0<b.x1-8);if(b)b.end=n}}}
    // 코드 글자: 보표 위 같은 높이에 놓인 A~G로 시작하는 묶음
    const cg=blk.filter(s=>{const w=s.x1-s.x0,h=s.y1-s.y0;return s.y1<a.top-3&&s.y0>a.top-26&&h>3.5&&h<9&&w>1&&w<6.6}).sort((p,q)=>p.x0-q.x0),ro=[];
    for(const s of cg){const h=s.y1-s.y0;if(h<5.3||h>6.6)continue;const c=read(s,['ch'],.2);if(c&&/[A-G]/.test(c))ro.push([s,c])}
    const bl={};for(const[s]of ro){const k=Math.round(s.y1);bl[k]=(bl[k]||0)+1}const by=+Object.keys(bl).sort((p,q)=>bl[q]-bl[p])[0];
    S.bars.forEach(b=>b.ch=[]);let lc=null;
    for(const s of cg){if(s.y1<by-9||s.y1>by+5)continue;const c=read(s,['ch'],.24);const h=s.y1-s.y0;
      if(lc&&s.x0-lc.x1<2.6&&s.y1>lc.y-3.6&&s.y1<lc.y+1.2){lc.t+=c===null?'?':c;lc.x1=s.x1}
      else if(c&&/[A-G]/.test(c)&&h>5.3&&h<6.6){const b=S.bars.find(b=>s.x0<b.x1-4);if(b){lc={t:c,x1:s.x1,y:s.y1,x:Math.max(0,(s.x0-b.x0)/(b.x1-b.x0))};b.ch.push(lc)}}else lc=null}
    // 보컬 보표: 높은음자리표가 있고 아래에 다른 보표가 있을 때 (보컬 줄만 있는 단도 포함)
    S.treble=!a.tab&&blk.some(s=>s.x0<a.x0+16&&s.y0<a.top-.5&&s.y1>a.bot+2&&s.y1-s.y0>18);
    if(S.treble){const hd=sh.filter(s=>{const w=s.x1-s.x0,h=s.y1-s.y0;return s.f&&s.g<100&&w>4.4&&w<7.8&&h>3.7&&h<4.8&&s.np>24&&s.y0>a.top-13&&s.y1<a.bot+15&&s.x0>a.x0+20});
      S.bars.forEach(b=>b.mel=hd.filter(s=>s.x0>b.x0&&s.x0<b.x1).sort((p,q)=>p.x0-q.x0).map(s=>Math.round(((s.y0+s.y1)/2-a.top)/(a.sp/2))))}
    S.bars.forEach(b=>{if(b.er){const r=up.filter(s=>s.x0>b.x1-25&&s.x1<b.x1+16&&s.y0>a.top-16&&s.y1-s.y0>2.8&&s.y1-s.y0<7).sort((p,q)=>p.x0-q.x0);
      for(let i=0;i<r.length-1;i++)if(read(r[i],['x'],.2)==='X'){const n=+read(r[i+1],['text'],.22);if(n>1)b.times=n}}});
    return S})}
// ---- 4. 여러 페이지 합치기 ----
function merge(pages){const bars=[],warn=[];let off=[];
  pages.forEach((sy,pg)=>sy.forEach(S=>{if(!S.bars.length)return;const n=S.bars[0].notes[0];if(n&&!S.bars[0].sr&&!(pg===0&&S===sy[0]))off.push(n.x0-S.bars[0].x0)}));
  const pad=off.length?Math.min(...off)-2:55;let line=0;
  pages.forEach((sy,pg)=>sy.forEach((S,si)=>{if(!S.bars.length)return;
    if(S.no&&S.no!==bars.length+1)warn.push({line,printed:S.no,counted:bars.length+1});
    S.bars.forEach((b,i)=>{let cx=b.x0+(i===0&&!b.sr?pad+(pg===0&&si===0?12:0):b.sr?9:6);if(b.notes[0]&&b.notes[0].x0<cx)cx=b.notes[0].x0-1;if(cx>b.x1-20)cx=b.x0+4;
      const o={pg,line,x0:b.x0,x1:b.x1,cx,y0:S.y0,y1:S.y1,notes:b.notes.map(n=>({x:(n.x0+n.x1)/2,y:n.y,s:n.s,n:n.n,t:n.t}))};
      for(const k of['time','tempo','sr','er','end','times','db','mel'])if(b[k])o[k]=b[k];o.ch=(b.ch||[]).map(c=>c.t);bars.push(o)});line++}));
  return{bars,warn}}
// ---- 5. 연주 순서 ----
function order(bars){const out=[];let i=0,rs=0,pass=1;
  while(i<bars.length&&out.length<3000){const b=bars[i];
    if(b.sr&&i!==rs){rs=i;pass=1}
    if(b.end&&b.end!==pass){let j=i+1;while(j<bars.length&&bars[j].end!==pass)j++;if(j<bars.length){i=j;continue}}
    out.push(i);
    if(b.end){let j=i,more=false;for(;j<bars.length;j++){if(bars[j].er){more=true;break}if(j>i&&(bars[j].sr||bars[j].end))break}if(!more){pass=1;rs=i}}
    if(b.er){let e=0;for(let j=rs;j<=i;j++)if(bars[j].end)e=bars[j].end;const tot=b.times||Math.max(2,e+1);
      if(pass<tot){pass++;i=rs;continue}pass=1;rs=i+1}
    i++}
  return out}
function nums(bars){let n=1;return bars.map(b=>{const k=n;n+=b.rest||1;return k})}
function toText(ord,bars){const N=nums(bars),r=[];for(const i of ord){const c=r[r.length-1];if(c&&c[1]===i-1&&!bars[i-1].er&&!(bars[i].sr&&c[0]!==i))c[1]=i;else r.push([i,i])}
  // 이어지는 구간은 합치고, 같은 구간 반복은 xN으로
  const m=[];for(const q of r){const c=m[m.length-1];if(c&&c[0]===q[0]&&c[1]===q[1])c[2]++;else m.push([q[0],q[1],1])}
  const z=[];for(const q of m){const c=z[z.length-1];if(c&&c[2]===1&&q[2]===1&&c[1]===q[0]-1)c[1]=q[1];else z.push(q)}
  return z.map(([a,b,t])=>{const e=N[b]+(bars[b].rest||1)-1;return(N[a]===e?N[a]:N[a]+'-'+e)+(t>1?' x'+t:'')}).join(', ')}
function fromText(t,bars){const N=nums(bars),f=n=>{let k=-1;for(let i=0;i<N.length;i++)if(N[i]<=n)k=i;return k},max=N.length?N[N.length-1]+(bars[bars.length-1].rest||1)-1:0,out=[];
  for(const p of t.split(/[,\n]+/)){if(!p.trim())continue;const m=p.trim().match(/^(\d+)\s*(?:[-~]\s*(\d+))?\s*(?:[x×*]\s*(\d+))?$/i);if(!m)throw Error('"'+p.trim()+'" 부분을 읽을 수 없어요');
    const a=+m[1],b=+(m[2]||m[1]),k=+(m[3]||1);if(a<1||b>max||a>b||k<1||k>50)throw Error('"'+p.trim()+'" 부분의 마디 번호를 확인해 주세요 (1-'+max+')');
    for(let r=0;r<k;r++)for(let i=f(a);i<=f(b);i++)out.push(i)}
  if(!out.length)throw Error('순서를 한 구간 이상 적어 주세요');if(out.length>5000)throw Error('순서가 너무 길어요');return out}
// ---- 6. 송폼: 겹세로줄과 반복 기호로 나누고, 코드와 멜로디가 닮은 구간을 묶는다 ----
function form(bars){const n=bars.length;if(n<4)return null;let last='';const ch=bars.map(b=>{const t=(b.ch||[]).join(' ')||last;if(b.ch&&b.ch.length)last=b.ch[b.ch.length-1];return t});
  const has=ch.some(Boolean),voc=bars.some(b=>b.mel&&b.mel.length),v=bars.map(b=>!!(b.mel&&b.mel.length)),bass=bars.map(b=>(b.notes||[]).map(q=>q.s+q.t).join(' '));
  const eq=(a,b)=>{if(!a&&!b)return 1;if(a===b)return 1;const x=a.split(' '),y=b.split(' ');return x[0]===y[0]?.6:0};
  const key=has?ch:bass,sim=(a,b,l)=>{let t=0;for(let i=0;i<l;i++)t+=eq(key[a+i],key[b+i]);return t/l};
  const mel=(a,b,l)=>{let t=0,c=0;for(let i=0;i<l;i++){const p=bars[a+i].mel||[],q=bars[b+i].mel||[];if(!p.length&&!q.length)continue;c++;let k=0;const d=p.map(x=>x);for(const x of q){const j=d.indexOf(x);if(j>=0){d.splice(j,1);k++}}t+=2*k/(p.length+q.length)}return c?t/c:1};
  const cut=new Set([0]),hard=new Set([0]);
  bars.forEach((b,i)=>{if(b.sr||b.end){cut.add(i);hard.add(i)}if((b.db||b.er)&&i+1<n){cut.add(i+1);if(b.db)hard.add(i+1)}});
  // 보컬이 4마디 이상 쉬는 곳
  if(voc)for(let i=0;i<n;){if(v[i]){i++;continue}let j=i;while(j<n&&!v[j])j++;if(j-i>=4){const near=k=>[...cut].some(c=>Math.abs(c-k)<2);if(!near(i))cut.add(i);if(j<n&&!near(j))cut.add(j)}i=j}
  const segs=()=>{const c=[...cut].sort((a,b)=>a-b);return c.map((s,i)=>[s,(c[i+1]??n)-s])};
  // 네 마디 단위로 코드 진행이 바뀌는 곳
  const split=()=>{for(const[s,l]of segs()){if(l<12||(voc&&!v.slice(s,s+l).some(Boolean)))continue;let q=s,best=-1;for(let k=4;k+4<=l;k+=4){if(sim(s+k-4,s+k,4)<.5&&k>=8-(l<16?4:0)&&l-k>=4){best=s+k;break}}if(best>0){cut.add(best);return true}}return false};
  const peel=()=>{
  // 이미 나온 구간이 앞이나 뒤에 붙어 있으면 떼어 낸다
  for(let t=0;t<20;t++){let hit=false;const S=segs();for(const[s,l]of S){for(const[a,m]of S){if(m<6||l-m<4||a===s)continue;
        if(sim(a,s,m)>=.85&&(!voc||mel(a,s,m)>=.4)&&sim(s,s+m,Math.min(m,l-m))<.75){cut.add(s+m);hit=true;break}
        if(sim(a,s+l-m,m)>=.95&&sim(s,s+l-m,Math.min(m,l-m))<.5&&(!voc||v.slice(a,a+m).some(Boolean)===v.slice(s+l-m,s+l).some(Boolean))){cut.add(s+l-m);hit=true;break}}if(hit)break}if(!hit)break}};
  peel();let g=0;while(split()&&g++<40);peel();
  // 겹세로줄 없이 이어지는 같은 진행은 합친다
  for(let again=true;again;){again=false;const S=segs();for(let i=1;i<S.length;i++){const[a,l]=S[i-1],[b,m]=S[i],va=v.slice(a,a+l).some(Boolean),vb=v.slice(b,b+m).some(Boolean);
      if((!hard.has(b)&&!bars[b].sr&&va===vb&&sim(a,b,Math.min(l,m))>=.8)||(!hard.has(b)&&m<3)||(l<3&&va===vb&&a>0)){cut.delete(b);again=true;break}}}
  const S=segs().map(([s,l])=>({s,l,v:v.slice(s,s+l).filter(Boolean).length/l>.25}));
  // 닮은 구간끼리 묶기
  let id=0;S.forEach((x,i)=>{for(const y of S.slice(0,i)){const m=Math.min(x.l,y.l);if(x.v!==y.v||m/Math.max(x.l,y.l)<.45)continue;const c=sim(x.s,y.s,m);const e=x.v?mel(x.s,y.s,m):0;if(c>=.8&&(!x.v||e>=.4)||c>=.5&&e>=.7){x.g=y.g;return}}x.g=id++});
  const name=S.map(()=>''),cnt={},lastAt={};
  const od=order(bars);let pv=-1;for(const i of od){const k=S.findIndex(x=>x.s===i);if(k>=0){cnt[S[k].g]=(cnt[S[k].g]||0)+1;lastAt[S[k].g]=pv=pv+1}}
  if(voc){const vs=S.filter(x=>x.v),fv=S.findIndex(x=>x.v),lv=S.length-1-[...S].reverse().findIndex(x=>x.v);
    const gs=[...new Set(vs.map(x=>x.g))],co=gs.filter(q=>cnt[q]>1).sort((a,b)=>cnt[b]-cnt[a]||lastAt[b]-lastAt[a])[0],ve=gs.find(q=>q!==co);
    S.forEach((x,i)=>{name[i]=!x.v?(i<fv?'인트로':i>lv?'아웃트로':'간주'):x.g===co?'코러스':x.g===ve?'벌스':i===S.length-1?'아웃트로':cnt[x.g]>1&&S.some((y,j)=>y.g===x.g&&S[j+1]&&S[j+1].g===co)?'프리코러스':'브리지'})}
  else{S.forEach((x,i)=>name[i]=String.fromCharCode(65+x.g%26))}
  return S.map((x,i)=>({s:x.s,l:x.l,g:x.g,name:name[i]}))}
// 마디별 박자와 템포를 앞에서부터 이어받기
function carry(bars,tempo){let t=[4,4],q=tempo;return bars.map(b=>{if(b.time)t=b.time;if(b.tempo)q=b.tempo;return{time:t,tempo:q}})}
// pdf.js 글자 목록을 같은 높이끼리 이어 붙인다
function lines(tc,view){const H=view[3]-view[1],L=[];for(const i of (tc&&tc.items)||[]){if(!i.str||!i.str.trim())continue;L.push({s:i.str,x:i.transform[4]-view[0],y:H-(i.transform[5]-view[1]),w:i.width||0})}
  L.sort((a,b)=>Math.abs(a.y-b.y)<3?a.x-b.x:a.y-b.y);const o=[];for(const t of L){const c=o[o.length-1];if(c&&Math.abs(c.y-t.y)<3&&t.x-c.e<14&&t.x>=c.x){c.s+=(t.x-c.e>1.5?' ':'')+t.s;c.e=t.x+t.w}else o.push({s:t.s,x:t.x,y:t.y,e:t.x+t.w})}return o}
const api={lines,shapes,raster,enc,load,read,page,merge,order,nums,form,toText,fromText,carry};
if(typeof module!=='undefined')module.exports=api;else root.Engine=api;
})(this);
