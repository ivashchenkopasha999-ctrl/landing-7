// script.js — updated with sound functionality
class WheelOfFortune {
  constructor() {
    this.wheelElement = document.getElementById('wheel');
    this.spinBtn = document.getElementById('spinBtn');
    this.shuffleBtn = document.getElementById('shuffleBtn');
    this.taskListElement = document.getElementById('taskList');
    this.newTaskInput = document.getElementById('newTaskInput');
    this.addTaskBtn = document.getElementById('addTaskBtn');
    this.clearTasksBtn = document.getElementById('clearTasksBtn');
    this.toggleTasksBtn = document.getElementById('toggleTasksBtn');
    this.tasksPanel = document.querySelector('.tasks-panel');
    this.indicatorElement = document.querySelector('.indicator');

    this.isSpinning = false;
    this.spinDuration = 4000;
    this.minSpins = 3;
    this.maxSpins = 6;
    this.initialTasks = [
      " Покажи своє улюблене заняття мімікою і руками",
      " Похвали сусіда з права за щось",
      " Пригости сусіда з права тим, що полюбляєш сам",
      " Покажи одну з професій",
      " Одночасно гладьте себе по животу і голові — напрямки повинні бути різні",
      " Скажіть різними інтонаціями (радісно, сумно, страшно...) фразу \"я люблю шкарпетки\"",
      " Розповідайте щось про верблюда одну хвилину",
      " Прочитайте віршик з акцентом іншої національності",
      " Повторіть рухи за сусідом справа 1 хвилину",
      " Зобрази популярну людину, інші відгадують",
      " Пострибати на одній нозі",
      " Випити стакан води",
      " Привітати сусіда з права зі святом",
      " З'їсти щось зі столу без допомоги своїх рук",
      " Відгадай: в якому місяці року є 28 днів?",
      " На яке запитання ніколи не можна відповісти \"так\"?",
      " Під яким кущем сидить заєць під час дощу?",
      " Що в нашому житті ніколи не зменшується, але завжди збільшується?",
      " Чим більше її — тим менше ти бачиш. Що це?",
      " Який винахід дозволяє дивитися через стіни?",
      " Ви сидите в літаку, позаду автомобіль, попереду кінь — де ви?",
      " Це належить вам, але інші користуються частіше — що це?",
      " Що має багато голок але ніколи не шиє?",
      " Назви три тварини, яких хочеш погладити",
      " Назви три тварини, які не проти промокнути",
      " Що ти зробиш, якщо виграєш 1 мільйон $?",
      " Якщо б міг повернути один день — який би це був?",
      " Вибери будь-який предмет на столу і використай його як мікрофон: тепер ведучий сідає, а ти ведеш гру 5 раундів.",
      " Рахуй від 10 до 1, пропускаючи парні числа та замінюючи їх словом \"Капуста\"",
      " Летіли два верблюди: один ліворуч, другий на південь. Скільки важить кілограм асфальту, якщо їжакові 4 роки?",
      " Яке колесо не крутиться, коли їде авто?",
      " Якщо ти обігнав останнього в гонці — на якому ти місці?",
      " Що важче: кілограм пуху чи кілограм заліза?",
      " Ім'я першої жінки, що опанувала літальний апарат?",
      " 一个人一只手有几个手指？<br>a) 一 (yī)<br>б) 二 (èr)<br>в) 三 (sān)<br>г) 四 (sì)<br>д) 五 (wǔ)"
    ];

    const saved = localStorage.getItem('wheelTasks');
    this.tasks = saved ? JSON.parse(saved) : [...this.initialTasks];

    this.segmentColors = [
      '#FF6347', '#4682B4', '#32CD32', '#FFD700', '#DA70D6',
      '#8B4513', '#DC143C', '#00FFFF', '#FF00FF', '#ADFF2F',
      '#FFA500', '#1E90FF', '#FF1493', '#7CFC00', '#8A2BE2'
    ];

    this.separatorWidth = 4;
    this.separatorColor = 'rgba(255,255,255,0.98)';
    this.lastDeleted = null;
    this._modalTimeout = null;
    this._modalSelectedIndex = null;
    this._modalSelectedTask = null;

    // Звук
    this.wheelSound = document.getElementById('wheelSound');

    this.ensureWheelFrame();
    this._createModalElements();
    this._createFullscreenButton();

    this.setupEventListeners();
    this.drawWheel();
    this.renderTasks();
    this.updateEmptyState();
  }

  ensureWheelFrame() {
    if (!this.wheelElement) return;
    const container = this.wheelElement.parentElement;
    if (!container) return;
    if (!container.querySelector('.wheel-frame')) {
      const frame = document.createElement('div');
      frame.className = 'wheel-frame';
      frame.style.position = 'absolute';
      frame.style.inset = '0';
      frame.style.borderRadius = '50%';
      frame.style.pointerEvents = 'none';
      container.appendChild(frame);
    }
  }

  _createModalElements() {
    if (document.getElementById('taskModalOverlay')) {
      this.modalOverlay = document.getElementById('taskModalOverlay');
      this.modalContent = this.modalOverlay.querySelector('.task-modal-content');
      this.modalText = this.modalOverlay.querySelector('.task-modal-text');
      this.modalProgress = this.modalOverlay.querySelector('.task-modal-progress-bar');
      this.modalCloseBtn = this.modalOverlay.querySelector('.task-modal-close');
      this.modalCloseNow = this.modalOverlay.querySelector('.task-modal-close-now');
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'taskModalOverlay';
    overlay.className = 'task-modal-overlay';
    overlay.style.display = 'none';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const content = document.createElement('div');
    content.className = 'task-modal-content';

    const closeBtn = document.createElement('button');
    closeBtn.className = 'task-modal-close';
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', 'Закрити');
    closeBtn.innerHTML = '&times;';
    content.appendChild(closeBtn);

    const text = document.createElement('div');
    text.className = 'task-modal-text';
    text.textContent = '';
    content.appendChild(text);

    const progressWrap = document.createElement('div');
    progressWrap.className = 'task-modal-progress';
    const progressBar = document.createElement('div');
    progressBar.className = 'task-modal-progress-bar';
    progressBar.style.width = '0%';
    progressWrap.appendChild(progressBar);
    content.appendChild(progressWrap);

    const closeNow = document.createElement('button');
    closeNow.className = 'task-modal-close-now btn primary';
    closeNow.type = 'button';
    closeNow.textContent = 'Закрити зараз';
    content.appendChild(closeNow);

    overlay.appendChild(content);
    document.body.appendChild(overlay);

    this.modalOverlay = overlay;
    this.modalContent = content;
    this.modalText = text;
    this.modalProgress = progressBar;
    this.modalCloseBtn = closeBtn;
    this.modalCloseNow = closeNow;

    closeBtn.addEventListener('click', () => this._closeModal(true));
    closeNow.addEventListener('click', () => this._closeModal(true));

    document.addEventListener('keydown', (e) => {
      if (!this.modalOverlay || this.modalOverlay.style.display !== 'flex') return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this._closeModal(true);
      }
    });
  }

  // ========= FULLSCREEN BUTTON =========
  _createFullscreenButton() {
    const btn = document.createElement('button');
    btn.id = 'fullscreenBtn';
    btn.className = 'fullscreen-btn';
    btn.innerHTML = '<ion-icon name="expand-outline"></ion-icon>';
    btn.setAttribute('aria-label', 'Повноекранний режим');
    btn.title = 'Повноекранний режим';
    document.body.appendChild(btn);
    this.fullscreenBtn = btn;

    this.isFullscreen = false;

    btn.addEventListener('click', () => this._toggleFullscreen());

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && this.isFullscreen) {
        this._exitFullscreen();
      }
    });
  }

  _toggleFullscreen() {
    if (this.isFullscreen) {
      this._exitFullscreen();
    } else {
      this._enterFullscreen();
    }
  }

  _enterFullscreen() {
    this.isFullscreen = true;
    document.body.classList.add('wheel-fullscreen');
    this.fullscreenBtn.innerHTML = '<ion-icon name="contract-outline"></ion-icon>';
    this.fullscreenBtn.title = 'Вийти з повноекранного режиму';
  }

  _exitFullscreen() {
    this.isFullscreen = false;
    document.body.classList.remove('wheel-fullscreen');
    this.fullscreenBtn.innerHTML = '<ion-icon name="expand-outline"></ion-icon>';
    this.fullscreenBtn.title = 'Повноекранний режим';
  }
  // ========= END FULLSCREEN =========

  setupEventListeners() {
    if (this.spinBtn) this.spinBtn.addEventListener('click', () => this.spin());
    if (this.shuffleBtn) this.shuffleBtn.addEventListener('click', () => this.shuffleTasks());
    if (this.addTaskBtn) this.addTaskBtn.addEventListener('click', () => this.addTask());
    if (this.clearTasksBtn) this.clearTasksBtn.addEventListener('click', () => this.updateTasks());

    if (this.taskListElement) {
      this.taskListElement.addEventListener('click', (event) => {
        const del = event.target.closest('.delete-task-btn');
        if (del) {
          const idx = Number(del.dataset.index);
          if (!Number.isNaN(idx)) {
            this.lastDeleted = { task: this.tasks[idx], index: idx };
            this.deleteTask(idx);
          }
          return;
        }

        const edit = event.target.closest('.edit-task-btn');
        if (edit) {
          const idx = Number(edit.dataset.index);
          if (!Number.isNaN(idx)) this.editTask(idx);
          return;
        }
      });

      this.taskListElement.addEventListener('keydown', (e) => {
        const focused = document.activeElement;
        if (!focused || focused.tagName !== 'LI') return;
        const idx = Array.prototype.indexOf.call(this.taskListElement.children, focused);
        if (idx === -1) return;
        if (e.key === 'Enter') {
          e.preventDefault();
          this.editTask(idx);
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          this.lastDeleted = { task: this.tasks[idx], index: idx };
          this.deleteTask(idx);
        }
      });
    }

    if (this.toggleTasksBtn) {
      this.toggleTasksBtn.addEventListener('click', () => this.toggleTasksPanel());
    }

    window.addEventListener('resize', () => {
      clearTimeout(this._resizeTimeout);
      this._resizeTimeout = setTimeout(() => {
        this.ensureWheelFrame();
        this.drawWheel();
        this.renderTasks();
        this.updateEmptyState();
      }, 120);
    });
  }

  drawWheel() {
    if (!this.wheelElement) return;
    this.wheelElement.innerHTML = '';
    const numSegments = this.tasks.length;
    if (this.indicatorElement) this.indicatorElement.style.display = numSegments === 0 ? 'none' : '';

    if (numSegments === 0) {
      this.drawDots();
      return;
    }

    const anglePerSegment = 360 / numSegments;
    const radius = this.wheelElement.offsetWidth / 2;

    for (let i = 0; i < numSegments; i++) {
      const segment = document.createElement('div');
      segment.className = 'segment';
      segment.dataset.value = this.tasks[i];

      const color = this.segmentColors[i % this.segmentColors.length];
      segment.style.background = color;

      const startAngle = i * anglePerSegment;
      const endAngle = (i + 1) * anglePerSegment;

      const clipPathPoints = this.getClipPathPoints(startAngle, endAngle, radius);
      segment.style.clipPath = `polygon(${clipPathPoints.join(', ')})`;
      segment.style.webkitClipPath = `polygon(${clipPathPoints.join(', ')})`;

      const textSpan = document.createElement('span');
      textSpan.textContent = `${i + 1}`;
      textSpan.style.position = 'absolute';
      const textAngle = startAngle + anglePerSegment / 2;
      const textRadius = radius * 0.7;
      const textX = textRadius * Math.cos((textAngle - 90) * (Math.PI / 180));
      const textY = textRadius * Math.sin((textAngle - 90) * (Math.PI / 180));
      textSpan.style.transform = `translate(-50%, -50%) rotate(${textAngle + 90}deg)`;
      textSpan.style.left = `${50 + (textX / radius) * 50}%`;
      textSpan.style.top = `${50 + (textY / radius) * 50}%`;

      segment.appendChild(textSpan);
      this.wheelElement.appendChild(segment);
    }

    this.drawSeparators(numSegments);
    this.drawDots();
  }

  drawSeparators(numSegments) {
    if (!this.wheelElement) return;
    this.wheelElement.querySelectorAll('.wheel-sep').forEach(s => s.remove());
    if (!numSegments || numSegments <= 0) return;

    const anglePer = 360 / numSegments;
    const radius = this.wheelElement.offsetWidth / 2;
    const sepLength = Math.floor(radius - 2);

    for (let i = 0; i < numSegments; i++) {
      const sep = document.createElement('div');
      sep.className = 'wheel-sep';
      sep.style.width = `${this.separatorWidth}px`;
      sep.style.background = this.separatorColor;
      sep.style.height = `${sepLength}px`;
      const angle = i * anglePer;
      sep.style.transform = `translate(-50%, -100%) rotate(${angle}deg)`;
      this.wheelElement.appendChild(sep);
    }
  }

  getClipPathPoints(startAngle, endAngle, radius) {
    const centerX = radius;
    const centerY = radius;
    const points = [`${centerX}px ${centerY}px`];
    const toRadians = angle => angle * (Math.PI / 180);
    const segmentDetail = 5;
    for (let angle = startAngle; angle <= endAngle; angle += segmentDetail) {
      const x = centerX + radius * Math.cos(toRadians(angle - 90));
      const y = centerY + radius * Math.sin(toRadians(angle - 90));
      points.push(`${x.toFixed(4)}px ${y.toFixed(4)}px`);
    }
    const xEnd = centerX + radius * Math.cos(toRadians(endAngle - 90));
    const yEnd = centerY + radius * Math.sin(toRadians(endAngle - 90));
    points.push(`${xEnd.toFixed(4)}px ${yEnd.toFixed(4)}px`);
    return points;
  }

  drawDots() {
    if (!this.wheelElement) return;
    this.wheelElement.querySelectorAll('.wheel-dot').forEach(d => d.remove());
    const numSegments = this.tasks.length;
    if (numSegments === 0) return;
    const anglePerSegment = 360 / numSegments;
    const containerRadius = this.wheelElement.offsetWidth / 2;
    const dotDistanceFromCenter = containerRadius * 0.9;
    for (let i = 0; i < numSegments; i++) {
      const dot = document.createElement('div');
      dot.classList.add('wheel-dot');
      const dotAngle = (i * anglePerSegment) + (anglePerSegment / 2);
      const x = containerRadius + dotDistanceFromCenter * Math.cos((dotAngle - 90) * (Math.PI / 180));
      const y = containerRadius + dotDistanceFromCenter * Math.sin((dotAngle - 90) * (Math.PI / 180));
      dot.style.left = `${x - 5}px`;
      dot.style.top = `${y - 5}px`;
      this.wheelElement.appendChild(dot);
    }
  }

  async spin() {
    if (this.isSpinning || this.tasks.length === 0) return;
    this.isSpinning = true;
    
    // ВОСПРОИЗВЕСТИ ЗВУК ВРАЩЕНИЯ
    if (this.wheelSound) {
      this.wheelSound.currentTime = 0;
      this.wheelSound.play().catch(e => console.log('Audio play failed:', e));
      
      // Остановить звук через 5 секунд
      setTimeout(() => {
        if (this.wheelSound) {
          this.wheelSound.pause();
          this.wheelSound.currentTime = 0;
        }
      }, 5000);
    }
    
    if (this.spinBtn) this.spinBtn.disabled = true;
    this.clearSelectedTask();

    const numSegments = this.tasks.length;
    const anglePerSegment = 360 / numSegments;
    const targetSegmentIndex = Math.floor(Math.random() * numSegments);
    const targetSegmentCenterAngle = (targetSegmentIndex * anglePerSegment) + (anglePerSegment / 2);
    const indicatorAngleInWheelCoords = 0;
    let rotationDegrees = indicatorAngleInWheelCoords - targetSegmentCenterAngle;
    rotationDegrees = (rotationDegrees % 360 + 360) % 360;
    const extraRotations = Math.floor(Math.random() * (this.maxSpins - this.minSpins + 1)) + this.minSpins;
    const totalRotation = extraRotations * 360 + rotationDegrees;

    this.wheelElement.style.transition = `transform ${this.spinDuration / 1000}s cubic-bezier(0.25,0.1,0.25,1)`;
    this.wheelElement.style.transform = `rotate(${totalRotation}deg)`;

    await new Promise(resolve => setTimeout(resolve, this.spinDuration));

    this.wheelElement.style.transition = 'none';
    this.wheelElement.style.transform = `rotate(${rotationDegrees}deg)`;

    this.isSpinning = false;
    if (this.spinBtn) this.spinBtn.disabled = false;

    if (this.indicatorElement) {
      this.indicatorElement.classList.remove('active');
      void this.indicatorElement.offsetWidth;
      this.indicatorElement.classList.add('active');
      setTimeout(() => this.indicatorElement.classList.remove('active'), 1200);
    }

    this.highlightTask(targetSegmentIndex);

    const task = this.tasks[targetSegmentIndex];
    this._modalSelectedIndex = targetSegmentIndex;
    this._modalSelectedTask = task;
    this._showModal(task, targetSegmentIndex);
  }

  _showModal(taskText, index) {
    if (!this.modalOverlay) return;
    this.modalText.innerHTML = taskText;
    this.modalProgress.style.width = '0%';
    
    this.modalOverlay.style.display = 'flex';

    if (this.spinBtn) this.spinBtn.disabled = true;
    if (this.shuffleBtn) this.shuffleBtn.disabled = true;
    if (this.addTaskBtn) this.addTaskBtn.disabled = true;
    if (this.clearTasksBtn) this.clearTasksBtn.disabled = true;
    if (this.wheelElement) this.wheelElement.style.pointerEvents = 'none';

    // Запускаємо анімацію прогрес бару на 5 секунд
    setTimeout(() => {
      this.modalProgress.style.transition = 'width 5s linear';
      this.modalProgress.style.width = '100%';
    }, 50);

    // БЕЗ автозакриття - табло залишається після 5 секунд
  }

  _closeModal(manual = false) {
    if (!this.modalOverlay) return;
    if (this._modalTimeout) {
      clearTimeout(this._modalTimeout);
      this._modalTimeout = null;
    }
    this.modalOverlay.style.display = 'none';
    this.modalProgress.style.transition = '';
    this.modalProgress.style.width = '0%';

    if (this.spinBtn) this.spinBtn.disabled = false;
    if (this.shuffleBtn) this.shuffleBtn.disabled = false;
    if (this.addTaskBtn) this.addTaskBtn.disabled = false;
    if (this.clearTasksBtn) this.clearTasksBtn.disabled = false;
    if (this.wheelElement) this.wheelElement.style.pointerEvents = '';

    const mode = localStorage.getItem('wheelMode') || 'standard';
    const confirmDelete = localStorage.getItem('wheelConfirm') === 'true';

    if (mode === 'remove') {
      const task = this._modalSelectedTask;
      let idx = this._modalSelectedIndex;

      if (idx == null) {
        idx = this.tasks.indexOf(task);
      } else {
        if (!this.tasks[idx] || this.tasks[idx] !== task) {
          const found = this.tasks.indexOf(task);
          if (found !== -1) idx = found;
          else idx = -1;
        }
      }

      if (idx >= 0 && idx < this.tasks.length) {
        let proceed = true;
        if (confirmDelete) {
          proceed = confirm(`Видалити "${task}" зі списку?`);
        }
        if (proceed) {
          this.lastDeleted = { task: this.tasks[idx], index: idx };
          this.tasks.splice(idx, 1);
          this.saveTasks();
          this.drawWheel();
          this.renderTasks();
          this.updateEmptyState();
          if (window.MODES_UI && typeof window.MODES_UI.updateStatus === 'function') window.MODES_UI.updateStatus();
        }
      }
    }

    this._modalSelectedIndex = null;
    this._modalSelectedTask = null;
  }

  shuffleTasks() {
    for (let i = this.tasks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.tasks[i], this.tasks[j]] = [this.tasks[j], this.tasks[i]];
    }
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.clearSelectedTask();
    this.updateEmptyState();
  }

  renderTasks() {
    if (!this.taskListElement) return;
    this.taskListElement.innerHTML = '';
    this.tasks.forEach((task, index) => {
      const li = document.createElement('li');
      li.dataset.value = task;
      li.setAttribute('role', 'listitem');
      li.tabIndex = 0;
      li.className = '';
      const textSpan = document.createElement('span');
      textSpan.className = 'task-text';
      textSpan.textContent = `${index + 1}. ${task}`;
      li.appendChild(textSpan);

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.classList.add('edit-task-btn', 'task-action-btn');
      editBtn.innerHTML = `<ion-icon name="pencil-outline"></ion-icon>`;
      editBtn.setAttribute('aria-label', 'Редагувати завдання');
      editBtn.dataset.index = index;
      li.appendChild(editBtn);

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.classList.add('delete-task-btn');
      deleteBtn.textContent = 'x';
      deleteBtn.setAttribute('aria-label', 'Видалити завдання');
      deleteBtn.dataset.index = index;
      li.appendChild(deleteBtn);

      this.taskListElement.appendChild(li);
    });
    this.updateEmptyState();
  }

  addTask() {
    const taskText = this.newTaskInput && this.newTaskInput.value.trim();
    if (!taskText) return;
    this.tasks.push(taskText);
    if (this.newTaskInput) this.newTaskInput.value = '';
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.updateEmptyState();
  }

  editTask(index) {
    if (index == null || index < 0 || index >= this.tasks.length) return;
    const current = this.tasks[index];
    const updated = prompt('Редагувати завдання:', current);
    if (updated == null) return;
    const trimmed = updated.trim();
    if (trimmed.length === 0) return;
    this.tasks[index] = trimmed;
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.updateEmptyState();
  }

  deleteTask(index) {
    if (index == null || index < 0 || index >= this.tasks.length) return;
    this.tasks.splice(index, 1);
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.updateEmptyState();
  }

  updateTasks() {
    this.tasks = [...this.initialTasks];
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.clearSelectedTask();
    this.updateEmptyState();
  }

  saveTasks() {
    localStorage.setItem('wheelTasks', JSON.stringify(this.tasks));
  }

  undoLastDelete() {
    if (!this.lastDeleted) return false;
    const { task, index } = this.lastDeleted;
    const insertIdx = Math.min(Math.max(0, index), this.tasks.length);
    this.tasks.splice(insertIdx, 0, task);
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.lastDeleted = null;
    this.updateEmptyState();
    return true;
  }

  restoreDefaultTasks() {
    this.tasks = [...this.initialTasks];
    this.saveTasks();
    this.drawWheel();
    this.renderTasks();
    this.updateEmptyState();
  }

  highlightTask(segmentIndex) {
    this.clearSelectedTask();
    if (!this.taskListElement) return;
    const liToHighlight = this.taskListElement.querySelector(`li:nth-child(${segmentIndex + 1})`);
    if (liToHighlight) {
      liToHighlight.classList.add('selected', 'pulsating');
      liToHighlight.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }

  clearSelectedTask() {
    if (!this.taskListElement) return;
    const selectedLi = this.taskListElement.querySelector('li.selected');
    if (selectedLi) selectedLi.classList.remove('selected', 'pulsating');
  }

  updateEmptyState() {
    const isEmpty = this.tasks.length === 0;
    if (window.MODES_UI && typeof window.MODES_UI.showEmptyMessage === 'function') {
      window.MODES_UI.showEmptyMessage(isEmpty);
    } else {
      let notice = this.tasksPanel.querySelector('.empty-fallback');
      if (!notice) {
        notice = document.createElement('div');
        notice.className = 'empty-fallback';
        notice.style.marginTop = '12px';
        notice.style.padding = '12px';
        notice.style.borderRadius = '8px';
        notice.style.background = 'rgba(255,255,255,0.02)';
        notice.style.border = '1px solid rgba(255,255,255,0.03)';
        notice.style.display = 'none';
        notice.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between">
            <div>Список завдань порожній</div>
            <button class="btn" id="fallbackRestoreBtn" style="padding:6px 10px; border-radius:8px">Оновити</button>
        </div>`;
        const container = this.tasksPanel.querySelector('.tasks-content') || this.tasksPanel;
        container.appendChild(notice);
        notice.querySelector('#fallbackRestoreBtn').addEventListener('click', () => this.updateTasks());
      }
      notice.style.display = isEmpty ? 'block' : 'none';
    }

    if (this.spinBtn) this.spinBtn.disabled = isEmpty;
  }

  toggleTasksPanel() {
    if (!this.tasksPanel) return;
    this.tasksPanel.classList.toggle('hidden');
    if (this.toggleTasksBtn) {
      this.toggleTasksBtn.textContent = this.tasksPanel.classList.contains('hidden') ? 'СПИСОК' : 'СХОВАТИ';
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  window.wheelApp = new WheelOfFortune();
});