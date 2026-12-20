// 算术坦克大战 · 主控逻辑（HUD、模式切换、元角分补给站、触屏/键盘绑定）

import { createTankAudio } from './audio.js';
import { createTankEngine } from './tank-engine.js';
import {
  MODES,
  SHAPE_LIST,
  SHOP_ITEMS,
  formatMoney,
  generateWave,
  loadUpgrades,
  loadWalletJiao,
  saveUpgrades,
  saveWalletJiao,
} from './levels.js';

const app = document.getElementById('app');
const confettiLayer = document.getElementById('confetti');
const audio = createTankAudio();

const state = {
  modeId: 'calc20',
  wave: null,
  stars: 0,
  streak: 0,
  walletJiao: loadWalletJiao(),
  upgrades: loadUpgrades(),
  selectedShape: 'circle',
  loadedAmmo: null,
  shopOpen: false,
  buyingItemId: null,
  paidJiao: 0,
};

let engine = null;
let toastTimer = null;

function launchConfetti() {
  confettiLayer.innerHTML = '';
  const colors = ['#F59E0B', '#38B000', '#0EA5E9', '#EC4899', '#8B5CF6'];
  for (let i = 0; i < 28; i += 1) {
    const piece = document.createElement('span');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.top = `${-10 - Math.random() * 20}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.animationDelay = `${Math.random() * 0.25}s`;
    confettiLayer.appendChild(piece);
  }
  setTimeout(() => { confettiLayer.innerHTML = ''; }, 1400);
}

function showToast(text, kind = 'good') {
  const el = document.getElementById('toastBanner');
  if (!el) return;
  el.textContent = text;
  el.className = `toast-banner show ${kind}`;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.className = 'toast-banner';
  }, 1900);
}

function renderShell() {
  app.innerHTML = `
    <header class="topbar">
      <div class="top-left">
        <a class="back-btn" href="../../index.html">← 返回合集</a>
        <h1 class="brand-title">🚀 算术坦克大战</h1>
      </div>
      <div class="top-right">
        <span class="wallet-pill" id="walletPill">🪙 零花钱：${formatMoney(state.walletJiao)}</span>
        <button type="button" class="shop-btn" id="openShopBtn">🏪 元角分补给站</button>
        <button type="button" class="icon-btn" id="voiceBtn">🔊 语音开</button>
        <button type="button" class="icon-btn" id="sfxBtn">🎵 音效开</button>
      </div>
    </header>

    <nav class="mode-tabs" id="modeTabs" aria-label="知识点模式"></nav>

    <section class="mission-bar" aria-live="polite">
      <div class="mission-main">
        <span class="mission-badge" id="missionBadge"></span>
        <div class="mission-text" id="missionTitle"></div>
        <div class="mission-sub" id="missionSub"></div>
      </div>
      <div class="mission-stats">
        <span class="stat-chip" id="starChip">⭐ 0</span>
        <span class="stat-chip" id="streakChip">🔥 连胜 0</span>
        <button type="button" class="mini-btn" id="readAgainBtn">📢 读题</button>
        <button type="button" class="mini-btn" id="nextWaveBtn">🔄 换新题</button>
      </div>
    </section>

    <section class="stage-card">
      <div class="canvas-wrap">
        <canvas id="tankCanvas" aria-label="坦克大战游戏画布"></canvas>
        <div id="toastBanner" class="toast-banner" role="status"></div>
      </div>
      <div id="ammoBar" class="ammo-bar"></div>
    </section>

    <section class="controls-panel" aria-label="坦克操控区">
      <div class="dpad" id="dpad">
        <button type="button" class="dpad-btn dpad-up" data-dir="up" aria-label="向上移动">⬆️</button>
        <button type="button" class="dpad-btn dpad-left" data-dir="left" aria-label="向左移动">⬅️</button>
        <div class="dpad-center" aria-hidden="true">🧭</div>
        <button type="button" class="dpad-btn dpad-right" data-dir="right" aria-label="向右移动">➡️</button>
        <button type="button" class="dpad-btn dpad-down" data-dir="down" aria-label="向下移动">⬇️</button>
      </div>
      <div class="control-help">
        <div><strong>电脑</strong>：方向键 / WASD 移动，<strong>空格</strong>开炮</div>
        <div><strong>平板/手机</strong>：用方向键开坦克，或直接<strong>点目标</strong>自动瞄准发射！</div>
      </div>
      <div class="action-pad">
        <button type="button" class="fire-btn" id="fireBtn">
          <span>💥</span>
          <span>开炮</span>
        </button>
      </div>
    </section>

    <div id="shopRoot"></div>
  `;
}

function renderModeTabs() {
  const container = document.getElementById('modeTabs');
  container.innerHTML = MODES.map(
    (m) => `
      <button type="button" class="mode-tab ${m.id === state.modeId ? 'active' : ''}" data-mode="${m.id}">
        <span>${m.icon}</span>
        <span>${m.name}</span>
      </button>
    `
  ).join('');
}

function renderHUD() {
  const mode = MODES.find((m) => m.id === state.modeId) || MODES[0];
  document.getElementById('missionBadge').textContent = mode.badge;
  document.getElementById('missionTitle').textContent = state.wave?.title || '';
  document.getElementById('missionSub').textContent = state.wave?.sub || '';
  document.getElementById('starChip').textContent = `⭐ ${state.stars}`;
  document.getElementById('streakChip').textContent = `🔥 连胜 ${state.streak}`;
  document.getElementById('walletPill').textContent = `🪙 零花钱：${formatMoney(state.walletJiao)}`;
  renderAmmoBar();
}

function renderAmmoBar() {
  const bar = document.getElementById('ammoBar');
  if (state.modeId === 'shapes') {
    bar.innerHTML = SHAPE_LIST.map(
      (s, i) => `
        <button type="button" class="ammo-btn ${state.selectedShape === s.id ? 'active' : ''}" data-shape="${s.id}">
          <span>${s.icon}</span>
          <span>${s.name}弹 (${i + 1})</span>
        </button>
      `
    ).join('');
  } else if (state.modeId === 'make10') {
    bar.innerHTML = `
      <span class="stat-chip">
        ${state.loadedAmmo === null ? '📦 当前未装弹：请开车撞向下方数字炮弹箱' : `🎯 已装填【${state.loadedAmmo}】号炮弹，快瞄准 Boss 开炮！`}
      </span>
    `;
  } else {
    const ownedNames = SHOP_ITEMS.filter((i) => state.upgrades.includes(i.id)).map((i) => `${i.icon}${i.name}`);
    bar.innerHTML = ownedNames.length
      ? `<span class="stat-chip">已装备：${ownedNames.join(' · ')}</span>`
      : '<span class="stat-chip">💡 赢硬币可去「元角分补给站」买双发炮管和护盾！</span>';
  }
}

function startNewWave(shouldSpeak = true) {
  state.wave = generateWave(state.modeId);
  state.loadedAmmo = null;
  engine.loadWave(state.wave);
  renderModeTabs();
  renderHUD();
  if (shouldSpeak) audio.speak(state.wave.voice);
}

function renderShopModal() {
  const root = document.getElementById('shopRoot');
  if (!state.shopOpen) {
    root.innerHTML = '';
    return;
  }

  const targetItem = SHOP_ITEMS.find((i) => i.id === state.buyingItemId);
  const canCheckout = targetItem && state.paidJiao >= targetItem.priceJiao && state.walletJiao >= state.paidJiao;

  root.innerHTML = `
    <div class="modal-backdrop" id="shopBackdrop">
      <div class="modal-card" role="dialog" aria-modal="true" aria-label="元角分补给站">
        <div class="modal-head">
          <h2>🏪 元角分补给站</h2>
          <button type="button" class="mini-btn" id="closeShopBtn">✕ 关闭</button>
        </div>
        <p style="margin:0 0 12px;font-weight:700;color:#64748B;">
          当前钱包共有 <strong style="color:#B45309;">${formatMoney(state.walletJiao)}</strong>（1元 = 10角，和《绘本捉迷藏》零花钱互通哦！）
        </p>

        <div class="shop-grid">
          ${SHOP_ITEMS.map((item) => {
            const owned = state.upgrades.includes(item.id);
            const selected = state.buyingItemId === item.id;
            return `
              <div class="shop-item ${owned ? 'owned' : ''} ${selected ? 'selected' : ''}">
                <div class="shop-item-icon">${item.icon}</div>
                <div class="shop-item-name">${item.name}</div>
                <div class="shop-item-price">${formatMoney(item.priceJiao)}</div>
                <div class="shop-item-desc">${item.desc}</div>
                <button type="button" class="mini-btn" data-select-item="${item.id}" ${owned ? 'disabled' : ''}>
                  ${owned ? '✅ 已装备' : selected ? '正在凑钱' : '选这个'}
                </button>
              </div>
            `;
          }).join('')}
        </div>

        ${
          targetItem
            ? `
          <div class="pay-box">
            <div style="font-weight:900;color:#78350F;font-size:16px;">
              购买【${targetItem.name}】需要 <strong>${formatMoney(targetItem.priceJiao)}</strong>，你已放入：<strong>${formatMoney(state.paidJiao)}</strong>
            </div>
            <div class="coin-row">
              <button type="button" class="coin-btn" data-add-coin="1">+ 1角</button>
              <button type="button" class="coin-btn" data-add-coin="5">+ 5角</button>
              <button type="button" class="coin-btn yuan" data-add-coin="10">+ 1元</button>
              <button type="button" class="mini-btn" id="resetPayBtn">🔄 重放硬币</button>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
              <span style="font-size:13px;font-weight:800;color:#92400E;">
                ${
                  state.paidJiao < targetItem.priceJiao
                    ? `还差 ${formatMoney(targetItem.priceJiao - state.paidJiao)}`
                    : state.paidJiao === targetItem.priceJiao
                    ? '🎉 刚刚好！点击结账装备吧！'
                    : `多付了 ${formatMoney(state.paidJiao - targetItem.priceJiao)}，结账会自动找零！`
                }
              </span>
              <button type="button" class="primary-btn" id="confirmBuyBtn" ${canCheckout ? '' : 'disabled'}>
                ✅ 结账装备
              </button>
            </div>
          </div>
        `
            : '<div class="pay-box" style="text-align:center;font-weight:800;color:#92400E;">👆 先点选一件未装备的道具，再用 1角 / 5角 / 1元 硬币亲手凑钱购买！</div>'
        }
      </div>
    </div>
  `;
}

function bindEvents() {
  // 模式切换
  document.getElementById('modeTabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-mode]');
    if (!btn) return;
    audio.unlock();
    state.modeId = btn.getAttribute('data-mode');
    startNewWave(true);
  });

  // 图形切弹
  document.getElementById('ammoBar').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-shape]');
    if (!btn) return;
    audio.unlock();
    state.selectedShape = btn.getAttribute('data-shape');
    engine.setSelectedShape(state.selectedShape);
    audio.playPickup();
    renderAmmoBar();
  });

  // 顶部按钮
  document.getElementById('voiceBtn').addEventListener('click', (e) => {
    audio.unlock();
    const on = audio.toggleVoice();
    e.currentTarget.textContent = on ? '🔊 语音开' : '🔇 语音关';
  });

  document.getElementById('sfxBtn').addEventListener('click', (e) => {
    audio.unlock();
    const on = audio.toggleSfx();
    e.currentTarget.textContent = on ? '🎵 音效开' : '🔇 音效关';
  });

  document.getElementById('readAgainBtn').addEventListener('click', () => {
    audio.unlock();
    if (state.wave) audio.speak(state.wave.voice);
  });

  document.getElementById('nextWaveBtn').addEventListener('click', () => {
    audio.unlock();
    startNewWave(true);
  });

  // 补给站
  document.getElementById('openShopBtn').addEventListener('click', () => {
    audio.unlock();
    state.shopOpen = true;
    state.paidJiao = 0;
    const firstUnowned = SHOP_ITEMS.find((i) => !state.upgrades.includes(i.id));
    state.buyingItemId = firstUnowned ? firstUnowned.id : null;
    renderShopModal();
    audio.speak('欢迎来到元角分补给站，用硬币凑钱买装备吧！');
  });

  document.getElementById('shopRoot').addEventListener('click', (e) => {
    if (e.target.id === 'shopBackdrop' || e.target.id === 'closeShopBtn') {
      state.shopOpen = false;
      renderShopModal();
      return;
    }
    const sel = e.target.closest('[data-select-item]');
    if (sel) {
      state.buyingItemId = sel.getAttribute('data-select-item');
      state.paidJiao = 0;
      renderShopModal();
      return;
    }
    const coinBtn = e.target.closest('[data-add-coin]');
    if (coinBtn) {
      const add = Number(coinBtn.getAttribute('data-add-coin'));
      if (state.paidJiao + add > state.walletJiao) {
        audio.playHitBounce();
        audio.speak('零花钱还不够这么多，再去打几关赚硬币吧！');
        return;
      }
      state.paidJiao += add;
      audio.playCoin();
      renderShopModal();
      return;
    }
    if (e.target.id === 'resetPayBtn') {
      state.paidJiao = 0;
      renderShopModal();
      return;
    }
    if (e.target.id === 'confirmBuyBtn') {
      const item = SHOP_ITEMS.find((i) => i.id === state.buyingItemId);
      if (!item || state.paidJiao < item.priceJiao || state.walletJiao < item.priceJiao) return;
      const change = state.paidJiao - item.priceJiao;
      state.walletJiao -= item.priceJiao;
      saveWalletJiao(state.walletJiao);
      if (!state.upgrades.includes(item.id)) {
        state.upgrades.push(item.id);
        saveUpgrades(state.upgrades);
        engine.setUpgrades(state.upgrades);
      }
      state.paidJiao = 0;
      state.buyingItemId = null;
      audio.playBuy();
      launchConfetti();
      audio.speak(
        change > 0
          ? `购买成功！已装备${item.name}，找零${formatMoney(change)}！`
          : `刚刚好！购买成功，已装备${item.name}！`
      );
      renderHUD();
      renderShopModal();
    }
  });

  // 触屏 D-Pad
  const dpad = document.getElementById('dpad');
  const bindHold = (btn, dir) => {
    const startHold = (ev) => {
      ev.preventDefault();
      audio.unlock();
      btn.classList.add('pressed');
      engine.setDirection(dir, true);
    };
    const endHold = () => {
      btn.classList.remove('pressed');
      engine.setDirection(dir, false);
    };
    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointerleave', endHold);
    btn.addEventListener('pointercancel', endHold);
  };
  dpad.querySelectorAll('[data-dir]').forEach((btn) => bindHold(btn, btn.getAttribute('data-dir')));

  // 开炮按钮
  const fireBtn = document.getElementById('fireBtn');
  fireBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    fireBtn.classList.add('pressed');
    engine.fire();
  });
  const releaseFire = () => fireBtn.classList.remove('pressed');
  fireBtn.addEventListener('pointerup', releaseFire);
  fireBtn.addEventListener('pointerleave', releaseFire);
  fireBtn.addEventListener('pointercancel', releaseFire);

  // 点击画布自动瞄准开炮
  const canvas = document.getElementById('tankCanvas');
  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    engine.aimAndActAt(e.clientX, e.clientY);
  });

  // 键盘控制
  const keyMap = {
    ArrowUp: 'up', KeyW: 'up',
    ArrowDown: 'down', KeyS: 'down',
    ArrowLeft: 'left', KeyA: 'left',
    ArrowRight: 'right', KeyD: 'right',
  };
  window.addEventListener('keydown', (e) => {
    if (state.shopOpen) {
      if (e.key === 'Escape') {
        state.shopOpen = false;
        renderShopModal();
      }
      return;
    }
    if (e.code in keyMap) {
      e.preventDefault();
      audio.unlock();
      engine.setDirection(keyMap[e.code], true);
    } else if (e.code === 'Space') {
      e.preventDefault();
      audio.unlock();
      engine.fire();
    } else if (state.modeId === 'shapes' && ['Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) {
      const idx = Number(e.code.replace('Digit', '')) - 1;
      if (SHAPE_LIST[idx]) {
        state.selectedShape = SHAPE_LIST[idx].id;
        engine.setSelectedShape(state.selectedShape);
        audio.playPickup();
        renderAmmoBar();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code in keyMap) {
      engine.setDirection(keyMap[e.code], false);
    }
  });
}

function init() {
  renderShell();
  const canvas = document.getElementById('tankCanvas');
  engine = createTankEngine(canvas, {
    onShoot: () => audio.playShoot(),
    onBounce: () => audio.playHitBounce(),
    onPickup: (val) => {
      audio.playPickup();
      showToast(`已装填【${val}】号炮弹！`, 'good');
    },
    onAmmoState: (val) => {
      state.loadedAmmo = val;
      renderAmmoBar();
    },
    onToast: (msg, kind) => showToast(msg, kind),
    onHitCorrect: (msg) => {
      audio.playHitGood();
      showToast(msg, 'good');
    },
    onWaveClear: (clearedWave) => {
      const bonus = state.upgrades.includes('shield') ? 2 : 0;
      const earned = (clearedWave.rewardJiao || 3) + bonus;
      state.stars += 1;
      state.streak += 1;
      state.walletJiao += earned;
      saveWalletJiao(state.walletJiao);
      audio.playHitGood();
      launchConfetti();
      showToast(`🎉 过关！赢得 ${formatMoney(earned)}`, 'good');
      audio.speak(clearedWave.successVoice);
      renderHUD();
      setTimeout(() => {
        if (state.wave === clearedWave) {
          startNewWave(true);
        }
      }, 1750);
    },
  });

  engine.setUpgrades(state.upgrades);
  engine.setSelectedShape(state.selectedShape);
  bindEvents();
  startNewWave(false);
  engine.start();
}

init();
