// Street Brasil Fighters - motor do jogo (física, estados, rounds, IA da CPU)

(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const W = canvas.width, H = canvas.height;
  const GROUND_Y = H * 0.78;

  const titleScreen = document.getElementById('titleScreen');
  const selectScreen = document.getElementById('selectScreen');
  const vsScreen = document.getElementById('vsScreen');
  const endScreen = document.getElementById('endScreen');
  const selectGrid = document.getElementById('selectGrid');
  const vsText = document.getElementById('vsText');
  const endText = document.getElementById('endText');
  const rematchBtn = document.getElementById('rematchBtn');
  const speechBubble = document.getElementById('speechBubble');
  const p1NameEl = document.getElementById('p1Name');
  const p2NameEl = document.getElementById('p2Name');
  const p1HealthEl = document.getElementById('p1Health');
  const p2HealthEl = document.getElementById('p2Health');
  const p1SpecialEl = document.getElementById('p1Special');
  const p2SpecialEl = document.getElementById('p2Special');
  const timerEl = document.getElementById('timer');
  const roundIndicator = document.getElementById('roundIndicator');

  let state = 'title';
  let player, cpu, background, projectiles = [];
  let roundTime = 60, roundTimerId = null;
  let playerRounds = 0, cpuRounds = 0;
  let chosenCharIndex = null;

  const SPEED = 2.6, JUMP_V = 8.2, GRAVITY = 0.42;
  const ARENA_MIN = 50, ARENA_MAX = W - 50;

  function makeFighter(charData, x, facing) {
    return {
      char: charData, x, y: 0, vy: 0, facing, onGround: true,
      hp: 100, action: 'idle', actionTimer: 0, t: 0,
      attackHasHit: false, specialCharge: 20,
      hitFlash: 0, lastKickTime: -9999
    };
  }

  function dist(a, b) { return Math.abs(a.x - b.x); }

  function startFightSetup() {
    const bgIdx = Math.floor(Math.random() * BACKGROUNDS.length);
    background = BACKGROUNDS[bgIdx];
    const cpuPool = CHARACTERS.filter((c, i) => i !== chosenCharIndex);
    const cpuChar = cpuPool[Math.floor(Math.random() * cpuPool.length)];
    player = makeFighter(CHARACTERS[chosenCharIndex], 200, 1);
    cpu = makeFighter(cpuChar, 600, -1);
    projectiles = [];
    playerRounds = 0; cpuRounds = 0;
    p1NameEl.textContent = player.char.name;
    p2NameEl.textContent = cpu.char.name;
    return cpuChar;
  }

  function startRound() {
    player.hp = 100; cpu.hp = 100;
    player.x = 200; cpu.x = 600;
    player.action = 'idle'; cpu.action = 'idle';
    player.specialCharge = Math.min(player.specialCharge, 40);
    cpu.specialCharge = Math.min(cpu.specialCharge, 40);
    projectiles = [];
    roundTime = 60;
    timerEl.textContent = roundTime;
    roundIndicator.textContent = 'Round ' + (playerRounds + cpuRounds + 1);
    AudioEngine.playRoundStart();
    clearInterval(roundTimerId);
    roundTimerId = setInterval(() => {
      roundTime--; timerEl.textContent = roundTime;
      if (roundTime <= 0) { clearInterval(roundTimerId); endRound(); }
    }, 1000);
  }

  function showScreen(name) {
    titleScreen.classList.add('hidden');
    selectScreen.classList.add('hidden');
    vsScreen.classList.add('hidden');
    endScreen.classList.add('hidden');
    if (name === 'title') titleScreen.classList.remove('hidden');
    if (name === 'select') selectScreen.classList.remove('hidden');
    if (name === 'vs') vsScreen.classList.remove('hidden');
    if (name === 'end') endScreen.classList.remove('hidden');
  }

  function statBarsHTML(stats) {
    return ['str', 'spd', 'def'].map((k) => {
      const label = k === 'str' ? 'STR' : k === 'spd' ? 'SPD' : 'DEF';
      return '<div class="statRow"><span>' + label + '</span>' +
        '<div class="statBarBg"><div class="statBar" style="width:' + stats[k] + '%"></div></div></div>';
    }).join('');
  }

  function buildSelectGrid() {
    selectGrid.innerHTML = '';
    CHARACTERS.forEach((c, i) => {
      const card = document.createElement('div');
      card.className = 'selectCard';
      const img = document.createElement('img');
      img.src = R('assets/characters/' + c.id + '_poster.jpg');
      img.alt = c.name;
      const label = document.createElement('span');
      label.textContent = c.name;
      card.appendChild(img); card.appendChild(label);
      card.addEventListener('click', () => {
        chosenCharIndex = i;
        AudioEngine.resume();
        const cpuChar = startFightSetup();
        showVsScreen(CHARACTERS[i], cpuChar);
        showScreen('vs');
        setTimeout(() => {
          showScreen(null);
          startRound();
          state = 'fight';
          AudioEngine.startMusic();
        }, 1900);
      });
      selectGrid.appendChild(card);
    });
  }

  function showVsScreen(p1Char, p2Char) {
    vsText.innerHTML =
      '<div class="vsPanel">' +
        '<img src="' + R('assets/characters/' + p1Char.id + '_poster.jpg') + '" alt="' + p1Char.name + '">' +
        '<b>' + p1Char.name + '</b>' + statBarsHTML(p1Char.stats) +
      '</div>' +
      '<div class="vsMid">VS</div>' +
      '<div class="vsPanel right">' +
        '<img src="' + R('assets/characters/' + p2Char.id + '_poster.jpg') + '" alt="' + p2Char.name + '">' +
        '<b>' + p2Char.name + '</b>' + statBarsHTML(p2Char.stats) +
      '</div>';
  }

  // fundo da tela de título (gradiente + imagem); feito em JS para funcionar
  // tanto no artifact hospedado quanto no arquivo .html autônomo exportado
  titleScreen.style.backgroundImage =
    'linear-gradient(to bottom, rgba(0,0,0,.35), rgba(0,0,0,.85) 75%, #000 100%), ' +
    'url(' + R('assets/ui/title_lineup.jpg') + ')';

  // ---------- entrada ----------
  const keys = {};
  window.addEventListener('keydown', (e) => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp'].includes(e.code)) e.preventDefault();
    if (keys[e.code]) return;
    keys[e.code] = true;
    handleEdgeKey(e.code);
  });
  window.addEventListener('keyup', (e) => { keys[e.code] = false; });

  function handleEdgeKey(code) {
    if (state !== 'fight') return;
    if (code === 'ArrowUp') doJump(player);
    if (code === 'KeyA') doPunch(player);
    if (code === 'KeyS') doKick(player);
    if (code === 'KeyD') doSpecial(player);
  }

  function bindBtn(id, onDown, onUp) {
    const el = document.getElementById(id);
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); onDown && onDown(); });
    el.addEventListener('pointerup', (e) => { e.preventDefault(); onUp && onUp(); });
    el.addEventListener('pointerleave', (e) => { onUp && onUp(); });
    el.addEventListener('pointercancel', (e) => { onUp && onUp(); });
  }

  let touchLeft = false, touchRight = false, touchDown = false;
  bindBtn('btnLeft', () => (touchLeft = true), () => (touchLeft = false));
  bindBtn('btnRight', () => (touchRight = true), () => (touchRight = false));
  bindBtn('btnDown', () => (touchDown = true), () => (touchDown = false));
  bindBtn('btnUp', () => { if (state === 'fight') doJump(player); });
  bindBtn('btnPunch', () => { if (state === 'fight') doPunch(player); });
  bindBtn('btnKick', () => { if (state === 'fight') doKick(player); });
  bindBtn('btnSpecial', () => { if (state === 'fight') doSpecial(player); });

  titleScreen.addEventListener('click', () => {
    AudioEngine.resume();
    buildSelectGrid();
    showScreen('select'); state = 'select';
  });
  rematchBtn.addEventListener('click', () => {
    showScreen('select'); state = 'select'; AudioEngine.stopMusic();
  });

  // ---------- ações ----------
  const ATTACK_SPEC = {
    punch: { dur: 260, active: [0.3, 0.6], range: 72, dmg: 6 },
    kick: { dur: 320, active: [0.3, 0.65], range: 88, dmg: 8 },
    spin: { dur: 420, active: [0.25, 0.8], range: 104, dmg: 12 },
    fly: { dur: 380, active: [0.2, 0.7], range: 92, dmg: 10 }
  };

  function canAct(f) { return f.action === 'idle' || f.action === 'walk'; }

  function doJump(f) {
    if (!f.onGround || state !== 'fight') return;
    f.vy = -JUMP_V; f.onGround = false; AudioEngine.playJump();
  }
  function doPunch(f) {
    if (!canAct(f)) return;
    f.action = 'punch'; f.actionTimer = 0; f.attackHasHit = false;
    AudioEngine.playPunch();
  }
  function doKick(f) {
    if (!f.onGround) {
      if (!canAct(f)) return;
      f.action = 'fly'; f.actionTimer = 0; f.attackHasHit = false; AudioEngine.playKick();
      return;
    }
    if (!canAct(f)) return;
    const now = performance.now();
    if (now - f.lastKickTime < 380) {
      f.action = 'spin'; f.actionTimer = 0; f.attackHasHit = false; AudioEngine.playSpin();
    } else {
      f.action = 'kick'; f.actionTimer = 0; f.attackHasHit = false; AudioEngine.playKick();
    }
    f.lastKickTime = now;
  }
  function doSpecial(f) {
    if (!canAct(f)) return;
    if (f.specialCharge < 100) return;
    f.specialCharge = 0;
    f.action = 'special'; f.actionTimer = 0;
    const sp = f.char.special;
    const dirSign = f.facing;
    projectiles.push({
      owner: f, x: f.x + dirSign * 30, y: -40, vx: dirSign * 6.4,
      type: sp.type, color: sp.color, color2: sp.color2, facing: dirSign,
      charId: f.char.id, dmg: 20, t: 0, used: false
    });
    showSpeech(f, sp.speech);
    if (AudioEngine['play' + sp.sfx]) AudioEngine['play' + sp.sfx]();
  }

  function showSpeech(f, text) {
    speechBubble.textContent = text;
    speechBubble.style.left = f.facing === 1 ? '8%' : '38%';
    speechBubble.classList.remove('hidden');
    clearTimeout(showSpeech._t);
    showSpeech._t = setTimeout(() => speechBubble.classList.add('hidden'), 1400);
  }

  // ---------- física / update ----------
  function updateFighter(f, opp, dt, isPlayer) {
    f.t += dt;
    if (f.hitFlash > 0) f.hitFlash -= dt;

    if (f.action === 'idle' || f.action === 'walk') {
      f.facing = opp.x > f.x ? 1 : -1;
    }

    let moveDir = 0, wantsBlock = false;
    if (isPlayer) {
      if (keys['ArrowLeft'] || touchLeft) moveDir -= 1;
      if (keys['ArrowRight'] || touchRight) moveDir += 1;
      if (keys['ArrowDown'] || touchDown) wantsBlock = true;
    }
    const inStance = f.action === 'idle' || f.action === 'walk' || f.action === 'block';
    if (inStance) {
      if (wantsBlock) {
        f.action = 'block';
      } else if (moveDir !== 0) {
        f.x += moveDir * SPEED * dt * 0.06;
        f.action = 'walk';
      } else {
        f.action = 'idle';
      }
    }

    f.x = Math.max(ARENA_MIN, Math.min(ARENA_MAX, f.x));

    if (!f.onGround) {
      f.vy += GRAVITY * dt * 0.06;
      f.y += f.vy * dt * 0.06;
      if (f.y >= 0) { f.y = 0; f.vy = 0; f.onGround = true; }
    }

    if (['punch', 'kick', 'spin', 'fly', 'special', 'hit'].includes(f.action)) {
      f.actionTimer += dt;
      const spec = ATTACK_SPEC[f.action];
      if (spec) {
        const progress = f.actionTimer / spec.dur;
        if (progress >= spec.active[0] && progress <= spec.active[1] && !f.attackHasHit) {
          if (dist(f, opp) <= spec.range && Math.sign(opp.x - f.x || 1) === f.facing) {
            applyDamage(opp, spec.dmg, f);
            f.attackHasHit = true;
          }
        }
        if (progress >= 1) f.action = f.onGround ? 'idle' : 'fly';
      } else if (f.action === 'special') {
        if (f.actionTimer >= 500) f.action = 'idle';
      } else if (f.action === 'hit') {
        if (f.actionTimer >= 260) f.action = 'idle';
      }
    }

    f.specialCharge = Math.min(100, f.specialCharge + dt * 0.012);
  }

  function applyDamage(target, dmg, attacker) {
    if (target.hp <= 0) return;
    const atkMul = (attacker.char.atkMul != null) ? attacker.char.atkMul : 1;
    const defMul = (target.char.defMul != null) ? target.char.defMul : 1;
    let finalDmg = Math.max(1, Math.round(dmg * atkMul * defMul));
    const blocking = target.action === 'block' && target.onGround;
    if (blocking) finalDmg = Math.max(1, Math.round(finalDmg * 0.3));
    target.hp = Math.max(0, target.hp - finalDmg);
    target.hitFlash = 220;
    if (!blocking) { target.action = 'hit'; target.actionTimer = 0; }
    target.specialCharge = Math.min(100, target.specialCharge + (blocking ? 3 : 6));
    attacker.specialCharge = Math.min(100, attacker.specialCharge + 10);
    AudioEngine.playHit();
    const kb = (target.x > attacker.x ? 1 : -1) * (blocking ? 4 : 14);
    target.x = Math.max(ARENA_MIN, Math.min(ARENA_MAX, target.x + kb));
    if (target.hp <= 0) { target.action = 'ko'; endRound(); }
  }

  function updateProjectiles(dt) {
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      p.t += dt;
      p.x += p.vx * dt * 0.06;
      const target = p.owner === player ? cpu : player;
      if (!p.used && Math.abs(p.x - target.x) < 40) {
        applyDamage(target, p.dmg, p.owner);
        p.used = true;
        projectiles.splice(i, 1);
        continue;
      }
      if (p.x < -40 || p.x > W + 40) projectiles.splice(i, 1);
    }
  }

  // ---------- IA da CPU ----------
  let cpuNextDecision = 500;
  function updateCPU(dt) {
    cpuNextDecision -= dt;
    if (!canAct(cpu)) return;
    if (cpuNextDecision > 0) return;
    cpuNextDecision = 450 + Math.random() * 500;
    const d = cpu.x - player.x;
    if (Math.abs(d) <= 150) {
      const r = Math.random();
      if (r < 0.35) doPunch(cpu);
      else if (r < 0.65) doKick(cpu);
      else if (r < 0.8 && cpu.specialCharge >= 100) doSpecial(cpu);
      else if (r < 0.92) doKick(cpu);
      if (Math.random() < 0.12) doJump(cpu);
    } else if (Math.random() < 0.08) {
      doJump(cpu);
    }
  }
  function moveCPU(dt) {
    if (!canAct(cpu)) return;
    const d = player.x - cpu.x;
    if (Math.abs(d) > 110) {
      cpu.x += Math.sign(d) * SPEED * 0.75 * dt * 0.06;
      cpu.action = 'walk';
    } else {
      cpu.action = 'idle';
    }
    cpu.x = Math.max(ARENA_MIN, Math.min(ARENA_MAX, cpu.x));
  }

  // ---------- fluxo de round / partida ----------
  function endRound() {
    clearInterval(roundTimerId);
    state = 'roundEnd';
    let winner;
    if (player.hp <= 0 && cpu.hp <= 0) winner = null;
    else if (player.hp <= 0) winner = 'cpu';
    else if (cpu.hp <= 0) winner = 'player';
    else winner = player.hp > cpu.hp ? 'player' : cpu.hp > player.hp ? 'cpu' : null;

    if (winner === 'player') playerRounds++;
    else if (winner === 'cpu') cpuRounds++;

    if (playerRounds >= 2 || cpuRounds >= 2) {
      endMatch(playerRounds >= 2);
    } else {
      setTimeout(() => { startRound(); state = 'fight'; }, 1500);
    }
  }

  function endMatch(playerWon) {
    AudioEngine.stopMusic();
    state = 'matchEnd';
    endText.innerHTML = playerWon
      ? '<h2>VITÓRIA!</h2><p>' + player.char.name + ' venceu ' + cpu.char.name + '</p>'
      : '<h2>DERROTA</h2><p>' + cpu.char.name + ' venceu dessa vez</p>';
    if (playerWon) AudioEngine.playVictory();
    showScreen('end');
  }

  // ---------- render ----------
  function render() {
    ctx.clearRect(0, 0, W, H);
    if (background) background.draw(ctx, W, H);
    else { ctx.fillStyle = '#223'; ctx.fillRect(0, 0, W, H); }

    if (player && cpu && (state === 'fight' || state === 'roundEnd')) {
      ctx.save();
      ctx.translate(0, GROUND_Y);
      [player, cpu].slice().sort((a, b) => a.x - b.x).forEach((f) => {
        drawFighter(ctx, { x: f.x, y: f.y, facing: f.facing, char: f.char, action: f.action, t: f.t, hitFlash: f.hitFlash });
      });
      projectiles.forEach((p) => drawSpecialFX(ctx, { x: p.x, y: -40, type: p.type, facing: p.facing, t: p.t, color: p.color, color2: p.color2, charId: p.charId }));
      ctx.restore();

      p1HealthEl.style.width = player.hp + '%';
      p2HealthEl.style.width = cpu.hp + '%';
      p1SpecialEl.style.width = player.specialCharge + '%';
      p2SpecialEl.style.width = cpu.specialCharge + '%';
    }
  }

  // ---------- loop principal ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(40, now - last); last = now;
    if (state === 'fight') {
      updateFighter(player, cpu, dt, true);
      updateFighter(cpu, player, dt, false);
      updateCPU(dt);
      moveCPU(dt);
      updateProjectiles(dt);
    }
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  showScreen('title');
})();
