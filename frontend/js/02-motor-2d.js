/* V.DIAS R4.8.43 — correções do motor 2D: braços rígidos, contorno sem serrilhado, fidelidade geométrica. */
(function(){if(typeof vd39Warp!=='function'||typeof vd39Measure!=='function')return;

/* R4.8.41: contorno real do corpo-base (lido uma vez por vista e guardado). */
const vd41Contours=new WeakMap();
function vd41Contour(meta,im,v){let byV=vd41Contours.get(meta);if(!byV){byV={};vd41Contours.set(meta,byV);}if(byV[v])return byV[v];
 const W=im.naturalWidth||im.width,H=im.naturalHeight||im.height,cv=vd39Canvas(W,H),cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0,W,H);const px=cx.getImageData(0,0,W,H).data;
 const side=v%2===1,R=meta.views[v].regions,cen=i=>R[i]&&R[i].visible?(R[i].x0+R[i].x1)/2*W:null;
 const lin=(arr,yy)=>{if(yy<=arr[0][0])return arr[0][1];for(let j=1;j<arr.length;j++)if(yy<=arr[j][0]){const t=(yy-arr[j-1][0])/(arr[j][0]-arr[j-1][0]);return arr[j-1][1]+(arr[j][1]-arr[j-1][1])*t;}return arr[arr.length-1][1];};
 const AL=[],AR=[];for(const i of [1,2,3,4,5])if(R[i]&&R[i].visible){AL.push([R[i].y,R[i].x0]);AR.push([R[i].y,R[i].x1]);}
 const TH=[10,11].filter(i=>R[i]&&R[i].visible).sort((p,q)=>(R[p].x0+R[p].x1)-(R[q].x0+R[q].x1));if(TH.length){AL.push([R[TH[0]].y,R[TH[0]].x0]);const r=side?TH[0]:TH[TH.length-1];AR.push([R[r].y,R[r].x1]);}
 if(AL.length<2)return byV[v]=null;
 const ya=Math.floor(.25*H),yb=Math.min(H-1,Math.ceil(.62*H)),L=new Float32Array(H).fill(NaN),Rt=new Float32Array(H).fill(NaN),gL=new Float32Array(H).fill(0),gR=new Float32Array(H).fill(0);
 for(let y=ya;y<=yb;y++){const runs=[];let s=-1,gap=0;for(let x=0;x<W;x++){const on=px[(y*W+x)*4]>9;if(on){if(s<0)s=x;gap=0;}else if(s>=0){if(++gap>2){if(x-gap-s>=2)runs.push([s,x-gap]);s=-1;gap=0;}}}if(s>=0)runs.push([s,W-1]);if(!runs.length)continue;
  const yy=y/H,eL=lin(AL,yy)*W,eR=lin(AR,yy)*W;let bl=null,br=null,dl=1e9,dr=1e9;
  for(let j=0;j<runs.length;j++){const d1=Math.abs(runs[j][0]-eL),d2=Math.abs(runs[j][1]+1-eR);if(d1<dl){dl=d1;bl=j;}if(d2<dr){dr=d2;br=j;}}
  if(dl<=.035*W){L[y]=runs[bl][0]/W;gL[y]=bl>0?(runs[bl][0]-runs[bl-1][1])/W:1;}
  if(dr<=.035*W){Rt[y]=(runs[br][1]+1)/W;gR[y]=br<runs.length-1?(runs[br+1][0]-runs[br][1])/W:1;}}
 // rastreio de continuidade a partir do quadril: rejeita saltos (mão/braço encostando no tronco)
 const track=A=>{const y5=Math.round((R[5]?.y||.48)*H),lim=3.2/W;for(const dir of [-1,1]){let prev=A[y5];for(let y=y5+dir;y>=ya&&y<=yb;y+=dir){if(isNaN(prev)){prev=A[y];continue;}if(isNaN(A[y])||Math.abs(A[y]-prev)>lim){A[y]=NaN;}else prev=A[y];}}
  let last=-1;for(let y=ya;y<=yb;y++){if(isNaN(A[y]))continue;if(last>=0&&y-last>1)for(let k=last+1;k<y;k++)A[k]=A[last]+(A[y]-A[last])*(k-last)/(y-last);last=y;}};
 const smooth=A=>{const B=Float32Array.from(A),r=3;for(let y=ya;y<=yb;y++){const w=[];for(let d=-r;d<=r;d++){const q=y+d;if(q>=ya&&q<=yb&&!isNaN(A[q]))w.push(A[q]);}if(w.length){w.sort((a,b)=>a-b);B[y]=w[w.length>>1];}}
  for(let y=ya;y<=yb;y++){let s=0,n=0;for(let d=-2;d<=2;d++){const q=y+d;if(q>=ya&&q<=yb&&!isNaN(B[q])){s+=B[q];n++;}}if(n)A[y]=s/n;}};
 track(L);track(Rt);smooth(L);smooth(Rt);return byV[v]={ya,yb,H,L,R:Rt,gL,gR};}
window.vd41Contour=vd41Contour;
vd39Warp=function(meta,im,model,v,W,H,h,scale,post){
 const c=vd39Canvas(W,H),ctx=c.getContext('2d'),view=meta.views[v],side=v%2===1,dh=h*650/630,dw=480*meta.height/630*scale,x0=(W-dw)/2,y0=H-10-h-dh*10/650;
 const groups=new Map(),targets=[];
 for(let i=0;i<14;i++){
  const r=view.regions[i];if(!r.visible)continue;
  const a=r.x0,b=r.x1;if(b-a<.004)continue;
  const width=vd39Clamp((side?model[i].depth:model[i].width)*scale/dw,(b-a)*(i>=6?.5:.6),(b-a)*(i>=6?1.9:1.6));/* RC5: braços e pernas podem afinar/engrossar mais que o tronco */
  const center=(a+b)/2;let l=center-width/2,rr=center+width/2;
  // Side abdomen grows predominantly anteriorly, not into the back.
  if(side&&i===4){const d=width-(b-a);const front=v===1?1:-1;const projection=vd39Clamp((model[i].depth/model[i].width-.82)*.18,-.035,.045);
 l=a-(v===1?.22:.78)*d+front*projection*(b-a);rr=l+width;}
  if(!groups.has(r.y))groups.set(r.y,[]);groups.get(r.y).push({a,b,l,rr,i,r,y:r.y}); 
 }
 // R4.8.40: braços rígidos (frente/costas). O braço inteiro acompanha o deslocamento do ombro,
 // em vez de ser esticado pelas bordas da cintura/quadril (causava "quebra" no cotovelo).
 const arms=[];
 if(!side){
  const sh=[...groups.values()].flat().find(o=>o.i===1);
  if(sh){
   const sL=sh.l-sh.a,sR=sh.rr-sh.b,mid=(sh.a+sh.b)/2,armRows=[...groups.values()].flat().filter(o=>o.i>=6&&o.i<=9);
   for(const sideK of [-1,1]){
    const pts=armRows.filter(o=>(o.a+o.b)/2<mid===(sideK<0)).sort((p,q)=>p.y-q.y);if(!pts.length)continue;
    const s=sideK<0?sL:sR;
    const at=y=>{if(pts.length===1)return [pts[0].a,pts[0].b];let p=pts[0],q=pts[pts.length-1];for(let j=1;j<pts.length;j++)if(y<=pts[j].y){p=pts[j-1];q=pts[j];break;}const t=(y-p.y)/Math.max(.001,q.y-p.y);return [p.a+(q.a-p.a)*t,p.b+(q.b-p.b)*t];};
    const A={s,at,y0:sh.y+.02,y1:Math.min(.6,pts[pts.length-1].y+.17),k:0,sideK};
    // afastamento contínuo desde o ombro quando o tronco/quadril mais largo encostaria no braço
    for(const [y,g] of groups){if(y<=A.y0||y>=A.y1)continue;const tor=g.filter(o=>(o.i>=1&&o.i<=5)||o.i===10||o.i===11);if(!tor.length)continue;const [ap,aq]=at(y);
     const need=sideK<0?(aq+s)-(Math.min(...tor.map(o=>o.l))-.008):(Math.max(...tor.map(o=>o.rr))+.008)-(ap+s);if(need>0)A.k=Math.max(A.k,need/(y-A.y0));}
    A.shift=y=>A.s+A.sideK*A.k*Math.max(0,y-A.y0);
    {const f=pts.map(o=>(o.rr-o.l)/(o.b-o.a));/* RC5: a espessura do braço muda aos poucos até o punho, sem ondular */A.fat=y=>{const n=pts.length;if(y<=pts[0].y)return f[0];for(let j=1;j<n;j++)if(y<=pts[j].y)return f[j-1]+(f[j]-f[j-1])*(y-pts[j-1].y)/Math.max(.001,pts[j].y-pts[j-1].y);return 1+(f[n-1]-1)*(1-vd39Smooth((y-pts[n-1].y)/.13));};}
    for(const o of pts){const w=o.rr-o.l,c=(o.a+o.b)/2+A.shift(o.y);o.l=c-w/2;o.rr=c+w/2;}
    arms.push(A);
   }
  }
 }
 const anchors=[[0,[[0,0],[1,1]]],[.105,[[0,0],[1,1]]]];
 for(const [y,g] of groups){
  g.sort((a,b)=>a.a-b.a);for(let j=1;j<g.length;j++){const p=g[j-1],q=g[j];if(q.l<p.rr+.008){const d=p.rr+.008-q.l;p.l-=d/2;p.rr-=d/2;q.l+=d/2;q.rr+=d/2;}}
  const pins=[];
  for(const A of arms)if(y>A.y0&&y<A.y1&&!g.some(o=>o.i>=6&&o.i<=9)){let [p,q]=A.at(y);const S=A.shift(y);/* RC4: no abdômen e no quadril, o pino interno do braço fica no vão real entre o braço e o corpo; sobre a pele, esticava o contorno. */const tr=g.find(o=>o.i===5||o.i===4);if(tr){try{const y1=y-(tr.i===4?.005:0),y2=y+(tr.i===4?.015:.1);const C=vd41Contour(meta,im,v),E=A.sideK<0?C.L:C.R,G=A.sideK<0?C.gL:C.gR;let body=null,hand=null;for(let r=Math.round(y1*C.H);r<=Math.min(C.yb,Math.round(y2*C.H));r++){const e=E[r]*-A.sideK,h=e-G[r];if(isNaN(e)||!(G[r]>.004&&G[r]<.25))continue;body=body===null?e:Math.min(body,e);hand=hand===null?h:Math.max(hand,h);}if(body!==null&&body>hand&&(A.sideK<0?q+.012:.012-p)>body-.012){const mid=hand+(body-hand)*.35,hip=tr,e=body-Math.min(.006,(body-hand)*.3);if(A.sideK<0){q=mid-.012;if(e<hip.a-.002)pins.push([e,hip.l+e-hip.a]);}else{p=-mid+.012;if(-e>hip.b+.002)pins.push([-e,hip.rr-e-hip.b]);}}}catch(_){}}const cx=g.filter(o=>o.i===10||o.i===11);if(cx.length){if(A.sideK<0)q=Math.min(q,Math.min(...cx.map(o=>o.a))-.024);else p=Math.max(p,Math.max(...cx.map(o=>o.b))+.024);if(q-p<.02){if(A.sideK<0)p=q-.02;else q=p+.02;}}{const f=A.fat(y),cc=(p+q)/2,to=g.filter(o=>(o.i>=1&&o.i<=5));let P=cc+S-(cc-p+.012)*f,Q=cc+S+(q+.012-cc)*f;if(to.length){if(A.sideK<0)Q=Math.min(Q,Math.max(q+.012+S,Math.min(...to.map(o=>o.l))-.008));else P=Math.max(P,Math.min(p-.012+S,Math.max(...to.map(o=>o.rr))+.008));}pins.push([vd39Clamp(p-.012,.002,.998),vd39Clamp(P,.002,.998)],[vd39Clamp(q+.012,.002,.998),vd39Clamp(Q,.002,.998)]);}}
  // R4.8.41: margem de arrasto — o tecido logo além da borda medida (flancos, dobras, quadril) acompanha
  // o deslocamento da borda, em vez de ficar parado e formar degrau quando a medida diminui.
  const ed=[...g.flatMap(o=>[o.a,o.b]),...pins.map(q=>q[0])],marg=[];
  for(const o of g){const M=o.i>=1&&o.i<=5?.06:.035;let lb=0,rb=1;for(const e of ed){if(e<o.a-1e-4&&e>lb)lb=e;if(e>o.b+1e-4&&e<rb)rb=e;}
   const mL=Math.min(M,(o.a-lb)*.45),mR=Math.min(M,(rb-o.b)*.45);if(mL>.004)marg.push([o.a-mL,o.l-mL]);if(mR>.004)marg.push([o.b+mR,o.rr+mR]);}
  /* RC5: vão estreito entre duas partes que crescem — sem margens cruzadas (reduzia a coxa) */for(let j=1;j<g.length;j++){const a=g[j-1],b=g[j],w=marg.filter(m=>m[0]>a.b&&m[0]<b.a).sort((m,n)=>m[0]-n[0]);if(w.length>1&&w[w.length-1][1]-w[0][1]<.12*(w[w.length-1][0]-w[0][0]))for(const m of w)marg.splice(marg.indexOf(m),1);}
  const k=vd39Normalize([[0,0],...g.flatMap(o=>[[o.a,o.l],[o.b,o.rr]]),...marg,...pins,[1,1]]);
  anchors.push([y,k]);for(const o of g)targets.push({...o,y,k});
 }
 anchors.push([.91,[[0,0],[1,1]]],[1,[[0,0],[1,1]]]);anchors.sort((a,b)=>a[0]-b[0]);
 const xs=(()=>{const all=[...Array.from({length:21},(_,i)=>i/20),...anchors.flatMap(a=>a[1].map(k=>k[0]))].sort((a,b)=>a-b),o=[];for(const x of all)if(!o.length||x-o[o.length-1]>.006)o.push(x);if(o[o.length-1]<1)o.push(1);return o;})();
 const ys=[...new Set([...Array.from({length:66},(_,i)=>i/65),...anchors.map(a=>a[0])])].sort((a,b)=>a-b);
 // R4.8.41: transição vertical contínua (Hermite monotônica) entre todas as linhas de medida:
 // sem degrau entre cintura, abdômen, quadril, coxa, joelho etc., e sem ultrapassar as medidas.
 const AY=anchors.map(a=>a[0]),VC=new Map();
 function vals(x){let r=VC.get(x);if(!r){r=anchors.map(a=>vd39Map(a[1],x));VC.set(x,r);}return r;}
 let MJy=-1,MJ=1;function map(x,y){const V=vals(x),n=V.length;let j;if(y===MJy)j=MJ;else{j=1;while(j<n-1&&AY[j]<y)j++;MJy=y;MJ=j;}const i0=j-1,i1=j,hh=AY[i1]-AY[i0];if(!(hh>1e-6))return V[i1];
  const t=vd39Clamp((y-AY[i0])/hh,0,1),d=q=>(V[q+1]-V[q])/Math.max(1e-6,AY[q+1]-AY[q]),tan=q=>{if(q<=0)return d(0);if(q>=n-1)return d(n-2);const a=d(q-1),b=d(q);return a*b<=0?0:2*a*b/(a+b);};
  const m0=tan(i0)*hh,m1=tan(i1)*hh,t2=t*t,t3=t2*t;return (2*t3-3*t2+1)*V[i0]+(t3-2*t2+t)*m0+(3*t2-2*t3)*V[i1]+(t3-t2)*m1;}
 // R4.8.41: harmonização da silhueta do tórax à coxa. A borda desenhada é suavizada na vertical
 // (remove dobras, degraus e quinas da sunga) e recolocada exatamente nas larguras medidas.
 let map2=map;
 try{const C=vd41Contour(meta,im,v);if(!C)throw 0;const H=C.H,tg=i=>targets.find(o=>o.i===i);
  const th=[tg(10),tg(11)].filter(o=>o&&o.r.visible).sort((p,q)=>(p.a+p.b)-(q.a+q.b));
  const ancL=[],ancR=[];for(const i of [2,3,4,5]){const o=tg(i);if(o&&o.r.visible){ancL.push([o.y,o.a,o.l]);ancR.push([o.y,o.b,o.rr]);}}
  if(th.length){const l=th[0],r=side?th[0]:th[th.length-1];ancL.push([l.y,l.a,l.l]);ancR.push([r.y,r.b,r.rr]);}
  const build=(A,anc,sgn)=>{if(anc.length<3)return null;anc.sort((p,q)=>p[0]-q[0]);const Y0=Math.max(C.ya,Math.round(anc[0][0]*H)),Y1=Math.min(C.yb,Math.round(anc[anc.length-1][0]*H));if(Y1-Y0<20)return null;
   const lin=(arr,yy)=>{if(yy<=arr[0][0])return arr[0][1];for(let j=1;j<arr.length;j++)if(yy<=arr[j][0]){const t=(yy-arr[j-1][0])/(arr[j][0]-arr[j-1][0]);return arr[j-1][1]+(arr[j][1]-arr[j-1][1])*t;}return arr[arr.length-1][1];};
   const off=anc.map(a=>[a[0],a[1]-(isNaN(A[Math.round(a[0]*H)])?a[1]:A[Math.round(a[0]*H)])]);if(off.some(o=>Math.abs(o[1])>.03))return null;
   const n=Y1-Y0+1,E=new Float32Array(n),Cur=new Float32Array(n);for(let k=0;k<n;k++){const y=Y0+k,yy=y/H;let e=A[y];if(isNaN(e))return null;E[k]=e+lin(off,yy);Cur[k]=map(E[k],yy);}
   const sg=Math.max(4,.03*H),rad=Math.ceil(sg*2.5),Cs=new Float32Array(n);for(let k=0;k<n;k++){let s=0,w=0;for(let d=-rad;d<=rad;d++){const q=Math.min(n-1,Math.max(0,k+d)),g=Math.exp(-.5*(d/sg)**2);s+=Cur[q]*g;w+=g;}Cs[k]=s/w;}
   const corr=anc.map(a=>{const k=Math.min(n-1,Math.max(0,Math.round(a[0]*H)-Y0));return [a[0],Cur[k]-Cs[k]];}),D=new Float32Array(n);
   for(let k=0;k<n;k++){const yy=(Y0+k)/H;D[k]=Cs[k]+lin(corr,yy)-Cur[k];}
   return {Y0,Y1,E,D,g:sgn<0?C.gL:C.gR};};
  const SL=build(C.L,ancL,-1),SR=build(C.R,ancR,1),rin=.06;
  if(SL||SR){const at=(S,yy)=>{const f=yy*H-S.Y0;if(f<0||f>S.Y1-S.Y0)return null;const k=Math.min(S.Y1-S.Y0-1,Math.floor(f)),t=Math.min(1,f-k);return [S.E[k]+(S.E[k+1]-S.E[k])*t,S.D[k]+(S.D[k+1]-S.D[k])*t,S.g[S.Y0+k]];};
   let QY=-1,QL=null,QR=null;map2=(x,y)=>{let m=map(x,y);if(y!==QY){QY=y;QL=SL&&at(SL,y);QR=SR&&at(SR,y);}for(const [q,sg] of [[QL,1],[QR,-1]]){if(!q)continue;const [e,dd,gap]=q,rout=Math.max(.004,Math.min(.04,gap*.8)),dl=sg*dd<0?vd39Clamp(dd,-.6*rout,.6*rout):vd39Clamp(dd,-.5*rin,.5*rin),d=sg*(x-e);
     const w=d>=0?Math.max(0,1-d/rin):Math.max(0,1+d/rout);if(w>0)m+=dl*w;}return m;};}
 }catch(_){map2=map;}
 // RC6. Separação local entre mão e quadril, calibrada na base feminina obesa 480 x 650.
 if(!side && meta.sex==='F' && meta.type==='obeso' && im.width===480 && im.height===650){
  const original=map2,ab=targets.find(o=>o.i===4),hip=targets.find(o=>o.i===5);
  const base=v===0?[[265,141,149,331,337],[275,137,150,329,344],[285,128,145,335,350],[300,119,141,339,360],[315,121,136,344,359],[330,120,133,346,359],[345,121,132,347,359],[365,116,134,345,366]]:[[265,144,148,333,338],[275,135,149,332,345],[285,129,143,339,351],[300,119,138,345,360],[315,120,134,348,360],[330,121,131,350,359],[345,121,130,351,359],[365,116,133,348,367]];
  if(ab&&hip&&arms.length===2){
   let last=-1,knots,mix;
   map2=(x,y)=>{
    const prev=original(x,y),row=y*650;if(row<=265||row>=385)return prev;
    if(last!==y){last=y;mix=vd39Smooth((row-265)/12)*(1-vd39Smooth((row-355)/30));
     let j=1;while(j<base.length-1&&base[j][0]<row)j++;const lo=base[j-1],hi=base[j],f=Math.min(1,(row-lo[0])/(hi[0]-lo[0]));
     const edge=k=>(lo[k]+f*(hi[k]-lo[k]))/480;
     const t=vd39Smooth((y-ab.y)/(hip.y-ab.y)),L=edge(2),R=edge(3),u=edge(1),w=edge(4);
     const left=L+(ab.l-ab.a)*(1-t)+(hip.l-hip.a)*t,right=R+(ab.rr-ab.b)*(1-t)+(hip.rr-hip.b)*t;
     const arm=(A,z)=>{const [a,b]=A.at(y);return z+A.shift(y)+(z-(a+b)/2)*(A.fat(y)-1);};
     const U=Math.min(left-.009,arm(arms[0],u)),V=Math.max(right+.009,arm(arms[1],w));
     knots=vd39Normalize([[0,0],[u-.10,U-.10],[u,U],[L,left],[R,right],[w,V],[w+.10,V+.10],[1,1]]);
    }
    return prev+(vd39Map(knots,x)-prev)*mix;
   };
  }
 }
 function pt(x,y){let p=vd39PostTransform(x0+map2(x,y)*dw,y*dh,dh,W,v,post);return [p[0],p[1]+y0];}
 ctx.fillStyle='#000';ctx.fillRect(0,0,W,H);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
 // Warp using strip mapping for neutral pose; triangles for posture.
 const posed=VD39_POST.some(([k,,min])=>typeof min==='number'&&post[k]!==0);
 const px0=(x,y)=>x0+map2(x,y)*dw;
 {const SS=2,hi=vd39Canvas(W*SS,H*SS),hx=hi.getContext('2d');hx.fillStyle='#000';hx.fillRect(0,0,W*SS,H*SS);hx.imageSmoothingEnabled=true;hx.imageSmoothingQuality='high';hx.setTransform(SS,0,0,SS,0,0);
 const step=2,top=Math.max(0,y0),bot=Math.min(H,y0+dh);
 for(let row=top;row<bot;row+=step){const end=Math.min(row+step,bot),a=vd39Clamp((row-y0)/dh,0,1),b=vd39Clamp((end-y0)/dh,0,1),mid=(a+b)/2;if(b<=a)continue;const dest=xs.map(x=>px0(x,mid));
 for(let i=0;i<xs.length-1;){let j=i+1;
 while(j+1<xs.length){const slope=(dest[j+1]-dest[i])/(xs[j+1]-xs[i]);let ok=true;
 for(let k=i+1;k<=j;k++)if(Math.abs(dest[k]-dest[i]-slope*(xs[k]-xs[i]))>.16){ok=false;break;}
 if(!ok)break;j++;}
 const l=xs[i],r=xs[j],px=dest[i],qx=dest[j];i=j;if(qx-px<.01||qx<0||px>W)continue;
 hx.drawImage(im,l*im.width,a*im.height,(r-l)*im.width,(b-a)*im.height,px,row,qx-px+.35,end-row+.35);}}
 ctx.drawImage(hi,0,0,W,H);}
 if(posed){const neutral=vd39Canvas(W,H);neutral.getContext('2d').drawImage(c,0,0);ctx.fillRect(0,0,W,H);
 const transform=(x,y)=>{const p=vd39PostTransform(x,y-y0,dh,W,v,post);return [p[0],p[1]+y0];};
 const nx=12,ny=28;for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=[i*W/nx,j*H/ny],b=[(i+1)*W/nx,j*H/ny],d=[i*W/nx,(j+1)*H/ny],e=[(i+1)*W/nx,(j+1)*H/ny];const A=transform(...a),B=transform(...b),D=transform(...d),E=transform(...e);vd39Triangle(ctx,neutral,a,b,d,A,B,D);vd39Triangle(ctx,neutral,b,e,d,B,E,D);}}

 return {c,targets,pt,posed,y0,dh,scale};
}
;
window.vd43Geometry=function(c,model,warp,v){
 // R4.8.40: medida geométrica (não lê pixels: a roupa preta se confundia com o fundo).
 // Largura desenhada = distância entre as bordas do corpo-base depois da deformação, em cm.
 const side=v%2===1;
 return model.map((m,i)=>{const t=warp.targets.find(o=>o.i===i),expected=side?m.depth:m.width;let actual=null;
  if(t&&t.r.visible){const A=warp.pt(t.a,t.y),B=warp.pt(t.b,t.y);actual=Math.hypot(B[0]-A[0],B[1]-A[1])/warp.scale;}
  return {...m,expected,actual,error:actual===null?null:(actual/expected-1)*100};});
};
vd39RenderLRU.clear();})();

/* R4.8.43: corpo-base escolhido manualmente na projeção (campo corpo_base; vazio = automático pelas medidas).
   O contorno continua seguindo as medidas; a escolha define textura, definição e distribuição de gordura. */
(function(){if(typeof vd39Rank!=='function'||typeof VD39_TYPES==='undefined')return;const base=vd39Rank;
 vd39Rank=function(av,sex,fat){const r=base(av,sex,fat),t=av&&av.corpo_base;if(!t||VD39_TYPES.indexOf(t)<0)return r;const f=r.find(x=>x.type===t);return [{type:t,score:(f?f.score:0)-100,manual:true},...r.filter(x=>x.type!==t)];};})();
