/* ===================================================
   Fontbase — Main Application Script
   Features: Search, Favourites, Tag Filters, Font Drawer
   =================================================== */

document.addEventListener('DOMContentLoaded', () => {
    initDialogs();
    initSearch();
    initPreview();
    initFilterBar();
    initFavourites();
    applyRandomFontsToTitle();
});

/* ─── DIALOGS ─── */
function initDialogs() {
    // Close buttons
    document.querySelectorAll('.close-btn[data-dialog]').forEach(btn => {
        const dialog = document.getElementById(btn.dataset.dialog);
        if (dialog) btn.addEventListener('click', () => dialog.close());
    });

    // Click-outside to close
    document.querySelectorAll('dialog').forEach(dialog => {
        dialog.addEventListener('click', e => {
            if (e.target === dialog) dialog.close();
        });
    });

    // Upload
    const uploadBtn = document.getElementById('uploadBtn');
    const uploadDialog = document.getElementById('uploadDialog');
    uploadBtn?.addEventListener('click', () => uploadDialog.showModal());

    // Preview
    const previewBtn = document.getElementById('previewBtn');
    const previewDialog = document.getElementById('previewDialog');
    previewBtn?.addEventListener('click', () => previewDialog.showModal());
}

/* ─── PREVIEW CONTROLS ─── */
function initPreview() {
    const textInput = document.getElementById('previewText');
    const sizeInput = document.getElementById('fontSize');
    const sizeValue = document.getElementById('fontSizeValue');

    function updatePreviews() {
        const text = textInput.value || 'The quick brown fox jumps over the lazy dog';
        const size = sizeInput.value + 'px';
        document.querySelectorAll('.preview').forEach(p => {
            p.textContent = text;
            p.style.fontSize = size;
        });
        sizeValue.textContent = sizeInput.value + 'px';
    }

    textInput?.addEventListener('input', updatePreviews);
    sizeInput?.addEventListener('input', updatePreviews);
    updatePreviews();
}

/* ─── SEARCH ─── */
function initSearch() {
    const input = document.getElementById('searchInput');
    const suggestions = document.getElementById('searchSuggestions');
    const fontItems = document.querySelectorAll('.font-item');

    const data = { projects: new Set(), tags: new Set() };
    fontItems.forEach(item => {
        item.querySelectorAll('.project-pill').forEach(p => data.projects.add(p.textContent.trim()));
        item.querySelectorAll('.tag-pill').forEach(p => data.tags.add(p.textContent.trim()));
    });
    data.projects = [...data.projects];
    data.tags = [...data.tags];

    let highlightIdx = -1;

    input?.addEventListener('input', function () {
        applyVisibility();
        const q = this.value.toLowerCase().trim();
        if (!q) { suggestions.style.display = 'none'; return; }
        renderSuggestions(q, data, suggestions, input);
    });

    input?.addEventListener('keydown', e => {
        const items = suggestions.querySelectorAll('.suggestion-item');
        if (e.key === 'ArrowDown') { e.preventDefault(); highlightIdx = Math.min(highlightIdx + 1, items.length - 1); highlightSuggestions(items, highlightIdx); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); highlightIdx = Math.max(highlightIdx - 1, -1); highlightSuggestions(items, highlightIdx); }
        else if (e.key === 'Enter' && highlightIdx >= 0) { e.preventDefault(); items[highlightIdx].click(); }
        else if (e.key === 'Escape') { suggestions.style.display = 'none'; highlightIdx = -1; }
    });

    document.addEventListener('click', e => {
        if (!input.contains(e.target) && !suggestions.contains(e.target)) suggestions.style.display = 'none';
    });
}

function renderSuggestions(q, data, container, input) {
    const hits = [];
    ['Commercial use', 'Personal use only'].forEach(s => { if (s.toLowerCase().includes(q)) hits.push({ text: s, type: 'license' }); });
    data.projects.forEach(s => { if (s.toLowerCase().includes(q)) hits.push({ text: s, type: 'project' }); });
    data.tags.forEach(s => { if (s.toLowerCase().includes(q)) hits.push({ text: s, type: 'tag' }); });

    if (!hits.length) { container.style.display = 'none'; return; }
    container.innerHTML = hits.slice(0, 8).map(h =>
        `<div class="suggestion-item" data-text="${h.text}">${h.text}<span class="suggestion-type">${h.type}</span></div>`
    ).join('');
    container.style.display = 'block';
    container.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', () => {
            input.value = item.dataset.text;
            input.dispatchEvent(new Event('input'));
            container.style.display = 'none';
        });
    });
}

function highlightSuggestions(items, idx) {
    items.forEach((item, i) => item.classList.toggle('highlighted', i === idx));
}

/* ─── TAG FILTER BAR ─── */
function initFilterBar() {
    document.querySelectorAll('.filter-pill').forEach(pill => {
        pill.addEventListener('click', () => {
            document.querySelectorAll('.filter-pill').forEach(p => p.classList.remove('active'));
            pill.classList.add('active');
            applyVisibility();
        });
    });
}

function getActiveFilter() {
    const active = document.querySelector('.filter-pill.active');
    return active ? active.dataset.tag : 'all';
}

/* ─── FAVOURITES ─── */
const FAV_KEY = 'fontbase_favourites';

function getFavourites() {
    try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY)) || []); } catch { return new Set(); }
}

function saveFavourites(set) {
    localStorage.setItem(FAV_KEY, JSON.stringify([...set]));
}

function initFavourites() {
    const favs = getFavourites();
    // Restore star state
    document.querySelectorAll('.fav-btn').forEach(btn => {
        if (favs.has(btn.dataset.font)) {
            btn.textContent = '★';
            btn.classList.add('active');
        }
    });

    // Toggle button
    const favToggle = document.getElementById('favToggleBtn');
    favToggle?.addEventListener('click', () => {
        favToggle.classList.toggle('active');
        applyVisibility();
    });
}

function toggleFavourite(btn) {
    const filename = btn.dataset.font;
    const favs = getFavourites();
    if (favs.has(filename)) {
        favs.delete(filename);
        btn.textContent = '☆';
        btn.classList.remove('active');
    } else {
        favs.add(filename);
        btn.textContent = '★';
        btn.classList.add('active');
    }
    saveFavourites(favs);
    applyVisibility();
}

/* ─── UNIFIED VISIBILITY ─── */
function applyVisibility() {
    const query = (document.getElementById('searchInput')?.value || '').toLowerCase().trim();
    const activeTag = getActiveFilter();
    const showFavsOnly = document.getElementById('favToggleBtn')?.classList.contains('active');
    const favs = getFavourites();

    let visibleCount = 0;
    document.querySelectorAll('.font-item').forEach(item => {
        const name = item.dataset.fontName?.toLowerCase() || '';
        const filename = item.dataset.fontFilename?.toLowerCase() || '';
        const source = item.dataset.fontSource?.toLowerCase() || '';
        const commercial = item.dataset.fontCommercial || '';
        const projects = item.dataset.fontProjects?.toLowerCase() || '';
        const tags = item.dataset.fontTags?.toLowerCase() || '';
        const searchable = `${name} ${filename} ${source} ${commercial} ${projects} ${tags}`;

        const passSearch = !query || searchable.includes(query);
        const tagList = tags.split(',').map(t => t.trim()).filter(Boolean);
        const passFilter = activeTag === 'all'
            || (activeTag === 'commercial' ? commercial === 'true' : tagList.includes(activeTag));
        const passFav = !showFavsOnly || favs.has(item.dataset.fontFilename);

        const visible = passSearch && passFilter && passFav;
        item.style.display = visible ? '' : 'none';
        if (visible) visibleCount++;
    });

    // Empty state
    const empty = document.getElementById('emptyState');
    if (empty) empty.classList.toggle('visible', visibleCount === 0);
}

/* ─── PILL TRUNCATION (legacy compat) ─── */
document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('.pill-group').forEach(group => {
        const pills = group.querySelectorAll('.pill');
        if (pills.length > 3) {
            for (let i = 3; i < pills.length; i++) pills[i].classList.add('hidden');
            const more = document.createElement('span');
            more.className = 'pill more-pill';
            more.textContent = `+${pills.length - 3}`;
            more.onclick = () => {
                const expanded = more.classList.toggle('expanded');
                pills.forEach((p, i) => { if (i >= 3) p.classList.toggle('hidden', !expanded); });
                more.textContent = expanded ? 'Less' : `+${pills.length - 3}`;
            };
            group.appendChild(more);
        }
    });
});

/* ─── RANDOM FONTS ON TITLE ─── */
function applyRandomFontsToTitle() {
    const h1 = document.getElementById('appTitle');
    if (!h1) return;
    const fontNames = [...document.querySelectorAll('.font-name')].map(el => el.textContent.trim());
    if (!fontNames.length) return;
    h1.innerHTML = h1.textContent.split('').map(char =>
        char === ' ' ? ' ' : `<span style="font-family:'${fontNames[Math.floor(Math.random() * fontNames.length)]}';">${char}</span>`
    ).join('');
}

/* ─── EDIT MODAL (global function used in inline onclick) ─── */
function openEditModal(filename, name, source, commercialUse, projects, tags) {
    document.getElementById('editFilename').value = filename;
    document.getElementById('editFontName').value = name;
    document.getElementById('editSource').value = source;
    document.getElementById(commercialUse ? 'editCommercialUseAllowed' : 'editCommercialUseNotAllowed').checked = true;
    document.getElementById('editProjects').value = projects.replace(/,$/, '');
    document.getElementById('editTags').value = tags.replace(/,$/, '');
    document.getElementById('editDialog').showModal();
}

/* ─── FONT DETAIL DRAWER ─── */
function handleCardClick(event, card) {
    // Don't open drawer if clicking buttons
    if (event.target.closest('button') || event.target.closest('a')) return;
    openDrawer(card);
}

function openDrawer(card) {
    const name = card.dataset.fontName;
    const filename = card.dataset.fontFilename;
    const source = card.dataset.fontSource;
    const commercial = card.dataset.fontCommercial === 'true';
    const projects = card.dataset.fontProjects ? card.dataset.fontProjects.split(',').filter(Boolean) : [];
    const tags = card.dataset.fontTags ? card.dataset.fontTags.split(',').filter(Boolean) : [];

    // Header
    document.getElementById('drawerFontName').textContent = name;
    document.getElementById('drawerFilename').textContent = filename;
    document.getElementById('drawerFontName').style.fontFamily = `'${name}'`;

    // Meta rows
    const metaEl = document.getElementById('drawerMeta');
    const rows = [
        ['Filename', filename],
        ['Source', source ? (source.startsWith('http') ? `<a href="${source}" target="_blank" rel="noopener">${new URL(source).hostname}</a>` : source) : '—'],
        ['Commercial Use', commercial ? '<span class="pill commercial-use-pill">Allowed</span>' : '<span class="pill personal-use-pill">Personal only</span>'],
        ['Projects', projects.length ? projects.map(p => `<span class="pill project-pill">${p}</span>`).join(' ') : '—'],
        ['Tags', tags.length ? tags.map(t => `<span class="pill tag-pill">${t}</span>`).join(' ') : '—'],
    ];
    metaEl.innerHTML = rows.map(([l, v]) =>
        `<div class="drawer-meta-row"><span class="drawer-meta-label">${l}</span><span class="drawer-meta-value">${v}</span></div>`
    ).join('');

    // Glyphs
    const glyphEl = document.getElementById('drawerGlyphs');
    const chars = 'AaBbCcDdEeFfGgHhIiJjKkLlMmNnOoPpQqRrSsTtUuVvWwXxYyZz0123456789.,!?@#&%';
    glyphEl.innerHTML = [...chars].map(c =>
        `<div class="glyph-cell" style="font-family:'${name}'">${c}<span class="glyph-label">${c.charCodeAt(0)}</span></div>`
    ).join('');

    // Similar fonts (by shared tags)
    const similarEl = document.getElementById('drawerSimilar');
    const similarSection = document.getElementById('drawerSimilarSection');
    const similar = [];
    if (tags.length) {
        document.querySelectorAll('.font-item').forEach(other => {
            if (other.dataset.fontFilename === filename) return;
            const otherTags = other.dataset.fontTags ? other.dataset.fontTags.split(',').filter(Boolean) : [];
            const shared = otherTags.filter(t => tags.includes(t));
            if (shared.length) similar.push({ name: other.dataset.fontName, filename: other.dataset.fontFilename, card: other });
        });
    }
    if (similar.length) {
        similarEl.innerHTML = similar.slice(0, 6).map(s =>
            `<div class="similar-card" onclick="closeDrawer(); setTimeout(() => openDrawer(document.querySelector('[data-font-filename=\\'${s.filename}\\']')), 350)">
                <div class="similar-card-name">${s.name}</div>
                <div class="similar-card-preview" style="font-family:'${s.name}'">Aa Bb Cc</div>
             </div>`
        ).join('');
        similarSection.style.display = '';
    } else {
        similarSection.style.display = 'none';
    }

    // Open
    document.getElementById('fontDrawer').classList.add('open');
    document.getElementById('drawerOverlay').classList.add('visible');
    document.body.style.overflow = 'hidden';
}

function closeDrawer() {
    document.getElementById('fontDrawer').classList.remove('open');
    document.getElementById('drawerOverlay').classList.remove('visible');
    document.body.style.overflow = '';
}

// Close on Escape
document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
        closeDrawer();
        closeSystems();
    }
});

/* ================================================================
   FONT SYSTEMS
   Persistent typography scales per project, stored in localStorage.
   Each system: { id, name, project, baseSize, roles[] }
   Each role:   { id, label, font, size, weight, color, style, lineHeight }
   ================================================================ */

const SYSTEMS_KEY = 'fontbase_systems';

// ── Storage helpers ──────────────────────────────────────────────
function getSystems() {
    try { return JSON.parse(localStorage.getItem(SYSTEMS_KEY)) || []; }
    catch { return []; }
}
function saveSystems(arr) {
    localStorage.setItem(SYSTEMS_KEY, JSON.stringify(arr));
}
function uid() {
    return Math.random().toString(36).slice(2, 10);
}

// ── Panel open/close ─────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
    const btn = document.getElementById('systemsBtn');
    btn?.addEventListener('click', openSystems);

    // Ensure list stays in sync when modals close
    document.getElementById('systemEditorDialog')?.addEventListener('close', renderSystemsList);
    document.getElementById('newSystemDialog')?.addEventListener('close', renderSystemsList);
});

function openSystems() {
    renderSystemsList();
    document.getElementById('systemsPanel').classList.add('open');
    document.getElementById('systemsOverlay').classList.add('visible');
    document.body.style.overflow = 'hidden';
}
function closeSystems() {
    document.getElementById('systemsPanel')?.classList.remove('open');
    document.getElementById('systemsOverlay')?.classList.remove('visible');
    document.body.style.overflow = '';
}

// ── Systems list ─────────────────────────────────────────────────
function renderSystemsList() {
    const systems = getSystems();
    const list    = document.getElementById('systemsList');
    const empty   = document.getElementById('systemsEmpty');
    if (!list) return;

    if (!systems.length) {
        list.innerHTML  = '';
        empty.style.display = '';
        return;
    }
    empty.style.display = 'none';

    list.innerHTML = systems.map(sys => {
        const previewRows = sys.roles.slice(0, 4).map(r => {
            const ff = r.font ? `'${r.font}'` : 'inherit';
            return `<div class="scale-preview-row">
                <span class="scale-preview-label">${escHtml(r.label)}</span>
                <span class="scale-preview-text" style="font-family:${ff};font-size:${r.size}px;font-weight:${r.weight};color:${r.color || 'inherit'};font-style:${r.style || 'normal'}">${escHtml(r.label)} — The quick brown fox</span>
            </div>`;
        }).join('');

        return `<div class="system-card">
            <div class="system-card-header">
                <div class="system-card-meta">
                    <div class="system-card-name">${escHtml(sys.name)}</div>
                    <div class="system-card-project">${sys.project ? `<span>${escHtml(sys.project)}</span>` : ''}</div>
                </div>
                <div class="system-card-actions">
                    <button class="btn btn-ghost" style="font-size:0.8rem" onclick="openSystemEditor('${sys.id}')">✏ Edit</button>
                    <button class="btn btn-ghost" style="font-size:0.8rem;color:var(--danger)" onclick="deleteSystem('${sys.id}')">🗑</button>
                </div>
            </div>
            <div class="system-scale-preview">${previewRows || '<span style="color:var(--text-dim);font-size:0.8rem">No type roles yet — click Edit to add some.</span>'}</div>
        </div>`;
    }).join('');
}

function deleteSystem(id) {
    if (!confirm('Delete this font system?')) return;
    saveSystems(getSystems().filter(s => s.id !== id));
    renderSystemsList();
}

// ── New / Edit system modal ──────────────────────────────────────
function openNewSystemModal(existingId) {
    const editing = existingId ? getSystems().find(s => s.id === existingId) : null;
    document.getElementById('editingSystemId').value = existingId || '';
    document.getElementById('newSystemTitle').textContent = editing ? 'Edit System' : 'New Font System';
    document.getElementById('newSystemName').value    = editing ? editing.name    : '';
    document.getElementById('newSystemProject').value = editing ? editing.project : '';
    document.getElementById('newSystemBase').value    = editing ? editing.baseSize : 16;

    const saveBtn = document.querySelector('#newSystemDialog .upload-button');
    if (saveBtn) saveBtn.textContent = editing ? 'Save Changes' : 'Create System';

    document.getElementById('newSystemDialog').showModal();
}

function saveNewSystem() {
    const name     = document.getElementById('newSystemName').value.trim();
    const project  = document.getElementById('newSystemProject').value.trim();
    const baseSize = parseInt(document.getElementById('newSystemBase').value) || 16;
    const editId   = document.getElementById('editingSystemId').value;

    if (!name) { alert('Please enter a system name.'); return; }

    let systems = getSystems();

    if (editId) {
        systems = systems.map(s => s.id === editId ? { ...s, name, project, baseSize } : s);
    } else {
        systems.push({ id: uid(), name, project, baseSize, roles: [] });
    }

    saveSystems(systems);
    document.getElementById('newSystemDialog').close();
    renderSystemsList();
}

// ── System editor ────────────────────────────────────────────────
let _editingSystemId = null;

function openSystemEditor(id) {
    _editingSystemId = id;
    const sys = getSystems().find(s => s.id === id);
    if (!sys) return;

    document.getElementById('editorSystemName').textContent    = sys.name;
    document.getElementById('editorSystemProject').textContent = sys.project ? `Project: ${sys.project}` : '';

    renderRoles(sys);
    renderSystemPreview(sys);
    document.getElementById('systemEditorDialog').showModal();
}

function getEditingSystem() {
    return getSystems().find(s => s.id === _editingSystemId);
}
function updateEditingSystem(sys) {
    saveSystems(getSystems().map(s => s.id === sys.id ? sys : s));
}

// ── Roles rendering ──────────────────────────────────────────────
const DEFAULT_ROLES = [
    { label: 'Display',   size: 48, weight: 700, color: '#f1f5f9', style: 'normal', lineHeight: 1.1 },
    { label: 'Heading',   size: 32, weight: 600, color: '#f1f5f9', style: 'normal', lineHeight: 1.2 },
    { label: 'Body',      size: 16, weight: 400, color: '#94a3b8', style: 'normal', lineHeight: 1.6 },
    { label: 'Caption',   size: 12, weight: 400, color: '#64748b', style: 'normal', lineHeight: 1.4 },
];
const WEIGHT_OPTIONS = [
    [100,'Thin'],[200,'Extra Light'],[300,'Light'],[400,'Regular'],
    [500,'Medium'],[600,'Semi Bold'],[700,'Bold'],[800,'Extra Bold'],[900,'Black']
];

function getAvailableFonts() {
    return [...document.querySelectorAll('.font-name')].map(el => el.textContent.trim());
}

function renderRoles(sys) {
    const container = document.getElementById('systemRoles');
    if (!container) return;
    const fonts = getAvailableFonts();
    const fontOptions = ['', ...fonts].map(f =>
        `<option value="${escHtml(f)}">${f || '(inherit / system)'}</option>`
    ).join('');
    const weightOptions = WEIGHT_OPTIONS.map(([v, l]) => `<option value="${v}">${v} — ${l}</option>`).join('');

    container.innerHTML = (sys.roles || []).map((r, i) => `
        <div class="role-row" data-role-idx="${i}">
            <div class="role-row-header">
                <input class="role-name-input" value="${escHtml(r.label)}" placeholder="Role name"
                    oninput="updateRole(${i},'label',this.value)">
                <button class="btn btn-ghost" style="font-size:0.75rem;padding:5px 9px;margin-left:10px;color:var(--danger)"
                    onclick="removeRole(${i})">Remove</button>
            </div>
            <div class="role-controls">
                <div class="role-control">
                    <span class="role-control-label">Font</span>
                    <select onchange="updateRole(${i},'font',this.value)">
                        ${fontOptions.replace(`value="${escHtml(r.font || '')}"`, `value="${escHtml(r.font || '')}" selected`)}
                    </select>
                </div>
                <div class="role-control">
                    <span class="role-control-label">Size (px)</span>
                    <input type="number" value="${r.size}" min="6" max="200"
                        oninput="updateRole(${i},'size',+this.value)">
                </div>
                <div class="role-control">
                    <span class="role-control-label">Weight</span>
                    <select onchange="updateRole(${i},'weight',+this.value)">
                        ${weightOptions.replace(`value="${r.weight}"`, `value="${r.weight}" selected`)}
                    </select>
                </div>
                <div class="role-control">
                    <span class="role-control-label">Color</span>
                    <div style="display:flex;gap:5px;align-items:center">
                        <input type="color" value="${r.color || '#f1f5f9'}" style="width:36px;height:36px;padding:2px;border-radius:6px;border:1px solid var(--border);background:rgba(15,23,42,0.6);cursor:pointer;flex-shrink:0"
                            oninput="updateRole(${i},'color',this.value)">
                        <input type="text" value="${escHtml(r.color || '#f1f5f9')}" style="flex:1;min-width:0"
                            oninput="syncColorText(this,${i})">
                    </div>
                </div>
                <div class="role-control">
                    <span class="role-control-label">Style</span>
                    <select onchange="updateRole(${i},'style',this.value)">
                        <option value="normal" ${r.style==='normal'?'selected':''}>Normal</option>
                        <option value="italic" ${r.style==='italic'?'selected':''}>Italic</option>
                        <option value="oblique" ${r.style==='oblique'?'selected':''}>Oblique</option>
                    </select>
                </div>
            </div>
            <div class="role-preview-bar"
                 style="font-family:${r.font ? `'${escHtml(r.font)}'` : 'inherit'};font-size:${r.size}px;font-weight:${r.weight};color:${r.color||'inherit'};font-style:${r.style||'normal'}">
                ${escHtml(r.label)} — The quick brown fox jumps over the lazy dog
            </div>
        </div>`).join('');
}

function syncColorText(input, idx) {
    // sync text box -> color picker + role value
    const val = input.value.trim();
    if (/^#[0-9a-fA-F]{3,8}$/.test(val) || val.startsWith('rgb') || val.startsWith('hsl')) {
        const row = input.closest('.role-row');
        const picker = row?.querySelector('input[type="color"]');
        if (picker) { try { picker.value = val; } catch {} }
        updateRole(idx, 'color', val);
    }
}

function updateRole(idx, key, value) {
    const sys = getEditingSystem();
    if (!sys || !sys.roles[idx]) return;
    sys.roles[idx][key] = value;
    updateEditingSystem(sys);

    // Live-update the preview bar + system preview without full re-render
    const row = document.querySelector(`.role-row[data-role-idx="${idx}"]`);
    if (row) {
        const preview = row.querySelector('.role-preview-bar');
        const r = sys.roles[idx];
        if (preview) {
            preview.style.fontFamily  = r.font ? `'${r.font}'` : 'inherit';
            preview.style.fontSize    = r.size + 'px';
            preview.style.fontWeight  = r.weight;
            preview.style.color       = r.color || 'inherit';
            preview.style.fontStyle   = r.style || 'normal';
            preview.textContent       = `${r.label} — The quick brown fox jumps over the lazy dog`;
        }
    }
    renderSystemPreview(sys);
}

function addRoleToSystem() {
    const sys = getEditingSystem();
    if (!sys) return;
    const defaultIdx = sys.roles.length % DEFAULT_ROLES.length;
    const def = DEFAULT_ROLES[defaultIdx];
    sys.roles.push({ id: uid(), label: `Role ${sys.roles.length + 1}`, font: '', ...def });
    updateEditingSystem(sys);
    renderRoles(sys);
    renderSystemPreview(sys);
}

function removeRole(idx) {
    const sys = getEditingSystem();
    if (!sys) return;
    sys.roles.splice(idx, 1);
    updateEditingSystem(sys);
    renderRoles(sys);
    renderSystemPreview(sys);
}

// ── Live preview (inside editor) ─────────────────────────────────
function renderSystemPreview(sys) {
    const el = document.getElementById('systemPreview');
    if (!el || !sys.roles.length) {
        if (el) el.innerHTML = '<span style="color:var(--text-dim);font-size:0.85rem">Add roles to see a live preview.</span>';
        return;
    }
    el.innerHTML = sys.roles.map(r => {
        const ff = r.font ? `'${r.font}'` : 'inherit';
        return `<div style="font-family:${ff};font-size:${r.size}px;font-weight:${r.weight};color:${r.color||'inherit'};font-style:${r.style||'normal'};line-height:${r.lineHeight||1.4};margin-bottom:${Math.max(4, r.size * 0.3)}px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">
            ${escHtml(r.label)} — The quick brown fox
        </div>`;
    }).join('');
}

// ── CSS Export ───────────────────────────────────────────────────
function exportSystemCSS() {
    const sys = getEditingSystem();
    if (!sys) return;

    // Build @font-face + CSS custom properties
    const usedFonts = [...new Set(sys.roles.map(r => r.font).filter(Boolean))];

    const fontFaces = usedFonts.map(f => {
        // Find the filename for this font
        const card = document.querySelector(`.font-item[data-font-name="${CSS.escape(f)}"]`);
        const filename = card?.dataset.fontFilename || '';
        if (!filename) return `/* Font '${f}' file not found */`;
        return `@font-face {\n    font-family: '${f}';\n    src: url('/fonts/${filename}');\n}`;
    }).join('\n\n');

    const slug = sys.name.toLowerCase().replace(/\s+/g, '-');
    const vars = sys.roles.map(r => {
        const roleSlug = r.label.toLowerCase().replace(/\s+/g, '-');
        const lines = [
            `    --${slug}-${roleSlug}-font: ${r.font ? `'${r.font}'` : 'inherit'};`,
            `    --${slug}-${roleSlug}-size: ${r.size}px;`,
            `    --${slug}-${roleSlug}-weight: ${r.weight};`,
            `    --${slug}-${roleSlug}-color: ${r.color || 'inherit'};`,
            `    --${slug}-${roleSlug}-style: ${r.style || 'normal'};`,
            `    --${slug}-${roleSlug}-line-height: ${r.lineHeight || 1.4};`,
        ];
        return lines.join('\n');
    }).join('\n\n');

    const utilClasses = sys.roles.map(r => {
        const roleSlug = r.label.toLowerCase().replace(/\s+/g, '-');
        return `.${slug}-${roleSlug} {\n    font-family: var(--${slug}-${roleSlug}-font);\n    font-size: var(--${slug}-${roleSlug}-size);\n    font-weight: var(--${slug}-${roleSlug}-weight);\n    color: var(--${slug}-${roleSlug}-color);\n    font-style: var(--${slug}-${roleSlug}-style);\n    line-height: var(--${slug}-${roleSlug}-line-height);\n}`;
    }).join('\n\n');

    const output = [
        fontFaces,
        '',
        `/* ── ${sys.name} Typography System ── */`,
        `:root {`,
        vars,
        `}`,
        '',
        '/* Utility Classes */',
        utilClasses,
    ].filter(l => l !== undefined).join('\n');

    showExportOutput(output);
}

function showExportOutput(css) {
    // Inject a styled export dialog if not present
    let dlg = document.getElementById('exportCSSDialog');
    if (!dlg) {
        dlg = document.createElement('dialog');
        dlg.id = 'exportCSSDialog';
        dlg.style.cssText = 'min-width:min(700px,95vw);max-height:85vh;display:flex;flex-direction:column;padding:0;';
        dlg.innerHTML = `
            <div class="dialog-header" style="flex-shrink:0">
                <h2>Exported CSS</h2>
                <div style="display:flex;gap:8px;align-items:center">
                    <button class="btn btn-primary" style="font-size:0.8rem" onclick="copyExportedCSS()">📋 Copy</button>
                    <button class="close-btn" onclick="document.getElementById('exportCSSDialog').close()">&times;</button>
                </div>
            </div>
            <pre id="exportCSSOutput" class="export-output" style="flex:1;overflow:auto;margin:0;border-radius:0 0 var(--radius) var(--radius);border:none;border-top:1px solid var(--border)"></pre>`;
        document.body.appendChild(dlg);
        dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
    }
    document.getElementById('exportCSSOutput').textContent = css;
    dlg.showModal();
}

function copyExportedCSS() {
    const text = document.getElementById('exportCSSOutput')?.textContent || '';
    navigator.clipboard.writeText(text).then(() => {
        const btn = document.querySelector('#exportCSSDialog .btn-primary');
        if (btn) { btn.textContent = '✓ Copied!'; setTimeout(() => btn.textContent = '📋 Copy', 1800); }
    });
}

// ── Utility ──────────────────────────────────────────────────────
function escHtml(str) {
    return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}