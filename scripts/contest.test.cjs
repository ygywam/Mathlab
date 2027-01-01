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
