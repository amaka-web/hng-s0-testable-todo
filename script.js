(function () {
  'use strict';

  /* ══════════════════════════════════════════
     STATE
  ══════════════════════════════════════════ */
  const state = {
    title: 'Design system audit & token update',
    description:
      'Review all design tokens across components, align spacing and colour variables ' +
      'with the updated brand guide, and document any breaking changes for the engineering ' +
      'team before the Q2 handoff. This includes auditing every component in Figma, ' +
      'cross-referencing against the CSS token file, filing issues for any mismatches, ' +
      'and producing a migration guide for the engineers who will be updating their implementations.',
    priority: 'High',       // High | Medium | Low
    status: 'In Progress',  // Pending | In Progress | Done
    dueISO: '2026-05-01T18:00',
    tags: ['Work', 'Urgent', 'Design'],

    // Edit snapshot (for cancel)
    _snapshot: null,
  };

  /* ══════════════════════════════════════════
     ELEMENT REFS
  ══════════════════════════════════════════ */
  const card              = document.getElementById('todo-card');
  const cardView          = document.getElementById('card-view');
  const cardEdit          = document.getElementById('card-edit');

  // View-mode elements
  const checkbox          = document.getElementById('todo-complete');
  const titleEl           = document.querySelector('[data-testid="test-todo-title"]');
  const descEl            = document.getElementById('todo-description');
  const priorityBadge     = document.getElementById('priority-badge');
  const priorityIndicator = document.getElementById('priority-indicator');
  const statusBadge       = document.getElementById('status-badge');
  const statusControl     = document.getElementById('status-control');
  const dueDateEl         = document.getElementById('due-date-display');
  const hintEl            = document.getElementById('time-remaining');
  const overdueEl         = document.getElementById('overdue-indicator');
  const tagsList          = document.getElementById('tags-list');
  const newTagInput       = document.getElementById('new-tag-input');
  const addTagBtn         = document.getElementById('add-tag-btn');
  const expandToggle      = document.getElementById('expand-toggle');
  const collapsible       = document.getElementById('collapsible-section');
  const openEditBtn       = document.getElementById('open-edit-btn');
  const openDeleteBtn     = document.getElementById('open-delete-btn');

  // Edit-form elements
  const editTitleInput    = document.getElementById('edit-title');
  const editDescInput     = document.getElementById('edit-description');
  const editPrioritySelect = document.getElementById('edit-priority');
  const editDueInput      = document.getElementById('edit-due');
  const saveEditBtn       = document.getElementById('save-edit-btn');
  const cancelEditBtn     = document.getElementById('cancel-edit-btn');

  // Misc
  const deletedMsg        = document.getElementById('deleted-msg');
  const undoDeleteBtn     = document.getElementById('undo-delete-btn');
  const toastEl           = document.getElementById('toast');

  /* ══════════════════════════════════════════
     TOAST
  ══════════════════════════════════════════ */
  let _toastTimer;
  function showToast(msg) {
    clearTimeout(_toastTimer);
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    _toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
  }

  /* ══════════════════════════════════════════
     TIME LOGIC
  ══════════════════════════════════════════ */
  function getTimeHint(isoStr) {
    if (state.status === 'Done') {
      return { text: 'Completed', cls: 'hint-done', overdue: false };
    }

    const diff = new Date(isoStr) - Date.now(); // ms; positive = future
    const abs  = Math.abs(diff);

    const secs  = Math.floor(abs / 1_000);
    const mins  = Math.floor(abs / 60_000);
    const hrs   = Math.floor(abs / 3_600_000);
    const days  = Math.floor(abs / 86_400_000);

    if (abs < 60_000) {
      return { text: 'Due now!', cls: 'hint-now', overdue: false };
    }

    if (diff < 0) {
      // Overdue
      let text;
      if (mins < 60)       text = `Overdue by ${mins} minute${mins !== 1 ? 's' : ''}`;
      else if (hrs < 24)   text = `Overdue by ${hrs} hour${hrs !== 1 ? 's' : ''}`;
      else                 text = `Overdue by ${days} day${days !== 1 ? 's' : ''}`;
      return { text, cls: 'hint-overdue', overdue: true };
    }

    // Future
    let text, cls;
    if (mins < 60) {
      text = `Due in ${mins} minute${mins !== 1 ? 's' : ''}`;
      cls  = 'hint-soon';
    } else if (hrs < 24) {
      text = `Due in ${hrs} hour${hrs !== 1 ? 's' : ''}`;
      cls  = hrs <= 3 ? 'hint-soon' : 'hint-ok';
    } else if (days === 1) {
      text = 'Due tomorrow';
      cls  = 'hint-soon';
    } else if (days < 7) {
      text = `Due in ${days} days`;
      cls  = 'hint-ok';
    } else {
      const wks = Math.floor(days / 7);
      text = days < 30
        ? `Due in ${wks} week${wks !== 1 ? 's' : ''}`
        : `Due in ${Math.floor(days / 30)} month${Math.floor(days / 30) !== 1 ? 's' : ''}`;
      cls = 'hint-ok';
    }

    return { text, cls, overdue: false };
  }

  function updateTimeDisplay() {
    const h = getTimeHint(state.dueISO);

    hintEl.textContent = h.text;
    hintEl.className   = 'time-remaining ' + h.cls;
    hintEl.setAttribute('aria-label', 'Time remaining: ' + h.text);

    // Overdue indicator
    const isOverdue = h.overdue && state.status !== 'Done';
    overdueEl.hidden = !isOverdue;
    card.classList.toggle('is-overdue', isOverdue);
  }

  /* ══════════════════════════════════════════
     DUE DATE DISPLAY
  ══════════════════════════════════════════ */
  function formatDue(isoStr) {
    const d = new Date(isoStr);
    return 'Due ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  /* ══════════════════════════════════════════
     PRIORITY RENDERING
  ══════════════════════════════════════════ */
  const PRIORITY_MAP = {
    High:   { cls: 'p-high',   label: 'High'   },
    Medium: { cls: 'p-medium', label: 'Medium' },
    Low:    { cls: 'p-low',    label: 'Low'    },
  };

  function renderPriority(p) {
    const cfg = PRIORITY_MAP[p] || PRIORITY_MAP.Medium;

    // Badge
    priorityBadge.className = 'badge badge-priority ' + cfg.cls;
    priorityBadge.setAttribute('aria-label', 'Priority: ' + cfg.label);
    priorityBadge.innerHTML = `<span class="dot" aria-hidden="true"></span><span class="badge-text">${cfg.label}</span>`;

    // Left-border indicator
    priorityIndicator.className = 'priority-indicator ' + cfg.cls;
  }

  /* ══════════════════════════════════════════
     STATUS RENDERING
  ══════════════════════════════════════════ */
  const STATUS_MAP = {
    'Pending':     { cls: 's-pending',    label: 'Pending'     },
    'In Progress': { cls: 's-inprogress', label: 'In Progress' },
    'Done':        { cls: 's-done',       label: 'Done'        },
  };

  function renderStatus(s) {
    const cfg = STATUS_MAP[s] || STATUS_MAP['Pending'];

    // Visual badge (aria-hidden)
    statusBadge.className   = 'badge badge-status ' + cfg.cls;
    statusBadge.textContent = cfg.label;

    // Sync native select
    statusControl.value = s;

    // Sync checkbox
    const done = s === 'Done';
    checkbox.checked = done;

    // Card done class
    card.classList.toggle('is-done', done);

    // Title strike-through handled by CSS .is-done
    titleEl.classList.toggle('done', done);
  }

  /* ══════════════════════════════════════════
     EXPAND / COLLAPSE
  ══════════════════════════════════════════ */
  const COLLAPSE_HEIGHT_PX = 72; // ~3 lines
  const LONG_DESC_THRESHOLD = 200; // chars

  let isExpanded = false;

  function initExpandCollapse() {
    const isLong = state.description.length > LONG_DESC_THRESHOLD;

    if (!isLong) {
      // Short description: hide toggle, show full
      expandToggle.hidden = true;
      collapsible.style.maxHeight = '';
      collapsible.classList.remove('collapsed');
      collapsible.classList.add('expanded');
      return;
    }

    expandToggle.hidden = false;
    setCollapsed(true);
  }

  function setCollapsed(collapsed) {
    isExpanded = !collapsed;

    if (collapsed) {
      collapsible.style.maxHeight = COLLAPSE_HEIGHT_PX + 'px';
      collapsible.classList.add('collapsed');
      collapsible.classList.remove('expanded');
      expandToggle.setAttribute('aria-expanded', 'false');
      expandToggle.setAttribute('aria-label', 'Show full description');
      expandToggle.querySelector('.expand-label').textContent = 'Show more';
    } else {
      collapsible.style.maxHeight = collapsible.scrollHeight + 'px';
      collapsible.classList.remove('collapsed');
      collapsible.classList.add('expanded');
      expandToggle.setAttribute('aria-expanded', 'true');
      expandToggle.setAttribute('aria-label', 'Collapse description');
      expandToggle.querySelector('.expand-label').textContent = 'Show less';
    }
  }

  expandToggle.addEventListener('click', () => setCollapsed(isExpanded));

  /* ══════════════════════════════════════════
     TAGS
  ══════════════════════════════════════════ */
  function tagTestId(tag) {
    return 'test-todo-tag-' + tag.toLowerCase().replace(/\s+/g, '-');
  }

  function renderTags() {
    tagsList.innerHTML = '';
    state.tags.forEach(tag => {
      const li  = document.createElement('li');
      li.setAttribute('role', 'listitem');
      li.setAttribute('data-tag', tag);
      li.setAttribute('data-testid', tagTestId(tag));

      li.appendChild(document.createTextNode(tag));

      const btn = document.createElement('button');
      btn.className = 'tag-remove';
      btn.type = 'button';
      btn.setAttribute('aria-label', `Remove ${tag} tag`);
      btn.textContent = '×';
      btn.addEventListener('click', () => removeTag(tag));

      li.appendChild(btn);
      tagsList.appendChild(li);
    });
  }

  function addTag(raw) {
    const tag = raw.trim();
    if (!tag) { newTagInput.focus(); return; }
    if (state.tags.map(t => t.toLowerCase()).includes(tag.toLowerCase())) {
      showToast(`"${tag}" already exists`);
      return;
    }
    state.tags.push(tag);
    renderTags();
    newTagInput.value = '';
    newTagInput.focus();
    showToast(`"${tag}" added`);
  }

  function removeTag(tag) {
    state.tags = state.tags.filter(t => t !== tag);
    renderTags();
    showToast(`"${tag}" removed`);
  }

  addTagBtn.addEventListener('click', () => addTag(newTagInput.value));
  newTagInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') { e.preventDefault(); addTag(newTagInput.value); }
  });

  /* ══════════════════════════════════════════
     FULL CARD RENDER
  ══════════════════════════════════════════ */
  function renderCard() {
    titleEl.textContent = state.title;
    descEl.textContent  = state.description;
    dueDateEl.textContent = formatDue(state.dueISO);
    dueDateEl.setAttribute('datetime', new Date(state.dueISO).toISOString());
    card.setAttribute('aria-label', 'Task: ' + state.title);

    renderPriority(state.priority);
    renderStatus(state.status);
    updateTimeDisplay();
    renderTags();
    initExpandCollapse();
  }

  /* ══════════════════════════════════════════
     CHECKBOX
  ══════════════════════════════════════════ */
  checkbox.addEventListener('change', function () {
    state.status = this.checked ? 'Done' : 'Pending';
    renderStatus(state.status);
    updateTimeDisplay();
    showToast(this.checked ? 'Task marked as done' : 'Task reopened');
  });

  /* ══════════════════════════════════════════
     STATUS CONTROL (dropdown)
  ══════════════════════════════════════════ */
  statusControl.addEventListener('change', function () {
    state.status = this.value;
    renderStatus(state.status);
    updateTimeDisplay();
    showToast('Status → ' + state.status);
  });

  /* ══════════════════════════════════════════
     EDIT MODE
  ══════════════════════════════════════════ */
  function enterEditMode() {
    // Snapshot state for cancel
    state._snapshot = {
      title:       state.title,
      description: state.description,
      priority:    state.priority,
      dueISO:      state.dueISO,
    };

    // Populate form
    editTitleInput.value     = state.title;
    editDescInput.value      = state.description;
    editPrioritySelect.value = state.priority;

    // Format datetime-local: YYYY-MM-DDTHH:MM
    const d   = new Date(state.dueISO);
    const pad = n => String(n).padStart(2, '0');
    editDueInput.value = `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

    // Swap views
    cardView.hidden = true;
    cardEdit.hidden = false;

    // Focus first field
    editTitleInput.focus();
  }

  function exitEditMode(save) {
    if (save) {
      const newTitle = editTitleInput.value.trim();
      if (!newTitle) {
        editTitleInput.focus();
        editTitleInput.style.borderColor = 'var(--danger)';
        setTimeout(() => editTitleInput.style.borderColor = '', 1500);
        return;
      }
      state.title       = newTitle;
      state.description = editDescInput.value.trim();
      state.priority    = editPrioritySelect.value;
      const rawDue      = editDueInput.value;
      if (rawDue) state.dueISO = rawDue;

      renderCard();
      showToast('Task updated');
    } else {
      // Restore snapshot
      if (state._snapshot) {
        Object.assign(state, state._snapshot);
      }
    }

    state._snapshot = null;

    // Swap views
    cardEdit.hidden = true;
    cardView.hidden = false;

    // Return focus to Edit button
    openEditBtn.focus();
  }

  openEditBtn.addEventListener('click', enterEditMode);
  saveEditBtn.addEventListener('click', () => exitEditMode(true));
  cancelEditBtn.addEventListener('click', () => exitEditMode(false));

  // Escape in edit form = cancel
  cardEdit.addEventListener('keydown', e => {
    if (e.key === 'Escape') exitEditMode(false);
  });

  // Focus trap inside edit form
  (function setupFocusTrap() {
    const focusableSelectors = 'input, textarea, select, button:not([disabled])';

    cardEdit.addEventListener('keydown', function (e) {
      if (e.key !== 'Tab') return;
      const focusable = Array.from(cardEdit.querySelectorAll(focusableSelectors));
      if (!focusable.length) return;

      const first = focusable[0];
      const last  = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    });
  })();

  /* ══════════════════════════════════════════
     DELETE
  ══════════════════════════════════════════ */
  openDeleteBtn.addEventListener('click', () => {
    if (!confirm(`Delete "${state.title}"?`)) return;

    card.style.transition = 'opacity .3s ease, transform .3s ease';
    card.style.opacity    = '0';
    card.style.transform  = 'translateY(8px) scale(.97)';

    setTimeout(() => {
      card.hidden = true;
      deletedMsg.hidden = false;
    }, 320);

    showToast('Task deleted');
  });

  undoDeleteBtn.addEventListener('click', () => {
    deletedMsg.hidden = true;
    card.hidden       = false;
    card.style.opacity   = '';
    card.style.transform = '';
    showToast('Task restored');
  });

  /* ══════════════════════════════════════════
     TIMER — update every 30 seconds
  ══════════════════════════════════════════ */
  updateTimeDisplay();
  setInterval(updateTimeDisplay, 30_000);

  /* ══════════════════════════════════════════
     INIT
  ══════════════════════════════════════════ */
  renderCard();

})();