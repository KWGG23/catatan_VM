/* ─────────────────────────────────────────────
   NOTES APP — Frontend JavaScript
   Vanilla JS, zero dependencies
   ───────────────────────────────────────────── */

'use strict';

// ── CONFIG ──────────────────────────────────
const API_BASE = 'http://34.55.15.82:3000/api/notes';

// ── STATE ────────────────────────────────────
let allNotes      = [];
let activeNoteId  = null;
let isEditMode    = false;
let pendingDelete = null;
let searchQuery   = '';

// ── DOM REFS ─────────────────────────────────
const $ = id => document.getElementById(id);
const notesList    = $('notesList');
const notesCount   = $('notesCount');
const searchInput  = $('searchInput');
const emptyState   = $('emptyState');
const noteEditor   = $('noteEditor');
const viewMode     = $('viewMode');
const editMode     = $('editMode');
const noteTitleView= $('noteTitleView');
const noteBodyView = $('noteBodyView');
const noteDate     = $('noteDate');
const inputTitle   = $('inputTitle');
const inputBody    = $('inputBody');
const btnNew       = $('btnNew');
const btnCreate    = $('btnCreate');
const btnEdit      = $('btnEdit');
const btnDelete    = $('btnDelete');
const btnSave      = $('btnSave');
const btnCancel    = $('btnCancel');
const modalOverlay = $('modalOverlay');
const modalBody    = $('modalBody');
const modalCancel  = $('modalCancel');
const modalConfirm = $('modalConfirm');
const dbBadge      = $('dbBadge');
const dbLabel      = $('dbLabel');
const toastCont    = $('toastContainer');

// ── UTILITIES ────────────────────────────────
function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString('id-ID', {
    weekday: 'long', day: 'numeric',
    month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

function formatDateShort(ts) {
  const d   = new Date(ts);
  const now = new Date();
  const diff = now - d;
  const min  = Math.floor(diff / 60000);
  const hr   = Math.floor(diff / 3600000);
  const day  = Math.floor(diff / 86400000);

  if (min < 1)   return 'Baru saja';
  if (min < 60)  return `${min} mnt lalu`;
  if (hr  < 24)  return `${hr} jam lalu`;
  if (day < 7)   return `${day} hari lalu`;
  return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── TOAST ────────────────────────────────────
function showToast(message, type = 'info') {
  const icons = { success: '✓', error: '✕', info: '✦' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${icons[type] || '✦'}</span><span>${escapeHtml(message)}</span>`;
  toastCont.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('toast-out');
    setTimeout(() => toast.remove(), 280);
  }, 3000);
}

// ── DB BADGE ─────────────────────────────────
function setDbStatus(state) {
  dbBadge.className = `db-badge ${state}`;
  const labels = {
    connected: '🗄️ Database terhubung',
    error:     '❌ Koneksi gagal',
    default:   '⏳ Menghubungkan…'
  };
  dbLabel.textContent = labels[state] || labels.default;
}

// ── SKELETON LOADER ──────────────────────────
function showSkeletons(count = 4) {
  notesList.innerHTML = Array.from({ length: count }, () => `
    <li style="padding:12px 14px; margin-bottom:2px;">
      <div class="skeleton sk-title"></div>
      <div class="skeleton sk-preview"></div>
      <div class="skeleton sk-date"></div>
    </li>`).join('');
}

// ── RENDER NOTES LIST ────────────────────────
function renderList(notes) {
  const filtered = searchQuery
    ? notes.filter(n =>
        n.judul.toLowerCase().includes(searchQuery) ||
        n.isi.toLowerCase().includes(searchQuery))
    : notes;

  notesCount.textContent = filtered.length === notes.length
    ? `${notes.length} catatan`
    : `${filtered.length} dari ${notes.length} catatan`;

  if (filtered.length === 0) {
    notesList.innerHTML = `<div class="empty-list">${
      searchQuery ? `Tidak ada catatan untuk "${escapeHtml(searchQuery)}"` : 'Belum ada catatan.<br>Buat catatan pertama Anda!'
    }</div>`;
    return;
  }

  notesList.innerHTML = filtered.map((n, i) => `
    <li class="note-item${n.id === activeNoteId ? ' active' : ''}"
        data-id="${n.id}"
        style="animation-delay:${i * 40}ms">
      <div class="ni-title">${escapeHtml(n.judul)}</div>
      <div class="ni-preview">${escapeHtml(n.isi.slice(0, 60))}${n.isi.length > 60 ? '…' : ''}</div>
      <div class="ni-date">${formatDateShort(n.tanggal_dibuat)}</div>
    </li>`).join('');

  // attach click events
  notesList.querySelectorAll('.note-item').forEach(el => {
    el.addEventListener('click', () => openNote(parseInt(el.dataset.id)));
  });
}

// ── OPEN NOTE ────────────────────────────────
function openNote(id) {
  const note = allNotes.find(n => n.id === id);
  if (!note) return;

  activeNoteId = id;
  isEditMode   = false;

  noteTitleView.textContent = note.judul;
  noteBodyView.textContent  = note.isi;
  noteDate.textContent      = formatDate(note.tanggal_dibuat);

  showEditor();
  renderList(allNotes);
}

function showEditor(editImmediately = false) {
  emptyState.style.display = 'none';
  noteEditor.style.display = 'flex';

  if (editImmediately) {
    viewMode.style.display = 'none';
    editMode.style.display = 'flex';
    isEditMode = true;
  } else {
    viewMode.style.display = 'block';
    editMode.style.display = 'none';
    isEditMode = false;
  }
}

function showEmptyState() {
  emptyState.style.display = 'flex';
  noteEditor.style.display = 'none';
  activeNoteId = null;
  renderList(allNotes);
}

// ── FETCH ALL NOTES ──────────────────────────
async function fetchNotes(selectId = null) {
  showSkeletons();
  try {
    const res  = await fetch(API_BASE);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    allNotes   = json.data || [];
    setDbStatus('connected');
    renderList(allNotes);

    const idToSelect = selectId || activeNoteId;
    if (idToSelect && allNotes.find(n => n.id === idToSelect)) {
      openNote(idToSelect);
    } else if (allNotes.length > 0 && !activeNoteId) {
      // don't auto-open; leave empty state
      showEmptyState();
    } else if (allNotes.length === 0) {
      showEmptyState();
    }
  } catch (err) {
    setDbStatus('error');
    notesList.innerHTML = '<div class="empty-list">Gagal memuat catatan.<br>Pastikan server berjalan.</div>';
    console.error('fetchNotes:', err);
  }
}

// ── CREATE NEW ───────────────────────────────
function startNewNote() {
  activeNoteId = null;
  inputTitle.value = '';
  inputBody.value  = '';
  noteDate.textContent = 'Catatan baru';

  // deselect sidebar
  renderList(allNotes);

  emptyState.style.display = 'none';
  noteEditor.style.display = 'flex';
  viewMode.style.display   = 'none';
  editMode.style.display   = 'flex';
  isEditMode = true;

  // update toolbar badge
  document.querySelector('.note-badge').textContent = 'Baru';
  document.querySelector('.toolbar-right').style.visibility = 'hidden';

  setTimeout(() => inputTitle.focus(), 50);
}

// ── SAVE (Create or Update) ──────────────────
async function saveNote() {
  const judul = inputTitle.value.trim();
  const isi   = inputBody.value.trim();

  if (!judul) { showToast('Judul catatan tidak boleh kosong.', 'error'); inputTitle.focus(); return; }
  if (!isi)   { showToast('Isi catatan tidak boleh kosong.', 'error'); inputBody.focus(); return; }

  btnSave.disabled = true;
  btnSave.textContent = 'Menyimpan…';

  try {
    let res, json;
    if (activeNoteId) {
      // Update
      res  = await fetch(`${API_BASE}/${activeNoteId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ judul, isi })
      });
      json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Gagal memperbarui');
      showToast('Catatan berhasil diperbarui.', 'success');
      await fetchNotes(activeNoteId);
    } else {
      // Create
      res  = await fetch(API_BASE, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ judul, isi })
      });
      json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Gagal menyimpan');
      showToast('Catatan berhasil ditambahkan.', 'success');
      await fetchNotes(json.data.id);
    }
  } catch (err) {
    showToast(err.message, 'error');
    console.error('saveNote:', err);
  } finally {
    btnSave.disabled = false;
    btnSave.innerHTML = `
      <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
        <path d="M2 8L6 12L14 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
      Simpan`;
    document.querySelector('.toolbar-right').style.visibility = 'visible';
    document.querySelector('.note-badge').textContent = 'Catatan';
  }
}

// ── EDIT MODE ────────────────────────────────
function enterEditMode() {
  const note = allNotes.find(n => n.id === activeNoteId);
  if (!note) return;
  inputTitle.value = note.judul;
  inputBody.value  = note.isi;
  viewMode.style.display = 'none';
  editMode.style.display = 'flex';
  isEditMode = true;
  setTimeout(() => inputTitle.focus(), 50);
}

function cancelEdit() {
  if (!activeNoteId) {
    // was a new note, go back
    if (allNotes.length > 0) {
      openNote(allNotes[0].id);
    } else {
      showEmptyState();
    }
    document.querySelector('.toolbar-right').style.visibility = 'visible';
    document.querySelector('.note-badge').textContent = 'Catatan';
    return;
  }
  viewMode.style.display = 'block';
  editMode.style.display = 'none';
  isEditMode = false;
}

// ── DELETE ───────────────────────────────────
function confirmDelete(id) {
  const note = allNotes.find(n => n.id === id);
  if (!note) return;
  pendingDelete = id;
  modalBody.textContent = `"${note.judul}" akan dihapus secara permanen.`;
  modalOverlay.classList.add('open');
}

async function deleteNote(id) {
  try {
    const res  = await fetch(`${API_BASE}/${id}`, { method: 'DELETE' });
    const json = await res.json();
    if (!res.ok) throw new Error(json.message || 'Gagal menghapus');

    showToast(json.message || 'Catatan dihapus.', 'success');
    activeNoteId = null;
    await fetchNotes();
    if (allNotes.length > 0) {
      openNote(allNotes[0].id);
    } else {
      showEmptyState();
    }
  } catch (err) {
    showToast(err.message, 'error');
    console.error('deleteNote:', err);
  }
}

// ── EVENT LISTENERS ──────────────────────────
btnNew.addEventListener('click', startNewNote);
btnCreate.addEventListener('click', startNewNote);
btnEdit.addEventListener('click', enterEditMode);
btnDelete.addEventListener('click', () => { if (activeNoteId) confirmDelete(activeNoteId); });
btnSave.addEventListener('click', saveNote);
btnCancel.addEventListener('click', cancelEdit);

// Keyboard shortcut: Ctrl/Cmd+S
document.addEventListener('keydown', e => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's' && isEditMode) {
    e.preventDefault();
    saveNote();
  }
  if (e.key === 'Escape') {
    if (modalOverlay.classList.contains('open')) {
      modalOverlay.classList.remove('open');
      pendingDelete = null;
    } else if (isEditMode) {
      cancelEdit();
    }
  }
});

// Search
searchInput.addEventListener('input', () => {
  searchQuery = searchInput.value.toLowerCase().trim();
  renderList(allNotes);
});

// Modal
modalCancel.addEventListener('click', () => {
  modalOverlay.classList.remove('open');
  pendingDelete = null;
});

modalConfirm.addEventListener('click', async () => {
  if (pendingDelete === null) return;
  const id = pendingDelete;
  pendingDelete = null;
  modalOverlay.classList.remove('open');
  await deleteNote(id);
});

modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) {
    modalOverlay.classList.remove('open');
    pendingDelete = null;
  }
});

// ── INIT ─────────────────────────────────────
setDbStatus('default');
fetchNotes();
