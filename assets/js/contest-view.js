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
      for(const [a,r,size] of [[0.45,62,7],[0.67,79,4],[0.3,43,4]]) {
        const topping=document.createElementNS(svg.namespaceURI,'circle');
        const [x,y]=point(i+a,r).split(' ');
        topping.setAttribute('cx',x);
        topping.setAttribute('cy',y);
        topping.setAttribute('r',size);
        topping.setAttribute('fill',selected.includes(i)?'#b74420':'#e6c9a2');
        svg.appendChild(topping);
      }
    }
    return svg;
  }

  function render(root,v,done=false) {
    const box=el('div','desk');
    const board=el('div','task');
    board.append(el('span','question',v.label),el('strong','focus',v.focus));
    if (v.slices) board.appendChild(pizza(v.slices,v.selected));
    board.append(el('div','detail',v.detail));
    const controls=el('div','controls');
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
