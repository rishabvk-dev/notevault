/**
 * NoteVault — script.js
 * Complete notes app logic: CRUD, localStorage, search, sort, pin, auto-save
 */

/* ============================================================
   CONSTANTS & STATE
   ============================================================ */

const STORAGE_KEY   = 'notevault_notes';
const MAX_CHARS     = 2000;
const AUTO_SAVE_MS  = 800;   // auto-save debounce delay

// Card accent colors cycled per note index
const ACCENT_COLORS = [
  '#4af0c8', '#3d8bff', '#ff5faf', '#f0b44a',
  '#a78bfa', '#34d399', '#fb7185', '#60a5fa'
];

// App state
let notes          = [];       // array of note objects
let currentFilter  = 'all';    // 'all' | 'pinned'
let currentView    = 'grid';   // 'grid' | 'list'
let sortOrder      = 'newest'; // 'newest' | 'oldest'
let editingNoteId  = null;     // id of note being edited (null = new)
let deleteTargetId = null;     // id queued for deletion
let autoSaveTimer  = null;     // debounce timer reference
let isPinnedInEditor = false;  // pin state while modal is open
let searchQuery    = '';       // current search string

/* ============================================================
   INIT
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  loadNotes();
  renderNotes();
  updateStats();
  updateCounts();

  // Close sidebar when clicking outside on mobile
  document.addEventListener('click', handleOutsideClick);

  // Keyboard shortcuts
  document.addEventListener('keydown', handleKeyboard);
});

/* ============================================================
   LOCAL STORAGE
   ============================================================ */

/** Load notes array from localStorage */
function loadNotes() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    notes = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(notes)) notes = [];
  } catch {
    notes = [];
  }
}

/** Persist notes array to localStorage */
function persistNotes() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
}

/* ============================================================
   RENDER
   ============================================================ */

/** Main render: filter → sort → display cards */
function renderNotes() {
  const grid       = document.getElementById('notesGrid');
  const emptyState = document.getElementById('emptyState');

  // Apply filter
  let filtered = currentFilter === 'pinned'
    ? notes.filter(n => n.pinned)
    : [...notes];

  // Apply search
  if (searchQuery.trim()) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(n =>
      n.title.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q)
    );
  }

  // Sort
  filtered.sort((a, b) => {
    const ta = new Date(a.updatedAt).getTime();
    const tb = new Date(b.updatedAt).getTime();
    return sortOrder === 'newest' ? tb - ta : ta - tb;
  });

  // Pinned always first
  filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));

  // Empty state
  if (filtered.length === 0) {
    emptyState.classList.add('visible');
    grid.innerHTML = '';
    return;
  }
  emptyState.classList.remove('visible');

  // Build cards
  grid.innerHTML = filtered.map((note, index) =>
    buildCard(note, index)
  ).join('');
}

/** Build HTML string for a single note card */
function buildCard(note, index) {
  const accent   = ACCENT_COLORS[index % ACCENT_COLORS.length];
  const title    = note.title.trim()   || 'Untitled';
  const preview  = note.content.trim() || 'No content yet...';
  const time     = formatTime(note.updatedAt);
  const isUntitled = !note.title.trim();
  const isPinned = note.pinned;

  return `
    <article
      class="note-card ${isPinned ? 'pinned' : ''}"
      data-id="${note.id}"
      onclick="openEditor('${note.id}')"
      style="--card-accent: ${accent}"
    >
      <div class="color-strip" style="background: ${accent}"></div>

      <div class="card-top">
        <h3 class="note-title ${isUntitled ? 'untitled' : ''}">${escapeHtml(title)}</h3>
        <div class="card-badges">
          ${isPinned ? '<span class="badge-pin" title="Pinned">◆</span>' : ''}
        </div>
      </div>

      <div class="note-body">
        <p class="note-preview">${escapeHtml(preview)}</p>
      </div>

      <div class="card-footer">
        <span class="note-time">${time}</span>
        <div class="card-actions" onclick="event.stopPropagation()">
          <button
            class="card-btn ${isPinned ? 'pin-active' : ''}"
            onclick="togglePin('${note.id}')"
            title="${isPinned ? 'Unpin' : 'Pin'}"
          >◆</button>
          <button
            class="card-btn"
            onclick="openEditor('${note.id}')"
            title="Edit"
          >✎</button>
          <button
            class="card-btn delete"
            onclick="requestDelete('${note.id}')"
            title="Delete"
          >✕</button>
        </div>
      </div>
    </article>
  `;
}

/* ============================================================
   EDITOR MODAL
   ============================================================ */

/**
 * Open the editor modal.
 * @param {string|null} noteId — existing note id, or null/undefined for new note
 */
function openEditor(noteId) {
  const overlay  = document.getElementById('modalOverlay');
  const badge    = document.getElementById('modalBadge');
  const tsEl     = document.getElementById('modalTimestamp');
  const titleEl  = document.getElementById('modalTitle');
  const contentEl= document.getElementById('modalContent');
  const pinBtn   = document.getElementById('pinBtn');

  if (noteId && typeof noteId === 'string') {
    // Editing existing note
    const note = notes.find(n => n.id === noteId);
    if (!note) return;
    editingNoteId    = note.id;
    isPinnedInEditor = note.pinned;
    titleEl.value    = note.title;
    contentEl.value  = note.content;
    badge.textContent= 'Editing Note';
    tsEl.textContent = 'Updated ' + formatTime(note.updatedAt);
  } else {
    // New note
    editingNoteId    = null;
    isPinnedInEditor = false;
    titleEl.value    = '';
    contentEl.value  = '';
    badge.textContent= 'New Note';
    tsEl.textContent = '';
  }

  // Sync pin button
  syncPinButton();

  // Update char indicator
  updateCharIndicator(contentEl.value.length);

  // Open modal
  overlay.classList.add('open');
  titleEl.focus();
}

/** Close the editor modal and cancel auto-save */
function closeEditor() {
  clearTimeout(autoSaveTimer);
  document.getElementById('modalOverlay').classList.remove('open');
  editingNoteId    = null;
  isPinnedInEditor = false;
}

/** Handle click on overlay background → close if clicking backdrop */
function handleOverlayClick(event) {
  if (event.target === document.getElementById('modalOverlay')) {
    closeEditor();
  }
}

/* ============================================================
   SAVE / CREATE / UPDATE NOTE
   ============================================================ */

/** Save note (called by Save button) */
function saveNote() {
  const title   = document.getElementById('modalTitle').value.trim();
  const content = document.getElementById('modalContent').value.trim();

  if (!title && !content) {
    showToast('⚠ Add a title or some content first');
    return;
  }

  if (content.length > MAX_CHARS) {
    showToast('⚠ Content exceeds 2000 character limit');
    return;
  }

  if (editingNoteId) {
    // Update existing
    const idx = notes.findIndex(n => n.id === editingNoteId);
    if (idx !== -1) {
      notes[idx].title     = title;
      notes[idx].content   = content;
      notes[idx].pinned    = isPinnedInEditor;
      notes[idx].updatedAt = new Date().toISOString();
    }
    showToast('✓ Note updated');
  } else {
    // Create new
    const note = {
      id:        generateId(),
      title:     title,
      content:   content,
      pinned:    isPinnedInEditor,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    notes.unshift(note);
    showToast('✓ Note saved');
  }

  persistNotes();
  closeEditor();
  renderNotes();
  updateStats();
  updateCounts();
}

/* ============================================================
   AUTO-SAVE
   ============================================================ */

/** Triggered on every content input — debounced auto-save */
function handleContentInput() {
  const content = document.getElementById('modalContent').value;

  // Update char indicator
  updateCharIndicator(content.length);

  // Auto-save (only when editing an existing note, not drafts)
  clearTimeout(autoSaveTimer);
  if (editingNoteId) {
    autoSaveTimer = setTimeout(() => {
      const idx = notes.findIndex(n => n.id === editingNoteId);
      if (idx !== -1) {
        notes[idx].content   = content.trim();
        notes[idx].updatedAt = new Date().toISOString();
        persistNotes();
        renderNotes();
        updateStats();
        // Subtle indicator — don't show toast to avoid spamming
      }
    }, AUTO_SAVE_MS);
  }
}

/** Triggered on title input */
function handleTitleInput() {
  // Auto-save title for existing note
  clearTimeout(autoSaveTimer);
  if (editingNoteId) {
    autoSaveTimer = setTimeout(() => {
      const idx = notes.findIndex(n => n.id === editingNoteId);
      if (idx !== -1) {
        notes[idx].title     = document.getElementById('modalTitle').value.trim();
        notes[idx].updatedAt = new Date().toISOString();
        persistNotes();
        renderNotes();
        updateCounts();
      }
    }, AUTO_SAVE_MS);
  }
}

/* ============================================================
   CHARACTER INDICATOR
   ============================================================ */

function updateCharIndicator(len) {
  const bar      = document.getElementById('charBar');
  const count    = document.getElementById('charCount');
  const pct      = Math.min((len / MAX_CHARS) * 100, 100);

  bar.style.width = pct + '%';
  count.textContent = len + ' / ' + MAX_CHARS;

  bar.classList.remove('warning', 'danger');
  if (pct >= 90)      bar.classList.add('danger');
  else if (pct >= 70) bar.classList.add('warning');
}

/* ============================================================
   PIN
   ============================================================ */

/** Toggle pin from editor modal header button */
function togglePinInEditor() {
  isPinnedInEditor = !isPinnedInEditor;
  syncPinButton();
  showToast(isPinnedInEditor ? '◆ Pinned' : '◇ Unpinned');
}

/** Toggle pin directly from card (without opening editor) */
function togglePin(noteId) {
  const idx = notes.findIndex(n => n.id === noteId);
  if (idx === -1) return;
  notes[idx].pinned    = !notes[idx].pinned;
  notes[idx].updatedAt = new Date().toISOString();
  persistNotes();
  renderNotes();
  updateCounts();
  showToast(notes[idx].pinned ? '◆ Pinned' : '◇ Unpinned');
}

/** Sync pin button appearance in modal */
function syncPinButton() {
  const btn = document.getElementById('pinBtn');
  if (isPinnedInEditor) {
    btn.classList.add('pin-active');
    btn.title = 'Unpin';
  } else {
    btn.classList.remove('pin-active');
    btn.title = 'Pin';
  }
}

/* ============================================================
   DELETE
   ============================================================ */

/** Open delete confirmation modal */
function requestDelete(noteId) {
  deleteTargetId = noteId;
  const overlay = document.getElementById('confirmOverlay');
  overlay.classList.add('open');
}

/** User confirmed delete */
function confirmDelete() {
  if (!deleteTargetId) return;
  notes = notes.filter(n => n.id !== deleteTargetId);
  deleteTargetId = null;
  persistNotes();
  renderNotes();
  updateStats();
  updateCounts();
  closeConfirm();
  showToast('✕ Note deleted');
}

/** Close confirm modal without deleting */
function closeConfirm() {
  document.getElementById('confirmOverlay').classList.remove('open');
  deleteTargetId = null;
}

/* ============================================================
   SEARCH
   ============================================================ */

/** Live search filter */
function searchNotes(query) {
  searchQuery = query;
  const clearBtn = document.getElementById('searchClear');
  clearBtn.classList.toggle('visible', query.length > 0);
  renderNotes();
}

/** Clear search input */
function clearSearch() {
  document.getElementById('searchInput').value = '';
  searchQuery = '';
  document.getElementById('searchClear').classList.remove('visible');
  renderNotes();
}

/* ============================================================
   FILTER
   ============================================================ */

/** Switch between All / Pinned */
function filterNotes(filter, btnEl) {
  currentFilter = filter;

  // Update active nav item
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');

  // Update section title
  const titleMap = { all: 'All Notes', pinned: 'Pinned Notes' };
  document.getElementById('sectionTitle').textContent = titleMap[filter] || 'Notes';

  renderNotes();

  // Auto-close sidebar on mobile
  if (window.innerWidth <= 768) closeSidebar();
}

/* ============================================================
   SORT
   ============================================================ */

function toggleSort() {
  sortOrder = sortOrder === 'newest' ? 'oldest' : 'newest';
  document.getElementById('sortLabel').textContent =
    sortOrder === 'newest' ? 'Newest First' : 'Oldest First';
  renderNotes();
}

/* ============================================================
   VIEW MODE
   ============================================================ */

function setView(view, btnEl) {
  currentView = view;
  document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
  if (btnEl) btnEl.classList.add('active');
  const grid = document.getElementById('notesGrid');
  grid.classList.toggle('list-view', view === 'list');
}

/* ============================================================
   SIDEBAR (mobile)
   ============================================================ */

function toggleSidebar() {
  const sidebar = document.getElementById('sidebar');
  sidebar.classList.toggle('open');

  // Create/remove overlay
  if (sidebar.classList.contains('open')) {
    const overlay = document.createElement('div');
    overlay.className = 'sidebar-overlay';
    overlay.id = 'sidebarOverlay';
    overlay.onclick = closeSidebar;
    document.body.appendChild(overlay);
  } else {
    removeSidebarOverlay();
  }
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  removeSidebarOverlay();
}

function removeSidebarOverlay() {
  const overlay = document.getElementById('sidebarOverlay');
  if (overlay) overlay.remove();
}

function handleOutsideClick(e) {
  const sidebar = document.getElementById('sidebar');
  const menuBtn = document.getElementById('mobileMenuBtn');
  if (
    window.innerWidth <= 768 &&
    sidebar.classList.contains('open') &&
    !sidebar.contains(e.target) &&
    !menuBtn.contains(e.target)
  ) {
    closeSidebar();
  }
}

/* ============================================================
   STATS
   ============================================================ */

function updateStats() {
  document.getElementById('statTotal').textContent = notes.length;

  // Count total words across all notes
  const words = notes.reduce((acc, n) => {
    const w = (n.title + ' ' + n.content).trim().split(/\s+/).filter(Boolean).length;
    return acc + w;
  }, 0);
  document.getElementById('statWords').textContent = words.toLocaleString();

  // Last updated
  if (notes.length === 0) {
    document.getElementById('statLastUpdated').textContent = '—';
    return;
  }
  const latest = notes.reduce((a, b) =>
    new Date(a.updatedAt) > new Date(b.updatedAt) ? a : b
  );
  document.getElementById('statLastUpdated').textContent = formatTime(latest.updatedAt);
}

function updateCounts() {
  document.getElementById('countAll').textContent    = notes.length;
  document.getElementById('countPinned').textContent = notes.filter(n => n.pinned).length;
}

/* ============================================================
   KEYBOARD SHORTCUTS
   ============================================================ */

function handleKeyboard(e) {
  // Cmd/Ctrl + N → new note
  if ((e.metaKey || e.ctrlKey) && e.key === 'n') {
    e.preventDefault();
    openEditor();
    return;
  }
  // Escape → close modals
  if (e.key === 'Escape') {
    const confirmOpen = document.getElementById('confirmOverlay').classList.contains('open');
    const editorOpen  = document.getElementById('modalOverlay').classList.contains('open');
    if (confirmOpen)  closeConfirm();
    else if (editorOpen) closeEditor();
  }
  // Cmd/Ctrl + Enter → save note (when editor is open)
  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
    if (document.getElementById('modalOverlay').classList.contains('open')) {
      saveNote();
    }
  }
}

/* ============================================================
   UTILITIES
   ============================================================ */

/** Generate a unique ID */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

/** Escape HTML to prevent XSS */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Format ISO date string to friendly relative/absolute label */
function formatTime(isoString) {
  const date  = new Date(isoString);
  const now   = new Date();
  const diffMs = now - date;
  const diffSec  = Math.floor(diffMs / 1000);
  const diffMin  = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay  = Math.floor(diffHour / 24);

  if (diffSec < 60)   return 'just now';
  if (diffMin < 60)   return `${diffMin}m ago`;
  if (diffHour < 24)  return `${diffHour}h ago`;
  if (diffDay < 7)    return `${diffDay}d ago`;

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/* ---- Toast Notification ---- */
let toastTimer = null;

function showToast(message) {
  const toast = document.getElementById('toast');
  clearTimeout(toastTimer);
  toast.textContent = message;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2500);
}
