// Rules shared by the runner and the individual QR controllers.
// Only the host advances turns, rolls dice and assigns points.
const Arena=(()=>{
  const choose=a=>a[Math.floor(Math.random()*a.length)];
  const seq=n=>Array.from({length:n},(_,i)=>i);
  const palette=['#1564b6','#c33a35','#18754e','#8041be'];
  const art=['wings','tank0','castle','duodice','buzzer'];
  const stages=[
    ["초원 연습 표적",450,360,28,250,60,40,30],
    ["언덕 너머 요새",520,360,26,300,120,50,45],
    ["고지대 타겟전",400,220,30,220,100,40,60],
    ["원거리 해안포",560,360,25,320,80,50,40],
    ["근접 고각 사격",280,360,28,180,160,30,75],
    ["계곡 틈새 요격",480,280,26,280,140,45,50],
    ["정밀 요격 작전 1",500,340,20,280,150,40,48],
    ["성곽 돌파 포격",440,300,20,250,190,40,63],
    ["이중 언덕 넘기",540,360,18,320,140,60,43],
    ["초고각 절벽 요격",250,360,22,160,210,30,80],
    ["원거리 정밀 타격",580,340,16,330,110,50,41],
    ["움직이는 바람 요새",470,250,18,270,170,45,56],
    ["π/6",450,360,22,250,70,40,30],
    ["π/4",530,360,20,300,130,50,45],
    ["π/3",410,230,20,230,120,40,60],
    ["2π/9",550,360,18,310,90,45,40],
    ["5π/12",280,360,20,180,170,30,75],
    ["5π/18",480,270,18,280,150,45,50]
  ];
  const radians=a=>a*Math.PI/180;
  function field(stage){
    const [name,x,y,r,wall,h,width,angle]=stages[stage];
    const m=Math.tan(radians(angle)),d=x-80,k=(d*m+y-360)/(d*d);
    const rise=t=>t*m-k*t*t;
    // Keep both edges of the obstacle below the intended solution.
    return {name,x,y,r,wall,width,height:Math.min(h,rise(wall-80)-8,rise(wall+width-80)-8),
      gravity:k*Math.cos(radians(angle))**2};
  }
  function shot(stage,angle,power){
    const f=field(stage),trace=[],a=radians(angle);
    for(let i=0;i<=2200;i++){
      const x=80+i*Math.cos(a)*power,y=360-i*Math.sin(a)*power+f.gravity*i*i;
      trace.push([x,y]);
      if(Math.hypot(x-f.x,y-f.y)<=f.r)return {trace,hit:true};
      if(x>=f.wall&&x<=f.wall+f.width&&y>=360-f.height)return {trace,wall:true};
      if(y>361||x>640)break;
    }
    return {trace};
  }
  function mirror(n,axis,i){
    const x=i%n,y=Math.floor(i/n);
    return axis?x+(n-1-y)*n:n-1-x+y*n;
  }
  function pattern(level,index){
    const n=[4,6,8][level],axis=choose([0,1]);
    const pool=seq(n*n).filter(i=>i<mirror(n,axis,i)),tiles=[];
    while(tiles.length<Math.min(n+2,level+2+index)){
      const t=choose(pool);tiles.push(t);pool.splice(pool.indexOf(t),1);
    }
    return {n,axis,tiles};
  }
  const cross=([x,y],[a,b],[c,d])=>(a-x)*(d-y)-(b-y)*(c-x);
  function polygon(tool,pts){
    if(tool!=='rect'||pts.length!==2)return pts;
    const [[x,y],[u,v]]=pts;return [[x,y],[u,y],[u,v],[x,v]];
  }
  const area=p=>Math.abs(p.reduce((s,[x,y],i)=>{
    const [a,b]=p[(i+1)%p.length];return s+x*b-y*a;
  },0))/2;
  // A simple quadrilateral has an internal diagonal with two same-winding triangles.
  function split(p){
    if(p.length===3)return area(p)?[p]:[];
    if(p.length!==4||p.some((a,i)=>!cross(a,p[(i+1)%4],p[(i+2)%4])))return [];
    for(let i=0;i<2;i++){
      const [a,b,c,d]=p.slice(i).concat(p.slice(0,i));
      if(cross(a,b,c)*cross(a,c,d)>0)return [[a,b,c],[a,c,d]];
    }
    return [];
  }
  function overlap(a,b){
    return split(a).some(u=>split(b).some(v=>[u,v].every(t=>t.every((p,i)=>{
      const project=x=>cross(p,t[(i+1)%3],x),A=u.map(project),B=v.map(project);
      return Math.max(...A)>Math.min(...B)&&Math.max(...B)>Math.min(...A);
    }))));
  }
  const clear=(q,p)=>!q.land.some(t=>overlap(t.p,p));
  function mission(q){
    const {n,l}=q;
    const cond=l===0?'rect':l===1?'any':choose(['any','tri','rect','long']);
    // Construct a legal example before presenting a target, even on a crowded board.
    for(const min of [3,1]){
      const options=[];
      for(let i=0;i<=n-min;i++)for(let j=0;j<=n-min;j++){
        const x=(i+q.move)%n,y=(j+q.move)%n;
        const w=Math.min(n-x,choose([min,min+1,min+2])),h=Math.min(n-y,choose([1,2,3,4]));
        if(cond==='long'&&w===h||w*h<min)continue;
        const p=cond==='tri'?[[x,y],[x+w,y],[x,y+h]]:polygon('rect',[[x,y],[x+w,y+h]]);
        if(clear(q,p))options.push(p);
        if(options.length>=10)break;
      }
      if(options.length){
        q.example=choose(options);q.target=area(q.example);q.cond=cond;return true;
      }
    }
    // Exhaustive fallback for narrow gaps.
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const p=polygon('rect',[[x,y],[x+1,y+1]]);
      if(clear(q,p)){q.example=p;q.target=1;q.cond='rect';return true}
    }
    return false;
  }
  function tools(q){
    if(q.cond==='tri')return ['tri'];
    if(q.cond==='rect'||q.cond==='long')return ['rect'];
    return q.l===1?['rect','tri']:['rect','tri','quad'];
  }
  const pairs=n=>seq(n).map(i=>i+1).filter(i=>n%i===0).map(i=>[i,n/i]);
  function spaces(q,x,y,w,h){
    if(x<0||y<0||x+w>q.n||y+h>q.n)return [];
    const out=seq(w*h).map(i=>x+i%w+(y+Math.floor(i/w))*q.n);
    return out.some(i=>q.cells[i])?[]:out;
  }
  function connected(cells,n,id){
    let best=0;
    const seen=new Set();
    cells.forEach((v,i)=>{
      if(v!==id||seen.has(i))return;
      const todo=[i];seen.add(i);
      for(const k of todo){
        for(const j of [k-n,k+n,k%n?k-1:-1,k%n<n-1?k+1:-1]){
          if(cells[j]===id&&!seen.has(j)){seen.add(j);todo.push(j)}
        }
      }
      best=Math.max(best,todo.length);
    });
    return best;
  }
  function diceMoves(q){
    const list=[];
    for(const [w,h] of pairs(q.die))for(let i=0;i<q.cells.length;i++){
      const x=i%q.n,y=Math.floor(i/q.n),s=spaces(q,x,y,w,h);
      if(s.length)list.push({x,y,w,h,s});
    }
    return list;
  }
  const cards=[
    ['삼각형','사각형','오각형','육각형','팔각형'],
    ['2 + 3','3 × 2','12 − 5','16 ÷ 2','3 × 3'],
    ['1/2','1/4','3/4','1/5','2/5'],
    ['빨강','파랑','노랑','초록','보라','주황'],
    ['강아지','고양이','토끼','곰','사자','원숭이'],
    ['공','자동차','사과','집','별','우산']
  ];
  function cue(q,t){
    q.group=choose(q.l===2?[3,4,5]:[0,1,2]);
    const list=cards[q.group],i=choose(seq(list.length));
    q.word=list[i];q.icon=Math.random()<.5?i:choose(seq(list.length).filter(k=>k!==i));
    q.phase='ready';q.until=t+(q.move?750:1800);q.first=null;
  }
  const matches=q=>cards[q.group][q.icon]===q.word;
  function init(ps,l,mode,g){
    const q=ps[0].q;
    ps.forEach((p,i)=>{
      p.slot=i;p.ai=i===1&&((g===2&&mode===1)||((g===3||g===4)&&mode===0));
      if(p.ai)p.nick='AI';
      if(g>=2)p.q=q;
      if(g===0){p.start=0;p.left=ps.length===1?15:20;p.limit=ps.length===1?15000:20000}
    });
    if(g<2)return;
    Object.assign(q,{move:0,active:0,serial:0,until:30000,pass:0,die:0,land:[],n:g===2&&l?12:10});
    if(g===2){q.max=ps.length===1?10:12;mission(q)}
    if(g===3)q.cells=Array(100).fill(0);
    if(g===4){
      q.max=l===0?2:10;q.phase='idle';
      if(mode===null)cue(q,0);
    }
  }
  function advance(ps,t,pass){
    const q=ps[0].q;
    q.move++;q.serial++;q.pass=pass?q.pass+1:0;
    q.die=0;q.active=(q.active+1)%ps.length;q.until=t+30000;
    const over=q.g===2?q.move>=q.max||!mission(q):q.pass>=ps.length||!q.cells.includes(0);
    if(over)ps.forEach(p=>p.done=true);
    else ps[q.active].note=(q.active+1)+'번 차례입니다.';
  }
  function play(p,key,since,room,ps,t){
    const q=p.q,{g,l}=q;
    if(p.done||typeof key!=='string'||key.length>220)return false;
    const [cmd,...args]=key.split(','),nums=args.map(Number);
    if(g===0){
      if(cmd!=='check'||since>=p.limit)return false;
      const target=q.tiles.map(i=>mirror(q.n,q.axis,i));
      if(target.length===nums.length&&target.every(i=>nums.includes(i))){
        p.start=t;p.points+=10*(p.index+1);p.next=true;
        p.left=Math.max(4,(ps.length===1?15:20)-Math.floor((p.index+2)/2));p.note='대칭 완성 · +'+10*(p.index+1)+'점';
        p.limit=Math.max(4000,(ps.length===1?15000:20000)-1000*Math.floor((p.index+2)/2));
      }else{p.limit-=3000;p.left=Math.max(0,Math.ceil((p.limit-since)/1000));p.note='축에서 떨어진 칸 수를 확인하세요. −3초'}
      return true;
    }
    if(g===1){
      if(q.result){
        if(cmd!=='next')return false;
        if(p.index===5)p.done=true;else p.next=true;
        p.note='다음 표적을 조준하세요.';return true;
      }
      const [a,power]=nums;
      if(cmd!=='fire'||args.length!==2||!Number.isInteger(a)||a<0||a>90||(!l&&a%5)||!(power===1||l===1&&power===1.15))return false;
      const r=shot(q.stage,a,power);
      q.ammo--;q.last=nums;
      if(r.hit){
        const gain=[20,35,50][l]+(q.ammo===(l===2?2:4)?5:0)+3*p.combo++;
        p.points+=gain;p.note='명중 · +'+gain+'점';q.result='명중';
      }else{
        p.combo=0;p.note=r.wall?'장애물 충돌 · 더 높은 각도로 쏘세요.':'빗나갔어요. 포탄이 떨어진 곳을 확인하세요.';
        if(!q.ammo)q.result='탄약 소진';
      }
      return true;
    }
    if(g===4){
      if(q.phase==='idle'&&cmd==='start'){cue(q,t);return true}
      if(q.phase!=='go'||cmd!=='tap'||p.tapped||t>=q.until)return false;
      q.remaining=q.until-t;
      p.tapped=true;q.first??=t;
      p.fast=t-q.first<=100;p.note='입력 완료';return true;
    }
    if(p.slot!==q.active||room&&t>=q.until)return false;
    if(cmd==='pass'){p.note='패스';advance(ps,t,true);return true}
    if(nums.some((n,i)=>!Number.isInteger(n)||!args[i]||n<0||n>q.n))return false;
    if(g===2){
      if(!tools(q).includes(cmd)||nums.length!==({rect:4,tri:6,quad:8})[cmd])return false;
      const pts=seq(nums.length/2).map(i=>nums.slice(i*2,i*2+2)),poly=polygon(cmd,pts);
      if(!split(poly).length||area(poly)!==q.target||!clear(q,poly)||
        q.cond==='long'&&Math.abs(nums[0]-nums[2])===Math.abs(nums[1]-nums[3]))return false;
      q.land.push({p:poly,slot:p.slot});
      const gain=q.target*10+15;p.points+=gain;p.note='점령 · +'+gain+'점';
    }else{
      if(cmd==='roll'&&!q.die){
        q.die=1+Math.floor(Math.random()*6);q.serial++;
        p.note=diceMoves(q).length?'가로와 세로를 선택하세요.':'놓을 자리가 없습니다. 패스하세요.';return true;
      }
      const [x,y,w,h]=nums;
      if(cmd!=='put'||!q.die||nums.length!==4||w*h!==q.die)return false;
      const s=spaces(q,x,y,w,h);
      if(!s.length)return false;
      s.forEach(i=>q.cells[i]=p.slot+1);
      p.points=10*connected(q.cells,q.n,p.slot+1);p.note='최대 연결 '+p.points/10+'칸';
    }
    advance(ps,t,false);return true;
  }

  function tick(ps,t,room){
    const q=ps[0].q,{g}=q;
    if(g===0){
      let changed=false;
      for(const p of ps){
        const left=Math.max(0,Math.ceil((p.start+p.limit-t)/1000));
        if(!p.done&&(!left||left!==p.left)){
          p.left=left;
          if(!left){changed=true;p.done=true;p.note='시간 종료'}
        }
      }
      return changed;
    }
    if(g===1)return;
    if(g===4){
      if(q.phase==='idle')return;
      const ai=ps.find(p=>p.ai);
      if(q.phase==='go'&&ai&&!ai.tapped&&t>=q.aiTime&&t<q.until)
        return play(ai,'tap',0,false,ps,t);
      if(t<q.until)return;
      if(q.phase==='ready'){
        q.phase='go';q.until=t+5000;q.remaining=5000;
        q.aiTime=Math.random()<(matches(q)?.82:.18)?t+650+Math.random()*1500:Infinity;
        ps.forEach(p=>{p.tapped=false;p.note='일치할 때만 누르세요.'});
      }else if(q.phase==='go'){
        q.phase='result';q.until=t+2100;
        for(const p of ps){
          const delta=matches(q)?(p.tapped?(p.fast?15:10):0):(p.tapped?-5:5);
          p.points=Math.max(0,p.points+delta);p.note=(matches(q)?'일치':'불일치')+' · '+(delta>0?'+':'')+delta+'점';
        }
      }else{
        if(++q.move===q.max){ps.forEach(p=>p.done=true);return true}
        cue(q,t);
      }
      q.serial++;return true;
    }
    const p=ps[q.active];
    if(room&&t>=q.until){p.note='시간 초과';advance(ps,t,true);return true}
    if(!p.ai||t<q.until-28800)return;
    let key;
    if(g===2){
      const a=q.example;
      key=a.length===3?'tri,'+a.flat():'rect,'+[...a[0],...a[2]];
    }else if(!q.die)key='roll';
    else{
      let best=-1;
      for(const {x,y,w,h,s} of diceMoves(q)){
        const trial=q.cells.slice();
        s.forEach(i=>trial[i]=p.slot+1);
        const rank=q.l?connected(trial,q.n,p.slot+1)+(q.l===2?(10-Math.abs(x-5)-Math.abs(y-5))*.05:0):Math.random();
        if(rank>best){best=rank;key='put,'+[x,y,w,h]}
      }
    }
    if(!play(p,key||'pass',0,false,ps,t))advance(ps,t,true);
    else if(key==='roll')q.until=t+29500;
    return true;
  }
  function view(p,ps){
    const {example,aiTime,first,...q}=p.q,g=q.g;
    if(g===4)q.move=Math.min(q.move,q.max-1);
    if(g===4&&p.race&&!p.tapped)q.remaining=5000;
    if(g===4&&q.phase==='ready'){delete q.word;delete q.icon}
    const short=[(p.index+1)+'단계',p.index+1+' / 6',q.land?.filter(t=>t.slot===p.slot).length+'개 점령',p.points/10+'칸 연결',q.phase==='result'?p.note:'판정 대기'][g];
    return {arena:true,q,slot:p.slot,index:p.index,turn:p.turn,left:p.left,short,
      summary:g===0?'완성 '+p.index+'개':g===1?'남은 포탄 '+q.ammo+'발':g===4?(q.move+1)+' / '+q.max+'판':q.active===p.slot?'● 내 차례':'대기 중',
      tapped:!!p.tapped,points:p.points,note:p.note,players:g>=2?ps.map(o=>({points:o.points,ai:o.ai,tapped:g===4&&o===p&&o.tapped})):[]};
  }
  const modes=[['혼자','2인 동시'],null,['혼자','AI 대전','2인 교대'],['AI 대전','2인 교대'],['AI 대전','2인','3인','4인']];
  function game(g,meta){
    const shared=g===2||g===3;
    const duration=g===4?90000:shared?480000:120000;
    classContest({...meta,kind:'arena',color:['#06645f','#994119','#166244','#204d92','#673697'][g],
      register:a=>MathLabRemote.registerAdapter(a),levels:g===4?['연습','수학','그림']:['쉬움','보통','도전'],defaultLevel:g===0||g===4?1:0,
      matchTime:duration,capacity:shared?4:8,revision:true,
      localModes:modes[g],localCount:m=>g===0?m+1:g===4?Math.max(2,m+1):g===2&&!m?1:2,
      seconds:g===2?[0,0,480]:null,
      localScore:(ps,m)=>ps[1]?.ai?ps[0].points+(g===3&&ps[0].points>ps[1].points?(ps[0].q.l===2?80:50):0):Math.max(...ps.map(p=>p.points)),
      generate:(l,i)=>({g,l,...(g===0?pattern(l,i):g===1?{stage:l*6+i,ammo:l===2?3:5}:{})}),
      init:(ps,l,m)=>init(ps,l,m,g),play,tick,view,
      stats:p=>g===0?p.index+'개 완성':g===1?(p.index+1)+' / 6판':p.points+'점',
      turn:p=>p.q.serial||0,
      localClock:g===0?ps=>ps.map(p=>(p.left??p.limit/1000)+'초').join(' · '):g===4?ps=>ps[0].q.phase==='idle'?'준비':Math.min(ps[0].q.move+1,ps[0].q.max)+' / '+ps[0].q.max+'판':null,
      clock:shared?(ps,t)=>Math.max(0,Math.ceil((ps[0].q.until-t)/1000))+'초':null,
      local(root,ps,mode,done,say,status){
        const q=ps[0].q,active=q.active||0;
        status.textContent=ps.map((p,i)=>(p.ai?'AI':(i+1)+'P')+' '+p.points+'점').join(' · ');
        say(done?'경기 종료':ps[active].note);
        if(g===0){
          root.className=ps.length>1?'twins':'';
          ps.forEach((p,i)=>{
            const slot=root.children[i]||root.appendChild(document.createElement('div'));
            slot.className='mirrorSlot';
            const key=p.turn+'-'+p.done;
            if(slot.dataset.keyId!==key){
              slot.dataset.keyId=key;
              render(slot,view(p,ps),p.done,'local');
            }
          });
        }else{
          const v=view(ps[active],ps);
          v.players.forEach((player,i)=>{player.tapped=ps[i].tapped;player.note=ps[i].note});
          render(root,v,done||ps[active].ai,'local');
        }
      },
      board:(root,ps,done)=>{
        if(g<2){root.style.setProperty('--badge','url("'+asset(art[g])+'")');return}
        const wrap=element('div','arenaBoard');
        root.append(wrap);render(wrap,view(ps[ps[0].q.active],ps),true,'board');
      },
      keyControl(e,root){
        if(g!==4)return;
        const b=root.querySelector('[data-letter="'+e.code+'"]');
        if(b){b.click();return true}
      }
    });
  }
  const source=typeof document!=='undefined'&&document.currentScript?.src;
  const asset=name=>new URL('../images/pieces/'+name+'.png',source||new URL('../assets/js/arena.js',document.baseURI)).href;
  function element(tag,cls='',text=''){
    const node=document.createElement(tag);
    node.className=cls;node.textContent=text;return node;
  }
  function svg(parent,viewBox,body){
    const node=document.createElementNS('http://www.w3.org/2000/svg','svg');
    // Isolate the coordinate system from legacy app-wide SVG overrides.
    node.setAttribute('viewBox',viewBox);
    node.style.cssText='width:100%;height:100%;display:block;position:absolute;inset:0';
    node.innerHTML=body;
    (parent.shadowRoot||parent.attachShadow({mode:'open'})).replaceChildren(node);
    return node;
  }
  function cannon(ui){
    const {q,stage,info,controls,action,detail,done}=ui;
    const f=field(q.stage),step=q.l?1:5;
    let [angle,power]=q.last||[45,1];
    const slider=element('input'),value=element('strong','angleValue');
    slider.type='range';slider.min=0;slider.max=90;slider.step=step;slider.value=angle;
    slider.setAttribute('aria-label','발사 각도');slider.disabled=done||!!q.result;
    info.textContent=(q.stage%6+1)+'/6 · '+f.name+(q.l===2?' rad':'');
    const line=element('div','tune');
    const down=element('button','','−'+step+'°'),up=element('button','','+'+step+'°');
    line.append(down,value,up);
    const range=element('div','rangeLine');range.append(slider);controls.append(range,line);
    const fire=action(q.result?q.stage%6===5?'결과 보기':'다음 표적':'발사',q.result?'next':'fire',true);
    let boost;
    if(q.l===1&&!q.result){
      boost=action('일반 장약');
      boost.onclick=()=>{power=power===1?1.15:1;boost.textContent=power===1?'일반 장약':'강력 장약';refresh()};
    }
    let flying;
    if(q.last)flying=shot(q.stage,...q.last).trace;
    function refresh(){
      value.textContent=angle+'°';slider.value=angle;
      detail.textContent='포탄 '+q.ammo+'발'+(q.result?' · '+q.result+' · 기준각 '+stages[q.stage][7]+'°':'');
      if(!q.result)fire.dataset.key='fire,'+angle+','+power;
      const peak=shot(q.stage,stages[q.stage][7],1).trace.reduce((y,p)=>Math.min(y,p[1]),360);
      const top=Math.min(80,peak-20);
      const ray=(a,r)=>[80+r*Math.cos(radians(a)),360-r*Math.sin(radians(a))];
      const ticks=seq(19).map(i=>{
        const a=i*5,[x,y]=ray(a,122),[u,v]=ray(a,i%3?114:106),[h,k]=ray(a,142);
        return '<path d="M'+x+' '+y+'L'+u+' '+v+'"/>'+(i%3?'':'<text x="'+h+'" y="'+k+'" stroke="none" fill="#183c5f">'+a+'°</text>');
      }).join('');
      const aim=ray(angle,122);
      const route=flying?.filter((_,i)=>i%3===0).map(p=>p.join(',')).join(' ');
      const diagram=svg(stage,'0 '+top+' 640 '+(420-top),`
        <defs><linearGradient id="ridge" x2="0" y2="1"><stop stop-color="#93b6dc"/><stop offset="1" stop-color="#436e9e"/></linearGradient></defs>
        <g fill="#ffffffcb"><ellipse cx="96" cy="140" rx="62" ry="9"/><circle cx="92" cy="127" r="20"/><circle cx="119" cy="134" r="14"/><ellipse cx="480" cy="116" rx="70" ry="10"/><circle cx="453" cy="111" r="17"/><circle cx="487" cy="105" r="22"/></g>
        <path d="M0 280L110 196 175 253 315 147 410 246 542 180 640 247V420H0Z" fill="url(#ridge)"/>
        <path d="M0 296Q131 212 322 296T640 282V420H0Z" fill="#76b889"/>
        <path d="M0 363H640V420H0" fill="#965632"/><path d="M0 363H640" stroke="#498234" stroke-width="19"/>
        <rect x="${f.wall}" y="${360-f.height}" width="${f.width}" height="${f.height}" rx="5" fill="#995d43" stroke="#784c34" stroke-width="3"/>
        <path d="M${f.wall} ${360-f.height}h${f.width}" stroke="#ffbc66" stroke-width="10"/>
        <path d="M80 360H202A122 122 0 0 0 80 238Z" fill="#ffffffbb" stroke="#294b64" stroke-width="2"/>
        <g stroke="#274760" stroke-width="3" font-size="20" font-weight="bold" text-anchor="middle">${ticks}</g>
        <path d="M80 360L${aim.join(' ')}" stroke="#d43226" stroke-width="6" stroke-linecap="round"/>
        <image href="${asset('tank0')}" x="19" y="310" width="94" height="92"/>
        <image href="${asset('target')}" x="${f.x-f.r*1.3}" y="${f.y-f.r*1.3}" width="${f.r*2.6}" height="${f.r*2.6}"/>
        ${route?'<polyline points="'+route+'" fill="none" stroke="#8c2315" stroke-width="4" stroke-dasharray="7 5"/><circle class="shell" r="8" fill="#e84a21" stroke="white" stroke-width="3"/>':''}`);
      if(flying){
        const path=diagram.querySelector('polyline'),ball=diagram.querySelector('.shell');
        const length=path.getTotalLength(),start=performance.now();
        requestAnimationFrame(function frame(t){
          if(!path.isConnected)return;
          const a=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.max(0,Math.min(1,(t-start)/620));
          const point=path.getPointAtLength(a*length);
          path.setAttribute('stroke-dasharray',a*length+' '+(length+1));
          ball.setAttribute('cx',point.x);ball.setAttribute('cy',point.y);
          if(a<1)requestAnimationFrame(frame);
        });
      }
    }
    slider.oninput=()=>{angle=+slider.value;flying=null;refresh()};
    down.disabled=up.disabled=slider.disabled;
    down.onclick=()=>{slider.stepDown();slider.oninput()};
    up.onclick=()=>{slider.stepUp();slider.oninput()};
    refresh();
  }

  const selections=new Map();
  function symmetry(ui){
    const {q,stage,info,action,v,detail,done}=ui;
    // A different phone may have advanced while this player was selecting tiles.
    if(selections.get(v.slot)?.turn!==v.turn)selections.set(v.slot,{turn:v.turn,picks:new Set()});
    const {picks}=selections.get(v.slot),n=q.n;
    const grid=element('div','mirrorGrid '+(q.axis?'horizontal':'vertical'));
    grid.style.setProperty('--n',n);stage.append(grid);
    const submit=action('대칭 확인','check',true);
    info.textContent=(v.index+1)+'단계 · '+(q.axis?'가로축':'세로축');
    const clear=action('지우기');
    if(ui.mode!=='local'){
      const clock=element('span','miniClock',v.left+'초');ui.controls.append(clock);
      const end=performance.now()+v.left*1000;
      const id=setInterval(()=>{
        clock.textContent=Math.max(0,Math.ceil((end-performance.now())/1000))+'초';
        if(!clock.isConnected||performance.now()>=end)clearInterval(id);
      },200);
    }
    function refresh(){
      submit.dataset.key='check,'+[...picks];submit.disabled=done||!picks.size;
      detail.textContent=picks.size+' / '+q.tiles.length+'칸 선택';
    }
    seq(n*n).forEach(i=>{
      const cell=element('button',q.tiles.includes(i)?'sample':'');
      cell.setAttribute('aria-label',(Math.floor(i/n)+1)+'행 '+(i%n+1)+'열');
      cell.disabled=done||i<mirror(n,q.axis,i);
      cell.onclick=()=>{
        if(!picks.delete(i))picks.add(i);
        cell.setAttribute('aria-pressed',picks.has(i));refresh();
      };
      grid.append(cell);
    });
    clear.onclick=()=>{picks.clear();grid.querySelectorAll('[aria-pressed]').forEach(b=>b.removeAttribute('aria-pressed'));refresh()};
    for(const i of picks)grid.children[i].setAttribute('aria-pressed','true');
    refresh();
  }
  function territory(ui){
    const {q,v,stage,info,controls,action,detail,mode}=ui;
    const dice=q.g===3,n=q.n,waiting=mode==='board'||ui.done||q.active!==v.slot;
    const grid=element('div','landGrid '+(dice?'diceGrid':'pointGrid'));
    grid.style.setProperty('--n',dice?n:n+1);
    const under=element('div','under');stage.append(under,grid);
    const pts=[],choice=element('div','choices');
    let tool=dice?pairs(q.die)[0]:tools(q)[0],selected=[];
    const names={rect:'직사각형',tri:'삼각형',quad:'사각형'};
    const labels={rect:'직사각형만',tri:'삼각형만',long:'정사각형 제외',any:'자유 선택'};
    const color=palette[q.active];
    const who=(q.active+1)+'P';
    info.textContent=dice?who+' · '+(q.die?'넓이 '+q.die:'주사위 차례'):who+' · 넓이 '+q.target;
    info.style.color=color;
    if(dice&&q.die){
      const face=element('span','dieFace');
      const layout=[[4],[0,8],[0,4,8],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
      for(const index of layout[q.die-1]){
        const pip=element('i');pip.style.gridArea=(1+Math.floor(index/3))+' / '+(index%3+1);face.append(pip);
      }
      info.before(face);
    }
    if(!dice)controls.append(element('span','condition',Math.min(q.max,q.move+1)+' / '+q.max+'턴 · '+labels[q.cond]));
    if(!waiting)controls.append(choice);
    const main=waiting?null:action(dice?!q.die?'굴리기':'배치':'점령',dice&&!q.die?'roll':'',true);
    if(!waiting){
      action('패스','pass');
      if(!dice)action('취소').onclick=()=>{pts.pop();preview()};
    }
    function preview(){
      if(dice){
        [...grid.children].forEach((b,i)=>b.classList.toggle('selected',selected.includes(i)));
        detail.textContent=waiting?'현재 '+who+' 차례':!q.die?'가장 큰 연결 영역이 점수가 됩니다.':
          !diceMoves(q).length?'빈자리가 없습니다. 패스하세요.':selected.length?'배치할 위치를 확인하세요.':'왼쪽 위 칸을 누르세요.';
        if(main&&q.die)main.disabled=!selected.length;
        return;
      }
      const poly=polygon(tool,pts),full=pts.length===({rect:2,tri:3,quad:4})[tool];
      let msg=waiting?'현재 '+who+' 차례':'꼭짓점 '+pts.length+' / '+({rect:2,tri:3,quad:4})[tool];
      if(full)msg=!split(poly).length?'꼭짓점을 둘레 순서대로 고르세요.':
        q.cond==='long'&&Math.abs(pts[0][0]-pts[1][0])===Math.abs(pts[0][1]-pts[1][1])?'정사각형은 제외해요.':
        !clear(q,poly)?'다른 땅과 겹칩니다.':'선택 넓이 '+area(poly);
      detail.textContent=msg;
      if(main){main.disabled=!full||msg!=='선택 넓이 '+q.target;main.dataset.key=tool+','+pts.flat()}
      const draw=(p,c)=>'<polygon transform="translate(0 .09)" fill="#213d52" opacity=".5" points="'+p.map(([x,y])=>[x+.5,y+.5].join(',')).join(' ')+'"/><polygon points="'+p.map(([x,y])=>[x+.5,y+.5].join(',')).join(' ')+'" fill="'+c+'" stroke="'+c+'" stroke-width=".1" fill-opacity=".65"/>';
      svg(under,'0 0 '+(n+1)+' '+(n+1),q.land.map(t=>draw(t.p,palette[t.slot])).join('')+(pts.length>=2?draw(poly,color):''));
      [...grid.children].forEach((b,i)=>b.classList.toggle('selected',pts.some(([x,y])=>x+y*(n+1)===i)));
    }
    const choices=dice?pairs(q.die):tools(q);
    if(!waiting)choices.forEach((item,i)=>{
      const b=element('button','',dice?item.join('×'):names[item]);
      b.setAttribute('aria-pressed',i===0);
      b.onclick=()=>{
        tool=item;pts.length=0;selected=[];
        for(const el of choice.children)el.setAttribute('aria-pressed',el===b);
        preview();
      };
      choice.append(b);
    });
    const side=dice?n:n+1;
    seq(side*side).forEach(i=>{
      const x=i%side,y=Math.floor(i/side),owner=dice&&q.cells[i];
      const b=element('button',owner?'held':'',owner||'');
      b.setAttribute('aria-label',x+', '+y);
      b.disabled=waiting||dice&&(!q.die||!!owner);
      b.style.setProperty('--owner',owner?palette[owner-1]:color);
      b.onclick=()=>{
        if(dice){
          selected=spaces(q,x,y,...tool);
          main.dataset.key='put,'+[x,y,...tool];preview();
          if(!selected.length)detail.textContent='판을 벗어나거나 겹쳐요.';
        }else{
          const idx=pts.findIndex(([a,b])=>x===a&&b===y);
          if(idx>=0)pts.splice(idx,1);
          else{if(pts.length===({rect:2,tri:3,quad:4})[tool])pts.length=0;pts.push([x,y])}
          preview();
        }
      };
      grid.append(b);
    });
    preview();
  }
  function reaction(ui){
    const {q,v,mode,stage,info,controls,action,detail,done}=ui;
    const waiting=q.phase==='ready'||q.phase==='idle';
    const textCard=element('div','promptTile',waiting?'레디':q.word);
    const image=element('div','pictureTile');
    stage.append(textCard,image);
    const i=q.icon;
    if(waiting){
      const img=element('img');img.src=asset('buzzer');img.alt='';image.append(img);
    }else if(q.group===0){
      const n=[3,4,5,6,8][i];
      const points=seq(n).map(k=>[50+44*Math.sin(2*Math.PI*k/n),50-44*Math.cos(2*Math.PI*k/n)]).join(' ');
      svg(image,'0 0 100 100','<polygon fill="#1f7f83" transform="translate(0 4)" points="'+points+'"/><polygon fill="#53dbbd" stroke="#196b78" stroke-width="2" points="'+points+'"/>');
    }else if(q.group===2){
      const percent=[50,25,75,20,40][i];
      const pie=element('div','pie');
      pie.style.background='conic-gradient(#ef8637 '+percent+'%,#fff3d9 0)';image.append(pie);
      image.append(element('small','',percent+'%'));
    }else if(q.group===3){
      const ball=element('div','ball');ball.style.backgroundColor=['#ed2734','#1965e8','#ffdc0d','#1cbe54','#9c45df','#f77a16'][i];image.append(ball);
    }else image.textContent=q.group===1?i+5:(q.group===4?['🐶','🐱','🐰','🐻','🦁','🐵']:['⚽','🚗','🍎','🏠','⭐','☂️'])[i];
    info.textContent=q.phase==='idle'?'같으면 누르기':q.phase==='ready'?'준비하세요':q.phase==='go'?'같을까요?':matches(q)?'일치!':'불일치!';
    if(q.phase==='idle'){action('게임 시작','start',true);detail.textContent='다르면 손을 떼고 기다리세요.';return}
    if(q.phase==='go'){
      const fuse=element('div','fuse');
      fuse.style.animationDelay=(q.remaining-5000)+'ms';controls.append(fuse);
    }
    if(mode==='board'){detail.textContent=(q.move+1)+' / '+q.max+'판';return}
    const group=element('div','buzzers');
    controls.append(group);
    const letters='ALQP';
    v.players.forEach((p,k)=>{
      if(mode!=='local'&&k!==v.slot)return;
      const label=p.ai?'AI':(k+1)+'P'+(mode==='local'?' · '+letters[k]:'');
      const b=element('button','',label);
      b.append(element('small','',q.phase==='result'?p.note||v.note:p.tapped?'입력 완료':'누르기'));
      b.dataset.letter='Key'+letters[k];
      b.style.setProperty('--player',palette[k]);
      b.disabled=done||p.ai||p.tapped||q.phase!=='go';
      b.dataset.key=mode==='local'?k+'|tap':'tap';
      // Register a press before another player's input can refresh this board.
      b.onpointerdown=e=>{if(!b.disabled&&e.button===0){e.preventDefault();b.click()}};
      group.append(b);
    });
    detail.textContent='일치하면 누르고, 다르면 기다리세요.';
  }

  function render(root,v,done=false,mode='solo'){
    const {q}=v,g=q.g;
    const box=element('div','arenaPane game'+g),stage=element('div','playSurface');
    const tools=element('div','arenaTools'),head=element('div','arenaHead'),info=element('strong');
    const icon=element('img');icon.src=asset(art[g]);icon.alt='';
    const controls=element('div','arenaInputs'),buttons=element('div','arenaActions'),detail=element('div','arenaDetail');
    head.append(icon,info);tools.append(head,controls,detail,buttons);
    box.append(stage,tools);root.replaceChildren(box);
    function action(label,key,primary=false){
      const b=element('button',primary?'commit':'',label);
      b.disabled=done;
      if(key!==undefined){
        const prefix=mode==='local'?v.slot+'|':'';
        b.dataset.key=prefix+key;
        // Selection changes update the submitted command before the delegated click.
        b.addEventListener('click',()=>{
          if(prefix&&!b.dataset.key.startsWith(prefix))b.dataset.key=prefix+b.dataset.key;
        });
      }
      buttons.append(b);return b;
    }
    [symmetry,cannon,territory,territory,reaction][g]({box,v,q,stage,info,controls,action,detail,done,mode});
  }
  return {game,render,init,play,tick,view,shot,field,pattern,mirror,area,polygon,split,overlap,connected,spaces,pairs,diceMoves};
})();
if(typeof module!=='undefined')module.exports=Arena;
