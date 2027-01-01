// Shared controls for classroom arithmetic games inside the isolated runner.
function arithmeticGame(config, create) {
  let cleanup;
  MathLabGames.register({
    id: config.id,
    destroy() { cleanup?.(); },
    mount(root) {
      cleanup?.();
      root.innerHTML = `<article class="lab" data-game="${config.id}" style="--ink:${config.color}">
        <nav><div id="modes"></div><button id="rules">수학 원리</button></nav>
        <div id="field"></div>
        <div class="foot"><output id="message"></output><button id="restart">새 게임</button></div>
        <dialog><form method="dialog"><button aria-label="닫기">✕</button></form>
          <h2>${config.topic}</h2><div id="formula"></div><p>${config.help}</p></dialog>
      </article>`;
      const $ = id => root.querySelector('#' + id);
      const dialog = root.querySelector('dialog');
      const actions = new AbortController();
      let playersReady = false, ended = false, round = 0, elapsed = 0, last = performance.now(), frame;
      function say(message) { $('message').textContent = message; }
      function score(value) { window.setRunnerScore(value, {appId: config.id}); }
      function finish(value, message) {
        if (ended) return;
        ended = true;
        if ($('settle')) $('settle').disabled = true;
        say(message);
        score(value);
        sync();
        if (value > 0) window.showRankingModal(config.id, value, {title: config.title + ' · 명예의 전당'});
      }
      function keys(list) {
        return list.map(v => `<button data-key="${v}">${v}</button>`).join('');
      }
      function state() {
        return { ...(playersReady ? game.remote() : {options:[]}), round, ...(ended ? {prompt:'게임 종료', options:[]} : {}) };
      }
      function sync() { round++; MathLabRemote.pushState(state(), true); }
      function paused() {
        return dialog.open || document.hidden ||
          parent.document.querySelector('.sg-overlay, #ml-ranking-modal-overlay, #ml-qr-modal-overlay');
      }
      function input(key, player = 0) {
        if (!ended && !paused()) game.input(key, player);
      }
      function reset() {
        ended = false;
        elapsed = 0;
        last = performance.now();
        score(0);
        game.start();
        playersReady = true;
        sync();
      }
      const game = create({ $, keys, reset, say, score, finish, sync, now: () => elapsed });
      $('rules').onclick = () => dialog.showModal();
      $('formula').textContent = config.fallback;
      if (window.katex) katex.render(config.tex, $('formula'), {throwOnError:false});
      if(config.quiz){
        const section=document.createElement('section');
        section.className='practice';
        for(const [question,explanation] of config.quiz){
          const item=document.createElement('details'),summary=document.createElement('summary');
          summary.textContent=question;
          item.append(summary,explanation);section.append(item);
        }
        dialog.append(section);
      }
      $('restart').onclick = reset;
      root.onclick = e => {
        const btn = e.target.closest('[data-key]');
        if (btn) input(btn.dataset.key, Number(btn.closest('[data-player]')?.dataset.player || 0));
      };
      window.addEventListener('keydown', e => {
        if(e.target.matches('input,select,textarea'))return;
        if (paused() || e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
        if (e.key === 'Enter' && e.target.matches('button:focus-visible')) return;
        if(config.keyControl?.(e,$('play'))) { e.preventDefault();return; }
        const key = ({Enter:'확인',Backspace:'지우기',Delete:'지우기','*':'×','/':'÷','-':'−'})[e.key] || e.key;
        if (config.arrows && ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key)) {
          e.preventDefault();
          input(key.slice(5).toLowerCase());
          return;
        }
        if (/^[0-9+×÷−]$/.test(key) || ['지우기','확인'].includes(key)) {
          e.preventDefault();
          input(key);
        }
      }, {signal:actions.signal});
      config.register({
        appId:config.id, title:config.title, slots:config.dual ? ['p1','p2'] : ['crowd'],
        controller:config.kind ? {type:'contest'} : config.classroom ? {type:'keypad',allowNeg:false} : {type:'choice',cols:3},
        getState:state,
        onPlayers:game.onPlayers,
        onAction(a) {
          if (game.answer) {
            if (a.type==='answer' && !paused()) game.answer(a);
            return;
          }
          if (a.type !== 'choice' || a.round !== round || !state().options.includes(String(a.value))) return;
          input(String(a.value), config.dual && a.slot === 'p2' ? 1 : 0);
        }
      });
      reset();
      document.addEventListener('visibilitychange', () => {
        last = performance.now();
      }, {signal:actions.signal});
      function tick(t) {
        const dt = Math.max(0,t-last);
        last = t;
        if (!ended && !paused()) {
          elapsed += dt;
          game.tick?.(Math.min(120,dt));
        }
        frame = requestAnimationFrame(tick);
      }
      frame = requestAnimationFrame(tick);
      cleanup = () => { actions.abort(); cancelAnimationFrame(frame); root.onclick = null; };
    }
  });
}
// Falling targets use the same clock on both sides of a classroom duel.
function fallingGame(config, multiply) {
  function create({$,keys,reset,say,score,finish,sync}) {
    let count = 1, advanced = false, players, batch, wait;
    const digits = [...'123456789','지우기','0','확인'];
    const rand = n => Math.floor(Math.random()*n);
    function factor(n) {
      for (let i=2; i*i<=n; i++) if (n%i===0) return i;
      return 0;
    }
    function start() {
      batch = 0;
      wait = 0;
      $('modes').innerHTML = (multiply ? ['2~9단','11~19단'] : ['1인','2인 대결'])
        .map((v,i)=>`<button aria-pressed="${multiply ? advanced===(i===1) : count===i+1}">${v}</button>`).join('');
      [...$('modes').children].forEach((btn,i)=>btn.onclick=()=>{
        if (btn.ariaPressed==='true') return;
        if (multiply) advanced=i===1; else count=i+1;
        reset();
      });
      $('field').innerHTML = Array.from({length:count},(_,i)=>`
        <section class="panel" data-player="${i}">
          <div class="stats"></div>
          <div class="stage lane"></div>
          ${multiply ? '<div class="answer"></div><div class="pad">'+keys(digits)+'</div>' : ''}
        </section>`).join('');
      if (multiply) {
        let settle = $('settle');
        if (!settle) {
          settle = document.createElement('button');
          settle.id = 'settle';
          settle.textContent = '정산';
          $('rules').before(settle);
        }
        settle.disabled = false;
        settle.onclick = () => {
          const points = players.map(p=>p.points);
          if (!Math.max(...points)) return say('먼저 곱셈 블록을 하나 맞혀 보세요.');
          finish(Math.max(...points),'정산 · '+points.join(' 대 ')+'점');
        };
      }
      players = [...$('field').children].map(el=>({el,life:multiply?5:3,points:0,text:'',targets:[]}));
      say(multiply?'곱을 입력하고 확인을 누르세요.':'소수만 누르세요. 합성수는 통과시키세요.');
      draw();
      spawn();
      if (!multiply) {
        spawn();
        spawn();
        players.forEach(p=>p.targets.forEach((t,i)=>t.y=(2-i)*0.14));
        wait = 3750;
      }
    }
    function draw() {
      players.forEach((p,i)=>{
        p.el.firstElementChild.innerHTML = `<span>${count===2?'P'+(i+1)+' · ':''}${p.points}점</span><span class="hearts">${'♥'.repeat(p.life)}</span>`;
        if (multiply) p.el.querySelector('.answer').textContent = p.text || '곱은?';
      });
      score(Math.max(...players.map(p=>p.points)));
    }
    function spawn() {
      const a = advanced ? 11+rand(9) : 2+rand(8), b = 1+rand(9);
      let n;
      do n=10+rand(90); while (!multiply && (players.some(p=>p.targets.some(t=>t.n===n)) || (batch%3===0 && factor(n))));
      const lane = batch++%3;
      players.forEach(p=>{
        const el = document.createElement(multiply?'span':'button');
        el.textContent = multiply ? a+' × '+b : n;
        if (!multiply) el.dataset.key = n;
        el.style.left = (lane*33.33+16.66)+'%';
        p.el.querySelector('.lane').append(el);
        p.targets.push({el,n:multiply?a*b:n,y:0});
      });
      wait = multiply ? 3500 : 1750;
    }
    function remove(p,t) {
      t.el.remove();
      p.targets.splice(p.targets.indexOf(t),1);
    }
    function update() {
      draw();
      if (!multiply) sync();
      if (players.some(p=>!p.life)) {
        const points = players.map(p=>p.points);
        const winner = players.findIndex(p=>p.life>0);
        const label = count===1?'종료':winner<0?'무승부':'P'+(winner+1)+' 승리';
        finish(Math.max(...points),label+' · '+points.join(' 대 ')+'점');
        return true;
      }
    }
    function input(k,i) {
      const p = players[i];
      if (!p) return;
      if (multiply) {
        if (/^\d$/.test(k)) p.text=(p.text+k).slice(0,3);
        else if (k==='지우기') p.text=p.text.slice(0,-1);
        else if (k==='확인' && p.text) {
          const t = p.targets.find(t=>t.n===Number(p.text));
          say(t ? t.el.textContent+' = '+t.n+' · +10점' : '화면에 있는 식의 곱을 다시 계산해 보세요.');
          if (t) { remove(p,t); p.points+=10; }
          p.text='';
        }
      } else {
        const t = p.targets.find(t=>t.n===Number(k));
        if (!t) return;
        const d = factor(t.n);
        if (d) { p.life--; say(t.n+' = '+d+' × '+t.n/d+' · 합성수예요.'); }
        else { p.points+=10; say(t.n+'은 소수예요. +10점'); }
        remove(p,t);
      }
      if (!update() && players.every(x=>!x.targets.length)) { spawn(); sync(); }
    }
    function tick(dt) {
      const speed = Math.min(2.2,1+Math.max(...players.map(p=>p.points))/400);
      wait-=dt*speed;
      if (wait<=0) {spawn(); if (!multiply) sync();}
      let changed=false;
      for (const p of players) {
        const height=p.el.querySelector('.lane').clientHeight;
        for (const t of [...p.targets]) {
          t.y+=dt*speed/(multiply?9900:5050);
          t.el.style.top=Math.floor(t.y*(height-t.el.offsetHeight))+'px';
          if (t.y<1) continue;
          remove(p,t);
          changed=true;
          if (multiply || !factor(t.n)) {
            p.life=Math.max(0,p.life-1);
            say(multiply?t.el.textContent+' = '+t.n+' · 기회 −1':t.n+'은 소수예요. 기회 −1');
          }
        }
      }
      if (changed) update();
    }
    return {start,input,tick,remote:()=>({
      prompt:multiply?'곱을 입력한 뒤 확인':'소수만 선택하세요',
      options:multiply?digits:[...new Set(players.flatMap(p=>p.targets.map(t=>String(t.n))))]
    })};
  }
  arithmeticGame({...config,dual:!multiply},api=>{
    const game=create(api);
    return multiply ? config.classroom(api,game) : game;
  });
}
