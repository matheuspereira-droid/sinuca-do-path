const SKD=['cue-00.png','cue-01.png','cue-02.png','cue-03.png','cue-04.png','cue-05.png','cue-06.png','cue-07.png','cue-08.png','cue-09.png','cue-10.png','cue-11.png','cue-12.png','cue-13.png','cue-14.png','cue-15.png','cue-16.png','cue-17.png','cue-18.png','cue-19.png','cue-20.png','cue-21.png','cue-22.png','cue-23.png','cue-24.png','cue-25.png','cue-26.png','cue-27.png','cue-28.png','cue-29.png','cue-30.png','cue-31.png','cue-32.png','cue-33.png','cue-34.png','cue-35.png','cue-36.png','cue-37.png'];
const cv=document.getElementById('c'),ctx=cv.getContext('2d');
const W=800,H=400,R=12,M=34,PR=24,N=5;
const pockets=[[M-8,M-8],[W-M+8,M-8],[M-8,H-M+8],[W-M+8,H-M+8],[W/2,M-12],[W/2,H-M+12]];
const cols=['#f5c400','#1e4fd8','#d62828','#6a2c91','#f77f00','#1b8a3a','#7a1f1f','#111','#f5c400','#1e4fd8','#d62828','#6a2c91','#f77f00','#1b8a3a','#7a1f1f'];
const face=new Image();face.src='ball8-face.jpg';
let balls,turn,scores,moving,shot,drag,over;
let tmMiss=[0,0],tmDl=0,tmIdle=false,tmKey='',bot=false,botBusy=false,online=false,me=0,code='',ref=null,names=['Jogador 1','Jogador 2'],lastShot=0,lastState=0,first=true,amReady=false,curMsg='';
let grp=[null,null],hand=false,hv=null,placing=false,pend=null,fx=[],brkDone=false;
let pc=null,winner=null,gameGen=0,botThink=false;
let tAim=false,tFine=false,fineBase=0,lockA=null,pull=null,mp=null,rackF=999,lastReactId=null,mm=false,mmSel=null;
const MMC=['#d62828','#f5c400'];
const HEAD=210,GN={odd:'LISAS',even:'LISTRADAS'};
const grpOf=n=>n==8?'8':(n<8?'odd':'even');
const rem=g=>balls.filter(b=>b.n&&!b.out&&grpOf(b.n)==g).length;
function rp(){const a=Math.random()*6.283,z=Math.random()*2-1,r=Math.sqrt(1-z*z);return[r*Math.cos(a),r*Math.sin(a),z]}
function mk(x,y,n){return{x,y,vx:0,vy:0,n,out:false,p:rp()}}
function roll(b,dx,dy){
  const d=Math.hypot(dx,dy);if(!d)return;
  const an=d/R,kx=-dy/d,ky=dx/d,c=Math.cos(an),sn=Math.sin(an),p=b.p;
  const cx=ky*p[2],cy=-kx*p[2],cz=kx*p[1]-ky*p[0],kd=kx*p[0]+ky*p[1];
  b.p=[p[0]*c+cx*sn+kx*kd*(1-c),p[1]*c+cy*sn+ky*kd*(1-c),p[2]*c+cz*sn];
}
// ex = bola que esta sendo posicionada (ignorada na checagem); por padrao, a branca
function okPos(x,y,ex){if(ex===undefined)ex=balls[0];return x>M+R&&x<W-M-R&&y>M+R&&y<H-M-R&&!pockets.some(q=>Math.hypot(x-q[0],y-q[1])<PR+R*.5)&&!balls.some(b=>b!==ex&&!b.out&&Math.hypot(b.x-x,b.y-y)<2*R+1)}
// tabelas: perto das caçapas a tabela some (para a bola poder entrar), mas se a bola
// estiver saindo da mesa e se afastando da caçapa, ela volta como se batesse na tabela
function cush(b,hit){
  let q=null,qd=1e9;for(const p of pockets){const d=Math.hypot(b.x-p[0],b.y-p[1]);if(d<qd){qd=d;q=p}}
  const nearP=qd<38,away=nearP&&((q[0]-b.x)*b.vx+(q[1]-b.y)*b.vy)<0;
  if(b.x<M+R&&b.vx<0&&(!nearP||away)){if(!nearP)b.x=M+R;b.vx=-b.vx*.9;hit()}
  if(b.x>W-M-R&&b.vx>0&&(!nearP||away)){if(!nearP)b.x=W-M-R;b.vx=-b.vx*.9;hit()}
  if(b.y<M+R&&b.vy<0&&(!nearP||away)){if(!nearP)b.y=M+R;b.vy=-b.vy*.9;hit()}
  if(b.y>H-M-R&&b.vy>0&&(!nearP||away)){if(!nearP)b.y=H-M-R;b.vy=-b.vy*.9;hit()}
  if(!nearP){b.x=Math.max(M+R,Math.min(W-M-R,b.x));b.y=Math.max(M+R,Math.min(H-M-R,b.y))}
  else{b.x=Math.max(R,Math.min(W-R,b.x));b.y=Math.max(R,Math.min(H-R,b.y))}
}
function canAct(){return rackF>=60&&(!mm||!!mmSel)&&!moving&&!pend&&!over&&!(bot&&turn===1)&&(!online||(turn===me&&amReady))}
function reset(){
  if(st.live&&!over)forfeit();
  gFouls=[0,0];runN=0;runP=-1;winner=null;gameGen++;botThink=false;
  if(mm){resetMM();return}
  if(pr&&pc){resetPC();return}
  balls=[mk(HEAD,H/2,0)];
  const ns=[1,2,3,4,5,6,7,9,10,11,12,13,14,15].sort(()=>Math.random()-.5);ns.splice(4,0,8);
  if((ns[10]<8)===(ns[14]<8)){const j=ns.findIndex((v,i)=>i!==4&&i!==10&&i!==14&&(v<8)!==(ns[14]<8));const t=ns[10];ns[10]=ns[j];ns[j]=t}
  let k=0;
  for(let c=0;c<5;c++)for(let r=0;r<=c;r++){balls.push(mk(520+c*R*1.75,H/2+(r-c/2)*R*2.05,ns[k]));k++}
  rackF=0;for(const b of balls){b.fx=(Math.random()*2-1)*80+40;b.fy=(Math.random()*2-1)*100}
  turn=0;moving=false;shot=null;drag=null;over=false;grp=[null,null];hand=false;hv=null;placing=false;pend=null;fx=[];brkDone=false;
  ui();say(pr?'Treino livre: bata em qualquer bola, sem regras. Use o botão de reiniciar para remontar a mesa.':pn(0)+', é a sua vez! Faça a quebra.');
}
function say(t){curMsg=t;const m=document.getElementById('msg');m.textContent=t;m.classList.remove('pop');void m.offsetWidth;m.classList.add('pop');
  if(/^Falta/.test(t)){banner('FALTA!','#ff5a5a');vib([60,40,60])}
  else if(/^Tempo esgotado/.test(t)){banner('TEMPO!','#ff5a5a');vib([60,40,60])}
  else if(/venceu/.test(t)){banner('VITÓRIA!','#ffd84a');confetti();if(over&&winner!=null){const w=winner;finishGame(w);setTimeout(()=>showEnd(w),1600)}}
  else if(/Seu grupo: (\S+)\./.test(t))banner(RegExp.$1,'#7dffb0');
  else if(/bola 8/.test(t))banner('MIRE NA 8!','#ffb347');
  else if(/^Boa!/.test(t))banner('BOA!','#8dffb0');
}
function ui(){
  if(!over){endEl.hidden=true;endShown=false;statDone=false}
  if(!pr)document.getElementById('p1').style.visibility='';
  const GB={odd:[1,2,3,4,5,6,7],even:[9,10,11,12,13,14,15]};
  const gone=n=>(balls.find(b=>b.n===n)||{}).out;
  for(let i=0;i<2;i++){
    const g=grp[i],nm=pn(i);
    const wb=document.getElementById('w'+i);wb.hidden=!(wins[0]+wins[1]);wb.textContent=wins[i];
    if(pr){prUI(i);continue}
    if(mm){mmUI(i,nm);continue}
    document.getElementById('n'+i).textContent=nm+(online&&me==i?' (você)':'');
    document.getElementById('s'+i).textContent=g?GN[g]+' · faltam '+rem(g):'mesa aberta';
    document.getElementById('p'+i).classList.toggle('on',turn==i);
    document.getElementById('av'+i).style.background='';document.getElementById('av'+i).style.color='';document.getElementById('av'+i).textContent=(bot&&i==1)?'PC':((nm||'?').trim()[0]||'?').toUpperCase();
    document.getElementById('t'+i).innerHTML=g?GB[g].map(n=>'<span class="dot '+(gone(n)?'lit':'dim')+'" style="background:'+cols[n-1]+';--c:'+cols[n-1]+'">'+n+'</span>').join('')+'<span class="dot eight '+(rem(g)==0?'rdy':'dim')+'">8</span>':'';
  }
}
function pos(e){
  const r=cv.getBoundingClientRect();
  return{x:(e.clientX-r.left)*W/r.width,y:(e.clientY-r.top)*H/r.height};
}
cv.addEventListener('pointerdown',e=>{
  if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(x){}}
  if(mm&&!over&&!moving&&!pend&&rackF>=60&&lockA==null&&!pull&&!(bot&&turn===1)&&(!online||(turn===me&&amReady))){
    const q0=pos(e),hb=balls.find(b=>b.o===turn&&!b.out&&Math.hypot(b.x-q0.x,b.y-q0.y)<R+4);
    if(hb){if(hb!==mmSel)mmPick(hb);if(e.pointerType!=='mouse'&&cfg.touchAim!=='classic'){tFine=true;return}cv.setPointerCapture(e.pointerId);drag=pos(e);return}
  }
  if(!canAct())return;
  cv.setPointerCapture(e.pointerId);
  if(hand){hv=pos(e);placing=true;return}
  tFine=e.pointerType!=='mouse'&&cfg.touchAim!=='classic';
  if(tFine){
    const q=pos(e),c0=balls[0];
    if(lockA==null){lockA=Math.atan2(q.y-c0.y,q.x-c0.x);fineBase=lockA;tAim=true;mp=q}
    else pull={x:q.x,y:q.y,d:0};
    return;
  }
  if(e.pointerType!=='mouse'||cfg.aim==='classic'){drag=pos(e);return}
  if(e.button!==0)return;
  const q=pos(e),c0=balls[0];
  if(lockA==null){lockA=Math.atan2(q.y-c0.y,q.x-c0.x);fineBase=lockA;fine.value=0;mp=q}
  else pull={x:q.x,y:q.y,d:0};
});
cv.addEventListener('contextmenu',e=>{e.preventDefault();if(lockA!=null||pull){lockA=null;pull=null}else if(mm)mmSel=null});
addEventListener('keydown',e=>{if(e.key==='Escape'){if(lockA!=null||pull){lockA=null;pull=null}else if(mm)mmSel=null}});
cv.addEventListener('pointermove',e=>{
  const q=pos(e);
  if(tAim&&balls[0]){lockA=Math.atan2(q.y-balls[0].y,q.x-balls[0].x);fineBase=lockA;mp=q;return}
  if(tFine&&pull&&lockA!=null){pull.d=Math.max(0,Math.min(150,(pull.x-q.x)*Math.cos(lockA)+(pull.y-q.y)*Math.sin(lockA)));return}
  if(drag){drag=q;return}
  if(hand){hv=q;return}
  if(e.pointerType!=='mouse'||cfg.aim==='classic')return;
  mp=q;
  if(pull&&lockA!=null)pull.d=Math.max(0,Math.min(150,(pull.x-q.x)*Math.cos(lockA)+(pull.y-q.y)*Math.sin(lockA)));
});
cv.addEventListener('pointercancel',()=>{tAim=false});
cv.addEventListener('pointerup',e=>{
  if(tAim){tAim=false;fineBase=lockA;fine.value=0;return}
  if(placing){
    placing=false;
    if(hv&&okPos(hv.x,hv.y)){balls[0].x=hv.x;balls[0].y=hv.y;hand=false;say('Branca posicionada. Agora mire e dê a tacada!')}
    else say('Posição inválida: fora da mesa ou em cima de outra bola.');
    return;
  }
  if(pull){
    const d=pull.d;pull=null;
    if(d<8)return;
    const cue=balls[0],a=+lockA.toFixed(5),sp=+(d*0.18).toFixed(4);lockA=null;
    if(online){const n=lastShot+1;lastShot=n;ref.update({shot:{seq:n,by:me,a,sp,cx:+cue.x.toFixed(1),cy:+cue.y.toFixed(1),sk:sel,mn:mm?cue.n:null}}).catch(fail)}
    fire(a,sp,sel);return;
  }
  if(!drag)return;
  const cue=balls[0],dx=cue.x-drag.x,dy=cue.y-drag.y,d=Math.min(Math.hypot(dx,dy),150);
  drag=null;
  if(d<8)return;
  const a=+Math.atan2(dy,dx).toFixed(5),sp=+(d*0.18).toFixed(4);
  if(online){const n=lastShot+1;lastShot=n;ref.update({shot:{seq:n,by:me,a,sp,cx:+cue.x.toFixed(1),cy:+cue.y.toFixed(1),sk:sel,mn:mm?cue.n:null}}).catch(fail)}
  fire(a,sp,sel);
});
// no online, só dá para remontar a mesa depois que a partida acabou (revanche)
nv.onclick=()=>{if(online&&!over){say('No online não dá para reiniciar no meio da partida.');return}reset();if(online){const n=lastShot+1;lastShot=n;ref.update({shot:{seq:n,by:me,a:0,sp:0},state:pack(n)}).catch(fail)}};
function rail(){if(shot&&shot.first!=null)shot.rail=true;snd('rail',.35)}
function launch(a,sp,sk){if((bot||(online&&amReady))&&!pr&&!over&&!st.live){st.live={t:tour?1:0};save()}const c=balls[0];c.vx=Math.cos(a)*sp;c.vy=Math.sin(a)*sp;moving=true;shot={pk:[],first:null,rail:false,brk:!brkDone};shake=Math.min(9,sp*.4);zoom=Math.min(.035,sp*.0016);ctrail=[];if(shot.brk)banner('QUEBRA!','#ffd24a');fx.push({k:'stick',x:c.x,y:c.y,a,sk,t:0});snd('cue',sp/25)}
function step(){
  for(let s=0;s<N;s++){
    for(const b of balls){
      if(b.out)continue;
      const dx=b.vx/N,dy=b.vy/N;
      b.x+=dx;b.y+=dy;roll(b,dx,dy);
      for(const q of pockets){
        if(Math.hypot(b.x-q[0],b.y-q[1])<PR){
          b.out=true;b.vx=b.vy=0;
          fx.push({k:'drop',b:{x:b.x,y:b.y,n:b.n,p:b.p,o:b.o},tx:q[0],ty:q[1],t:0});fx.push({k:'glow',x:q[0],y:q[1],t:0});snd('pocket',.9);vib(25);shake+=2;zoom=Math.max(zoom,.012);
          for(let i=0;i<18;i++){const an=Math.random()*6.28,v=1+Math.random()*2.5;fx.push({k:'pt',x:q[0],y:q[1],vx:Math.cos(an)*v,vy:Math.sin(an)*v,t:0})}
          if(shot)shot.pk.push(b.n);
          ui();break;
        }
      }
      if(b.out)continue;
      cush(b,rail);
    }
    for(let i=0;i<balls.length;i++)for(let j=i+1;j<balls.length;j++){
      const a=balls[i],b=balls[j];
      if(a.out||b.out)continue;
      const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d<2*R&&d>0){
        const nx=dx/d,ny=dy/d,ov=(2*R-d)/2;
        a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov;
        const rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;
        if(rv>0){
          a.vx-=rv*nx;a.vy-=rv*ny;b.vx+=rv*nx;b.vy+=rv*ny;
          if(shot&&shot.first==null&&i===0)shot.first=b.n;
          if(rv>2&&fx.length<80){fx.push({k:'hit',x:(a.x+b.x)/2,y:(a.y+b.y)/2,t:0});snd('hit',rv/12)}
        }
      }
    }
  }
  let any=false;
  for(const b of balls){
    if(b.out)continue;
    b.vx*=.985;b.vy*=.985;
    if(Math.hypot(b.vx,b.vy)<.06){b.vx=b.vy=0}else any=true;
  }
  if(moving&&!any){if(online&&turn!==me)moving=false;else endShot()}
}
function endShot(){endShot0();if(online)ref.update({state:pack(lastShot)}).catch(fail)}
function prUI(i){
  const p1=document.getElementById('p1');p1.style.visibility=i===1?'hidden':'';
  if(i===1)return;
  document.getElementById('n0').textContent=pc?'Desafio '+(pc.i+1):'Treino';
  document.getElementById('s0').textContent=pc?'meta '+pc.got+'/'+PCH[pc.i].g+' · tacadas '+pc.shots+'/'+PCH[pc.i].s:'mesa livre · '+balls.filter(b=>b.n&&!b.out).length+' bolas';
  document.getElementById('p0').classList.add('on');
  const av=document.getElementById('av0');av.style.background='';av.style.color='';av.textContent='T';
  document.getElementById('t0').innerHTML='';
}
function endShotPR(){
  const cue=balls[0],sh=shot,pk=sh?sh.pk.slice():[],obj=pk.filter(n=>n>0),scr=pk.includes(0)||cue.out;
  if(cue.out)respot(cue,HEAD,H/2);
  shot=null;brkDone=true;turn=0;
  const left=balls.filter(b=>b.n&&!b.out).length;
  if(pc){pc.shots++;pc.got=pc.n0-left;ui();
    if(pc.got>=PCH[pc.i].g){pcEnd(true);return}
    if(pc.shots>=PCH[pc.i].s){pcEnd(false);return}
    say('Encaçapadas '+pc.got+' de '+PCH[pc.i].g+' · tacada '+pc.shots+' de '+PCH[pc.i].s+(scr?' · a branca voltou ao começo.':'.'));return}
  if(left===0){ui();say('Mesa limpa! Montando outra...');setTimeout(()=>{if(pr&&!moving)reset()},1800);return}
  ui();
  say(scr?'A branca caiu e voltou para o começo da mesa.':obj.length?'Encaçapou '+obj.length+(obj.length>1?' bolas!':' bola!'):'Tente de novo.');
}
function endShot0(){
  moving=false;tmMiss[turn]=0;
  if(pr)return endShotPR();
  if(mm)return endShotMM();
  const cue=balls[0],sh=shot,op=1-turn,g=grp[turn],shooter=turn;
  let pk=sh.pk.slice(),msg='',assigned=false;
  if(sh.brk&&pk.includes(8)){respot(balls.find(b=>b.n==8),520,H/2);pk=pk.filter(n=>n!=8)}
  const scratch=pk.includes(0),obj=pk.filter(n=>n>0);
  const ownDone=g?rem(g)+obj.filter(n=>grpOf(n)==g).length==0:false;
  let why='';
  if(scratch)why='a branca caiu';
  else if(sh.first==null)why='não tocou em nenhuma bola';
  else if(g?(ownDone?sh.first!=8:grpOf(sh.first)!=g):sh.first==8)why='bateu na bola errada primeiro';
  else if(!obj.length&&!sh.rail)why='nenhuma bola tocou a tabela';
  const foul=!!why;
  if(cue.out)respot(cue,HEAD,H/2);
  if(obj.includes(8)){
    over=true;
    const win=!foul&&!!g&&ownDone,w=win?turn:op;winner=w;
    msg='Fim de jogo! '+pn(w)+' venceu '+(win?'':' ('+pn(turn)+(foul?' encaçapou a 8 com falta)':' encaçapou a 8 antes da hora)'));
  }else{
    if(!foul&&!g&&obj.length&&!sh.brk){grp[turn]=grpOf(obj[0]);grp[op]=grp[turn]=='odd'?'even':'odd';assigned=true}
    const gg=grp[turn],cont=!foul&&(gg?obj.some(n=>grpOf(n)==gg):obj.length>0);
    if(foul){turn=op;hand=true;hv=null;msg='Falta ('+why+')! '+pn(turn)+' joga com a branca na mão.'}
    else if(cont)msg='Boa! '+pn(turn)+' joga de novo.'+(assigned?' Seu grupo: '+GN[gg]+'.':'');
    else{turn=op;msg='Vez de '+pn(turn)+'.'}
    if(grp[turn]&&rem(grp[turn])==0)msg+=' Mire na bola 8!';
  }
  trackShot(shooter,foul,obj,sh);brkDone=true;shot=null;ui();say(msg);
}
// sombra e brilho da bola sao iguais para todas: desenhados uma vez numa imagem e reaproveitados
let BSH=null,BOV=null;
function mkBallSprites(){
  const s=SC,r=R;
  BSH=document.createElement('canvas');BSH.width=Math.ceil((4*r+6)*s);BSH.height=Math.ceil((4*r+8)*s);
  let c=BSH.getContext('2d');c.setTransform(s,0,0,s,0,0);
  const sh=c.createRadialGradient(2*r+3,2*r+5,r*.25,2*r+3,2*r+5,r*1.4);sh.addColorStop(0,'rgba(0,0,0,.55)');sh.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=sh;c.fillRect(0,0,4*r+6,4*r+8);
  BOV=document.createElement('canvas');BOV.width=BOV.height=Math.ceil(2*r*s);
  c=BOV.getContext('2d');c.setTransform(s,0,0,s,0,0);
  const x=r,y=r;c.beginPath();c.arc(x,y,r,0,7);c.clip();
  const q=c.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r*1.05);
  q.addColorStop(0,'rgba(255,255,255,.35)');q.addColorStop(.45,'rgba(255,255,255,0)');q.addColorStop(.8,'rgba(0,0,0,.25)');q.addColorStop(1,'rgba(0,0,0,.6)');
  c.fillStyle=q;c.fillRect(0,0,2*r,2*r);
  const bl=c.createRadialGradient(x+r*.55,y+r*.6,0,x+r*.55,y+r*.6,r*.6);bl.addColorStop(0,'rgba(120,255,170,.2)');bl.addColorStop(1,'rgba(120,255,170,0)');
  c.fillStyle=bl;c.fillRect(0,0,2*r,2*r);
  const sp=c.createRadialGradient(x-r*.4,y-r*.45,0,x-r*.4,y-r*.45,r*.5);
  sp.addColorStop(0,'rgba(255,255,255,.95)');sp.addColorStop(.25,'rgba(255,255,255,.5)');sp.addColorStop(1,'rgba(255,255,255,0)');
  c.fillStyle=sp;c.fillRect(0,0,2*r,2*r);
  c.beginPath();c.ellipse(x-r*.3,y-r*.52,r*.34,r*.15,-.5,0,7);c.fillStyle='rgba(255,255,255,.55)';c.fill();
}
function ball(b,sc){
  sc=sc||1;const r=R*sc,x=b.x,y=b.y;
  if(!BSH)mkBallSprites();
  ctx.save();
  ctx.drawImage(BSH,x-2*r,y-2*r,(4*R+6)*sc,(4*R+8)*sc);
  ctx.beginPath();ctx.arc(x,y,r,0,7);ctx.clip();
  if(b.n==8&&!mm&&face.complete&&face.naturalWidth)ctx.drawImage(face,x-r*1.3+b.p[0]*r*.4,y-r*1.3+b.p[1]*r*.4,2.6*r,2.6*r);
  else{
    const stp=!(mm&&b.o!=null)&&b.n>8;
    ctx.fillStyle=stp?'#f6f6f0':((mm&&b.o!=null)?MMC[b.o]:(b.n?cols[b.n-1]:'#f6f6f0'));ctx.fillRect(x-r,y-r,2*r,2*r);
    if(stp){ctx.fillStyle=cols[b.n-1];ctx.fillRect(x-r,y-r*.58,2*r,r*1.16)}
    if(b.n&&!(mm&&b.o!=null)){
      const p=b.p[2]>=0?b.p:[-b.p[0],-b.p[1],-b.p[2]],e=Math.max(.25,p[2]);
      ctx.save();ctx.translate(x+p[0]*r*.8,y+p[1]*r*.8);ctx.scale(e,1);
      ctx.beginPath();ctx.arc(0,0,r*.5,0,7);ctx.fillStyle='#fff';ctx.fill();
      ctx.fillStyle='#000';ctx.font='bold '+Math.round(r*.62)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(b.n,0,.5);
      ctx.restore();
    }
  }
  ctx.drawImage(BOV,x-r,y-r,2*r,2*r);
  ctx.restore();
}
function pn(i){return online?names[i]:(bot&&i==1?(tour&&tourBot?tourBot:'Computador'):'Jogador '+(i+1))}
function fail(e){say('Erro de conexão online. Verifique sua internet.')}
function fire(a,sp,sk){pend={a,sp,sk,d:sp/.18,t:0,T:9}}
function pack(n){return{seq:n,by:me,wn:winner,mm:mm?1:0,balls:balls.map(b=>({x:+b.x.toFixed(2),y:+b.y.toFixed(2),n:b.n,out:b.out,o:b.o})),grp:grp.map(x=>x||''),hand,bd:brkDone,turn,over,msg:curMsg,w:wins.slice(),tm:tmMiss.slice()}}
function applyState(st){
  mm=!!st.mm;mmSel=null;if(online)modeTxt(mm?'Mata-mata · online':'Online');
  rackF=999;balls=st.balls.map(b=>{const q=mk(b.x,b.y,b.n);q.out=b.out;if(b.o!=null)q.o=b.o;return q});grp=(st.grp||['','']).map(x=>x||null);hand=!!st.hand;brkDone=!!st.bd;pend=null;placing=false;hv=null;fx=[];
  turn=st.turn;over=st.over;winner=st.wn==null?null:st.wn;moving=false;shot=null;drag=null;tmMiss=(st.tm||[0,0]).slice();tmIdle=false;
  ui();say(st.msg||'');
}
function onGame(g){
  const ready=!!(g.p[0]&&g.p[1]);
  names=[g.p[0]?g.p[0].name:'Jogador 1',g.p[1]?g.p[1].name:'Aguardando…'];
  roomInfo.textContent='Sala '+code+' · '+(ready?'valendo!':'mande este código para seu amigo');
  if(first){
    first=false;lastReactId=g.react?g.react.id:null;lastShot=g.shot?g.shot.seq:0;lastState=g.state.seq;
    if(g.state.w)wins=g.state.w.slice();applyState(g.state);amReady=ready;
    if(!ready)say('Aguardando seu amigo entrar… código: '+code);
    else if(lastShot===0)say(pn(turn)+', é a sua vez!');
    return;
  }
  if(ready&&!amReady&&lastShot===0&&!moving)say(pn(turn)+', é a sua vez!');
  amReady=ready;
  if(g.react&&g.react.id!==lastReactId){lastReactId=g.react.id;if(g.react.by!==me)showReact(g.react.by,g.react.e)}
  if(g.shot&&g.shot.seq>lastShot){
    lastShot=g.shot.seq;
    if(g.shot.by!==me&&g.shot.sp>0&&!moving&&!pend){if(mm&&g.shot.mn!=null){const mb=balls.find(b=>b.n===g.shot.mn);if(mb)mmPick(mb)}
    if(g.shot.cx!=null){balls[0].x=g.shot.cx;balls[0].y=g.shot.cy;hand=false}fire(g.shot.a,g.shot.sp,g.shot.sk)}
  }
  if(g.state.seq>lastState){lastState=g.state.seq;if(g.state.by!==me){const was=over;applyState(g.state);if(was&&!over)toast('Nova partida (revanche)!')}}
  ui();
}
function getCid(){try{let v=localStorage.getItem('sn_cid');if(!v){v=Math.random().toString(36).slice(2,10);localStorage.setItem('sn_cid',v)}return v}catch(e){return Math.random().toString(36).slice(2,10)}}
const cid=getCid();
function showGame(){
  menu.classList.add('out');
  setTimeout(()=>{menu.hidden=true;menu.classList.remove('out');game.hidden=false;game.classList.add('in');document.body.classList.remove('inmenu');document.body.classList.add('ingame');fit()},320);
}

const SAVEK='sn_save_v1';
const D0=()=>({felt:'green',played:0,wins:0,pocketed:0,online:0,streak:0,bestStreak:0,bestRun:0,bestShot:0,breakPk:0,hardWins:0,cleanWin:0,mmPlayed:0,mmWins:0,mmHard:0,dc:null,dcDone:0,dcStreak:0,dcLast:'',coins:0,pcDone:[],tour:null,tourLv:0,tourTitles:0,loginLast:'',loginDay:0,loginTotal:0,un:['wood'],seen:['wood'],sel:0});
let st=Object.assign(D0(),(()=>{try{return JSON.parse(localStorage.getItem(SAVEK))||{}}catch(e){return{}}})());
if(st.tour&&st.tour.i==null)st.tour=null;
function save(){try{localStorage.setItem(SAVEK,JSON.stringify(st))}catch(e){}}
const SK=[
 {id:'wood',i:0,name:'Madeira Clássica',need:'Disponível desde o início',prog:()=>1,max:1},
 {id:'diamond',i:1,name:'Diamante Negro',need:'Vença o computador no Difícil ou Impossível',prog:s=>s.hardWins,max:1},
 {id:'burl',i:2,name:'Madeira Nobre',need:'Ganhe 3 partidas',prog:s=>s.wins,max:3},
 {id:'silver',i:3,name:'Chamas de Prata',need:'Ganhe 25 partidas',prog:s=>s.wins,max:25},
 {id:'ivory',i:4,name:'Chamas de Marfim',need:'Encaçape 5 bolas seguidas na mesma vez',prog:s=>s.bestRun,max:5},
 {id:'ruby',i:5,name:'Rubi Real',need:'Ganhe uma partida sem cometer nenhuma falta',prog:s=>s.cleanWin,max:1},
 {id:'crown',i:6,name:'Coroa Negra',need:'Ganhe 10 partidas',prog:s=>s.wins,max:10},
 {id:'checker',i:7,name:'Xadrez',need:'Encaçape 3 bolas numa só tacada',prog:s=>s.bestShot,max:3},
 {id:'blue',i:8,name:'Mármore Azul',need:'Ganhe 3 partidas seguidas (sozinho ou online)',prog:s=>s.bestStreak,max:3},
 {id:'green',i:9,name:'Verde Oito',need:'Jogue 1 partida (qualquer modo)',prog:s=>s.played,max:1},
 {id:'leather',i:10,name:'Couro Negro',need:'Encaçape uma bola na quebra',prog:s=>s.breakPk,max:1},
 {id:'marble',i:11,name:'Mármore Branco',need:'Encaçape 100 bolas no total',prog:s=>s.pocketed,max:100},
 {id:'dog',i:12,name:'Pastor Fiel',need:'Jogue 1 partida no multiplayer online',prog:s=>s.online,max:1},
 {id:'path',i:13,name:'PATH — Skin do Admin',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'figo',i:14,name:'Figo',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'pereira',i:15,name:'Pereira',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'guga',i:16,name:'Guga',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'lobs',i:17,name:'Lobs',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'leleco',i:18,name:'Leleco',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'leo',i:19,name:'Leo',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'rosa',i:20,name:'Rosa',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'crespilho',i:21,name:'Crespilho',need:'Skin secreta: só com código',secret:true,prog:()=>0,max:1},
 {id:'mmr',i:22,name:'Duelo Vermelho',need:'Jogue 3 partidas de mata-mata',prog:s=>s.mmPlayed,max:3},
 {id:'mmy',i:23,name:'Duelo Amarelo',need:'Ganhe 3 partidas de mata-mata',prog:s=>s.mmWins,max:3},
 {id:'mmd',i:24,name:'Dois Lados',need:'Ganhe 10 partidas de mata-mata',prog:s=>s.mmWins,max:10},
 {id:'mms',i:25,name:'Mata-mata Supremo',need:'Vença o computador no Difícil ou Impossível no mata-mata',prog:s=>s.mmHard,max:1},
 {id:'bolt',i:26,name:'Relâmpago',need:'Complete 15 desafios do dia',prog:s=>s.dcDone,max:15},
 {id:'ebano',i:27,name:'Ébano Dourado',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:100},
 {id:'carbono',i:28,name:'Carbono',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:150},
 {id:'neon',i:29,name:'Neon Verde',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:200},
 {id:'dragao',i:30,name:'Dragão',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:300},
 {id:'aurora',i:31,name:'Aurora',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:450},
 {id:'ouro',i:32,name:'Ouro Maciço',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:700},
 {id:'rubi',i:33,name:'Rubi Imperial',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:1200},
 {id:'galaxia',i:34,name:'Galáxia',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:2000},
 {id:'gelo',i:35,name:'Cristal de Gelo',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:3500},
 {id:'fenix',i:36,name:'Fênix',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:6000},
 {id:'lendario',i:37,name:'Lendário',need:'Comprado na loja',prog:()=>0,max:1,shop:true,price:10000}
];
const ORDER=[0,9,12,10,2,7,5,6,1,11,8,4,3,22,23,24,25,26];
const FELTS=[
 {id:'green',kind:'felt',name:'Verde Clássico',need:'Disponível desde o início',prog:()=>1,max:1,cg:['#127a3f','#0c5a2e','#0a4a26'],f:['#33c470','#18924a','#09562b']},
 {id:'blue',kind:'felt',name:'Azul Torneio',need:'Ganhe 5 partidas',prog:s=>s.wins,max:5,cg:['#1a5fb0','#0f4488','#0b3366'],f:['#4aa0ee','#2273c8','#0f4a8e']},
 {id:'wine',kind:'felt',name:'Vinho Real',need:'Vença o computador no Difícil ou Impossível 3 vezes',prog:s=>s.hardWins,max:3,cg:['#8e1c34','#6b1226','#520d1d'],f:['#c8405e','#9a2240','#661429']},
 {id:'purple',kind:'felt',name:'Roxo Noite',need:'Jogue 10 partidas',prog:s=>s.played,max:10,cg:['#5a2a96','#41206f','#2f1650'],f:['#9a62d6','#6d3bb0','#3d1d6a']},
 {id:'black',kind:'felt',name:'Preto Carvão',need:'Ganhe 15 partidas',prog:s=>s.wins,max:15,cg:['#2c2f35','#1d2025','#121418'],f:['#5a5f69','#33373e','#1b1d22']},
 {id:'teal',kind:'felt',name:'Turquesa Caribe',need:'Encaçape 50 bolas no total',prog:s=>s.pocketed,max:50,cg:['#0f8a8a','#0a6a6c','#074f52'],f:['#3fd0cc','#1a9a9a','#0a5d60']},
 {id:'sand',kind:'felt',name:'Areia Dourada',need:'Ganhe 5 partidas de mata-mata',prog:s=>s.mmWins,max:5,cg:['#b08a2a','#8a6a1a','#6a500f'],f:['#e8c75a','#bf9a2e','#7e5f14']},
 {id:'slate',kind:'felt',name:'Cinza Ardósia',need:'Complete 5 desafios do dia',prog:s=>s.dcDone,max:5,cg:['#4a5a6b','#364453','#27323e'],f:['#8aa0b8','#566a82','#324052']},
 {id:'cassino',kind:'felt',name:'Vermelho Cassino',need:'Comprado na loja',shop:true,price:250,prog:()=>0,max:1,cg:['#b0202a','#82141c','#5e0e14'],f:['#e0505a','#b02230','#74141c']},
 {id:'rosa',kind:'felt',name:'Rosa Choque',need:'Comprado na loja',shop:true,price:600,prog:()=>0,max:1,cg:['#d6407f','#a82a60','#7a1c46'],f:['#ff7fb2','#d14a86','#8c2650']},
 {id:'neon',kind:'felt',name:'Verde Neon',need:'Comprado na loja',shop:true,price:900,prog:()=>0,max:1,cg:['#16c25a','#0f9444','#0a6a30'],f:['#7dffb0','#2fd56f','#119444']},
 {id:'royal',kind:'felt',name:'Dourado Real',need:'Comprado na loja',shop:true,price:1500,prog:()=>0,max:1,cg:['#d9a634','#b27a1c','#7c5210'],f:['#ffe58a','#e0b43c','#9a6a14']}
];
const feltOn=f=>f.id==='green'||st.un.includes('felt_'+f.id);
const curFelt=()=>FELTS.find(f=>f.id===st.felt&&feltOn(f))||FELTS[0];
function drawFelt(cv,f){
  const c=cv.getContext('2d'),w=cv.width,h=cv.height;c.clearRect(0,0,w,h);
  const g=c.createRadialGradient(w/2,h*.4,6,w/2,h/2,w*.55);g.addColorStop(0,f.f[0]);g.addColorStop(.5,f.f[1]);g.addColorStop(1,f.f[2]);
  c.beginPath();c.roundRect?c.roundRect(3,3,w-6,h-6,14):c.rect(3,3,w-6,h-6);c.fillStyle=g;c.fill();c.lineWidth=6;c.strokeStyle='#8d5a2c';c.stroke();c.lineWidth=1.5;c.strokeStyle='rgba(255,255,255,.35)';c.stroke();
  [['#f6f6f0',.22],['#d62828',.5],['#f5c400',.58],['#1e4fd8',.66]].forEach(q=>{c.beginPath();c.arc(w*q[1],h/2+(q[1]>.5?(q[1]-.58)*60:0),9,0,7);c.fillStyle=q[0];c.fill()});
}
SK.forEach(k=>{k.img=new Image();k.img.src=SKD[k.i]});
let sel=(SK[st.sel]&&st.un.includes(SK[st.sel].id))?st.sel:0,botSk=0,statDone=false,gFouls=[0,0],runN=0,runP=-1;
const counted=i=>bot?i===0:online?i===me:true;
const tq=[];let tbusy=false;
function toast(t){tq.push(t);if(!tbusy)nextToast()}
function nextToast(){const m=tq.shift();if(!m){tbusy=false;return}tbusy=true;toastEl.textContent=m;toastEl.classList.add('show');setTimeout(()=>{toastEl.classList.remove('show');setTimeout(nextToast,350)},3200)}
const toastEl=document.getElementById('toast');
function updCount(){skCount.textContent=(SK.filter(k=>!k.shop&&st.un.includes(k.id)).length+FELTS.filter(f=>!f.shop&&feltOn(f)).length)+' de '+(SK.filter(k=>!k.shop&&(!k.secret||st.un.includes(k.id))).length+FELTS.filter(f=>!f.shop).length)+' desbloqueados · '+(st.coins||0)+' moedas';updCoins()}
function updCoins(){document.querySelectorAll('.coin').forEach(e=>e.textContent=(st.coins||0))}
function addCoins(n){if(n<=0)return;st.coins=(st.coins||0)+n;save();updCoins();toast('+'+n+' moedas')}
function checkUnlocks(){
  let ch=false;
  SK.forEach(k=>{if(!st.un.includes(k.id)&&k.prog(st)>=k.max){st.un.push(k.id);ch=true;reward(k)}});
  FELTS.forEach(f=>{if(f.id!=='green'&&!st.un.includes('felt_'+f.id)&&f.prog(st)>=f.max){st.un.push('felt_'+f.id);ch=true;reward(f)}});
  if(ch){save();updCount()}
}
const rwQ=[];let rwShow=false;
function reward(k){rwQ.push(k);if(!rwShow){rwShow=true;setTimeout(nextReward,900)}}
function nextReward(){
  const k=rwQ.shift();if(!k){rwShow=false;return}
  rwName.textContent=k.name;rwNeed.textContent=k.need;
  document.querySelector('.rwTop').textContent=k.kind==='felt'?'NOVO FELTRO! ':'NOVA SKIN! ';
  if(k.kind==='felt')drawFelt(rwCv,k);else{const draw=()=>prevCue(rwCv,k.img);if(k.img.complete&&k.img.naturalWidth)draw();else k.img.addEventListener('load',draw)}
  rewardEl.querySelectorAll('.sp').forEach(n=>n.remove());
  for(let i=0;i<16;i++){const s=document.createElement('i');s.className='sp';s.textContent='✦';s.style.cssText='left:'+(Math.random()*92)+'%;top:'+(Math.random()*90)+'%;font-size:'+(10+Math.random()*16)+'px;animation-delay:'+(Math.random()*1.6)+'s';rewardEl.firstElementChild.append(s)}
  rewardEl.hidden=false;snd('pocket',1);
  const close=()=>{rewardEl.hidden=true;setTimeout(nextReward,250)};
  rwOk.onclick=close;rwUse.onclick=()=>{if(k.kind==='felt'){st.felt=k.id;save();buildTable()}else{const i=SK.indexOf(k);sel=i;st.sel=i;save()}close()};
}
function trackShot(who,foul,obj,sh){
  if(!counted(who))return;
  if(runP!==who){runP=who;runN=0}
  if(foul)gFouls[who]++;
  const n=foul?0:obj.length;
  st.pocketed+=n;if(n>0){dcEv('pocket',n);dcEv('shot',n)}
  if(n>st.bestShot)st.bestShot=n;
  if(sh&&sh.brk&&n>0)st.breakPk++;
  if(n>0){runN+=n;if(runN>st.bestRun)st.bestRun=runN;dcEv('run',runN)}else runN=0;
  if(sh&&sh.brk&&n>0)dcEv('break');
  save();checkUnlocks();
}
// partida contra o PC/online abandonada no meio (menu, recarregar, reiniciar): conta como derrota
function forfeit(){
  const L=st.live;if(!L)return;st.live=null;
  if(st.streak)st.streak=0;
  if(L.t&&st.tour){const t=TOURS[st.tour.i];st.tour=null;toast('Você saiu no meio da partida e foi eliminado do torneio de '+t.n+'.')}
  save();tourSub();
}
function finishGame(w){
  if(st.live){st.live=null;save()}
  if(statDone)return;statDone=true;
  if(mm){
    st.mmPlayed++;dcEv('mmplay');
    if(counted(w)){dcEv('mmwin');st.mmWins++;if(bot&&(diff=='hard'||diff=='imp'))st.mmHard++;if(bot||online)addCoins(bot?({easy:3,med:5,hard:10,imp:18}[diff]||5):8)}
    save();checkUnlocks();return;
  }
  st.played++;if(online)st.online++;
  dcEv('play');if(online)dcEv('online');if(bot)dcEv('playbot');
  if(counted(w)){
    dcEv('win');if(bot)dcEv('winbot');if(online)dcEv('winonline');if(bot&&(diff=='hard'||diff=='imp'))dcEv('winhard');if(!gFouls[w])dcEv('clean');
    st.wins++;
    if(bot||online){st.streak++;if(st.streak>st.bestStreak)st.bestStreak=st.streak}
    if(bot&&(diff=='hard'||diff=='imp'))st.hardWins++;
    if(!gFouls[w])st.cleanWin++;
    if(!tour){if(bot)addCoins({easy:5,med:10,hard:20,imp:35}[diff]||5);else if(online)addCoins(15)}
  }else if(bot||online)st.streak=0;
  if(tour)tourResult(w);
  save();checkUnlocks();
}

/* ---- desafio do dia ---- */
const DCH=[{"e": "win", "m": 1, "t": "Ganhe 1 partida"}, {"e": "win", "m": 2, "t": "Ganhe 2 partidas"}, {"e": "win", "m": 3, "t": "Ganhe 3 partidas"}, {"e": "play", "m": 3, "t": "Jogue 3 partidas"}, {"e": "play", "m": 2, "t": "Jogue 2 partidas (qualquer modo)"}, {"e": "pocket", "m": 10, "t": "Encaçape 10 bolas"}, {"e": "pocket", "m": 15, "t": "Encaçape 15 bolas"}, {"e": "pocket", "m": 20, "t": "Encaçape 20 bolas"}, {"e": "shot", "m": 3, "t": "Encaçape 3 bolas numa só tacada"}, {"e": "run", "m": 4, "t": "Encaçape 4 bolas seguidas na mesma vez"}, {"e": "run", "m": 5, "t": "Encaçape 5 bolas seguidas na mesma vez"}, {"e": "clean", "m": 1, "t": "Ganhe uma partida sem cometer nenhuma falta"}, {"e": "winhard", "m": 1, "t": "Vença o computador no Difícil ou Impossível"}, {"e": "winbot", "m": 1, "t": "Vença o computador em qualquer dificuldade"}, {"e": "mmwin", "m": 1, "t": "Ganhe 1 partida de mata-mata"}, {"e": "mmwin", "m": 2, "t": "Ganhe 2 partidas de mata-mata"}, {"e": "mmplay", "m": 2, "t": "Jogue 2 partidas de mata-mata"}, {"e": "break", "m": 1, "t": "Encaçape uma bola na quebra"}, {"e": "online", "m": 1, "t": "Jogue 1 partida online"}, {"e": "winonline", "m": 1, "t": "Ganhe 1 partida online"}, {"e": "playbot", "m": 2, "t": "Jogue 2 partidas contra o computador"}];
function dcDay(off){const d=new Date();d.setDate(d.getDate()+(off||0));return{key:d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate(),n:Math.floor(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/864e5)}}
function dcIdx(n){const f=x=>(Math.imul(x,2654435761)>>>0)%DCH.length;let i=f(n);if(i===f(n-1))i=(i+1)%DCH.length;return i}
function dcCur(){const t=dcDay();if(!st.dc||st.dc.d!==t.key){st.dc={d:t.key,k:dcIdx(t.n),p:0,done:false};save()}return st.dc}
function dcEv(e,n){
  const c=dcCur();if(c.done)return;const ch=DCH[c.k];if(ch.e!==e)return;
  if(e==='shot'||e==='run')c.p=Math.max(c.p,n);else c.p+=(n==null?1:n);
  if(c.p>=ch.m){
    c.p=ch.m;c.done=true;st.dcDone++;
    const y=dcDay(-1).key;st.dcStreak=(st.dcLast===y)?st.dcStreak+1:1;st.dcLast=dcDay().key;
    toast('Desafio do dia concluído!');addCoins(200);save();checkUnlocks();
  }else save();
  dcRender();
}
function dcRender(){
  const c=dcCur(),ch=DCH[c.k];
  dcSub.textContent=c.done?'Concluído hoje':ch.t+' ('+c.p+'/'+ch.m+')';
}
function dcOpen(){
  const c=dcCur(),ch=DCH[c.k],ok=st.dcLast===dcDay().key||st.dcLast===dcDay(-1).key;
  dcTxt.textContent=ch.t;dcBar.style.width=Math.round(c.p/ch.m*100)+'%';
  dcStat.textContent=c.done?'Concluído! Volte amanhã para um desafio novo.':'Progresso: '+c.p+' de '+ch.m+'. Vale em qualquer modo em que a conquista conte.';
  dcInfo.textContent='Desafios concluídos: '+st.dcDone+' · Sequência: '+(ok?st.dcStreak:0)+' dia'+((ok?st.dcStreak:0)===1?'':'s');
  dcEl.hidden=false;
}
dcBtn.onclick=dcOpen;dcClose.onclick=()=>dcEl.hidden=true;dcEl.onclick=e=>{if(e.target===dcEl)dcEl.hidden=true};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)dcRender()});
dcRender();
let dcKey=dcDay().key;
function dcTick(){
  const n=new Date(),m=new Date(n.getFullYear(),n.getMonth(),n.getDate()+1),ms=Math.max(0,m-n),h=Math.floor(ms/36e5),mi=Math.floor(ms%36e5/6e4),se=Math.floor(ms%6e4/1e3),z=x=>String(x).padStart(2,'0');
  const t=z(h)+':'+z(mi)+':'+z(se);
  dcTimer.textContent='Próximo desafio diário em '+t;dcLeft.textContent='Próximo desafio em '+t;
  if(dcDay().key!==dcKey){dcKey=dcDay().key;dcRender();if(!dcEl.hidden)dcOpen()}
}
dcTick();setInterval(dcTick,1000);
const LOGIN=[50,75,100,150,200,300,500];
function loginNext(){
  const t=dcDay().key;if(st.loginLast===t)return null;
  const day=st.loginLast===dcDay(-1).key?(st.loginDay%7)+1:1;
  return{day,amt:LOGIN[day-1]};
}
function loginShow(){
  const n=loginNext();if(!n||!game.hidden||!cfgEl.hidden||!tourEl.hidden)return;
  loginDays.innerHTML=LOGIN.map((a,i)=>'<div class="ld'+(i+1<n.day?' done':'')+(i+1===n.day?' cur':'')+(i===6?' big':'')+'"><small>Dia '+(i+1)+'</small><b>'+a+'</b></div>').join('');
  loginTxt.textContent=n.day===1?'Entre todo dia para ganhar mais moedas. Se pular um dia, a sequência volta ao dia 1.':'Você está no dia '+n.day+' da sequência! Amanhã vale '+LOGIN[n.day%7]+' moedas.';
  loginGo.textContent='Resgatar '+n.amt+' moedas';loginEl.hidden=false;
}
loginGo.onclick=()=>{
  const n=loginNext();if(!n){loginEl.hidden=true;return}
  st.loginLast=dcDay().key;st.loginDay=n.day;st.loginTotal=(st.loginTotal||0)+1;save();loginEl.hidden=true;addCoins(n.amt);
};
setTimeout(loginShow,900);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)loginShow()});
function prevCue(cv,img){
  const c=cv.getContext('2d');c.clearRect(0,0,cv.width,cv.height);
  const w=img.naturalWidth,full=img.naturalHeight>=700,sy=full?0:img.naturalHeight*.45,sh=img.naturalHeight-sy;
  const z=full?(cv.width-8)/sh:1.25;c.save();c.translate(sh*z,cv.height/2);c.rotate(Math.PI/2);c.drawImage(img,0,sy,w,sh,-w*z/2,0,w*z,sh*z);c.restore();
}
let skTab='cue';
function renderSkins(){
  skGrid.innerHTML='';tabCue.className=skTab==='cue'?'on':'alt';tabFelt.className=skTab==='felt'?'on':'alt';tabShop.className=skTab==='shop'?'on':'alt';updCoins();
  if(skTab==='felt')return renderFelts();
  if(skTab==='shop')return renderShop();
  [13,14,15,16,17,18,19,20,21].concat(ORDER).filter(i=>!SK[i].secret||st.un.includes(SK[i].id)).forEach(idx=>{
    const k=SK[idx],un=st.un.includes(k.id),p=Math.min(k.prog(st),k.max),isNew=un&&!st.seen.includes(k.id);
    const d=document.createElement('button');d.className='sk'+(un?'':' lock')+(sel===idx?' sel':'')+(isNew?' new':'');
    const cv=document.createElement('canvas');cv.width=412;cv.height=60;
    const m=document.createElement('span');m.innerHTML='<b></b><small></small>';
    m.firstChild.textContent=(un?'':'')+k.name;
    m.lastChild.textContent=un?(sel===idx?'Em uso':(isNew?'Nova! Toque para usar':'Toque para usar')):k.need+(k.max>1?' ('+p+'/'+k.max+')':'');
    d.append(cv,m);d.onclick=()=>{if(un){sel=idx;st.sel=idx;save();renderSkins()}};
    skGrid.append(d);
    if(k.img.complete&&k.img.naturalWidth)prevCue(cv,k.img);else k.img.addEventListener('load',()=>prevCue(cv,k.img));
  });
}
function renderFelts(){
  FELTS.filter(f=>!f.shop||feltOn(f)).forEach(f=>{
    const un=feltOn(f),p=Math.min(f.prog(st),f.max),cur=curFelt()===f,isNew=un&&f.id!=='green'&&!st.seen.includes('felt_'+f.id);
    const d=document.createElement('button');d.className='sk'+(un?'':' lock')+(cur?' sel':'')+(isNew?' new':'');
    const cv=document.createElement('canvas');cv.width=412;cv.height=60;drawFelt(cv,f);
    const m=document.createElement('span');m.innerHTML='<b></b><small></small>';
    m.firstChild.textContent=(un?'':'')+f.name;
    m.lastChild.textContent=un?(cur?'Em uso':(isNew?'Novo! Toque para usar':'Toque para usar')):f.need+(f.max>1?' ('+p+'/'+f.max+')':'');
    d.append(cv,m);d.onclick=()=>{if(un){st.felt=f.id;save();buildTable();renderSkins()}};skGrid.append(d);
  });
}
let buyPend=null;
function renderShopCues(){
  SK.map((k,idx)=>[k,idx]).filter(a=>a[0].shop).forEach(([k,idx])=>{
    const un=st.un.includes(k.id),can=(st.coins||0)>=k.price;
    const d=document.createElement('button');d.className='sk shop'+(un?'':' lock')+(sel===idx?' sel':'');
    const cv=document.createElement('canvas');cv.width=412;cv.height=60;
    const m=document.createElement('span');m.innerHTML='<b></b><small></small>';
    m.firstChild.textContent=k.name;
    m.lastChild.textContent=un?(sel===idx?'Em uso':'Toque para usar'):(buyPend===k.id?'Toque de novo para comprar por '+k.price+' moedas':k.price+' moedas'+(can?'':' · faltam '+(k.price-(st.coins||0))));
    d.append(cv,m);
    d.onclick=()=>{
      if(un){sel=idx;st.sel=idx;save();renderSkins();return}
      if(!can){buyPend=null;toast('Faltam '+(k.price-(st.coins||0))+' moedas');renderSkins();return}
      if(buyPend!==k.id){buyPend=k.id;renderSkins();setTimeout(()=>{if(buyPend===k.id){buyPend=null;if(!skinsEl.hidden)renderSkins()}},3000);return}
      buyPend=null;st.coins-=k.price;st.un.push(k.id);sel=idx;st.sel=idx;save();updCount();renderSkins();reward(k);
    };
    skGrid.append(d);
    if(k.img.complete&&k.img.naturalWidth)prevCue(cv,k.img);else k.img.addEventListener('load',()=>prevCue(cv,k.img));
  });
}
function shl(t){const p=document.createElement('p');p.className='shl';p.textContent=t;return p}
function renderShopFelts(){
  FELTS.filter(f=>f.shop).forEach(f=>{
    const key='felt_'+f.id,un=st.un.includes(key),can=(st.coins||0)>=f.price,cur=curFelt()===f;
    const d=document.createElement('button');d.className='sk shop'+(un?'':' lock')+(cur?' sel':'');
    const cv=document.createElement('canvas');cv.width=412;cv.height=60;drawFelt(cv,f);
    const m=document.createElement('span');m.innerHTML='<b></b><small></small>';
    m.firstChild.textContent=f.name;
    m.lastChild.textContent=un?(cur?'Em uso':'Toque para usar'):(buyPend===key?'Toque de novo para comprar por '+f.price+' moedas':f.price+' moedas'+(can?'':' · faltam '+(f.price-(st.coins||0))));
    d.append(cv,m);
    d.onclick=()=>{
      if(un){st.felt=f.id;save();buildTable();renderSkins();return}
      if(!can){buyPend=null;toast('Faltam '+(f.price-(st.coins||0))+' moedas');renderSkins();return}
      if(buyPend!==key){buyPend=key;renderSkins();setTimeout(()=>{if(buyPend===key){buyPend=null;if(!skinsEl.hidden)renderSkins()}},3000);return}
      buyPend=null;st.coins-=f.price;st.un.push(key);st.felt=f.id;save();buildTable();updCount();renderSkins();reward(f);
    };
    skGrid.append(d);
  });
}
function renderShop(){skGrid.append(shl('Tacos'));renderShopCues();skGrid.append(shl('Feltros'));renderShopFelts()}
tabShop.onclick=()=>{skTab='shop';buyPend=null;renderSkins()};
tabCue.onclick=()=>{skTab='cue';renderSkins()};tabFelt.onclick=()=>{skTab='felt';renderSkins()};
function renderStats(){
  const rate=st.played?Math.round(st.wins/st.played*100)+'%':'—';
  const it=[['','Partidas jogadas',st.played],['','Vitórias',st.wins],['','Taxa de vitórias',rate],['','Melhor sequência de vitórias',st.bestStreak],['','Sequência atual',st.streak],['','Bolas encaçapadas',st.pocketed],['','Maior tacada (bolas)',st.bestShot],['','Mais bolas seguidas numa vez',st.bestRun],['','Vitórias no Difícil/Impossível',st.hardWins],['','Partidas online',st.online],['','Partidas de mata-mata',st.mmPlayed],['','Vitórias no mata-mata',st.mmWins],['','Torneios vencidos',st.tourTitles||0],['','Moedas',st.coins||0],['','Desafios do dia concluídos',st.dcDone],['','Vitórias sem falta',st.cleanWin],['','Bolas na quebra',st.breakPk]];
  statGrid.innerHTML=it.map(i=>'<div class="stat"><b>'+i[2]+'</b><small>'+i[1]+'</small></div>').join('');
}
stBtn.onclick=()=>{renderStats();statsEl.hidden=false};statsClose.onclick=()=>statsEl.hidden=true;statsEl.onclick=e=>{if(e.target===statsEl)statsEl.hidden=true};
const CODES={1341715882287412:'path',6051602989682513:'figo',6620019025286501:'pereira',5956657701925695:'guga',829226976474614:'lobs',3715899431627553:'leleco',5957807363888366:'leo',5567481938103188:'rosa',8748645516020226:'crespilho'};
function h53(s){let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return 4294967296*(2097151&h2)+(h1>>>0)}
codeBtn.onclick=()=>{
  const v=codeIn.value.trim().toUpperCase();if(!v)return;codeIn.value='';
  const id=CODES[h53(v)];
  if(!id){toast('Código inválido');return}
  if(st.un.includes(id)){toast('Você já desbloqueou essa skin ');return}
  st.un.push(id);save();updCount();skTab='cue';renderSkins();reward(SK.find(x=>x.id===id));
};
codeIn.addEventListener('keydown',e=>{if(e.key==='Enter')codeBtn.click()});
function openSkins(){renderSkins();skinsEl.hidden=false;st.seen=st.un.slice();save()}
skBtn.onclick=openSkins;bSk.onclick=openSkins;skClose.onclick=()=>skinsEl.hidden=true;skinsEl.onclick=e=>{if(e.target===skinsEl)skinsEl.hidden=true};
let rstT=null;const rstTxt=skReset.textContent;
skReset.onclick=()=>{
  if(!rstT){skReset.textContent='Toque de novo para confirmar';rstT=setTimeout(()=>{rstT=null;skReset.textContent=rstTxt},3500);return}
  clearTimeout(rstT);rstT=null;skReset.textContent=rstTxt;
  st=D0();sel=0;save();buildTable();skTab='cue';renderSkins();updCount();toast('Progresso zerado');
};
updCount();
let cfg=Object.assign({touchAim:'fine',mmN:6,aim:'two',muted:false,vib:true,shake:true,zoomfx:true,aimline:true},(()=>{try{return JSON.parse(localStorage.getItem('sn_cfg_v1'))||{}}catch(e){return{}}})());
function saveCfg(){try{localStorage.setItem('sn_cfg_v1',JSON.stringify(cfg))}catch(e){}}
function applyCfg(){
  lockA=null;pull=null;tAim=false;if(cfg.aim==='classic')mp=null;
  hint.textContent=cfg.aim==='classic'?'Arraste para trás a partir da bola branca (estilingue) e solte para tacar.':'Mouse: mire e clique para confirmar o ângulo; depois segure e puxe para trás para dar a força (botão direito cancela). Celular: '+(cfg.touchAim==='classic'?'arraste para trás a partir da bola branca e solte.':'toque na mesa para mirar, ajuste no controle e puxe para trás para dar a força.');
  mt.textContent=cfg.muted?'Mudo':'Som';muted=cfg.muted;
}
function renderCfg(){
  cfgGrid.innerHTML='';
  [['two','Mouse: confirmar ângulo, depois força','Mire com o mouse e clique para travar o ângulo. Depois segure e puxe para trás para escolher a força. Botão direito cancela.'],
   ['classic','Mouse: clássico (estilingue)','Arraste para trás a partir da bola branca: o mesmo gesto define o ângulo e a força.']].forEach(o=>{
    const d=document.createElement('button');d.className='sk'+(cfg.aim===o[0]?' sel':'');
    d.innerHTML='<span><b></b><small></small></span>';
    d.firstChild.firstChild.textContent=o[1];d.firstChild.lastChild.textContent=(cfg.aim===o[0]?'Em uso — ':'')+o[2];
    d.onclick=()=>{cfg.aim=o[0];saveCfg();applyCfg();renderCfg()};cfgGrid.append(d);
  });
  [['fine','Celular: mira com ajuste fino','Toque na mesa para mirar, ajuste o ângulo no controle e puxe para trás para dar a força. Aparece uma lupa na mira.'],
   ['classic','Celular: estilingue','Arraste para trás a partir da bola branca: o mesmo gesto define o ângulo e a força.']].forEach(o=>{
    const d=document.createElement('button');d.className='sk'+(cfg.touchAim===o[0]?' sel':'');
    d.innerHTML='<span><b></b><small></small></span>';
    d.firstChild.firstChild.textContent=o[1];d.firstChild.lastChild.textContent=(cfg.touchAim===o[0]?'Em uso — ':'')+o[2];
    d.onclick=()=>{cfg.touchAim=o[0];saveCfg();applyCfg();renderCfg()};cfgGrid.append(d);
  });
  cfgSnd.innerHTML='';
  [['muted',true,'Som','Som'],['vib',false,'Vibração (celular)',null],['shake',false,'Tremida da tela',null],['zoomfx',false,'Zoom na batida',null],['aimline',false,'Linha de mira (desligar deixa mais difícil)',null]].forEach(o=>{
    const on=o[0]==='muted'?!cfg.muted:cfg[o[0]]!==false;
    const b=document.createElement('button');b.className='sk'+(on?' sel':'');b.innerHTML='<span><b></b></span>';
    b.firstChild.firstChild.textContent=(o[0]==='muted'?(on?o[2]:o[3]):o[2])+' — '+(on?'ligado':'desligado');
    b.onclick=()=>{cfg[o[0]]=o[0]==='muted'?!cfg.muted:!on;saveCfg();applyCfg();renderCfg()};cfgSnd.append(b);
  });
}
let rsPend=false,rePend=false;const reTxt=sRe.textContent;
function openCfg(){cfgMode.textContent=game.hidden?'':'Modo: '+modeEl.textContent;sRe.hidden=game.hidden||(online&&!over);sRu.hidden=game.hidden;rsPend=false;rePend=false;sRe.textContent=reTxt;sRs.textContent='Desistir da partida';sRs.hidden=!(online&&!over&&amReady&&!game.hidden);renderCfg();cfgEl.hidden=false}
sRs.onclick=()=>{if(!rsPend){rsPend=true;sRs.textContent='Toque de novo para desistir';setTimeout(()=>{rsPend=false;sRs.textContent='Desistir da partida'},3000);return}rsPend=false;cfgEl.hidden=true;resign()};
sRe.onclick=()=>{
  if(st.live&&!over&&!rePend){rePend=true;sRe.textContent=tour?'Toque de novo: você sai do torneio':'Toque de novo: conta como derrota';setTimeout(()=>{rePend=false;sRe.textContent=reTxt},3000);return}
  rePend=false;sRe.textContent=reTxt;cfgEl.hidden=true;nv.click()};sRu.onclick=()=>{cfgEl.hidden=true;bRules.click()};sSk.onclick=()=>{cfgEl.hidden=true;bSk.click()};sFs.onclick=()=>bFs.click();
cfgBtn.onclick=openCfg;bCfg.onclick=openCfg;cfgClose.onclick=()=>cfgEl.hidden=true;cfgEl.onclick=e=>{if(e.target===cfgEl)cfgEl.hidden=true};
let diff='med',wins=[0,0],endShown=false,pr=false,tour=false,tourMsg=null,tourBot='';
const modeTxt=t=>modeEl.textContent=t;
const DN={easy:'Fácil',med:'Médio',hard:'Difícil',imp:'Impossível'};
const TOURS=[
 {id:'rio',n:'Rio de Janeiro',c:'Brasil',ab:'BR',col:['#1b8a3a','#f5c400'],fee:0,prize:100,r:['easy','easy','med'],rv:['Zé do Bar','Dona Cida','Seu Tonho']},
 {id:'bsas',n:'Buenos Aires',c:'Argentina',ab:'AR',col:['#4aa0ee','#e8f2fb'],fee:40,prize:220,r:['easy','med','med'],rv:['El Gaucho','Martina','Don Carlos']},
 {id:'lis',n:'Lisboa',c:'Portugal',ab:'PT',col:['#c8202f','#1b8a3a'],fee:100,prize:480,r:['med','med','hard'],rv:['Tio Manel','Inês','Mestre Fado']},
 {id:'tok',n:'Tóquio',c:'Japão',ab:'JP',col:['#f2f2f2','#d62828'],fee:220,prize:1000,r:['med','hard','hard','hard'],rv:['Kenji','Yuki','Mestre Takeda','Sensei Hiro']},
 {id:'lon',n:'Londres',c:'Reino Unido',ab:'UK',col:['#1e3a8a','#d62828'],fee:450,prize:2000,r:['hard','hard','imp','imp'],rv:['Sir Arthur','Lady Emma','O Barão','Mr. Black']},
 {id:'vegas',n:'Las Vegas',c:'Estados Unidos',ab:'US',col:['#1e3a8a','#d62828'],fee:900,prize:4500,r:['hard','imp','imp','imp','imp'],rv:['Tony Dados','Miss Neon','Big Mike','Rei do Cassino','PATH ADMIN']}
];
let tourSel=0;
function tourResult(w){
  const T=st.tour;if(!T)return;const t=TOURS[T.i],r=T.r;
  if(w===0){
    if(r===t.r.length-1){
      st.tour=null;st.tourTitles=(st.tourTitles||0)+1;
      const nx=TOURS[T.i+1],opened=nx&&(st.tourLv||0)<=T.i;
      st.tourLv=Math.max(st.tourLv||0,T.i+1);
      tourMsg={t:'Campeão em '+t.n+'!',s:'+'+t.prize+' moedas'+(opened?' · novo torneio: '+nx.n:''),next:false,win:true,i:T.i};
      addCoins(t.prize);
    }else{T.r=r+1;tourMsg={t:'Rodada '+(r+1)+' vencida!',s:'Próximo rival: '+t.rv[r+1]+' ('+DN[t.r[r+1]]+') · faltam '+(t.r.length-r-1)+' para o título',next:true,win:true,i:T.i}}
  }else{st.tour=null;tourMsg={t:'Eliminado em '+t.n,s:t.rv[r]+' venceu a rodada '+(r+1)+' de '+t.r.length+(t.fee?'. A inscrição foi perdida.':'. Tente de novo!'),next:false,win:false,i:T.i}}
  save();tourSub();
}
function tourSetup(){
  const T=st.tour;if(!T)return;const t=TOURS[T.i];
  tour=true;pr=false;mm=false;bot=true;online=false;diff=t.r[T.r];tourBot=t.rv[T.r];botSk=tourBot==='PATH ADMIN'?Math.max(0,SK.findIndex(k=>k.id==='path')):Math.random()*13|0;
  modeTxt(t.n+' · rodada '+(T.r+1)+' de '+t.r.length+' · vs '+tourBot);
  if(game.hidden)showGame();reset();
}
function tourStart(i){
  const t=TOURS[i];
  if(!st.tour||st.tour.i!==i){
    if((st.coins||0)<t.fee){toast('Faltam '+(t.fee-(st.coins||0))+' moedas para a inscrição');return false}
    st.coins=(st.coins||0)-t.fee;st.tour={i,r:0};save();updCoins();
  }
  tourSetup();return true;
}
function tourSub(){
  const T=st.tour,lv=Math.min(st.tourLv||0,TOURS.length-1);
  tourSubEl.textContent=T?TOURS[T.i].n+' · rodada '+(T.r+1)+' de '+TOURS[T.i].r.length+' em andamento':'Torneios por país · '+((st.tourLv||0)>=TOURS.length?'todos abertos':(lv+1)+' de '+TOURS.length+' abertos');
}
function openTour(){
  const T=st.tour,lv=st.tourLv||0;
  if(T)tourSel=T.i;else if(tourSel>lv||tourSel>=TOURS.length)tourSel=Math.min(lv,TOURS.length-1);
  renderTour();updCoins();tourEl.hidden=false;
}
function renderTour(){
  const T=st.tour,lv=st.tourLv||0;
  tourList.innerHTML='';
  TOURS.forEach((t,i)=>{
    const open=i<=lv,run=T&&T.i===i,won=i<lv;
    const d=document.createElement('button');d.className='tc'+(open?'':' lock')+(tourSel===i?' sel':'')+(won?' won':'');
    d.innerHTML='<i class="fl"><u style="background:'+t.col[0]+'"></u><u style="background:'+t.col[1]+'"></u></i><span><b></b><small></small><em></em></span><strong></strong>';
    d.querySelector('b').textContent=t.n+' · '+t.c;
    d.querySelector('small').textContent=open?t.r.length+' rodadas · '+t.r.map(x=>DN[x]).join(' › ')+' · final contra '+t.rv[t.rv.length-1]:'Ganhe '+TOURS[i-1].n+' para desbloquear';
    d.querySelector('em').textContent=open?'Inscrição: '+(t.fee?t.fee+' moedas':'grátis')+' · Prêmio: '+t.prize+' moedas':'Prêmio: '+t.prize+' moedas';
    d.querySelector('strong').textContent=run?'Em andamento':won?'Vencido':open?'':'Bloqueado';
    d.onclick=()=>{tourSel=i;renderTour()};
    tourList.append(d);
  });
  const t=TOURS[tourSel],open=tourSel<=lv,run=T&&T.i===tourSel;
  tourTxt.textContent=open?'Vença todas as rodadas em sequência. Perdeu uma partida, está eliminado e perde a inscrição. Ganhar o torneio abre o próximo.':'Este torneio ainda está bloqueado.';
  tourGo.disabled=!open;tourGo.style.opacity=open?'':'.5';
  tourGo.textContent=run?'Continuar (rodada '+(T.r+1)+')':open?(t.fee?'Entrar · inscrição '+t.fee+' moedas':'Entrar grátis'):'Bloqueado';
}
tourBtn.onclick=openTour;tourClose.onclick=()=>tourEl.hidden=true;tourEl.onclick=e=>{if(e.target===tourEl)tourEl.hidden=true};
tourGo.onclick=()=>{if(tourSel>(st.tourLv||0))return;if(tourStart(tourSel))tourEl.hidden=true;else renderTour()};
tourSub();
let pendingMM=false;
mSolo.onclick=()=>{mainBtns.hidden=true;clBtns.hidden=false};
clBack.onclick=()=>{clBtns.hidden=true;mainBtns.hidden=false};
clPr.onclick=()=>{pc=null;pr=true;tour=false;mm=false;bot=false;online=false;modeTxt('Treino');showGame();reset()};
clBot.onclick=()=>{pendingMM=false;clBtns.hidden=true;diffBtns.hidden=false};
dBack.onclick=()=>{diffBtns.hidden=true;(pendingMM?mmBtns:clBtns).hidden=false};
diffBtns.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{diff=b.dataset.d;botSk=Math.random()*13|0;pr=false;tour=false;mm=pendingMM;bot=true;online=false;modeTxt((mm?'Mata-mata vs PC · ':'vs PC · ')+{easy:'fácil',med:'médio',hard:'difícil',imp:'impossível'}[diff]);showGame();reset()});
rClose.onclick=()=>rules.hidden=true;rules.onclick=e=>{if(e.target===rules)rules.hidden=true};
function showEnd(w){
  if(endShown||!over)return;endShown=true;wins[w]++;ui();
  const bx=endEl.firstElementChild;
  bx.innerHTML='<div class="trophy"><svg viewBox="0 0 64 46"><path d="M6 36 2 10l16 12L32 4l14 18L62 10l-4 26Z" fill="url(#gc)" stroke="#7a4f12" stroke-width="2" stroke-linejoin="round"/><rect x="6" y="38" width="52" height="5" rx="2" fill="url(#gc)" stroke="#7a4f12" stroke-width="1.5"/></svg></div><h2></h2><p style="text-align:center;margin:4px 0"></p><div class="row"><button id="eRe">Revanche</button><button id="eMenu" class="alt">Menu</button></div><div class="row" style="margin-top:8px"><button id="eView" class="alt">Ver mesa</button></div>';
  bx.querySelector('h2').textContent=pn(w)+' venceu!';
  bx.querySelector('p').textContent='Placar da sessão: '+pn(0)+' '+wins[0]+' × '+wins[1]+' '+pn(1);
  endEl.hidden=false;
  eRe.onclick=()=>{endEl.hidden=true;nv.click()};eMenu.onclick=()=>location.reload();eView.onclick=()=>endEl.hidden=true;
  if(tour&&tourMsg){
    bx.querySelector('h2').textContent=tourMsg.t;bx.querySelector('p').textContent=tourMsg.s;
    const tt=TOURS[tourMsg.i];
    eRe.textContent=tourMsg.next?'Próxima rodada':'Entrar de novo'+(tt.fee?' (-'+tt.fee+')':'');
    eRe.onclick=()=>{if(tourMsg.next){endEl.hidden=true;tourSetup()}else if(tourStart(tourMsg.i))endEl.hidden=true};
  }
}
mLocal.onclick=()=>{pr=false;tour=false;mm=false;bot=false;online=false;modeTxt('Jogo local');showGame();reset()};
mOnline.onclick=()=>{pr=false;tour=false;mm=false;bot=false;online=false;modeTxt('Online');showGame();lobby.hidden=false;reset();say('Crie uma sala ou digite o código de um amigo.')};
bLc.onclick=()=>location.reload();bLcX.onclick=()=>location.reload();
let menuPend=false;
bMenu.onclick=()=>{
  if(st.live&&!over&&!menuPend){menuPend=true;toast(tour?'Sair agora elimina você do torneio. Toque de novo para sair.':'Sair agora conta como derrota. Toque de novo para sair.');setTimeout(()=>menuPend=false,3500);return}
  location.reload();
};
function simShot(bs,a,sp){
  const B=bs.map(b=>({x:b.x,y:b.y,vx:0,vy:0,n:b.n,out:b.out}));
  const c=B[0];c.vx=Math.cos(a)*sp;c.vy=Math.sin(a)*sp;
  let first=null,rail=false;const pk=[],onRail=()=>{if(first!=null)rail=true};
  for(let f=0;f<1500;f++){
    for(let s=0;s<N;s++){
      for(const b of B){
        if(b.out)continue;
        b.x+=b.vx/N;b.y+=b.vy/N;
        for(const q of pockets){if(Math.hypot(b.x-q[0],b.y-q[1])<PR){b.out=true;b.vx=b.vy=0;pk.push(b.n);break}}
        if(b.out)continue;
        cush(b,onRail);
      }
      for(let i=0;i<B.length;i++)for(let j=i+1;j<B.length;j++){
        const a2=B[i],b2=B[j];if(a2.out||b2.out)continue;
        const dx=b2.x-a2.x,dy=b2.y-a2.y,d=Math.hypot(dx,dy);
        if(d<2*R&&d>0){
          const nx=dx/d,ny=dy/d,ov=(2*R-d)/2;
          a2.x-=nx*ov;a2.y-=ny*ov;b2.x+=nx*ov;b2.y+=ny*ov;
          const rv=(a2.vx-b2.vx)*nx+(a2.vy-b2.vy)*ny;
          if(rv>0){a2.vx-=rv*nx;a2.vy-=rv*ny;b2.vx+=rv*nx;b2.vy+=rv*ny;if(first==null&&i===0)first=b2.n}
        }
      }
    }
    let any=false;
    for(const b of B){if(b.out)continue;b.vx*=.985;b.vy*=.985;if(Math.hypot(b.vx,b.vy)<.06){b.vx=b.vy=0}else any=true}
    if(!any)break;
  }
  return{first,rail,pk,B};
}
function clearLine(x1,y1,x2,y2,live,ex){
  const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
  return !live.some(o=>{if(ex.includes(o))return false;const t=Math.max(0,Math.min(1,((o.x-x1)*dx+(o.y-y1)*dy)/l2));return Math.hypot(o.x-(x1+t*dx),o.y-(y1+t*dy))<2*R-1});
}
function ghostGeo(cx,cy,t,q){
  const px=q[0]-t.x,py=q[1]-t.y,pl=Math.hypot(px,py),ux=px/pl,uy=py/pl,gx=t.x-ux*2*R,gy=t.y-uy*2*R;
  if(gx<M+R||gx>W-M-R||gy<M+R||gy>H-M-R)return null;
  const ax=gx-cx,ay=gy-cy,al=Math.hypot(ax,ay);if(al<1)return null;
  const cut=(ax*ux+ay*uy)/al;if(cut<.15)return null;
  return{a:Math.atan2(ay,ax),d:al+pl,cut,gx,gy};
}
function botTargets(g){
  const live=balls.filter(b=>b.n&&!b.out);
  let tg=g?(rem(g)>0?live.filter(b=>grpOf(b.n)==g):live.filter(b=>b.n==8)):live.filter(b=>b.n!=8);
  return tg.length?tg:live;
}
function judgeShot(r,g,brk){
  let pk=r.pk.slice();if(brk)pk=pk.filter(n=>n!=8);
  const scratch=pk.includes(0),obj=pk.filter(n=>n>0),ownDone=g?rem(g)===0:false;
  let why=false;
  if(scratch)why=true;
  else if(r.first==null)why=true;
  else if(g?(ownDone?r.first!=8:grpOf(r.first)!=g):r.first==8)why=true;
  else if(!obj.length&&!r.rail)why=true;
  if(obj.includes(8)){return(!why&&!!g&&ownDone)?1e6:-1e6}
  let sc=why?-500:0;
  const gg=g||(!why&&obj.length&&!brk?grpOf(obj[0]):null);
  for(const n of obj){sc+=(!gg||grpOf(n)==gg)?300:-250}
  const cont=!why&&(gg?obj.some(n=>grpOf(n)==gg):obj.length>0);
  if(cont)sc+=150;
  if(!why){
    const cue=r.B[0],live=r.B.filter(b=>b.n&&!b.out);
    const ownLeft=gg?live.filter(b=>grpOf(b.n)==gg).length:0;
    const mine=gg?(ownLeft>0?live.filter(b=>grpOf(b.n)==gg):live.filter(b=>b.n==8)):live.filter(b=>b.n!=8);
    let ok=0;for(const t of mine)if(clearLine(cue.x,cue.y,t.x,t.y,live,[cue,t]))ok++;
    sc+=Math.min(ok,3)*25;
    if(!cont){const opp=live.filter(b=>b.n!=8&&!mine.includes(b));let oo=0;for(const t of opp)if(clearLine(cue.x,cue.y,t.x,t.y,live,[cue,t]))oo++;sc-=oo*15}
    if(pockets.some(q=>Math.hypot(cue.x-q[0],cue.y-q[1])<35))sc-=40;
  }
  return sc;
}
function quickPos(x,y,g){
  const live=balls.filter(b=>b.n&&!b.out);let best=999;
  for(const t of botTargets(g))for(const q of pockets){
    const ge=ghostGeo(x,y,t,q);if(!ge)continue;
    if(!clearLine(x,y,ge.gx,ge.gy,live,[balls[0],t])||!clearLine(t.x,t.y,q[0],q[1],live,[t]))continue;
    best=Math.min(best,ge.d-ge.cut*120);
  }
  return best;
}
function botSmart(){
  const c=balls[0],g=grp[1],t0=performance.now(),brk=!brkDone;
  if(hand){
    let bp=null,bs=1e9;
    for(let i=0;i<70;i++){const x=M+R+Math.random()*(W-2*M-2*R),y=M+R+Math.random()*(H-2*M-2*R);if(!okPos(x,y))continue;const sc=quickPos(x,y,g);if(sc<bs){bs=sc;bp=[x,y]}}
    if(!bp){for(let i=0;i<400&&!bp;i++){const x=M+R+Math.random()*(W-2*M-2*R),y=M+R+Math.random()*(H-2*M-2*R);if(okPos(x,y))bp=[x,y]}}
    if(bp){c.x=bp[0];c.y=bp[1]}c.vx=c.vy=0;hand=false;
  }
  const snap=balls.map(b=>({x:b.x,y:b.y,n:b.n,out:b.out})),tg=botTargets(g),live=balls.filter(b=>b.n&&!b.out),cands=[];
  if(brk){
    const rk=live.slice().sort((p,q)=>p.x-q.x)[0],base=Math.atan2(rk.y-c.y,rk.x-c.x);
    for(let i=0;i<40;i++)cands.push({a:base+(Math.random()-.5)*.14,sp:19+Math.random()*7,pri:i});
  }else{
    for(const t of tg)for(const q of pockets){
      const ge=ghostGeo(c.x,c.y,t,q);if(!ge)continue;
      const pri=ge.d-ge.cut*120+(clearLine(c.x,c.y,ge.gx,ge.gy,live,[c,t])?0:400);
      [9,13,17,21].forEach(k=>cands.push({a:ge.a,sp:Math.min(26,k+ge.d*.03),pri}));
    }
    for(let i=0;i<24;i++){const t=tg[Math.random()*tg.length|0];cands.push({a:Math.atan2(t.y-c.y,t.x-c.x)+(Math.random()-.5)*.6,sp:9+Math.random()*17,pri:900+i})}
    for(let i=0;i<10;i++)cands.push({a:Math.random()*6.283,sp:10+Math.random()*16,pri:1000+i});
  }
  cands.sort((p,q)=>p.pri-q.pri);
  let best=null;
  const test=cd=>{cd.s=judgeShot(simShot(snap,cd.a,cd.sp),g,brk);if(!best||cd.s>best.s)best=cd;return cd};
  const done=[];
  think(cands,cd=>done.push(test(cd)),420,ok=>{
    if(!ok)return;
    const ref=[];
    if(best&&!brk){
      const top=done.slice().sort((p,q)=>q.s-p.s).slice(0,3);
      for(const b0 of top)for(const da of[-.01,-.004,.004,.01])for(const k of[.92,1.08])ref.push({a:b0.a+da,sp:Math.max(6,Math.min(26,b0.sp*k))});
    }
    think(ref,test,180,ok2=>{
      if(!ok2)return;
      if(!best){const t=tg[0];best={a:Math.atan2(t.y-c.y,t.x-c.x),sp:16}}
      botThink=false;fire(best.a,best.sp,botSk);
    });
  });
}
// roda os testes do computador em fatias de ~10 ms, deixando a tela animar entre elas.
// budget = tempo total de cálculo (ms). done(false) se a partida mudou no meio.
function think(items,fn,budget,done){
  const gen=gameGen;let i=0,used=0;botThink=true;
  const valid=()=>gen===gameGen&&bot&&!over&&!moving&&!pend;
  (function chunk(){
    if(!valid()){if(gen===gameGen)botThink=false;return done(false)}
    const s=performance.now();
    while(i<items.length&&used+(performance.now()-s)<budget&&performance.now()-s<10)fn(items[i++]);
    used+=performance.now()-s;
    if(i<items.length&&used<budget)setTimeout(chunk,0);else done(true);
  })();
}
const RULES0=rulesTxt.innerHTML,RULESMM='• Mata-mata: bolas vermelhas contra bolas amarelas (4, 6 ou 8 de cada, você escolhe no menu). Não existe bola branca nem bola 8.<br>\n• Na sua vez, segure em QUALQUER bola da SUA cor e puxe para trás: ela vira a "branca" e você bate com ela.<br>\n• Derrubou bola do adversário (e nenhuma sua)? Joga de novo.<br>\n• Não derrubou nenhuma, ou derrubou uma bola sua? A vez passa, e a sua bola volta para o centro da mesa.<br>\n• Vence quem encaçapar todas as bolas do adversário primeiro.<br>\n• No mouse, clicar numa bola sua escolhe ela e você pode mirar; botão direito (ou Esc) desfaz.';
bRules.onclick=()=>{rulesTxt.innerHTML=pr?'• Treino livre: sem adversário e sem regras.<br>\n• Bata em qualquer bola, na ordem que quiser. Nada conta para conquistas ou estatísticas.<br>\n• Se a branca cair, ela volta para o começo da mesa.<br>\n• Limpou a mesa? Ela é montada de novo sozinha. Também dá para remontar pelo botão de reiniciar nas configurações.':mm?RULESMM:RULES0;rules.hidden=false};
function mmPick(b){const i=balls.indexOf(b);if(i>0){const t=balls[0];balls[0]=b;balls[i]=t}mmSel=b;lockA=null;pull=null;mp=null;snd('hit',.3)}
function mmUI(i,nm){
  const opp=1-i,left=balls.filter(b=>b.o===opp&&!b.out).length,av=document.getElementById('av'+i);
  document.getElementById('n'+i).textContent=nm+(online&&me==i?' (você)':'');
  document.getElementById('s'+i).textContent=(i?'Amarelas':'Vermelhas')+' · alvo '+left;
  document.getElementById('p'+i).classList.toggle('on',turn==i);
  av.textContent=(bot&&i==1)?'PC':((nm||'?').trim()[0]||'?').toUpperCase();
  av.style.background='radial-gradient(circle at 35% 30%,#fff8,'+MMC[i]+' 60%)';av.style.color=i?'#2a1805':'#fff';
  document.getElementById('t'+i).innerHTML=balls.filter(b=>b.o===opp).map(b=>'<span class="dot '+(b.out?'lit':'dim')+'" style="background:'+MMC[opp]+';--c:'+MMC[opp]+'"></span>').join('');
}
function resetMM(){
  mmSel=null;balls=[];let n=1;
  for(let o=0;o<2;o++){
    const dir=o?1:-1,ax=o?470:330;
    const FM={4:[2,2],6:[1,2,3],8:[2,3,3]}[cfg.mmN]||[1,2,3];
    for(let c=0;c<FM.length;c++)for(let r=0;r<FM[c];r++){const b=mk(ax+dir*c*R*3.3,H/2+(r-(FM[c]-1)/2)*R*3.2,n++);b.o=o;balls.push(b)}
  }
  rackF=0;for(const b of balls){b.fx=(Math.random()*2-1)*80;b.fy=(Math.random()*2-1)*100}
  turn=0;moving=false;shot=null;drag=null;over=false;grp=[null,null];hand=false;hv=null;placing=false;pend=null;fx=[];brkDone=true;lockA=null;pull=null;
  ui();say(pn(0)+' (vermelhas): segure em qualquer bola sua e puxe para trás para tacar.');
}
// recoloca a bola no ponto (cx,cy) ou no lugar livre mais perto dele
function respot(b,cx,cy){
  if(cx==null){cx=W/2;cy=H/2}
  b.vx=b.vy=0;
  for(let k=0;k<400;k++){const an=k*2.4,rd=Math.sqrt(k)*R*.55,x=cx+Math.cos(an)*rd,y=cy+Math.sin(an)*rd;if(okPos(x,y,b)){b.x=x;b.y=y;break}}
  b.out=false;
}
function endShotMM(){
  const me0=turn,opp=1-turn,sunk=shot.pk.map(n=>balls.find(b=>b.n===n)).filter(Boolean);
  const own=sunk.filter(b=>b.o===me0),oth=sunk.filter(b=>b.o===opp);
  own.forEach(b=>respot(b));
  const left=balls.filter(b=>b.o===opp&&!b.out).length;let msg;
  if(left===0){over=true;winner=me0;msg='Fim de jogo! '+pn(me0)+' venceu'}
  else if(oth.length&&!own.length){msg='Boa! '+pn(me0)+' derrubou '+oth.length+(oth.length==1?' bola':' bolas')+' do adversário e joga de novo.'}
  else{turn=opp;msg=(own.length?'Falta (uma bola sua caiu)! ':'')+'Vez de '+pn(turn)+'.'}
  mmSel=null;shot=null;ui();say(msg);
}
mMM.onclick=()=>{mainBtns.hidden=true;mmBtns.hidden=false};
function mmSegUp(){mmSeg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',+b.dataset.n===cfg.mmN))}
mmSeg.querySelectorAll('button').forEach(b=>b.onclick=()=>{cfg.mmN=+b.dataset.n;saveCfg();mmSegUp()});mmSegUp();
mmBack.onclick=()=>{mmBtns.hidden=true;mainBtns.hidden=false};
mmBot.onclick=()=>{pendingMM=true;mmBtns.hidden=true;diffBtns.hidden=false};
mmLocal.onclick=()=>{pr=false;tour=false;mm=true;bot=false;online=false;modeTxt('Mata-mata · local');showGame();reset()};
mmOnline.onclick=()=>{pr=false;tour=false;mm=true;bot=false;online=false;modeTxt('Mata-mata · online');showGame();lobby.hidden=false;reset();say('Crie uma sala ou digite o código de um amigo.')};
function botMM(){
  const me0=turn,live=balls.filter(b=>!b.out),own=live.filter(b=>b.o===me0),tg=live.filter(b=>b.o===1-me0);
  if(!own.length||!tg.length)return;
  const cands=[];
  for(const sb of own)for(const t of tg)for(const q of pockets){
    const ge=ghostGeo(sb.x,sb.y,t,q);if(!ge)continue;
    const okA=clearLine(sb.x,sb.y,ge.gx,ge.gy,live,[sb,t]),okB=clearLine(t.x,t.y,q[0],q[1],live,[t,sb]);
    cands.push({s:sb,a:ge.a,d:ge.d,cut:ge.cut,ok:okA&&okB,pri:ge.d-ge.cut*120+(okA?0:400)+(okB?0:400)});
  }
  cands.sort((p,q)=>p.pri-q.pri);
  if(diff==='imp')return botMMSmart(cands,own,tg);
  const good=cands.filter(c=>c.ok&&c.cut>=.25),nzv={easy:.18,med:.06,hard:.012}[diff];
  let a,sp,sb;
  if(good.length){
    const c=diff=='easy'?good[Math.random()*good.length|0]:diff=='med'?good[Math.min(good.length-1,Math.random()*3|0)]:good[0];
    sb=c.s;a=c.a+(Math.random()-.5)*nzv*2;sp=Math.min(26,8+c.d*.03)*(diff=='easy'?.7+Math.random()*.6:1);
  }else{
    sb=own[Math.random()*own.length|0];
    const t=tg.slice().sort((p,q)=>Math.hypot(p.x-sb.x,p.y-sb.y)-Math.hypot(q.x-sb.x,q.y-sb.y))[0];
    a=Math.atan2(t.y-sb.y,t.x-sb.x)+(Math.random()-.5)*nzv;sp=14+Math.random()*8;
  }
  mmPick(sb);fire(a,sp,botSk);
}
function botMMSmart(cands,own,tg){
  const t0=performance.now(),me0=turn,oMap={},snaps=new Map();
  balls.forEach(b=>oMap[b.n]=b.o);
  const snapOf=sb=>{let r=snaps.get(sb);if(!r){r=[sb].concat(balls.filter(b=>b!==sb)).map(b=>({x:b.x,y:b.y,n:b.n,out:b.out}));snaps.set(sb,r)}return r};
  const judge=r=>{
    let oth=0,ownN=0;for(const n of r.pk){if(oMap[n]===me0)ownN++;else oth++}
    const left=balls.filter(b=>b.o===1-me0&&!b.out&&!r.pk.includes(b.n)).length;
    if(left===0)return 1e6-ownN*10;
    let sc=oth*300-ownN*350;
    if(oth&&!ownN)sc+=150;
    if(r.first==null)sc-=20;
    return sc;
  };
  const list=[];
  for(const c of cands)[9,13,17,21,25].forEach(k=>list.push({s:c.s,a:c.a,sp:Math.min(26,k+c.d*.03),pri:c.pri+(c.ok?0:300)}));
  for(let i=0;i<24;i++){const sb=own[Math.random()*own.length|0],t=tg[Math.random()*tg.length|0];list.push({s:sb,a:Math.atan2(t.y-sb.y,t.x-sb.x)+(Math.random()-.5)*.5,sp:9+Math.random()*17,pri:2000+i})}
  list.sort((p,q)=>p.pri-q.pri);
  let best=null;const done=[];
  const test=cd=>{cd.sc=judge(simShot(snapOf(cd.s),cd.a,cd.sp));if(!best||cd.sc>best.sc)best=cd;return cd};
  think(list,cd=>done.push(test(cd)),520,ok=>{
    if(!ok)return;
    const ref=[];
    if(best&&best.sc<1e5){
      const top=done.slice().sort((p,q)=>q.sc-p.sc).slice(0,3);
      for(const b0 of top)for(const da of[-.01,-.004,.004,.01])for(const k of[.92,1.08])ref.push({s:b0.s,a:b0.a+da,sp:Math.max(6,Math.min(26,b0.sp*k))});
    }
    think(ref,test,180,ok2=>{
      if(!ok2)return;
      if(!best){const sb=own[0],t=tg[0];best={s:sb,a:Math.atan2(t.y-sb.y,t.x-sb.x),sp:16}}
      botThink=false;mmPick(best.s);fire(best.a,best.sp,botSk);
    });
  });
}
function botPlay(){
  if(mm)return botMM();
  if(diff==='imp')return botSmart();
  const c=balls[0],g=grp[1];
  if(hand){for(let i=0;i<300;i++){const x=M+R+Math.random()*(W-2*M-2*R),y=M+R+Math.random()*(H-2*M-2*R);if(okPos(x,y)){c.x=x;c.y=y;break}}hand=false}
  const live=balls.filter(b=>b.n&&!b.out);
  let tg=g?(rem(g)>0?live.filter(b=>grpOf(b.n)==g):live.filter(b=>b.n==8)):live.filter(b=>b.n!=8);
  if(!tg.length)tg=live;
  const clear=(x1,y1,x2,y2,ex)=>{const dx=x2-x1,dy=y2-y1,l2=dx*dx+dy*dy||1;
    return !live.some(o=>{if(ex.includes(o))return false;const t=Math.max(0,Math.min(1,((o.x-x1)*dx+(o.y-y1)*dy)/l2));return Math.hypot(o.x-(x1+t*dx),o.y-(y1+t*dy))<2*R-1})};
  let best=null;const cands=[];
  for(const t of tg)for(const q of pockets){
    const px=q[0]-t.x,py=q[1]-t.y,pl=Math.hypot(px,py),ux=px/pl,uy=py/pl;
    const gx=t.x-ux*2*R,gy=t.y-uy*2*R;
    if(gx<M+R||gx>W-M-R||gy<M+R||gy>H-M-R)continue;
    const cx=gx-c.x,cy=gy-c.y,cl=Math.hypot(cx,cy);if(cl<1)continue;
    const cut=(cx*ux+cy*uy)/cl;if(cut<.25)continue;
    if(!clear(c.x,c.y,gx,gy,[c,t])||!clear(t.x,t.y,q[0],q[1],[t]))continue;
    const sc=cl+pl-cut*120;
    cands.push({sc,a:Math.atan2(cy,cx),d:cl+pl});
  }
  cands.sort((p,q)=>p.sc-q.sc);
  best=!cands.length?null:diff=='easy'?cands[Math.random()*cands.length|0]:diff=='med'?cands[Math.min(cands.length-1,Math.random()*3|0)]:cands[0];
  const nz={easy:.18,med:.06,hard:.012}[diff];
  let a,sp;
  if(best){a=best.a+(Math.random()-.5)*nz*2;sp=Math.min(26,8+best.d*.03)*(diff=='easy'?.7+Math.random()*.6:1)}
  else{const t=tg.slice().sort((p,q)=>Math.hypot(p.x-c.x,p.y-c.y)-Math.hypot(q.x-c.x,q.y-c.y))[0];a=Math.atan2(t.y-c.y,t.x-c.x)+(Math.random()-.5)*nz;sp=14+Math.random()*8}
  if(!brkDone){sp=26}
  fire(a,sp,botSk);
}
function botTick(){
  if(!bot||botBusy||botThink||turn!==1||moving||pend||over)return;
  botBusy=true;
  setTimeout(()=>{botBusy=false;if(bot&&turn===1&&!moving&&!pend&&!over)botPlay()},hand?900:1300);
}
mt.onclick=()=>{cfg.muted=!cfg.muted;saveCfg();applyCfg()};

const tid=Math.random().toString(36).slice(2,10),NTFY='https://ntfy.sh/sinuca-br-v1-';
let G=null,snapCb=null,es=null,onRoomMsg=null;
function notify(){if(snapCb&&G)snapCb({exists:true,data:()=>G})}
function send(m){m.from=tid;fetch(NTFY+code,{method:'POST',body:JSON.stringify(m),keepalive:true}).catch(()=>say('Falha de conexão ao enviar. Verifique a internet.'))}
function netBad(){roomInfo.textContent='Conexão perdida — reconectando…';roomInfo.classList.add('bad')}
function reconnected(){roomInfo.classList.remove('bad');notify();send({t:'hello'});toast('Reconectado ')}
function openRoom(cd,onopen){
  code=cd;if(es)es.close();
  const e=new EventSource(NTFY+cd+'/sse');es=e;
  e.onopen=()=>{if(onopen){const f=onopen;onopen=null;f()}else if(online&&G)reconnected()};
  e.onerror=()=>{if(online&&G){netBad();if(e.readyState===2)setTimeout(()=>{if(es===e)openRoom(code,null)},2000)}};
  e.onmessage=ev=>{try{const d=JSON.parse(ev.data);if(d.event!=='message')return;const m=JSON.parse(d.message);if(m.from!==tid&&onRoomMsg)onRoomMsg(m)}catch(x){}};
}
addEventListener('online',()=>{if(online&&G)send({t:'hello'})});
let byeSent=false;
addEventListener('pagehide',()=>{if(online&&G&&amReady&&!byeSent){byeSent=true;send({t:'bye',by:me})}});
function roomMsg(m){
  if(!G)return;
  if(m.t==='u'){Object.assign(G,m.p);notify()}
  else if(m.t==='hello'){send({t:'full',to:m.from,g:G})}
  else if(m.t==='bye'){
    // o adversário saiu da sala (menu, fechou ou recarregou a aba)
    if(!online||!amReady||m.by===me)return;
    if(over){toast(pn(1-me)+' saiu da sala.');return}
    over=true;winner=me;moving=false;pend=null;lockA=null;pull=null;drag=null;
    say('Fim de jogo! '+pn(me)+' venceu ('+pn(1-me)+' saiu da partida)');ui();pubState();
  }
  else if(m.t==='full'&&m.to===tid&&m.g){
    const a=G.state?G.state.seq:0,b=m.g.state?m.g.state.seq:0,sa=G.shot?G.shot.seq:0,sb=m.g.shot?m.g.shot.seq:0;
    if(b>a||sb>sa){G=m.g;notify()}
    else if((a>b||sa>sb)&&!m.back)send({t:'full',to:m.from,back:1,g:G});
  }
}
const RXC=1200;let rxCool=0;
function showReact(i,e){
  const pl=document.getElementById('p'+i).getBoundingClientRect(),d=document.createElement('div');
  d.className='rx';d.textContent=e;d.style.left=(pl.left+pl.width/2-22)+'px';d.style.top=(pl.bottom+6)+'px';
  document.body.append(d);setTimeout(()=>d.remove(),2000);snd('hit',.25);
}
reacts.querySelectorAll('button').forEach(b=>b.onclick=()=>{
  if(!online||!G||Date.now()<rxCool)return;rxCool=Date.now()+RXC;
  const e=b.textContent,id=Math.random().toString(36).slice(2);lastReactId=id;showReact(me,e);
  ref.update({react:{id,by:me,e}}).catch(fail);
});
function diag(base){
  fetch('https://ntfy.sh/v1/health').then(r=>r.json()).then(j=>say(base+' O servidor respondeu, mas a conexão em tempo real foi bloqueada (rede, firewall ou extensão).')).catch(()=>say(base+' Sem acesso a ntfy.sh: abra o arquivo baixado direto no Chrome/Edge (não dentro do preview do Claude) e confira se sua rede/antivírus não bloqueia.'));
}
function mkRef(){return{update(p){Object.assign(G,p);send({t:'u',p});notify();return Promise.resolve()}}}
function memGet(k){try{return localStorage.getItem(k)||''}catch(e){return ''}}
function memSet(k,v){try{localStorage.setItem(k,v)}catch(e){}}
function memUI(){const n=memGet('sn_name'),r=memGet('sn_room');if(n&&!inName.value)inName.value=n;bLast.hidden=!r;bLast.textContent='Voltar à última sala ('+r+')'}
bLast.onclick=()=>{inCode.value=memGet('sn_room');bJn.click()};
function startOnline(){
  online=true;first=true;lastShot=0;lastState=0;amReady=false;
  ref=mkRef();snapCb=sn=>{if(sn.exists)onGame(sn.data())};
  lobby.hidden=true;roomInfo.hidden=false;reacts.hidden=false;notify();
}
bMk.onclick=()=>{
  const name=(inName.value||'Jogador 1').trim().slice(0,14);if(inName.value.trim())memSet('sn_name',name);
  const cd=Array.from({length:4},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ'[Math.random()*24|0]).join('');
  say('Criando sala…');
  let ok=false;setTimeout(()=>{if(!ok)diag('Não consegui criar a sala.')},8000);
  onRoomMsg=m=>{
    if(m.t==='join'&&G){
      if(!G.p[1]||G.p[1].id===m.id){G.p[1]={id:m.id,name:m.name};send({t:'full',to:m.from,g:G});notify()}
      else send({t:'busy',to:m.from});
    }else roomMsg(m);
  };
  openRoom(cd,()=>{ok=true;memSet('sn_room',cd);me=0;online=false;reset();G={p:[{id:cid,name},null],state:pack(0),shot:null};startOnline()});
};
bJn.onclick=()=>{
  const c=inCode.value.trim().toUpperCase(),name=(inName.value||'Jogador 2').trim().slice(0,14);if(inName.value.trim())memSet('sn_name',name);
  if(c.length!==4){say('Digite o código de 4 letras da sala.');return}
  say('Conectando à sala…');
  let done=false,tries=0;
  const fin=m=>{if(!done){done=true;clearInterval(iv);if(es)es.close();say(m)}};
  const ask=()=>{if(++tries>5)return fin('Sala não encontrada. Confira o código e se seu amigo continua com a sala aberta.');send({t:'join',id:cid,name})};
  let iv;
  onRoomMsg=m=>{
    if(done)return;
    if(m.t==='busy'&&m.to===tid)fin('Sala cheia.');
    else if(m.t==='full'&&m.to===tid){done=true;clearInterval(iv);memSet('sn_room',c);G=m.g;me=1;online=false;startOnline();onRoomMsg=roomMsg}
  };
  openRoom(c,()=>{ask();iv=setInterval(ask,2500)});
  setTimeout(()=>{if(!done&&(!es||es.readyState!==1)){done=true;clearInterval(iv);diag('Não consegui entrar na sala.')}},8000);
};
function trajectory(c,a){
  if(cfg.aimline===false)return;
  let x=c.x,y=c.y,dx=Math.cos(a),dy=Math.sin(a),hit=null,bn=0;
  const pts=[[x,y]];
  for(let i=0;i<1400&&!hit;i++){
    x+=dx*2;y+=dy*2;
    for(const b of balls){if(b!==c&&!b.out&&Math.hypot(b.x-x,b.y-y)<2*R){hit=b;break}}
    if(hit)break;
    let w=false;
    if(x<M+R){x=M+R;dx=-dx;w=true}
    if(x>W-M-R){x=W-M-R;dx=-dx;w=true}
    if(y<M+R){y=M+R;dy=-dy;w=true}
    if(y>H-M-R){y=H-M-R;dy=-dy;w=true}
    if(w){pts.push([x,y]);if(++bn>2)break}
  }
  pts.push([x,y]);
  const gg=grp[turn],legal=!hit||!brkDone||(gg?(rem(gg)>0?grpOf(hit.n)==gg:hit.n==8):hit.n!=8),bad=!pr&&!mm&&!!hit&&brkDone&&!legal;
  const LC=bad?'rgba(255,70,70,.95)':'rgba(255,255,255,.85)',LS=bad?'#ff2d2d':'#fff';
  ctx.save();ctx.lineCap='round';
  ctx.setLineDash([6,6]);ctx.lineDashOffset=-(performance.now()/35)%12;ctx.shadowColor=LS;ctx.shadowBlur=6;ctx.strokeStyle=LC;ctx.lineWidth=2;
  ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();ctx.arc(x,y,R,0,7);ctx.strokeStyle=bad?'#ff2d2d':'rgba(255,255,255,.9)';ctx.lineWidth=1.5;ctx.stroke();
  if(hit){
    ctx.save();ctx.beginPath();ctx.arc(hit.x,hit.y,R+3,0,7);ctx.strokeStyle=bad?'#ff2d2d':'#6dff9a';ctx.lineWidth=2.5;ctx.stroke();
    if(bad){ctx.beginPath();ctx.moveTo(hit.x-6,hit.y-6);ctx.lineTo(hit.x+6,hit.y+6);ctx.moveTo(hit.x+6,hit.y-6);ctx.lineTo(hit.x-6,hit.y+6);ctx.lineWidth=3;ctx.stroke()}
    ctx.restore();
    const ex=hit.x-x,ey=hit.y-y,el=Math.hypot(ex,ey)||1,nx=ex/el,ny=ey/el;
    ctx.strokeStyle=bad?'#ff2d2d':'#ffd24a';ctx.lineWidth=2.5;
    ctx.beginPath();ctx.moveTo(hit.x,hit.y);ctx.lineTo(hit.x+nx*70,hit.y+ny*70);ctx.stroke();
    const dot=dx*nx+dy*ny,tx=dx-dot*nx,ty=dy-dot*ny,tl=Math.hypot(tx,ty);
    if(tl>.05){
      ctx.strokeStyle='rgba(255,255,255,.7)';ctx.lineWidth=2;
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+tx/tl*40*tl,y+ty/tl*40*tl);ctx.stroke();
    }
  }
  ctx.restore();
}
let AC=null,muted=false,shake=0,zoom=0,SC=1,ctrail=[];
const DT={drop:.055,hit:.09,pt:.035,glow:.06,stick:.09,banner:.012,conf:.004};
let NB=null;
function vib(p){if(cfg.vib!==false&&navigator.vibrate)try{navigator.vibrate(p)}catch(e){}}
function nz(){if(!NB){NB=AC.createBuffer(1,Math.floor(AC.sampleRate*.4),AC.sampleRate);const d=NB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}return NB}
function tn(f0,f1,dur,vol,type,t){const o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(30,f1),t+dur);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);o.connect(g);g.connect(AC.destination);o.start(t);o.stop(t+dur+.03)}
function bs(freq,q,dur,vol,t,type){const s=AC.createBufferSource(),f=AC.createBiquadFilter(),g=AC.createGain();s.buffer=nz();f.type=type||'bandpass';f.frequency.value=freq;f.Q.value=q;g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0008,t+dur);s.connect(f);f.connect(g);g.connect(AC.destination);s.start(t,Math.random()*.15);s.stop(t+dur+.03)}
function snd(k,v){
  if(muted||!AC)return;
  if(AC.state==='suspended')AC.resume();
  v=Math.max(.08,Math.min(1,v||.5));const t=AC.currentTime,j=.92+Math.random()*.16;
  if(k==='hit'){bs(3400*j,1.4,.03,.9*v,t);tn(2100*j,1300*j,.05,.16*v,'triangle',t);tn(420,260,.06,.22*v,'sine',t)}
  else if(k==='cue'){bs(2300*j,2.2,.022,.7*v+.15,t);tn(240*j,130,.07,.38*v+.1,'sine',t);bs(700,.8,.05,.25*v,t,'lowpass')}
  else if(k==='rail'){bs(260*j,.7,.1,.8*v,t,'lowpass');tn(120*j,55,.11,.4*v,'sine',t)}
  else if(k==='pocket'){bs(900,.9,.22,.35*v,t);bs(420,1.5,.2,.25*v,t+.02,'lowpass');tn(200*j,70,.2,.3*v,'sine',t);bs(520,2,.06,.55*v,t+.24);tn(150,95,.09,.3*v,'sine',t+.24)}
}
addEventListener('pointerdown',()=>{if(!AC){try{AC=new(window.AudioContext||window.webkitAudioContext)()}catch(x){}}});
function banner(text,col){fx.push({k:'banner',text,col,t:0})}
function confetti(){const C=['#ff5a5a','#ffd84a','#5ad1ff','#7dffb0','#ff8ad8','#fff'];for(let i=0;i<130;i++)fx.push({k:'conf',x:Math.random()*W,y:-10-Math.random()*80,vx:Math.random()*2-1,vy:Math.random()*2,r:Math.random()*6,col:C[i%6],t:0})}
const tbl=document.createElement('canvas');tbl.width=W;tbl.height=H;
function buildTable(){
  BSH=null;
  tbl.width=Math.round(W*SC);tbl.height=Math.round(H*SC);
  const t=tbl.getContext('2d');t.setTransform(SC,0,0,SC,0,0);
  let g=t.createLinearGradient(0,0,0,H);g.addColorStop(0,'#9a6733');g.addColorStop(.5,'#573317');g.addColorStop(1,'#80502a');
  t.fillStyle=g;t.fillRect(0,0,W,H);
  for(let i=0;i<150;i++){t.strokeStyle=(i%2?'rgba(0,0,0,':'rgba(255,225,175,')+(.04+Math.random()*.09)+')';t.lineWidth=.4+Math.random()*1.6;const y=Math.random()*H;t.beginPath();t.moveTo(0,y);t.bezierCurveTo(W*.3,y+Math.random()*14-7,W*.65,y+Math.random()*14-7,W,y+Math.random()*10-5);t.stroke()}
  const bev=t.createLinearGradient(0,0,0,H);bev.addColorStop(0,'rgba(255,240,210,.35)');bev.addColorStop(.12,'rgba(255,240,210,0)');bev.addColorStop(.88,'rgba(0,0,0,0)');bev.addColorStop(1,'rgba(0,0,0,.45)');
  t.fillStyle=bev;t.fillRect(0,0,W,H);
  t.lineWidth=2;t.strokeStyle='rgba(255,235,200,.45)';t.strokeRect(2,2,W-4,H-4);
  t.strokeStyle='rgba(0,0,0,.55)';t.strokeRect(M-9,M-9,W-2*M+18,H-2*M+18);
  const FC=curFelt(),cg=t.createLinearGradient(0,M-8,0,H-M+8);cg.addColorStop(0,FC.cg[0]);cg.addColorStop(.5,FC.cg[1]);cg.addColorStop(1,FC.cg[2]);
  t.fillStyle=cg;t.fillRect(M-8,M-8,W-2*M+16,H-2*M+16);
  t.strokeStyle='rgba(255,255,255,.22)';t.lineWidth=1.5;t.strokeRect(M-7.5,M-7.5,W-2*M+15,H-2*M+15);
  const f=t.createRadialGradient(W/2,H*.42,30,W/2,H/2,470);f.addColorStop(0,FC.f[0]);f.addColorStop(.45,FC.f[1]);f.addColorStop(1,FC.f[2]);
  t.fillStyle=f;t.fillRect(M-3,M-3,W-2*M+6,H-2*M+6);
  t.save();t.beginPath();t.rect(M-3,M-3,W-2*M+6,H-2*M+6);t.clip();
  for(let i=0;i<12000;i++){t.fillStyle=Math.random()<.5?'rgba(255,255,255,.045)':'rgba(0,0,0,.055)';t.fillRect(M+Math.random()*(W-2*M),M+Math.random()*(H-2*M),1.2,1.2)}
  t.strokeStyle='rgba(0,0,0,.035)';t.lineWidth=.6;for(let x=-H;x<W;x+=3){t.beginPath();t.moveTo(x,0);t.lineTo(x+H,H);t.stroke()}
  const lamp=t.createRadialGradient(W/2,H*.4,10,W/2,H*.45,330);lamp.addColorStop(0,'rgba(255,245,200,.22)');lamp.addColorStop(1,'rgba(255,245,200,0)');t.fillStyle=lamp;t.fillRect(0,0,W,H);
  t.shadowColor='rgba(0,0,0,.65)';t.shadowBlur=16;t.strokeStyle='#000';t.lineWidth=8;t.strokeRect(M-7,M-7,W-2*M+14,H-2*M+14);t.restore();
  const dm=(x,y)=>{const d=t.createRadialGradient(x-1,y-1,0,x,y,3.4);d.addColorStop(0,'#fffdf0');d.addColorStop(.6,'#e9dcc0');d.addColorStop(1,'#a58a55');t.fillStyle=d;t.beginPath();t.arc(x,y,3.2,0,7);t.fill()};
  for(let i=1;i<8;i++){if(i==4)continue;const x=M+(W-2*M)*i/8;dm(x,M-20);dm(x,H-M+20)}
  for(let i=1;i<4;i++){const y=M+(H-2*M)*i/4;dm(M-20,y);dm(W-M+20,y)}
  t.strokeStyle='rgba(255,255,255,.22)';t.lineWidth=1.5;t.beginPath();t.moveTo(HEAD,M);t.lineTo(HEAD,H-M);t.stroke();
  t.fillStyle='rgba(255,255,255,.4)';[[HEAD,H/2],[520,H/2]].forEach(q=>{t.beginPath();t.arc(q[0],q[1],2.4,0,7);t.fill()});
  for(const q of pockets){
    const bg=t.createLinearGradient(q[0]-PR,q[1]-PR,q[0]+PR,q[1]+PR);bg.addColorStop(0,'#f0d27a');bg.addColorStop(.5,'#9b7226');bg.addColorStop(1,'#e6c569');
    t.beginPath();t.arc(q[0],q[1],PR+6,0,7);t.fillStyle='#1a0e06';t.fill();
    t.beginPath();t.arc(q[0],q[1],PR+4.5,0,7);t.fillStyle=bg;t.fill();
    const rg=t.createRadialGradient(q[0],q[1],PR-6,q[0],q[1],PR+3);rg.addColorStop(0,'#2a170a');rg.addColorStop(1,'#5a3a1c');
    t.beginPath();t.arc(q[0],q[1],PR+2,0,7);t.fillStyle=rg;t.fill();
    t.save();t.setLineDash([3,3]);t.strokeStyle='rgba(255,220,150,.55)';t.lineWidth=1;t.beginPath();t.arc(q[0],q[1],PR+.5,0,7);t.stroke();t.restore();
    const pg=t.createRadialGradient(q[0]-3,q[1]-3,1,q[0],q[1],PR-2);pg.addColorStop(0,'#1c1c1c');pg.addColorStop(1,'#000');
    t.beginPath();t.arc(q[0],q[1],PR-2,0,7);t.fillStyle=pg;t.fill();
    t.save();t.beginPath();t.arc(q[0],q[1],PR-2,0,7);t.clip();t.strokeStyle='rgba(170,130,80,.3)';t.lineWidth=.8;
    for(let k=-PR;k<PR*2;k+=4){t.beginPath();t.moveTo(q[0]-PR+k,q[1]-PR);t.lineTo(q[0]-PR+k+PR*2,q[1]+PR);t.stroke();t.beginPath();t.moveTo(q[0]+PR-k,q[1]-PR);t.lineTo(q[0]+PR-k-PR*2,q[1]+PR);t.stroke()}
    const sh=t.createRadialGradient(q[0],q[1],2,q[0],q[1],PR);sh.addColorStop(0,'rgba(0,0,0,.85)');sh.addColorStop(1,'rgba(0,0,0,0)');t.fillStyle=sh;t.fillRect(q[0]-PR,q[1]-PR,2*PR,2*PR);t.restore();
  }
}
function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath()}
function powerBar(d){
  const p=d/150,bw=260,bh=12,x=W/2-bw/2,y=H-19;
  ctx.save();
  ctx.fillStyle='rgba(8,5,3,.8)';rr(x-6,y-6,bw+12,bh+12,9);ctx.fill();ctx.strokeStyle='rgba(232,194,106,.85)';ctx.lineWidth=1.5;ctx.stroke();
  const g=ctx.createLinearGradient(x,0,x+bw,0);g.addColorStop(0,'#3dff8a');g.addColorStop(.55,'#ffd84a');g.addColorStop(1,'#ff4a3a');
  ctx.save();rr(x,y,bw,bh,6);ctx.clip();ctx.fillStyle='rgba(255,255,255,.08)';ctx.fillRect(x,y,bw,bh);
  ctx.shadowColor='rgba(255,200,80,.9)';ctx.shadowBlur=10;ctx.fillStyle=g;ctx.fillRect(x,y,bw*p,bh);ctx.shadowBlur=0;ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(x,y,bw*p,bh*.4);ctx.restore();
  ctx.fillStyle='rgba(255,255,255,.6)';for(let i=1;i<10;i++)ctx.fillRect(x+bw*i/10-.5,y+(i%5?bh*.55:bh*.15),1,i%5?bh*.45:bh*.85);
  ctx.font='700 10px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.7)';ctx.strokeText(Math.round(p*100)+'%',x+bw/2,y-10);ctx.fillStyle='#fff';ctx.fillText(Math.round(p*100)+'%',x+bw/2,y-10);
  ctx.restore();
}
function drawRack(){
  const k=.586,d=(R+3)/Math.cos(Math.atan(k)),ax=520-d/k,ex=520+4*R*1.75+R*1.25,hh=k*(ex-520)+d,cy=H/2;
  ctx.save();ctx.globalAlpha=rackF<55?1:Math.max(0,1-(rackF-55)/25);ctx.lineJoin='round';
  ctx.beginPath();ctx.moveTo(ax,cy);ctx.lineTo(ex,cy-hh);ctx.lineTo(ex,cy+hh);ctx.closePath();
  ctx.shadowColor='rgba(0,0,0,.6)';ctx.shadowBlur=8;ctx.shadowOffsetY=4;ctx.lineWidth=9;ctx.strokeStyle='#6b4423';ctx.stroke();
  ctx.shadowColor='transparent';ctx.lineWidth=5;ctx.strokeStyle='#c58b4a';ctx.stroke();ctx.lineWidth=1.2;ctx.strokeStyle='rgba(255,230,180,.6)';ctx.stroke();
  ctx.restore();
}
function drawTop(){
  const v=ctx.createRadialGradient(W/2,H/2,H*.38,W/2,H/2,W*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.42)');
  ctx.fillStyle=v;ctx.fillRect(0,0,W,H);
  for(const e of fx){
    if(e.k=='banner'){
      const t=e.t,a=t<.12?t/.12:t>.72?(1-t)/.28:1,sc=t<.12?.4+.8*(t/.12):t<.2?1.2-.2*((t-.12)/.08):1+(t>.72?(t-.72)*.5:0);
      ctx.save();ctx.translate(W/2,H/2-6);
      const bh=74*Math.min(1,t/.1);ctx.globalAlpha=a*.92;
      const rg=ctx.createLinearGradient(-W/2,0,W/2,0);rg.addColorStop(0,'rgba(0,0,0,0)');rg.addColorStop(.2,'rgba(8,5,3,.75)');rg.addColorStop(.8,'rgba(8,5,3,.75)');rg.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle=rg;ctx.fillRect(-W/2,-bh/2,W,bh);
      ctx.fillStyle='rgba(232,194,106,.85)';ctx.fillRect(-W*.34,-bh/2,W*.68,1.5);ctx.fillRect(-W*.34,bh/2-1.5,W*.68,1.5);
      ctx.globalAlpha=a;ctx.scale(sc,sc);
      ctx.font='400 52px Bungee,Impact,system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.lineJoin='round';
      ctx.lineWidth=9;ctx.strokeStyle='rgba(0,0,0,.75)';ctx.strokeText(e.text,0,2);
      const tg=ctx.createLinearGradient(0,-28,0,28);tg.addColorStop(0,'#fff');tg.addColorStop(.5,e.col);tg.addColorStop(1,e.col);
      ctx.shadowColor=e.col;ctx.shadowBlur=26;ctx.fillStyle=tg;ctx.fillText(e.text,0,2);
      ctx.restore();
    }else if(e.k=='conf'){
      ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.t*40+e.r);ctx.fillStyle=e.col;ctx.globalAlpha=Math.min(1,(1-e.t)*3);ctx.fillRect(-4,-2,8,4);ctx.restore();
    }
  }
}
function stick(c,a,gap,si){
  const K=SK[si==null?sel:si]||SK[0],im=K.img;
  if(im&&im.complete&&im.naturalWidth){
    const ux=Math.cos(a),uy=Math.sin(a),x0=c.x-ux*(R+3+gap),y0=c.y-uy*(R+3+gap),L=300,Wd=L*im.naturalWidth/im.naturalHeight;
    ctx.save();ctx.translate(x0,y0);ctx.rotate(a+Math.PI/2);
    ctx.shadowColor='rgba(0,0,0,.5)';ctx.shadowBlur=9;ctx.shadowOffsetX=6;ctx.shadowOffsetY=10;
    ctx.drawImage(im,-Wd/2,0,Wd,L);ctx.restore();return;
  }
  const ux=Math.cos(a),uy=Math.sin(a),x0=c.x-ux*(R+3+gap),y0=c.y-uy*(R+3+gap),x1=x0-ux*190,y1=y0-uy*190;
  ctx.save();ctx.lineCap='round';
  const g=ctx.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,'#f1d9a8');g.addColorStop(.7,'#c58b4a');g.addColorStop(1,'#3b2412');
  ctx.strokeStyle='rgba(0,0,0,.25)';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(x0+3,y0+4);ctx.lineTo(x1+3,y1+4);ctx.stroke();
  ctx.strokeStyle=g;ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();
  ctx.strokeStyle='#7fd0ff';ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x0-ux*4,y0-uy*4);ctx.stroke();
  ctx.restore();
}
function draw(){
  ctx.setTransform(SC,0,0,SC,0,0);
  ctx.save();
  if(cfg.shake!==false&&shake>.2)ctx.translate((Math.random()-.5)*shake,(Math.random()-.5)*shake);
  if(cfg.zoomfx!==false&&zoom>.001){ctx.translate(W/2,H/2);ctx.scale(1+zoom,1+zoom);ctx.translate(-W/2,-H/2)}
  draw0();
  ctx.restore();
  drawTop();
}
function draw0(){
  ctx.drawImage(tbl,0,0,W,H);
  const c=balls[0],placingNow=hand&&canAct();
  if(ctrail.length>1){ctx.save();ctx.lineCap='round';for(let i=1;i<ctrail.length;i++){const f=i/ctrail.length;ctx.strokeStyle='rgba(255,255,255,'+(f*.3)+')';ctx.lineWidth=R*1.5*f;ctx.beginPath();ctx.moveTo(ctrail[i-1][0],ctrail[i-1][1]);ctx.lineTo(ctrail[i][0],ctrail[i][1]);ctx.stroke()}ctx.restore()}
  for(const b of balls){
    if(b.out||(b.n==0&&placingNow))continue;
    const sp=Math.hypot(b.vx,b.vy);
    if(sp>4){ctx.save();ctx.lineCap='round';ctx.strokeStyle='rgba(255,255,255,'+Math.min(.2,(sp-4)*.02)+')';ctx.lineWidth=R*1.3;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-b.vx*2.4,b.y-b.vy*2.4);ctx.stroke();ctx.restore()}
    if(rackF<55&&b.n>0&&b.fx!=null){const q=1-rackF/55,e2=q*q*q;ball({x:b.x+b.fx*e2,y:b.y+b.fy*e2,n:b.n,p:b.p})}else ball(b);
  }
  if(rackF<80&&!mm&&!(pr&&pc))drawRack();
  if(mm&&!over&&!moving&&!pend&&rackF>=60&&(!(bot&&turn===1)&&(!online||(turn===me&&amReady)))){
    const tt=performance.now()/260;
    for(const b of balls){
      if(b.out)continue;
      if(b===mmSel){ctx.save();ctx.beginPath();ctx.arc(b.x,b.y,R+5,0,7);ctx.strokeStyle='#ffd24a';ctx.lineWidth=2.5;ctx.shadowColor='#ffd24a';ctx.shadowBlur=10;ctx.stroke();ctx.restore()}
      else if(b.o===turn&&!mmSel){ctx.save();ctx.beginPath();ctx.arc(b.x,b.y,R+3+Math.sin(tt)*2,0,7);ctx.strokeStyle='rgba(255,255,255,.85)';ctx.lineWidth=2;ctx.stroke();ctx.restore()}
    }
    if(!mmSel){const tx='Segure numa bola '+(turn?'amarela':'vermelha')+' sua e puxe para trás para tacar';ctx.save();ctx.font='600 13px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(tx,W/2,21);ctx.fillStyle='#fff';ctx.fillText(tx,W/2,21);ctx.restore()}
  }
  for(const e of fx){
    if(e.k=='drop'){const u=Math.min(1,e.t*1.4);ctx.globalAlpha=1-e.t*.9;ball({x:e.b.x+(e.tx-e.b.x)*u,y:e.b.y+(e.ty-e.b.y)*u,n:e.b.n,p:e.b.p,o:e.b.o},1-.6*e.t)}
    else if(e.k=='pt'){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=1-e.t;const gr=ctx.createRadialGradient(e.x,e.y,0,e.x,e.y,5);gr.addColorStop(0,'#fff6c0');gr.addColorStop(1,'rgba(255,190,60,0)');ctx.fillStyle=gr;ctx.fillRect(e.x-5,e.y-5,10,10);ctx.globalCompositeOperation='source-over'}
    else if(e.k=='hit'){ctx.globalAlpha=(1-e.t)*.8;ctx.strokeStyle='#fff';ctx.lineWidth=2;ctx.beginPath();ctx.arc(e.x,e.y,4+e.t*14,0,7);ctx.stroke()}
    else if(e.k=='glow'){ctx.globalCompositeOperation='lighter';ctx.globalAlpha=(1-e.t)*.7;ctx.strokeStyle='#ffd36a';ctx.lineWidth=3;ctx.beginPath();ctx.arc(e.x,e.y,PR-3+e.t*26,0,7);ctx.stroke();ctx.globalCompositeOperation='source-over'}
    else if(e.k=='stick'){ctx.globalAlpha=1-e.t;stick({x:e.x,y:e.y},e.a,-4+e.t*60,e.sk)}
    ctx.globalAlpha=1;
  }
  if(pend)stick(c,pend.a,pend.d*.4*(1-pend.t/pend.T),pend.sk);
  if(drag&&!hand){
    const dx=c.x-drag.x,dy=c.y-drag.y,d=Math.min(Math.hypot(dx,dy),150),a=Math.atan2(dy,dx);
    if(d>=8){trajectory(c,a);stick(c,a,d*.4);powerBar(d)}
  }
  if(!hand&&!drag&&canAct()&&(lockA!=null||mp)){
    const a=lockA!=null?lockA:Math.atan2(mp.y-c.y,mp.x-c.x),d=pull?pull.d:0;
    trajectory(c,a);stick(c,a,4+d*.4);
    if(lockA!=null){ctx.save();ctx.beginPath();ctx.arc(c.x,c.y,R+6,0,7);ctx.strokeStyle='#ffd24a';ctx.lineWidth=2;ctx.setLineDash([4,4]);ctx.stroke();ctx.restore()}
    if(d>=8){powerBar(d)}
    if(tFine&&!pull)loupe(c,a);
    const tx=tFine?(pull?'Solte para tacar':(tAim?'Arraste para mirar. Solte para travar o ângulo':'Ajuste a mira no controle e puxe para trás para tacar')):lockA==null?'Clique esquerdo: confirmar ângulo':pull?'Solte para tacar • Botão direito: cancelar':'Segure e puxe o mouse para trás • Botão direito: cancelar';
    ctx.save();ctx.font='600 13px system-ui,sans-serif';ctx.textAlign='center';ctx.lineWidth=3;ctx.strokeStyle='rgba(0,0,0,.6)';ctx.strokeText(tx,W/2,21);ctx.fillStyle='#fff';ctx.fillText(tx,W/2,21);ctx.restore();
  }
  if(placingNow){
    const q=hv||{x:HEAD,y:H/2},ok=okPos(q.x,q.y);
    ctx.globalAlpha=.75;ball({x:q.x,y:q.y,n:0,p:[0,0,1]});ctx.globalAlpha=1;
    ctx.beginPath();ctx.arc(q.x,q.y,R+4,0,7);ctx.strokeStyle=ok?'#6dff9a':'#ff6b6b';ctx.lineWidth=2;ctx.stroke();
  }
}
const TLIM=40,TGRACE=15;
function resign(){
  if(!online||over||!amReady)return;
  const op=1-me;over=true;winner=op;moving=false;pend=null;lockA=null;pull=null;drag=null;
  say('Fim de jogo! '+pn(op)+' venceu (desistência de '+pn(me)+')');ui();pubState();
}
function tmTimeout(){
  tmIdle=false;const loser=turn,op=1-turn;tmMiss[loser]=(tmMiss[loser]||0)+1;
  lockA=null;pull=null;drag=null;placing=false;hv=null;
  if(tmMiss[loser]>=3){
    over=true;winner=op;say('Fim de jogo! '+pn(op)+' venceu (tempo esgotado 3 vezes seguidas)');
  }else{
    turn=op;hand=!mm;
    say('Tempo esgotado! '+pn(op)+' joga'+(mm?'.':' com a branca na mão.'));
  }
  ui();pubState();
}
function pubState(){const n=lastShot+1;lastShot=n;ref.update({shot:{seq:n,by:me,a:0,sp:0},state:pack(n)}).catch(fail)}
function tmTick(){
  const act=online&&amReady&&!over&&!moving&&!pend&&rackF>=60&&!game.hidden;
  if(!act){tmIdle=false;if(!tmEl.hidden)tmEl.hidden=true;return}
  const key=turn+'|'+lastShot+'|'+lastState;
  if(!tmIdle||key!==tmKey){tmIdle=true;tmKey=key;tmDl=Date.now()+TLIM*1000}
  const raw=(tmDl-Date.now())/1000,left=Math.max(0,Math.ceil(raw));
  tmEl.hidden=false;tmEl.textContent=left;tmEl.classList.toggle('low',left<=10);tmEl.classList.toggle('mine',turn===me);
  // quem está na vez conta o próprio tempo; se ele sumiu (aba fechada, sem internet),
  // quem está esperando aplica o tempo esgotado depois de uma folga de 15 s
  if(left<=0&&turn===me)tmTimeout();
  else if(turn!==me&&raw<=-TGRACE)tmTimeout();
}
function setFine(){if(lockA!=null)lockA=fineBase+fine.value/100*0.12}
fine.oninput=setFine;
fnM.onclick=()=>{if(lockA!=null){fineBase-=0.003;setFine()}};
fnP.onclick=()=>{if(lockA!=null){fineBase+=0.003;setFine()}};
fnX.onclick=()=>{lockA=null;pull=null;tAim=false;fine.value=0};
let fpShown=false;
function aimPoint(c,a){
  let x=c.x,y=c.y,dx=Math.cos(a),dy=Math.sin(a),bn=0;
  for(let i=0;i<1400;i++){
    x+=dx*2;y+=dy*2;
    for(const b of balls){if(b!==c&&!b.out&&Math.hypot(b.x-x,b.y-y)<2*R)return{x,y}}
    let w=false;
    if(x<M+R){x=M+R;dx=-dx;w=true}if(x>W-M-R){x=W-M-R;dx=-dx;w=true}
    if(y<M+R){y=M+R;dy=-dy;w=true}if(y>H-M-R){y=H-M-R;dy=-dy;w=true}
    if(w&&++bn>2)break;
  }
  return{x,y};
}
function loupe(c,a){
  const ap=aimPoint(c,a),lr=58,zr=27,lx=ap.x<W/2?W-90:90,ly=H/2;
  ctx.save();ctx.beginPath();ctx.arc(lx,ly,lr,0,7);ctx.fillStyle='#0a0a0a';ctx.fill();ctx.clip();
  ctx.drawImage(cv,(ap.x-zr)*SC,(ap.y-zr)*SC,2*zr*SC,2*zr*SC,lx-lr,ly-lr,2*lr,2*lr);
  ctx.restore();
  ctx.save();ctx.beginPath();ctx.arc(lx,ly,lr,0,7);ctx.strokeStyle='#f0cf73';ctx.lineWidth=3;ctx.stroke();
  ctx.beginPath();ctx.moveTo(lx-7,ly);ctx.lineTo(lx+7,ly);ctx.moveTo(lx,ly-7);ctx.lineTo(lx,ly+7);ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=1;ctx.stroke();ctx.restore();
}
// passo fixo de 60 por segundo: a física roda na mesma velocidade em telas de 60, 90, 120 ou 144 Hz
const TICK=1000/60;let lastT=0,acc=0;
function tick(){
  if(rackF<80){rackF++;if(rackF===38||rackF===47||rackF===55)snd('hit',.4+.1*(rackF%3))}
  if(pend){pend.t++;if(pend.t>=pend.T){const q=pend;pend=null;launch(q.a,q.sp,q.sk)}}
  if(moving)step();
  for(const e of fx){e.t+=DT[e.k];if(e.k=='pt'){e.x+=e.vx;e.y+=e.vy;e.vx*=.93;e.vy*=.93}if(e.k=='conf'){e.x+=e.vx;e.y+=e.vy;e.vy+=.05;e.vx*=.99}}
  fx=fx.filter(e=>e.t<1);
  if(shake>.2)shake*=.88;else shake=0;
  if(zoom>.001)zoom*=.9;else zoom=0;
  if(moving){const cb=balls[0];if(!cb.out&&Math.hypot(cb.vx,cb.vy)>2){ctrail.push([cb.x,cb.y]);if(ctrail.length>14)ctrail.shift()}else if(ctrail.length)ctrail.shift()}else ctrail=[];
}
function loop(ts){
  if(!lastT)lastT=ts;
  acc+=Math.min(250,ts-lastT);lastT=ts;
  tmTick();
  botTick();
  if((lockA!=null||pull)&&!canAct()){lockA=null;pull=null;tAim=false}
  {const sh=tFine&&lockA!=null&&!tAim&&canAct()&&!game.hidden&&menu.hidden&&!document.querySelector('.modal:not([hidden])');if(sh!==fpShown){fpShown=sh;finePanel.hidden=!sh}}
  let n=0;while(acc>=TICK&&n<15){tick();acc-=TICK;n++}
  if(n>=15)acc=0;
  draw();requestAnimationFrame(loop);
}
bFs.onclick=()=>{const d=document,e=d.documentElement;if(!(d.fullscreenElement||d.webkitFullscreenElement)){(e.requestFullscreen||e.webkitRequestFullscreen||(()=>0)).call(e)}else{(d.exitFullscreen||d.webkitExitFullscreen||(()=>0)).call(d)}};
if(!(document.documentElement.requestFullscreen||document.documentElement.webkitRequestFullscreen)){bFs.hidden=true;sFs.hidden=true}
function fit(){
  const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
  let w=r.width-16,h=r.height-20;if(w/2>h)w=h*2;w=Math.floor(w);h=Math.floor(w/2);
  cv.style.width=w+'px';cv.style.height=h+'px';
  const S=Math.max(1,Math.min(2.5,w*(window.devicePixelRatio||1)/W)),nw=Math.round(W*S);
  if(cv.width!==nw){cv.width=nw;cv.height=Math.round(H*S);SC=S;buildTable()}
}
addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(stage);
const mctx=mbg.getContext('2d'),MB=[];
for(let i=0;i<11;i++)MB.push({x:M+40+Math.random()*(W-2*M-80),y:M+40+Math.random()*(H-2*M-80),vx:(Math.random()-.5)*1.1,vy:(Math.random()-.5)*1.1,n:i});
function mBall(b){const x=b.x,y=b.y,r=R,c=b.n?cols[(b.n-1)%15]:'#f6f6f0';mctx.save();const sh=mctx.createRadialGradient(x+3,y+5,2,x+3,y+5,r*1.4);sh.addColorStop(0,'rgba(0,0,0,.5)');sh.addColorStop(1,'rgba(0,0,0,0)');mctx.fillStyle=sh;mctx.fillRect(x-2*r,y-2*r,4*r+6,4*r+8);const g=mctx.createRadialGradient(x-r*.4,y-r*.45,1,x,y,r*1.05);g.addColorStop(0,'#fff');g.addColorStop(.3,c);g.addColorStop(1,'rgba(0,0,0,.85)');mctx.fillStyle=g;mctx.beginPath();mctx.arc(x,y,r,0,7);mctx.fill();mctx.restore()}
let mLast=0;
function menuLoop(ts){
  if(menu.hidden)return;
  const f=mLast?Math.min(3,(ts-mLast)/TICK):1;mLast=ts;
  mctx.drawImage(tbl,0,0,W,H);
  for(const b of MB){b.x+=b.vx*f;b.y+=b.vy*f;if(b.x<M+R){b.x=M+R;b.vx=Math.abs(b.vx)}if(b.x>W-M-R){b.x=W-M-R;b.vx=-Math.abs(b.vx)}if(b.y<M+R){b.y=M+R;b.vy=Math.abs(b.vy)}if(b.y>H-M-R){b.y=H-M-R;b.vy=-Math.abs(b.vy)}}
  for(let i=0;i<MB.length;i++)for(let j=i+1;j<MB.length;j++){const a=MB[i],b=MB[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d<2*R&&d>0){const nx=dx/d,ny=dy/d,rv=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(rv>0){a.vx-=rv*nx;a.vy-=rv*ny;b.vx+=rv*nx;b.vy+=rv*ny}const ov=(2*R-d)/2;a.x-=nx*ov;a.y-=ny*ov;b.x+=nx*ov;b.y+=ny*ov}}
  for(const b of MB)mBall(b);
  requestAnimationFrame(menuLoop);
}
/* mini-desafios de treino */
const PCH=[
 {g:1,s:3,coin:5,c:[580,220],b:[[700,100,1]]},
 {g:1,s:3,coin:5,c:[400,150],b:[[400,300,2]]},
 {g:2,s:4,coin:5,c:[300,200],b:[[110,100,3],[130,300,4]]},
 {g:2,s:3,coin:5,c:[450,200],b:[[700,100,5],[700,300,6]]},
 {g:3,s:5,coin:8,c:[300,200],b:[[110,100,1],[400,300,9],[690,110,10]]},
 {g:3,s:4,coin:8,c:[400,230],b:[[100,110,2],[690,290,11],[400,90,12]]},
 {g:4,s:6,coin:10,c:[400,200],b:[[130,110,3],[680,110,13],[130,290,4],[680,290,14]]},
 {g:5,s:8,coin:12,c:[400,230],b:[[110,100,1],[400,110,2],[690,100,9],[110,300,10],[690,300,11]]}
];
function resetPC(){
  const L=PCH[pc.i];
  balls=[mk(L.c[0],L.c[1],0)];
  for(const q of L.b)balls.push(mk(q[0],q[1],q[2]));
  pc.n0=L.b.length;pc.shots=0;pc.got=0;
  rackF=0;for(const b of balls){b.fx=(Math.random()*2-1)*80;b.fy=(Math.random()*2-1)*100}
  turn=0;moving=false;shot=null;drag=null;over=false;grp=[null,null];hand=false;hv=null;placing=false;pend=null;fx=[];brkDone=true;lockA=null;pull=null;
  pcRes.hidden=true;ui();
  say('Desafio '+(pc.i+1)+': encaçape '+L.g+(L.g>1?' bolas':' bola')+' em até '+L.s+' tacadas.');
}
function pcStart(i){
  pc={i,n0:0,shots:0,got:0};pr=true;tour=false;mm=false;bot=false;online=false;
  modeTxt('Treino · Desafio '+(i+1));pcEl.hidden=true;pcRes.hidden=true;
  if(game.hidden)showGame();
  reset();
}
function pcEnd(win){
  const L=PCH[pc.i];over=true;let first=false;
  if(win){first=!st.pcDone.includes(pc.i);if(first){st.pcDone.push(pc.i);save();addCoins(L.coin)}}
  ui();
  pcRT.textContent=win?'Desafio concluído!':'Não deu desta vez';
  pcRP.textContent=win?(first?'+'+L.coin+' moedas pela primeira vez.':'Você já tinha concluído este, então sem moedas agora.'):'Você encaçapou '+pc.got+' de '+L.g+' em '+pc.shots+' tacadas. Tente de novo!';
  pcNext.hidden=!(win&&pc.i<PCH.length-1);
  say(win?'Desafio concluído!':'Acabaram as tacadas.');
  setTimeout(()=>{if(pc&&over)pcRes.hidden=false},1100);
}
function renderPc(){
  pcList.innerHTML='';
  const dn=(st.pcDone||[]).length;
  pcTxt.textContent='Concluídos: '+dn+' de '+PCH.length+'. A recompensa vale só na primeira vez que você vence cada desafio.';
  PCH.forEach((L,i)=>{
    const done=(st.pcDone||[]).includes(i);
    const d=document.createElement('button');d.className='tc'+(done?' done':'');
    d.innerHTML='<i class="pn"></i><span><b></b><small></small></span><strong></strong>';
    d.querySelector('.pn').textContent=i+1;
    d.querySelector('b').textContent='Desafio '+(i+1);
    d.querySelector('small').textContent='Encaçape '+L.g+(L.g>1?' bolas':' bola')+' em até '+L.s+' tacadas';
    d.querySelector('strong').textContent=done?'Feito':'+'+L.coin;
    d.onclick=()=>pcStart(i);pcList.appendChild(d);
  });
}
clPc.onclick=()=>{renderPc();updCoins();pcEl.hidden=false};
pcClose.onclick=()=>pcEl.hidden=true;pcEl.onclick=e=>{if(e.target===pcEl)pcEl.hidden=true};
pcRetry.onclick=()=>{pcRes.hidden=true;reset()};
pcNext.onclick=()=>pcStart(pc.i+1);
pcMore.onclick=()=>{pcRes.hidden=true;renderPc();updCoins();pcEl.hidden=false};

forfeit();applyCfg();buildTable();reset();requestAnimationFrame(loop);requestAnimationFrame(menuLoop);
if('serviceWorker' in navigator&&/^https?:$/.test(location.protocol))addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
memUI();
