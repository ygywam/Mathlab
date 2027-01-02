// Shared solo and phone controls. Remote data is only inserted as text.
window.ContestView = (() => {
  function el(tag, style, text) {
    const node=document.createElement(tag);
    node.className=style;
    if (text!==undefined) node.textContent=text;
    return node;
  }

  function pizza(count,selected) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','-103 -103 206 206');
    const defs=document.createElementNS(svg.namespaceURI,'defs');
    for(const [id,colors] of [['baked',['#fff0a2','#ffcb66','#ec6e22','#ffbf62','#bb541a']],['cheese',['#fff065','#ffb315','#de431f','#ff9339','#ad4116']]]){
      const grad=document.createElementNS(svg.namespaceURI,'radialGradient');
      grad.id=id;grad.setAttribute('gradientUnits','userSpaceOnUse');
      grad.setAttribute('cx','0');grad.setAttribute('cy','0');grad.setAttribute('r','100');
      colors.forEach((color,j)=>{
        const stop=document.createElementNS(svg.namespaceURI,'stop');
        stop.setAttribute('offset',[0,.82,.88,.94,1][j]);stop.setAttribute('stop-color',color);
        grad.append(stop);
      });
      defs.append(grad);
    }
    svg.append(defs);
    const point=(i,r)=>[Math.sin(i*2*Math.PI/count)*r,-Math.cos(i*2*Math.PI/count)*r].join(' ');
    for(let i=0;i<count;i++) {
      const part=document.createElementNS(svg.namespaceURI,'path');
      part.setAttribute('d','M0 0 L'+point(i,100)+' A100 100 0 0 1 '+point(i+1,100)+' Z');
      part.dataset.key='slice'+i;
      part.setAttribute('role','button');
      part.setAttribute('tabindex','0');
      part.setAttribute('aria-label',(i+1)+'번째 조각');
      part.setAttribute('aria-pressed',selected.includes(i));
      part.addEventListener('keydown',e=>{
        if (e.key==='Enter' || e.key===' ') {e.preventDefault();part.dispatchEvent(new MouseEvent('click',{bubbles:true}));}
      });
      svg.appendChild(part);
      if(selected.includes(i))part.style.filter='drop-shadow(0 2px 1px #85380a)';
      for(const [a,r,size] of [[.46,62,8],[.46,61,6.8],[.7,75,4],[.3,41,4.4],[.28,72,3.2],[.64,47,2.7]]) {
        const topping=document.createElementNS(svg.namespaceURI,'circle');
        const [x,y]=point(i+a,r).split(' ');
        topping.setAttribute('cx',x);
        topping.setAttribute('cy',y);
        topping.setAttribute('r',size);
        topping.setAttribute('fill',size===8?'#a73915':size===6.8?'#ec5430':size===4?'#448834':size===3.2?'#47342b':'#fff3ae');
        svg.appendChild(topping);
      }
    }
    return svg;
  }

  function balance(v) {
    const [left,right,dir]=v.balance;
    const stand=el('div','balance');
    stand.setAttribute('aria-hidden','true');
    const beam=el('div','beam');
    beam.append(el('div','pan',left),el('div','pan',right));
    [...beam.children].forEach((pan,i)=>{
      const cargo=el('div','cargo');
      if(v.coins){
        for(const number of v.coins[i])cargo.append(el('i','coinToken',number));
      }else if(v.weights){
        const [a,b]=v.weights[i];
        if(a)cargo.append(el('i','weightX',a===1?'x':a===-1?'−x':a+'x'));
        if(b||!a)cargo.append(el('i','weightN',b>0&&a?'+'+b:b));
      }else if(v.percent){
        const amount=el('i','liquid',v.percent[i]+'%');
        amount.style.setProperty('--amount',v.percent[i]+'%');
        cargo.append(amount);
      }
      if(cargo.childElementCount)pan.append(cargo);
    });
    stand.append(beam,el('i','pivot'));
    stand.classList.add(dir<0?'lowerLeft':dir>0?'lowerRight':'level');
    return stand;
  }

  function arena(items,done,finished) {
    const box=el('div','orbField');
    const count=items.length;
    items.forEach((item,i)=>{
      const b=el('button',item.prime?'primeOrb':'splitOrb',item.value);
      b.type='button';
      b.dataset.key=item.key;
      b.setAttribute('aria-label',item.value+(item.prime?' 소수':' 합성수'));
      b.disabled=done || finished;
      const columns=count<=3?count:Math.ceil(count/2);
      const inRow=i<columns?columns:count-columns;
      b.style.left=((i%columns+0.5)*100/inRow)+'%';
      b.style.top=(count<=3?50:i<columns?28:72)+'%';
      b.style.animationDelay=(-i*0.73)+'s';
      box.append(b);
    });
    // A swipe can start anywhere on the playfield. Use the entire segment
    // between events so fast strokes still intersect the moving target.
    let origin;
    box.onpointerdown=e=>{
      if (!e.isPrimary && e.pointerType!=='touch') return;
      origin=[e.clientX,e.clientY];
    };
    box.onpointermove=e=>{
      if (!origin || !e.buttons) return;
      const [x,y]=origin,dx=e.clientX-x,dy=e.clientY-y,len=dx*dx+dy*dy;
      if (len<100) return;
      origin=[e.clientX,e.clientY];
      for (const b of box.children) {
        const r=b.getBoundingClientRect();
        const cx=r.left+r.width/2-x,cy=r.top+r.height/2-y;
        const t=Math.min(1,Math.max(0,(cx*dx+cy*dy)/len));
        if (Math.hypot(cx-t*dx,cy-t*dy)<=r.width/2) {
          origin=null;
          b.click();
          break;
        }
      }
    };
    box.onpointerup=box.onpointercancel=()=>{origin=null;};
    return box;
  }

  function numberLine(axis) {
    const line=el('div','numberLine');
    const {range,center,selected}=axis;
    const step=range<=6?1:range<=12?2:5;
    for(let x=-range;x<=range;x++) {
      const tick=el('button','tick');
      tick.type='button';
      tick.dataset.key='at'+x;
      tick.setAttribute('aria-label','좌표 '+x);
      tick.style.left=((x+range)/(2*range)*100)+'%';
      tick.style.width=100/(2*range)+'%';
      if (x%step===0) tick.append(el('span','tickLabel',x));
      if (x===center) tick.classList.add('origin');
      if (x===selected) tick.append(el('span','marker',x));
      line.append(tick);
    }
    return line;
  }

  function grid(v,done) {
    const panel=el('div','mathGrid '+v.kind);
    panel.style.setProperty('--cols',v.n);
    for(const [key,text,state] of v.items) {
      const node=el(key?'button':'span',state,text);
      if(key) {
        node.type='button';
        node.dataset.key=key;
        node.disabled=done || ['here','used','gone'].includes(state);
      }
      panel.appendChild(node);
    }
    if(v.kind==='tenGrid' && !done) {
      let start;
      panel.onpointerdown=e=>{
        start=[e.clientX,e.clientY];
        panel.setPointerCapture(e.pointerId);
      };
      panel.onpointerup=e=>{
        if(!start) return;
        const dx=e.clientX-start[0], dy=e.clientY-start[1];
        start=null;
        if(Math.max(Math.abs(dx),Math.abs(dy))<22) return;
        const dir=Math.abs(dx)>Math.abs(dy)?(dx>0?'right':'left'):(dy>0?'down':'up');
        panel.parentElement.querySelector('[data-key="'+dir+'"]').click();
      };
      panel.onpointercancel=()=>{start=null;};
    }
    return panel;
  }

  function sieve(v) {
    const removed=new Set(v.removed);
    const items=Array.from({length:Math.min(v.limit,100)},(_,i)=>{
      const n=i+1;
      return ['n'+n,n,removed.has(n)?'gone':v.mark===n?'suggest':v.done?'kept':v.base===n && n!==1?'base':''];
    });
    return {kind:'sieveGrid',n:10,items};
  }
  function render(root,v,done=false) {
    if(v.atlas)return Atlas.render(root,v,done);
    if(v.arena)return Arena.render(root,v,done);
    if(v.geo)return Geometry.render(root,v,done);
    if(v.arcade && window.ArcadeView)return ArcadeView.render(root,v,done);
    const box=el('div','desk');
    const board=el('div','task');
    board.append(el('span','question',v.label),el('strong','focus',v.focus));
    if(v.links){
      const row=el('div','linkedNumbers');
      for(const n of v.links)row.append(el('b','',n));
      board.append(row);
    }
    if (v.axis) board.appendChild(numberLine(v.axis));
    if (v.fall) {
      const track=el('div','dropTrack');
      const block=board.querySelector('.focus');
      track.appendChild(block);
      board.appendChild(track);
      block.style.setProperty('--from',Math.min(1,v.fall.progress)*100+'%');
      block.style.animationDuration=Math.max(0,v.fall.duration)+'ms';
      if(done) block.style.animationPlayState='paused';
    }
    if (v.balance) board.appendChild(balance(v));
    if (v.slices) board.appendChild(pizza(v.slices,v.selected));
    board.append(el('div','detail',v.detail));
    const controls=el('div','controls');
    if(v.grid || v.sieve) controls.appendChild(grid(v.grid || sieve(v.sieve),done));
    if (v.orbs) controls.appendChild(arena(v.orbs,done,v.groups.length>0));
    if (v.slices) {
      const comparison=el('div','compare');
      for (const [name,n,d] of [['주문',v.n,v.d],['선택',v.selected.length,v.slices]]) {
        const row=el('div','pieceRow');
        row.appendChild(el('span','',name+' '+n+'/'+d));
        const strip=el('div','portions');
        for(let i=0;i<Math.min(d,16);i++) strip.appendChild(el('i',i<n?'filled':''));
        row.appendChild(strip);
        comparison.appendChild(row);
      }
      controls.appendChild(comparison);
    }
    for (const [kind,items] of v.groups) {
      const group=el('div','strip '+kind);
      for(const [key,label,state] of items) {
        const b=el('button','',label);
        b.type='button';
        b.dataset.key=key;
        if (state==='selected') b.setAttribute('aria-pressed','true');
        if (state==='main') b.classList.add('primary');
        b.disabled=done || state==='off';
        group.appendChild(b);
      }
      controls.appendChild(group);
    }
    box.append(board,controls);
    root.replaceChildren(box);
  }
  return {render};
})();
