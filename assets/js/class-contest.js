// Host-authoritative games for one screen or 2–8 individual QR remotes.
function classContest(spec) {
  arithmeticGame(spec, ({ $, say, score, finish, now, sync, reset }) => {
    let level = spec.defaultLevel || 0, duel = false, room = false, phase, roster = {}, players, questions;
    let started, session, lastSecond, mode=0;
    let hybrid=false, boardCount=3;
    const capacity=()=>hybrid?boardCount:spec.capacity||8;
    const matchTime=spec.matchTime||60000;
    const elapsed=()=>now()-started;
    const snapshot=p=>spec.view(p,players);
    const token=p=>spec.turn&&phase==='play'?p.turn+':'+spec.turn(p):p.turn;
    const duration=()=>spec.duration?spec.duration(mode):(spec.seconds?.[level]||0)*1000;
    const standing=p=>spec.standing?.(p)??p.points;
    const rank = p => 1 + players.filter(other => standing(other) > standing(p)).length;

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
      if(hybrid)players=players.filter(p=>!p.boardSeat);
      players = players.filter(p => Object.hasOwn(roster,p.id));
      for (const [id, user] of Object.entries(roster)) {
        if (players.length >= capacity()) break;
        if (!players.some(p => p.id === id)) players.push(newPlayer(id,String(user.nick || '익명').slice(0,12)));
      }
      if(hybrid)while(players.length<boardCount){
        const id='screen'+players.length;
        players.push({...newPlayer(id,'칠판 터치'),boardSeat:true});
      }
    }

    function start() {
      phase = room ? 'lobby' : 'play';
      players = [];
      $('modes').innerHTML = '<button id="toggle"></button>' +
        spec.levels.map((name,i) => `<button aria-pressed="${i===level}">${name}</button>`).join('');
      $('toggle').textContent = room ? '혼자 연습' : 'QR 대결';
      $('toggle').onclick = () => { duel=false; hybrid=false; room = !room; reset(); };
      spec.levels.forEach((_,i) => {
        $('modes').children[i+1].onclick = () => { level = i; reset(); };
      });
      if(spec.hybrid&&!room){
        const trio=document.createElement('button');
        trio.id='trio';trio.textContent='칠판 + QR';
        trio.onclick=()=>{room=true;hybrid=true;reset()};
        $('modes').append(trio);
      }
      if(spec.localModes && !room) {
        const select=document.createElement('select');
        select.id='localMode';
        select.setAttribute('aria-label','참가 방식');
        spec.localModes.forEach((name,i)=>select.add(new Option(name,i,false,mode===i)));
        select.onchange=()=>{mode=+select.value;reset()};
        $('modes').append(select);
      }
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
        if(hybrid){
          const count=document.createElement('select');
          count.id='boardCount';count.setAttribute('aria-label','게임판 수');
          for(let n=2;n<=8;n++)count.add(new Option(n+'인 칠판',n,false,n===boardCount));
          count.onchange=()=>{boardCount=+count.value;reset()};
          $('modes').append(count);
        }
        $('join').onclick = () => MathLabRemote.openQRModal();
        $('go').onclick = () => {
          if (phase === 'done') reset();
          else if (phase === 'lobby' && players.length >= 2) begin();
        };
        selectSeats();
        draw();
      } else {
        const count=spec.localCount?.(mode)||1;
        for(let i=0;i<count;i++)players.push(newPlayer('local'+i,(i+1)+'번'));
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
        p.deadline = started + duration();
      }
      spec.init?.(players,level,room?null:mode);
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
      else if(spec.localModes){
        const winner=players.filter(p=>rank(p)===1).map(p=>p.nick).join(' · ');
        const value=spec.localScore?.(players,mode)??Math.max(...players.map(p=>p.points));
        finish(value,(players.length>1?winner+' 1위 · ':players[0].note+' · ')+value+'점');
      }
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
      if (duel) return Math.max(0,Math.ceil((started+matchTime-now())/1000))+'초';
      if(!room && spec.localClock)return spec.localClock(players,elapsed());
      if (!room && !duration()) return '시간 제한 없음';
      const ms = room ? started + matchTime : players[0].deadline;
      const left=Math.max(0, Math.ceil((ms-now())/1000));
      if(spec.kind==='orchard'&&!room)return Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
      return left+'초';
    }

    function draw() {
      const lobby = phase === 'lobby';
      const best = Math.max(0,...players.map(p => p.points));
      score(best);
      $('clock').textContent = lobby ? matchTime/1000+'초' : seconds();
      if (duel) {
        $('status').textContent=players.map((p,i)=>(i+1)+'번 '+p.points+'점').join(' · ');
        $('stop').disabled=phase==='done';
        const play=$('play');
        play.className='duel';
        players.forEach((p,i)=>{
          const slot=play.children[i] || play.appendChild(document.createElement('div'));
          if (slot.dataset.state===JSON.stringify(p)) return;
          slot.dataset.state=JSON.stringify(p);
          const view=snapshot(p);
          view.label=(i+1)+'번 · '+p.points+'점 · ♥ '+p.life;
          if (p.done) view.detail='종료';
          ContestView.render(slot,view,p.done);
          for (const b of slot.querySelectorAll('[data-key]')) b.dataset.key=i+':'+b.dataset.key;
        });
        say(spec.instruction);
        return;
      }
      if(!room && spec.localModes){
        $('stop').disabled=phase==='done';
        spec.local($('play'),players,mode,phase==='done',say,$('status'));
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
        ContestView.render($('play'),snapshot(p),p.done);
        say(p.note);
        return;
      }
      $('status').textContent = players.length+' / '+capacity()+'명';
      $('go').disabled = lobby ? players.length < 2 : phase==='play';
      $('go').textContent = lobby ? '대결 시작' : phase==='play' ? '진행 중' : '다음 경기';
      if(hybrid||spec.hybrid&&!lobby){
        const count=players.filter(p=>!p.boardSeat&&Object.hasOwn(roster,p.id)).length;
        $('status').textContent=players.length+'인 · 휴대폰 '+count+' / 칠판 '+(players.length-count);
        $('play').className='fruitPair trio';
        $('play').style.setProperty('--boards',players.length<=4?players.length:Math.ceil(players.length/2));
        $('play').classList.toggle('compact',players.length>4);
        if($('play').querySelector('.seat'))$('play').replaceChildren();
        spec.hybrid($('play'),players,roster,phase,rank,hybrid);
        say(lobby?'QR 입장 순서대로 왼쪽부터 배정해요. 빈자리는 칠판에서 바로 조작하세요.':
          phase==='done'?'경기 종료 · 같은 점수는 공동 순위예요.':hybrid?'자기 판을 누르거나 드래그한 뒤 놓으세요.':'휴대폰에서 조작하세요. 전자칠판에서 모든 게임판을 볼 수 있어요.');
        return;
      }
      const size = lobby ? capacity() : players.length;
      $('play').className = 'seats';
      $('play').style.setProperty('--cols',size<=3 ? size : Math.ceil(size/2));
      $('play').replaceChildren();
      if(spec.board && !lobby)spec.board($('play'),players,phase==='done');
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
        tile.querySelector('em').textContent = lobby ? '준비' : result ? rank(p)+'위' : p.done ? '제출 완료' : snapshot(p).short;
        tile.querySelector('small').textContent = result ? spec.stats(p) : !roster[p.id] ? '재접속 대기' :
          lobby ? '휴대폰 연결됨' : snapshot(p).summary;
        tile.classList.toggle('leader',result && rank(p)===1);
      }
      const extra = Object.keys(roster).length - players.length;
      say(lobby ? 'QR로 접속한 순서대로 자리를 배정해요. 2명부터 시작할 수 있어요.'+(extra>0?' 대기 '+extra+'명':'') :
        phase==='play' ? spec.instruction : '대결 종료 · 같은 점수는 공동 순위예요.');
    }

    function move(p,key) {
      if (phase!=='play' || p.done) return;
      if ((duel || room) && now()-started >= matchTime) return end();
      if (!room && duration() && now()>=p.deadline) {
        if (!spec.perRound) return end();
        key='timeout';
      }
      if(spec.autoKey)key=spec.autoKey(p,now()-p.since)||key;
      if (spec.falling && now()-p.since>=p.q.duration) key='timeout';
      if (!spec.play(p,key,now()-p.since,room,players,elapsed())) return;
      if(spec.revision) p.turn=session+'-'+p.index+'-'+(p.rev=(p.rev||0)+1);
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
      if ((duel || room) && now()-started >= matchTime) return end();
      const p=players[0];
      if (!room && duration() && now()>=p.deadline) {
        if (spec.perRound) return move(p,'timeout');
        return end();
      }
      if(spec.autoKey){
        for(const player of players){
          if(!player.done&&spec.autoKey(player,now()-player.since))move(player,'check');
        }
        if(phase!=='play')return;
      }
      if(spec.tick?.(players,elapsed(),room)){
        if(players.every(x=>x.done))return end();
        draw();
        if(room)sync();
      }
      if (spec.falling) {
        for (const player of players) {
          if (!player.done && now()-player.since>=player.q.duration) move(player,'timeout');
        }
        if (phase!=='play') return;
      }
      const label = room&&spec.clock?spec.clock(players,elapsed())+' / '+seconds():seconds();
      if (lastSecond!==label) {
        $('clock').textContent = lastSecond = label;
      }
    }

    function remote() {
      const seats={};
      if (room) players.forEach((p,i)=>{
        if(p.boardSeat)return;
        // Strings preserve empty arrays across Realtime Database updates.
        seats[p.id] = JSON.stringify({
          number:i+1,points:p.points,note:p.note,turn:token(p),done:p.done,
          rank:phase==='done'?rank(p):null,
          view:phase==='play' && !p.done ? snapshot(p) : null
        });
      });
      return {phase:room?phase:'solo',seats};
    }
    return { start,tick,remote,
      input(key) {
        if (key==='timeout'||room&&!hybrid) return;
        if(hybrid){
          const [slot,cmd]=key.split('|'),p=players[slot];
          if(p&&cmd&&(p.boardSeat||!Object.hasOwn(roster,p.id)))move(p,cmd);
          return;
        }
        if(spec.localModes){
          const [slot,cmd]=key.split('|');
          if(cmd && players[slot]) move(players[slot],cmd);
          return;
        }
        if (!duel) move(players[0],key);
        else if (/^[01]:/.test(key)) move(players[Number(key[0])],key.slice(2));
      },
      onPlayers(users) {
        roster=users;
        if(!room&&(spec.localModes||spec.autoKey))return;
        if (!room || !$('play')) return;
        if (phase==='lobby') selectSeats();
        draw();
        sync();
      },
      answer(a) {
        if (!room || phase!=='play' || !Object.hasOwn(roster,a.playerId)) return;
        const p=players.find(x=>x.id===a.playerId);
        if (p && token(p)===a.round && typeof a.value==='string' && a.value!=='timeout') move(p,a.value);
      }
    };
  });
}
