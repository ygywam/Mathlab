const {test}=require('node:test');
const assert=require('node:assert/strict');
const {puzzle,play,view,center,hit}=require('../assets/js/geometry.js');
const player=q=>({q,points:0,index:0});
test('Five centers: right triangle and exterior A-bisector',()=>{
  const v=[[0,0],[3,0],[0,4]];
  [[1.5,2],[1,1],[1,4/3],[0,0],[6,6]].forEach((a,i)=>assert.deepEqual(center(v,i),a));
});
test('Generated targets are reachable and independently scored across all levels',()=>{
  for(let g=0;g<5;g++)for(let l=0;l<3;l++)for(let i=0;i<150;i++){
    const q=puzzle(g,l,i),p=player(q),other=player(structuredClone(q));
    const initial=view(other);
    assert.ok(!('answer' in initial.q));
    if(g===1){
      assert.ok(q.v.flat().concat(q.answer).every(x=>Math.abs(x)<5));
      center(q.v,q.type).forEach((x,j)=>assert.ok(Math.abs(x-q.answer[j])<1e-8));
    }
    if(g===4){
      assert.ok(q.targets.every(t=>hit(q.answer,t)));
      assert.ok(!q.ban||!hit(q.answer,q.ban));
    }
    const answer=g===2?q.answer:q.answer.map(a=>+a.toFixed(1)).join(',');
    assert.ok(play(p,'try,'+answer));
    assert.equal(q.result,'성공');
    assert.ok(p.points>0);
    assert.equal(play(p,'try,'+answer),false);
    assert.deepEqual(view(other),initial);
  }
});
test('No repeat hint costs, invalid coordinates or free answer submissions',()=>{
  for(let g=0;g<5;g++){
    const p=player(puzzle(g,0,0));
    for(const key of ['next','try,NaN,1','try,,','try,1,Infinity','try,70,-5','try,1,2,3,4'])
      assert.equal(play(p,key),false);
    assert.equal(play(p,'hint'),g<3);
    assert.equal(play(p,'hint'),false);
    assert.equal(p.q.tries,0);
  }
});
test('Distances, x reflection, and limited attempts',()=>{
  const p=player({...puzzle(3,2,0),answer:[-2,3]});
  assert.equal(view(p).q.clue,'x축 대칭점 (-2, -3)');
  for(let j=0;j<5;j++)play(p,'try,1,-1');
  assert.equal(p.q.history[0],'(1, -1) → 5.00');
  assert.equal(p.q.result,'풀이 확인');
  assert.equal(p.points,0);
});
test('Shots respect tolerance and cannot recapture stars',()=>{
  const p=player({...puzzle(4,2,0),targets:[[2,0],[-2,0]],ban:[0,1]});
  assert.equal(hit([0,0,2],[2.34,0]),true);
  assert.equal(hit([0,0,2],[2.36,0]),false);
  play(p,'try,1,0,1');
  play(p,'try,1,0,1');
  assert.equal(p.points,10);
  play(p,'try,0,0,1');
  assert.equal(p.points,0);
});
test('Time bonus is for solo completion only, not the QR race',()=>{
  for(const room of [true,false]){
    const p=player(puzzle(0,2,9));
    p.index=9;
    play(p,'hint');
    play(p,'try,'+p.q.answer.join(','));
    assert.equal(p.points,48);
    play(p,'next',0,room,[],120000);
    assert.equal(p.points,room?48:108);
    assert.ok(p.done);
  }
});
