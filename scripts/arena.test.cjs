const {test}=require('node:test');
const assert=require('node:assert/strict');
const A=require('../assets/js/arena.js');
function players(g,count=2,l=1,mode=null){
  const ps=Array.from({length:count},()=>({points:0,index:0,combo:0,q:{g,l}}));
  A.init(ps,l,mode,g);
  return ps;
}
const send=(ps,i,key,t=1)=>A.play(ps[i],key,t,true,ps,t);

test('Mirroring twice restores the source on all grids, wrong boards cost 3 s',()=>{
  for(const n of [4,6,8])for(const axis of [0,1])for(let i=0;i<n*n;i++)
    assert.equal(A.mirror(n,axis,A.mirror(n,axis,i)),i);
  const ps=players(0),p=ps[0];
  Object.assign(p.q,A.pattern(1,0));
  send(ps,0,'check,88');assert.equal(p.limit,17000);
  send(ps,0,'check,'+p.q.tiles.map(i=>A.mirror(6,p.q.axis,i)));
  assert.equal(p.points,10);assert.equal(ps[1].points,0);
});

test('All 18 shots clear their walls, with 5-degree steps on the first six',()=>{
  for(let i=0;i<18;i++){
    assert.ok(Array.from({length:i<6?19:91},(_,j)=>j*(i<6?5:1)).some(a=>A.shot(i,a,1).hit),'stage '+i);
  }
  const ps=players(1,1,0);
  Object.assign(ps[0].q,{stage:0,ammo:5});
  assert.equal(send(ps,0,'fire,31,1'),false);
  assert.equal(send(ps,0,'fire,30,1.15'),false);
  assert.ok(send(ps,0,'fire,30,1'));assert.equal(ps[0].points,25);
  assert.equal(send(ps,0,'fire,30,1'),false);
});

test('Territories can share boundaries but never interiors or bow ties',()=>{
  const a=A.polygon('rect',[[0,0],[2,3]]);
  assert.equal(A.area(a),6);
  assert.ok(!A.overlap(a,[[2,0],[2,3],[5,4]]));
  assert.ok(A.overlap(a,[[1,1],[1,3],[3,1]]));
  assert.ok(A.overlap(a,a));
  assert.equal(A.split([[0,0],[3,3],[0,3],[3,0]]).length,0);
  assert.equal(A.split([[0,0],[5,0],[1,1],[0,5]]).length,2);
});

test('Every mission has a legal solution and only the active seat can claim it',()=>{
  for(let l=0;l<3;l++){
    const ps=players(2,4,l),q=ps[0].q;
    for(let j=0;j<12&&!ps[0].done;j++){
      const a=q.example;
      assert.ok(!A.view(ps[0],ps).q.example);
      const key=a.length===3?'tri,'+a.flat():'rect,'+[...a[0],...a[2]];
      assert.equal(send(ps,(j+1)%4,key),false);
      assert.ok(send(ps,j%4,key));
    }
    assert.ok(ps.every(p=>p.done));
  }
});

test('Dice pairs, edge connectivity, turn expiry, AI and consecutive passes',()=>{
  assert.deepEqual(A.pairs(6),[[1,6],[2,3],[3,2],[6,1]]);
  assert.equal(A.connected([1,0,0,0,1,1,0,0,0],3,1),2);
  const ps=players(3,4),q=ps[0].q;
  assert.ok(send(ps,0,'roll'));assert.equal(send(ps,0,'roll'),false);
  assert.equal(send(ps,0,'put,9,9,2,2'),false);
  assert.ok(send(ps,0,'put,0,0,1,'+q.die));
  assert.equal(q.active,1);assert.equal(send(ps,0,'pass'),false);
  A.tick(ps,31000,true);assert.equal(q.active,2);
  for(const i of [2,3,0])send(ps,i,'pass',32000);
  assert.ok(ps.every(p=>p.done));
  const ai=players(3,2,2,0);
  send(ai,0,'pass');A.tick(ai,1600,false);A.tick(ai,2400,false);
  assert.ok(ai[1].points>=10);
});

test('Reaction scoring uses the host clock, 100 ms ties and one input per cue',()=>{
  const ps=players(4,4),q=ps[0].q;
  assert.equal(send(ps,0,'tap'),false);
  A.tick(ps,1900,true);
  Object.assign(q,{group:1,word:'2 + 3',icon:0});
  for(const [i,t] of [2000,2100,2101].entries())assert.ok(send(ps,i,'tap',t));
  assert.equal(send(ps,1,'tap',2400),false);
  A.tick(ps,7000,true);assert.deepEqual(ps.map(p=>p.points),[15,15,10,0]);
  A.tick(ps,9200,true);A.tick(ps,10000,true);
  Object.assign(q,{group:1,word:'2 + 3',icon:1});
  send(ps,0,'tap',11000);A.tick(ps,15100,true);
  assert.deepEqual(ps.map(p=>p.points),[10,20,15,5]);
});

test('Losing the last seconds on a wrong mirror expires that seat only',()=>{
  const ps=players(0);
  Object.assign(ps[0].q,A.pattern(1,0));
  A.play(ps[0],'check,89',18000,true,ps,18000);
  A.tick(ps,18001,true);
  assert.equal(ps[0].done,true);assert.ok(!ps[1].done);
});
