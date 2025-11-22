(function () {
  'use strict';

  function qs(sel, root = document) { return root.querySelector(sel); }
  function qsa(sel, root = document) { return Array.from(root.querySelectorAll(sel)); }

  document.addEventListener('DOMContentLoaded', () => {
    const tasksPanel = qs('.tasks-panel');
    if (!tasksPanel) return;

    // find panel-header and panel-actions (create panel-actions if missing)
    let panelHeader = qs('.panel-header', tasksPanel);
    let panelActions = panelHeader ? qs('.panel-actions', panelHeader) : null;

    if (!panelHeader) {
      // if no header exists, create one at top of tasksPanel
      const header = document.createElement('div');
      header.className = 'panel-header';
      const title = document.createElement('h2');
      title.className = 'panel-title';
      title.textContent = 'Завдання';
      header.appendChild(title);
      // insert header before tasks-content
      const tasksContent = qs('.tasks-content', tasksPanel);
      tasksPanel.insertBefore(header, tasksContent || null);
      panelHeader = header;
    }

    if (!panelActions) {
      panelActions = document.createElement('div');
      panelActions.className = 'panel-actions';
      panelHeader.appendChild(panelActions);
    }

    const appendTo = panelActions;

    // create menu wrapper (three dots toggle)
    const menuWrap = document.createElement('div');
    menuWrap.className = 'modes-menu';

    // === TOGGLE BUTTON (three dots) ===
    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = 'modes-toggle';
    toggleBtn.title = 'Меню режимів';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.setAttribute('aria-haspopup', 'true');
    toggleBtn.setAttribute('aria-label', 'Меню режимів');
    toggleBtn.innerHTML = '<span aria-hidden="true">⋮</span>';
    menuWrap.appendChild(toggleBtn);

    // dropdown container (hidden by default)
    const dropdown = document.createElement('div');
    dropdown.className = 'modes-dropdown';
    dropdown.style.display = 'none';

    // Create a grid wrapper for neat two-column layout
    const grid = document.createElement('div');
    grid.className = 'modes-grid';

    // === ROW 1: Mode selection ===
    const row1 = document.createElement('div');
    row1.className = 'modes-row';

    const label1 = document.createElement('div');
    label1.className = 'modes-label';
    label1.innerHTML = '<strong>Режим</strong><small>Обробка після спіна</small>';
    row1.appendChild(label1);

    const controls1 = document.createElement('div');
    controls1.className = 'modes-controls';

    const wrapperRadios = document.createElement('div');
    wrapperRadios.className = 'modes-radio-group';

    const rStandard = document.createElement('label');
    rStandard.className = 'modes-radio-label';
    rStandard.innerHTML = `<input type="radio" name="wheelMode" value="standard" class="modes-radio"> <span class="modes-radio-text">Стандарт</span>`;

    const rRemove = document.createElement('label');
    rRemove.className = 'modes-radio-label';
    rRemove.innerHTML = `<input type="radio" name="wheelMode" value="remove" class="modes-radio"> <span class="modes-radio-text">Видаляти після вибору</span>`;

    wrapperRadios.appendChild(rStandard);
    wrapperRadios.appendChild(rRemove);
    controls1.appendChild(wrapperRadios);
    row1.appendChild(controls1);
    grid.appendChild(row1);

    // === ROW 2: Confirm toggle ===
    const row2 = document.createElement('div');
    row2.className = 'modes-row';

    const label2 = document.createElement('div');
    label2.className = 'modes-label';
    label2.innerHTML = '<strong>Підтверджувати</strong><small>Запит перед видаленням</small>';
    row2.appendChild(label2);

    const controls2 = document.createElement('div');
    controls2.className = 'modes-controls';

    // styled confirm toggle button (reuse modes-small-btn)
    const confirmToggle = document.createElement('button');
    confirmToggle.type = 'button';
    confirmToggle.className = 'modes-small-btn';
    confirmToggle.textContent = 'Вимкнути';
    confirmToggle.style.minWidth = '110px';
    controls2.appendChild(confirmToggle);
    row2.appendChild(controls2);
    grid.appendChild(row2);

    // === ROW 3: Undo button (make it full-width inside controls) ===
    const row3 = document.createElement('div');
    row3.className = 'modes-row';

    const label3 = document.createElement('div');
    label3.className = 'modes-label';
    label3.innerHTML = '<strong>Дії</strong><small>Швидкі дії</small>';
    row3.appendChild(label3);

    const controls3 = document.createElement('div');
    controls3.className = 'modes-controls';

    const undoBtn = document.createElement('button');
    undoBtn.type = 'button';
    undoBtn.className = 'modes-small-btn primary modes-undo-full';
    undoBtn.textContent = 'Undo останнього видалення';
    controls3.appendChild(undoBtn);

    row3.appendChild(controls3);
    grid.appendChild(row3);

    // status row (spans both columns visually via CSS)
    const statusRow = document.createElement('div');
    statusRow.className = 'modes-status-row';
    const status = document.createElement('div');
    status.className = 'modes-status-text';
    status.textContent = '';
    statusRow.appendChild(status);
    grid.appendChild(statusRow);

    dropdown.appendChild(grid);
    menuWrap.appendChild(dropdown);
    appendTo.appendChild(menuWrap);

    // create or reuse empty message element under tasks-content
    const tasksContent = qs('.tasks-content', tasksPanel) || tasksPanel;
    let emptyEl = qs('.empty-message', tasksContent);
    if (!emptyEl) {
      emptyEl = document.createElement('div');
      emptyEl.className = 'empty-message';
      emptyEl.style.display = 'none';
      emptyEl.innerHTML = `<div>Список завдань порожній</div>`;
      tasksContent.appendChild(emptyEl);
    }

    // helper: load/save settings
    function loadSettings() {
      const mode = localStorage.getItem('wheelMode') || 'standard';
      const confirmEnabled = localStorage.getItem('wheelConfirm') === 'true';

      // set radios
      const radios = qsa('input[name="wheelMode"]', dropdown);
      radios.forEach(r => r.checked = (r.value === mode));

      confirmToggle.textContent = confirmEnabled ? 'Увімкнено' : 'Вимкнути';
      status.textContent = `Поточний режим: ${mode === 'standard' ? 'Стандарт' : 'Видаляти після вибору'}; Підтвердження: ${confirmEnabled ? 'так' : 'ні'}`;
    }

    // initial load
    loadSettings();

    // Toggle dropdown visibility with accessibility attributes
    toggleBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      const open = dropdown.style.display !== 'block';
      dropdown.style.display = open ? 'block' : 'none';
      toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    // clicking outside closes dropdown
    document.addEventListener('click', (e) => {
      if (!menuWrap.contains(e.target)) {
        dropdown.style.display = 'none';
        toggleBtn.setAttribute('aria-expanded', 'false');
      }
    });

    // handle radio change
    dropdown.addEventListener('change', (e) => {
      const target = e.target;
      if (target.name === 'wheelMode') {
        const value = target.value;
        localStorage.setItem('wheelMode', value);
        loadSettings();
        if (window.wheelApp && typeof window.wheelApp.updateEmptyState === 'function') {
          window.wheelApp.updateEmptyState();
        }
      }
    });

    // confirm toggle click
    confirmToggle.addEventListener('click', () => {
      const curr = localStorage.getItem('wheelConfirm') === 'true';
      localStorage.setItem('wheelConfirm', (!curr).toString());
      loadSettings();
    });

    // undo button click
    undoBtn.addEventListener('click', () => {
      if (window.wheelApp && typeof window.wheelApp.undoLastDelete === 'function') {
        const ok = window.wheelApp.undoLastDelete();
        if (!ok) {
          alert('Немає видалених завдань для відновлення.');
        } else {
          loadSettings();
        }
      }
    });

    // expose helper API for wheelApp
    window.MODES_UI = {
      showEmptyMessage: (show) => {
        emptyEl.style.display = show ? 'flex' : 'none';
      },
      updateStatus: loadSettings,
      openMenu: () => { dropdown.style.display = 'block'; toggleBtn.setAttribute('aria-expanded', 'true'); }
    };

    // ensure initial status reflect stored values
    loadSettings();
  });
})();