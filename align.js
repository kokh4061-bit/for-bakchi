// 음원의 템포와 첫 박을 악보(템포, 코드)에 맞춰 찾는다
(function(root){
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){let t=re[i];re[i]=re[j];re[j]=t;t=im[i];im[i]=im[j];im[j]=t}}
  for(let l=2;l<=n;l<<=1){const a=-2*Math.PI/l,wr=Math.cos(a),wi=Math.sin(a),h=l>>1;for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let k=0;k<h;k++){const p=i+k,q=p+h,xr=re[q]*cr-im[q]*ci,xi=re[q]*ci+im[q]*cr;re[q]=re[p]-xr;im[q]=im[p]-xi;re[p]+=xr;im[p]+=xi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function stft(x,N,H,fn){const w=Float32Array.from({length:N},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/N)),re=new Float64Array(N),im=new Float64Array(N),F=Math.floor(x.length/H);
  for(let f=0;f<F;f++){const s=f*H-N/2;for(let i=0;i<N;i++){re[i]=(x[s+i]||0)*w[i];im[i]=0}fft(re,im);fn(f,re,im)}return F}
function onset(x,sr){const N=1024,H=256,F=Math.floor(x.length/H),o=new Float32Array(F);let p=new Float32Array(N/2);
  stft(x,N,H,(f,re,im)=>{let s=0;for(let k=1;k<N/2;k++){const v=Math.log1p(50*Math.hypot(re[k],im[k])),d=v-p[k];if(d>0&&f)s+=d;p[k]=v}o[f]=s});
  const W=43,c=new Float64Array(F+1);for(let i=0;i<F;i++)c[i+1]=c[i]+o[i];const r=new Float32Array(F);let m=0;for(let i=0;i<F;i++){const a=Math.max(0,i-W),b=Math.min(F,i+W);r[i]=Math.max(0,o[i]-(c[b]-c[a])/(b-a));m=Math.max(m,r[i])}
  return{v:r.map(q=>q/(m||1)),fr:sr/H}}
function chroma(x,sr){const N=4096,H=2048,C=[];const pc=new Int8Array(N/2).fill(-1);for(let k=1;k<N/2;k++){const f=k*sr/N;if(f>65&&f<1400)pc[k]=((Math.round(12*Math.log2(f/440))+69)%12+12)%12}
  stft(x,N,H,(f,re,im)=>{const c=new Float32Array(12);for(let k=1;k<N/2;k++)if(pc[k]>=0)c[pc[k]]+=Math.sqrt(Math.hypot(re[k],im[k]));const mn=Math.min(...c);let n=0;for(let i=0;i<12;i++){c[i]-=mn;n+=c[i]*c[i]}n=Math.sqrt(n)||1;for(let i=0;i<12;i++)c[i]/=n;C.push(c)});return{C,fr:sr/H}}
const ROOT={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function triad(s){const m=/^([A-G])([b#]?)(.*)$/.exec(s.split('/')[0]);if(!m)return null;const r=(ROOT[m[1]]+(m[2]==='b'?11:m[2]==='#'?1:0))%12,q=m[3],mi=/^m/.test(q),su=/sus/.test(q),di=/^d/.test(q);return[r,(r+(su?5:mi||di?3:4))%12,(r+(di?6:7))%12]}
// marks: [{t,d,c}] 악보 시간(초, 악보 템포 기준), 코드
function align(x,sr,tempo,marks){const dur=x.length/sr,O=onset(x,sr),n=O.v.length,at=t=>{const p=t*O.fr,i=p|0;return i<0||i+1>=n?0:O.v[i]+(O.v[i+1]-O.v[i])*(p-i)};
  let pk=0;for(let i=0;i<x.length;i+=7)pk=Math.max(pk,Math.abs(x[i]));let fs=0;while(fs<x.length&&Math.abs(x[fs])<pk*.03)fs++;fs/=sr;
  const comb=(b,o,a,z)=>{const st=30/b;let s=0,c=0;for(let t=o+Math.ceil((a-o)/st)*st;t<z;t+=st){s+=at(t);c++}return c?s/c:0};
  let B=[-1,tempo,0];const tryB=(b,step,lo,hi)=>{for(let o=lo;o<hi;o+=step){const s=comb(b,o,0,dur-2);if(s>B[0])B=[s,b,o]}};
  for(let b=tempo*.96;b<=tempo*1.04;b+=tempo*.0002)tryB(b,.012,0,30/b);
  const b0=B[1],o0=B[2];for(let b=b0-tempo*.0003;b<=b0+tempo*.0003;b+=tempo*.00005)tryB(b,.003,o0-.018,o0+.018);
  if(Math.abs(B[1]-tempo)<tempo*.0004){const k=B[2];B=[-1,tempo,k];tryB(tempo,.002,k-.03,k+.03)}
  let sum=0;for(const v of O.v)sum+=v;const strength=B[0]/(sum/n||1),bpm=B[1],st=30/bpm;
  // 구간별로 격자에서 얼마나 벗어나는지
  let drift=0;for(let a=0;a+16<dur;a+=16){let m=[-1,0];for(let d=-.14;d<=.14;d+=.005){const s=comb(bpm,B[2]+d,a,a+16);if(s>m[0])m=[s,d]}drift=Math.max(drift,Math.abs(m[1]))}
  // 격자 위 후보 가운데 코드가 가장 잘 맞는 첫 박
  const M0=marks.length,K=tempo/bpm,M=marks.map(m=>({...m,p:triad(m.c)})).filter(m=>m.p);let off=null,by='sound',marg=0,shift=0;
  // 8분 격자는 박과 '박 사이'를 구분하지 못한다 → 4분 격자에서 더 센 쪽을 박으로 정하고, 첫 박 후보는 박 위에서만 고른다
  {const q=(o)=>{let v=0,c=0;for(let t=o+Math.ceil((0-o)/(2*st))*2*st;t<dur-2;t+=2*st){v+=at(t);c++}return c?v/c:0};if(q(B[2]+st)>q(B[2])*1.05)B[2]+=st}
  const c0=2*Math.ceil((fs-(M0>=8?24:4)*st-B[2])/st/2),c1=Math.floor((Math.min(dur*.5,fs+45)-B[2])/st);
  if(M.length>=8){const X=chroma(x,sr),cum=[new Float64Array(12)];for(const c of X.C){const p=cum[cum.length-1],q=new Float64Array(12);for(let i=0;i<12;i++)q[i]=p[i]+c[i];cum.push(q)}
    // 반음 내림 튜닝·카포·다른 키 음원이면 악보 코드 이름과 실제 소리가 어긋난다 → 12개 키를 모두 맞춰 보고 가장 잘 맞는 키로 고른다
    const R=[];for(let k=c0;k<=c1;k+=2){const o=B[2]+k*st,s=new Float64Array(12);let w=0;for(const m of M){const a=Math.round((o+m.t*K)*X.fr),z=Math.round((o+(m.t+m.d)*K)*X.fr);w+=m.d;if(a<0||z>=cum.length||z<=a)continue;const v=new Float64Array(12);let l=0;for(let i=0;i<12;i++){v[i]=(cum[z][i]-cum[a][i])/(z-a);l+=v[i]*v[i]}const nl=Math.sqrt(3*l||1);for(let tr=0;tr<12;tr++){let e=0;for(const q of m.p)e+=v[(q+tr)%12];s[tr]+=m.d*e/nl}}for(let tr=0;tr<12;tr++)R.push([s[tr]/w,o,k,tr])}
    {const tb=new Float64Array(12);for(const r of R)tb[r[3]]=Math.max(tb[r[3]],r[0]);let bt=0;for(let tr=1;tr<12;tr++)if(tb[tr]>tb[bt]+1e-9)bt=tr;for(let i=R.length-1;i>=0;i--)if(R[i][3]!==bt)R.splice(i,1);shift=bt>6?bt-12:bt}
    R.sort((a,b)=>b[0]-a[0]);if(R.length){off=R[0][1];by='chord';marg=R[0][0]-(R.find(r=>Math.abs(r[2]-R[0][2])>2)||[0])[0]}}
  if(off===null){let k=Math.round((fs-B[2])/st/2)*2;off=B[2]+k*st}
  return{off:Math.round(off*1000)/1000,bpm:Math.round(bpm*100)/100,drift,strength,by,marg,shift,first:fs,dur}}
// ---- 악보 없이: 템포, 첫 박, 마디, 송폼 ----
const mid=(a)=>{const b=Array.from(a).sort((x,y)=>x-y);return b[b.length>>1]||0};
function features(x,sr){const O=onset(x,sr),N=1024,H=256,F=Math.floor(x.length/H),low=new Float32Array(F),B=10,env=[];let p=0;
  stft(x,N,H,(f,re,im)=>{let l=0;const e=new Float32Array(B);for(let k=1;k<N/2;k++){const m=Math.hypot(re[k],im[k]);if(k<8)l+=m;const b=Math.min(B-1,Math.floor(Math.log2(k)*B/9));e[b]+=m}l=Math.log1p(20*l);low[f]=f?Math.max(0,l-p):0;p=l;for(let i=0;i<B;i++)e[i]=Math.log1p(e[i]);env.push(e)});
  let m=0;for(const v of low)m=Math.max(m,v);for(let i=0;i<F;i++)low[i]/=m||1;
  let pk=0;for(let i=0;i<x.length;i+=7)pk=Math.max(pk,Math.abs(x[i]));let fs=0,ls=x.length-1;while(fs<x.length&&Math.abs(x[fs])<pk*.03)fs++;while(ls>0&&Math.abs(x[ls])<pk*.01)ls--;
  return{on:O.v,fr:O.fr,low,env,ch:chroma(x,sr),first:fs/sr,last:ls/sr,dur:x.length/sr}}
function tempo(F){const v=F.on,n=v.length,ac=l=>{const q=l*F.fr,i=q|0,f=q-i;let s=0;for(let t=0;t+i+1<n;t+=1)s+=v[t]*(v[t+i]*(1-f)+v[t+i+1]*f);return s/(n-i)};
  const at=t=>{const p=t*F.fr,i=p|0;return i<0||i+1>=n?0:v[i]+(v[i+1]-v[i])*(p-i)},lo=t=>{const i=Math.round(t*F.fr);return Math.max(F.low[i-1]||0,F.low[i]||0,F.low[i+1]||0)};
  const cand=[];let best=[-1,100];for(let b=58;b<=200;b*=1.006){const L=60/b,s=(ac(L)+.6*ac(2*L)+.5*ac(4*L)+.3*ac(L/2))*Math.exp(-.5*(Math.log2(b/112)/.75)**2);cand.push([s,b]);if(s>best[0])best=[s,b]}
  const comb=(b,o,a,z,st)=>{let s=0,c=0;for(let t=o+Math.ceil((a-o)/st)*st;t<z;t+=st){s+=at(t);c++}return c?s/c:0},E=F.last-1;
  // 후보 템포마다 실제 박 격자에 맞춰 보고 고른다
  {const top=cand.filter((c,i)=>(!i||c[0]>=cand[i-1][0])&&(i===cand.length-1||c[0]>cand[i+1][0])).sort((a,b)=>b[0]-a[0]).slice(0,6);let m=-1;for(const[,c]of top){let q=0;for(let b=c*.99;b<=c*1.01;b+=c*.0004)for(let o=0;o<60/b;o+=.016){const z=F.first+Math.min(90,E-F.first),v=comb(b,o,F.first,z,60/b)+.6*comb(b,o,F.first,z,30/b)+.4*comb(b,o,F.first,z,15/b);if(v>q)q=v}q*=Math.exp(-.5*(Math.log2(c/105)/.9)**2);if(q>m){m=q;best=[0,c]}}}
  let R=[-1,best[1],0];const go=(b,step,l,h)=>{for(let o=l;o<h;o+=step){const s=comb(b,o,F.first,E,60/b)+.5*comb(b,o,F.first,E,30/b);if(s>R[0])R=[s,b,o]}},c=best[1];
  for(let b=c*.985;b<=c*1.015;b+=c*.0002)go(b,.012,0,60/b);{const b0=R[1],o0=R[2];for(let b=b0*.9997;b<=b0*1.0003;b+=b0*.00005)go(b,.003,o0-.018,o0+.018)}
  {const r=Math.round(R[1]);if(Math.abs(R[1]-r)<r*.0004){const o=R[2];R=[-1,r,o];go(r,.002,o-.03,o+.03)}}
  // 빠른 곡을 절반 템포로 잡는 실수 바로잡기: 킥(저음)과 스네어(고음)가 박과 '박 사이'에 엇갈려 실리면 실제 박은 두 배다
  // (제대로 잡은 곡은 박 위가 저음·고음 모두 세고, 박 사이는 둘 다 약하다)
  {const b0=R[1],st0=60/b0;if(b0*2>=120&&b0*2<=215&&F.env&&F.env.length>8){const E=F.env,n=E.length,lo=new Float32Array(n),hi=new Float32Array(n);
    for(let f=1;f<n;f++){let l=0,h=0;for(let k=0;k<E[f].length;k++){const d=Math.expm1(E[f][k])-Math.expm1(E[f-1][k]);if(d>0){if(k<=3)l+=d;else if(k>=5)h+=d}}lo[f]=l;hi[f]=h}
    const pk=(a,t)=>{const i=Math.round(t*F.fr);let m=0;for(let j=i-2;j<=i+2;j++)if(j>=0&&j<n&&a[j]>m)m=a[j];return m};
    let L0=0,L1=0,H0=0,H1=0,c=0;for(let t=R[2]+Math.ceil((F.first-R[2])/st0)*st0;t+st0<F.last-1;t+=st0){L0+=pk(lo,t);L1+=pk(lo,t+st0/2);H0+=pk(hi,t);H1+=pk(hi,t+st0/2);c++}
    const lr=L0/(L1||1e-9),hr=H0/(H1||1e-9);
    if(c>16&&(lr<1.3&&hr>1.6||lr>.77&&hr<.6)){const c2=b0*2;R=[-1,c2,R[2]];for(let b=c2*.998;b<=c2*1.002;b+=c2*.0001)go(b,.004,R[2]-st0/2-.02,R[2]+.02);
      const r=Math.round(R[1]);if(Math.abs(R[1]-r)<r*.0006){const o=R[2];R=[-1,r,o];go(r,.002,o-.02,o+.02)}}}}
  const bpm=R[1],st=60/bpm;let sum=0;for(const q of v)sum+=q;const strength=comb(bpm,R[2],F.first,E,st)/(sum/n||1);
  let drift=0;for(let a=F.first;a+16<F.last;a+=16){let m=[-1,0];for(let d=-.14;d<=.14;d+=.005){const s=comb(bpm,R[2]+d,a,a+16,st/2);if(s>m[0])m=[s,d]}drift=Math.max(drift,Math.abs(m[1]))}
  return{bpm:Math.round(bpm*100)/100,phase:R[2],strength,drift,...down(F,bpm,R[2])}}
const avg=(C,a,z,d)=>{const r=new Float64Array(d);a=Math.max(0,Math.round(a));z=Math.min(C.length,Math.max(a+1,Math.round(z)));for(let i=a;i<z;i++)for(let k=0;k<d;k++)r[k]+=C[i][k];for(let k=0;k<d;k++)r[k]/=z-a||1;return r};
const cos=(a,b)=>{let s=0,x=0,y=0;for(let i=0;i<a.length;i++){s+=a[i]*b[i];x+=a[i]*a[i];y+=b[i]*b[i]}return s/Math.sqrt(x*y||1)};
// 화음이 바뀌고 저음이 실리는 박을 마디 첫 박으로 본다
function down(F,bpm,ph,n=4){const st=60/bpm,k0=Math.ceil((F.first-.12-ph)/st),sc=new Float64Array(n),ct=new Float64Array(n),C=F.ch.C,fr=F.ch.fr;const lw=[];
  for(let k=k0;ph+(k+2)*st<F.last;k++){const t=ph+k*st;lw.push(F.low[Math.round(t*F.fr)]||0)}const lm=lw.reduce((a,b)=>a+b,0)/(lw.length||1)||1;
  for(let k=k0+2,j=2;ph+(k+2)*st<F.last;k++,j++){const t=ph+k*st,D=q=>1-cos(avg(C,(t-q*st)*fr,t*fr,12),avg(C,t*fr,(t+q*st)*fr,12)),i=(k-k0)%n;sc[i]+=D(1)+D(2)+.01*lw[j]/lm;ct[i]++}
  let b=0;for(let i=0;i<n;i++){sc[i]/=ct[i]||1;if(Math.abs(ph+(k0+i)*st-F.first)<.2*st)sc[i]+=.015;if(sc[i]>sc[b])b=i}let off=ph+(k0+b)*st;if(off-F.first>.35*st)off-=n*st;return{off:Math.round(off*1000)/1000,dscore:Array.from(sc,v=>+v.toFixed(3))}}
const PW={c:.65,r:.6,e:.16,t:.36};
// 마디 시작 시각 목록 -> 구간 [{s,l,g}]
function sections(F,ts){const n=ts.length-1;if(n<8)return[];const C=F.ch.C,cr=F.ch.fr,er=F.fr,X=[],T=[];
  for(let i=0;i<n;i++){const a=ts[i],z=ts[i+1],q=(z-a)/4,h=[];for(let k=0;k<4;k++)h.push(...avg(C,(a+k*q)*cr,(a+(k+1)*q)*cr,12));X.push(h);T.push(avg(F.env,a*er,z*er,10))}
  const mu=d=>{const D=d[0].length;for(let k=0;k<D;k++){let m=0,s=0;for(const r of d)m+=r[k];m/=d.length;for(const r of d)s+=(r[k]-m)**2;s=Math.sqrt(s/d.length)||1;for(const r of d)r[k]=(r[k]-m)/(d===T?s:1)}};mu(X);mu(T);
  const S=Array.from({length:n},(_,i)=>Float64Array.from({length:n},(_,j)=>{let d=0;for(let k=0;k<10;k++)d+=(T[i][k]-T[j][k])**2;return PW.c*cos(X[i],X[j])+(1-PW.c)*(2*Math.exp(-d/14)-1)}));
  // 대각선 방향 평균: 같은 진행이 나란히 이어지는 정도
  const path=(a,b,l)=>{let s=0;for(let i=0;i<l;i++)s+=S[a+i][b+i];return s/l},nov=new Float64Array(n+1);
  for(let b=2;b<=n-2;b++){let s=0,c=0;for(let i=1;i<=4;i++)for(let j=1;j<=4;j++){if(b-i<0||b+j-1>=n)continue;const w=Math.exp(-((i-1)**2+(j-1)**2)/12);let g=0,m=0;if(b-j>=0){g+=S[b-i][b-j];m++}if(b+i-1<n){g+=S[b+i-1][b+j-1];m++}s+=w*(g/(m||1)-S[b-i][b+j-1]);c+=w}nov[b]=s/(c||1)}
  // 반복이 시작되거나 끝나는 마디에 점수를 더한다
  const rep=new Float64Array(n+1);for(let d=4;d<n;d++)for(let i=0;i+d<n;){let l=0;while(i+d+l<n&&S[i+l][i+d+l]>.45)l++;if(l>=4){for(const e of[i,i+d,i+l,i+d+l])if(e>0&&e<n)rep[e]+=Math.min(l,10)/10}i+=l+1}
  const rm=Math.max(...rep)||1,nm=Math.max(...nov)||1,w=Array.from(nov,(v,i)=>Math.max(0,v)/nm+PW.r*rep[i]/rm);
  // 길이 4~16마디, 4·8마디를 선호하는 최적 나누기
  const D=new Float64Array(n+1).fill(-1e9),P=new Int32Array(n+1);D[0]=0;const srt=w.slice(2,n-1).sort((a,b)=>a-b),th=srt[Math.floor(srt.length*.72)]||0;
  for(let e=3;e<=n;e++)for(let l=3;l<=16&&l<=e;l++){const s=e-l;if(D[s]<-1e8)continue;const L=l===8?PW.e:l===4?.06:l===16?.02:l%4===0?.05:l===7?-.02:-.12;let h=0;for(let i=s;i<e;i++)for(let j=i+1;j<e;j++)h+=S[i][j];h/=l*(l-1)/2;const v=D[s]+(e<n?w[e]-th:0)+L+.15*h-.05;if(v>D[e]){D[e]=v;P[e]=s}}
  const cut=[];for(let e=n;e>0;e=P[e])cut.unshift(P[e]);const R=cut.map((s,i)=>({s,l:(cut[i+1]??n)-s}));let g=0;
  R.forEach((x,i)=>{let b=PW.t||.42,h=null;for(const y of R.slice(0,i)){const m=Math.min(x.l,y.l);if(m<Math.max(x.l,y.l)*.45)continue;for(let f=-1;f<=1;f++){const q=x.s+Math.max(0,f),u=y.s+Math.max(0,-f),k=Math.min(m,n-q,n-u);if(k<3)continue;const v=path(q,u,k)-(f?.03:0);if(v>b){b=v;h=y}}}x.g=h?h.g:g++});return R}
const api={align,triad,features,tempo,down,sections,PW};if(typeof module!=='undefined')module.exports=api;else root.Align=api})(this);
