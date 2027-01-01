// Same geometry is used for preview on each phone and for scoring on the host.
const ArcadeMath=(()=>{
  function curve(kind,[a,b,k],x,y) {
    if(kind===0)return Math.hypot(x-b,y-k)-a;
    return (x/a)**2+(kind===1?1:-1)*(y/b)**2-1;
  }
  const terrain=(t,x)=>t.floor[Math.min(200,Math.max(0,Math.round(x*10)))];
  function shot(t,[a,h],shield){
    const tank=t.tanks[t.active], trail=[], drift=shield?0:t.wind/10;
    for(let i=0;i<=500;i++){
      const d=i/20*Math.sign(h||1),x=tank.x+d;
      const y=terrain(t,tank.x)+.65+a*(d*d-2*h*d)+drift*d;
      trail.push([x,y]);
      if(x<0||x>20||y<=terrain(t,x)||t.tanks.some(o=>o!==tank&&o.hp>0&&Math.hypot(o.x-x,terrain(t,o.x)+.45-y)<.63))break;
    }
    return trail;
  }
  const fruit=['🫐','🍇','🍓','🍒','🍊','🍋','🍎','🍐','🍑','🍍','🍉'];
  const radius=n=>14+3.5*n;
  // Fixed time steps, circular contacts, area-weighted separation, one merge per contact.
  function drop(box,n,x,height,record=false) {
    const balls=box.map(b=>({...b,vx:0,vy:0}));
    balls.push({x,y:-radius(n),n,vx:0,vy:1});
    let gain=0;
    const frames=[],merges=[];
    for(let step=0;step<160;step++){
      for(const b of balls){
        b.vy+=.34;b.x+=b.vx;b.y+=b.vy;b.vx*=.965;
      }
      for(let pass=0;pass<5;pass++){
        for(let i=0;i<balls.length;i++){
          const u=balls[i];
          for(let j=i+1;j<balls.length;j++){
            const v=balls[j],dx=v.x-u.x,dy=v.y-u.y,d=Math.hypot(dx,dy);
            const a=radius(u.n),b=radius(v.n);
            if(d>=a+b)continue;
            if(u.n===v.n&&u.n<10){
              u.x=(u.x+v.x)/2;u.y=(u.y+v.y)/2;u.vx=u.vy=0;
              gain+=2**(++u.n+1);
              if(record)merges.push({step,x:u.x,y:u.y,n:u.n});
              balls.splice(j--,1);
              continue;
            }
            const nx=d?dx/d:1,ny=d?dy/d:0,w=b*b/(a*a+b*b);
            const gap=a+b-d,speed=Math.min(0,(v.vx-u.vx)*nx+(v.vy-u.vy)*ny)*1.1;
            u.x-=gap*nx*w;u.y-=gap*ny*w;v.x+=gap*nx*(1-w);v.y+=gap*ny*(1-w);
            u.vx+=speed*nx*w;u.vy+=speed*ny*w;v.vx-=speed*nx*(1-w);v.vy-=speed*ny*(1-w);
          }
          const r=radius(u.n);
          if(u.x<r||u.x>240-r){u.x=Math.max(r,Math.min(240-r,u.x));u.vx*=-.25}
          if(u.y>height-r){u.y=height-r;u.vy*=-.12}
        }
      }
      if(record&&step%3===0)frames.push(balls.map(({x,y,n})=>({x,y,n})));
    }
    const result=balls.map(({x,y,n})=>({x:+x.toFixed(2),y:+y.toFixed(2),n}));
    return {balls:result,gain,frames,merges,over:result.some(b=>b.y-radius(b.n)<0)};
  }
  return {curve,terrain,shot,fruit,radius,drop};
})();
window.ArcadeView=(()=>{
  const colors=['#ba3848','#165ab6','#008562','#7c41ba'];
  const fmt=n=>String(+n.toFixed(3));
  // The sprites are orthographic renders. Keep grid and shot coordinates in world space.
  const pieces=new Map();
  const pieceBase=typeof document!=='undefined'&&document.currentScript?.src;
  function loadPiece(name,paint){
    let img=pieces.get(name);
    if(!img){
      img=new Image();
      img.src=new URL('../images/pieces/'+name, pieceBase||new URL('../assets/js/arcade.js',document.baseURI));
      pieces.set(name,img);
    }
    if(!img.complete)img.addEventListener('load',paint,{once:true});
  }
  function stamp(c,name,x,y,w,h=w,flip=false){
    const img=pieces.get(name);
    if(!img?.naturalWidth)return false;
    c.save();c.translate(x,y);if(flip)c.scale(-1,1);
    c.drawImage(img,-w/2,-h/2,w,h);
    c.restore();return true;
  }
  function pencil(canvas,w,h){
    const c=canvas.getContext('2d');
    c.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);
    c.clearRect(0,0,w,h);
    c.lineJoin='round';c.lineCap='round';
    function line(points,color,width=1,dash=[]){
      c.beginPath();c.setLineDash(dash);
      points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
      c.strokeStyle=color;c.lineWidth=width;c.stroke();c.setLineDash([]);
    }
    function dot(x,y,r,color){c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill()}
    function text(str,x,y,size,color='#1d405b'){
      c.textAlign='center';c.textBaseline='middle';c.font='bold '+size+'px system-ui';c.fillStyle=color;c.fillText(str,x,y);
    }
    return {c,line,dot,text};
  }
  function laser(canvas,v,values){
    const {q}=v,{kind,targets}=q,[a,b,k]=values;
    const {c,line,text,dot}=pencil(canvas,360,300);
    const glow=c.createRadialGradient(180,140,0,180,140,215);
    glow.addColorStop(0,'#fcfbff');glow.addColorStop(1,'#d6d6ff');
    c.fillStyle=glow;c.fillRect(0,0,360,300);
    for(let i=0;i<55;i++)dot((i*131)%360,(i*59)%300,i%3===0?1.55:.75,'white');
    const xy=(x,y)=>[180+x*40,150-y*40];
    for(let i=-4;i<=4;i++){
      line([xy(i,-4),xy(i,4)],i?'#d4e3f2':'#7b96af');
      line([xy(-5,i),xy(5,i)],i?'#d4e3f2':'#7b96af');
      if(i)text(i,...xy(i,-.28),11);
      if(i&&Math.abs(i)<4)text(i,...xy(-.27,i),11);
    }
    c.shadowColor='#6b44f6';c.shadowBlur=10;
    if(kind===2){
      for(const sign of [-1,1]){
        if(v.hint)line([xy(-5,-5*sign*b/a),xy(5,5*sign*b/a)],'#c34e32',1.5,[5,4]);
        line(Array.from({length:201},(_,j)=>{const y=j/25-4;return xy(sign*a*Math.sqrt(1+(y/b)**2),y)}),'#5932be',2.6);
      }
    }else{
      line(Array.from({length:241},(_,j)=>{
        const t=j*Math.PI/120;
        return xy((kind?0:b)+a*Math.cos(t),(kind?0:k)+(kind?b:a)*Math.sin(t));
      }),'#5932be',2.6);
      if(!kind)dot(...xy(b,k),4,'#204781');
    }
    c.shadowBlur=0;
    for(const [x,y] of targets){
      const ok=Math.abs(ArcadeMath.curve(kind,values,x,y))<=.045;
      if(ok)dot(...xy(x,y),11,'#008457');
      if(ok)text('✓',...xy(x,y),16,'white');
      else if(!stamp(c,'star.png',...xy(x,y),27))text('★',...xy(x,y),18,'#c96810');
    }
    const term=(name,z)=>'('+name+(z<0?' + ':' − ')+fmt(Math.abs(z))+')²';
    return !kind?term('x',b)+' + '+term('y',k)+' = '+fmt(a)+'²':
      'x² / '+fmt(a)+'² '+(kind===1?'+':'−')+' y² / '+fmt(b)+'² = 1';
  }
  function fort(canvas,t,values,skill,frame){
    const {c,line,dot,text}=pencil(canvas,480,288),xy=(x,y)=>[25+x*21.5,266-y*21.5];
    stamp(c,'pass.svg',240,144,480,288);
    c.fillStyle='#ffffff73';c.fillRect(0,0,480,288);
    for(let x=0;x<=20;x+=2){
      line([xy(x,0),xy(x,12)],'#7095ab57');text(x,25+x*21.5,278,12);
    }
    for(let y=0;y<=12;y+=2){
      line([xy(0,y),xy(20,y)],'#7095ab57');text(y,11,266-y*21.5,11);
    }
    const ground=t.floor.map((h,j)=>xy(j/10,h));
    line(ground,'#277460',2);
    c.lineTo(...xy(20,0));c.lineTo(...xy(0,0));const earth=c.createLinearGradient(0,205,0,268);
    earth.addColorStop(0,'#c88640');earth.addColorStop(1,'#6a4126');c.fillStyle=earth;c.fill();
    c.save();c.clip();
    for(let i=0;i<85;i++)dot(27+(i*137)%428,208+(i*29)%58,1+(i%4)*.6,i%2?'#e7b26c77':'#48221b55');
    c.restore();line(ground,'#407331',5);line(ground,'#98d548',2.4);
    const trail=ArcadeMath.shot(t,values,skill==='shield');
    line(trail.map(v=>xy(...v)),'#1865b3',2,[5,4]);
    if(t.last){
      const path=t.last.path.slice(0,Math.ceil(frame*t.last.path.length)||1).map(v=>xy(...v));
      line(path,'#d57520',2);
      const [px,py]=path.at(-1);
      dot(px,py,5,'#552f21');dot(px-1,py-1,2,'#ffcd5a');
      if(frame>.78){
        for(let j=0;j<12;j++){
          const rad=(frame-.78)*126;
          dot(px+Math.cos(j)*rad,py+Math.sin(j)*rad,Math.max(.4,4-rad/8),j%2?'#ff7226':'#fff38a');
        }
      }
    }
    t.tanks.forEach((o,j)=>{
      const [x,y]=xy(o.x,ArcadeMath.terrain(t,o.x));
      if(!o.hp)return;
      if(!stamp(c,'tank'+j+'.png',x,y-10,43,43,o.x>10))dot(x,y-9,10,colors[j]);
      c.fillStyle='#ffffffec';c.fillRect(x-26,y-45,52,17);
      text((j+1)+'P · '+o.hp,x,y-37,11,colors[j]);
      if(j===t.active)text('▼',x,y-54,14,colors[j]);
    });
    const [a,h]=values;
    return 'Δy = '+fmt(a)+'(x '+(h<0?'+':'−')+' '+fmt(Math.abs(h))+')² + '+fmt(-a*h*h);
  }
  function orchard(canvas,q,x,balls,progress=1,bursts=[]){
    const {height:h}=q;
    const {c,line,dot,text}=pencil(canvas,240,h+57);
    const glass=c.createLinearGradient(0,39,0,h+40);
    glass.addColorStop(0,'#ffffff9c');glass.addColorStop(1,'#ecfff0df');
    c.fillStyle=glass;c.fillRect(0,41,240,h+6);
    line([[3,41],[3,h+47],[237,h+47],[237,41]],'#6ba79d',6);
    line([[4,41],[4,h+47],[236,h+47],[236,41]],'#faffff',3);
    line([[0,h+53],[240,h+53]],'#b77940',6);
    line([[0,h+49],[240,h+49]],'#ffd793',4);
    line([[1,48],[239,48]],'#d14d46',1.6,[5,4]);
    for(const edge of [4,236])dot(edge,48,3,'#db4941');
    const radius=ArcadeMath.radius(q.current);
    let landing=h+47-radius;
    for(const b of balls){
      const d=radius+ArcadeMath.radius(b.n),dx=b.x-x;
      if(Math.abs(dx)<d)landing=Math.min(landing,b.y+47-Math.sqrt(d*d-dx*dx));
    }
    if(progress===1){
      line([[x,45],[x,landing]],'#207962a6',1.4,[2,5]);
      c.beginPath();c.arc(x,landing,radius,0,Math.PI*2);
      c.fillStyle='#228e6440';c.fill();
      c.strokeStyle='#218462a6';c.lineWidth=1;c.stroke();
      OrchardArt.ball(c,x,24,q.current,Math.min(radius,17.5));
    }
    for(const b of balls){
      const r=ArcadeMath.radius(b.n);
      c.save();c.fillStyle='#16433245';c.beginPath();
      c.ellipse(b.x,b.y+47+r*.78,r*.91,r*.26,0,0,Math.PI*2);c.fill();c.restore();
      const pop=bursts.find(e=>e.n===b.n&&Math.hypot(e.x-b.x,e.y-b.y)<r);
      const squash=pop?1-.14*Math.sin((progress-pop.time)*14)*Math.exp(-5*(progress-pop.time)):1;
      OrchardArt.ball(c,b.x,b.y+47,b.n,r,squash);
    }
    for(const b of bursts){
      const age=(progress-b.time)*1.6;
      if(age<0||age>=1)continue;
      c.save();c.globalAlpha=1-age*age;
      for(let j=0;j<9;j++){
        const a=j*2.4,d=ArcadeMath.radius(b.n)+age*36;
        const px=b.x+Math.sin(a)*d,py=b.y+47+Math.cos(a)*d+age*age*15;
        dot(px,py,2.6-age,['#ffb52f','#fff','#fe6688'][j%3]);
      }
      const tx=Math.max(24,Math.min(216,b.x)),ty=b.y+20-32*age;
      c.font='900 18px system-ui';c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=4;c.strokeStyle='white';c.strokeText('+'+2**(b.n+1),tx,ty);
      text('+'+2**(b.n+1),tx,ty,18,'#11664e');c.restore();
    }
  }
  function defense(canvas,q,time){
    const {c,line,text,dot}=pencil(canvas,360,240);
    stamp(c,'city.svg',180,120,360,240);
    c.fillStyle='#ffffffa6';c.fillRect(0,0,360,240);
    const xy=(t,n)=>[32+t/q.goal*308,202-n/q.limit*160];
    for(let i=0;i<=4;i++){
      const n=q.limit*i/4;line([xy(0,n),xy(q.goal,n)],i===4?'#c33535':'#c6dce0',i===4?2:1);
      text(n,15,xy(0,n)[1],11);
    }
    for(let i=0;i<=q.goal;i++)text(i,...xy(i,-.095*q.limit),11);
    const t=Math.min(time,q.goal);
    let base=q.n,start=0,n=base;
    for(const [end] of [...q.history,[t]]){
      const pts=[];
      for(let j=0;j<=80;j++){
        const s=start+(end-start)*j/80;
        n=base*q.b**(s-start);pts.push(xy(s,Math.min(n,q.limit)));
      }
      line(pts,'#007158',3);
      if(end<t){
        base=Math.max(1,Math.log(n)/Math.log(q.b));start=end;
        line([xy(end,n),xy(end,base)],'#a64c25',2);
      }
    }
    dot(...xy(t,Math.min(n,q.limit)),5,'#007158');
    text('방어선 '+q.limit+'    ·    목표 '+q.goal+'초',180,18,15);
    for(let j=0;j<Math.min(12,Math.ceil(n/36));j++){
      const y=188-Math.abs(Math.sin(time*5+j))*5;
      if(!stamp(c,'zombie.png',48+j*25,y,29))dot(48+j*25,y,9,'#367551');
    }
    return t.toFixed(1)+'초   ·   '+Math.floor(n)+'마리   ·   폭탄 '+q.bombs+'개';
  }
  function render(root,v,done){
    const {arcade:type,q,t,prefix=''}=v;
    const el=(tag,cls,text='')=>{const a=document.createElement(tag);a.className=cls;a.textContent=text;return a};
    const desk=el('div','desk arcade '+type),scene=el('div','scene'),tools=el('div','tools');
    const title=el('strong','readout'),canvas=el('canvas','plot'),caption=el('span','caption');
    const [w,h]={laser:[360,300],fort:[480,288],defense:[360,240],orchard:[240,(q?.height||290)+57]}[type];
    canvas.width=w*2;canvas.height=h*2;
    canvas.setAttribute('aria-label',v.short||'포물선 전장');
    scene.append(title,canvas,caption);desk.append(scene,tools);root.replaceChildren(desk);
    const row=()=>{const div=el('div','strip');tools.append(div);return div};
    function button(parent,label,action,primary=false,off=false){
      const b=el('button',primary?'primary':'',label);
      b.type='button';b.dataset.key=prefix+action;b.disabled=done||off;parent.append(b);return b;
    }
    function range(label,min,max,step,value,update){
      const group=el('label','control'),output=el('span','',label),input=el('input',''),n=el('output','',value);
      input.type='range';input.setAttribute('aria-label',label);
      Object.assign(input,{min,max,step,value,disabled:done});
      input.oninput=()=>{n.textContent=input.value;update()};
      group.append(output,input,n);tools.append(group);return input;
    }
    function animate(length,draw){
      const begin=performance.now();
      function frame(){
        if(!canvas.isConnected)return;
        const f=Math.min(1,(performance.now()-begin)/length);
        draw(f);if(f<1)requestAnimationFrame(frame);
      }
      frame();
    }
    if(type==='laser'){
      const desc=['원','타원','쌍곡선'][q.kind];
      caption.textContent=q.targets.map(([x,y])=>'('+fmt(x)+', '+fmt(y)+')').join('  ');
      tools.append(el('b','',desc+' · 별 3개 조준'));
      const inputs=(q.kind?['a','b']:['r','h','k']).map((s,i)=>range(s,...(!q.kind&&i?[-1,1]:[.5,3.5]),.01,q.values[i],update));
      const actions=row(),hint=button(actions,'힌트 −5','hint',false,v.hint),fire=button(actions,'레이저 발사','fire',true);
      function update(){
        const values=inputs.map(e=>+e.value);
        title.textContent=laser(canvas,v,values);
        hint.dataset.key='hint,'+values;fire.dataset.key='fire,'+values;
      }
      loadPiece('star.png',update);update();
    }
    if(type==='defense'){
      caption.textContent='초기 '+q.n+'마리 · 1초마다 '+q.b+'배';
      const live=q.start!==null;
      tools.append(el('b','',live?'방어선에 닿기 전에 줄이세요':'폭탄 없이 1,000마리가 되는 시간은?'));
      if(!live&&!q.predicted){
        const line=row(),input=el('input','forecast');
        input.type='number';input.inputMode='decimal';input.placeholder='예측 (초)';input.setAttribute('aria-label','예측 시간');
        line.append(input);
        const predict=button(line,'예측 제출','predict',false,true);
        input.oninput=()=>{predict.dataset.key='predict,'+input.value;predict.disabled=done||!input.value};
      }
      button(row(),live?'로그 폭탄 × '+q.bombs:'방어 시작',live?'bomb':'start',true,live&&!q.bombs);
      tools.append(el('small','',live?'방어선의 절반을 넘긴 뒤 폭탄을 쓰면 10점':'예측은 한 번 · 0.5초 이내면 20점'));
      const offset=live?q.t0:0;
      for(const id of ['city.svg','zombie.png'])loadPiece(id,()=>{if(!live&&canvas.isConnected)defense(canvas,q,offset)});
      title.textContent=defense(canvas,q,offset);
      if(live&&!done){
        let last=performance.now(),time=offset;
        function advance(now){
          if(!canvas.isConnected)return;
          if(!document.querySelector('.lab dialog[open]')&&
              (window===parent||!parent.document.querySelector('.sg-overlay,#ml-qr-modal-overlay')))time+=Math.max(0,now-last)/1000;
          last=now;
          title.textContent=defense(canvas,q,time);
          if(time<q.goal)requestAnimationFrame(advance);
        }
        requestAnimationFrame(advance);
      }
    }
    if(type==='fort'){
      const tank=t.tanks[t.active];
      caption.textContent=(t.active+1)+'P · '+tank.gold+' G · 바람 '+(t.wind>0?'→ ':t.wind<0?'← ':'')+Math.abs(t.wind);
      const values=[-.12,tank.x<10?5:-5];
      const watching=v.watch||done;
      for(const id of ['pass.svg',...t.tanks.map((_,i)=>'tank'+i+'.png')]){
        loadPiece(id,()=>{if(canvas.isConnected)watching?fort(canvas,t,values,'basic',1):update()});
      }
      if(watching){
        tools.remove();desk.classList.add('watch');
        title.textContent=done?'경기 종료':(t.active+1)+'번 차례 · '+t.note;
        animate(t.last?650:1,f=>fort(canvas,t,values,'basic',f));
        return;
      }
      tools.append(el('b','','포신 기준 · 무풍 궤적 식'));
      const a=range('a',-.5,-.04,.01,values[0],update),h=range('h',-10,10,.1,values[1],update);
      const skill=el('select','supply');skill.setAttribute('aria-label','상점');
      for(const [value,name,cost] of [['basic','일반 포탄',0],['double','2연발',30],['mega','대형 폭탄',40],['shield','바람 차단',20],['heal','수리 +30 HP',30]]){
        const opt=new Option(name+' · '+cost+' G',value);
        opt.disabled=cost>tank.gold;skill.add(opt);
      }
      tools.append(skill);
      const fire=button(row(),'포격 발사','fire',true);
      function update(f=1){
        const vals=[+a.value,+h.value];
        title.textContent=fort(canvas,t,vals,skill.value,typeof f==='number'?f:1);
        fire.disabled=done||Math.abs(+h.value)<.5;
        fire.textContent=Math.abs(+h.value)<.5?'|h| ≥ 0.5로 조정':'포격 발사';
        fire.dataset.key=prefix+'fire,'+vals+','+skill.value;
      }
      skill.onchange=update;update();if(t.last)animate(650,update);
    }
    if(type==='orchard'){
      const r=Math.ceil(ArcadeMath.radius(q.current));
      title.replaceChildren('다음 ',OrchardArt.icon(q.next));
      caption.textContent=done?'종료':'같은 과일을 만나면 '+2**(q.current+2)+'점';
      canvas.setAttribute('aria-label',v.short);
      canvas.setAttribute('aria-description','원하는 곳을 누르거나 드래그한 뒤 놓으면 떨어집니다.');
      const queue=el('div','basketQueue');
      for(const [label,n] of [['이번',q.current],['다음',q.next]]){
        const item=el('div','');
        item.append(OrchardArt.icon(n),el('span','',label),el('b','',OrchardArt.names[n]));
        queue.append(item);
      }
      tools.append(queue);
      const x=range('위치',r,240-r,1,q.last?.x??120,update);
      const drop=button(row(),'떨어뜨리기','drop',true);
      if(prefix)drop.onpointerdown=e=>{
        if(e.pointerType!=='mouse'&&!drop.disabled){
          e.preventDefault();
          drop.click();
        }
      };
      const list=el('div','ladder');
      OrchardArt.names.forEach((name,i)=>{
        const item=el('span',i===q.current?'current':'');
        item.title=name;
        item.append(OrchardArt.icon(i),String(2**(i+1)));
        list.append(item);
      });
      tools.append(list);
      let balls=q.balls,progress=1,pointer=null,bursts=[];
      function update(){
        drop.dataset.key=prefix+'drop,'+x.value;
        orchard(canvas,q,+x.value,balls,progress,bursts);
      }
      function position(e){
        const rect=canvas.getBoundingClientRect(),scale=Math.min(rect.width/w,rect.height/h);
        x.value=Math.round((e.clientX-rect.left-rect.width/2)/scale+w/2);
        x.oninput();
      }
      canvas.onpointerdown=e=>{
        if(done||drop.disabled||pointer!==null||e.button!==0)return;
        pointer=e.pointerId;
        canvas.setPointerCapture(pointer);
        position(e);
      };
      canvas.onpointermove=e=>{
        if(pointer===e.pointerId)position(e);
      };
      canvas.onpointercancel=canvas.onlostpointercapture=e=>{
        if(pointer===e.pointerId)pointer=null;
      };
      canvas.onpointerup=e=>{
        if(pointer!==e.pointerId)return;
        pointer=null;
        position(e);
        if(!drop.disabled)drop.click();
      };
      update();
      if(q.last&&!done){
        const {from,n,x:pos}=q.last;
        const {frames,merges}=ArcadeMath.drop(from,n,pos,q.height,true);
        drop.disabled=true;
        animate(480,f=>{
          progress=f;
          const step=f<.65?f*55/.65:55+(f-.65)*105/.35;
          balls=frames[Math.floor(step/3)]||q.balls;
          bursts=merges.filter(m=>m.step<=step).map(m=>({...m,time:m.step<55?m.step*.65/55:.65+(m.step-55)*.35/105}));
          drop.disabled=f<1;
          if(f===1)bursts=[];
          update();
        });
      }
    }
  }
  return {render};
})();
