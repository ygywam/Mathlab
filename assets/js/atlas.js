// The classroom host owns the timer, question order, refills and scores.
const Atlas=(()=>{
  const range=n=>Array.from({length:n},(_,i)=>i);
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const fmt=x=>String(+x.toFixed(3));
  const identity=[1,0,0,1];
  const det=([a,b,c,d])=>a*d-b*c;
  const product=([a,b,c,d],[e,f,g,h])=>[a*e+b*g,a*f+b*h,c*e+d*g,c*f+d*h];
  const inverse=([a,b,c,d])=>[d,-b,-c,a].map(n=>n/(a*d-b*c));
  const err=(m,v)=>Math.max(...product(v,m).map((x,i)=>Math.abs(x-identity[i])));
  const matrixTypes=['확대·축소','대칭','전단','합성'];
  function matrix(l,i){
    const type=[[0,1,0,1,2,1],[0,1,2,0,2,2],[1,2,3,2,3,3]][l][i];
    const k=pick([-1,1]),axis=pick([0,1]);
    const scale=pick([.5,2]),shear=axis?[1,k,0,1]:[1,0,k,1];
    const m=[axis?[scale,0,0,1]:[1,0,0,scale],pick([[-1,0,0,1],[1,0,0,-1],[0,1,1,0]]),
      shear,product(shear,[k,0,0,2])][type];
    return {type,m,values:identity.slice(),cap:[0,5,4][l]};
  }
  const targetPool=[[2,3],[3,2],[1,2],[5,4],[2,1],[3,1],[4,3],[1,1],[5,2]];
  const limits=[
    [['p',0,8,1],['q',-5,5,1],['r',1,6,1],['s',-5,5,1]],
    [['A',0,5,.25],['B',1,4,.5],['k',-1.5,1.5,.1]],[]
  ];
  function limitRound(l,i){
    const type=[[0,0,0,0,0],[0,1,0,1,0],[0,2,1,2,0]][l][i];
    const target=pick(type===1?targetPool.filter(([a,b])=>4*a%b===0):targetPool);
    const values=[[pick([1,2,3]),pick([-3,2,3]),pick([2,3,4]),1],[1,2,.5],[2,3,1]][type];
    return {type,target,values,cap:l?3:0,eps:[.15,.08,.04][l]};
  }
  // k=1 is constant. A zero denominator at one finite index does not change a tail limit.
  function limit(type,[a,b,k]){
    if(type===0)return a/k;
    if(type===2)return null;
    return k===1?a+b:Math.abs(k)<1?a:null;
  }
  function term(type,[a,b,c,d],n){
    if(type===0)return (a*n+b)/(c*n+d);
    if(type===1)return a+b*c**n;
    return (n*n+a)/(b*n+c);
  }
  function validate(values,controls){
    return values.length===controls.length&&values.every((v,i)=>{
      const [,min,max,step]=controls[i],u=(v-min)/step;
      return Number.isFinite(v)&&v>=min&&v<=max&&Math.abs(u-Math.round(u))<1e-7;
    });
  }
  const matrixControls=['a','b','c','d'].map(k=>[k,-3,3,.01]);
  function series(nums){
    const [a,b]=nums;
    if(nums.length<3||a===b)return '';
    if(nums.slice(1).every((x,i)=>x-nums[i]===b-a))return '공차 '+(b-a);
    if(nums.slice(1).every((x,i)=>x*a===nums[i]*b))return '공비 '+(b%a===0?b/a:b+'/'+a);
    return '';
  }
  const adjacent=(a,b)=>Math.max(Math.abs(a%6-b%6),Math.abs(Math.floor(a/6)-Math.floor(b/6)))===1;
  const validPath=path=>path.length>=3&&new Set(path).size===path.length&&path.every((n,i)=>
    Number.isInteger(n)&&n>=0&&n<36&&(!i||adjacent(path[i-1],n)));
  function hintPath(cells){
    for(let i=0;i<36;i++){
      const near=range(36).filter(j=>adjacent(i,j));
      for(const j of near)for(const k of near)if(j!==k&&series([cells[j],cells[i],cells[k]]))return [j,i,k];
    }
  }
  function nextNumber(q){
    // A repeatable refill stream keeps equal moves on separate phones equivalent.
    q.seed=(Math.imul(q.seed,1664525)+1013904223)>>>0;
    return 1+Math.floor(q.seed/4294967296*15);
  }
  function fill(q,path){
    const removed=new Set(path);
    q.fresh=[];q.drops=Array(36).fill(0);
    for(let x=0;x<6;x++){
      const src=range(6).map(y=>30+x-6*y).filter(i=>!removed.has(i));
      const kept=src.map(i=>q.cells[i]);
      for(let y=0;y<6;y++){
        const index=30+x-6*y;
        if(y>=kept.length)q.fresh.push(index);
        else q.drops[index]=(index-src[y])/6;
        q.cells[index]=kept[y]??nextNumber(q);
      }
    }
    if(!hintPath(q.cells))q.cells.splice(0,3,2,4,8);
  }
  function shuffle(q){
    delete q.drops;q.cells=range(36).map(()=>nextNumber(q));q.fresh=range(36);
    const start=nextNumber(q)%6*6+nextNumber(q)%4;
    q.cells.splice(start,3,2,4,8);
  }
  const names={right:'+1',left:'−1',up:'+i',down:'−i',ccw:'×i',cw:'×(−i)',flip:'×(−1)'};
  function move([a,b],key){
    return {right:[a+1,b],left:[a-1,b],up:[a,b+1],down:[a,b-1],ccw:[-b,a],cw:[b,-a],flip:[-a,-b]}[key];
  }
  const equal=(a,b)=>a[0]===b[0]&&a[1]===b[1];
  const allowed=(q,p)=>p.every(x=>Math.abs(x)<=q.n)&&!q.walls.some(w=>equal(w,p));
  function route(q){
    const queue=[[q.z,[]]],seen=new Set([q.z.join()]);
    for(const [at,steps] of queue){
      if(equal(at,q.goal))return steps;
      for(const key of q.keys){
        const next=move(at,key);
        if(allowed(q,next)&&!seen.has(next.join())){
          seen.add(next.join());queue.push([next,steps.concat(key)]);
        }
      }
    }
  }
  function maze(l){
    const n=l+2,keys=Object.keys(names).filter(k=>!l||l===1&&k!=='flip'||l===2&&['ccw','right','up'].includes(k));
    const pool=range((2*n+1)**2).map(i=>[i%(2*n+1)-n,Math.floor(i/(2*n+1))-n]);
    for(let attempt=0;attempt<100;attempt++){
      const cells=pool.slice(),take=()=>cells.splice(Math.floor(Math.random()*cells.length),1)[0];
      const q={n,keys,z:take(),goal:take(),walls:range([3,7,11][l]).map(take),trail:[],moves:[]};
      const best=route(q);
      if(best&&best.length>=2+l){
        q.min=best.length;q.cap=l?q.min+(l===1?4:3):0;q.trail.push(q.z);return q;
      }
    }
    const q={n,keys,z:[0,0],goal:[n,n],walls:pool.filter(([x,y])=>x<0&&y<=0).slice(0,[3,7,11][l]),trail:[[0,0]],moves:[]};
    q.min=route(q).length;q.cap=l?q.min+3:0;return q;
  }
  function generate(g,l,i){
    const q={g,l,total:[6,5,0,5][g],tries:0};
    if(g===2){q.seed=Math.floor(Math.random()*4294967296);shuffle(q);return q}
    return Object.assign(q,g===0?matrix(l,i):g===1?limitRound(l,i):maze(l));
  }
  function play(p,key,elapsed,room,ps,time){
    if(p.done||typeof key!=='string'||key.length>140)return false;
    const q=p.q,{g,l}=q;
    if(key==='timeout'&&!room&&g!==2&&l===2){
      if(p.index+1===q.total)p.done=true;
      else p.next=true;
      p.note=q.result?'풀이 시간이 끝났습니다.':'제한 시간이 끝났습니다.';
      return true;
    }
    if(q.result){
      if(key!=='next')return false;
      if(p.index+1===q.total)p.done=true;
      else {p.next=true;p.note='다음 문제입니다.'}
      return true;
    }
    const [cmd,...raw]=key.split(','),v=raw.map(Number);
    if(raw.some(x=>!x.trim()))return false;
    const seconds=elapsed/1000;
    const win=(score,why)=>{
      const gain=Math.max(0,score-(p.hint?5:0));p.points+=gain;
      q.result='성공';p.note=why+' · +'+gain+'점';
    };
    if(g===2){
      if(key==='shuffle'){shuffle(q);p.combo=0;p.note='새로 배치했어요.';return true}
      if(cmd!=='pop'||!validPath(v))return false;
      const label=series(v.map(i=>q.cells[i]));
      if(label){
        const multi=v.length>=5?3:v.length===4?2:1;
        const score=v.length*50*multi+10*++p.combo,extra=[0,2,3,5][multi];
        p.points+=score;q.count=(q.count||0)+1;
        if(!room&&l)p.deadline=Math.min(p.deadline+1000*extra,time+60000);
        p.note=label+' · ×'+multi+' · +'+score+'점'+(room||!l?'':' · +'+extra+'초');
        fill(q,v);
      }else{
        p.combo=0;
        if(room)p.points=Math.max(0,p.points-30);else if(l)p.deadline-=3000;
        p.note='일정한 차나 비가 없어요. '+(room?'−30점':l?'−3초':'다시 시도하세요.');
      }
      return true;
    }
    if(cmd==='hint'&&!p.hint&&g!==1){
      if(g===0){
        if(!validate(v,matrixControls))return false;
        q.values=v;
      }
      p.hint=true;p.note='힌트 사용 · 성공 점수 −5점';return true;
    }
    if(g===0){
      if(cmd!=='check'||!validate(v,matrixControls))return false;
      q.values=v;q.tries++;
      if(err(q.m,v)<=.08)win(20+(q.tries===1?10:0)+(seconds<=15?10:seconds<=30?5:0)+(q.type===3?15:0),'원본 복구');
      else p.note='복구 행렬과 왜곡 행렬의 곱을 확인하세요.';
    }else if(g===1){
      if(!['fire','diverge'].includes(cmd)||!validate(v,limits[q.type]))return false;
      if(q.type!==2)q.values=v;
      q.tries++;
      const L=limit(q.type,q.values),diff=L===null?Infinity:Math.abs(L-q.target[0]/q.target[1]);
      if(cmd==='diverge'){
        if(L===null)win(5,'발산 판정');
        else {q.result='풀이';p.note='이 수열은 수렴합니다.'}
      }else if(diff<=q.eps){
        const score=diff<=q.eps/3?30:diff<=2*q.eps/3?20:10;
        win(score+(score===30&&q.tries===1?15:0)+(seconds<=25?5:0),'과녁 명중');
      }else p.note=L===null?'발산하는 수열입니다.':'과녁과의 차이 '+fmt(diff);
    }else{
      if(!q.keys.includes(key))return false;
      const z=move(q.z,key);
      if(!allowed(q,z)){
        p.points=Math.max(0,p.points-2);p.note='벽 또는 경계 · 이동 취소 −2점';return true;
      }
      q.z=z;q.trail.push(z);q.moves.push(key);q.tries++;
      p.note=names[key]+' → '+complex(z);
      if(equal(q.z,q.goal))win(20+(q.min===q.tries?15:0)+(q.cap?2*(q.cap-q.tries):0)+(seconds<=20?10:seconds<=40?5:0),'목표 도착');
    }
    if(!q.result&&q.cap&&q.tries>=q.cap){q.result='풀이';p.note='기회를 모두 썼어요. 풀이를 확인하세요.'}
    return true;
  }
  function complex([a,b]){
    if(!b)return String(a);
    return (a||'')+(b<0?'−':a?'+':'')+(Math.abs(b)===1?'':Math.abs(b))+'i';
  }
  const pieces=['elbow','orbiter','bunch','cadet'];
  function view(p){
    const {seed,...q}=p.q;
    q.id=(p.turn||'').split('-').slice(0,2).join('-');
    const short=q.g===2?(q.count||0)+'회 성공':p.index+1+' / '+q.total+'판';
    return {atlas:true,q,hint:p.hint,short,index:p.index,combo:p.combo,room:p.race,
      summary:q.result||[q.tries+'회 시도',q.tries+'회 발사',p.combo+'연속',q.tries+'회 이동'][q.g]};
  }
  function game(g,config){
    classContest({...config,kind:'atlas',color:['#2858a6','#94421c','#126450','#58358f'][g],
      register:a=>MathLabRemote.registerAdapter(a),revision:true,
      levels:g===2?['연습','60초']:['쉬움','보통','도전'],defaultLevel:g===2?1:0,
      perRound:g!==2,seconds:g===2?[0,60]:[0,0,60],matchTime:g===2?60000:180000,
      stats:p=>view(p).short,generate:(l,i)=>generate(g,l,i),play,view,
      board(root){root.style.setProperty('--piece','url("'+asset(pieces[g])+'")')},
      keyControl(e,root){
        if(g!==3)return;
        const code={ArrowUp:'up',ArrowLeft:'left',ArrowRight:'right',ArrowDown:'down',i:'ccw'}[e.key];
        if(code){root.querySelector('[data-key="'+code+'"]')?.click();return true}
      }
    });
  }
  const base=typeof document!=='undefined'&&document.currentScript?.src;
  const asset=name=>new URL('../images/pieces/'+name+'.png',base||new URL('../assets/js/atlas.js',document.baseURI)).href;
  const images=new Map();
  function make(tag,cls='',text=''){
    const n=document.createElement(tag);n.className=cls;n.textContent=text;return n;
  }
  // Use one scale for both axes, even when the classroom runner changes its aspect ratio.
  function paint(canvas,q,values,locked,progress,ghost){
    const w=canvas.clientWidth,h=canvas.clientHeight,s=Math.min(w,h);
    if(!s)return;
    const d=Math.min(2,devicePixelRatio),c=canvas.getContext('2d');
    canvas.width=w*d;canvas.height=h*d;c.scale(d,d);
    const fs=Math.max(11,Math.min(18,s/20));
    function line(points,stroke,width=1,fill=null,dash=[]){
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=stroke;c.stroke();c.setLineDash([]);
    }
    function dot([x,y],r,color,border){
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
      if(border){c.strokeStyle=border;c.lineWidth=2;c.stroke()}
    }
    function label(t,[x,y],color='#20365a',size=fs){
      c.font='bold '+size+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(t,x,y);
    }
    function piece(name,[x,y],side){
      if(!images.has(name)){const img=new Image();images.set(name,img);img.src=asset(name)}
      const img=images.get(name);
      if(!img.complete){img.onload=()=>{if(canvas.isConnected)canvas.redraw()};return}
      if(img.naturalWidth){
        c.save();c.shadowColor='#0a153c66';c.shadowBlur=5;c.shadowOffsetY=4;
        c.drawImage(img,x-side/2,y-side/2,side,side);c.restore();
      }
    }
    if(q.g===1){
      const target=q.target[0]/q.target[1],val=limit(q.type,values);
      const X=n=>39+(w-85)*n/20,Y=y=>h/2-(y-target)*(h-54)/6;
      for(let i=-3;i<=3;i++){
        const y=Y(target+i);
        line([[32,y],[w-22,y]],i?'#66361826':'#be521f',i?1:2,null,[5,4]);
        if(h>165||i%2===0)label(+((target+i).toFixed(2)),[16,y],'#723815',11);
      }
      for(const n of [1,5,10,15,20])label(n,[X(n),h-12],'#723815',12);
      label('n',[w-14,h-12]);
      for(let y=5;y>0;y--)dot([w-24,h/2+y],21,'#81331c');
      for(let j=3;j>0;j--)dot([w-24,h/2],j*7,j===2?'white':'#dd482e','#a13528');
      let last=null;
      for(let i=1;i<=20;i++){
        const y=term(q.type,values,i);
        if(!Number.isFinite(y)){last=null;continue}
        const pt=[X(i),Y(y)];
        if(last)line([last,pt],'#29699b',1.6);
        if(pt[1]>10&&pt[1]<h-22)dot(pt,3.8,'#267dbb','white');
        last=pt;
      }
      if(!locked&&val!==null&&Math.abs(val-target)<=3){
        const y=Y(val);
        line([[32,y],[w-18,y]],'#167450',2,null,[8,4]);
      }
      const t=q.tries?progress:0;
      const y=val===null?24:Math.max(22,Math.min(h-28,Y(val)));
      piece('orbiter',[47+t*(w-82),h-38+t*(y-h+38)-Math.sin(Math.PI*t)*h*.16],Math.min(58,s*.19));
      return;
    }
    if(q.g===0){
      const shape=[[0,0],[2,0],[2,1],[1,1],[1,2],[0,2]];
      const transform=([a,b,c,d])=>shape.map(([x,y])=>[x*a+y*b,x*c+y*d]);
      const distorted=transform(q.m),restored=transform(product(values,q.m));
      const span=Math.max(2.2,...distorted.flat().map(Math.abs),...restored.flat().map(Math.abs));
      const scale=(s-38)/(2*span);
      const xy=([x,y])=>[w/2+x*scale,h/2-y*scale];
      for(let j=-Math.floor(span);j<=span;j++){
        const pen=j?'#34587d30':'#30486e';
        line([[0,xy([0,j])[1]],[w,xy([0,j])[1]]],pen,j?1:1.7);
        line([[xy([j,0])[0],0],[xy([j,0])[0],h]],pen,j?1:1.7);
        if(j&&(! (j%Math.ceil(26/scale)))){
          label(j,[xy([j,0])[0],h-12],'#274774',11);
          if(xy([0,j])[1]>27)label(j,[14,xy([0,j])[1]],'#274774',11);
        }
      }
      const target=shape.map(xy),cur=restored.map(xy);
      line(distorted.map(xy),'#aa4c08',3,'#ffb14285');
      for(let i=0;i<cur.length;i++){
        const a=cur[i],b=cur[(i+1)%cur.length];
        line([a,b,[b[0],b[1]+6],[a[0],a[1]+6]],'#155897',1,'#2263a1bb');
      }
      const grad=c.createLinearGradient(0,0,w,h);
      grad.addColorStop(0,'#87eeffb0');grad.addColorStop(1,'#0b70d4c9');
      line(cur,'#075098',2,grad);
      line(target,'#0a6b48',3,'#abf99833',[6,4]);
      cur.forEach(pt=>dot(pt,3.5,'white','#1265af'));
      // Distinguish the two arms even when a reflection swaps them.
      const anchors=distorted.map(xy);
      for(const [i,key] of [[1,'A'],[5,'B']]){
        const [x,y]=anchors[i];
        dot([x,y],8,'#aa4809','white');label(key,[x,y],'white',11);
        const [bx,by]=cur[i];
        if(Math.hypot(bx-x,by-y)>16){dot([bx,by],7,'#075098');label(key,[bx,by],'white',10)}
        const [tx,ty]=target[i];
        label(key,[tx+12,ty-9],'#075e42',12);
      }
      label('x',[w-12,h/2+14]);label('y',[w/2-11,12]);
      return;
    }
    const n=q.n,u=(s-53)/(2*n+1.02),xy=([a,b])=>[w/2+a*u,h/2-b*u];
    for(let j=-n;j<=n;j++){
      const pen=j?'#ffffff3a':'#b6e1ff';
      for(const pts of [[[j,-n],[j,n]],[[-n,j],[n,j]]])line(pts.map(xy),pen,j?1:2);
      label(j,[xy([j,0])[0],h-10],'#e0f6ff',12);
      label(j?j+'i':'0',[14,xy([0,j])[1]],'#e0f6ff',11);
    }
    label('Re',[w-13,h/2],'#fff',11);label('Im',[w/2,10],'#fff',11);
    q.walls.forEach(z=>piece('meteor',xy(z),u*.94));
    piece('stargate',xy(q.goal),u*1.12);
    dot(xy(q.trail[0]),5,'#ffcc39');
    let at=q.z;
    q.moves.forEach((key,i)=>{
      const p=q.trail[i],end=q.trail[i+1],t=i===q.moves.length-1?progress:1;
      const a=({ccw:1,cw:-1,flip:2})[key];
      const trace=range(25).map(k=>{
        const f=t*k/24,r=a*Math.PI*f/2;
        return a?[p[0]*Math.cos(r)-p[1]*Math.sin(r),p[0]*Math.sin(r)+p[1]*Math.cos(r)]:
          p.map((x,j)=>x+(end[j]-x)*f);
      });
      line(trace.map(xy),'#ffde67',3,null,[5,3]);at=trace.at(-1);
    });
    if(ghost)dot(xy(ghost),u*.34,allowed(q,ghost)?'#71efc494':'#ff8585a1','white');
    piece('cadet',xy(at),Math.min(u*1.18,76));
  }
  function bubbles(stage,tools,detail,q,v,done,action){
    const grid=make('div','bubbleGrid'),chain=make('div','chainText');
    grid.setAttribute('aria-label','수열 풍선');
    stage.append(grid);tools.append(chain);
    const path=[];
    let pointer,dragged=false;
    const submit=action('터뜨리기','pop',true);
    const reset=action('취소');
    reset.onclick=()=>{path.length=0;show()};
    action('재배치','shuffle');
    function show(){
      [...grid.children].forEach((b,i)=>{
        const index=path.indexOf(i);
        b.setAttribute('aria-pressed',index>=0);
        b.querySelector('small').textContent=index<0?'':index+1;
      });
      const nums=path.map(i=>q.cells[i]);
      chain.textContent=nums.length?nums.join(' → '):'풍선 3개 이상을 이으세요.';
      chain.scrollLeft=chain.scrollWidth;
      detail.textContent=path.length>=5?'슈퍼 피버 ×3':path.length===4?'피버 ×2':'가로 · 세로 · 대각선';
      submit.disabled=done||path.length<3;
      submit.dataset.key='pop,'+path;
    }
    function add(i){
      if(path.at(-1)===i)return;
      if(path.at(-2)===i)path.pop();
      else if(!path.includes(i)&&(!path.length||adjacent(path.at(-1),i)))path.push(i);
      else return;
      show();
    }
    q.cells.forEach((n,i)=>{
      const b=make('button','bubble tone'+(n%5),n);
      b.append(make('small'));b.dataset.index=i;b.disabled=done;
      if(q.fresh.includes(i))b.classList.add('fresh');
      else if(q.drops?.[i]&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        b.animate([{transform:'translateY(-'+q.drops[i]*105+'%)'},{transform:'translateY(5%)'},{transform:'translateY(0)'}],
          {duration:160+45*q.drops[i],easing:'ease-in'});
      }
      b.onclick=e=>{if(e.detail===0)add(i)};
      grid.append(b);
    });
    grid.onpointerdown=e=>{
      const btn=e.target.closest('.bubble');
      if(!btn||pointer!=null||done||e.button!==0)return;
      pointer=e.pointerId;dragged=false;grid.setPointerCapture(pointer);add(+btn.dataset.index);
    };
    grid.onpointermove=e=>{
      if(pointer!==e.pointerId)return;
      const b=document.elementFromPoint(e.clientX,e.clientY)?.closest('.bubble');
      if(!b||!grid.contains(b))return;
      const r=b.getBoundingClientRect();
      if(Math.hypot(e.clientX-r.x-r.width/2,e.clientY-r.y-r.height/2)>r.width*.46)return;
      if(path.at(-1)!==+b.dataset.index){dragged=true;add(+b.dataset.index)}
    };
    grid.onpointerup=e=>{
      if(pointer!==e.pointerId)return;
      pointer=null;
      if(dragged&&path.length>=3)submit.click();
    };
    grid.onpointercancel=()=>{pointer=null;path.length=0;show()};
    show();
  }
  let preview;
  function render(root,v,done=false){
    const {q}=v,{g,l,result}=q;
    const panel=make('div','atlasPane lab'+g),stage=make('div','atlasScene');
    const tools=make('div','atlasTools'),head=make('div','atlasHead');
    const icon=make('img'),title=make('strong'),readout=make('div','readout');
    icon.src=asset(pieces[g]);icon.alt='';
    head.append(icon,title);
    const inputs=make('div','atlasControls'),detail=make('div','atlasNote'),row=make('div','atlasRow');
    tools.append(head,readout,inputs,detail,row);panel.append(stage,tools);root.replaceChildren(panel);
    function action(label,key,main=false){
      const b=make('button',main?'send':'',label);b.type='button';
      b.disabled=done;if(key)b.dataset.key=key;row.append(b);return b;
    }
    if(g===2){
      title.textContent=(q.count||0)+'회 성공 · '+v.combo+'연속';
      readout.textContent='등차 또는 등비수열';
      bubbles(stage,inputs,detail,q,v,done,action);return;
    }
    const canvas=make('canvas');
    stage.append(canvas);
    const values=q.values?.slice();
    let locked=g===1&&!result&&(preview?.id===q.id?preview.locked:l===2),ghost=null;
    let progress=q.tries&&!matchMedia('(prefers-reduced-motion: reduce)').matches?0:1;
    const redraw=()=>paint(canvas,q,values,locked,progress,ghost);
    canvas.redraw=redraw;
    const ro=new ResizeObserver(()=>canvas.isConnected?redraw():ro.disconnect());ro.observe(canvas);
    if(progress===0){
      const start=performance.now();
      requestAnimationFrame(function frame(t){
        if(!canvas.isConnected)return;
        progress=Math.max(0,Math.min(1,(t-start)/420));redraw();
        if(progress<1)requestAnimationFrame(frame);
      });
    }
    if(result)action(v.index+1===q.total?'결과 보기':'다음 문제','next',true);
    if(g===3){
      title.textContent='목표 '+complex(q.goal);
      readout.textContent='현재 '+complex(q.z)+' · '+q.tries+(q.cap?' / '+q.cap:'')+'회 이동';
      const history=make('div','moveHistory',q.moves.length?complex(q.trail[0])+q.moves.map((k,i)=>' '+names[k]+' → '+complex(q.trail[i+1])).join(''):'별이 있는 고리까지 이동하세요.');
      if(!result){
        for(const key of q.keys){
          const b=make('button','',names[key]);
          b.disabled=done;b.dataset.key=key;
          b.onmouseenter=b.onfocus=()=>{ghost=move(q.z,key);redraw()};
          b.onmouseleave=b.onblur=()=>{ghost=null;redraw()};
          inputs.append(b);
        }
        if(!v.hint)action('경로 힌트 −5','hint');
      }
      tools.insertBefore(history,detail);history.scrollLeft=history.scrollWidth;
      const path=route(q);
      detail.textContent=result?(equal(q.z,q.goal)?'도착 · 최단 '+q.min+'회':'남은 경로 '+(path?.map(k=>names[k]).join(' → ')||'없음')):
        v.hint?(path?'다음 이동 '+names[path[0]]:'목표로 가는 길이 없습니다.'):'×i는 반시계 방향으로 90° 회전합니다.';
      canvas.setAttribute('aria-label','목표 '+complex(q.goal)+' · 현재 '+complex(q.z)+' · 바위 '+q.walls.map(complex).join(', '));
      redraw();return;
    }
    const fields=g===0?matrixControls:limits[q.type];
    const matrix=a=>'[ '+a.slice(0,2).map(fmt).join('  ')+' ; '+a.slice(2).map(fmt).join('  ')+' ]';
    const ranges=[],nums=[];
    const submit=!result?action(g?'발사':'복구 확인',null,true):null;
    const hint=!result&&!g&&!v.hint?action('행렬식 −5'):null;
    const diverge=!result&&g&&q.type!==0?action('발산 판정'):null;
    const lock=g&&!result?action(''):null;
    if(lock)lock.onclick=()=>{locked=!locked;preview={id:q.id,locked};refresh()};
    const legend=make('div','legend');
    if(!g){
      title.textContent=matrixTypes[q.type]+' 복구';
      for(const [i,t] of ['원본','왜곡','복구'].entries())legend.append(make('span','legend'+i,t));
      stage.append(legend);
      readout.textContent=l===2&&!result?'왜곡 행렬 비공개':'왜곡 M = '+matrix(q.m);
    }else{
      const [a,b]=q.target;
      title.textContent=q.type===2?'수렴과 발산 판정':'목표 '+a+(b===1?'':' / '+b)+' · 오차 ±'+q.eps;
    }
    const tries=q.cap?'남은 '+(q.cap-q.tries)+'회':q.tries+'회 시도';
    const coefficient=x=>x===1?'n':x===0?'0':x+'n';
    const signed=x=>x<0?' − '+-x:' + '+x;
    function refresh(){
      // A fixed divergence problem has coefficients but no editable controls.
      const submitted=values.slice(0,fields.length);
      const ok=validate(submitted,fields)&&nums.every(b=>b.value!==''&&b.validity.valid);
      for(const [b,cmd] of [[submit,g?'fire':'check'],[hint,'hint'],[diverge,'diverge']]){
        if(b){b.disabled=done||!ok;b.dataset.key=[cmd,...submitted].join(',')}
      }
      const [a,b,c,d]=values;
      if(!g){
        detail.textContent=result?'복구 행렬 '+matrix(inverse(q.m)):
          (v.hint?'det M = '+det(q.m)+' · ':'')+tries+' · 최대 오차 '+fmt(err(q.m,values));
      }else{
        readout.textContent='aₙ = '+(q.type===0?'('+coefficient(a)+signed(b)+') / ('+coefficient(c)+signed(d)+')':
          q.type===1?a+' + '+b+' × ('+c+')ⁿ':'(n²'+signed(a)+') / ('+coefficient(b)+signed(c)+')');
        const L=limit(q.type,values);
        const why=q.type===0?'최고차항의 계수 비 '+a+'/'+c:q.type===2?'분자의 차수가 더 높아 +∞':c===1?'1의 거듭제곱은 1':L===null?'등비항이 0으로 가지 않음':'등비항이 0으로 수렴';
        if(lock){lock.textContent=locked?'예측 보기':'예측 숨기기';lock.setAttribute('aria-pressed',String(!locked))}
        detail.textContent=(result?why:tries)+' · '+(locked?'예측 잠김':L===null?'발산':'극한 '+fmt(L));
      }
      if(!ok)detail.textContent=g?'계수 범위를 확인하세요.':'−3부터 3까지 소수 둘째 자리로 입력하세요.';
      canvas.setAttribute('aria-label',readout.textContent+' · '+detail.textContent);redraw();
    }
    if(!result)fields.forEach(([name,min,max,step],i)=>{
      const block=make('div','adjust'),slider=make('input'),val=make(g?'output':'input');
      slider.type='range';slider.min=min;slider.max=max;slider.step=g?step:.05;
      slider.value=values[i];slider.disabled=done;slider.setAttribute('aria-label',name+' 조절');
      if(!g){
        val.type='number';val.min=min;val.max=max;val.step=step;val.disabled=done;
        val.setAttribute('aria-label',name+' 입력');nums.push(val);
        val.oninput=()=>{if(val.value!==''&&val.validity.valid){values[i]=+val.value;slider.value=val.value}refresh()};
      }
      val.value=values[i];
      slider.oninput=()=>{values[i]=+slider.value;val.value=slider.value;refresh()};
      ranges.push(slider);
      block.append(make('b','',name),slider,val);inputs.append(block);
    });
    if(!g&&!result){
      action('초기화').onclick=()=>{identity.forEach((x,i)=>{values[i]=x;nums[i].value=x;ranges[i].value=x});refresh()};
    }
    refresh();
  }
  return {game,render,play,generate,view,product,inverse,err,term,limit,series,hintPath,validPath,route,move,allowed,limits};
})();
if(typeof module!=='undefined')module.exports=Atlas;
