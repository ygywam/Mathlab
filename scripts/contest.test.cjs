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

// Wave 7. Load the same deterministic math used on phones and on the board.
const arcadeContext={window:{}};
vm.runInNewContext(fs.readFileSync('assets/js/arcade.js','utf8')+'\nthis.math=ArcadeMath',arcadeContext);
const math=arcadeContext.math;
function arcade(name){
  const html=fs.readFileSync('apps/games/games_'+name+'.html','utf8');
  let spec;
  vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{ArcadeMath:math,classContest:s=>spec=s});
  return spec;
}
const laser=arcade('implicit_laser'),defense=arcade('exponential_zombies');
const fort=arcade('quadratic_fortress'),fruit=arcade('fruit_drop_2048');

test('Each conic has a reachable solution from its three displayed targets',()=>{
  for(let j=0;j<300;j++){
    const index=j%5,q=laser.generate(j%3,index),p={...player(q),index};
    const [[x,k],[h,y]]=q.targets;
    const params=[[x-h,h,k],[x,y],[x,y/.75]][q.kind].map(n=>n.toFixed(2));
    assert.equal(laser.play(p,'fire,NaN,1'),false);
    assert.ok(laser.play(p,'fire,'+params));
    assert.equal(p.points,28);
    assert.equal(p.done,index===4);
  }
});

test('Forecast scores once. Growth, logarithmic reset and failure use elapsed time',()=>{
  const p=player(defense.generate(1,0));
  defense.play(p,'predict,7',0);
  assert.equal(defense.play(p,'predict,7',1),false);
  assert.equal(p.points,20);
  defense.play(p,'start',1000);
  assert.equal(defense.play(p,'start',1200),false);
  defense.play(p,'bomb',7000);
  assert.equal(p.q.base,9);
  assert.equal(p.points,30);
  assert.equal(defense.autoKey(p,8000),'check');
  defense.play(p,'check',8000);
  assert.ok(p.next);
  assert.equal(p.points,60);
  const late=player(defense.generate(1,0));
  defense.play(late,'start',0);
  defense.play(late,'bomb',6800);
  assert.equal(late.points,0);
  assert.ok(late.next);
});

test('Only active tank can buy or fire. Shot preview and damage agree',()=>{
  const ps=Array.from({length:4},()=>player({}));
  fort.init(ps,0,null);
  const t=ps[0].table;
  const shot=(i,cmd)=>fort.play(ps[i],cmd,0,true,ps,0);
  assert.equal(shot(1,'fire,-0.12,8,basic'),false);
  assert.equal(shot(0,'fire,-0.12,Infinity,mega'),false);
  assert.equal(shot(0,'fire,-0.12,8,free'),false);
  assert.equal(t.serial,0);
  const preview=math.shot(t,[-.12,8],false).at(-1);
  assert.ok(shot(0,'fire,-0.12,8,basic'));
  assert.deepEqual([...t.last.path.at(-1)],[...preview]);
  assert.ok(ps[0].points>0);
  assert.equal(t.active,1);
  assert.equal(shot(0,'fire,-0.12,8,basic'),false);
  fort.tick(ps,20000,true);
  assert.equal(t.active,2);
});

test('Fruit replay, same seed and simultaneous boards stay independent',()=>{
  const base=fruit.generate(1);
  const ps=Array.from({length:8},()=>player(structuredClone(base)));
  fruit.init(ps,1,null);
  for(const p of ps){
    assert.equal(p.q.balls.length,0);
    assert.equal(fruit.play(p,'drop,0',0,true,ps),false);
    assert.ok(fruit.play(p,'drop,120',0,true,ps));
    assert.equal(fruit.play(p,'drop,120',50,true,ps),false);
    assert.ok(fruit.play(p,'drop,120',500,true,ps));
    assert.equal(p.points,4);
    assert.equal(p.q.balls.length,1);
    assert.equal(p.q.next,ps[0].q.next);
  }
  const q=ps[0].q;
  assert.deepEqual(math.drop(q.last.from,q.last.n,q.last.x,q.height,true).balls,q.balls);
});

test('Single box accepts alternating drops and credits only the mover',()=>{
  const ps=[player(fruit.generate(0)),player(fruit.generate(0))];
  fruit.init(ps,0,2);
  const play=(i,t)=>fruit.play(ps[i],'drop,120',t,false,ps);
  assert.equal(play(1,0),false);
  assert.ok(play(0,0));
  assert.equal(play(0,600),false);
  assert.ok(play(1,600));
  assert.deepEqual(ps.map(p=>p.points),[0,4]);
});

test('Every spawn stage has integer slider bounds and accepts another drop after merging',()=>{
  const p=player(fruit.generate(1));
  fruit.init([p],1,0);
  for(let n=0;n<=2;n++){
    p.q.current=n;
    const edge=Math.ceil(math.radius(n));
    assert.ok(fruit.play(p,'drop,'+edge,600*n,false,[p]));
  }
  assert.equal(p.q.count,3);
});

test('Animated fruit replay reports the actual merge location and score without changing the result',()=>{
  const first=math.drop([],0,120,290);
  const play=math.drop(first.balls,0,120,290);
  const replay=math.drop(first.balls,0,120,290,true);
  assert.deepEqual(play.balls,replay.balls);
  assert.equal(replay.merges.length,1);
  assert.equal(replay.merges[0].x,120);
  assert.equal(replay.merges.reduce((sum,m)=>sum+2**(m.n+1),0),play.gain);
});

test('Board pieces follow the current turn without exposing the comparison early',()=>{
  const data=v=>JSON.parse(JSON.stringify(v));
  const equation=player({terms:[3,2,1,6],amount:2,steps:[]});
  seesaw.play(equation,'sub');
  assert.deepEqual(data(seesaw.view(equation).weights),[[3,0],[1,4]]);
  const detective=player(coins.generate(0));
  for(const key of ['left','coin2','right','coin4'])coins.play(detective,key);
  assert.deepEqual(data(coins.view(detective).coins),[[2],[4]]);
  const pair=player({a:{value:25,label:'1/4'},b:{value:50,label:'0.5'}});
  assert.equal(compare.view(pair).percent,null);
  pair.hint=true;
  assert.deepEqual(data(compare.view(pair).percent),[25,50]);
  const path=[1,2,4,8,16,32,64];
  assert.deepEqual(data(chain.view(player({path,cards:[]})).links),path.slice(1));
});
