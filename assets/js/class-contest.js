// Host-authoritative games for one screen or 2–8 individual QR remotes.
function classContest(spec) {
  arithmeticGame(spec, ({ $, say, score, finish, now, sync, reset }) => {
    let level = spec.defaultLevel || 0, duel = false, room = false, phase, roster = {}, players, questions;
    let started, session, lastSecond;
    const rank = p => 1 + players.filter(other => other.points > p.points).length;

    function newPlayer(id, nick) {
      return {id, nick, race:room, points:0, combo:0, index:0, life:spec.life, note:'', done:false};
    }

    function deal(p) {
      // Generate once per index so that players receive identical problems in order.
      if (!questions[p.index]) questions[p.index] = spec.generate(level,p.index);
      p.q = structuredClone(questions[p.index]);
      if (spec.falling) p.q.duration=Math.max(3400,p.q.duration/Math.pow(1.12,Math.floor((p.cleared||0)/5)));
      p.since = now();
      p.hint = false;
      p.turn = session + '-' + p.index;
    }

    function selectSeats() {
      players = players.filter(p => Object.hasOwn(roster,p.id));
      for (const [id, user] of Object.entries(roster)) {
        if (players.length >= 8) break;
        if (!players.some(p => p.id === id)) players.push(newPlayer(id,String(user.nick || '익명').slice(0,12)));
      }
    }

    function start() {
      phase = room ? 'lobby' : 'play';
      players = [];
      $('modes').innerHTML = '<button id="toggle"></button>' +
        spec.levels.map((name,i) => `<button aria-pressed="${i===level}">${name}</button>`).join('');
      $('toggle').textContent = room ? '혼자 연습' : 'QR 대결';
      $('toggle').onclick = () => { duel=false; room = !room; reset(); };
      spec.levels.forEach((_,i) => {
        $('modes').children[i+1].onclick = () => { level = i; reset(); };
      });
      if (spec.localDuel && !room) {
        const local=document.createElement('button');
        local.textContent=duel?'1인':'2인 대결';
        local.onclick=()=>{duel=!duel;reset();};
        $('modes').append(local);
      }
      $('field').innerHTML = `<section class="contest ${spec.kind}">
        <div class="bar"><strong id="status"></strong><span id="clock"></span>
        ${room ? '<button id="join">QR 입장</button><button id="go">대결 시작</button>' :
          '<button id="stop">마치기</button>'}</div>
        <div id="play"></div></section>`;
      if (room) {
        $('join').onclick = () => MathLabRemote.openQRModal();
        $('go').onclick = () => {
          if (phase === 'done') reset();
          else if (phase === 'lobby' && players.length >= 2) begin();
        };
        selectSeats();
        draw();
      } else {
        players.push(newPlayer('local',''));
        if (duel) players.push(newPlayer('local2',''));
        if (spec.falling) {
          const pause=document.createElement('button');
          pause.textContent='일시정지';
          pause.id='pause';
          pause.onclick=()=>{
            if(phase==='done') return;
            phase=phase==='play'?'paused':'play';
            if(phase==='paused') {
              players[0].pauseAt=now();
            } else players[0].since+=now()-players[0].pauseAt;
            pause.textContent=phase==='play'?'일시정지':'계속';
            $('play').inert=phase==='paused';
            $('play').classList.toggle('isPaused',phase==='paused');
          };
          $('stop').before(pause);
        }
        $('stop').onclick = () => { if (phase === 'play' || phase==='paused') {phase='play';end();} };
        begin();
      }
    }

    function begin() {
      phase = 'play';
      started = now();
      session = Date.now().toString(36);
      lastSecond = null;
      questions = [];
      for (const p of players) {
        deal(p);
        p.note = spec.instruction;
        p.deadline = started + (spec.seconds?.[level] || 0) * 1000;
      }
      for (const btn of $('modes').children) btn.disabled = room;
      draw();
      sync();
    }

    function end() {
      if (phase !== 'play') return;
      for (const p of players) {
        if (!p.done) spec.finalize?.(p);
        p.done = true;
      }
      phase = 'done';
      draw();
      if (room) sync();
      else if (duel) {
        const [a,b]=players.map(p=>p.points);
        finish(Math.max(a,b),(a===b?'무승부':a>b?'1번 승리':'2번 승리')+' · '+a+' 대 '+b);
      }
      else {
        const p = players[0];
        finish(p.points, (p.note || '종료') + ' · ' + p.points + '점');
      }
    }

    function seconds() {
      if (phase === 'done') return '종료';
      if (duel) return Math.max(0,Math.ceil((started+60000-now())/1000))+'초';
      if (!room && !spec.seconds?.[level]) return '시간 제한 없음';
      const ms = room ? started + 60000 : players[0].deadline;
      return Math.max(0, Math.ceil((ms-now())/1000))+'초';
    }

    function draw() {
      const lobby = phase === 'lobby';
      const best = Math.max(0,...players.map(p => p.points));
      score(best);
      $('clock').textContent = lobby ? '60초' : seconds();
      if (duel) {
        $('status').textContent=players.map((p,i)=>(i+1)+'번 '+p.points+'점').join(' · ');
        $('stop').disabled=phase==='done';
        const play=$('play');
        play.className='duel';
        players.forEach((p,i)=>{
          const slot=play.children[i] || play.appendChild(document.createElement('div'));
          if (slot.dataset.state===JSON.stringify(p)) return;
          slot.dataset.state=JSON.stringify(p);
          const view=spec.view(p);
          view.label=(i+1)+'번 · '+p.points+'점 · ♥ '+p.life;
          if (p.done) view.detail='종료';
          ContestView.render(slot,view,p.done);
          for (const b of slot.querySelectorAll('[data-key]')) b.dataset.key=i+':'+b.dataset.key;
        });
        say(spec.instruction);
        return;
      }
      if (!room) {
        const p = players[0];
        $('status').textContent = p.points+'점 · '+spec.stats(p);
        $('stop').disabled = p.done;
        if ($('pause') && p.done) {
          $('pause').disabled=true;
          $('play').inert=false;
          $('play').classList.remove('isPaused');
        }
        ContestView.render($('play'),spec.view(p),p.done);
        say(p.note);
        return;
      }
      $('status').textContent = players.length+' / 8명';
      $('go').disabled = lobby ? players.length < 2 : phase==='play';
      $('go').textContent = lobby ? '대결 시작' : phase==='play' ? '진행 중' : '다음 경기';
      const size = lobby ? 8 : players.length;
      $('play').className = 'seats';
      $('play').style.setProperty('--cols',size<=3 ? size : Math.ceil(size/2));
      $('play').replaceChildren();
      for (let i=0;i<size;i++) {
        const p=players[i], tile=document.createElement('section');
        tile.className = 'seat';
        $('play').appendChild(tile);
        if (!p) {
          tile.classList.add('vacant');
          tile.textContent=(i+1)+'번 · 입장 대기';
          continue;
        }
        tile.innerHTML='<div><b></b><strong></strong></div><em></em><small></small>';
        tile.querySelector('b').textContent=(i+1)+' · '+p.nick;
        tile.querySelector('strong').textContent=p.points+'점';
        const result = phase==='done';
        tile.querySelector('em').textContent = lobby ? '준비' : result ? rank(p)+'위' : p.done ? '제출 완료' : spec.view(p).short;
        tile.querySelector('small').textContent = result ? spec.stats(p) : !roster[p.id] ? '재접속 대기' :
          lobby ? '휴대폰 연결됨' : spec.view(p).summary;
        tile.classList.toggle('leader',result && rank(p)===1);
      }
      const extra = Object.keys(roster).length - players.length;
      say(lobby ? 'QR로 접속한 순서대로 자리를 배정해요. 2명부터 시작할 수 있어요.'+(extra>0?' 대기 '+extra+'명':'') :
        phase==='play' ? spec.instruction : '대결 종료 · 같은 점수는 공동 순위예요.');
    }

    function move(p,key) {
      if (phase!=='play' || p.done) return;
      if ((duel || room) && now()-started >= 60000) return end();
      if (!room && spec.seconds?.[level] && now()>=p.deadline) {
        if (!spec.perRound) return end();
        key='timeout';
      }
      if (spec.falling && now()-p.since>=p.q.duration) key='timeout';
      if (!spec.play(p,key,now()-p.since,room)) return;
      if (p.next && !p.done) {
        p.next=false;
        p.index++;
        if (!room && spec.progress) {
          level=spec.progress(level,p.points);
          spec.levels.forEach((_,i)=>$('modes').children[i+1].setAttribute('aria-pressed',i===level));
        }
        deal(p);
        if (spec.perRound) p.deadline = now() + (spec.seconds[level] || 0)*1000;
      }
      if (players.every(x=>x.done)) return end();
      draw();
      if (room) sync();
    }

    function tick() {
      if (phase!=='play') return;
      if ((duel || room) && now()-started >= 60000) return end();
      const p=players[0];
      if (!room && spec.seconds?.[level] && now()>=p.deadline) {
        if (spec.perRound) return move(p,'timeout');
        return end();
      }
      if (spec.falling) {
        for (const player of players) {
          if (!player.done && now()-player.since>=player.q.duration) move(player,'timeout');
        }
        if (phase!=='play') return;
      }
      const label = seconds();
      if (lastSecond!==label) {
        $('clock').textContent = lastSecond = label;
      }
    }

    function remote() {
      const seats={};
      if (room) players.forEach((p,i)=>{
        // Strings preserve empty arrays across Realtime Database updates.
        seats[p.id] = JSON.stringify({
          number:i+1,points:p.points,note:p.note,turn:p.turn,done:p.done,
          rank:phase==='done'?rank(p):null,
          view:phase==='play' && !p.done ? spec.view(p) : null
        });
      });
      return {phase:room?phase:'solo',seats};
    }
    return { start,tick,remote,
      input(key) {
        if (room || key==='timeout') return;
        if (!duel) move(players[0],key);
        else if (/^[01]:/.test(key)) move(players[Number(key[0])],key.slice(2));
      },
      onPlayers(users) {
        roster=users;
        if (!room || !$('play')) return;
        if (phase==='lobby') selectSeats();
        draw();
        sync();
      },
      answer(a) {
        if (!room || phase!=='play' || !Object.hasOwn(roster,a.playerId)) return;
        const p=players.find(x=>x.id===a.playerId);
        if (p && p.turn===a.round && typeof a.value==='string' && a.value!=='timeout') move(p,a.value);
      }
    };
  });
}
