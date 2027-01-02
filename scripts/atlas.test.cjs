const test=require('node:test');
const assert=require('node:assert/strict');
const A=require('../assets/js/atlas.js');
const player=q=>({q,index:0,combo:0,points:0,deadline:60000});
const submit=(p,key,room=false)=>A.play(p,key,10000,room,[p],10000);
test('All matrix stages have attainable inverses and reject invalid submissions',()=>{
  for(let l=0;l<3;l++)for(let i=0;i<120;i++){
    const q=A.generate(0,l,i%6),p=player(q);
    assert.equal(submit(p,'check,1,2,3,NaN'),false);
    assert.equal(submit(p,'check,1,0,0,4'),false);
    const a=A.inverse(q.m);
    assert.equal(A.err(q.m,a),0);
    assert.ok(submit(p,'check,'+a));
    assert.equal(q.result,'성공');
    assert.equal(submit(p,'check,'+a),false);
  }
});
test('Limits: rational tail, k=1 constant, alternating terms and quadratic growth',()=>{
  assert.equal(A.limit(0,[3,5,2,-2]),1.5);
  assert.equal(A.limit(1,[3,1.5,1]),4.5);
  assert.equal(A.limit(1,[2,2,-1]),null);
  assert.equal(A.limit(1,[2,2,-.9]),2);
  assert.equal(A.limit(2,[2,1,1]),null);
  for(let l=0;l<3;l++)for(let i=0;i<100;i++){
    const q=A.generate(1,l,i%5),p=player(q),[a,b]=q.target;
    const command=['fire,'+[a,0,b,1],'fire,'+[a/b,1,.5],'diverge'][q.type];
    assert.ok(submit(p,command));
    assert.equal(q.result,'성공');
    assert.equal(p.points,q.type===2?5:50);
  }
});
test('A sequence must be nonconstant and adjacent with no tile reused',()=>{
  assert.ok(A.series([8,4,2,1]));assert.ok(A.series([11,8,5,2]));
  assert.ok(!A.series([1,1,1]));assert.ok(!A.series([2,4,7]));
  assert.ok(!A.validPath([0,1,0]));assert.ok(!A.validPath([5,6,7]));
  assert.ok(A.validPath([0,7,14]));
});
test('Equal QR moves refill identically, preserve other boards and keep a common timer',()=>{
  const q=A.generate(2,1,0),a=player(structuredClone(q)),b=player(structuredClone(q));
  for(let i=0;i<100;i++){
    const path=A.hintPath(a.q.cells),before=b.q.cells.slice();
    assert.ok(submit(a,'pop,'+path,true));
    assert.deepEqual(before,b.q.cells);
    assert.ok(submit(b,'pop,'+path,true));
    assert.deepEqual(a.q.cells,b.q.cells);
    assert.equal(a.deadline,60000);
  }
  assert.ok(a.points>=16000);
});
test('Gravity preserves column order and fever adds time only in timed solo play',()=>{
  const q=A.generate(2,1,0),p=player(q);
  q.cells.splice(0,5,1,2,3,4,5);const rest=q.cells.slice(6);
  submit(p,'pop,0,1,2,3,4');
  assert.equal(p.points,760);assert.equal(p.deadline,65000);assert.deepEqual(q.cells.slice(6),rest);
  q.cells.splice(0,3,3,3,3);submit(p,'pop,0,1,2');
  assert.equal(p.deadline,62000);assert.equal(p.combo,0);
});
test('All complex mazes can be completed within limits, including rotations',()=>{
  assert.deepEqual(A.move([2,1],'ccw'),[-1,2]);
  assert.deepEqual(A.move([2,1],'cw'),[1,-2]);
  for(let l=0;l<3;l++)for(let i=0;i<100;i++){
    const q=A.generate(3,l,0),p=player(q),steps=A.route(q);
    assert.equal(steps.length,q.min);
    assert.ok(!q.cap||steps.length<=q.cap);
    assert.equal(submit(p,'other'),false);
    for(const k of steps)assert.ok(submit(p,k));
    assert.equal(q.result,'성공');
    assert.equal(q.trail.length,steps.length+1);
    assert.ok(q.trail.every(z=>A.allowed(q,z)));
  }
});
test('Hints apply once, challenge expiry advances solo only',()=>{
  const q=A.generate(0,2,0),p=player(q);
  assert.ok(submit(p,'hint,1,0,0,1'));
  assert.ok(!submit(p,'hint,1,0,0,1'));
  assert.equal(submit(p,'timeout',true),false);
  assert.ok(submit(p,'timeout'));
  assert.ok(p.next);
});
