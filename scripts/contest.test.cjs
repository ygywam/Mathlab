// node --test scripts/contest.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');

function rules(name) {
  const source=fs.readFileSync('apps/games/games_'+name+'.html','utf8');
  let spec;
  vm.runInNewContext(source.match(/<script>([\s\S]*?)<\/script>/)[1],{classContest:s=>spec=s});
  return spec;
}
const cash=rules('change_tycoon');
const pizza=rules('fraction_pizza_tycoon');
const chain=rules('factor_multiple_chain');
const numbers=rules('numcount_logic');
function player(q) {
  return {q,points:0,index:0,life:3,combo:0,deadline:60000,since:0};
}

test('Stockout, minimum change, correction and timeout',()=>{
  const p=player({paid:5000,price:3350,out:500,tray:[]});
  const play=key=>cash.play(p,key,6000,false);
  assert.equal(play('500'),false);
  play('1000');play('remove1000');assert.equal(p.q.tray.length,0);
  play('timeout');assert.equal(p.life,2);
  play('1000');
  for(let i=0;i<6;i++) play('100');
  play('50');play('확인');
  assert.equal(p.points,15);
  assert.equal(p.next,true);
});

test('Equivalent fractions are exact and a race never earns extra time',()=>{
  for (const race of [false,true]) {
    const p=player({n:3,d:4,size:8,selected:[]});
    for(let i=0;i<6;i++) pizza.play(p,'slice'+i,1000,race);
    pizza.play(p,'확인',1200,race);
    assert.equal(p.points,130);
    assert.equal(p.deadline,race?60000:63000);
  }
});

test('Chain rejects reused cards, validates both directions and scores no-move states',()=>{
  const p=player({path:[12],cards:[3,6,7]});
  const play=key=>chain.play(p,key,0,false);
  play('3');
  assert.equal(p.points,110);
  assert.equal(play('3'),false);
  play('7');assert.equal(p.points,90);
  play('6');assert.equal(p.life,2);assert.ok(p.next);
});

test('Countdown supports undo and rejects non-integer divisions',()=>{
  const p=player({target:160,cards:[25,50,7,5,2,1],history:[],chosen:-1,op:''});
  for(const key of ['card0','÷','card2']) numbers.play(p,key);
  assert.equal(p.q.cards.length,6);
  for(const key of ['+','card2','지우기']) numbers.play(p,key);
  assert.equal(p.q.cards.length,6);
  for(const key of ['card0','+','card2','card4','×','card1','확인']) numbers.play(p,key);
  assert.equal(p.points,100);
});

test('Generated boards are playable at every level',()=>{
  for(let i=0;i<300;i++) {
    const q=numbers.generate();
    const [a,b,...small]=q.cards;
    assert.ok(q.target>=100 && q.target<=999);
    assert.ok(small.some((x,j)=>small.some((y,k)=>j!==k &&
      ((a+x)*y+b===q.target || (b+x)*y+a===q.target))));
    const level=i%3;
    const pie=pizza.generate(level);
    assert.equal(pie.n*pie.size%pie.d,0);
    const {cards,path:[first]}=chain.generate(level);
    assert.equal(new Set([first,...cards]).size,[13,19,25][level]);
    assert.ok(cards.some(c=>c%first===0 || first%c===0));
  }
});

const hunter=rules('prime_factorization_hunter');
const seesaw=rules('equation_seesaw');
const coins=rules('fake_coin_detective');
const compare=rules('comparison_scale_battle');

test('Splitting preserves the target product and only primes remain',()=>{
  for (let i=0;i<100;i++) {
    const p=player(hunter.generate(i%2));
    const extra=p.q.orbs.find(o=>o.extra);
    hunter.play(p,'cut'+extra.id);
    assert.equal(p.life,2);
    while(!p.q.solved) {
      const orb=hunter.view(p).orbs.find(o=>!o.prime);
      assert.ok(orb);
      assert.ok(hunter.play(p,orb.key));
      assert.equal(hunter.play(p,orb.key),false);
      const factors=p.q.orbs.filter(o=>!o.extra);
      assert.equal(factors.reduce((n,o)=>n*o.value,1),p.q.n);
      assert.equal(p.points,10*(factors.length-1));
    }
    for(const {value} of p.q.orbs) {
      for(let d=2;d*d<=value;d++) assert.notEqual(value%d,0);
    }
  }
});

test('Equal operations preserve the solution, including negatives on either side',()=>{
  for(let i=0;i<300;i++) {
    const p=player(seesaw.generate(i%3));
    const solution=()=>{const [a,b,c,d]=p.q.terms;return (d-b)/(a-c);};
    const x=solution();
    assert.ok(Number.isInteger(x));
    const [a,b,c,d]=p.q.terms;
    const constant=a>c?b:d;
    function apply(n,op) {
      assert.ok(seesaw.play(p,String(n)));
      assert.ok(seesaw.play(p,op));
      assert.equal(solution(),x);
    }
    if (Math.min(a,c)) apply(Math.min(a,c),'subX');
    apply(Math.abs(constant),constant<0?'add':'sub');
    if (Math.abs(a-c)>1) apply(Math.abs(a-c),'divide');
    assert.ok(p.q.solved);
    assert.equal(p.points,25-p.q.steps.length);
  }
  const p=player({terms:[3,2,1,6],amount:2,steps:[]});
  seesaw.play(p,'divide');
  assert.deepEqual(p.q.terms,[3,2,1,6]);
  seesaw.play(p,'sub');
  seesaw.play(p,'undo');
  assert.deepEqual(p.q.terms,[3,2,1,6]);
});

test('All 72 fake coin cases are distinguishable within their target weighings',()=>{
  // Each column is a weighing. −1 and 1 indicate the two pans, 0 is off the scale.
  const eight=[[1,0,0],[-1,1,0],[0,1,0],[1,1,0],[-1,-1,1],[0,-1,1],[1,0,-1],[-1,-1,-1]];
  const twelve=[[1,0,0],[-1,1,0],[0,1,0],[1,1,0],[-1,-1,1],[0,-1,1],[1,-1,1],[1,0,-1],[0,0,-1],[-1,0,-1],[-1,1,1],[0,-1,-1]];
  const sixteen=[...twelve.map(row=>[...row,0]),[1,0,0,1],[-1,0,0,1],[0,1,0,-1],[0,-1,0,-1]];
  [eight,twelve,sixteen].forEach((plan,level)=>{
    for(let n=1;n<=plan.length;n++) for(const sign of [-1,1]) {
      const p=player(coins.generate(level));
      p.q.secret=n*sign;
      const act=k=>assert.ok(coins.play(p,k));
      for(let j=0;j<plan[0].length;j++) {
        act('clear');
        for(const side of [-1,1]) {
          act(side<0?'left':'right');
          plan.forEach((row,i)=>{if(row[j]===side) act('coin'+(i+1));});
        }
        act('weigh');
        assert.equal(p.q.log.length,j+1);
        assert.ok(p.q.possible.includes(p.q.secret));
      }
      assert.equal(p.q.possible.length,1);
      act('guess');act('coin'+n);act(sign===1?'heavy':'light');
      assert.equal(p.points,150);
    }
  });
});

test('Inequalities and exact equivalences tilt the beam in the correct direction',()=>{
  const p=player({a:{value:25,label:'1/4'},b:{value:25,label:'25%'}});
  assert.equal(compare.view(p).balance[2],0);
  for(const [value,key,dir] of [[25,'equal',0],[20,'left',-1],[50,'right',1]]) {
    p.q={a:{value:25,label:'1/4'},b:{value,label:value+'%'}};
    compare.play(p,key);
    assert.ok(p.q.correct);
    assert.equal(compare.view(p).balance[2],dir);
    assert.equal(compare.play(p,key),false);
  }
  assert.equal(p.points,39);
});

const runner=rules('absolute_value_runner'),trip=rules('zero_trip');
const breaker=rules('factor_breaker'),ten=rules('make_10'),sieve=rules('eratosthenes_sieve');

test('Both landing points work at every distance level',()=>{
  for(let index=0;index<10;index++) {
    const q=runner.generate(0,index);
    for(const sign of [-1,1]) {
      const p={...player({...q}),index};
      assert.equal(runner.play(p,'at'+(q.range+1)),false);
      assert.ok(runner.play(p,'at'+(q.center+sign*q.dist)));
      runner.play(p,'확인',6000);
      assert.ok(p.points>0);
      assert.equal(p.done,index===9);
    }
  }
});

test('Every integer maze has a playable shortest zero-sum route',()=>{
  for(let i=0;i<300;i++) {
    const q=trip.generate(i%3),p=player(q);
    assert.equal(q.route.length,2*q.size-1);
    assert.equal(trip.play(p,'cell2'),false);
    trip.play(p,'hint');
    assert.ok(q.mark>0);
    for(const j of q.route.slice(1)) assert.ok(trip.play(p,'cell'+j));
    assert.equal(q.sum,0);
    assert.ok(p.next && p.points>0);
  }
});

test('Exactly one factorization matches at three points, misses speed up the fall',()=>{
  for(let i=0;i<300;i++) {
    const q=breaker.generate(i%3,i%21),p=player(q);
    const at=([m,a,b],x)=>(m*x+a)*(x+b);
    const matches=q.options.map(pair=>[0,1,2].every(x=>at(pair,x)===at(q.answer,x)));
    assert.equal(matches.filter(Boolean).length,1);
    const miss=String(matches.indexOf(false)+1),duration=q.duration;
    breaker.play(p,miss,500);
    assert.ok(q.duration<duration);
    assert.equal(breaker.play(p,miss,600),false);
    breaker.play(p,String(matches.indexOf(true)+1),800);
    assert.ok(p.next && p.points>0);
  }
  const p=player(breaker.generate(1,0));
  breaker.play(p,'timeout');
  assert.equal(p.life,2);
});

test('Make 10 removes disjoint pairs and replays the same spawn sequence',()=>{
  const q=ten.generate(0);
  q.board=[1,9,2,8,...Array(12).fill(0)];
  const a=player(q),b=player(structuredClone(q));
  for(const p of [a,b]) {
    ten.play(p,'left');
    assert.equal(p.points,35);
    assert.equal(p.q.board.filter(Boolean).length,1);
  }
  assert.deepEqual([...a.q.board],[...b.q.board]);
});

test('Both sieves require crossing out 49 and leave exactly the primes',()=>{
  for(const level of [0,1,2]) {
    const q=sieve.generate(level),p=player(q);
    for(const base of [1,2,3,5,7]) {
      sieve.play(p,'확인');
      assert.ok(!p.done);
      for(let n=base*base;n<=(base===1?1:q.limit);n+=base)
        if(!q.gone[n]) assert.ok(sieve.play(p,'n'+n));
      sieve.play(p,'확인');
    }
    assert.ok(p.done && q.gone[49]);
    assert.equal(q.limit-q.removed,level?25:15);
    for(let n=2;n<=q.limit;n++){
      let composite=false;
      for(let d=2;d*d<=n;d++) if(n%d===0) composite=true;
      assert.equal(q.gone[n],composite);
    }
  }
});
