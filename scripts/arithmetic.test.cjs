// Run from the project root with node --test scripts/arithmetic.test.cjs
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');

function logic(name, exports, fakeSeat) {
  const html = readFileSync('apps/games/games_' + name + '.html', 'utf8');
  const source = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  // Mounting and network interaction belong to the browser tests.
  return vm.runInNewContext(source + '\n(' + exports + ')', {
    arithmeticGame() {}, fallingGame() {}, document: { createElement: fakeSeat }
  });
}

test('All KenKen puzzles are solvable and reject duplicate entries', () => {
  const { bank, puzzleModel } = logic('kenken', '{ bank, puzzleModel }');
  assert.equal(bank.length, 30);
  for (const puzzle of bank) {
    const model = puzzleModel(puzzle);
    const solution = model.solve(model.cells.map(() => 0));
    assert.ok(solution);
    assert.ok(model.cells.every(i => !model.conflicts(solution, i)));
    solution[0] = solution[1];
    assert.ok(model.conflicts(solution, 0));
    assert.equal(model.solve(solution), null);
  }
});

test('Operator order, parentheses and integer division', () => {
  const calc = logic('operator_sniper', 'evaluateExpression');
  assert.equal(calc([2,3,4], ['+','×'], null).val, 14);
  assert.equal(calc([2,3,4], ['+','×'], 0).val, 20);
  assert.equal(calc([8,4,2], ['÷','×'], null).val, 4);
  assert.equal(calc([7,2], ['÷'], null).val, null);
  assert.equal(calc([7,2,2], ['÷','−'], 1).val, null);
});

test('Pi practice starts at the first decimal place and has 1,000 digits', () => {
  const digits = logic('pi_runner', 'digits');
  assert.match(digits, /^1415926535\d{990}$/);
});

test('Eight independent seats, late join, stale answer, reconnect and ties', () => {
  const classroom = logic('gugudan_logic', 'classroom', element);
  const elements = new Map();
  function element() {
    const children = new Map();
    return {
      classList: { add() {}, toggle() {} },
      style: { setProperty() {} },
      setAttribute() {}, replaceChildren() {}, appendChild() {}, remove() {},
      querySelector(key) {
        if (!children.has(key)) children.set(key, element());
        return children.get(key);
      }
    };
  }
  const $ = id => {
    if (!elements.has(id)) elements.set(id, element());
    return elements.get(id);
  };
  let time = 0;
  const api = { $, now: () => time, score() {}, say() {}, sync() {}, reset() {} };
  const arena = classroom(api, {});
  const roster = Object.fromEntries(Array.from({length:9}, (_,i) => ['u'+i, {nick:'학생'+i}]));
  arena.start();
  arena.onPlayers(roster);
  $('go').onclick();
  const snapshot = () => arena.remote().racers;
  const first = snapshot().u0;
  assert.equal(Object.keys(snapshot()).length, 8);
  assert.equal(snapshot().u8, undefined);
  const answer = { playerId:'u0', round:first.turn, value:first.problem.split(' × ').reduce((a,b) => a*b) };
  arena.answer(answer);
  arena.answer(answer);
  assert.equal(snapshot().u0.points, 10);
  assert.equal(snapshot().u1.points, 0);
  const {u0, ...others} = roster;
  arena.onPlayers(others);
  assert.equal(snapshot().u8, undefined);
  arena.onPlayers(roster);
  assert.equal(snapshot().u0.number, 1);
  assert.equal(snapshot().u0.points, 10);
  time = 60000;
  arena.tick();
  assert.equal(arena.remote().phase, 'done');
  assert.equal(snapshot().u0.rank, 1);
  assert.equal(snapshot().u1.rank, 2);
  assert.equal(snapshot().u7.rank, 2);
});
