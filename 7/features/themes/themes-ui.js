/*
features/themes/themes-ui.js
Додана підтримка реального зображення шапки Діда Мороза над кнопкою "Тема".
- Якщо в проекті є файл features/themes/santa-hat.png (або .webp/.svg), він буде виведений над кнопкою так, ніби шапка надягнута.
- Шапка відображається лише для теми "christmas" і автоматично прибирається для інших тем або при скиданні.
- Збереження теми в localStorage (ключ: wheelTheme).
- Самодостатній модуль: створює кнопку, dropdown, overlay і snow.
*/
(function () {
  'use strict';

  const qs = (sel, root = document) => (root || document).querySelector(sel);
  const qsa = (sel, root = document) => Array.from((root || document).querySelectorAll(sel));
  const LS_KEY = 'wheelTheme';

  const THEMES = {
    christmas: {
      id: 'christmas',
      label: 'Різдво',
      backgroundColor: '#001F3F', // Темно-синій замість блакитного
      colors: ['#FFFFFF', '#EFE2CE', '#D5ECEB', '#E4E4E4', '#F6FFFF'],
      brightness: 0.95,
      saturation: 0,
      speed: 7,
      grain: 0.0
    },
    green: {
      id: 'green',
      label: 'Зелена',
      backgroundColor: '#0b6640',
      colors: ['#2A4235', '#769E7A', '#B2C9AB', '#E5E5E5', '#C4DDC5'],
      brightness: 1.08,
      saturation: 4,
      speed: 6,
      grain: 0
    },
    yellow: {
      id: 'yellow',
      label: 'Жовта',
      backgroundColor: '#2a1f00',
      colors: ['#FFC600', '#AD6C1F', '#4CB4BB', '#835C51', '#836803'],
      brightness: 1.06,
      saturation: 6,
      speed: 9,
      grain: 0.18
    }
  };

  const ICONS = {
    tree: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2l3.1 4.5L19 8l-4.5 3.2L15.6 16 12 13.6 8.4 16l1.1-4.8L5 8l3.9-1.5L12 2zM7 20h10v2H7v-2z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M20.6 3.4c-3.3 3.3-7.6 6.1-12.5 7.1-1 .2-1.8.9-2.1 1.9L4 18l6.6-1c1-.3 1.7-1.1 1.9-2.1 1-4.9 3.8-9.2 7.1-12.5 0 0 .4-.4.9 0 .5.4.1.9.1.9z"/></svg>',
    stars: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path fill="currentColor" d="M12 2l1.9 5.8L20 9l-4 3 1 6-5-3-5 3 1-6-4-3 6.1-1.2L12 2z"/></svg>'
  };

  // ---------- Snow ----------
  const snow = {
    particles: [],
    raf: null,
    running: false
  };

  function createSnowflake() {
    const sizes = ['xs', 'sm', 'md', 'lg', 'xl', 'xxl'];
    const size = sizes[Math.floor(Math.random() * sizes.length)];
    const snowflake = document.createElement('div');
    snowflake.className = `snowflake size-${size}`;
    
    const startX = Math.random() * window.innerWidth;
    const duration = 10 + Math.random() * 20;
    const delay = Math.random() * 5;
    const swingDuration = 3 + Math.random() * 4;
    
    snowflake.style.left = startX + 'px';
    snowflake.style.top = '-20px';
    snowflake.style.animation = `fall ${duration}s linear ${delay}s infinite, swing ${swingDuration}s ease-in-out ${delay}s infinite`;
    
    return snowflake;
  }

  function createStarSnowflake() {
    const snowflake = document.createElement('div');
    snowflake.className = 'snowflake-star';
    snowflake.innerHTML = '❄';
    snowflake.style.fontSize = (8 + Math.random() * 12) + 'px';
    
    const startX = Math.random() * window.innerWidth;
    const duration = 15 + Math.random() * 25;
    const delay = Math.random() * 5;
    const floatDuration = 4 + Math.random() * 3;
    
    snowflake.style.left = startX + 'px';
    snowflake.style.top = '-30px';
    snowflake.style.animation = `fall ${duration}s linear ${delay}s infinite, float ${floatDuration}s ease-in-out ${delay}s infinite`;
    
    return snowflake;
  }

  function initSnow(count = 50) {
    const snowContainer = document.createElement('div');
    snowContainer.id = 'snowContainer';
    snowContainer.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      height: 100%;
      pointer-events: none;
      z-index: 1000;
    `;
    document.body.appendChild(snowContainer);

    for (let i = 0; i < count; i++) {
      const snowflake = Math.random() > 0.7 ? createStarSnowflake() : createSnowflake();
      snowContainer.appendChild(snowflake);
      snow.particles.push(snowflake);
    }
  }

  function startSnow() {
    if (snow.running) return;
    snow.running = true;
    initSnow(60); // Більше сніжинок для кращого ефекту
  }

  function stopSnow() {
    if (snow.raf) cancelAnimationFrame(snow.raf);
    snow.running = false;
    snow.particles.forEach(particle => {
      if (particle.parentNode) {
        particle.parentNode.removeChild(particle);
      }
    });
    snow.particles = [];
    
    const container = document.getElementById('snowContainer');
    if (container) {
      container.remove();
    }
  }

  // ---------- Overlay ----------
  function ensureOverlay() {
    let ov = qs('#themeOverlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'themeOverlay';
      ov.className = 'theme-overlay';
      ov.setAttribute('aria-hidden', 'true');
      document.body.insertBefore(ov, document.body.firstChild);
    }
    return ov;
  }

  function buildOverlayCSS(theme) {
    const cols = (theme.colors || []).slice(0, 5);
    const pos = ['8% 18%', '86% 28%', '52% 78%', '65% 12%', '22% 68%'];
    const spotSize = '55%';
    const spots = cols.map((c, i) => `radial-gradient(circle at ${pos[i]}, ${c} 0%, rgba(0,0,0,0) ${spotSize})`);
    const base = theme.backgroundColor || '#000';
    return `linear-gradient(${base}, ${base}), ${spots.join(', ')}`;
  }

  function applyOverlay(theme) {
    const ov = ensureOverlay();
    ov.style.backgroundImage = buildOverlayCSS(theme);
    ov.style.opacity = '1';
    ov.style.filter = `brightness(${theme.brightness ?? 1}) saturate(${1 + ((theme.saturation ?? 0) / 10)})`;
    ov.style.animation = `themeOverlayShift ${Math.max(6, theme.speed || 7)}s linear infinite`;
  }

  function clearOverlay() {
    const ov = qs('#themeOverlay');
    if (ov) {
      ov.style.backgroundImage = '';
      ov.style.animation = '';
      ov.style.filter = '';
      ov.style.opacity = '';
    }
  }

  // ---------- Hat insertion ----------
  const HAT_SRC = 'features/themes/santa-hat.png';

  function ensureHatOnButton(btn) {
    if (!btn) return;
    if (btn.querySelector('.santa-hat-img')) return;
    const img = document.createElement('img');
    img.className = 'santa-hat-img';
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.src = HAT_SRC;
    img.style.opacity = '0';
    img.onload = () => { img.style.opacity = '1'; };
    img.onerror = () => {
      try { img.remove(); } catch (e) {}
    };
    btn.appendChild(img);
  }

  function removeHatFromButton(btn) {
    if (!btn) return;
    const el = btn.querySelector('.santa-hat-img');
    if (el) el.remove();
  }

  // ---------- apply theme (overlay + snow + hat) ----------
  function applyTheme(key) {
    document.body.classList.remove('theme-christmas', 'theme-green', 'theme-yellow');
    if (key === 'christmas') document.body.classList.add('theme-christmas');
    if (key === 'green') document.body.classList.add('theme-green');
    if (key === 'yellow') document.body.classList.add('theme-yellow');

    const cfg = THEMES[key];
    if (cfg) applyOverlay(cfg);
    else clearOverlay();

    if (key === 'christmas') startSnow();
    else stopSnow();

    const btn = qs('.theme-btn');
    if (btn) {
      if (key === 'christmas') {
        ensureHatOnButton(btn);
      } else {
        removeHatFromButton(btn);
      }
    }

    if (key && key !== 'default') localStorage.setItem(LS_KEY, key);
    else localStorage.removeItem(LS_KEY);

    if (window.MODES_UI && typeof window.MODES_UI.updateStatus === 'function') window.MODES_UI.updateStatus();
  }

  function loadThemeOnStart() {
    const cur = localStorage.getItem(LS_KEY) || 'default';
    if (cur && cur !== 'default' && THEMES[cur]) {
      applyTheme(cur);
      const opt = qs(`.theme-option[data-theme="${cur}"]`);
      if (opt) opt.classList.add('selected');
    }
  }

  // ---------- UI init ----------
  document.addEventListener('DOMContentLoaded', () => {
    const tasksPanel = qs('.tasks-panel');
    if (!tasksPanel) return;

    let header = qs('.panel-header', tasksPanel);
    if (!header) {
      header = document.createElement('div');
      header.className = 'panel-header';
      const h2 = document.createElement('h2');
      h2.className = 'panel-title';
      h2.textContent = 'Завдання';
      header.appendChild(h2);
      const content = qs('.tasks-content', tasksPanel);
      tasksPanel.insertBefore(header, content || null);
    }
    let actions = qs('.panel-actions', header);
    if (!actions) {
      actions = document.createElement('div');
      actions.className = 'panel-actions';
      header.appendChild(actions);
    }

    const wrap = document.createElement('div');
    wrap.className = 'theme-menu-wrap';
    wrap.style.position = 'relative';
    actions.appendChild(wrap);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'theme-btn';
    btn.setAttribute('aria-haspopup', 'true');
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-label', 'Тема');
    btn.setAttribute('data-tooltip', 'Тема');
    btn.innerHTML = '<ion-icon name="moon-outline"></ion-icon>';
    wrap.appendChild(btn);

    const dd = document.createElement('div');
    dd.className = 'theme-dropdown';
    dd.style.display = 'none';
    dd.setAttribute('role', 'menu');
    wrap.appendChild(dd);

    function createOption(id) {
      const t = THEMES[id];
      const icon = id === 'christmas' ? ICONS.tree : (id === 'green' ? ICONS.leaf : ICONS.stars);
      const el = document.createElement('div');
      el.className = 'theme-option';
      el.tabIndex = 0;
      el.dataset.theme = id;
      el.setAttribute('role', 'menuitem');
      el.innerHTML = `<div class="opt-icon">${icon}</div><div class="opt-label"><div class="title">${t.label}</div><div class="sub">Застосувати тему «${t.label}»</div></div>`;
      return el;
    }

    dd.appendChild(createOption('christmas'));
    dd.appendChild(createOption('green'));
    dd.appendChild(createOption('yellow'));

    const resetRow = document.createElement('div');
    resetRow.className = 'theme-reset';
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'modes-small-btn';
    resetBtn.textContent = 'Скинути тему';
    resetBtn.setAttribute('aria-label', 'Скинути тему');
    resetRow.appendChild(resetBtn);
    dd.appendChild(resetRow);

    function openDropdown() {
      dd.style.display = 'block';
      dd.setAttribute('aria-hidden', 'false');
      btn.setAttribute('aria-expanded', 'true');
      const first = dd.querySelector('.theme-option');
      if (first) first.focus();
      document.addEventListener('click', outsideClick);
    }
    
    function closeDropdown() {
      dd.style.display = 'none';
      dd.setAttribute('aria-hidden', 'true');
      btn.setAttribute('aria-expanded', 'false');
      document.removeEventListener('click', outsideClick);
      btn.focus();
    }
    
    function outsideClick(e) { if (!wrap.contains(e.target)) closeDropdown(); }

    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      dd.style.display = (dd.style.display === 'block') ? 'none' : 'block';
      btn.setAttribute('aria-expanded', dd.style.display === 'block');
      if (dd.style.display === 'block') {
        const first = dd.querySelector('.theme-option');
        if (first) first.focus();
      }
    });

    document.addEventListener('click', (e) => { if (!wrap.contains(e.target)) closeDropdown(); });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { if (dd.style.display === 'block') { closeDropdown(); btn.focus(); } } });

    dd.addEventListener('click', (e) => {
      const opt = e.target.closest('.theme-option');
      if (!opt) return;
      const theme = opt.dataset.theme;
      applyTheme(theme);
      qsa('.theme-option', dd).forEach(o => o.classList.toggle('selected', o.dataset.theme === theme));
      closeDropdown();
      btn.focus();
    });

    dd.addEventListener('keydown', (e) => {
      const opt = e.target.closest('.theme-option');
      if (!opt) return;
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); opt.click(); }
    });

    resetBtn.addEventListener('click', () => {
      clearOverlay();
      stopSnow();
      qsa('.theme-option', dd).forEach(o => o.classList.remove('selected'));
      localStorage.removeItem('wheelTheme');
      removeHatFromButton(btn);
      closeDropdown();
      btn.focus();
    });

    const cur = localStorage.getItem('wheelTheme') || 'default';
    if (cur && cur !== 'default' && THEMES[cur]) {
      qsa('.theme-option', dd).forEach(o => o.classList.toggle('selected', o.dataset.theme === cur));
      applyTheme(cur);
    }

    window.THEMES_UI = {
      open: openDropdown,
      close: closeDropdown,
      apply: applyTheme,
      current: () => localStorage.getItem(LS_KEY) || 'default'
    };

    loadThemeOnStart();
  });
})();