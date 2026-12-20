// Street Brasil Fighters - personagens
// Arte: ilustrações enviadas pelo usuário (geradas externamente), usadas
// como sprites do jogo. Marca "STREET FIGHTER II" (Capcom) removida de
// todas as artes antes de entrarem no jogo - aqui é "STREET BRASIL FIGHTERS".
//
// Cada personagem agora tem um conjunto de poses (idle, soco, chute, chute
// giratório, voadora, especial, apanhando, nocauteado) + um ícone do efeito
// do golpe especial, todos extraídos das pranchas de referência do usuário.

const CHARACTERS = [
  {
    id: 'bolsonaro', name: 'Bolsonaro', nickname: 'THE PRESIDENTIAL BRAWLER',
    stats: { str: 95, spd: 55, def: 90 },
    atkMul: 1.35, defMul: 0.70, // o mais forte e o mais resistente do elenco
    special: { type: 'bolt', color: '#2ecc40', color2: '#ffdc00', speech: 'É só não roubar, tá ok?', sfx: 'Zap' }
  },
  {
    id: 'lula', name: 'Lula', nickname: 'THE WORKER CHAMPION',
    stats: { str: 65, spd: 50, def: 65 },
    atkMul: 1.0, defMul: 1.0,
    special: { type: 'suitcase', color: '#6b3b19', color2: '#d6a93c', speech: 'Mensalão, Petrolão e Corrupção', sfx: 'CashRegister' }
  },
  {
    id: 'marina', name: 'Marina Silva', nickname: 'THE FOREST GUARDIAN',
    stats: { str: 55, spd: 60, def: 60 },
    atkMul: 1.0, defMul: 1.0,
    special: { type: 'leaves', color: '#2e7d32', color2: '#8bc34a', speech: 'Os índios, salvem os índios', sfx: 'Leaves' }
  },
  {
    id: 'xandao', name: 'Xandão', nickname: 'THE JUDGE OF DOOM',
    stats: { str: 70, spd: 65, def: 55 },
    atkMul: 1.05, defMul: 1.0,
    special: { type: 'bars', color: '#333333', color2: '#999999', speech: 'Censura', sfx: 'Chains' }
  },
  {
    id: 'gilmar', name: 'Gilmar Mendes', nickname: 'THE SUPREME GRAPPLER',
    stats: { str: 68, spd: 50, def: 58 },
    atkMul: 1.0, defMul: 1.0,
    special: { type: 'jailbreak', color: '#333333', color2: '#999999', speech: 'Solta bandido, solta bandido', sfx: 'JailOpen' }
  },
  {
    id: 'zema', name: 'Zema', nickname: 'THE AUSTERITY FIGHTER',
    stats: { str: 60, spd: 55, def: 62 },
    atkMul: 1.0, defMul: 1.0,
    special: { type: 'cheese', color: '#f3c14a', color2: '#e0a92b', speech: 'Pega um queijinho aí sô', sfx: 'Viola' }
  },
  {
    id: 'nicolas', name: 'Nicolas Ferreira', nickname: 'THE YOUTH CRUSADER',
    stats: { str: 58, spd: 70, def: 50 },
    atkMul: 1.0, defMul: 1.0,
    special: { type: 'phones', color: '#222222', color2: '#4ad66d', speech: 'Aí vai mais um vídeo pra derrubar o governo', sfx: 'Notification' }
  },
  {
    id: 'renan', name: 'Renan Santos', nickname: 'THE REBEL BRAWLER',
    stats: { str: 45, spd: 60, def: 40 },
    atkMul: 0.75, defMul: 1.30, // o mais fraco do elenco
    special: { type: 'watermelon', color: '#2e7d32', color2: '#c0392b', speech: 'Alexandre de Moraes \u2764\ufe0f', sfx: 'Harp' }
  }
];

// ---------- pré-carregamento das imagens ----------
const POSE_KEYS = ['idle', 'punch', 'kick', 'spinkick', 'flykick', 'special', 'hurt', 'ko'];
const CHAR_IMAGES = {};
CHARACTERS.forEach((c) => {
  const poses = {};
  POSE_KEYS.forEach((p) => {
    const im = new Image();
    im.src = R('assets/characters/' + c.id + '_' + p + '.png');
    poses[p] = im;
  });
  const poster = new Image();
  poster.src = R('assets/characters/' + c.id + '_poster.jpg');
  const fx = new Image();
  fx.src = R('assets/effects/' + c.id + '_fx.png');
  CHAR_IMAGES[c.id] = { poses, poster, fx };
});

function charById(id) { return CHARACTERS.find((c) => c.id === id); }

// qual pose usar para cada estado de ação do personagem
const ACTION_TO_POSE = {
  idle: 'idle', walk: 'idle', block: 'idle',
  punch: 'punch', kick: 'kick', spin: 'spinkick', fly: 'flykick',
  special: 'special', hit: 'hurt', ko: 'ko'
};

// ---------- sprite do lutador em combate ----------
// f: {x, y, facing, action, t, hitFlash, char}
const FIGHTER_DISPLAY_H = 200;
let _tintCanvas = null;

function readyImg(img) { return img && img.complete && img.naturalWidth; }

function drawFighter(ctx, f) {
  const dir = f.facing || 1;
  const char = f.char;
  const imgs = CHAR_IMAGES[char.id];
  const poseKey = ACTION_TO_POSE[f.action] || 'idle';
  let img = imgs && imgs.poses[poseKey];
  if (!readyImg(img)) img = imgs && imgs.poses.idle; // fallback enquanto carrega

  ctx.save();
  ctx.translate(f.x, f.y || 0);
  ctx.scale(dir, 1);

  let lunge = 0, bob = 0, squash = 1;
  switch (f.action) {
    case 'walk': bob = Math.sin(f.t / 90) * 3; break;
    case 'block': squash = 0.85; break;
    case 'fly': squash = 0.97; break;
    case 'punch': lunge = 8; break;
    case 'kick': lunge = 10; break;
    case 'spin': lunge = 6; break;
    case 'special': lunge = 3; break;
    case 'hit': lunge = -8; break;
    case 'ko': break;
    default: bob = Math.sin(f.t / 500) * 1.4;
  }
  ctx.translate(lunge, bob);

  if (readyImg(img)) {
    const dispH = FIGHTER_DISPLAY_H * squash;
    const dispW = dispH * (img.naturalWidth / img.naturalHeight);

    if (f.hitFlash && f.hitFlash > 0 && f.action !== 'ko') {
      if (!_tintCanvas) _tintCanvas = document.createElement('canvas');
      const tw = Math.ceil(dispW), th = Math.ceil(dispH);
      _tintCanvas.width = tw; _tintCanvas.height = th;
      const tctx = _tintCanvas.getContext('2d');
      tctx.clearRect(0, 0, tw, th);
      tctx.drawImage(img, 0, 0, tw, th);
      tctx.globalCompositeOperation = 'source-atop';
      tctx.fillStyle = 'rgba(255,40,40,' + (0.3 + 0.3 * Math.sin(f.t / 40)) + ')';
      tctx.fillRect(0, 0, tw, th);
      ctx.drawImage(_tintCanvas, -dispW / 2, -dispH, dispW, dispH);
    } else {
      ctx.drawImage(img, -dispW / 2, -dispH, dispW, dispH);
    }
  } else {
    // placeholder enquanto a imagem carrega
    ctx.fillStyle = '#394055';
    ctx.fillRect(-45, -FIGHTER_DISPLAY_H, 90, FIGHTER_DISPLAY_H);
  }

  ctx.restore();
}

const FX_DISPLAY_H = 86;

function drawSpecialFX(ctx, fx) {
  ctx.save();
  ctx.translate(fx.x, fx.y);

  const imgs = fx.charId && CHAR_IMAGES[fx.charId];
  const img = imgs && imgs.fx;
  if (readyImg(img)) {
    const dir = fx.facing || 1;
    ctx.scale(dir, 1);
    const dispH = FX_DISPLAY_H;
    const dispW = dispH * (img.naturalWidth / img.naturalHeight);
    ctx.drawImage(img, -dispW / 2, -dispH / 2, dispW, dispH);
    ctx.restore();
    return;
  }

  // alternativa procedural, caso a imagem ainda não tenha carregado
  const t = fx.t;
  switch (fx.type) {
    case 'bolt': {
      ctx.strokeStyle = fx.color; ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-20, 0); ctx.lineTo(-5, -10); ctx.lineTo(5, 2); ctx.lineTo(20, -8);
      ctx.stroke();
      ctx.strokeStyle = fx.color2; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(-20, 6); ctx.lineTo(-5, -4); ctx.lineTo(5, 8); ctx.lineTo(20, -2);
      ctx.stroke();
      break;
    }
    case 'suitcase': {
      ctx.fillStyle = fx.color; ctx.fillRect(-16, -10, 32, 20);
      ctx.fillStyle = fx.color2; ctx.fillRect(-16, -10, 32, 4);
      ctx.strokeStyle = '#000'; ctx.strokeRect(-16, -10, 32, 20);
      break;
    }
    case 'leaves': {
      for (let i = 0; i < 5; i++) {
        const a = t / 120 + i * 1.3;
        const r = 18;
        const lx = Math.cos(a) * r, ly = Math.sin(a) * r;
        ctx.fillStyle = i % 2 ? fx.color : fx.color2;
        ctx.beginPath(); ctx.ellipse(lx, ly, 6, 3, a, 0, Math.PI * 2); ctx.fill();
      }
      break;
    }
    case 'bars': {
      ctx.strokeStyle = fx.color; ctx.lineWidth = 5;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -16); ctx.lineTo(i * 8, 16); ctx.stroke(); }
      ctx.fillStyle = fx.color2;
      ctx.beginPath(); ctx.arc(0, 0, 5, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'jailbreak': {
      ctx.strokeStyle = fx.color; ctx.lineWidth = 5;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * 8, -16); ctx.lineTo(i * 8, 16); ctx.stroke(); }
      ctx.fillStyle = '#eee';
      ctx.beginPath(); ctx.arc(14, -4, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222';
      for (let i = -1; i <= 1; i++) { ctx.fillRect(8 + i * 4, 2, 3, 12); }
      ctx.strokeStyle = '#111'; ctx.lineWidth = 2;
      ctx.strokeRect(6, -10, 3, 6); ctx.strokeRect(16, -10, 3, 6);
      break;
    }
    case 'cheese': {
      ctx.fillStyle = fx.color;
      ctx.beginPath(); ctx.moveTo(-14, 10); ctx.lineTo(14, 10); ctx.lineTo(0, -14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = fx.color2;
      ctx.beginPath(); ctx.arc(-4, 4, 2, 0, Math.PI * 2); ctx.arc(4, 1, 2, 0, Math.PI * 2); ctx.fill();
      break;
    }
    case 'phones': {
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * 14;
        ctx.save(); ctx.translate(off, Math.sin(t / 100 + i) * 6);
        ctx.fillStyle = '#222'; ctx.fillRect(-6, -12, 12, 24);
        ctx.fillStyle = fx.color2; ctx.fillRect(-5, -10, 10, 16);
        ctx.restore();
      }
      break;
    }
    case 'watermelon': {
      ctx.fillStyle = fx.color;
      ctx.beginPath(); ctx.arc(0, 0, 14, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = '#1b5e20'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 14, -0.9, -0.3); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 14, 0.3, 0.9); ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
