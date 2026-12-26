const storageKey = 'toy_island_v2_save';
const grass = [[343, 300], [940, 550], [516, 680], [800, 154], [370, 580], [904, 250]];
const hiddenInGrass = () => grass.some(([x, y]) => Math.abs(p.x - x - 32) < 48 && Math.abs(p.y - y) < 23);

let save = {
  n: 1,
  cash: 150, // 启动资金 1元5角
  pal: -1,
  friends: [],
  sound: true,
  homes: [],
  names: {},
  wins: 0,
  ammo: { ...INITIAL_AMMO },
  giftedShells: [],
};
let canSave = true;
try {
  const loaded = JSON.parse(localStorage.getItem(storageKey) || '{}');
  Object.assign(save, loaded);
  if (!save.ammo || typeof save.ammo !== 'object') save.ammo = { ...INITIAL_AMMO };
  if (!Array.isArray(save.giftedShells)) save.giftedShells = [];
} catch {
  canSave = false;
}

function store() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(save));
  } catch {
    canSave = false;
  }
}

let ready = false;
let markers = [];
let toastUntil = 0;
let perkTime = 0;
let repairTime = 10;
let completed = false;

const keys = new Set();
const stick = point(0, 0);
const panel = $('panel');
const offer = $('offer');
const rack = $('rack');
let padId = null;

const steer = () => point(
  stick.x + keys.has('ArrowRight') + keys.has('d') - keys.has('a') - keys.has('ArrowLeft'),
  stick.y + keys.has('s') + keys.has('ArrowDown') - keys.has('w') - keys.has('ArrowUp'),
);

function unlock() {
  AUDIO.unlock();
  if (!ready) {
    ready = true;
    $('fire').firstElementChild.removeAttribute('data-ga-prompt');
    AUDIO.playVoice('v-welcome', { force: true });
  }
}

function notify(s) {
  $('toast').textContent = s;
  toastUntil = t + 3.0;
}

function resetControls() {
  padId = null;
  stick.x = stick.y = 0;
  keys.clear();
  $('pad').firstElementChild.style.transform = '';
  $('fire').classList.remove('held');
}

function drag(e) {
  if (e.pointerId !== padId) return;
  const b = $('pad').getBoundingClientRect();
  const x = e.clientX - b.left - b.width / 2;
  const y = e.clientY - b.top - b.height / 2;
  const r = b.width * 0.32;
  const d = Math.max(r, Math.hypot(x, y));
  stick.x = x / d;
  stick.y = y / d;
  $('pad').firstElementChild.style.transform = `translate(${r * x / d}px,${r * y / d}px)`;
}

function renderRack() {
  if (!rack || !info) return;
  rack.replaceChildren();
  info.deck.forEach((power, idx) => {
    const spec = SHELL_TYPES[power];
    const stock = getStock(power);
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'shell-btn' + (selectedShell === power ? ' active' : '') + (stock <= 0 ? ' empty' : '');
    b.setAttribute('aria-label', `${spec.name}，数值${power}，剩余${spec.free ? '无限' : stock + '发'}`);

    const keyTag = document.createElement('span');
    keyTag.className = 'shell-key';
    keyTag.textContent = String(idx + 1);

    const orb = document.createElement('span');
    orb.className = 'shell-orb';
    orb.style.background = spec.color;
    orb.textContent = `+${power}`;

    const stockTag = document.createElement('span');
    stockTag.className = 'shell-stock';
    stockTag.textContent = spec.free ? '∞ 免费' : stock > 0 ? `×${stock}发` : '🛒 去买';

    b.append(keyTag, orb, stockTag);
    b.onclick = () => {
      unlock();
      selectShell(power);
    };
    rack.append(b);
  });

  const fireVal = $('fire-val');
  if (fireVal) fireVal.textContent = `+${selectedShell}`;
}

function bindControls() {
  const pad = $('pad');
  const fire = $('fire');

  pad.onpointerdown = (e) => {
    unlock();
    padId = e.pointerId;
    pad.setPointerCapture(padId);
    drag(e);
  };
  pad.onpointermove = drag;
  pad.onlostpointercapture = (e) => {
    if (e.pointerId === padId) {
      padId = null;
      stick.x = stick.y = 0;
      pad.firstElementChild.style.transform = '';
    }
  };

  fire.onpointerdown = (e) => {
    if (e.button !== 0) return;
    fire.classList.add('held');
    pressFire();
  };
  fire.onpointerup = fire.onpointercancel = fire.onpointerleave = () => {
    fire.classList.remove('held');
  };
  fire.onclick = (e) => {
    if (!e.detail && !e.pointerType) pressFire();
  };

  canvas.onpointerdown = (e) => {
    unlock();
    const pos = point(e.clientX / cam.s + cam.x, e.clientY / cam.s + cam.y);
    const picked = enemies.find((o) => dist(o, pos) < 62);
    if (picked) {
      focusTarget = picked;
      AUDIO.playSfx('sfx-select', 0.45);
    }
  };

  // 点击顶部方位呼救提示条可重听真人呼救语音
  $('hint').style.pointerEvents = 'auto';
  $('hint').onclick = () => {
    if (rescueMission?.dir?.voice) {
      AUDIO.playVoice(rescueMission.dir.voice, { force: true });
    }
  };

  window.onkeydown = (e) => {
    if (panel.open) return;
    if (e.key === 'p' || e.key === 'Escape') {
      e.preventDefault();
      pauseGame();
      return;
    }
    if (['1', '2', '3', '4'].includes(e.key)) {
      const idx = Number(e.key) - 1;
      if (info.deck[idx] !== undefined) {
        e.preventDefault();
        unlock();
        selectShell(info.deck[idx]);
      }
      return;
    }
    if (e.key === ' ' && document.activeElement.tagName === 'BUTTON' && document.activeElement !== fire) return;
    if ([' ', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'w', 'a', 's', 'd', 'e'].includes(e.key)) {
      e.preventDefault();
      if (e.key === ' ') {
        if (e.repeat) return;
        pressFire();
      } else {
        unlock();
      }
      keys.add(e.key);
      if (e.key === 'e') special();
    }
  };
  window.onkeyup = (e) => keys.delete(e.key);
  window.onblur = () => {
    resetControls();
    if (ready && !panel.open) pauseGame();
  };
  document.onvisibilitychange = () => {
    if (document.hidden) window.onblur();
  };

  $('pause').onclick = pauseGame;
  $('wallet').onclick = () => shop();
  $('special').onclick = special;
  panel.oncancel = (e) => {
    e.preventDefault();
    if (completed) victory();
    else resume();
  };
}

function repair(n) {
  const old = p.hp;
  p.hp = heal(old, n);
  if (p.hp > old) label(p, `+${p.hp - old} 血`, '#83ffc6');
}

// 冰冻护盾波：清敌弹 + 冰冻敌人 + 护盾（绝不破坏精准凑血）
function special() {
  if (save.n < 2 || p.charge < 100) return;
  p.charge = 0;
  p.shield = 4;
  shake = 5;
  shots = shots.filter((b) => !b.hostile);
  for (const e of enemies) e.slow = 4.5;
  burst(p, '#aeffff', 40);
  AUDIO.playSfx('sfx-select', 0.8);
  notify('冰冻护盾波！敌人变慢啦，慢慢算！');
  $('special').blur();
}

function setupMission() {
  markers = [];
  perkTime = 0;
  repairTime = 10;
  toastUntil = 0;
  offer.replaceChildren();
  $('toast').textContent = '';
}

function spawnBillBurst(origin, fen) {
  const bills = splitToBills(fen).slice(0, 6);
  bills.forEach((bill, idx) => {
    const a = -Math.PI / 2 + (idx - (bills.length - 1) / 2) * 0.45;
    fx.push({ x: origin.x, y: origin.y - 16, bill, a, v: 95 + idx * 12, life: 1.4 });
  });
}

function inspectTent(m) {
  if (m.done || m.checked) return;

  if (!m.correct) {
    m.checked = true;
    burst(m, '#cbd5e1', 12);
    AUDIO.playSfx('sfx-bounce', 0.65);
    AUDIO.playVoice('v-tent-empty', { force: true });
    label(m, '空的！', '#ffd166');
    if (rescueMission) {
      notify(`这个帐篷是空的！再去风车的【${rescueMission.dir.label}】找找吧`);
    }
    return;
  }

  // 找对正确方位的营地，成功救出小动物！
  const mission = rescueMission;
  rescueMission = null;
  markers.forEach((x) => { x.done = true; });

  save.cash += mission.reward;
  if (mission.isPartner && mission.partnerId >= 0) {
    save.pal = mission.partnerId;
    if (!save.friends.includes(mission.partnerId)) save.friends.push(mission.partnerId);
    p.shield = save.homes.includes(1) ? 10 : 5;
  }
  store();

  burst(m, '#ffea65', 32);
  spawnBillBurst(m, mission.reward);
  AUDIO.playSfx('sfx-coin', 0.9);
  AUDIO.playVoice(rand(['v-rescue-1', 'v-rescue-2']), { force: true });
  const billText = splitToBills(mission.reward).map((b) => b.label).join(' + ');
  label(m, `${mission.animal.icon} 得救！+${money(mission.reward)}`, '#ffdf49');
  notify(`救出${mission.animal.name}！获得真实人民币 ${money(mission.reward)}（${billText}）`);

  if (wave < 3) {
    countdown = 4.2;
    offerPerks();
  } else {
    clearTime = 2.6;
  }
}

function missionStep(dt) {
  for (const d of drops) {
    d.age += dt;
    const gap = dist(p, d);
    if (gap < 130 + has(1) * 200 + (save.pal === 1 ? 220 : 0) || (d.cash && (d.age > 2.2 || clearTime))) {
      Object.assign(d, shift(d, angle(d, p), Math.min(gap, dt * 560)));
    }
    if (gap < 34) {
      d.done = true;
      if (d.kit) {
        repair(d.kit);
        AUDIO.playSfx('sfx-select', 0.65);
      } else {
        save.cash += d.cash;
        store();
        AUDIO.playSfx('sfx-coin', 0.72);
        label(p, '+' + money(d.cash), '#ffdf49');
      }
    }
  }
  drops = drops.filter((d) => !d.done);

  for (const m of markers) {
    if (!m.done && m.tent && dist(p, m) < 58) inspectTent(m);
  }

  if (t > repairTime) {
    if (save.pal === 2 || save.homes.includes(2)) repair(10);
    repairTime = t + 10;
  }
  if (t > toastUntil) $('toast').textContent = '';
  if (perkTime && t > perkTime) offer.firstElementChild?.click();
}

function missionHint() {
  if (rescueMission) {
    return `🔊 ${rescueMission.animal.icon}${rescueMission.animal.name}在风车的【${rescueMission.dir.label}】！去营救领 ${money(rescueMission.reward)}（点我重听）`;
  }
  if (aimedEnemy) {
    const e = aimedEnemy;
    return e.progress > 0
      ? `瞄准中：已积 ${e.progress} / 目标 ${e.max}（选正好凑满的炮弹！）`
      : `瞄准中：目标数字 ${e.max}（加起来正好等于 ${e.max} 就能打爆！）`;
  }
  return '选下方数字炮弹凑满敌车生命值，打爆全部守卫去营救小动物！';
}

function hud() {
  $('hp').textContent = `♥ ${p.hp}/100`;
  $('bar').style.width = p.hp + '%';
  $('level').textContent = `第${save.n}关 · ${innerWidth > 560 ? info.name + ' ' : ''}${wave}/3`;
  const wBtn = $('wallet');
  wBtn.textContent = `¥ ${(save.cash / 100).toFixed(2)} · 仓库`;
  const lowPaidAmmo = info.deck.some((v) => !SHELL_TYPES[v].free && getStock(v) === 0);
  wBtn.classList.toggle('pulse', lowPaidAmmo && save.cash >= 100);

  $('special').hidden = save.n < 2;
  $('special').disabled = p.charge < 100;
  $('special').textContent = p.charge >= 100 ? '❄️ 冰冻护盾波' : `❄️ ${p.charge}%`;

  if (!ready) {
    $('hint').innerHTML = '<b data-ga-copy="title">坦克小队</b><span data-ga-copy="subtitle">凑满敌车数字打爆它，听方位救动物赢人民币！</span>';
    return;
  }
  $('hint').textContent = perkTime
    ? `选一个战地帮手 · ${Math.ceil(perkTime - t)} 秒后自动装备`
    : hiddenInGrass()
      ? '躲在草丛里啦，敌人看不见你'
      : missionHint();
}

function btn(where, title, action, gold = false) {
  const b = document.createElement('button');
  b.textContent = title;
  if (gold) b.className = 'gold';
  b.onclick = () => {
    b.blur();
    action();
  };
  where.append(b);
  return b;
}

function offerPerks(previous = []) {
  const choices = perks.map((_, i) => i).filter((i) => !has(i));
  if (!choices.length) return;
  perkTime = t + 5;
  for (let j = 0; j < Math.min(3, choices.length); j++) {
    const i = previous[j] ?? choices.splice(Math.floor(Math.random() * choices.length), 1)[0];
    btn(offer, perks[i], () => {
      buffs[i] = 1;
      if (i === 3) repair(45);
      if (i === 8) {
        const best = info.deck[info.deck.length - 1];
        save.ammo[best] = (save.ammo[best] || 0) + 3;
        store();
        renderRack();
      }
      offer.replaceChildren();
      perkTime = 0;
      notify('装备了 ' + perks[i]);
      AUDIO.playSfx('sfx-select', 0.7);
    }, j === 0);
  }
}

function show(title, desc) {
  resetControls();
  panel.replaceChildren();
  const h = document.createElement('h2');
  const s = document.createElement('p');
  h.textContent = title;
  s.textContent = desc;
  panel.append(h, s);
  if (!panel.open) panel.showModal();
}

function resume() {
  panel.close();
  document.activeElement?.blur();
}

function makeBillChip(bill) {
  const chip = document.createElement('span');
  chip.className = `rmb-chip ${bill.kind}`;
  chip.style.background = bill.bg;
  chip.textContent = bill.label;
  return chip;
}

function makeWalletStrip() {
  const wrap = document.createElement('div');
  wrap.className = 'wallet-strip';
  const lead = document.createElement('b');
  lead.textContent = `我的钱包 ${money(save.cash)}：`;
  wrap.append(lead);
  const bills = splitToBills(save.cash);
  if (!bills.length) {
    wrap.append('空空如也，去营救小动物赢人民币吧！');
  } else {
    bills.slice(0, 10).forEach((b) => wrap.append(makeBillChip(b)));
    if (bills.length > 10) wrap.append(` 等共 ${bills.length} 张/枚`);
  }
  return wrap;
}

function shop(highlightPower = null) {
  unlock();
  show('炮弹仓库 · 用真实人民币买炮弹', '选一种炮弹箱或补给，用真实面额的纸币和硬币付款吧！');
  AUDIO.playVoice('v-shop-open', { cooldownMs: 4000 });
  panel.append(makeWalletStrip());

  const grid = document.createElement('div');
  grid.className = 'shop-grid';

  for (const power of unlockedShopShells(save.n)) {
    const spec = SHELL_TYPES[power];
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'shop-card';
    if (highlightPower === power) card.style.borderColor = '#e63946';
    card.disabled = save.cash < spec.price;

    const top = document.createElement('div');
    top.className = 'card-top';
    const orb = document.createElement('span');
    orb.className = 'card-orb';
    orb.style.background = spec.color;
    orb.textContent = `+${power}`;
    const name = document.createElement('b');
    name.textContent = `${spec.name} ×${spec.pack}发`;
    top.append(orb, name);

    const meta = document.createElement('span');
    meta.className = 'card-meta';
    meta.textContent = `仓库现有 ${getStock(power)} 发`;

    const priceTag = document.createElement('span');
    priceTag.className = 'card-price';
    priceTag.textContent = money(spec.price);

    card.append(top, meta, priceTag);
    card.onclick = () => checkout(`${spec.name} ×${spec.pack}发`, spec.price, () => {
      save.ammo[power] = (save.ammo[power] || 0) + spec.pack;
      if (info.deck.includes(power)) selectedShell = power;
      renderRack();
    });
    grid.append(card);
  }

  const extras = [
    { icon: '🔧', title: '满血维修 +40', price: 200, apply: () => repair(40), meta: `当前血量 ${p.hp}/100` },
    { icon: '🛡️', title: '能量护盾 15秒', price: 300, apply: () => { p.shield += 15; }, meta: '保护坦克不受伤' },
  ];
  for (const ex of extras) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'shop-card';
    card.disabled = save.cash < ex.price;
    const top = document.createElement('div');
    top.className = 'card-top';
    top.textContent = `${ex.icon} ${ex.title}`;
    const meta = document.createElement('span');
    meta.className = 'card-meta';
    meta.textContent = ex.meta;
    const priceTag = document.createElement('span');
    priceTag.className = 'card-price';
    priceTag.textContent = money(ex.price);
    card.append(top, meta, priceTag);
    card.onclick = () => checkout(ex.title, ex.price, ex.apply);
    grid.append(card);
  }

  panel.append(grid);
  btn(panel, completed ? '返回结算' : '返回战场', completed ? victory : resume, true);
}

function checkout(title, price, apply) {
  const placed = [];

  const redraw = () => {
    const given = placed.reduce((s, b) => s + b.value, 0);
    const diff = given - price;
    show(`收银台 · ${title}`, '点击下方真实人民币纸币或硬币放到柜台付款（可付大面额找零）');

    const box = document.createElement('div');
    box.className = 'checkout-summary';

    const row = document.createElement('div');
    row.className = 'money-row';
    row.innerHTML = `<span>价格：<b>${money(price)}</b></span><span>钱包：<b>${money(save.cash)}</b></span><span>已放：<b>${money(given)}</b></span>`;
    box.append(row);

    const status = document.createElement('div');
    if (diff >= 0) {
      status.className = 'status-ok';
      if (diff === 0) {
        status.textContent = '金额刚刚好，点「确认付款」带走炮弹吧！';
      } else {
        const changeBills = splitToBills(diff).map((b) => b.label).join(' + ');
        status.textContent = `付够啦！找回零钱 ${money(diff)}（${changeBills}）`;
      }
    } else {
      status.className = 'status-need';
      status.textContent = `还差 ${money(-diff)}，继续放纸币或硬币吧`;
    }
    box.append(status);

    const tray = document.createElement('div');
    tray.className = 'tray-bills';
    if (!placed.length) {
      const tip = document.createElement('small');
      tip.textContent = '（点击下面的人民币放到这里）';
      tray.append(tip);
    } else {
      placed.forEach((b, idx) => {
        const chip = makeBillChip(b);
        chip.title = '点一下拿回';
        chip.style.cursor = 'pointer';
        chip.onclick = () => {
          placed.splice(idx, 1);
          AUDIO.playSfx('sfx-select', 0.45);
          redraw();
        };
        tray.append(chip);
      });
    }
    box.append(tray);
    panel.append(box);

    const rmbGrid = document.createElement('div');
    rmbGrid.className = 'rmb-grid';
    for (const bill of RMB_BILLS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `rmb-btn ${bill.kind}`;
      b.style.background = bill.bg;
      b.disabled = given + bill.value > save.cash;
      const val = document.createElement('span');
      val.className = 'rmb-val';
      val.textContent = bill.label;
      const sub = document.createElement('span');
      sub.className = 'rmb-sub';
      sub.textContent = bill.sub;
      b.append(val, sub);
      b.onclick = () => {
        placed.push(bill);
        AUDIO.playSfx('sfx-coin', 0.5);
        redraw();
      };
      rmbGrid.append(b);
    }
    panel.append(rmbGrid);

    btn(panel, '重放零钱', () => {
      placed.length = 0;
      redraw();
    });
    btn(panel, '返回仓库', () => shop());
    const confirmBtn = btn(panel, '确认付款', () => {
      const rest = pay(save.cash, price, given);
      if (rest === null) return;
      save.cash = rest;
      apply();
      store();
      AUDIO.playSfx('sfx-coin', 0.9);
      AUDIO.playVoice(diff > 0 ? 'v-buy-change' : 'v-buy-ok', { force: true });
      notify(diff > 0 ? `买到 ${title}！找回 ${money(diff)}` : `买到 ${title}！装进炮仓啦`);
      if (completed) victory();
      else resume();
      hud();
    }, true);
    confirmBtn.disabled = given < price;
  };

  redraw();
}

function pauseGame() {
  show(
    `坦克小队 · 第 ${save.n} 关 ${info.name}`,
    '选下方数字炮弹（或按键盘 1~4），加起来正好等于敌车数字就能打爆！打超会弹回 0。打完听方位提示绕风车救出小动物，赚真实人民币去仓库买大炮弹！',
  );
  btn(panel, '继续冒险', resume, true);
  btn(panel, save.sound ? '🔊 声音：开' : '🔇 声音：关', () => {
    save.sound = !save.sound;
    if (!save.sound) AUDIO.stopVoice();
    store();
    pauseGame();
  });
  btn(panel, '🛒 炮弹仓库', () => shop());
  btn(panel, '🏠 我的基地', () => base(pauseGame));
  if (!canSave) panel.append('当前浏览器无法保存进度');
}

const buildings = ['车库', '动物乐园', '修理厂', '金币银行', '火箭塔', '实验室'];
function base(back) {
  show(
    '我的玩具基地',
    save.homes.length
      ? save.homes.map((i) => ['🏠', '🎪', '🏭', '🏦', '🚀', '🔬'][i] + buildings[i]).join('　')
      : '救出小伙伴、赚取真实人民币，扩建你的玩具基地！',
  );
  for (const id of save.friends) {
    btn(panel, pals[id] + (save.names[id] || talents[id]), () => {
      save.pal = id;
      store();
      base(back);
    }, id === save.pal);
  }
  if (save.pal >= 0) {
    btn(panel, '给伙伴起名', () => {
      const name = prompt('伙伴的新名字（最多六个字）', save.names[save.pal] || '');
      if (name?.trim()) {
        save.names[save.pal] = name.trim().slice(0, 6);
        store();
        base(back);
      }
    });
  }
  panel.append(document.createElement('br'));
  const k = save.homes.length;
  const cost = 500 + 500 * k;
  if (k < buildings.length) {
    const b = btn(panel, `建${buildings[k]} · ${money(cost)}`, () => {
      save.cash -= cost;
      save.homes.push(k);
      store();
      AUDIO.playSfx('sfx-coin', 0.8);
      base(back);
    });
    b.disabled = save.cash < cost;
  }
  btn(panel, '返回', back, true);
}

function victory() {
  show(
    save.n === 12 ? '🎉 玩具岛全部得救啦！' : `🎉 第 ${save.n} 关 · ${info.name} 胜利！`,
    `钱包现有 ${money(save.cash)}，快去炮弹仓库用人民币补货，准备挑战下一关吧！`,
  );
  panel.append(makeWalletStrip());
  btn(panel, '🛒 去炮弹仓库买炮弹', () => shop(), true);
  btn(panel, save.n === 12 ? '再探玩具岛' : `出发 · 第 ${save.n + 1} 关 ${places[save.n]}`, () => {
    save.n = (save.n % 12) + 1;
    save.won = false;
    store();
    completed = false;
    resume();
    begin();
    ready = true;
    notify(`第 ${save.n} 关 · ${info.name} 出发！`);
  });
  btn(panel, '🏠 我的基地', () => base(victory));
}

function finish() {
  completed = true;
  clearTime = 0;
  const clearBonus = (save.homes.includes(3) ? 500 : 200) + drops.reduce((s, d) => s + (d.cash || 0), 0);
  save.cash += clearBonus;
  save.wins++;
  save.won = true;
  store();
  AUDIO.playSfx('sfx-win', 0.85);
  AUDIO.playVoice('v-stage-win', { force: true });
  victory();
}

let prev = 0;
function frame(now) {
  const dt = Math.min(0.035, (now - prev) / 1000);
  prev = now;
  if (!panel.open) {
    if (ready) tick(dt);
    draw();
  }
  requestAnimationFrame(frame);
}

resize();
window.onresize = resize;
bindControls();
begin();
requestAnimationFrame(frame);
if (save.won) {
  completed = true;
  draw();
  victory();
}

window.__GA__ = {
  version: 2,
  state: () => ({
    level: save.n,
    wave,
    hp: p.hp,
    cash: save.cash,
    shell: selectedShell,
    ammo: { ...save.ammo },
    enemies: enemies.map((e) => ({ progress: e.progress, max: e.max })),
    rescueDir: rescueMission?.dir?.label || null,
    time: t,
  }),
  status: () => (completed ? 'won' : 'playing'),
  progress: () => (completed ? 1 : (wave - 1) / 3),
  reset() {
    resume();
    ready = completed = false;
    begin();
    $('fire').firstElementChild.dataset.gaPrompt = 'fire';
    draw();
    return this.state();
  },
};
