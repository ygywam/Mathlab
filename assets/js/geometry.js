// Host rules and public drawing data for the five geometry games.
const Geometry=(()=>{
  const rand=(lo,hi)=>lo+Math.floor(Math.random()*(hi-lo+1));
  const dist=([x,y],[a,b])=>Math.hypot(x-a,y-b);
  const mid=([x,y],[a,b])=>[(x+a)/2,(y+b)/2];
  const dot=([x,y],[a,b])=>x*a+y*b;
  const diff=([x,y],[a,b])=>[x-a,y-b];
  const along=([x,y],[a,b],t)=>[x+t*a,y+t*b];
  const names=['외심','내심','무게중심','수심','방심 A'];
  const facts=['변의 수직이등분선','내각의 이등분선','꼭짓점과 맞은편 중점을 잇는 중선','꼭짓점에서 맞은편 직선에 내린 높이','A의 내각과 B, C의 외각 이등분선'];
  const art=['beacon','compass','mosaic','chest','saturn'];
  const colors=['#076561','#324b95','#943c21','#86501d','#6535ab'];
  const rounds=[[6,8,10],[8,10,12],[10,10,10],[5,5,5],[5,5,5]];
  const pos=p=>'('+p.join(', ')+')';
  function center(v,type){
    const [A,B,C]=v;
    const u=diff(B,A),w=diff(C,A),det=2*(u[0]*w[1]-u[1]*w[0]);
    const o=along(A,[(dot(u,u)*w[1]-dot(w,w)*u[1])/det,(dot(w,w)*u[0]-dot(u,u)*w[0])/det],1);
    const a=dist(B,C)*(type===4?-1:1),b=dist(A,C),c=dist(A,B);
    return [0,1].map(i=>type===0?o[i]:type===2?(A[i]+B[i]+C[i])/3:
      type===3?A[i]+B[i]+C[i]-2*o[i]:(a*A[i]+b*B[i]+c*C[i])/(a+b+c));
  }
  function puzzle(g,l,i){
    const q={g,l,total:rounds[g][l],tries:0};
    if(g===0){
      q.stations=[[-4,0],[4,0],[rand(-1,1),5]];
      q.answer=[rand(-2,2),rand(2,3)*(rand(0,1)?1:-1)];
      q.radii=q.stations.map(s=>+((dist(s,q.answer)+(l===2?(Math.random()-.5)*.76:0)).toFixed(1)));
      q.tol=[.85,.7,1.05][l];
    }else if(g===1){
      q.type=i%(l?5:3);
      q.v=[[rand(-2,2),rand(3,5)],[-5,rand(-4,-2)],[rand(3,5),rand(-4,-1)]];
      q.answer=center(q.v,q.type);
      const all=[...q.v,q.answer];
      for(const j of [0,1]){
        const extent=all.map(a=>a[j]),shift=(Math.min(...extent)+Math.max(...extent))/2;
        all.forEach(a=>a[j]-=shift);
      }
      const scale=4.85/Math.max(...all.flat().map(Math.abs));
      all.forEach(a=>{a[0]*=scale;a[1]*=scale});
      q.tol=[.95,.72,.55][l];
    }else if(g===2){
      const type=[[0,1],[2,3],[4,2,3,0]][l];
      q.type=type[i%type.length];
      let [a,b,c]=[[3,4,5],[5,12,13],[6,8,10],[8,15,17],[9,12,15]][rand(0,l?4:2)];
      if(q.type===3&&rand(0,1))c++;
      if(q.type===4){a=[2,4,5][rand(0,2)];b=a+1;c=Math.sqrt(a*a+b*b)}
      q.sides=[a,b,c];
      q.answer=String([c,c*c,a,a*a+b*b===c*c?'예':'아니요',a*a+b*b][q.type]);
    }else if(g===3){
      const n=()=>rand(1,5)*(l&&rand(0,1)?-1:1);
      q.answer=l?[n(),n()]:[rand(0,10),rand(0,10)];q.history=[];q.limit=[8,6,5][l];
    }else{
      const a=l?rand(-2,2):0,b=l?rand(-2,2):0,r=rand(2,3);
      const phase=rand(0,3);
      const cardinal=[[r,0],[0,r],[-r,0],[0,-r]];
      q.targets=Array.from({length:l?3:2},(_,j)=>along([a,b],cardinal[(phase+j)%4],1));
      q.ban=l===2?[a+1,b-1]:null;
      q.hits=[];q.limit=[6,5,4][l];q.answer=[a,b,r];
    }
    return q;
  }
  const hit=([x,y,r],t)=>Math.abs(dist([x,y],t)-r)<=.35;
  const hintCost=(g,l)=>g===2?5:[5,8,12][l];
  function play(p,key,_since,room,_players,elapsed=0){
    const q=p.q,{g,l,answer}=q;
    if(q.result){
      if(key!=='next')return false;
      if(g<2&&l===2&&!room&&p.index+1===q.total){
        const bonus=Math.max(0,180-Math.ceil(elapsed/1000));
        p.points+=bonus;p.note='완주 시간 보너스 +'+bonus+'점';
      }
      if(p.index+1===q.total)p.done=true;
      else {p.next=true;p.note='다음 문제를 풀어 보세요.'}
      return true;
    }
    const cost=hintCost(g,l);
    if(key==='hint'&&!p.hint&&g<3){
      p.hint=true;p.note='힌트 사용 · 정답 점수 −'+cost+'점';return true;
    }
    const [cmd,...args]=key.split(',');
    if((cmd==='skip'&&g===2)||(cmd==='reveal'&&g===1)){
      q.result='풀이 확인';p.note='이번 판은 0점입니다.';return true;
    }
    if(cmd!=='try'||args.some(s=>!s.trim()||s.length>20))return false;
    const v=args.map(Number);
    if(g===2){
      if(args.length!==1||!(q.type===3?/^(예|아니요)$/:/^\d{1,4}$/).test(args[0]))return false;
    }else{
      if(v.some(n=>!Number.isFinite(n))||v.length!==(g===4?3:2))return false;
      if(g===4){
        if(v.some(n=>n*2%1)||v[2]<.5||v[2]>6||v.slice(0,2).some(n=>Math.abs(n)>(l?4:0)))return false;
      }else if(v.some(n=>Math.abs(n)>(g===3&&!l?10:6))||g===3&&v.some(n=>n%1||(!l&&n<0)))return false;
    }
    q.last=g===2?args[0]:v;
    q.tries++;
    let ok,points=[20,35,60][l],limit=1;
    if(g<2){
      const d=dist(answer,v);ok=d<=q.tol;
      p.note=(g?'중심까지 ':'오차 ')+d.toFixed(2)+(g?'칸':' km');
    }else if(g===2){
      ok=q.last===answer;limit=q.type===3?1:2;p.note=ok?'정확해요':'한 번 더 계산해 보세요.';
    }else if(g===3){
      ok=dist(answer,v)===0;limit=q.limit;
      const [x,y]=diff(answer,v);
      const clue=l===2?Math.hypot(x,y).toFixed(2):Math.abs(x)+Math.abs(y);
      q.history.push(pos(v)+' → '+clue);
      p.note=ok?'보물을 발견했어요!':(l===2?'직선':'격자')+' 거리 '+clue;
      points=20+5*(limit-q.tries);
    }else{
      const caught=q.targets.filter(t=>!q.hits.some(h=>dist(h,t)===0)&&hit(v,t));
      q.hits.push(...caught);
      const penalty=q.ban&&hit(v,q.ban)?10:0;
      points=10*caught.length+[0,0,5,15][caught.length]-penalty;
      p.note=caught.length+'개 포획'+(penalty?' · 금지 표적 −10점':'');
      ok=q.hits.length===q.targets.length;limit=q.limit;
      p.points=Math.max(0,p.points+points);
    }
    if(ok||q.tries>=limit){
      if(g!==4){
        if(!ok){
          const miss=g===1?dist(answer,v):0;
          points=g===1?Math.max(0,Math.floor([12,20,30][l]-6*(miss-q.tol))):g===0?-[3,3,5][l]:0;
        }
        if(p.hint&&points>0)points=Math.max(0,points-cost);
        points=Math.max(-p.points,points);
        p.points+=points;
      }
      q.result=ok?'성공':'풀이 확인';
      if(g===2&&!ok)p.note='풀이를 확인하세요.';
      if(points<0)p.note+=' · '+points+'점';
      if(points>0)p.note+=' · +'+points+'점';
    }
    return true;
  }
  function view(p){
    const {answer,...q}=p.q;
    if(q.g===2&&!q.result){
      q.sides=q.sides.slice();
      if(q.type!==3)q.sides[q.type===2?0:2]=null;
    }
    if(q.g===3){
      const [x,y]=answer;
      q.clue=!q.l?'x와 y는 0부터 10까지':q.l===1?'제'+(x>0?(y>0?1:4):(y>0?2:3))+'사분면':'x축 대칭점 '+pos([x,-y]);
    }
    if(q.result)q.answer=answer;
    return {geo:true,q,hint:p.hint,turn:p.turn,short:(p.index+1)+' / '+q.total+'판',
      summary:q.result||['위치 추적','중심 조준','블록 계산','좌표 탐색','표적 '+q.hits?.length+'개'][q.g]};
  }
  function game(g,config){
    classContest({...config,kind:'geo',levels:['쉬움','보통','도전'],color:colors[g],
      register:a=>MathLabRemote.registerAdapter(a),matchTime:180000,revision:true,
      seconds:[0,0,[180,180,60,0,0][g]],generate:(l,i)=>puzzle(g,l,i),play,view,
      board(root){
        root.style.setProperty('--token','url("'+url(art[g])+'")');
        root.style.setProperty('--ink',colors[g]);
        root.style.setProperty('--wash','color-mix(in srgb,var(--ink) 9%,white)');
      },
      stats:p=>(p.index+1)+' / '+p.q.total+'판',
      keyControl(e,root){
        if(e.key==='Enter'&&root.querySelector('.geoPanel .primary')){
          root.querySelector('.geoPanel .primary').click();return true;
        }
      }
    });
  }
  const base=typeof document!=='undefined'&&document.currentScript?.src;
  const url=name=>new URL('../images/pieces/'+name+'.png',base||new URL('../assets/js/geometry.js',document.baseURI));
  const images={};
  function paint(canvas,q,values,hint,progress=1){
    const {g,l,v,answer}=q;
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if(!W||!H)return;
    const d=Math.min(devicePixelRatio,3);
    canvas.width=W*d;canvas.height=H*d;
    const c=canvas.getContext('2d');
    c.scale(d,d);
    const size=Math.min(W,H),font=Math.max(12,Math.min(18,size/23));
    const easy=g===3&&!l,origin=easy?5:0;
    const unit=(size-32)/(easy?10:12);
    const xy=([x,y])=>[W/2+(x-origin)*unit,H/2-(y-origin)*unit];
    const ink=colors[g],night=g===4;
    function path(points,fill,stroke,width=2,dash=[]){
      c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      if(fill){c.closePath();c.fillStyle=fill;c.fill()}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([])}
    }
    function disc([x,y],r,fill,stroke,width=2){
      c.beginPath();c.arc(x,y,r,0,Math.PI*2);
      if(fill){c.fillStyle=fill;c.fill()}
      if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
    }
    function text(t,[x,y],color=ink,sz=font,bg){
      c.font='bold '+sz+'px system-ui';c.textAlign='center';c.textBaseline='middle';
      const half=c.measureText(t).width/2+4;
      x=Math.max(half,Math.min(W-half,x));y=Math.max(sz*.65,Math.min(H-sz*.65,y));
      if(bg){c.fillStyle=bg;c.beginPath();c.roundRect(x-half,y-sz*.65,half*2,sz*1.3,5);c.fill()}
      c.fillStyle=color;c.fillText(t,x,y);
    }
    function piece(name,[x,y],s){
      if(!images[name]){const img=images[name]=new Image();img.src=url(name)}
      const img=images[name];
      if(!img.complete){
        img.onload=()=>{if(canvas.isConnected)paint(canvas,q,values,hint)};
      }else if(img.naturalWidth){
        c.save();c.shadowColor='#192f5055';c.shadowBlur=6;c.shadowOffsetY=4;
        c.drawImage(img,x-s/2,y-s/2,s,s);c.restore();
      }
    }
    if(g===2){
      const [a,b,h]=q.sides;
      const A=a??Math.sqrt(h*h-b*b),B=b;
      const dx=q.type===3?(A*A+B*B-h*h)/(2*B):0;
      const dy=Math.sqrt(A*A-dx*dx);
      // Include all twelve corners, including those of oblique test cases.
      const tri=[[0,0],[dx,-dy],[B,0]],outer=[];
      for(let i=0;i<3;i++){
        const a=tri[i],b=tri[(i+1)%3],n=[b[1]-a[1],a[0]-b[0]];
        outer.push(a,along(a,n,1),along(b,n,1));
      }
      const bounds=[0,1].map(i=>outer.map(p=>p[i]));
      const spans=bounds.map(a=>Math.max(...a)-Math.min(...a));
      const scale=Math.min((W-24)/spans[0],(H-24)/spans[1]);
      const [x,y]=bounds.map((a,i)=>(i?H:W)/2-scale*(Math.max(...a)+Math.min(...a))/2);
      const pts=tri.map(p=>along([x,y],p,scale));
      // Each square grows outward from its actual triangle side.
      for(const [i,j,n,col,edge,label] of [[0,1,A,'#42cbb1','#177e72',a],[2,0,B,'#62acfb','#2768a6',b],[1,2,h??Math.hypot(A,B),'#ffb337','#ad5a14',h]]){
        const [u,t]=pts[i],dx=pts[j][0]-u,dy=pts[j][1]-t;
        const at=(a,b)=>[u+dx*a+dy*b,t+dy*a-dx*b];
        const m=q.type===3&&!answer?1:Number.isInteger(n)?n:1;
        for(let r=0;r<m;r++)for(let k=0;k<m;k++){
          const corners=[[r,k],[r+1,k],[r+1,k+1],[r,k+1]].map(([i,j])=>at(i/m,j/m));
          const hidden=label===null||i===1&&q.type===1&&!answer;
          path(corners.map(([x,y])=>[x,y+3]),edge);
          path(corners,hidden?'#fff6df':col,edge,.85);
          path(corners.slice(0,2),null,'#ffffff99',1);
        }
        text(i===1&&q.type===1?(answer||'?')+'칸':label===null?(answer?(q.type===4?'√':'')+answer:'?'):label,at(.5,.5),'#253957',font+2,'#fffdf0');
      }
      path(pts,'#fffdf1','#6d4531');
      if(q.type!==3)path([[x,y-9],[x+9,y-9],[x+9,y]],null,ink);
      return;
    }
    if(g===1){
      const [A,B,C]=v;
      for(const x of [12,W-12])for(const y of [12,H-12]){
        disc([x,y],6,'#95aed6','#466198',1);
        path([[x-3,y+2],[x+3,y-2]],null,'#354671');
      }
      path(v.map(p=>along(xy(p),[0,6],1)),'#314772');
      const grad=c.createLinearGradient(0,0,W,H);grad.addColorStop(0,'#b0f7f1');grad.addColorStop(1,'#709af9');
      path(v.map(xy),grad,ink,3);
      if(hint||answer){
        const target=center(v,q.type);
        v.forEach((a,i)=>{
          if(i&&!answer||progress*3<i)return;
          const b=v[(i+1)%3],z=v[(i+2)%3],m=mid(b,z);
          const start=q.type===0?m:a;
          const dir=diff(target,start);
          const delta=Math.hypot(...dir)<.001?[z[1]-b[1],b[0]-z[0]]:dir;
          const reach=16*Math.min(1,progress*3-i)/Math.hypot(...delta);
          path([along(start,delta,-reach),along(start,delta,reach)].map(xy),null,'#a3285c',2,[6,4]);
          if(q.type===0||q.type===2)disc(xy(m),4,'white',ink);
        });
        if(answer&&progress===1&&[0,1,4].includes(q.type)){
          const u=diff(C,B),r=q.type===0?dist(answer,A):dist(answer,along(B,u,dot(diff(answer,B),u)/dot(u,u)));
          disc(xy(answer),r*unit,null,'#007762');
        }
      }
      v.forEach((pt,i)=>{const [x,y]=xy(pt);disc([x,y],6,'#ffb432',ink);text('ABC'[i],[x,y+(i?19:-19)],ink,font+1,'white')});
    }else{
      const lo=easy?0:-6,hi=easy?10:6;
      for(let i=lo;i<=hi;i++){
        const col=night?'#ffffff36':'#193c562b',major=night?'#b9caff':'#285469';
        for(const ends of [[[i,lo],[i,hi]],[[lo,i],[hi,i]]])path(ends.map(xy),null,i?col:major,i?1:1.7);
        if(i%2===0){
          text(i,along(xy([i,lo]),[0,9],1),major,12);
          text(i,along(xy([lo,i]),[-10,0],1),major,12);
        }
      }
      if(g===0){
        q.stations.forEach((s,i)=>{
          const col=['#1662c7','#c53a35','#7632ba'][i];
          disc(xy(s),values[i+2]*unit,col+'0b',col,2.2);
          piece('beacon',along(xy(s),[0,-.45*unit],1),unit*1.55);
          disc(xy(s),4,col,'white');text(i+1,along(xy(s),[0,14],1),'white',13,col);
        });
        if(hint){
          const [r,s]=q.radii,x=(r*r-s*s)/16,y=Math.sqrt(Math.max(0,r*r-(x+4)**2));
          for(const h of [y,-y])disc(xy([x,h]),8,'#ffce30','#752910');
        }
      }
      if(g===3){
        if(!answer&&W-size>132){
          piece('island',[W-29,H-35],63);
          piece('chest',[32,27],50);
        }
        for(const row of q.history){
          const [x,y,n]=row.match(/-?[\d.]+/g).map(Number);
          text(n,xy([x,y]),'#713723',12,'#fff5cb');
        }
        if(answer){const [x,y]=xy(answer);piece('chest',[x,Math.max(22,y-14)],44)}
      }
      if(g===4){
        if(W>size+95)piece('saturn',[W-50,54],86);
        disc(xy(values),values[2]*unit,'#73eaff12','#66edff',3);
        q.targets.forEach((t,i)=>{
          const caught=q.hits.some(h=>!dist(h,t)),on=hit(values,t);
          const [x,y]=xy(t);
          const dotSize=Math.min(13,unit*.57);
          if(caught)text('✓',[x,y],'#89ffae',dotSize*1.65);
          else{
            disc([x,y],dotSize,on?'#63ffae':'#f9a336',on?'#b1ffcc':'#ffeaab');
            piece('star',[x,y],dotSize*2);
            text(i+1,[x,y-dotSize-8],'white',12,'#332456');
          }
        });
        if(q.ban)text('×',xy(q.ban),'white',18,'#cc2945');
      }
    }
    const mark=xy(values);
    if(values[0]!=null){
      disc(mark,Math.min(10,unit*.47),'#ffffff99','#c62c43',2.5);
      for(const [x,y] of [[15,0],[0,15]])path([along(mark,[x,y],-1),along(mark,[x,y],1)],null,'#cf1c40',2);
    }
    if(answer&&progress===1&&g!==4)disc(xy(answer),6,'#00ad75','white',2);
  }
  let draft;
  function render(root,v,done){
    const {q,hint}=v,{g,l,result,answer}=q;
    const el=(tag,cls='',label='')=>{
      const node=document.createElement(tag);
      node.className=cls;node.textContent=label;return node;
    };
    const box=el('div','geoPanel g'+g),scene=el('div','geoScene'),canvas=el('canvas','geoMap');
    const tools=el('div','geoTools'),head=el('div','geoHead'),info=el('div','geoInfo'),inputs=el('div','geoInputs'),row=el('div','geoActions');
    const icon=el('img');icon.src=url(art[g]);icon.alt='';
    const ask=['세 원이 만나는 위치',names[q.type]+' 찾기',['빗변 길이','빗변 블록 수','남은 직각변','직각삼각형일까요?','빗변의 길이'][q.type],q.clue,'별을 지나는 원'];
    head.append(icon,el('strong','',ask[g]));
    box.style.setProperty('--ink',colors[g]);
    scene.append(canvas);tools.append(head,info,inputs,row);box.append(scene,tools);
    root.replaceChildren(box);
    const action=(title,key,main=false)=>{
      const b=el('button',main?'primary':'',title);
      b.type='button';b.dataset.key=key;b.disabled=done;row.append(b);return b;
    };
    const values=g===4?(q.last||[0,0,1]).slice():g===2?[]:[...(q.last||[null,null]),...(g===0?(l?[1,1,1]:q.radii):[])];
    const id=v.turn.split('-').slice(0,2).join('-');
    const resume=hint&&!result&&draft?.id===id&&!draft.hint&&draft.g===g;
    if(resume)values.splice(0,values.length,...draft.values);
    let progress=1;
    const draw=()=>paint(canvas,q,values,hint,progress);
    const primary=action(result?(v.short.split(' ')[0]==q.total?'결과 보기':'다음 문제'):['위치 지목','조준 확인','정답 확인','발굴하기','원 발사'][g],result?'next':'try',true);
    if(!result&&g<3){
      if(!hint)action('힌트 −'+hintCost(g,l),'hint');
      if(g===1||g===2)action(g===1?'작도 보기':'건너뛰기',g===1?'reveal':'skip');
    }
    const note=el('div','geoNote');
    tools.insertBefore(note,row);
    const sliders=[];
    function slider(i,label,min,max,step){
      const line=el('label'),s=el('input'),val=el('output');
      s.type='range';s.min=min;s.max=max;s.step=step;s.value=values[i];
      s.setAttribute('aria-label',label);s.disabled=done||!!result;
      s.oninput=()=>{values[i]=Number(s.value);update()};
      line.append(el('span','',label),s,val);inputs.append(line);sliders.push({s,val,i});
    }
    let snap=g===4&&values.some(x=>x%1)?.5:1;
    if(g===0){
      info.textContent=(l===2?'측정 오차 ±0.4 km · ':'')+'허용 '+q.tol+' km';
      q.radii.forEach((r,i)=>{
        if(l)slider(i+2,(i+1)+'번 '+r.toFixed(1)+' km',0,10,.1);
        else inputs.append(el('span','',i+1+'번 '+r.toFixed(1)+' km'));
      });
    }
    if(g===1){
      info.textContent=facts[q.type]+'의 교점을 찍으세요.';
      if(result)info.textContent=facts[q.type]+'의 교점이 '+names[q.type]+'입니다.';
    }
    if(g===2){
      const [a,b,h]=q.sides;
      info.textContent=(q.type===2?'직각변 ?':(q.type===3?'변 ':'직각변 ')+a)+' · '+b+(q.type===2?' · 빗변 '+h:q.type===3?' · '+h:'');
      if(hint)info.textContent+='  '+(q.type===2?'c² − b² = a²':'a² + b² = c²');
      if(result){
        note.textContent=a+'² + '+b+'² = '+(a*a+b*b)+(q.type===3?(a*a+b*b===h*h?' = ':' ≠ ')+h+'²':'')+' · 답 '+(q.type===4?'√':'')+answer;
      }else if(q.type===3){
        primary.remove();
        for(const s of ['예','아니요'])action(s,'try,'+s,true);
      }else{
        const entry=el('input');entry.type='text';entry.inputMode='numeric';entry.maxLength=4;
        entry.placeholder=q.type===4?'√ 안의 수':'숫자 입력';entry.setAttribute('aria-label',entry.placeholder);
        if(q.type===4)inputs.append(el('strong','','√'));
        inputs.append(entry);
        if(resume)entry.value=draft.entry;
        entry.oninput=()=>{entry.value=entry.value.replace(/\D/g,'');primary.disabled=done||!entry.value;primary.dataset.key='try,'+entry.value;draft={id,g,hint,values,entry:entry.value}};
        entry.onkeydown=e=>{if(e.key==='Enter')primary.click()};
        entry.oninput();
      }
    }
    if(g===3){
      info.textContent='남은 발굴 '+(q.limit-q.tries)+'회 · '+(l===2?'직선':'격자')+' 거리';
      const history=el('div','geoLog');
      for(const item of q.history)history.append(el('span','',item));
      inputs.append(history);
      if(!result){
        slider(0,'x',l?-6:0,l?6:10,1);slider(1,'y',l?-6:0,l?6:10,1);
      }
    }
    if(g===4){
      if(l){slider(0,'a',-4,4,snap);slider(1,'b',-4,4,snap)}
      slider(2,'r',snap,6,snap);
      if(!result){
        const toggle=el('button','','간격 '+snap);row.append(toggle);
        toggle.onclick=()=>{
          snap=snap===1?.5:1;toggle.textContent='간격 '+snap;
          for(const {s,i} of sliders){if(i===2)s.min=snap;s.step=snap;values[i]=Math.max(+s.min,Math.round(values[i]/snap)*snap)}
          update();
        };
      }
    }
    function update(){
      for(const {s,i,val} of sliders){
        s.value=values[i]??0;val.textContent=values[i]??'–';
      }
      if(g!==2){
        draft={id,g,hint,values};
        primary.disabled=done||(!result&&values.slice(0,2).includes(null));
        if(!result)primary.dataset.key='try,'+values.slice(0,g===4?3:2).join(',');
        if(g===4){
          const [x,y,r]=values;
          const term=(a,n)=>!n?a+'²':'('+a+(n<0?' + ':' − ')+Math.abs(n)+')²';
          info.textContent=term('x',x)+' + '+term('y',y)+' = '+r+'²';
          note.textContent=(q.limit-q.tries)+'발 · '+q.targets.map(t=>pos(t)+(q.hits.some(h=>!dist(h,t))?'✓':hit(values,t)?'◎':'')).join(' ') +
            (q.ban?' · 금지 '+pos(q.ban)+(hit(values,q.ban)?' 위험':''):'');
        }else{
          note.textContent=values[0]==null||values[1]==null?'판을 눌러 위치를 고르세요':pos(values.slice(0,2));
          if(hint&&g===0)note.textContent+=' · 노란 점은 1·2번 측정 교점';
        }
        if(result)note.textContent=result+' · '+(g===4?'가능한 (a, b, r) ':'정답 ')+pos(answer.map(n=>+n.toFixed(2)));
      }
      draw();
    }
    canvas.setAttribute('aria-label',ask[g]);
    if(!result&&!done&&g!==2&&(g!==4||l)){
      const choose=e=>{
        const rect=canvas.getBoundingClientRect(),easy=g===3&&!l,origin=easy?5:0;
        const step=g===3?1:g===4?snap:.1;
        const unit=(Math.min(rect.width,rect.height)-32)/(easy?10:12);
        const clamp=n=>Math.max(easy?0:g===4?-4:-6,Math.min(easy?10:g===4?4:6,Math.round(n/step)*step));
        values[0]=+clamp(origin+(e.clientX-rect.left-rect.width/2)/unit).toFixed(1);
        values[1]=+clamp(origin-(e.clientY-rect.top-rect.height/2)/unit).toFixed(1);
        update();
      };
      canvas.tabIndex=0;
      canvas.onkeydown=e=>{
        if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const r=canvas.getBoundingClientRect(),easy=g===3&&!l,o=easy?5:0;
        const u=(Math.min(r.width,r.height)-32)/(easy?10:12),d=g===3?1:g===4?snap:.1;
        choose({clientX:r.left+r.width/2+u*((values[0]??o)-o+d*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))),
          clientY:r.top+r.height/2-u*((values[1]??o)-o+d*((e.key==='ArrowUp')-(e.key==='ArrowDown')))});
      };
      canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);choose(e)};
      canvas.onpointermove=e=>{if(canvas.hasPointerCapture(e.pointerId))choose(e)};
    }
    if(result&&g===1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
      const start=performance.now();
      progress=0;
      requestAnimationFrame(function animate(t){
        if(!canvas.isConnected)return;
        progress=Math.max(0,Math.min(1,(t-start)/900));draw();
        if(progress<1)requestAnimationFrame(animate);
      });
    }
    const ro=new ResizeObserver(()=>{if(!canvas.isConnected)ro.disconnect();else draw()});
    ro.observe(canvas);update();
  }
  return {game,render,puzzle,view,play,center,hit};
})();
if(typeof module!=='undefined')module.exports=Geometry;
