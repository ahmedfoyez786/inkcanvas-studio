    (() => {
      'use strict';

      // =====================================================================
      // 1. CONSTANTS & PRESETS
      // =====================================================================
      // Automatic GitHub commit-based update checker (shows your latest commit message once per push)
      const GITHUB_UPDATE_API = 'https://api.github.com/repos/ahmedfoyez786/inkcanvas-studio/commits?per_page=1';
      const UPDATE_SEEN_KEY = 'goatnote_last_seen_commit';

      const PAGE_PRESETS = {
        A4:           { w: 794,  h: 1123, pdfW: 595.28, pdfH: 841.89, label: 'A4' },
        A4_LANDSCAPE: { w: 1123, h: 794,  pdfW: 841.89, pdfH: 595.28, label: 'A4 Land' },
        LETTER:       { w: 816,  h: 1056, pdfW: 612,    pdfH: 792,    label: 'Letter' },
        SLIDE_16_9:   { w: 1120, h: 630,  pdfW: 960,    pdfH: 540,    label: '16:9' },
        SLIDE_4_3:    { w: 960,  h: 720,  pdfW: 720,    pdfH: 540,    label: '4:3' },
        CUSTOM:       { w: 794,  h: 1123, pdfW: 595.28, pdfH: 841.89, label: 'Custom' }
      };

      const PEN_SWATCHES = [
        '#f1f5f9', '#94a3b8', '#38bdf8', '#60a5fa', '#818cf8', '#c084fc', '#f472b6',
        '#fb7185', '#fb923c', '#fbbf24', '#a3e635', '#34d399', '#2dd4bf', '#1e293b'
      ];

      const THEMES = {
        midnight: {
          name: 'Midnight Dark',
          vars: {
            '--bg-app': '#0b0d11',
            '--bg-panel': '#13161d',
            '--bg-elevated': '#1b1f29',
            '--bg-hover': '#242936',
            '--border': '#262c3a',
            '--border-strong': '#374054',
            '--text-primary': '#f1f5f9',
            '--text-secondary': '#94a3b8',
            '--text-muted': '#64748b',
            '--accent': '#38bdf8',
            '--accent-dim': 'rgba(56, 189, 248, 0.14)',
            '--canvas-bg': '#0d1016',
            '--grid-dot': 'rgba(148, 163, 184, 0.16)'
          }
        },
        amoled: {
          name: 'Obsidian AMOLED',
          vars: {
            '--bg-app': '#000000',
            '--bg-panel': '#09090b',
            '--bg-elevated': '#141418',
            '--bg-hover': '#1f1f26',
            '--border': '#1f1f27',
            '--border-strong': '#32323f',
            '--text-primary': '#fafafa',
            '--text-secondary': '#a1a1aa',
            '--text-muted': '#71717a',
            '--accent': '#60a5fa',
            '--accent-dim': 'rgba(96, 165, 250, 0.15)',
            '--canvas-bg': '#020203',
            '--grid-dot': 'rgba(161, 161, 170, 0.15)'
          }
        },
        nord: {
          name: 'Nordic Slate',
          vars: {
            '--bg-app': '#1b2028',
            '--bg-panel': '#232933',
            '--bg-elevated': '#2c3440',
            '--bg-hover': '#353f4e',
            '--border': '#384252',
            '--border-strong': '#4c586d',
            '--text-primary': '#eceff4',
            '--text-secondary': '#b0bac9',
            '--text-muted': '#7b889c',
            '--accent': '#88c0d0',
            '--accent-dim': 'rgba(136, 192, 208, 0.16)',
            '--canvas-bg': '#1e242d',
            '--grid-dot': 'rgba(216, 222, 233, 0.15)'
          }
        },
        sepia: {
          name: 'Warm Charcoal',
          vars: {
            '--bg-app': '#151210',
            '--bg-panel': '#1d1916',
            '--bg-elevated': '#27221e',
            '--bg-hover': '#332c26',
            '--border': '#362e28',
            '--border-strong': '#4d4239',
            '--text-primary': '#f5efe6',
            '--text-secondary': '#b8aba0',
            '--text-muted': '#85776b',
            '--accent': '#f59e0b',
            '--accent-dim': 'rgba(245, 158, 11, 0.15)',
            '--canvas-bg': '#171412',
            '--grid-dot': 'rgba(214, 199, 184, 0.14)'
          }
        },
        light: {
          name: 'Clean Light',
          vars: {
            '--bg-app': '#eef2f6',
            '--bg-panel': '#ffffff',
            '--bg-elevated': '#f8fafc',
            '--bg-hover': '#e2e8f0',
            '--border': '#cbd5e1',
            '--border-strong': '#94a3b8',
            '--text-primary': '#0f172a',
            '--text-secondary': '#475569',
            '--text-muted': '#64748b',
            '--accent': '#0284c7',
            '--accent-dim': 'rgba(2, 132, 199, 0.12)',
            '--canvas-bg': '#f8fafc',
            '--grid-dot': 'rgba(15, 23, 42, 0.14)'
          }
        },
        blueprint: {
          name: 'Naval Blueprint',
          vars: {
            '--bg-app': '#071a33',
            '--bg-panel': '#0b2447',
            '--bg-elevated': '#11315c',
            '--bg-hover': '#194073',
            '--border': '#1e4a82',
            '--border-strong': '#2f65a8',
            '--text-primary': '#f0f7ff',
            '--text-secondary': '#b6d2f2',
            '--text-muted': '#7ba4d4',
            '--accent': '#5ce1e6',
            '--accent-dim': 'rgba(92, 225, 230, 0.16)',
            '--canvas-bg': '#0a2242',
            '--grid-dot': 'rgba(219, 239, 255, 0.22)'
          }
        }
      };

      const DEFAULT_PENS = [
        { id: 'pen-1', color: '#f1f5f9', width: 2.5 },
        { id: 'pen-2', color: '#38bdf8', width: 3.5 },
        { id: 'pen-3', color: '#fbbf24', width: 6 },
        { id: 'pen-4', color: '#fb7185', width: 3 }
      ];

      // =====================================================================
      // 2. LOCAL STORAGE (IndexedDB with localStorage/Memory Fallback)
      // =====================================================================
      const DB_NAME = 'InkNoteLocalDB';
      const DB_VERSION = 1;
      let db = null;

      function openDB() {
        return new Promise((resolve) => {
          if (!('indexedDB' in window)) {
            resolve(null);
            return;
          }
          try {
            const req = indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = (e) => {
              const database = e.target.result;
              if (!database.objectStoreNames.contains('notes')) {
                database.createObjectStore('notes', { keyPath: 'id' });
              }
              if (!database.objectStoreNames.contains('settings')) {
                database.createObjectStore('settings', { keyPath: 'key' });
              }
            };
            req.onsuccess = (e) => resolve(e.target.result);
            req.onerror = () => resolve(null);
          } catch {
            resolve(null);
          }
        });
      }

      async function dbGetAllNotes() {
        if (db) {
          return new Promise((resolve) => {
            try {
              const tx = db.transaction('notes', 'readonly');
              const req = tx.objectStore('notes').getAll();
              req.onsuccess = () => resolve(req.result || []);
              req.onerror = () => resolve([]);
            } catch { resolve([]); }
          });
        }
        try {
          const raw = localStorage.getItem('inknote_notes');
          return raw ? JSON.parse(raw) : [];
        } catch { return []; }
      }

      async function dbPutNote(note) {
        if (db) {
          return new Promise((resolve) => {
            try {
              const tx = db.transaction('notes', 'readwrite');
              tx.objectStore('notes').put(note);
              tx.oncomplete = () => resolve(true);
              tx.onerror = () => resolve(false);
            } catch { resolve(false); }
          });
        }
        try {
          const notes = await dbGetAllNotes();
          const idx = notes.findIndex(n => n.id === note.id);
          if (idx >= 0) notes[idx] = note; else notes.push(note);
          localStorage.setItem('inknote_notes', JSON.stringify(notes));
          return true;
        } catch { return false; }
      }

      async function dbDeleteNote(id) {
        if (db) {
          return new Promise((resolve) => {
            try {
              const tx = db.transaction('notes', 'readwrite');
              tx.objectStore('notes').delete(id);
              tx.oncomplete = () => resolve(true);
              tx.onerror = () => resolve(false);
            } catch { resolve(false); }
          });
        }
        try {
          const notes = (await dbGetAllNotes()).filter(n => n.id !== id);
          localStorage.setItem('inknote_notes', JSON.stringify(notes));
          return true;
        } catch { return false; }
      }

      async function dbGetSetting(key, fallback) {
        if (db) {
          return new Promise((resolve) => {
            try {
              const tx = db.transaction('settings', 'readonly');
              const req = tx.objectStore('settings').get(key);
              req.onsuccess = () => resolve(req.result ? req.result.value : fallback);
              req.onerror = () => resolve(fallback);
            } catch { resolve(fallback); }
          });
        }
        try {
          const raw = localStorage.getItem('inknote_setting_' + key);
          return raw ? JSON.parse(raw) : fallback;
        } catch { return fallback; }
      }

      async function dbSetSetting(key, value) {
        if (db) {
          return new Promise((resolve) => {
            try {
              const tx = db.transaction('settings', 'readwrite');
              tx.objectStore('settings').put({ key, value });
              tx.oncomplete = () => resolve(true);
              tx.onerror = () => resolve(false);
            } catch { resolve(false); }
          });
        }
        try {
          localStorage.setItem('inknote_setting_' + key, JSON.stringify(value));
          return true;
        } catch { return false; }
      }

      // =====================================================================
      // 3. APP STATE
      // =====================================================================
      const state = {
        notes: [],
        activeNoteId: null,
        pens: [...DEFAULT_PENS],
        activePenId: DEFAULT_PENS[0].id,
        tool: 'pen', // 'pen' | 'eraser' | 'select' | 'pan'
        eraserMode: 'size', // 'size' | 'stroke'
        eraserRadius: 18,
        highlighter: {
          color: '#fbbf24',
          width: 18,
          opacity: 0.38
        },
        laser: {
          color: '#ef4444',
          points: [],
          cursorPt: null,
          pageIdx: 0,
          activePages: new Set(),
          rafId: null
        },
        bucket: {
          mode: 'solid', // 'solid' | 'hatch'
          color: '#38bdf8',
          opacity: 0.45,
          hatchSpacing: 10,
          hatchWidth: 2,
          hatchAngle: 45
        },
        theme: 'midnight',
        pressureEnabled: true,
        penOnly: false,
        zoom: 1,
        panX: 0,
        panY: 0,
        activePageIndex: 0,
        activeLayerId: null,
        selectMode: 'box', // 'box' (merged click/box) | 'lasso'
        selection: null, // { pageIdx, items: [{ kind: 'stroke'|'text'|'eq'|'image', id }] }
        selectedImageId: null,
        selectedItem: null,
        editingTextCtx: null,
        editingLatexCtx: null,
        clipboard: null,
        contextTarget: { pageIdx: 0, wx: 120, wy: 120 },
        polygonSides: 5,
        arrowMode: 'end',
        geoSnapPoint: null,
        snapOptions: {
          endpoint: true,
          intersection: true,
          center: true,
          stroke: true
        },
        dimDraft: null,
        dimLengthDraft: null,
        dimRadiusDraft: null,
        dimAngleDraft: null,
        trimPreview: null,
        selectedNodes: [],
        selectedNodesPageIdx: 0,
        showInfinitePageBorders: false,
        infinitePagePreset: 'A4',
        infinitePageCustomW: 794,
        infinitePageCustomH: 1123,
        geoInstruments: {
          ruler: { active: false, x: 140, y: 180, angle: 0, length: 12 * (96 / 2.54), lockedLength: false, lockedAngle: false },
          compass: { active: false, cx: 360, cy: 260, radius: 113.3858, angle: 0, locked: false }
        },
        undoStack: [],
        redoStack: [],
        saveTimer: null,
        editingPenId: null,
        editingGraph: null,
        modalMode: 'create', // 'create' | 'edit'
        modalDraftMode: 'infinite',
        modalTemplateDataUrl: null,
        modalTemplateW: null,
        modalTemplateH: null,
        // Local PC Folder Workspace (File System Access API)
        fsRootHandle: null,
        fsSavedHandle: null,
        fsTree: null,
        selectedDirPath: '',
        expandedDirs: new Set(['']),
        activeFileHandle: null,
        activeFilePath: null
      };

      // Cache for loaded HTMLImageElement objects (by image id or template dataUrl)
      const imageCache = new Map();

      function getCachedImage(src) {
        if (!src) return null;
        if (imageCache.has(src)) return imageCache.get(src);
        const img = new Image();
        img.onload = () => renderActiveView();
        img.src = src;
        imageCache.set(src, img);
        return img;
      }

      function getActiveNote() {
        return state.notes.find(n => n.id === state.activeNoteId) || null;
      }

      function ensureLayerZOrder(layer) {
        if (!layer) return 0;
        if (!Array.isArray(layer.strokes)) layer.strokes = [];
        if (!Array.isArray(layer.fills)) layer.fills = [];
        if (!Array.isArray(layer.images)) layer.images = [];
        if (!Array.isArray(layer.texts)) layer.texts = [];
        if (!Array.isArray(layer.equations)) layer.equations = [];
        if (!Array.isArray(layer.dims)) layer.dims = [];

        let maxZ = typeof layer._zCounter === 'number' && isFinite(layer._zCounter) ? layer._zCounter : 0;
        const lists = [layer.images, layer.fills, layer.texts, layer.equations, layer.strokes, layer.dims];
        for (const arr of lists) {
          for (const obj of arr) {
            if (typeof obj.z === 'number' && isFinite(obj.z) && obj.z > maxZ) {
              maxZ = obj.z;
            }
          }
        }
        // Assign chronological z to any newly created or legacy item without z
        for (const arr of lists) {
          for (const obj of arr) {
            if (typeof obj.z !== 'number' || !isFinite(obj.z)) {
              obj.z = ++maxZ;
            }
          }
        }
        layer._zCounter = maxZ;
        return maxZ;
      }

      function getSortedLayerObjects(layer) {
        ensureLayerZOrder(layer);
        const items = [];
        for (const obj of layer.images) items.push({ kind: 'image', obj, z: obj.z });
        for (const obj of layer.fills) items.push({ kind: 'fill', obj, z: obj.z });
        for (const obj of layer.texts) items.push({ kind: 'text', obj, z: obj.z });
        for (const obj of layer.equations) items.push({ kind: 'eq', obj, z: obj.z });
        for (const obj of layer.strokes) items.push({ kind: 'stroke', obj, z: obj.z });
        for (const obj of layer.dims) items.push({ kind: 'dim', obj, z: obj.z });
        items.sort((a, b) => a.z - b.z);
        return items;
      }

      function ensurePageLayers(page) {
        if (!page) return null;
        if (!Array.isArray(page.layers) || page.layers.length === 0) {
          page.layers = [{
            id: uid('layer'),
            name: 'Canvas',
            visible: true,
            strokes: page.strokes || [],
            fills: page.fills || [],
            images: page.images || [],
            texts: page.texts || [],
            equations: page.equations || [],
            dims: page.dims || []
          }];
          delete page.strokes;
          delete page.fills;
          delete page.images;
          delete page.texts;
          delete page.equations;
          delete page.dims;
        } else if (page.layers.length > 1) {
          // Migrate legacy multi-layer notes into one unified z-ordered canvas
          const merged = {
            id: page.layers[0].id || uid('layer'),
            name: 'Canvas',
            visible: true,
            strokes: [],
            fills: [],
            images: [],
            texts: [],
            equations: [],
            dims: [],
            _zCounter: 0
          };
          let zCursor = 0;
          for (const l of page.layers) {
            if (l.visible === false) continue;
            const ordered = getSortedLayerObjects(l);
            for (const entry of ordered) {
              entry.obj.z = ++zCursor;
              if (entry.kind === 'image') merged.images.push(entry.obj);
              else if (entry.kind === 'fill') merged.fills.push(entry.obj);
              else if (entry.kind === 'text') merged.texts.push(entry.obj);
              else if (entry.kind === 'eq') merged.equations.push(entry.obj);
              else if (entry.kind === 'stroke') merged.strokes.push(entry.obj);
              else if (entry.kind === 'dim') merged.dims.push(entry.obj);
            }
          }
          merged._zCounter = zCursor;
          page.layers = [merged];
          state.activeLayerId = merged.id;
        }
        const single = page.layers[0];
        single.visible = true;
        if (!Array.isArray(single.fills)) single.fills = [];
        if (!Array.isArray(single.dims)) single.dims = [];
        if (!Array.isArray(single.strokes)) single.strokes = [];
        if (!Array.isArray(single.images)) single.images = [];
        if (!Array.isArray(single.texts)) single.texts = [];
        if (!Array.isArray(single.equations)) single.equations = [];
        ensureLayerZOrder(single);
        return page;
      }

      function getActivePage() {
        const note = getActiveNote();
        if (!note) return null;
        const idx = note.mode === 'infinite' ? 0 : Math.min(state.activePageIndex, note.pages.length - 1);
        const page = note.pages[idx];
        return ensurePageLayers(page);
      }

      function getActiveLayer(page = null) {
        const p = ensurePageLayers(page || getActivePage());
        if (!p) return null;
        let layer = p.layers.find(l => l.id === state.activeLayerId);
        if (!layer) {
          layer = p.layers[p.layers.length - 1];
          state.activeLayerId = layer.id;
        }
        return layer;
      }

      function uid(prefix = 'id') {
        return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
      }

      // =====================================================================
      // 4. DOM REFERENCES
      // =====================================================================
      const el = {
        sidebar: document.getElementById('sidebar'),
        btnSidebarToggle: document.getElementById('btnSidebarToggle'),
        notesList: document.getElementById('notesList'),
        btnNewFolder: document.getElementById('btnNewFolder'),
        btnRefreshTree: document.getElementById('btnRefreshTree'),
        btnFolderSettings: document.getElementById('btnFolderSettings'),
        folderNameLabel: document.getElementById('folderNameLabel'),
        btnOpenFolder: document.getElementById('btnOpenFolder'),
        btnReconnectFolder: document.getElementById('btnReconnectFolder'),
        folderModalBackdrop: document.getElementById('folderModalBackdrop'),
        btnCloseFolderModal: document.getElementById('btnCloseFolderModal'),
        inputNewFolderName: document.getElementById('inputNewFolderName'),
        btnCancelFolderModal: document.getElementById('btnCancelFolderModal'),
        btnCreateFolderConfirm: document.getElementById('btnCreateFolderConfirm'),
        renameModalBackdrop: document.getElementById('renameModalBackdrop'),
        renameModalTitle: document.getElementById('renameModalTitle'),
        btnCloseRenameModal: document.getElementById('btnCloseRenameModal'),
        inputRenameTarget: document.getElementById('inputRenameTarget'),
        btnCancelRenameModal: document.getElementById('btnCancelRenameModal'),
        btnConfirmRenameModal: document.getElementById('btnConfirmRenameModal'),
        settingsModalBackdrop: document.getElementById('settingsModalBackdrop'),
        btnCloseSettingsModal: document.getElementById('btnCloseSettingsModal'),
        settingsStorageInfo: document.getElementById('settingsStorageInfo'),
        btnSettingsPickFolder: document.getElementById('btnSettingsPickFolder'),
        btnSettingsReconnect: document.getElementById('btnSettingsReconnect'),
        btnSettingsDisconnect: document.getElementById('btnSettingsDisconnect'),
        btnExportCurrentNote: document.getElementById('btnExportCurrentNote'),
        btnExportAllNotes: document.getElementById('btnExportAllNotes'),
        btnImportBackup: document.getElementById('btnImportBackup'),
        importBackupFileInput: document.getElementById('importBackupFileInput'),
        btnDoneSettingsModal: document.getElementById('btnDoneSettingsModal'),
        btnOpenPdf: document.getElementById('btnOpenPdf'),
        openPdfFileInput: document.getElementById('openPdfFileInput'),
        btnNewNote: document.getElementById('btnNewNote'),
        btnModeBadge: document.getElementById('btnModeBadge'),
        saveStatus: document.getElementById('saveStatus'),
        pensContainer: document.getElementById('pensContainer'),
        btnNewPen: document.getElementById('btnNewPen'),
        toolSelect: document.getElementById('toolSelect'),
        toolLasso: document.getElementById('toolLasso'),
        selectModeLabel: document.getElementById('selectModeLabel'),
        selectPopover: document.getElementById('selectPopover'),
        btnCloseSelectPopover: document.getElementById('btnCloseSelectPopover'),
        btnSelectBox: document.getElementById('btnSelectBox'),
        btnSelectLasso: document.getElementById('btnSelectLasso'),
        toolNodeEdit: document.getElementById('toolNodeEdit'),
        selectionBar: document.getElementById('selectionBar'),
        selCountLabel: document.getElementById('selCountLabel'),
        selColorInput: document.getElementById('selColorInput'),
        selSizeWrap: document.getElementById('selSizeWrap'),
        selSizeInput: document.getElementById('selSizeInput'),
        selFontSelect: document.getElementById('selFontSelect'),
        btnSelDelete: document.getElementById('btnSelDelete'),
        btnSelRotCCW: document.getElementById('btnSelRotCCW'),
        btnSelRotCW: document.getElementById('btnSelRotCW'),
        toolPan: document.getElementById('toolPan'),
        toolText: document.getElementById('toolText'),
        toolLatex: document.getElementById('toolLatex'),
        toolHighlighter: document.getElementById('toolHighlighter'),
        highlighterSwatch: document.getElementById('highlighterSwatch'),
        highlighterPopover: document.getElementById('highlighterPopover'),
        btnCloseHighlighterPopover: document.getElementById('btnCloseHighlighterPopover'),
        highlighterSwatches: document.getElementById('highlighterSwatches'),
        highlighterColorInput: document.getElementById('highlighterColorInput'),
        highlighterColorHex: document.getElementById('highlighterColorHex'),
        highlighterWidthInput: document.getElementById('highlighterWidthInput'),
        highlighterWidthVal: document.getElementById('highlighterWidthVal'),
        highlighterOpacityInput: document.getElementById('highlighterOpacityInput'),
        highlighterOpacityVal: document.getElementById('highlighterOpacityVal'),
        toolLaser: document.getElementById('toolLaser'),
        toolEraser: document.getElementById('toolEraser'),
        toolBucket: document.getElementById('toolBucket'),
        bucketModeLabel: document.getElementById('bucketModeLabel'),
        bucketPopover: document.getElementById('bucketPopover'),
        btnCloseBucketPopover: document.getElementById('btnCloseBucketPopover'),
        bucketSwatches: document.getElementById('bucketSwatches'),
        bucketColorInput: document.getElementById('bucketColorInput'),
        bucketColorHex: document.getElementById('bucketColorHex'),
        bucketOpacityInput: document.getElementById('bucketOpacityInput'),
        bucketOpacityVal: document.getElementById('bucketOpacityVal'),
        selOpacityWrap: document.getElementById('selOpacityWrap'),
        selOpacityInput: document.getElementById('selOpacityInput'),
        selOpacityVal: document.getElementById('selOpacityVal'),
        toolLine: document.getElementById('toolLine'),
        toolArrow: document.getElementById('toolArrow'),
        geoArrowModeWrap: document.getElementById('geoArrowModeWrap'),
        btnArrowModeEnd: document.getElementById('btnArrowModeEnd'),
        btnArrowModeBoth: document.getElementById('btnArrowModeBoth'),
        btnArrowModeMid: document.getElementById('btnArrowModeMid'),
        toolRect: document.getElementById('toolRect'),
        toolCircle: document.getElementById('toolCircle'),
        toolEllipse: document.getElementById('toolEllipse'),
        toolTriangle: document.getElementById('toolTriangle'),
        toolPolygon: document.getElementById('toolPolygon'),
        geoPolygonSides: document.getElementById('geoPolygonSides'),
        btnGeoRuler: document.getElementById('btnGeoRuler'),
        geoRulerAngleWrap: document.getElementById('geoRulerAngleWrap'),
        geoRulerAngleInput: document.getElementById('geoRulerAngleInput'),
        geoRulerLengthInput: document.getElementById('geoRulerLengthInput'),
        btnGeoRulerLockAngle: document.getElementById('btnGeoRulerLockAngle'),
        geoRulerLockAngleIcon: document.getElementById('geoRulerLockAngleIcon'),
        btnGeoRulerLockLength: document.getElementById('btnGeoRulerLockLength'),
        toolTrim: document.getElementById('toolTrim'),
        btnGeoSnapSettings: document.getElementById('btnGeoSnapSettings'),
        snapPopover: document.getElementById('snapPopover'),
        btnCloseSnapPopover: document.getElementById('btnCloseSnapPopover'),
        chkSnapAll: document.getElementById('chkSnapAll'),
        chkSnapEndpoint: document.getElementById('chkSnapEndpoint'),
        chkSnapIntersection: document.getElementById('chkSnapIntersection'),
        chkSnapCenter: document.getElementById('chkSnapCenter'),
        chkSnapStroke: document.getElementById('chkSnapStroke'),
        geoRulerLockIcon: document.getElementById('geoRulerLockIcon'),
        btnGeoCompass: document.getElementById('btnGeoCompass'),
        toolDimLength: document.getElementById('toolDimLength'),
        toolDimRadius: document.getElementById('toolDimRadius'),
        toolDimAngle: document.getElementById('toolDimAngle'),
        toolGraph: document.getElementById('toolGraph'),
        graphModalBackdrop: document.getElementById('graphModalBackdrop'),
        graphModalHeading: document.getElementById('graphModalHeading'),
        btnCloseGraphModal: document.getElementById('btnCloseGraphModal'),
        btnCancelGraphModal: document.getElementById('btnCancelGraphModal'),
        btnSaveGraphModal: document.getElementById('btnSaveGraphModal'),
        graphExprInput: document.getElementById('graphExprInput'),
        graphPointsInput: document.getElementById('graphPointsInput'),
        graphConnectPoints: document.getElementById('graphConnectPoints'),
        btnGraphResetView: document.getElementById('btnGraphResetView'),
        graphThicknessInput: document.getElementById('graphThicknessInput'),
        graphThicknessVal: document.getElementById('graphThicknessVal'),
        graphColorInput: document.getElementById('graphColorInput'),
        graphBgSelect: document.getElementById('graphBgSelect'),
        graphShowGrid: document.getElementById('graphShowGrid'),
        graphPreviewCanvas: document.getElementById('graphPreviewCanvas'),
        graphErrorMsg: document.getElementById('graphErrorMsg'),
        canvasContextMenu: document.getElementById('canvasContextMenu'),
        ctxCut: document.getElementById('ctxCut'),
        ctxCopy: document.getElementById('ctxCopy'),
        ctxPaste: document.getElementById('ctxPaste'),
        ctxBringForward: document.getElementById('ctxBringForward'),
        ctxBringToFront: document.getElementById('ctxBringToFront'),
        ctxSendBackward: document.getElementById('ctxSendBackward'),
        ctxSendToBack: document.getElementById('ctxSendToBack'),
        ctxDuplicate: document.getElementById('ctxDuplicate'),
        ctxSelectAll: document.getElementById('ctxSelectAll'),
        ctxDeselect: document.getElementById('ctxDeselect'),
        ctxLock: document.getElementById('ctxLock'),
        ctxDelete: document.getElementById('ctxDelete'),
        textEditorBox: document.getElementById('textEditorBox'),
        textFontSelect: document.getElementById('textFontSelect'),
        textSizeInput: document.getElementById('textSizeInput'),
        textColorInput: document.getElementById('textColorInput'),
        textEditorInput: document.getElementById('textEditorInput'),
        btnTextDone: document.getElementById('btnTextDone'),
        latexEditorBox: document.getElementById('latexEditorBox'),
        latexSizeInput: document.getElementById('latexSizeInput'),
        latexColorInput: document.getElementById('latexColorInput'),
        latexEditorInput: document.getElementById('latexEditorInput'),
        btnLatexTick: document.getElementById('btnLatexTick'),
        btnLatexCancel: document.getElementById('btnLatexCancel'),
        eraserSizeLabel: document.getElementById('eraserSizeLabel'),
        btnAddImage: document.getElementById('btnAddImage'),
        imageFileInput: document.getElementById('imageFileInput'),
        btnUndo: document.getElementById('btnUndo'),
        btnRedo: document.getElementById('btnRedo'),
        btnTheme: document.getElementById('btnTheme'),
        themePopover: document.getElementById('themePopover'),
        btnCloseThemePopover: document.getElementById('btnCloseThemePopover'),
        themeList: document.getElementById('themeList'),
        btnPressure: document.getElementById('btnPressure'),
        btnPenOnly: document.getElementById('btnPenOnly'),
        btnInfinitePageBorders: document.getElementById('btnInfinitePageBorders'),
        infGridPopover: document.getElementById('infGridPopover'),
        btnCloseInfGridPopover: document.getElementById('btnCloseInfGridPopover'),
        btnToggleInfGridLines: document.getElementById('btnToggleInfGridLines'),
        infGridSizeList: document.getElementById('infGridSizeList'),
        infGridCustomRow: document.getElementById('infGridCustomRow'),
        infGridCustomW: document.getElementById('infGridCustomW'),
        infGridCustomH: document.getElementById('infGridCustomH'),
        infGridDimHint: document.getElementById('infGridDimHint'),
        infiniteExportModalBackdrop: document.getElementById('infiniteExportModalBackdrop'),
        btnCloseInfExportModal: document.getElementById('btnCloseInfExportModal'),
        btnCancelInfExportModal: document.getElementById('btnCancelInfExportModal'),
        btnExportInfSingle: document.getElementById('btnExportInfSingle'),
        btnExportInfSplit: document.getElementById('btnExportInfSplit'),
        infSplitDesc: document.getElementById('infSplitDesc'),
        btnExportPdf: document.getElementById('btnExportPdf'),
        pageScrollArea: document.getElementById('pageScrollArea'),
        infiniteContainer: document.getElementById('infiniteContainer'),
        infiniteCanvas: document.getElementById('infiniteCanvas'),
        infiniteLaserCanvas: document.getElementById('infiniteLaserCanvas'),
        penCursor: document.getElementById('penCursor'),
        penSizeHud: document.getElementById('penSizeHud'),
        eraserCursor: document.getElementById('eraserCursor'),
        btnZoomOut: document.getElementById('btnZoomOut'),
        btnZoomIn: document.getElementById('btnZoomIn'),
        btnZoomReset: document.getElementById('btnZoomReset'),
        zoomLabel: document.getElementById('zoomLabel'),
        // Pen Popover
        penPopover: document.getElementById('penPopover'),
        penPopoverTitle: document.getElementById('penPopoverTitle'),
        btnClosePenPopover: document.getElementById('btnClosePenPopover'),
        penSwatches: document.getElementById('penSwatches'),
        penColorInput: document.getElementById('penColorInput'),
        penColorHex: document.getElementById('penColorHex'),
        penThicknessInput: document.getElementById('penThicknessInput'),
        penThicknessVal: document.getElementById('penThicknessVal'),
        btnDeletePen: document.getElementById('btnDeletePen'),
        btnSavePen: document.getElementById('btnSavePen'),
        // Eraser Popover
        eraserPopover: document.getElementById('eraserPopover'),
        btnCloseEraserPopover: document.getElementById('btnCloseEraserPopover'),
        btnEraserModeSize: document.getElementById('btnEraserModeSize'),
        btnEraserModeStroke: document.getElementById('btnEraserModeStroke'),
        eraserRadiusLabel: document.getElementById('eraserRadiusLabel'),
        eraserRadiusInput: document.getElementById('eraserRadiusInput'),
        eraserRadiusVal: document.getElementById('eraserRadiusVal'),
        // Note Modal
        noteModalBackdrop: document.getElementById('noteModalBackdrop'),
        noteModalHeading: document.getElementById('noteModalHeading'),
        btnCloseNoteModal: document.getElementById('btnCloseNoteModal'),
        modalNoteTitle: document.getElementById('modalNoteTitle'),
        cardModeInfinite: document.getElementById('cardModeInfinite'),
        cardModePage: document.getElementById('cardModePage'),
        pageOptionsGroup: document.getElementById('pageOptionsGroup'),
        modalPagePreset: document.getElementById('modalPagePreset'),
        customSizeRow: document.getElementById('customSizeRow'),
        modalCustomW: document.getElementById('modalCustomW'),
        modalCustomH: document.getElementById('modalCustomH'),
        modalPaperBg: document.getElementById('modalPaperBg'),
        btnPickTemplate: document.getElementById('btnPickTemplate'),
        btnClearTemplate: document.getElementById('btnClearTemplate'),
        templateFileInput: document.getElementById('templateFileInput'),
        templateStatus: document.getElementById('templateStatus'),
        btnCancelNoteModal: document.getElementById('btnCancelNoteModal'),
        btnConfirmNoteModal: document.getElementById('btnConfirmNoteModal'),
        // Confirm Modal
        confirmModalBackdrop: document.getElementById('confirmModalBackdrop'),
        confirmTitle: document.getElementById('confirmTitle'),
        confirmMessage: document.getElementById('confirmMessage'),
        btnCloseConfirm: document.getElementById('btnCloseConfirm'),
        btnCancelConfirm: document.getElementById('btnCancelConfirm'),
        btnOkConfirm: document.getElementById('btnOkConfirm'),
        // Backup
        toast: document.getElementById('toast')
      };

      // =====================================================================
      // 5. TOAST & CONFIRM HELPERS
      // =====================================================================
      let toastTimeout = null;
      function showToast(msg, ms = 2600) {
        el.toast.textContent = msg;
        el.toast.classList.add('show');
        clearTimeout(toastTimeout);
        toastTimeout = setTimeout(() => el.toast.classList.remove('show'), ms);
      }

      let confirmCallback = null;
      function openConfirm(title, message, onOk) {
        el.confirmTitle.textContent = title;
        el.confirmMessage.textContent = message;
        confirmCallback = onOk;
        el.confirmModalBackdrop.classList.add('open');
      }
      function closeConfirm() {
        el.confirmModalBackdrop.classList.remove('open');
        confirmCallback = null;
      }
      el.btnCloseConfirm.addEventListener('click', closeConfirm);
      el.btnCancelConfirm.addEventListener('click', closeConfirm);
      el.btnOkConfirm.addEventListener('click', () => {
        const cb = confirmCallback;
        closeConfirm();
        if (cb) cb();
      });

      // =====================================================================
      // 6. UNDO / REDO & AUTO-SAVE
      // =====================================================================
      function clonePagesData(note) {
        return JSON.parse(JSON.stringify(note.pages));
      }

      function pushUndoSnapshot() {
        const note = getActiveNote();
        if (!note) return;
        state.undoStack.push(clonePagesData(note));
        if (state.undoStack.length > 45) state.undoStack.shift();
        state.redoStack = [];
        updateUndoRedoUI();
      }

      function updateUndoRedoUI() {
        el.btnUndo.disabled = state.undoStack.length === 0;
        el.btnRedo.disabled = state.redoStack.length === 0;
      }

      function undo() {
        geoSnapCache = null;
        state.geoSnapPoint = null;
        const note = getActiveNote();
        if (!note || state.undoStack.length === 0) return;
        state.redoStack.push(clonePagesData(note));
        note.pages = state.undoStack.pop();
        state.selectedImageId = null;
        if (state.activePageIndex >= note.pages.length) {
          state.activePageIndex = Math.max(0, note.pages.length - 1);
        }
        updateUndoRedoUI();
        updateSelectionBar();
        scheduleSave();
        rebuildOrRenderPages();
        renderLayersPanel();
      }

      function redo() {
        geoSnapCache = null;
        state.geoSnapPoint = null;
        const note = getActiveNote();
        if (!note || state.redoStack.length === 0) return;
        state.undoStack.push(clonePagesData(note));
        note.pages = state.redoStack.pop();
        state.selectedImageId = null;
        if (state.activePageIndex >= note.pages.length) {
          state.activePageIndex = Math.max(0, note.pages.length - 1);
        }
        updateUndoRedoUI();
        updateSelectionBar();
        scheduleSave();
        rebuildOrRenderPages();
        renderLayersPanel();
      }

      async function writeNoteToFileHandle(fileHandle, note) {
        const writable = await fileHandle.createWritable();
        await writable.write(JSON.stringify(note));
        await writable.close();
      }

      function scheduleSave() {
        const note = getActiveNote();
        if (!note) return;
        note.updatedAt = Date.now();
        el.saveStatus.textContent = 'Saving…';
        el.saveStatus.classList.add('saving');
        clearTimeout(state.saveTimer);
        state.saveTimer = setTimeout(async () => {
          if (state.fsRootHandle && state.activeFileHandle) {
            try {
              await writeNoteToFileHandle(state.activeFileHandle, note);
            } catch (err) {
              console.error(err);
              showToast('Could not write to local file.');
            }
          } else {
            await dbPutNote(note);
          }
          el.saveStatus.classList.remove('saving');
          if (!state.fsRootHandle) renderNotesList();
        }, 350);
      }

      // =====================================================================
      // 7. PENS & TOOLS UI
      // =====================================================================
      function renderPensBar() {
        el.pensContainer.innerHTML = '';
        state.pens.forEach((pen, idx) => {
          const btn = document.createElement('button');
          btn.className = 'pen-btn' + (state.tool === 'pen' && state.activePenId === pen.id ? ' active' : '');
          const numHint = idx < 9 ? ` [Num ${idx + 1}]` : (idx === 9 ? ' [Num 0]' : '');
          btn.title = `Pen ${idx + 1}${numHint} (${pen.width}px) — Click again to edit (Alt+Drag on canvas to resize)`;
          btn.innerHTML = `
            <span class="pen-swatch" style="background:${pen.color};"></span>
            <span class="pen-size-label">${pen.width}</span>
          `;
          btn.addEventListener('click', (e) => {
            if (state.tool === 'pen' && state.activePenId === pen.id) {
              openPenPopover(pen.id, btn);
            } else {
              state.tool = 'pen';
              state.activePenId = pen.id;
              state.selectedImageId = null;
              closePopovers();
              updateToolbarUI();
              renderActiveView();
            }
          });
          el.pensContainer.appendChild(btn);
        });
      }

      function updateToolbarUI() {
        el.toolSelect.classList.toggle('active', state.tool === 'select' && state.selectMode !== 'lasso');
        if (el.toolLasso) el.toolLasso.classList.toggle('active', state.tool === 'select' && state.selectMode === 'lasso');
        el.toolLine.classList.toggle('active', state.tool === 'shape-line');
        el.toolArrow.classList.toggle('active', state.tool === 'shape-arrow');
        el.geoArrowModeWrap.style.display = state.tool === 'shape-arrow' ? 'inline-flex' : 'none';
        el.btnArrowModeEnd.classList.toggle('active', state.arrowMode === 'end');
        el.btnArrowModeBoth.classList.toggle('active', state.arrowMode === 'both');
        el.btnArrowModeMid.classList.toggle('active', state.arrowMode === 'middle');
        el.toolRect.classList.toggle('active', state.tool === 'shape-rect');
        el.toolCircle.classList.toggle('active', state.tool === 'shape-circle');
        el.toolEllipse.classList.toggle('active', state.tool === 'shape-ellipse');
        el.toolTriangle.classList.toggle('active', state.tool === 'shape-triangle');
        el.toolPolygon.classList.toggle('active', state.tool === 'shape-polygon');
        el.btnGeoRuler.classList.toggle('active', state.geoInstruments.ruler.active);
        el.geoRulerAngleWrap.style.display = state.geoInstruments.ruler.active ? 'inline-flex' : 'none';
        if (document.activeElement !== el.geoRulerAngleInput) {
          el.geoRulerAngleInput.value = Math.round(getSignedRulerDeg(state.geoInstruments.ruler.angle));
        }
        if (document.activeElement !== el.geoRulerLengthInput) {
          el.geoRulerLengthInput.value = Math.round((state.geoInstruments.ruler.length / PX_PER_CM) * 10) / 10;
        }
        const rAngLocked = !!state.geoInstruments.ruler.lockedAngle;
        el.btnGeoRulerLockAngle.classList.toggle('active', rAngLocked);
        el.btnGeoRulerLockAngle.title = rAngLocked
          ? 'Unlock Ruler Angle (currently locked — editable only by typing)'
          : 'Lock Ruler Angle (prevent dragging to rotate)';
        el.btnGeoRulerLockAngle.setAttribute('aria-pressed', rAngLocked ? 'true' : 'false');
        el.btnGeoRulerLockAngle.style.color = rAngLocked ? '#f59e0b' : '';
        el.btnGeoRulerLockAngle.style.borderColor = rAngLocked ? '#f59e0b' : '';
        el.geoRulerLockAngleIcon.innerHTML = rAngLocked
          ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
          : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>';
        const rLocked = !!state.geoInstruments.ruler.lockedLength;
        el.btnGeoRulerLockLength.classList.toggle('active', rLocked);
        el.btnGeoRulerLockLength.title = rLocked
          ? 'Unlock Ruler Length (currently locked — editable only by typing)'
          : 'Lock Ruler Length (prevent dragging to resize)';
        el.btnGeoRulerLockLength.setAttribute('aria-pressed', rLocked ? 'true' : 'false');
        el.btnGeoRulerLockLength.style.color = rLocked ? '#f59e0b' : '';
        el.btnGeoRulerLockLength.style.borderColor = rLocked ? '#f59e0b' : '';
        el.geoRulerLockIcon.innerHTML = rLocked
          ? '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'
          : '<rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 9.9-1"/>';
        el.btnGeoCompass.classList.toggle('active', state.geoInstruments.compass.active);
        el.toolDimLength.classList.toggle('active', state.tool === 'dim-length');
        el.toolDimRadius.classList.toggle('active', state.tool === 'dim-radius');
        el.toolDimAngle.classList.toggle('active', state.tool === 'dim-angle');
        el.toolTrim.classList.toggle('active', state.tool === 'trim');
        const sOpt = state.snapOptions;
        const snapVals = [!!sOpt.endpoint, !!sOpt.intersection, !!sOpt.center, !!sOpt.stroke];
        const snapOnCount = snapVals.filter(Boolean).length;
        el.btnGeoSnapSettings.classList.toggle('active', snapOnCount > 0);
        el.chkSnapEndpoint.checked = !!sOpt.endpoint;
        el.chkSnapIntersection.checked = !!sOpt.intersection;
        el.chkSnapCenter.checked = !!sOpt.center;
        el.chkSnapStroke.checked = !!sOpt.stroke;
        el.chkSnapAll.checked = snapOnCount === snapVals.length;
        el.chkSnapAll.indeterminate = snapOnCount > 0 && snapOnCount < snapVals.length;
        const modeNames = { box: 'Select', lasso: 'Lasso' };
        el.selectModeLabel.textContent = modeNames[state.selectMode] || 'Select';
        const selSvg = document.getElementById('selectToolIcon');
        if (selSvg) {
          selSvg.innerHTML = '<path d="M3 3l7.07 16.97 2.51-7.39 7.39-2.51L3 3z"/>';
        }
        el.btnSelectBox.classList.toggle('active', state.selectMode !== 'lasso');
        el.btnSelectLasso.classList.toggle('active', state.selectMode === 'lasso');
        el.toolNodeEdit.classList.toggle('active', state.tool === 'node-edit');
        el.toolPan.classList.toggle('active', state.tool === 'pan');
        el.toolText.classList.toggle('active', state.tool === 'text');
        el.toolLatex.classList.toggle('active', state.tool === 'latex');
        el.toolHighlighter.classList.toggle('active', state.tool === 'highlighter');
        el.highlighterSwatch.style.background = state.highlighter.color;
        el.toolLaser.classList.toggle('active', state.tool === 'laser');
        if (state.tool !== 'laser' && state.laser.cursorPt) {
          state.laser.cursorPt = null;
          if (state.laser.points.length === 0) clearAllLaserOverlays();
        }
        el.toolEraser.classList.toggle('active', state.tool === 'eraser');
        el.toolBucket.classList.toggle('active', state.tool === 'bucket');
        el.bucketModeLabel.style.background = state.bucket.color;
        el.eraserSizeLabel.textContent = state.eraserMode === 'stroke' ? 'Stroke' : state.eraserRadius;
        el.btnEraserModeSize.classList.toggle('active', state.eraserMode === 'size');
        el.btnEraserModeStroke.classList.toggle('active', state.eraserMode === 'stroke');
        el.eraserRadiusLabel.textContent = state.eraserMode === 'stroke' ? 'Hit Radius' : 'Size (Radius)';
        el.btnPressure.classList.toggle('active', state.pressureEnabled);
        el.btnPenOnly.classList.toggle('active', state.penOnly);
        if (el.btnInfinitePageBorders) {
          const activeNoteCur = getActiveNote();
          const isInfNote = activeNoteCur?.mode === 'infinite';
          el.btnInfinitePageBorders.style.display = isInfNote ? 'inline-flex' : 'none';
          el.btnInfinitePageBorders.classList.toggle('active', !!state.showInfinitePageBorders);
        }
        renderPensBar();
        updateCanvasCursors();
      }

      function updateCanvasCursors() {
        const canvases = document.querySelectorAll('canvas.draw-canvas');
        canvases.forEach((c) => {
          c.classList.remove('cursor-pan', 'cursor-select', 'cursor-eraser');
          if (spaceHeld || state.tool === 'pan') c.classList.add('cursor-pan');
          else if (zHeld) c.style.cursor = 'zoom-in';
          else if (state.tool === 'select') c.classList.add('cursor-select');
          else if (state.tool === 'text' || state.tool === 'latex') c.style.cursor = 'text';
          else if (state.tool.startsWith('shape-') || state.tool.startsWith('dim-') || state.tool === 'bucket' || state.tool === 'trim' || state.tool === 'node-edit') c.style.cursor = 'crosshair';
          else if (state.tool === 'laser') c.style.cursor = 'none';
          else if (state.tool === 'eraser') c.classList.add('cursor-eraser');
          if (state.tool !== 'text' && state.tool !== 'latex' && !state.tool.startsWith('shape-') && !state.tool.startsWith('dim-') && state.tool !== 'bucket' && state.tool !== 'laser' && state.tool !== 'trim' && state.tool !== 'node-edit' && !zHeld) c.style.cursor = '';
        });
        if (state.tool !== 'eraser') {
          el.eraserCursor.style.display = 'none';
        }
        if (state.tool !== 'pen' && state.tool !== 'highlighter') {
          el.penCursor.style.display = 'none';
        }
      }

      function closePopovers() {
        el.penPopover.classList.remove('open');
        el.eraserPopover.classList.remove('open');
        el.themePopover.classList.remove('open');
        el.selectPopover.classList.remove('open');
        el.bucketPopover.classList.remove('open');
        el.highlighterPopover.classList.remove('open');
        el.snapPopover.classList.remove('open');
        if (el.infGridPopover) el.infGridPopover.classList.remove('open');
      }

      function applyTheme(themeKey) {
        const t = THEMES[themeKey] || THEMES.midnight;
        state.theme = THEMES[themeKey] ? themeKey : 'midnight';
        const root = document.documentElement;
        for (const [k, v] of Object.entries(t.vars)) {
          root.style.setProperty(k, v);
        }
        renderThemeList();
        renderActiveView();
      }

      function renderThemeList() {
        el.themeList.innerHTML = '';
        for (const [key, t] of Object.entries(THEMES)) {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'theme-opt' + (state.theme === key ? ' active' : '');
          btn.innerHTML = `
            <span>${t.name}</span>
            <span class="theme-dots">
              <span class="theme-dot" style="background:${t.vars['--bg-app']};"></span>
              <span class="theme-dot" style="background:${t.vars['--bg-panel']};"></span>
              <span class="theme-dot" style="background:${t.vars['--accent']};"></span>
            </span>
          `;
          btn.addEventListener('click', () => {
            applyTheme(key);
            dbSetSetting('theme', key);
          });
          el.themeList.appendChild(btn);
        }
      }

      function positionPopover(pop, anchor) {
        const rect = anchor.getBoundingClientRect();
        const popW = Math.min(260, window.innerWidth - 24);
        const left = Math.min(window.innerWidth - popW - 12, Math.max(12, rect.left));
        pop.style.left = left + 'px';
        pop.style.top = (rect.bottom + 8) + 'px';
      }

      function renderPenSwatches(selectedColor) {
        el.penSwatches.innerHTML = '';
        PEN_SWATCHES.forEach((hex) => {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'swatch-opt' + (hex.toLowerCase() === selectedColor.toLowerCase() ? ' selected' : '');
          sw.style.background = hex;
          sw.addEventListener('click', () => {
            el.penColorInput.value = hex;
            el.penColorHex.value = hex;
            applyLivePenEdit();
            renderPenSwatches(hex);
          });
          el.penSwatches.appendChild(sw);
        });
      }

      function openPenPopover(penId, anchorBtn) {
        closePopovers();
        state.editingPenId = penId;
        const isNew = penId === null;
        const pen = isNew ? { color: '#34d399', width: 3.5 } : state.pens.find(p => p.id === penId);
        if (!pen) return;

        el.penPopoverTitle.textContent = isNew ? 'New Pen' : 'Edit Pen';
        el.penColorInput.value = pen.color;
        el.penColorHex.value = pen.color;
        el.penThicknessInput.value = pen.width;
        el.penThicknessVal.textContent = pen.width + ' px';
        el.btnDeletePen.style.display = (!isNew && state.pens.length > 1) ? 'inline-flex' : 'none';
        renderPenSwatches(pen.color);

        positionPopover(el.penPopover, anchorBtn);
        el.penPopover.classList.add('open');
      }

      let penEditRaf = null;
      let penSaveTimer = null;
      function applyLivePenEdit(persistNow = false) {
        if (!state.editingPenId) return;
        const pen = state.pens.find(p => p.id === state.editingPenId);
        if (!pen) return;
        pen.color = el.penColorInput.value;
        pen.width = parseFloat(el.penThicknessInput.value);
        if (!penEditRaf) {
          penEditRaf = requestAnimationFrame(() => {
            penEditRaf = null;
            renderPensBar();
          });
        }
        if (persistNow) {
          clearTimeout(penSaveTimer);
          dbSetSetting('pens', state.pens);
        } else {
          clearTimeout(penSaveTimer);
          penSaveTimer = setTimeout(() => dbSetSetting('pens', state.pens), 250);
        }
      }

      let swatchRaf = null;
      function scheduleSwatchRender(colorVal) {
        if (swatchRaf) return;
        swatchRaf = requestAnimationFrame(() => {
          swatchRaf = null;
          renderPenSwatches(colorVal);
        });
      }

      el.penColorInput.addEventListener('input', () => {
        el.penColorHex.value = el.penColorInput.value;
        scheduleSwatchRender(el.penColorInput.value);
        applyLivePenEdit(false);
      });
      el.penColorInput.addEventListener('change', () => applyLivePenEdit(true));
      el.penColorHex.addEventListener('input', () => {
        if (/^#[0-9a-fA-F]{6}$/.test(el.penColorHex.value)) {
          el.penColorInput.value = el.penColorHex.value;
          scheduleSwatchRender(el.penColorHex.value);
          applyLivePenEdit(true);
        }
      });
      el.penThicknessInput.addEventListener('input', () => {
        el.penThicknessVal.textContent = el.penThicknessInput.value + ' px';
        applyLivePenEdit(false);
      });
      el.penThicknessInput.addEventListener('change', () => applyLivePenEdit(true));
      el.btnSavePen.addEventListener('click', () => {
        if (state.editingPenId === null) {
          const newPen = {
            id: uid('pen'),
            color: el.penColorInput.value,
            width: parseFloat(el.penThicknessInput.value)
          };
          state.pens.push(newPen);
          state.activePenId = newPen.id;
          state.tool = 'pen';
          dbSetSetting('pens', state.pens);
          updateToolbarUI();
        }
        closePopovers();
      });
      el.btnDeletePen.addEventListener('click', () => {
        if (!state.editingPenId || state.pens.length <= 1) return;
        state.pens = state.pens.filter(p => p.id !== state.editingPenId);
        if (state.activePenId === state.editingPenId) {
          state.activePenId = state.pens[0].id;
        }
        dbSetSetting('pens', state.pens);
        closePopovers();
        updateToolbarUI();
      });
      el.btnClosePenPopover.addEventListener('click', closePopovers);
      el.btnNewPen.addEventListener('click', () => openPenPopover(null, el.btnNewPen));

      el.toolEraser.addEventListener('click', () => {
        if (state.tool === 'eraser') {
          if (el.eraserPopover.classList.contains('open')) {
            closePopovers();
          } else {
            closePopovers();
            el.eraserRadiusInput.value = state.eraserRadius;
            el.eraserRadiusVal.textContent = state.eraserRadius + ' px';
            positionPopover(el.eraserPopover, el.toolEraser);
            el.eraserPopover.classList.add('open');
          }
        } else {
          state.tool = 'eraser';
          state.selectedImageId = null;
          closePopovers();
          updateToolbarUI();
          renderActiveView();
        }
      });
      el.btnEraserModeSize.addEventListener('click', () => {
        state.eraserMode = 'size';
        dbSetSetting('eraserMode', state.eraserMode);
        updateToolbarUI();
      });
      el.btnEraserModeStroke.addEventListener('click', () => {
        state.eraserMode = 'stroke';
        dbSetSetting('eraserMode', state.eraserMode);
        updateToolbarUI();
      });
      let eraserSaveTimer = null;
      el.eraserRadiusInput.addEventListener('input', () => {
        state.eraserRadius = parseInt(el.eraserRadiusInput.value, 10);
        el.eraserRadiusVal.textContent = state.eraserRadius + ' px';
        if (state.eraserMode === 'size') el.eraserSizeLabel.textContent = state.eraserRadius;
        clearTimeout(eraserSaveTimer);
        eraserSaveTimer = setTimeout(() => dbSetSetting('eraserRadius', state.eraserRadius), 250);
      });
      el.eraserRadiusInput.addEventListener('change', () => {
        clearTimeout(eraserSaveTimer);
        dbSetSetting('eraserRadius', state.eraserRadius);
      });
      el.btnCloseEraserPopover.addEventListener('click', closePopovers);

      function renderBucketSwatches(selectedColor) {
        el.bucketSwatches.innerHTML = '';
        PEN_SWATCHES.forEach((hex) => {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'swatch-opt' + (hex.toLowerCase() === (selectedColor || '').toLowerCase() ? ' selected' : '');
          sw.style.background = hex;
          sw.addEventListener('click', () => {
            state.bucket.color = hex;
            el.bucketColorInput.value = hex;
            el.bucketColorHex.value = hex;
            renderBucketSwatches(hex);
            updateToolbarUI();
          });
          el.bucketSwatches.appendChild(sw);
        });
      }

      function openBucketPopover() {
        closePopovers();
        el.bucketColorInput.value = state.bucket.color;
        el.bucketColorHex.value = state.bucket.color;
        renderBucketSwatches(state.bucket.color);
        const pct = Math.round((state.bucket.opacity ?? 0.45) * 100);
        el.bucketOpacityInput.value = pct;
        el.bucketOpacityVal.textContent = pct + '%';
        positionPopover(el.bucketPopover, el.toolBucket);
        el.bucketPopover.classList.add('open');
      }

      el.bucketModeLabel.addEventListener('click', (e) => {
        e.stopPropagation();
        state.tool = 'bucket';
        updateToolbarUI();
        if (el.bucketPopover.classList.contains('open')) {
          closePopovers();
        } else {
          openBucketPopover();
        }
      });

      el.toolBucket.addEventListener('click', () => {
        if (state.tool === 'bucket') {
          if (el.bucketPopover.classList.contains('open')) {
            closePopovers();
          } else {
            openBucketPopover();
          }
        } else {
          state.tool = 'bucket';
          closePopovers();
          updateToolbarUI();
        }
      });
      el.btnCloseBucketPopover.addEventListener('click', closePopovers);
      let bucketSwatchRaf = null;
      el.bucketColorInput.addEventListener('input', () => {
        const hex = el.bucketColorInput.value;
        state.bucket.color = hex;
        el.bucketColorHex.value = hex;
        el.bucketModeLabel.style.background = hex;
        if (!bucketSwatchRaf) {
          bucketSwatchRaf = requestAnimationFrame(() => {
            bucketSwatchRaf = null;
            renderBucketSwatches(state.bucket.color);
          });
        }
      });
      el.bucketColorHex.addEventListener('input', () => {
        if (/^#[0-9a-fA-F]{6}$/.test(el.bucketColorHex.value)) {
          const hex = el.bucketColorHex.value;
          state.bucket.color = hex;
          el.bucketColorInput.value = hex;
          el.bucketModeLabel.style.background = hex;
          renderBucketSwatches(hex);
        }
      });
      el.bucketOpacityInput.addEventListener('input', () => {
        const pct = parseInt(el.bucketOpacityInput.value, 10) || 45;
        state.bucket.opacity = pct / 100;
        el.bucketOpacityVal.textContent = pct + '%';
      });


      const HIGHLIGHTER_SWATCHES = ['#fbbf24', '#a3e635', '#38bdf8', '#f472b6', '#fb923c', '#c084fc', '#34d399'];

      function renderHighlighterSwatches(selectedColor) {
        el.highlighterSwatches.innerHTML = '';
        HIGHLIGHTER_SWATCHES.forEach((hex) => {
          const sw = document.createElement('button');
          sw.type = 'button';
          sw.className = 'swatch-opt' + (hex.toLowerCase() === (selectedColor || '').toLowerCase() ? ' selected' : '');
          sw.style.background = hex;
          sw.addEventListener('click', () => {
            state.highlighter.color = hex;
            el.highlighterColorInput.value = hex;
            el.highlighterColorHex.value = hex;
            renderHighlighterSwatches(hex);
            updateToolbarUI();
          });
          el.highlighterSwatches.appendChild(sw);
        });
      }

      function openHighlighterPopover() {
        closePopovers();
        el.highlighterColorInput.value = state.highlighter.color;
        el.highlighterColorHex.value = state.highlighter.color;
        renderHighlighterSwatches(state.highlighter.color);
        el.highlighterWidthInput.value = state.highlighter.width;
        el.highlighterWidthVal.textContent = state.highlighter.width + ' px';
        const pct = Math.round((state.highlighter.opacity ?? 0.38) * 100);
        el.highlighterOpacityInput.value = pct;
        el.highlighterOpacityVal.textContent = pct + '%';
        positionPopover(el.highlighterPopover, el.toolHighlighter);
        el.highlighterPopover.classList.add('open');
      }

      el.toolHighlighter.addEventListener('click', () => {
        if (state.tool === 'highlighter') {
          if (el.highlighterPopover.classList.contains('open')) closePopovers();
          else openHighlighterPopover();
        } else {
          state.tool = 'highlighter';
          closePopovers();
          updateToolbarUI();
          renderActiveView();
        }
      });
      el.btnCloseHighlighterPopover.addEventListener('click', closePopovers);
      el.highlighterColorInput.addEventListener('input', () => {
        state.highlighter.color = el.highlighterColorInput.value;
        el.highlighterColorHex.value = state.highlighter.color;
        el.highlighterSwatch.style.background = state.highlighter.color;
        renderHighlighterSwatches(state.highlighter.color);
      });
      el.highlighterColorHex.addEventListener('input', () => {
        if (/^#[0-9a-fA-F]{6}$/.test(el.highlighterColorHex.value)) {
          state.highlighter.color = el.highlighterColorHex.value;
          el.highlighterColorInput.value = state.highlighter.color;
          el.highlighterSwatch.style.background = state.highlighter.color;
          renderHighlighterSwatches(state.highlighter.color);
        }
      });
      el.highlighterWidthInput.addEventListener('input', () => {
        state.highlighter.width = parseInt(el.highlighterWidthInput.value, 10) || 18;
        el.highlighterWidthVal.textContent = state.highlighter.width + ' px';
      });
      el.highlighterOpacityInput.addEventListener('input', () => {
        const pct = parseInt(el.highlighterOpacityInput.value, 10) || 38;
        state.highlighter.opacity = pct / 100;
        el.highlighterOpacityVal.textContent = pct + '%';
      });

      el.toolLaser.addEventListener('click', () => {
        state.tool = 'laser';
        state.selectedImageId = null;
        closePopovers();
        updateToolbarUI();
        renderActiveView();
      });

      function getLaserOverlayCanvas(pageIdx) {
        const note = getActiveNote();
        if (!note) return null;
        if (note.mode === 'infinite') return el.infiniteLaserCanvas;
        return el.pageScrollArea.querySelector(`canvas.laser-overlay-canvas[data-page-index="${pageIdx}"]`);
      }

      function clearAllLaserOverlays() {
        if (el.infiniteLaserCanvas) {
          const octx = el.infiniteLaserCanvas.getContext('2d');
          octx.setTransform(1, 0, 0, 1, 0, 0);
          octx.clearRect(0, 0, el.infiniteLaserCanvas.width, el.infiniteLaserCanvas.height);
        }
        el.pageScrollArea.querySelectorAll('canvas.laser-overlay-canvas').forEach(oc => {
          const octx = oc.getContext('2d');
          octx.setTransform(1, 0, 0, 1, 0, 0);
          octx.clearRect(0, 0, oc.width, oc.height);
        });
        state.laser.activePages.clear();
      }

      function renderLaserOverlay(pageIdx) {
        const note = getActiveNote();
        if (!note) return;
        const overlay = getLaserOverlayCanvas(pageIdx);
        const page = note.pages[pageIdx];
        if (!overlay || !page) return;
        const isInfinite = note.mode === 'infinite';
        const baseCanvas = isInfinite
          ? el.infiniteCanvas
          : el.pageScrollArea.querySelector(`canvas.draw-canvas[data-page-index="${pageIdx}"]`);
        if (baseCanvas && (overlay.width !== baseCanvas.width || overlay.height !== baseCanvas.height)) {
          overlay.width = baseCanvas.width;
          overlay.height = baseCanvas.height;
        }
        const ctx = overlay.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, overlay.width, overlay.height);

        const nowL = performance.now();
        const showCursor = state.tool === 'laser' && state.laser.cursorPt && state.laser.pageIdx === pageIdx;
        const lPts = state.laser.points.length > 0
          ? state.laser.points.filter(p => p.pageIdx === pageIdx && (nowL - p.t) < 1350)
          : [];
        if (lPts.length === 0 && !showCursor) {
          state.laser.activePages.delete(pageIdx);
          return;
        }
        state.laser.activePages.add(pageIdx);

        const dpr = window.devicePixelRatio || 1;
        if (isInfinite) {
          ctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
        } else {
          const cfg = note.pageConfig;
          const pw = page.w || cfg.w;
          const ph = page.h || cfg.h;
          ctx.setTransform(overlay.width / pw, 0, 0, overlay.height / ph, 0, 0);
        }

        const zL = isInfinite ? state.zoom : 1;
        const color = state.laser.color || '#ef4444';

        // Build smooth contiguous runs split by break markers
        if (lPts.length > 1) {
          const runs = [];
          let curRun = [];
          for (let i = 0; i < lPts.length; i++) {
            const p = lPts[i];
            if (p.brk && curRun.length > 0) {
              if (curRun.length > 1) runs.push(curRun);
              curRun = [p];
            } else {
              curRun.push(p);
            }
          }
          if (curRun.length > 1) runs.push(curRun);

          const drawRibbon = (samples, baseRadius, fillColor, alpha) => {
            const n = samples.length;
            if (n < 2) return;
            const leftX = new Float32Array(n);
            const leftY = new Float32Array(n);
            const rightX = new Float32Array(n);
            const rightY = new Float32Array(n);
            let prevNx = 0, prevNy = -1;
            for (let i = 0; i < n; i++) {
              const s = samples[i];
              const pPrev = samples[Math.max(0, i - 1)];
              const pNext = samples[Math.min(n - 1, i + 1)];
              let dx = pNext.x - pPrev.x;
              let dy = pNext.y - pPrev.y;
              const len = Math.hypot(dx, dy);
              let nx, ny;
              if (len > 1e-4) {
                nx = -dy / len;
                ny = dx / len;
                // Keep normal consistent across tiny cusps
                if (i > 0 && (nx * prevNx + ny * prevNy) < 0) {
                  nx = -nx;
                  ny = -ny;
                }
                prevNx = nx;
                prevNy = ny;
              } else {
                nx = prevNx;
                ny = prevNy;
              }
              const r = (baseRadius * Math.pow(s.life, 0.72)) / zL;
              leftX[i] = s.x + nx * r;
              leftY[i] = s.y + ny * r;
              rightX[i] = s.x - nx * r;
              rightY[i] = s.y - ny * r;
            }
            ctx.beginPath();
            ctx.moveTo(leftX[0], leftY[0]);
            for (let i = 1; i < n; i++) ctx.lineTo(leftX[i], leftY[i]);
            for (let i = n - 1; i >= 0; i--) ctx.lineTo(rightX[i], rightY[i]);
            ctx.closePath();
            ctx.fillStyle = fillColor;
            ctx.globalAlpha = alpha;
            ctx.fill();
          };

          ctx.save();
          for (const run of runs) {
            // Subdivide using midpoint quadratic Bezier smoothing for silky curves
            const samples = [];
            const pushSample = (x, y, t) => {
              const life = Math.max(0, 1 - (nowL - t) / 1350);
              if (samples.length > 0) {
                const prev = samples[samples.length - 1];
                if (Math.hypot(x - prev.x, y - prev.y) < 0.75 / zL) return;
              }
              samples.push({ x, y, life });
            };
            pushSample(run[0].x, run[0].y, run[0].t);
            if (run.length === 2) {
              pushSample(run[1].x, run[1].y, run[1].t);
            } else {
              for (let i = 1; i < run.length - 1; i++) {
                const p0 = i === 1
                  ? run[0]
                  : { x: (run[i - 1].x + run[i].x) * 0.5, y: (run[i - 1].y + run[i].y) * 0.5, t: (run[i - 1].t + run[i].t) * 0.5 };
                const p1 = run[i];
                const p2 = i === run.length - 2
                  ? run[run.length - 1]
                  : { x: (run[i].x + run[i + 1].x) * 0.5, y: (run[i].y + run[i + 1].y) * 0.5, t: (run[i].t + run[i + 1].t) * 0.5 };
                const segLen = Math.hypot(p1.x - p0.x, p1.y - p0.y) + Math.hypot(p2.x - p1.x, p2.y - p1.y);
                const steps = Math.max(2, Math.min(10, Math.ceil((segLen * zL) / 4)));
                for (let k = 1; k <= steps; k++) {
                  const u = k / steps;
                  const inv = 1 - u;
                  const bx = inv * inv * p0.x + 2 * inv * u * p1.x + u * u * p2.x;
                  const by = inv * inv * p0.y + 2 * inv * u * p1.y + u * u * p2.y;
                  const bt = inv * inv * p0.t + 2 * inv * u * p1.t + u * u * p2.t;
                  pushSample(bx, by, bt);
                }
              }
            }
            if (samples.length < 2) continue;
            const headLife = samples[samples.length - 1].life;
            // 3 seamless filled ribbon passes (zero joint overlap beads, ultra-fast)
            drawRibbon(samples, 9.5, color, 0.24 * Math.min(1, headLife * 1.15));
            drawRibbon(samples, 4.6, color, 0.62 * Math.min(1, headLife * 1.15));
            drawRibbon(samples, 1.8, '#ffffff', 0.92 * Math.min(1, headLife * 1.15));
          }
          ctx.restore();
        }

        if (showCursor) {
          const cp = state.laser.cursorPt;
          const outerR = 16 / zL;
          ctx.save();
          const grad = ctx.createRadialGradient(cp.x, cp.y, 0.5 / zL, cp.x, cp.y, outerR);
          grad.addColorStop(0, 'rgba(255,255,255,1)');
          grad.addColorStop(0.22, color);
          grad.addColorStop(0.45, color + 'aa');
          grad.addColorStop(1, 'rgba(239,68,68,0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, outerR, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(cp.x, cp.y, 2.6 / zL, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      function startLaserAnimationLoop() {
        if (state.laser.rafId) return;
        const tick = () => {
          const now = performance.now();
          state.laser.points = state.laser.points.filter(p => now - p.t < 1350);
          const pagesToUpdate = new Set(state.laser.activePages);
          pagesToUpdate.add(state.laser.pageIdx);
          for (const p of state.laser.points) pagesToUpdate.add(p.pageIdx);
          for (const idx of pagesToUpdate) renderLaserOverlay(idx);
          if (state.laser.points.length > 0) {
            state.laser.rafId = requestAnimationFrame(tick);
          } else {
            state.laser.rafId = null;
          }
        };
        state.laser.rafId = requestAnimationFrame(tick);
      }

      el.toolSelect.addEventListener('click', () => {
        state.selectMode = 'box';
        state.tool = 'select';
        dbSetSetting('selectMode', 'box');
        closePopovers();
        updateToolbarUI();
        renderActiveView();
      });
      if (el.toolLasso) {
        el.toolLasso.addEventListener('click', () => {
          state.selectMode = 'lasso';
          state.tool = 'select';
          dbSetSetting('selectMode', 'lasso');
          closePopovers();
          updateToolbarUI();
          renderActiveView();
        });
      }
      el.btnCloseSelectPopover.addEventListener('click', closePopovers);
      el.toolNodeEdit.addEventListener('click', () => {
        state.tool = 'node-edit';
        clearSelection();
        state.selectedNodes = [];
        closePopovers();
        updateToolbarUI();
        renderActiveView();
      });
      [
        ['btnSelectBox', 'box'],
        ['btnSelectLasso', 'lasso']
      ].forEach(([btnKey, mode]) => {
        el[btnKey].addEventListener('click', () => {
          state.selectMode = mode;
          state.tool = 'select';
          dbSetSetting('selectMode', mode);
          closePopovers();
          updateToolbarUI();
          renderActiveView();
        });
      });

      function clearSelection() {
        state.selection = null;
        state.selectedImageId = null;
        state.selectedItem = null;
        updateSelectionBar();
      }

      function getSelectedObjects(page) {
        const res = { strokes: [], fills: [], texts: [], equations: [], images: [], dims: [] };
        if (!state.selection || !page) return res;
        const layer = getActiveLayer(page);
        if (!layer) return res;
        const setStroke = new Set(state.selection.items.filter(i => i.kind === 'stroke').map(i => i.id));
        const setFill = new Set(state.selection.items.filter(i => i.kind === 'fill').map(i => i.id));
        const setText = new Set(state.selection.items.filter(i => i.kind === 'text').map(i => i.id));
        const setEq = new Set(state.selection.items.filter(i => i.kind === 'eq').map(i => i.id));
        const setImg = new Set(state.selection.items.filter(i => i.kind === 'image').map(i => i.id));
        const setDim = new Set(state.selection.items.filter(i => i.kind === 'dim').map(i => i.id));
        res.strokes = (layer.strokes || []).filter(s => setStroke.has(s.id));
        res.fills = (layer.fills || []).filter(fl => setFill.has(fl.id));
        res.texts = (layer.texts || []).filter(t => setText.has(t.id));
        res.equations = (layer.equations || []).filter(eq => setEq.has(eq.id));
        res.images = (layer.images || []).filter(im => setImg.has(im.id));
        res.dims = (layer.dims || []).filter(d => setDim.has(d.id));
        return res;
      }

      function samePt(a, b, eps = 0.75) {
        return !!a && !!b && Math.hypot(a.x - b.x, a.y - b.y) <= eps;
      }

      function detectArrowStrokeInfo(st) {
        if (!st || !st.sharp || !st.points) return null;
        const p = st.points;
        if (st.arrowMeta) {
          return {
            mode: st.arrowMeta.mode || 'end',
            x0: st.arrowMeta.x0, y0: st.arrowMeta.y0,
            x1: st.arrowMeta.x1, y1: st.arrowMeta.y1
          };
        }
        if (p.length === 5 && samePt(p[1], p[3])) {
          return { mode: 'end', x0: p[0].x, y0: p[0].y, x1: p[1].x, y1: p[1].y };
        }
        if (p.length === 8 && samePt(p[1], p[3]) && samePt(p[4], p[6])) {
          return { mode: 'both', x0: p[1].x, y0: p[1].y, x1: p[4].x, y1: p[4].y };
        }
        if (p.length === 7 && samePt(p[1], p[3]) && samePt(p[3], p[5])) {
          return { mode: 'middle', x0: p[0].x, y0: p[0].y, x1: p[6].x, y1: p[6].y };
        }
        return null;
      }

      function rebuildArrowStrokePoints(x0, y0, x1, y1, mode, width) {
        const ang = Math.atan2(y1 - y0, x1 - x0);
        const headLen = Math.max(12, (width || 2) * 4);
        const a1 = ang - Math.PI * 0.82;
        const a2 = ang + Math.PI * 0.82;
        if (mode === 'both') {
          const s1 = ang + Math.PI * 0.18;
          const s2 = ang - Math.PI * 0.18;
          return [
            { x: x0 + headLen * Math.cos(s1), y: y0 + headLen * Math.sin(s1), p: 0.5 },
            { x: x0, y: y0, p: 0.5 },
            { x: x0 + headLen * Math.cos(s2), y: y0 + headLen * Math.sin(s2), p: 0.5 },
            { x: x0, y: y0, p: 0.5 },
            { x: x1, y: y1, p: 0.5 },
            { x: x1 + headLen * Math.cos(a1), y: y1 + headLen * Math.sin(a1), p: 0.5 },
            { x: x1, y: y1, p: 0.5 },
            { x: x1 + headLen * Math.cos(a2), y: y1 + headLen * Math.sin(a2), p: 0.5 }
          ];
        }
        if (mode === 'middle') {
          const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
          return [
            { x: x0, y: y0, p: 0.5 },
            { x: mx, y: my, p: 0.5 },
            { x: mx + headLen * Math.cos(a1), y: my + headLen * Math.sin(a1), p: 0.5 },
            { x: mx, y: my, p: 0.5 },
            { x: mx + headLen * Math.cos(a2), y: my + headLen * Math.sin(a2), p: 0.5 },
            { x: mx, y: my, p: 0.5 },
            { x: x1, y: y1, p: 0.5 }
          ];
        }
        return [
          { x: x0, y: y0, p: 0.5 },
          { x: x1, y: y1, p: 0.5 },
          { x: x1 + headLen * Math.cos(a1), y: y1 + headLen * Math.sin(a1), p: 0.5 },
          { x: x1, y: y1, p: 0.5 },
          { x: x1 + headLen * Math.cos(a2), y: y1 + headLen * Math.sin(a2), p: 0.5 }
        ];
      }

      function isCurvedGeoStroke(st) {
        if (!st || !st.points || st.points.length <= 2) return false;
        if (st.geoCenter && typeof st.geoRadius === 'number') return true;
        if (st.sharp) return false;
        return true;
      }

      function getStrokeEditableNodes(st) {
        if (!st || st.locked) return [];
        const pts = st.points;
        if (!pts || pts.length < 2) return [];
        const arrowInfo = detectArrowStrokeInfo(st);
        if (arrowInfo) {
          return [
            { idx: 'arrow-start', x: arrowInfo.x0, y: arrowInfo.y0, mode: 'arrow-end', arrowMode: arrowInfo.mode },
            { idx: 'arrow-end', x: arrowInfo.x1, y: arrowInfo.y1, mode: 'arrow-end', arrowMode: arrowInfo.mode }
          ];
        }
        const isClosed = pts.length >= 4 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 4;
        const curved = isCurvedGeoStroke(st);
        if (curved) {
          if (isClosed) {
            return [{ idx: 0, x: pts[0].x, y: pts[0].y, mode: 'move-curve', closed: true }];
          }
          return [
            { idx: 0, x: pts[0].x, y: pts[0].y, mode: 'move-curve', closed: false },
            { idx: pts.length - 1, x: pts[pts.length - 1].x, y: pts[pts.length - 1].y, mode: 'move-curve', closed: false }
          ];
        }
        // Straight / polygonal geometry: every vertex is individually draggable
        const nodes = [];
        const limit = isClosed ? pts.length - 1 : pts.length;
        for (let i = 0; i < limit; i++) {
          nodes.push({ idx: i, x: pts[i].x, y: pts[i].y, mode: 'vertex', closed: isClosed });
        }
        return nodes;
      }

      function findNearestEditableNode(activeLayer, pt, maxDist) {
        if (!activeLayer || !activeLayer.strokes) return null;
        let best = null;
        let bestDist = maxDist;
        for (let si = activeLayer.strokes.length - 1; si >= 0; si--) {
          const st = activeLayer.strokes[si];
          const nodes = getStrokeEditableNodes(st);
          for (const n of nodes) {
            const d = Math.hypot(pt.x - n.x, pt.y - n.y);
            if (d <= bestDist) {
              bestDist = d;
              best = { stroke: st, node: n };
            }
          }
        }
        return best;
      }

      function getSelectionBounds(page) {
        const objs = getSelectedObjects(page);
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const st of objs.strokes) {
          for (const pt of st.points) {
            const r = st.width * 0.6;
            minX = Math.min(minX, pt.x - r);
            minY = Math.min(minY, pt.y - r);
            maxX = Math.max(maxX, pt.x + r);
            maxY = Math.max(maxY, pt.y + r);
          }
        }
        for (const t of objs.texts) {
          const tw = t.w || t._w || 60;
          const th = t.h || t._h || t.fontSize * 1.3;
          minX = Math.min(minX, t.x);
          minY = Math.min(minY, t.y);
          maxX = Math.max(maxX, t.x + tw);
          maxY = Math.max(maxY, t.y + th);
        }
        for (const eq of objs.equations) {
          minX = Math.min(minX, eq.x);
          minY = Math.min(minY, eq.y);
          maxX = Math.max(maxX, eq.x + eq.w);
          maxY = Math.max(maxY, eq.y + eq.h);
        }
        for (const im of objs.images) {
          minX = Math.min(minX, im.x);
          minY = Math.min(minY, im.y);
          maxX = Math.max(maxX, im.x + im.w);
          maxY = Math.max(maxY, im.y + im.h);
        }
        for (const fl of objs.fills) {
          minX = Math.min(minX, fl.x);
          minY = Math.min(minY, fl.y);
          maxX = Math.max(maxX, fl.x + fl.w);
          maxY = Math.max(maxY, fl.y + fl.h);
        }
        for (const d of (objs.dims || [])) {
          const b = getDimBBox(d);
          minX = Math.min(minX, b.x0);
          minY = Math.min(minY, b.y0);
          maxX = Math.max(maxX, b.x1);
          maxY = Math.max(maxY, b.y1);
        }
        if (!isFinite(minX)) return null;
        const pad = 4;
        return {
          x: minX - pad,
          y: minY - pad,
          w: Math.max(20, maxX - minX + pad * 2),
          h: Math.max(20, maxY - minY + pad * 2)
        };
      }

      function updateSelectionBar() {
        const note = getActiveNote();
        if (!note || !state.selection || state.selection.items.length === 0) {
          el.selectionBar.classList.remove('open');
          return;
        }
        const page = note.pages[state.selection.pageIdx];
        if (!page) {
          el.selectionBar.classList.remove('open');
          return;
        }
        const objs = getSelectedObjects(page);
        const count = objs.strokes.length + objs.fills.length + objs.texts.length + objs.equations.length + objs.images.length + (objs.dims || []).length;
        if (count === 0) {
          el.selectionBar.classList.remove('open');
          return;
        }
        el.selCountLabel.textContent = `${count} selected`;
        const hasStyled = objs.strokes.length + objs.fills.length + objs.texts.length + objs.equations.length + (objs.dims || []).length > 0;
        const hasSized = objs.strokes.length + objs.texts.length + objs.equations.length + (objs.dims || []).length > 0;
        el.selColorInput.parentElement.style.display = hasStyled ? 'flex' : 'none';
        el.selSizeWrap.style.display = hasSized ? 'flex' : 'none';
        el.selFontSelect.style.display = objs.texts.length > 0 ? 'inline-block' : 'none';

        const hasFills = objs.fills.length > 0;
        if (hasFills) {
          const f0 = objs.fills[0];
          el.selOpacityWrap.style.display = 'flex';
          const pct = Math.round((f0.opacity ?? 0.45) * 100);
          el.selOpacityInput.value = pct;
          el.selOpacityVal.textContent = pct + '%';
        } else {
          el.selOpacityWrap.style.display = 'none';
        }

        if (objs.strokes.length > 0) {
          el.selColorInput.value = objs.strokes[0].color;
          el.selSizeInput.value = Math.round(objs.strokes[0].width * 10) / 10;
        } else if (objs.fills.length > 0) {
          el.selColorInput.value = objs.fills[0].color || '#38bdf8';
        } else if (objs.texts.length > 0) {
          el.selColorInput.value = objs.texts[0].color || '#f1f5f9';
          el.selSizeInput.value = Math.round(objs.texts[0].fontSize);
          el.selFontSelect.value = objs.texts[0].fontFamily || 'sans-serif';
        } else if (objs.equations.length > 0) {
          el.selColorInput.value = objs.equations[0].color || '#f1f5f9';
          el.selSizeInput.value = Math.round(objs.equations[0].fontSize);
        } else if ((objs.dims || []).length > 0) {
          el.selColorInput.value = objs.dims[0].color || '#38bdf8';
          el.selSizeInput.value = Math.round(objs.dims[0].fontSize || 12);
        }
        const lsBar = getSelectionLockState(page);
        el.selCountLabel.textContent = lsBar.allLocked ? `${count} selected · Locked` : `${count} selected`;
        el.selectionBar.classList.toggle('is-locked', lsBar.allLocked);
        if (el.selColorInput) el.selColorInput.disabled = lsBar.allLocked;
        if (el.selSizeInput) el.selSizeInput.disabled = lsBar.allLocked;
        if (el.selFontSelect) el.selFontSelect.disabled = lsBar.allLocked;
        if (el.selOpacityInput) el.selOpacityInput.disabled = lsBar.allLocked;
        if (el.btnSelRotCCW) el.btnSelRotCCW.disabled = lsBar.allLocked;
        if (el.btnSelRotCW) el.btnSelRotCW.disabled = lsBar.allLocked;
        if (el.btnSelDelete) el.btnSelDelete.disabled = lsBar.allLocked;
        el.selectionBar.classList.add('open');
      }

      function getSelectionLockState(page) {
        if (!page || !state.selection || state.selection.items.length === 0) {
          return { allLocked: false, anyLocked: false, allObjs: [] };
        }
        const objs = getSelectedObjects(page);
        const allObjs = [
          ...(objs.strokes || []),
          ...(objs.texts || []),
          ...(objs.equations || []),
          ...(objs.fills || []),
          ...(objs.images || []),
          ...(objs.dims || [])
        ];
        if (allObjs.length === 0) return { allLocked: false, anyLocked: false, allObjs };
        const lockedCount = allObjs.filter(o => !!o.locked).length;
        return {
          allLocked: lockedCount === allObjs.length,
          anyLocked: lockedCount > 0,
          allObjs
        };
      }

      function toggleSelectionLock() {
        const note = getActiveNote();
        if (!note || !state.selection || state.selection.items.length === 0) return;
        const page = note.pages[state.selection.pageIdx];
        if (!page) return;
        const { allLocked, allObjs } = getSelectionLockState(page);
        if (allObjs.length === 0) return;
        pushUndoSnapshot();
        const nextLocked = !allLocked;
        for (const obj of allObjs) {
          if (nextLocked) obj.locked = true;
          else delete obj.locked;
        }
        scheduleSave();
        updateSelectionBar();
        renderActiveView();
        showToast(nextLocked ? 'Locked (click lock icon to unlock)' : 'Unlocked');
      }

      function deleteCurrentSelection() {
        geoSnapCache = null;
        state.geoSnapPoint = null;
        const note = getActiveNote();
        if (!note || !state.selection) return;
        const page = note.pages[state.selection.pageIdx];
        if (!page) return;
        if (getSelectionLockState(page).allLocked) {
          showToast('Unlock object before deleting');
          return;
        }
        pushUndoSnapshot();
        const delS = new Set(state.selection.items.filter(i => i.kind === 'stroke').map(i => i.id));
        const delT = new Set(state.selection.items.filter(i => i.kind === 'text').map(i => i.id));
        const delE = new Set(state.selection.items.filter(i => i.kind === 'eq').map(i => i.id));
        const delF = new Set(state.selection.items.filter(i => i.kind === 'fill').map(i => i.id));
        const delI = new Set(state.selection.items.filter(i => i.kind === 'image').map(i => i.id));
        const delD = new Set(state.selection.items.filter(i => i.kind === 'dim').map(i => i.id));
        const layer = getActiveLayer(page);
        if (layer) {
          layer.strokes = (layer.strokes || []).filter(x => !delS.has(x.id) || !!x.locked);
          layer.fills = (layer.fills || []).filter(x => !delF.has(x.id) || !!x.locked);
          layer.texts = (layer.texts || []).filter(x => !delT.has(x.id) || !!x.locked);
          layer.equations = (layer.equations || []).filter(x => !delE.has(x.id) || !!x.locked);
          layer.images = (layer.images || []).filter(x => !delI.has(x.id) || !!x.locked);
          layer.dims = (layer.dims || []).filter(x => !delD.has(x.id) || !!x.locked);
        }
        clearSelection();
        scheduleSave();
        renderActiveView();
      }

      function rotatePointAround(px, py, cx, cy, cosA, sinA) {
        const dx = px - cx, dy = py - cy;
        return { x: cx + dx * cosA - dy * sinA, y: cy + dx * sinA + dy * cosA };
      }

      function rotateDimAround(d, orig, cx, cy, cosA, sinA) {
        if (d.kind === 'length') {
          const p1 = rotatePointAround(orig.x1, orig.y1, cx, cy, cosA, sinA);
          const p2 = rotatePointAround(orig.x2, orig.y2, cx, cy, cosA, sinA);
          d.x1 = p1.x; d.y1 = p1.y; d.x2 = p2.x; d.y2 = p2.y;
        } else if (d.kind === 'radius') {
          const c = rotatePointAround(orig.cx, orig.cy, cx, cy, cosA, sinA);
          const p = rotatePointAround(orig.px, orig.py, cx, cy, cosA, sinA);
          d.cx = c.x; d.cy = c.y; d.px = p.x; d.py = p.y;
          if (orig.lx !== undefined) {
            const l = rotatePointAround(orig.lx, orig.ly, cx, cy, cosA, sinA);
            d.lx = l.x; d.ly = l.y;
          }
        } else if (d.kind === 'angle') {
          const v = rotatePointAround(orig.vx, orig.vy, cx, cy, cosA, sinA);
          const p1 = rotatePointAround(orig.p1x, orig.p1y, cx, cy, cosA, sinA);
          const p2 = rotatePointAround(orig.p2x, orig.p2y, cx, cy, cosA, sinA);
          d.vx = v.x; d.vy = v.y; d.p1x = p1.x; d.p1y = p1.y; d.p2x = p2.x; d.p2y = p2.y;
        }
      }

      function rotateSelectionBy(deltaRad) {
        const note = getActiveNote();
        const pageIdx = state.selection?.pageIdx;
        const page = note?.pages[pageIdx];
        if (!page) return;
        if (getSelectionLockState(page).allLocked) {
          showToast('Unlock object before rotating');
          return;
        }
        const b = getSelectionBounds(page);
        if (!b) return;
        const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
        const cosA = Math.cos(deltaRad), sinA = Math.sin(deltaRad);
        const rawObjs = getSelectedObjects(page);
        const objs = {
          strokes: (rawObjs.strokes || []).filter(o => !o.locked),
          dims: (rawObjs.dims || []).filter(o => !o.locked),
          texts: (rawObjs.texts || []).filter(o => !o.locked),
          equations: (rawObjs.equations || []).filter(o => !o.locked),
          images: (rawObjs.images || []).filter(o => !o.locked),
          fills: (rawObjs.fills || []).filter(o => !o.locked)
        };
        pushUndoSnapshot();

        for (const st of objs.strokes) {
          for (const pt of st.points) {
            const rp = rotatePointAround(pt.x, pt.y, cx, cy, cosA, sinA);
            pt.x = rp.x; pt.y = rp.y;
          }
          if (st.geoCenter) {
            st.geoCenter = rotatePointAround(st.geoCenter.x, st.geoCenter.y, cx, cy, cosA, sinA);
          }
          st._bbox = null;
        }
        for (const d of (objs.dims || [])) {
          rotateDimAround(d, { ...d }, cx, cy, cosA, sinA);
        }
        for (const t of objs.texts) {
          const tw = t.w || t._w || 60, th = t.h || t._h || 24;
          const rc = rotatePointAround(t.x + tw / 2, t.y + th / 2, cx, cy, cosA, sinA);
          t.x = rc.x - tw / 2; t.y = rc.y - th / 2;
          t.rotation = (t.rotation || 0) + deltaRad;
        }
        for (const eq of objs.equations) {
          const rc = rotatePointAround(eq.x + eq.w / 2, eq.y + eq.h / 2, cx, cy, cosA, sinA);
          eq.x = rc.x - eq.w / 2; eq.y = rc.y - eq.h / 2;
          eq.rotation = (eq.rotation || 0) + deltaRad;
        }
        for (const im of objs.images) {
          const rc = rotatePointAround(im.x + im.w / 2, im.y + im.h / 2, cx, cy, cosA, sinA);
          im.x = rc.x - im.w / 2; im.y = rc.y - im.h / 2;
          im.rotation = (im.rotation || 0) + deltaRad;
        }
        for (const fl of objs.fills) {
          const rc = rotatePointAround(fl.x + fl.w / 2, fl.y + fl.h / 2, cx, cy, cosA, sinA);
          fl.x = rc.x - fl.w / 2; fl.y = rc.y - fl.h / 2;
          fl.rotation = (fl.rotation || 0) + deltaRad;
        }

        scheduleSave();
        renderSinglePage(pageIdx);
      }

      el.btnSelRotCCW.addEventListener('click', () => rotateSelectionBy(-Math.PI / 12));
      el.btnSelRotCW.addEventListener('click', () => rotateSelectionBy(Math.PI / 12));

      el.btnSelDelete.addEventListener('click', deleteCurrentSelection);

      // =====================================================================
      // 7B. CLIPBOARD (CUT / COPY / PASTE / DUPLICATE) & CONTEXT MENU
      // =====================================================================
      function cloneSelectionData(page) {
        const objs = getSelectedObjects(page);
        const bounds = getSelectionBounds(page);
        if (!bounds) return null;
        return {
          cx: bounds.x + bounds.w / 2,
          cy: bounds.y + bounds.h / 2,
          strokes: objs.strokes.map(s => ({ ...s, points: s.points.map(p => ({ ...p })), _bbox: null })),
          fills: objs.fills.map(fl => ({ ...fl })),
          texts: objs.texts.map(t => ({ ...t })),
          equations: objs.equations.map(eq => ({ ...eq })),
          images: objs.images.map(im => ({ ...im, graphData: im.graphData ? { ...im.graphData } : undefined })),
          dims: (objs.dims || []).map(d => ({ ...d }))
        };
      }

      function copySelectionToClipboard() {
        const note = getActiveNote();
        const page = note?.pages[state.selection?.pageIdx];
        if (!page || !state.selection || state.selection.items.length === 0) return false;
        const data = cloneSelectionData(page);
        if (!data) return false;
        state.clipboard = data;
        showToast('Copied to clipboard');
        return true;
      }

      function cutSelectionToClipboard() {
        const note = getActiveNote();
        const page = (note && state.selection) ? note.pages[state.selection.pageIdx] : null;
        if (page && getSelectionLockState(page).allLocked) {
          showToast('Unlock object before cutting');
          return;
        }
        if (copySelectionToClipboard()) {
          deleteCurrentSelection();
          showToast('Cut to clipboard');
        }
      }

      function pasteFromClipboard(targetPageIdx = null, wx = null, wy = null) {
        if (!state.clipboard) return false;
        const note = getActiveNote();
        if (!note) return false;
        const pIdx = targetPageIdx !== null ? targetPageIdx : (note.mode === 'infinite' ? 0 : Math.min(state.activePageIndex, note.pages.length - 1));
        const page = ensurePageLayers(note.pages[pIdx]);
        if (!page) return false;
        const layer = getActiveLayer(page);
        if (!layer) return false;

        const dx = wx !== null ? (wx - state.clipboard.cx) : 24;
        const dy = wy !== null ? (wy - state.clipboard.cy) : 24;

        pushUndoSnapshot();
        const newItems = [];
        if (!layer.strokes) layer.strokes = [];
        if (!layer.fills) layer.fills = [];
        if (!layer.texts) layer.texts = [];
        if (!layer.equations) layer.equations = [];
        if (!layer.images) layer.images = [];
        if (!layer.dims) layer.dims = [];

        for (const s of state.clipboard.strokes) {
          const ns = { ...s, id: uid('st'), points: s.points.map(p => ({ ...p, x: p.x + dx, y: p.y + dy })), _bbox: null };
          layer.strokes.push(ns);
          newItems.push({ kind: 'stroke', id: ns.id });
        }
        for (const fl of (state.clipboard.fills || [])) {
          const nf = { ...fl, id: uid('fill'), x: fl.x + dx, y: fl.y + dy };
          layer.fills.push(nf);
          getCachedImage(nf.maskDataUrl);
          newItems.push({ kind: 'fill', id: nf.id });
        }
        for (const t of state.clipboard.texts) {
          const nt = { ...t, id: uid('txt'), x: t.x + dx, y: t.y + dy };
          layer.texts.push(nt);
          newItems.push({ kind: 'text', id: nt.id });
        }
        for (const eq of state.clipboard.equations) {
          const ne = { ...eq, id: uid('eq'), x: eq.x + dx, y: eq.y + dy };
          layer.equations.push(ne);
          getCachedImage(ne.svgDataUrl);
          newItems.push({ kind: 'eq', id: ne.id });
        }
        for (const im of state.clipboard.images) {
          const ni = { ...im, id: uid('img'), x: im.x + dx, y: im.y + dy };
          layer.images.push(ni);
          getCachedImage(ni.src);
          newItems.push({ kind: 'image', id: ni.id });
        }
        for (const d of (state.clipboard.dims || [])) {
          const nd = { ...d, id: uid('dim') };
          moveDimBy(nd, dx, dy);
          layer.dims.push(nd);
          newItems.push({ kind: 'dim', id: nd.id });
        }

        if (newItems.length > 0) {
          state.selection = { pageIdx: pIdx, items: newItems };
          state.tool = 'select';
          updateToolbarUI();
          updateSelectionBar();
          scheduleSave();
          renderActiveView();
        }
        return true;
      }

      function duplicateSelection() {
        const note = getActiveNote();
        const page = note?.pages[state.selection?.pageIdx];
        if (!page || !state.selection || state.selection.items.length === 0) return;
        const prevClip = state.clipboard;
        const data = cloneSelectionData(page);
        if (!data) return;
        state.clipboard = data;
        pasteFromClipboard(state.selection.pageIdx, null, null);
        state.clipboard = prevClip;
        showToast('Duplicated');
      }

      function selectAllInActiveLayer(pageIdx = null) {
        const note = getActiveNote();
        if (!note) return;
        const pIdx = pageIdx !== null ? pageIdx : (note.mode === 'infinite' ? 0 : Math.min(state.activePageIndex, note.pages.length - 1));
        const page = ensurePageLayers(note.pages[pIdx]);
        if (!page) return;
        const layer = getActiveLayer(page);
        if (!layer) return;
        const items = [
          ...(layer.strokes || []).map(s => ({ kind: 'stroke', id: s.id })),
          ...(layer.fills || []).map(fl => ({ kind: 'fill', id: fl.id })),
          ...(layer.texts || []).map(t => ({ kind: 'text', id: t.id })),
          ...(layer.equations || []).map(eq => ({ kind: 'eq', id: eq.id })),
          ...(layer.images || []).map(im => ({ kind: 'image', id: im.id })),
          ...(layer.dims || []).map(d => ({ kind: 'dim', id: d.id }))
        ];
        if (items.length === 0) {
          showToast('Active layer is empty');
          return;
        }
        state.selection = { pageIdx: pIdx, items };
        state.tool = 'select';
        updateToolbarUI();
        updateSelectionBar();
        renderActiveView();
      }

      function closeCanvasContextMenu() {
        el.canvasContextMenu.classList.remove('open');
      }

      function reorderSelectedObjects(action) {
        const note = getActiveNote();
        if (!note || !state.selection || state.selection.items.length === 0) return;
        const page = ensurePageLayers(note.pages[state.selection.pageIdx]);
        if (!page) return;
        const layer = getActiveLayer(page);
        if (!layer) return;

        const all = getSortedLayerObjects(layer);
        if (all.length < 2) return;
        const selKeySet = new Set(state.selection.items.map(it => `${it.kind}:${it.id}`));
        const isSel = (entry) => selKeySet.has(`${entry.kind}:${entry.obj.id}`);
        if (getSelectionLockState(page).allLocked) {
          showToast('Unlock object before reordering');
          return;
        }
        if (!all.some(isSel)) return;

        pushUndoSnapshot();
        const next = all.slice();
        if (action === 'front') {
          const rest = next.filter(e => !isSel(e));
          const sel = next.filter(isSel);
          next.length = 0;
          next.push(...rest, ...sel);
        } else if (action === 'back') {
          const rest = next.filter(e => !isSel(e));
          const sel = next.filter(isSel);
          next.length = 0;
          next.push(...sel, ...rest);
        } else if (action === 'forward') {
          for (let i = next.length - 2; i >= 0; i--) {
            if (isSel(next[i]) && !isSel(next[i + 1])) {
              const tmp = next[i];
              next[i] = next[i + 1];
              next[i + 1] = tmp;
            }
          }
        } else if (action === 'backward') {
          for (let i = 1; i < next.length; i++) {
            if (isSel(next[i]) && !isSel(next[i - 1])) {
              const tmp = next[i];
              next[i] = next[i - 1];
              next[i - 1] = tmp;
            }
          }
        }
        for (let i = 0; i < next.length; i++) {
          next[i].obj.z = i + 1;
        }
        layer._zCounter = next.length;
        geoSnapCache = null;
        scheduleSave();
        renderActiveView();
      }

      function openCanvasContextMenu(clientX, clientY, pageIdx, wx, wy) {
        state.contextTarget = { pageIdx, wx, wy };
        const hasSel = !!(state.selection && state.selection.items.length > 0);
        const hasClip = !!state.clipboard;
        if (el.ctxBringForward) el.ctxBringForward.disabled = !hasSel;
        if (el.ctxBringToFront) el.ctxBringToFront.disabled = !hasSel;
        if (el.ctxSendBackward) el.ctxSendBackward.disabled = !hasSel;
        if (el.ctxSendToBack) el.ctxSendToBack.disabled = !hasSel;
        el.ctxCut.disabled = !hasSel;
        el.ctxCopy.disabled = !hasSel;
        el.ctxPaste.disabled = !hasClip;
        el.ctxDuplicate.disabled = !hasSel;
        el.ctxDeselect.disabled = !hasSel;
        el.ctxDelete.disabled = !hasSel;
        if (el.ctxLock) {
          el.ctxLock.disabled = !hasSel;
          const noteCur = getActiveNote();
          const pgCur = (hasSel && noteCur) ? noteCur.pages[state.selection.pageIdx] : null;
          const ls = pgCur ? getSelectionLockState(pgCur) : { allLocked: false };
          const labelSpan = el.ctxLock.querySelector('span');
          if (labelSpan) labelSpan.textContent = ls.allLocked ? 'Unlock' : 'Lock';
          if (ls.allLocked) {
            el.ctxDelete.disabled = true;
            el.ctxCut.disabled = true;
            if (el.ctxBringForward) el.ctxBringForward.disabled = true;
            if (el.ctxBringToFront) el.ctxBringToFront.disabled = true;
            if (el.ctxSendBackward) el.ctxSendBackward.disabled = true;
            if (el.ctxSendToBack) el.ctxSendToBack.disabled = true;
          }
        }

        el.canvasContextMenu.classList.add('open');
        const menuW = 216;
        const menuH = 420;
        el.canvasContextMenu.style.left = Math.min(window.innerWidth - menuW, Math.max(8, clientX)) + 'px';
        el.canvasContextMenu.style.top = Math.min(window.innerHeight - menuH, Math.max(8, clientY)) + 'px';
      }

      if (el.ctxBringForward) el.ctxBringForward.addEventListener('click', () => { closeCanvasContextMenu(); reorderSelectedObjects('forward'); });
      if (el.ctxBringToFront) el.ctxBringToFront.addEventListener('click', () => { closeCanvasContextMenu(); reorderSelectedObjects('front'); });
      if (el.ctxSendBackward) el.ctxSendBackward.addEventListener('click', () => { closeCanvasContextMenu(); reorderSelectedObjects('backward'); });
      if (el.ctxSendToBack) el.ctxSendToBack.addEventListener('click', () => { closeCanvasContextMenu(); reorderSelectedObjects('back'); });
      el.ctxCut.addEventListener('click', () => { closeCanvasContextMenu(); cutSelectionToClipboard(); });
      el.ctxCopy.addEventListener('click', () => { closeCanvasContextMenu(); copySelectionToClipboard(); });
      el.ctxPaste.addEventListener('click', () => {
        closeCanvasContextMenu();
        pasteFromClipboard(state.contextTarget.pageIdx, state.contextTarget.wx, state.contextTarget.wy);
      });
      el.ctxDuplicate.addEventListener('click', () => { closeCanvasContextMenu(); duplicateSelection(); });
      el.ctxSelectAll.addEventListener('click', () => { closeCanvasContextMenu(); selectAllInActiveLayer(state.contextTarget.pageIdx); });
      el.ctxDeselect.addEventListener('click', () => { closeCanvasContextMenu(); clearSelection(); renderActiveView(); });
      if (el.ctxLock) el.ctxLock.addEventListener('click', () => { closeCanvasContextMenu(); toggleSelectionLock(); });
      el.ctxDelete.addEventListener('click', () => { closeCanvasContextMenu(); deleteCurrentSelection(); });

      // =====================================================================
      // 7C. GEOMETRY SHAPES & INTERACTIVE INSTRUMENTS
      // =====================================================================
      function buildShapeStroke(tool, startPt, curPt, shiftKey, color, width, polygonSides = 5) {
        let x0 = startPt.x, y0 = startPt.y;
        let x1 = curPt.x, y1 = curPt.y;
        const dx = x1 - x0, dy = y1 - y0;
        const pts = [];

        if (tool === 'shape-line' || tool === 'shape-arrow') {
          if (shiftKey) {
            const len = Math.hypot(dx, dy);
            const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
            x1 = x0 + len * Math.cos(ang);
            y1 = y0 + len * Math.sin(ang);
          }
          if (tool === 'shape-line') {
            pts.push({ x: x0, y: y0, p: 0.5 }, { x: x1, y: y1, p: 0.5 });
          } else {
            const ang = Math.atan2(y1 - y0, x1 - x0);
            const headLen = Math.max(12, width * 4);
            const a1 = ang - Math.PI * 0.82;
            const a2 = ang + Math.PI * 0.82;
            const mode = state.arrowMode || 'end';
            if (mode === 'both') {
              const s1 = ang + Math.PI * 0.18;
              const s2 = ang - Math.PI * 0.18;
              pts.push(
                { x: x0 + headLen * Math.cos(s1), y: y0 + headLen * Math.sin(s1), p: 0.5 },
                { x: x0, y: y0, p: 0.5 },
                { x: x0 + headLen * Math.cos(s2), y: y0 + headLen * Math.sin(s2), p: 0.5 },
                { x: x0, y: y0, p: 0.5 },
                { x: x1, y: y1, p: 0.5 },
                { x: x1 + headLen * Math.cos(a1), y: y1 + headLen * Math.sin(a1), p: 0.5 },
                { x: x1, y: y1, p: 0.5 },
                { x: x1 + headLen * Math.cos(a2), y: y1 + headLen * Math.sin(a2), p: 0.5 }
              );
            } else if (mode === 'middle') {
              const mx = (x0 + x1) / 2;
              const my = (y0 + y1) / 2;
              pts.push(
                { x: x0, y: y0, p: 0.5 },
                { x: mx, y: my, p: 0.5 },
                { x: mx + headLen * Math.cos(a1), y: my + headLen * Math.sin(a1), p: 0.5 },
                { x: mx, y: my, p: 0.5 },
                { x: mx + headLen * Math.cos(a2), y: my + headLen * Math.sin(a2), p: 0.5 },
                { x: mx, y: my, p: 0.5 },
                { x: x1, y: y1, p: 0.5 }
              );
            } else {
              pts.push(
                { x: x0, y: y0, p: 0.5 },
                { x: x1, y: y1, p: 0.5 },
                { x: x1 + headLen * Math.cos(a1), y: y1 + headLen * Math.sin(a1), p: 0.5 },
                { x: x1, y: y1, p: 0.5 },
                { x: x1 + headLen * Math.cos(a2), y: y1 + headLen * Math.sin(a2), p: 0.5 }
              );
            }
          }
        } else if (tool === 'shape-rect') {
          let w = dx, h = dy;
          if (shiftKey) {
            const s = Math.max(Math.abs(w), Math.abs(h));
            w = (w >= 0 ? 1 : -1) * s;
            h = (h >= 0 ? 1 : -1) * s;
          }
          x1 = x0 + w; y1 = y0 + h;
          pts.push(
            { x: x0, y: y0, p: 0.5 },
            { x: x1, y: y0, p: 0.5 },
            { x: x1, y: y1, p: 0.5 },
            { x: x0, y: y1, p: 0.5 },
            { x: x0, y: y0, p: 0.5 }
          );
        } else if (tool === 'shape-circle') {
          const r = Math.hypot(dx, dy);
          const steps = 72;
          for (let i = 0; i <= steps; i++) {
            const a = (i / steps) * Math.PI * 2;
            pts.push({ x: x0 + r * Math.cos(a), y: y0 + r * Math.sin(a), p: 0.5 });
          }
        } else if (tool === 'shape-ellipse') {
          let w = dx, h = dy;
          if (shiftKey) {
            const s = Math.max(Math.abs(w), Math.abs(h));
            w = (w >= 0 ? 1 : -1) * s;
            h = (h >= 0 ? 1 : -1) * s;
          }
          const cx = x0 + w / 2, cy = y0 + h / 2;
          const rx = Math.abs(w) / 2, ry = Math.abs(h) / 2;
          const steps = 72;
          for (let i = 0; i <= steps; i++) {
            const a = (i / steps) * Math.PI * 2;
            pts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a), p: 0.5 });
          }
        } else if (tool === 'shape-triangle') {
          let w = dx, h = dy;
          if (shiftKey) {
            const s = Math.abs(w);
            h = (h >= 0 ? 1 : -1) * (s * Math.sqrt(3) / 2);
          }
          const topX = x0 + w / 2;
          const topY = y0;
          const botY = y0 + h;
          pts.push(
            { x: topX, y: topY, p: 0.5 },
            { x: x0 + w, y: botY, p: 0.5 },
            { x: x0, y: botY, p: 0.5 },
            { x: topX, y: topY, p: 0.5 }
          );
        } else if (tool === 'shape-right-triangle') {
          pts.push(
            { x: x0, y: y0, p: 0.5 },
            { x: x0, y: y1, p: 0.5 },
            { x: x1, y: y1, p: 0.5 },
            { x: x0, y: y0, p: 0.5 }
          );
        } else if (tool === 'shape-polygon') {
          const sides = Math.max(3, Math.min(16, polygonSides || 5));
          const r = Math.hypot(dx, dy);
          const baseAng = Math.atan2(dy, dx);
          for (let i = 0; i <= sides; i++) {
            const a = baseAng + (i / sides) * Math.PI * 2;
            pts.push({ x: x0 + r * Math.cos(a), y: y0 + r * Math.sin(a), p: 0.5 });
          }
        }

        const sharp = tool !== 'shape-circle' && tool !== 'shape-ellipse';
        const closed = tool === 'shape-rect' || tool === 'shape-triangle' || tool === 'shape-right-triangle' || tool === 'shape-polygon';
        if (closed && pts.length > 1) pts.pop();
        const strokeObj = { id: uid('st'), color, width, points: pts, sharp, closed, _bbox: null };
        if (tool === 'shape-circle') {
          strokeObj.geoCenter = { x: x0, y: y0 };
          strokeObj.geoRadius = Math.hypot(dx, dy);
        } else if (tool === 'shape-ellipse') {
          let ew = dx, eh = dy;
          if (shiftKey) {
            const es = Math.max(Math.abs(ew), Math.abs(eh));
            ew = (ew >= 0 ? 1 : -1) * es;
            eh = (eh >= 0 ? 1 : -1) * es;
          }
          strokeObj.geoCenter = { x: x0 + ew / 2, y: y0 + eh / 2 };
          if (Math.abs(Math.abs(ew) - Math.abs(eh)) < 2) {
            strokeObj.geoRadius = Math.abs(ew) / 2;
          }
        }
        return strokeObj;
      }

      function getViewportWorldCenter() {
        const note = getActiveNote();
        if (!note) return { x: 240, y: 240 };
        if (note.mode === 'infinite') {
          const rect = el.infiniteContainer.getBoundingClientRect();
          return {
            x: (rect.width / 2 - state.panX) / state.zoom,
            y: (rect.height / 2 - state.panY) / state.zoom
          };
        }
        const viewRect = el.pageScrollArea.getBoundingClientRect();
        if (viewRect.width > 0 && viewRect.height > 0) {
          const centerX = viewRect.left + viewRect.width / 2;
          const centerY = viewRect.top + viewRect.height / 2;
          const canvases = el.pageScrollArea.querySelectorAll('canvas.draw-canvas');
          let bestCanvas = null;
          let bestDist = Infinity;
          for (const cv of canvases) {
            const r = cv.getBoundingClientRect();
            const clampedY = Math.max(r.top, Math.min(r.bottom, centerY));
            const d = Math.abs(centerY - clampedY);
            if (d < bestDist) {
              bestDist = d;
              bestCanvas = cv;
            }
          }
          if (bestCanvas) {
            const r = bestCanvas.getBoundingClientRect();
            const idx = parseInt(bestCanvas.dataset.pageIndex, 10) || 0;
            const pg = note.pages[idx] || note.pages[0];
            const pw = pg?.w || note.pageConfig?.w || 794;
            const ph = pg?.h || note.pageConfig?.h || 1123;
            const lx = ((centerX - r.left) / (r.width || 1)) * pw;
            const ly = ((centerY - r.top) / (r.height || 1)) * ph;
            state.activePageIndex = idx;
            return {
              x: Math.max(0, Math.min(pw, lx)),
              y: Math.max(0, Math.min(ph, ly))
            };
          }
        }
        const page = note.pages[state.activePageIndex] || note.pages[0];
        return {
          x: (page?.w || note.pageConfig?.w || 794) / 2,
          y: (page?.h || note.pageConfig?.h || 1123) / 2
        };
      }

      const PX_PER_CM = 96 / 2.54;
      const PX_PER_MM = PX_PER_CM / 10;

      function toggleGeoInstrument(name) {
        geoSnapCache = null;
        state.geoSnapPoint = null;
        const inst = state.geoInstruments[name];
        if (!inst) return;
        inst.active = !inst.active;
        if (inst.active) {
          const c = getViewportWorldCenter();
          if (name === 'ruler') {
            const cosA = Math.cos(inst.angle || 0);
            const sinA = Math.sin(inst.angle || 0);
            inst.x = c.x - (inst.length / 2) * cosA;
            inst.y = c.y - (inst.length / 2) * sinA;
          }
          else if (name === 'compass') { inst.cx = c.x; inst.cy = c.y; }
        }
        updateToolbarUI();
        renderActiveView();
      }

      function setShapeTool(toolName) {
        state.tool = (state.tool === toolName) ? 'pen' : toolName;
        updateToolbarUI();
      }

      el.toolLine.addEventListener('click', () => setShapeTool('shape-line'));
      el.toolArrow.addEventListener('click', () => setShapeTool('shape-arrow'));
      el.btnArrowModeEnd.addEventListener('click', () => { state.arrowMode = 'end'; updateToolbarUI(); });
      el.btnArrowModeBoth.addEventListener('click', () => { state.arrowMode = 'both'; updateToolbarUI(); });
      el.btnArrowModeMid.addEventListener('click', () => { state.arrowMode = 'middle'; updateToolbarUI(); });
      el.toolRect.addEventListener('click', () => setShapeTool('shape-rect'));
      el.toolCircle.addEventListener('click', () => setShapeTool('shape-circle'));
      el.toolEllipse.addEventListener('click', () => setShapeTool('shape-ellipse'));
      el.toolTriangle.addEventListener('click', () => setShapeTool('shape-triangle'));
      el.toolPolygon.addEventListener('click', () => setShapeTool('shape-polygon'));
      el.geoPolygonSides.addEventListener('input', () => {
        state.polygonSides = Math.max(3, Math.min(16, parseInt(el.geoPolygonSides.value, 10) || 5));
      });
      el.btnGeoRuler.addEventListener('click', () => toggleGeoInstrument('ruler'));
      function getSignedRulerDeg(rad) {
        let d = ((-rad * 180) / Math.PI) % 360;
        if (d > 180) d -= 360;
        if (d <= -180) d += 360;
        return Math.abs(d) < 0.05 ? 0 : d;
      }

      function attachInputScrub(inputEl, { min, max, step, sensitivity, onValue, canScrub }) {
        let scrub = null;
        inputEl.addEventListener('pointerdown', (e) => {
          if (e.button === 2) return;
          if (canScrub && !canScrub()) return;
          scrub = {
            id: e.pointerId,
            startX: e.clientX,
            startY: e.clientY,
            startVal: parseFloat(inputEl.value) || 0,
            dragging: false
          };
        });
        inputEl.addEventListener('pointermove', (e) => {
          if (!scrub || scrub.id !== e.pointerId) return;
          const dx = e.clientX - scrub.startX;
          const dy = scrub.startY - e.clientY;
          if (!scrub.dragging && Math.hypot(dx, dy) > 4) {
            scrub.dragging = true;
            inputEl.setPointerCapture(e.pointerId);
            inputEl.blur();
          }
          if (!scrub.dragging) return;
          e.preventDefault();
          const delta = (dx + dy) * sensitivity;
          let nextVal = Math.round((scrub.startVal + delta) / step) * step;
          nextVal = Math.max(min, Math.min(max, Math.round(nextVal * 100) / 100));
          inputEl.value = nextVal;
          onValue(nextVal);
        });
        const endScrub = (e) => {
          if (!scrub || scrub.id !== e.pointerId) return;
          if (scrub.dragging) {
            e.preventDefault();
            inputEl.blur();
          }
          scrub = null;
        };
        inputEl.addEventListener('pointerup', endScrub);
        inputEl.addEventListener('pointercancel', endScrub);
      }

      el.geoRulerAngleInput.addEventListener('input', () => {
        const raw = parseFloat(el.geoRulerAngleInput.value);
        if (isNaN(raw)) return;
        state.geoInstruments.ruler.angle = -(raw * Math.PI) / 180;
        renderActiveView();
      });
      attachInputScrub(el.geoRulerAngleInput, {
        min: -180, max: 180, step: 1, sensitivity: 0.45,
        canScrub: () => !state.geoInstruments.ruler.lockedAngle,
        onValue: (deg) => {
          if (state.geoInstruments.ruler.lockedAngle) return;
          state.geoInstruments.ruler.angle = -(deg * Math.PI) / 180;
          renderActiveView();
        }
      });
      el.btnGeoRulerLockAngle.addEventListener('click', () => {
        state.geoInstruments.ruler.lockedAngle = !state.geoInstruments.ruler.lockedAngle;
        updateToolbarUI();
        renderActiveView();
        showToast(state.geoInstruments.ruler.lockedAngle ? 'Ruler angle locked' : 'Ruler angle unlocked');
      });

      el.geoRulerLengthInput.addEventListener('input', () => {
        const raw = parseFloat(el.geoRulerLengthInput.value);
        if (isNaN(raw)) return;
        const cm = Math.max(1, Math.min(40, raw));
        state.geoInstruments.ruler.length = cm * PX_PER_CM;
        renderActiveView();
      });
      attachInputScrub(el.geoRulerLengthInput, {
        min: 1, max: 40, step: 0.5, sensitivity: 0.06,
        canScrub: () => !state.geoInstruments.ruler.lockedLength,
        onValue: (cm) => {
          if (state.geoInstruments.ruler.lockedLength) return;
          state.geoInstruments.ruler.length = cm * PX_PER_CM;
          renderActiveView();
        }
      });
      el.btnGeoRulerLockLength.addEventListener('click', () => {
        state.geoInstruments.ruler.lockedLength = !state.geoInstruments.ruler.lockedLength;
        updateToolbarUI();
        renderActiveView();
        showToast(state.geoInstruments.ruler.lockedLength ? 'Ruler length locked' : 'Ruler length unlocked');
      });
      el.btnGeoCompass.addEventListener('click', () => toggleGeoInstrument('compass'));

      // =====================================================================
      // 9B. GRAPH TOOL (SAFE MATH PARSER + CURVE/IMPLICIT/POINT PLOTTER)
      // =====================================================================
      function compileMathExpr(raw) {
        const src = (raw || '').trim();
        if (!src) return null;
        const tokens = [];
        let i = 0;
        while (i < src.length) {
          const ch = src[i];
          if (/\s/.test(ch)) { i++; continue; }
          if (/[0-9.]/.test(ch)) {
            let num = '';
            while (i < src.length && /[0-9.]/.test(src[i])) num += src[i++];
            if (src[i] === 'e' || src[i] === 'E') {
              let exp = src[i++];
              if (src[i] === '+' || src[i] === '-') exp += src[i++];
              while (i < src.length && /[0-9]/.test(src[i])) exp += src[i++];
              num += exp;
            }
            const val = parseFloat(num);
            if (isNaN(val)) throw new Error('Invalid number: ' + num);
            tokens.push({ type: 'num', val });
            continue;
          }
          if (/[a-zA-Z_]/.test(ch)) {
            let id = '';
            while (i < src.length && /[a-zA-Z0-9_]/.test(src[i])) id += src[i++];
            tokens.push({ type: 'id', val: id.toLowerCase() });
            continue;
          }
          if ('+-*/^(),'.includes(ch)) {
            tokens.push({ type: 'op', val: ch });
            i++;
            continue;
          }
          throw new Error('Unexpected character: ' + ch);
        }

        // Insert implicit multiplication: num/)/id followed by (/id (unless id is a function followed by '(')
        const funcs = new Set(['sin','cos','tan','asin','acos','atan','sinh','cosh','tanh','sqrt','cbrt','abs','ln','log','exp','floor','ceil','round','min','max','pow']);
        const out = [];
        for (let k = 0; k < tokens.length; k++) {
          const cur = tokens[k];
          out.push(cur);
          const nxt = tokens[k + 1];
          if (!nxt) continue;
          const curIsVal = cur.type === 'num' || (cur.type === 'op' && cur.val === ')') || (cur.type === 'id' && !funcs.has(cur.val));
          const nxtIsVal = nxt.type === 'num' || nxt.type === 'id' || (nxt.type === 'op' && nxt.val === '(');
          if (curIsVal && nxtIsVal) {
            out.push({ type: 'op', val: '*' });
          } else if (cur.type === 'id' && funcs.has(cur.val) && nxt.type === 'id') {
            out.push({ type: 'op', val: '*' });
          }
        }

        let pos = 0;
        const peek = () => out[pos];
        const next = () => out[pos++];

        function parseExpr() {
          let node = parseTerm();
          while (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
            const op = next().val;
            const right = parseTerm();
            const l = node, r = right;
            node = op === '+' ? (x, y) => l(x, y) + r(x, y) : (x, y) => l(x, y) - r(x, y);
          }
          return node;
        }

        function parseTerm() {
          let node = parseUnary();
          while (peek() && peek().type === 'op' && (peek().val === '*' || peek().val === '/')) {
            const op = next().val;
            const right = parseUnary();
            const l = node, r = right;
            node = op === '*' ? (x, y) => l(x, y) * r(x, y) : (x, y) => l(x, y) / r(x, y);
          }
          return node;
        }

        function parseUnary() {
          if (peek() && peek().type === 'op' && (peek().val === '+' || peek().val === '-')) {
            const op = next().val;
            const sub = parseUnary();
            return op === '-' ? (x, y) => -sub(x, y) : sub;
          }
          return parsePower();
        }

        function parsePower() {
          const base = parsePrimary();
          if (peek() && peek().type === 'op' && peek().val === '^') {
            next();
            const exp = parseUnary();
            return (x, y) => Math.pow(base(x, y), exp(x, y));
          }
          return base;
        }

        function parsePrimary() {
          const t = peek();
          if (!t) throw new Error('Unexpected end of expression');
          if (t.type === 'num') { next(); const v = t.val; return () => v; }
          if (t.type === 'op' && t.val === '(') {
            next();
            const inner = parseExpr();
            if (!peek() || peek().val !== ')') throw new Error('Missing )');
            next();
            return inner;
          }
          if (t.type === 'id') {
            next();
            const name = t.val;
            if (name === 'x') return (x) => x;
            if (name === 'y') return (_, y) => y;
            if (name === 'pi') return () => Math.PI;
            if (name === 'e') return () => Math.E;
            if (funcs.has(name)) {
              if (!peek() || peek().val !== '(') throw new Error(`Expected '(' after ${name}`);
              next();
              const args = [parseExpr()];
              while (peek() && peek().val === ',') {
                next();
                args.push(parseExpr());
              }
              if (!peek() || peek().val !== ')') throw new Error(`Missing ')' after ${name}`);
              next();
              const fnMap = {
                sin: Math.sin, cos: Math.cos, tan: Math.tan,
                asin: Math.asin, acos: Math.acos, atan: Math.atan,
                sinh: Math.sinh, cosh: Math.cosh, tanh: Math.tanh,
                sqrt: Math.sqrt, cbrt: Math.cbrt, abs: Math.abs,
                ln: Math.log, log: Math.log10, exp: Math.exp,
                floor: Math.floor, ceil: Math.ceil, round: Math.round,
                min: Math.min, max: Math.max, pow: Math.pow
              };
              const fn = fnMap[name];
              return (x, y) => fn(...args.map(a => a(x, y)));
            }
            throw new Error('Unknown symbol: ' + name);
          }
          throw new Error('Unexpected token');
        }

        const compiled = parseExpr();
        if (pos < out.length) throw new Error('Unexpected trailing syntax');
        return compiled;
      }

      function niceGridStep(span, targetTicks = 8) {
        const raw = span / Math.max(2, targetTicks);
        const pow = Math.pow(10, Math.floor(Math.log10(raw)));
        const norm = raw / pow;
        let mult = 1;
        if (norm >= 5) mult = 5;
        else if (norm >= 2) mult = 2;
        return mult * pow;
      }

      function formatTickNum(v) {
        if (Math.abs(v) < 1e-10) return '0';
        const rounded = Math.round(v * 1e6) / 1e6;
        return String(rounded);
      }

      function parseGraphPoints(raw) {
        const pts = [];
        const lines = (raw || '').split('\n');
        for (const line of lines) {
          const cleaned = line.replace(/[()]/g, '').trim();
          if (!cleaned) continue;
          const parts = cleaned.split(/[,;\t\s]+/).filter(Boolean);
          if (parts.length >= 2) {
            const x = parseFloat(parts[0]);
            const y = parseFloat(parts[1]);
            if (isFinite(x) && isFinite(y)) pts.push({ x, y });
          }
        }
        return pts;
      }

      function renderGraphToCanvas(canvas, cfg) {
        const W = canvas.width;
        const H = canvas.height;
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, W, H);

        const bg = cfg.bgMode || 'dark';
        const isLight = bg === 'light' || (bg === 'transparent' && state.theme === 'light');
        if (bg === 'dark') {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.32)';
          ctx.beginPath();
          ctx.roundRect(0, 0, W, H, 12);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();
        } else if (bg === 'light') {
          ctx.fillStyle = '#ffffff';
          ctx.strokeStyle = 'rgba(100, 116, 139, 0.35)';
          ctx.beginPath();
          ctx.roundRect(0, 0, W, H, 12);
          ctx.fill();
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        const xMin = parseFloat(cfg.xMin);
        const xMax = parseFloat(cfg.xMax);
        const yMin = parseFloat(cfg.yMin);
        const yMax = parseFloat(cfg.yMax);
        if (!isFinite(xMin) || !isFinite(xMax) || !isFinite(yMin) || !isFinite(yMax) || xMax <= xMin || yMax <= yMin) {
          return 'Domain and Range must have Min < Max';
        }

        const padL = Math.round(W * 0.085);
        const padR = Math.round(W * 0.045);
        const padT = Math.round(H * 0.06);
        const padB = Math.round(H * 0.09);
        const plotW = W - padL - padR;
        const plotH = H - padT - padB;

        const toPxX = (x) => padL + ((x - xMin) / (xMax - xMin)) * plotW;
        const toPxY = (y) => padT + ((yMax - y) / (yMax - yMin)) * plotH;

        const gridColor = isLight ? 'rgba(15, 23, 42, 0.1)' : 'rgba(148, 163, 184, 0.14)';
        const axisColor = isLight ? '#334155' : '#94a3b8';
        const textColor = isLight ? '#475569' : '#94a3b8';
        const fontPx = Math.max(10, Math.round(W * 0.026));

        // Grid & Tick labels
        const stepX = niceGridStep(xMax - xMin, 8);
        const stepY = niceGridStep(yMax - yMin, 6);
        if (cfg.showGrid !== false) {
          ctx.save();
          ctx.strokeStyle = gridColor;
          ctx.lineWidth = Math.max(1, W * 0.002);
          ctx.font = `${fontPx}px sans-serif`;
          ctx.fillStyle = textColor;

          const startX = Math.ceil(xMin / stepX) * stepX;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          for (let xv = startX; xv <= xMax + stepX * 1e-6; xv += stepX) {
            const px = toPxX(xv);
            ctx.beginPath();
            ctx.moveTo(px, padT);
            ctx.lineTo(px, padT + plotH);
            ctx.stroke();
            ctx.fillText(formatTickNum(xv), px, padT + plotH + 5);
          }

          const startY = Math.ceil(yMin / stepY) * stepY;
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          for (let yv = startY; yv <= yMax + stepY * 1e-6; yv += stepY) {
            const py = toPxY(yv);
            ctx.beginPath();
            ctx.moveTo(padL, py);
            ctx.lineTo(padL + plotW, py);
            ctx.stroke();
            ctx.fillText(formatTickNum(yv), padL - 6, py);
          }
          ctx.restore();
        }

        // X and Y Axes
        ctx.save();
        ctx.strokeStyle = axisColor;
        ctx.lineWidth = Math.max(1.5, W * 0.003);
        ctx.strokeRect(padL, padT, plotW, plotH);
        if (yMin <= 0 && yMax >= 0) {
          const ay = toPxY(0);
          ctx.beginPath();
          ctx.moveTo(padL, ay);
          ctx.lineTo(padL + plotW, ay);
          ctx.stroke();
        }
        if (xMin <= 0 && xMax >= 0) {
          const ax = toPxX(0);
          ctx.beginPath();
          ctx.moveTo(ax, padT);
          ctx.lineTo(ax, padT + plotH);
          ctx.stroke();
        }
        ctx.restore();

        // Clip curves to plot area
        ctx.save();
        ctx.beginPath();
        ctx.rect(padL, padT, plotW, plotH);
        ctx.clip();

        const baseColor = cfg.color || '#38bdf8';
        const palette = [baseColor, '#34d399', '#f59e0b', '#f472b6', '#a78bfa', '#ef4444'];
        const lw = Math.max(1, (parseFloat(cfg.thickness) || 2.5) * (W / 380));
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.lineWidth = lw;

        let errMsg = '';
        const exprLines = (cfg.expr || '').split('\n').map(l => l.trim()).filter(Boolean);

        exprLines.forEach((line, idx) => {
          const color = palette[idx % palette.length];
          ctx.strokeStyle = color;
          try {
            const eqIdx = line.indexOf('=');
            if (eqIdx === -1) {
              const fn = compileMathExpr(line);
              if (!fn) return;
              const samples = Math.max(240, Math.round(plotW * 1.2));
              ctx.beginPath();
              let started = false;
              let prevPy = null;
              for (let s = 0; s <= samples; s++) {
                const x = xMin + (s / samples) * (xMax - xMin);
                const y = fn(x, 0);
                if (!isFinite(y)) { started = false; prevPy = null; continue; }
                const px = toPxX(x);
                const py = toPxY(y);
                if (!started || (prevPy !== null && Math.abs(py - prevPy) > plotH * 0.75)) {
                  ctx.moveTo(px, py);
                  started = true;
                } else {
                  ctx.lineTo(px, py);
                }
                prevPy = py;
              }
              ctx.stroke();
            } else {
              const lhs = line.slice(0, eqIdx).trim();
              const rhs = line.slice(eqIdx + 1).trim();
              const lhsLow = lhs.toLowerCase();
              if ((lhsLow === 'y' || /^[a-z]\(x\)$/.test(lhsLow)) && !/\by\b/i.test(rhs)) {
                const fn = compileMathExpr(rhs);
                if (!fn) return;
                const samples = Math.max(240, Math.round(plotW * 1.2));
                ctx.beginPath();
                let started = false;
                let prevPy = null;
                for (let s = 0; s <= samples; s++) {
                  const x = xMin + (s / samples) * (xMax - xMin);
                  const y = fn(x, 0);
                  if (!isFinite(y)) { started = false; prevPy = null; continue; }
                  const px = toPxX(x);
                  const py = toPxY(y);
                  if (!started || (prevPy !== null && Math.abs(py - prevPy) > plotH * 0.75)) {
                    ctx.moveTo(px, py);
                    started = true;
                  } else {
                    ctx.lineTo(px, py);
                  }
                  prevPy = py;
                }
                ctx.stroke();
              } else if (lhsLow === 'x' && !/\bx\b/i.test(rhs)) {
                const fn = compileMathExpr(rhs);
                if (!fn) return;
                const samples = Math.max(200, Math.round(plotH * 1.2));
                ctx.beginPath();
                let started = false;
                let prevPx = null;
                for (let s = 0; s <= samples; s++) {
                  const y = yMin + (s / samples) * (yMax - yMin);
                  const x = fn(0, y);
                  if (!isFinite(x)) { started = false; prevPx = null; continue; }
                  const px = toPxX(x);
                  const py = toPxY(y);
                  if (!started || (prevPx !== null && Math.abs(px - prevPx) > plotW * 0.75)) {
                    ctx.moveTo(px, py);
                    started = true;
                  } else {
                    ctx.lineTo(px, py);
                  }
                  prevPx = px;
                }
                ctx.stroke();
              } else {
                // General implicit equation F(x, y) = lhs - rhs = 0 via Marching Squares
                const fL = compileMathExpr(lhs);
                const fR = compileMathExpr(rhs);
                if (!fL || !fR) return;
                const nx = 130, ny = 100;
                const grid = new Float64Array((nx + 1) * (ny + 1));
                for (let j = 0; j <= ny; j++) {
                  const y = yMin + (j / ny) * (yMax - yMin);
                  for (let i = 0; i <= nx; i++) {
                    const x = xMin + (i / nx) * (xMax - xMin);
                    grid[j * (nx + 1) + i] = fL(x, y) - fR(x, y);
                  }
                }
                const interp = (v1, v2, p1, p2) => {
                  const denom = v1 - v2;
                  if (Math.abs(denom) < 1e-12) return (p1 + p2) * 0.5;
                  return p1 + (v1 / denom) * (p2 - p1);
                };
                ctx.beginPath();
                for (let j = 0; j < ny; j++) {
                  const y0 = yMin + (j / ny) * (yMax - yMin);
                  const y1 = yMin + ((j + 1) / ny) * (yMax - yMin);
                  for (let i = 0; i < nx; i++) {
                    const x0 = xMin + (i / nx) * (xMax - xMin);
                    const x1 = xMin + ((i + 1) / nx) * (xMax - xMin);
                    const v00 = grid[j * (nx + 1) + i];
                    const v10 = grid[j * (nx + 1) + (i + 1)];
                    const v11 = grid[(j + 1) * (nx + 1) + (i + 1)];
                    const v01 = grid[(j + 1) * (nx + 1) + i];
                    if (!isFinite(v00) || !isFinite(v10) || !isFinite(v11) || !isFinite(v01)) continue;
                    const pts = [];
                    if ((v00 <= 0 && v10 > 0) || (v00 > 0 && v10 <= 0)) pts.push([toPxX(interp(v00, v10, x0, x1)), toPxY(y0)]);
                    if ((v10 <= 0 && v11 > 0) || (v10 > 0 && v11 <= 0)) pts.push([toPxX(x1), toPxY(interp(v10, v11, y0, y1))]);
                    if ((v11 <= 0 && v01 > 0) || (v11 > 0 && v01 <= 0)) pts.push([toPxX(interp(v01, v11, x0, x1)), toPxY(y1)]);
                    if ((v01 <= 0 && v00 > 0) || (v01 > 0 && v00 <= 0)) pts.push([toPxX(x0), toPxY(interp(v00, v01, y0, y1))]);
                    if (pts.length >= 2) {
                      ctx.moveTo(pts[0][0], pts[0][1]);
                      ctx.lineTo(pts[1][0], pts[1][1]);
                      if (pts.length === 4) {
                        ctx.moveTo(pts[2][0], pts[2][1]);
                        ctx.lineTo(pts[3][0], pts[3][1]);
                      }
                    }
                  }
                }
                ctx.stroke();
              }
            }
          } catch (err) {
            errMsg = err.message || 'Invalid equation';
          }
        });

        // Point Table plotting
        const ptsList = parseGraphPoints(cfg.points);
        if (ptsList.length > 0) {
          ctx.strokeStyle = baseColor;
          ctx.fillStyle = baseColor;
          if (cfg.connectPoints && ptsList.length >= 2) {
            ctx.beginPath();
            ptsList.forEach((pt, idx) => {
              const px = toPxX(pt.x), py = toPxY(pt.y);
              if (idx === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            });
            ctx.stroke();
          }
          const dotR = Math.max(3.5, lw * 1.65);
          for (const pt of ptsList) {
            ctx.beginPath();
            ctx.arc(toPxX(pt.x), toPxY(pt.y), dotR, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();
        return errMsg;
      }

      const graphView = { xMin: -10, xMax: 10, yMin: -8, yMax: 8 };

      function readGraphModalConfig() {
        return {
          expr: el.graphExprInput.value,
          points: el.graphPointsInput.value,
          connectPoints: el.graphConnectPoints.checked,
          xMin: graphView.xMin,
          xMax: graphView.xMax,
          yMin: graphView.yMin,
          yMax: graphView.yMax,
          thickness: parseFloat(el.graphThicknessInput.value) || 2.5,
          color: el.graphColorInput.value || '#38bdf8',
          bgMode: el.graphBgSelect.value || 'dark',
          showGrid: el.graphShowGrid.checked
        };
      }

      function updateGraphPreview() {
        const cfg = readGraphModalConfig();
        const err = renderGraphToCanvas(el.graphPreviewCanvas, cfg);
        el.graphErrorMsg.textContent = err || '';
      }

      function openGraphModal(pageIdx = state.activePageIndex, existingImg = null) {
        closePopovers();
        state.editingGraph = existingImg ? { pageIdx, imgObj: existingImg } : null;
        const gd = existingImg?.graphData || {
          expr: 'y = x^2 - 2',
          points: '',
          connectPoints: true,
          xMin: -10,
          xMax: 10,
          yMin: -8,
          yMax: 8,
          thickness: 2.5,
          color: '#38bdf8',
          bgMode: state.theme === 'light' ? 'light' : 'dark',
          showGrid: true
        };
        graphView.xMin = gd.xMin ?? -10;
        graphView.xMax = gd.xMax ?? 10;
        graphView.yMin = gd.yMin ?? -8;
        graphView.yMax = gd.yMax ?? 8;
        el.graphModalHeading.textContent = existingImg ? 'Edit Graph' : 'Insert Graph';
        el.btnSaveGraphModal.textContent = existingImg ? 'Update Graph' : 'Insert Graph';
        el.graphExprInput.value = gd.expr || '';
        el.graphPointsInput.value = gd.points || '';
        el.graphConnectPoints.checked = gd.connectPoints !== false;
        el.graphThicknessInput.value = gd.thickness ?? 2.5;
        el.graphThicknessVal.textContent = (gd.thickness ?? 2.5) + ' px';
        el.graphColorInput.value = gd.color || '#38bdf8';
        el.graphBgSelect.value = gd.bgMode || 'dark';
        el.graphShowGrid.checked = gd.showGrid !== false;
        el.graphModalBackdrop.classList.add('open');
        updateGraphPreview();
        setTimeout(() => el.graphExprInput.focus(), 30);
      }

      // Interactive Zoom, Pan, and Axis Aspect-Ratio Drag inside Preview Box
      function getPreviewPlotMetrics() {
        const W = el.graphPreviewCanvas.width;
        const H = el.graphPreviewCanvas.height;
        const padL = Math.round(W * 0.085);
        const padR = Math.round(W * 0.045);
        const padT = Math.round(H * 0.06);
        const padB = Math.round(H * 0.09);
        return { W, H, padL, padR, padT, padB, plotW: W - padL - padR, plotH: H - padT - padB };
      }

      function getPreviewCanvasPos(e) {
        const rect = el.graphPreviewCanvas.getBoundingClientRect();
        const sx = (e.clientX - rect.left) * (el.graphPreviewCanvas.width / rect.width);
        const sy = (e.clientY - rect.top) * (el.graphPreviewCanvas.height / rect.height);
        return { sx, sy };
      }

      function hitTestPreviewAxis(sx, sy) {
        const m = getPreviewPlotMetrics();
        const xSpan = graphView.xMax - graphView.xMin;
        const ySpan = graphView.yMax - graphView.yMin;
        const xAxisY = (graphView.yMin <= 0 && graphView.yMax >= 0)
          ? m.padT + ((graphView.yMax - 0) / ySpan) * m.plotH
          : m.padT + m.plotH;
        const yAxisX = (graphView.xMin <= 0 && graphView.xMax >= 0)
          ? m.padL + ((0 - graphView.xMin) / xSpan) * m.plotW
          : m.padL;
        if (Math.abs(sy - xAxisY) <= 10 && sx >= m.padL && sx <= m.padL + m.plotW) return 'x-axis';
        if (Math.abs(sx - yAxisX) <= 10 && sy >= m.padT && sy <= m.padT + m.plotH) return 'y-axis';
        return 'pan';
      }

      let previewDrag = null;
      el.graphPreviewCanvas.addEventListener('pointerdown', (e) => {
        el.graphPreviewCanvas.setPointerCapture(e.pointerId);
        const { sx, sy } = getPreviewCanvasPos(e);
        const mode = hitTestPreviewAxis(sx, sy);
        previewDrag = {
          id: e.pointerId,
          mode,
          startSx: sx,
          startSy: sy,
          orig: { ...graphView }
        };
        el.graphPreviewCanvas.style.cursor = mode === 'x-axis' ? 'ew-resize' : (mode === 'y-axis' ? 'ns-resize' : 'grabbing');
      });

      el.graphPreviewCanvas.addEventListener('pointermove', (e) => {
        const { sx, sy } = getPreviewCanvasPos(e);
        if (!previewDrag) {
          const hoverMode = hitTestPreviewAxis(sx, sy);
          el.graphPreviewCanvas.style.cursor = hoverMode === 'x-axis' ? 'ew-resize' : (hoverMode === 'y-axis' ? 'ns-resize' : 'grab');
          return;
        }
        if (previewDrag.id !== e.pointerId) return;
        const m = getPreviewPlotMetrics();
        const orig = previewDrag.orig;
        const origXSpan = orig.xMax - orig.xMin;
        const origYSpan = orig.yMax - orig.yMin;

        if (previewDrag.mode === 'pan') {
          const dxMath = -((sx - previewDrag.startSx) / m.plotW) * origXSpan;
          const dyMath = ((sy - previewDrag.startSy) / m.plotH) * origYSpan;
          graphView.xMin = orig.xMin + dxMath;
          graphView.xMax = orig.xMax + dxMath;
          graphView.yMin = orig.yMin + dyMath;
          graphView.yMax = orig.yMax + dyMath;
        } else if (previewDrag.mode === 'x-axis') {
          const pivotX = (orig.xMin <= 0 && orig.xMax >= 0) ? 0 : (orig.xMin + orig.xMax) / 2;
          const factor = Math.exp(-(sx - previewDrag.startSx) * 0.008);
          const clamped = Math.max(0.05, Math.min(20, factor));
          graphView.xMin = pivotX + (orig.xMin - pivotX) * clamped;
          graphView.xMax = pivotX + (orig.xMax - pivotX) * clamped;
        } else if (previewDrag.mode === 'y-axis') {
          const pivotY = (orig.yMin <= 0 && orig.yMax >= 0) ? 0 : (orig.yMin + orig.yMax) / 2;
          const factor = Math.exp((sy - previewDrag.startSy) * 0.008);
          const clamped = Math.max(0.05, Math.min(20, factor));
          graphView.yMin = pivotY + (orig.yMin - pivotY) * clamped;
          graphView.yMax = pivotY + (orig.yMax - pivotY) * clamped;
        }
        updateGraphPreview();
      });

      const endPreviewDrag = (e) => {
        if (!previewDrag || previewDrag.id !== e.pointerId) return;
        previewDrag = null;
        el.graphPreviewCanvas.style.cursor = 'grab';
      };
      el.graphPreviewCanvas.addEventListener('pointerup', endPreviewDrag);
      el.graphPreviewCanvas.addEventListener('pointercancel', endPreviewDrag);

      el.graphPreviewCanvas.addEventListener('wheel', (e) => {
        e.preventDefault();
        const { sx, sy } = getPreviewCanvasPos(e);
        const m = getPreviewPlotMetrics();
        const zoomFactor = e.deltaY > 0 ? 1.12 : 1 / 1.12;
        const xSpan = graphView.xMax - graphView.xMin;
        const ySpan = graphView.yMax - graphView.yMin;
        const tx = Math.max(0, Math.min(1, (sx - m.padL) / m.plotW));
        const ty = Math.max(0, Math.min(1, (sy - m.padT) / m.plotH));
        const mx = graphView.xMin + tx * xSpan;
        const my = graphView.yMax - ty * ySpan;
        const newXSpan = Math.max(0.05, Math.min(1e5, xSpan * zoomFactor));
        const newYSpan = Math.max(0.05, Math.min(1e5, ySpan * zoomFactor));
        graphView.xMin = mx - tx * newXSpan;
        graphView.xMax = graphView.xMin + newXSpan;
        graphView.yMax = my + ty * newYSpan;
        graphView.yMin = graphView.yMax - newYSpan;
        updateGraphPreview();
      }, { passive: false });

      el.btnGraphResetView.addEventListener('click', () => {
        graphView.xMin = -10;
        graphView.xMax = 10;
        graphView.yMin = -8;
        graphView.yMax = 8;
        updateGraphPreview();
      });

      function closeGraphModal() {
        el.graphModalBackdrop.classList.remove('open');
        state.editingGraph = null;
      }

      function saveGraphModal() {
        const cfg = readGraphModalConfig();
        const off = document.createElement('canvas');
        off.width = 960;
        off.height = 720;
        const err = renderGraphToCanvas(off, cfg);
        if (err) {
          el.graphErrorMsg.textContent = err;
          return;
        }
        const dataUrl = off.toDataURL('image/png');
        const note = getActiveNote();
        if (!note) return;

        if (state.editingGraph && state.editingGraph.imgObj) {
          const { pageIdx, imgObj } = state.editingGraph;
          pushUndoSnapshot();
          imgObj.src = dataUrl;
          imgObj.graphData = { ...cfg };
          imageCache.delete(dataUrl);
          getCachedImage(dataUrl);
          closeGraphModal();
          scheduleSave();
          renderSinglePage(pageIdx);
          return;
        }

        const pageIdx = Math.min(state.activePageIndex, note.pages.length - 1);
        const page = ensurePageLayers(note.pages[pageIdx]);
        const layer = getActiveLayer(page);
        if (!layer.images) layer.images = [];

        const targetW = 360;
        const targetH = 270;
        let x = 100, y = 100;
        if (note.mode === 'infinite') {
          const rect = el.infiniteContainer.getBoundingClientRect();
          x = (rect.width / 2 - state.panX) / state.zoom - targetW / 2;
          y = (rect.height / 2 - state.panY) / state.zoom - targetH / 2;
        } else {
          const cfgPage = note.pageConfig;
          x = ((page.w || cfgPage.w) - targetW) / 2;
          y = ((page.h || cfgPage.h) - targetH) / 2;
        }

        pushUndoSnapshot();
        const newImg = { id: uid('img'), src: dataUrl, x, y, w: targetW, h: targetH, graphData: { ...cfg } };
        layer.images.push(newImg);
        getCachedImage(dataUrl);
        state.tool = 'select';
        state.selection = { pageIdx, items: [{ kind: 'image', id: newImg.id }] };
        closeGraphModal();
        updateToolbarUI();
        updateSelectionBar();
        scheduleSave();
        renderActiveView();
      }

      el.toolGraph.addEventListener('click', () => openGraphModal(state.activePageIndex, null));
      el.btnCloseGraphModal.addEventListener('click', closeGraphModal);
      el.btnCancelGraphModal.addEventListener('click', closeGraphModal);
      el.btnSaveGraphModal.addEventListener('click', saveGraphModal);
      el.graphModalBackdrop.addEventListener('click', (e) => {
        if (e.target === el.graphModalBackdrop) closeGraphModal();
      });
      [
        el.graphExprInput, el.graphPointsInput, el.graphConnectPoints,
        el.graphThicknessInput, el.graphColorInput, el.graphBgSelect, el.graphShowGrid
      ].forEach(inp => {
        inp.addEventListener('input', () => {
          if (inp === el.graphThicknessInput) {
            el.graphThicknessVal.textContent = el.graphThicknessInput.value + ' px';
          }
          updateGraphPreview();
        });
        inp.addEventListener('change', updateGraphPreview);
      });

      function segIntersection(a, b, c, d) {
        const dx1 = b.x - a.x, dy1 = b.y - a.y;
        const dx2 = d.x - c.x, dy2 = d.y - c.y;
        const denom = dx1 * dy2 - dy1 * dx2;
        if (Math.abs(denom) < 1e-6) return null;
        const t = ((c.x - a.x) * dy2 - (c.y - a.y) * dx2) / denom;
        const u = ((c.x - a.x) * dy1 - (c.y - a.y) * dx1) / denom;
        if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
          return { x: a.x + t * dx1, y: a.y + t * dy1 };
        }
        return null;
      }

      function getStrokeBBox(st) {
        if (!st || !st.points || st.points.length === 0) return null;
        if (st._bbox) return st._bbox;
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (let i = 0; i < st.points.length; i++) {
          const p = st.points[i];
          if (p.x < minX) minX = p.x;
          if (p.y < minY) minY = p.y;
          if (p.x > maxX) maxX = p.x;
          if (p.y > maxY) maxY = p.y;
        }
        const pad = (st.width || 2) / 2;
        st._bbox = { x: minX - pad, y: minY - pad, w: (maxX - minX) + pad * 2, h: (maxY - minY) + pad * 2 };
        return st._bbox;
      }

      function computeStrokeArcData(pts) {
        const cum = [0];
        let total = 0;
        for (let i = 1; i < pts.length; i++) {
          total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
          cum.push(total);
        }
        return { cum, total };
      }

      function slicePolylineByArc(pts, cum, s0, s1) {
        const total = cum[cum.length - 1];
        s0 = Math.max(0, Math.min(total, s0));
        s1 = Math.max(0, Math.min(total, s1));
        if (s1 - s0 < 1) return [];
        const out = [];
        const interp = (s) => {
          for (let i = 0; i < pts.length - 1; i++) {
            const a = cum[i], b = cum[i + 1];
            if (s >= a && s <= b) {
              const t = b > a ? (s - a) / (b - a) : 0;
              return {
                x: pts[i].x + (pts[i + 1].x - pts[i].x) * t,
                y: pts[i].y + (pts[i + 1].y - pts[i].y) * t,
                p: (pts[i].p ?? 0.5) + ((pts[i + 1].p ?? 0.5) - (pts[i].p ?? 0.5)) * t
              };
            }
          }
          return { ...pts[pts.length - 1] };
        };
        out.push(interp(s0));
        for (let i = 1; i < pts.length - 1; i++) {
          if (cum[i] > s0 + 0.25 && cum[i] < s1 - 0.25) {
            out.push({ x: pts[i].x, y: pts[i].y, p: pts[i].p ?? 0.5 });
          }
        }
        out.push(interp(s1));
        return out;
      }

      function getClosedStrokePoints(st) {
        const p = st.points;
        if (!p || p.length === 0) return p;
        if (st.closed && p.length >= 3) {
          const first = p[0], last = p[p.length - 1];
          if (Math.hypot(first.x - last.x, first.y - last.y) > 0.5) {
            return p.concat([{ x: first.x, y: first.y, p: first.p ?? 0.5 }]);
          }
        }
        return p;
      }

      function findTrimTarget(page, activeLayer, pt, maxDist) {
        if (!activeLayer || !activeLayer.strokes || activeLayer.strokes.length === 0) return null;
        let best = null;
        let bestDist = maxDist;
        for (let si = activeLayer.strokes.length - 1; si >= 0; si--) {
          const st = activeLayer.strokes[si];
          if (st.locked || !st.points || st.points.length < 2) continue;
          const pts = getClosedStrokePoints(st);
          const bb = getStrokeBBox(st);
          if (bb && (pt.x < bb.x - maxDist || pt.x > bb.x + bb.w + maxDist || pt.y < bb.y - maxDist || pt.y > bb.y + bb.h + maxDist)) {
            continue;
          }
          let cum = 0;
          for (let i = 0; i < pts.length - 1; i++) {
            const a = pts[i], b = pts[i + 1];
            const dx = b.x - a.x, dy = b.y - a.y;
            const lenSq = dx * dx + dy * dy;
            const segLen = Math.sqrt(lenSq);
            const t = lenSq > 1e-8 ? Math.max(0, Math.min(1, ((pt.x - a.x) * dx + (pt.y - a.y) * dy) / lenSq)) : 0;
            const qx = a.x + t * dx, qy = a.y + t * dy;
            const d = Math.hypot(pt.x - qx, pt.y - qy);
            if (d <= bestDist) {
              bestDist = d;
              best = { stroke: st, strokeIdx: si, sClick: cum + t * segLen };
            }
            cum += segLen;
          }
        }
        if (!best) return null;

        const target = best.stroke;
        const pts = getClosedStrokePoints(target);
        const { cum, total } = computeStrokeArcData(pts);
        if (total < 1) return null;
        const isClosed = !!target.closed || (pts.length >= 4 && Math.hypot(pts[0].x - pts[pts.length - 1].x, pts[0].y - pts[pts.length - 1].y) < 4);
        const tbb = getStrokeBBox(target);

        const cuts = [];
        for (const layer of (page.layers || [])) {
          if (layer.visible === false) continue;
          for (const other of (layer.strokes || [])) {
            if (!other.points || other.points.length < 2) continue;
            const isSelf = (other === target);
            if (!isSelf && tbb) {
              const obb = getStrokeBBox(other);
              const bbPad = Math.max(6, (target.width || 2) + (other.width || 2));
              if (obb && (obb.x > tbb.x + tbb.w + bbPad || obb.x + obb.w < tbb.x - bbPad || obb.y > tbb.y + tbb.h + bbPad || obb.y + obb.h < tbb.y - bbPad)) {
                continue;
              }
            }
            const oPts = getClosedStrokePoints(other);
            // Allow T-junction endpoints that visually touch (within stroke width / small snap gap)
            const tolPx = Math.max(4.5, ((target.width || 2) + (other.width || 2)) * 0.85);
            for (let i = 0; i < pts.length - 1; i++) {
              const a = pts[i], b = pts[i + 1];
              const dx1 = b.x - a.x, dy1 = b.y - a.y;
              const segLen = cum[i + 1] - cum[i];
              if (segLen < 1e-4) continue;
              const minAx = Math.min(a.x, b.x) - tolPx, maxAx = Math.max(a.x, b.x) + tolPx;
              const minAy = Math.min(a.y, b.y) - tolPx, maxAy = Math.max(a.y, b.y) + tolPx;
              for (let j = 0; j < oPts.length - 1; j++) {
                if (isSelf && Math.abs(i - j) <= 1) continue;
                if (isSelf && isClosed && ((i === 0 && j === oPts.length - 2) || (j === 0 && i === pts.length - 2))) continue;
                const c = oPts[j], d = oPts[j + 1];
                if (Math.max(c.x, d.x) < minAx || Math.min(c.x, d.x) > maxAx || Math.max(c.y, d.y) < minAy || Math.min(c.y, d.y) > maxAy) {
                  continue;
                }
                const dx2 = d.x - c.x, dy2 = d.y - c.y;
                const oLen = Math.hypot(dx2, dy2);
                if (oLen < 1e-4) continue;
                const denom = dx1 * dy2 - dy1 * dx2;
                if (Math.abs(denom) < 1e-6) continue;
                const t = ((c.x - a.x) * dy2 - (c.y - a.y) * dx2) / denom;
                const u = ((c.x - a.x) * dy1 - (c.y - a.y) * dx1) / denom;
                const isFirstOSeg = (j === 0);
                const isLastOSeg = (j === oPts.length - 2);
                const uMin = isFirstOSeg ? -(tolPx / oLen) : -0.02;
                const uMax = isLastOSeg ? 1 + (tolPx / oLen) : 1.02;
                if (t >= -0.005 && t <= 1.005 && u >= uMin && u <= uMax) {
                  const tClamped = Math.max(0, Math.min(1, t));
                  cuts.push(cum[i] + tClamped * segLen);
                }
              }
            }
          }
        }

        cuts.sort((x, y) => x - y);
        const uniq = [];
        for (const s of cuts) {
          if (!isClosed && (s < 1.5 || s > total - 1.5)) continue;
          if (uniq.length === 0 || s - uniq[uniq.length - 1] > 1.5) uniq.push(s);
        }
        if (isClosed && uniq.length >= 2 && (total - uniq[uniq.length - 1] + uniq[0]) <= 1.5) {
          uniq.pop();
        }

        if (isClosed) {
          if (uniq.length < 2) {
            return { stroke: target, strokeIdx: best.strokeIdx, removeAll: true, previewPts: pts.map(p => ({ x: p.x, y: p.y })), pieces: [] };
          }
          let idx = -1;
          for (let k = 0; k < uniq.length - 1; k++) {
            if (best.sClick >= uniq[k] && best.sClick <= uniq[k + 1]) { idx = k; break; }
          }
          if (idx >= 0) {
            const c0 = uniq[idx], c1 = uniq[idx + 1];
            const previewPts = slicePolylineByArc(pts, cum, c0, c1);
            const tail = slicePolylineByArc(pts, cum, c1, total);
            const head = slicePolylineByArc(pts, cum, 0, c0);
            const joined = tail.length > 0 && head.length > 0 ? tail.concat(head.slice(1)) : (tail.length > 0 ? tail : head);
            return { stroke: target, strokeIdx: best.strokeIdx, removeAll: false, previewPts, pieces: joined.length >= 2 ? [joined] : [] };
          } else {
            const cLast = uniq[uniq.length - 1], cFirst = uniq[0];
            const pTail = slicePolylineByArc(pts, cum, cLast, total);
            const pHead = slicePolylineByArc(pts, cum, 0, cFirst);
            const previewPts = pTail.length > 0 && pHead.length > 0 ? pTail.concat(pHead.slice(1)) : (pTail.length > 0 ? pTail : pHead);
            const rem = slicePolylineByArc(pts, cum, cFirst, cLast);
            return { stroke: target, strokeIdx: best.strokeIdx, removeAll: false, previewPts, pieces: rem.length >= 2 ? [rem] : [] };
          }
        } else {
          let prev = 0, next = total;
          for (const s of uniq) {
            if (s <= best.sClick) prev = s;
            else if (s > best.sClick) { next = s; break; }
          }
          if (prev <= 1.5 && total - next <= 1.5) {
            return { stroke: target, strokeIdx: best.strokeIdx, removeAll: true, previewPts: pts.map(p => ({ x: p.x, y: p.y })), pieces: [] };
          }
          const previewPts = slicePolylineByArc(pts, cum, prev, next);
          const pieces = [];
          if (prev > 1.5) {
            const p1 = slicePolylineByArc(pts, cum, 0, prev);
            if (p1.length >= 2) pieces.push(p1);
          }
          if (total - next > 1.5) {
            const p2 = slicePolylineByArc(pts, cum, next, total);
            if (p2.length >= 2) pieces.push(p2);
          }
          return { stroke: target, strokeIdx: best.strokeIdx, removeAll: false, previewPts, pieces };
        }
      }

      function applyTrimAtPoint(page, activeLayer, pt, maxDist) {
        const res = findTrimTarget(page, activeLayer, pt, maxDist);
        if (!res) return false;
        const orig = res.stroke;
        const newStrokes = res.pieces.map(piecePts => ({
          ...orig,
          id: uid('st'),
          closed: false,
          points: piecePts,
          _bbox: null
        }));
        activeLayer.strokes.splice(res.strokeIdx, 1, ...newStrokes);
        geoSnapCache = null;
        return true;
      }



      function detectCircleFromStroke(st) {
        if (!st) return null;
        if (st.geoCenter && typeof st.geoRadius === 'number' && st.geoRadius > 2) {
          return { cx: st.geoCenter.x, cy: st.geoCenter.y, r: st.geoRadius };
        }
        const p = st.points;
        if (!p || p.length < 8 || st.sharp) return null;

        // 3-point circumcircle fit (works for both full circles and partial circular arcs)
        const isClosed = Math.hypot(p[0].x - p[p.length - 1].x, p[0].y - p[p.length - 1].y) < 12;
        const A = p[0];
        const B = isClosed ? p[Math.floor(p.length / 3)] : p[Math.floor(p.length / 2)];
        const C = isClosed ? p[Math.floor((2 * p.length) / 3)] : p[p.length - 1];
        const D = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
        if (Math.abs(D) < 1e-3) return null;

        const a2 = A.x * A.x + A.y * A.y;
        const b2 = B.x * B.x + B.y * B.y;
        const c2 = C.x * C.x + C.y * C.y;
        const cx = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / D;
        const cy = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / D;
        const r = Math.hypot(A.x - cx, A.y - cy);
        if (!isFinite(r) || r < 6 || r > 5000) return null;

        const tol = Math.max(4, r * 0.08);
        const step = Math.max(1, Math.floor(p.length / 24));
        for (let i = 0; i < p.length; i += step) {
          if (Math.abs(Math.hypot(p[i].x - cx, p[i].y - cy) - r) > tol) return null;
        }
        return { cx, cy, r };
      }

      function findCircleAtPoint(page, pt, tol) {
        if (!page) return null;
        ensurePageLayers(page);
        let best = null;
        let bestDiff = tol;
        for (const layer of page.layers) {
          if (layer.visible === false) continue;
          for (const st of (layer.strokes || [])) {
            const c = detectCircleFromStroke(st);
            if (!c) continue;
            const diff = Math.abs(Math.hypot(pt.x - c.cx, pt.y - c.cy) - c.r);
            if (diff <= bestDiff) {
              bestDiff = diff;
              best = c;
            }
          }
        }
        return best;
      }

      function getGeoSnapCandidates(page, excludeStrokeIds = null, excludeRuler = false, excludeCompass = false) {
        const pts = [];
        const segs = [];
        const arcs = [];
        if (!page) return { pts, segs, _page: page };
        ensurePageLayers(page);

        for (const layer of page.layers) {
          if (layer.visible === false) continue;
          for (const st of (layer.strokes || [])) {
            if (excludeStrokeIds && excludeStrokeIds.has(st.id)) continue;
            const p = st.points;
            if (!p || p.length === 0) continue;
            const sid = st.id;
            if (st.sharp) {
              for (let i = 0; i < p.length; i++) {
                pts.push({ x: p[i].x, y: p[i].y, kind: 'endpoint' });
                if (i < p.length - 1) segs.push({ a: p[i], b: p[i + 1], sid, si: i });
              }
              if (st.closed && p.length > 2) {
                segs.push({ a: p[p.length - 1], b: p[0], sid, si: p.length - 1 });
              }
            } else {
              pts.push({ x: p[0].x, y: p[0].y, kind: 'endpoint' });
              pts.push({ x: p[p.length - 1].x, y: p[p.length - 1].y, kind: 'endpoint' });
              const maxCurveSegs = st.geoCenter ? 128 : 72;
              const step = p.length > maxCurveSegs ? Math.ceil(p.length / maxCurveSegs) : 1;
              let idxSeg = 0;
              const isGeoCurve = !!st.geoCenter;
              for (let i = 0; i < p.length - 1; i += step) {
                segs.push({ a: p[i], b: p[Math.min(p.length - 1, i + step)], sid, si: idxSeg++, isGeoCurve });
              }
            }
            if (st.geoCenter) {
              pts.push({ x: st.geoCenter.x, y: st.geoCenter.y, kind: 'center', radius: st.geoRadius });
              if (typeof st.geoRadius === 'number' && st.geoRadius > 2 && p.length >= 2) {
                arcs.push({ sid, cx: st.geoCenter.x, cy: st.geoCenter.y, r: st.geoRadius, pts: p });
              }
            } else {
              const circle = detectCircleFromStroke(st);
              if (circle && circle.r <= 900) {
                const aStart = Math.atan2(p[0].y - circle.cy, p[0].x - circle.cx);
                const aMid = Math.atan2(p[Math.floor(p.length / 2)].y - circle.cy, p[Math.floor(p.length / 2)].x - circle.cx);
                const aEnd = Math.atan2(p[p.length - 1].y - circle.cy, p[p.length - 1].x - circle.cx);
                const isClosedArc = Math.hypot(p[0].x - p[p.length - 1].x, p[0].y - p[p.length - 1].y) < 12;
                let sweep = Math.abs(aMid - aStart);
                if (sweep > Math.PI) sweep = Math.PI * 2 - sweep;
                let sweep2 = Math.abs(aEnd - aMid);
                if (sweep2 > Math.PI) sweep2 = Math.PI * 2 - sweep2;
                if (isClosedArc || (sweep + sweep2) > 1.05) {
                  pts.push({ x: circle.cx, y: circle.cy, kind: 'center', radius: circle.r });
                }
              }
            }
          }
        }

        // Ruler endpoints & edge as snap targets
        const r = state.geoInstruments.ruler;
        if (r.active && !excludeRuler) {
          const rx2 = r.x + r.length * Math.cos(r.angle);
          const ry2 = r.y + r.length * Math.sin(r.angle);
          const rStart = { x: r.x, y: r.y, kind: 'endpoint' };
          const rEnd = { x: rx2, y: ry2, kind: 'endpoint' };
          pts.push(rStart, rEnd);
          segs.push({ a: rStart, b: rEnd, sid: '__ruler__', si: 0 });
        }

        // Compass pin as snap target
        const c = state.geoInstruments.compass;
        if (c.active && !excludeCompass) {
          pts.push({ x: c.cx, y: c.cy, kind: 'endpoint' });
        }

        // Compute segment intersections using sweep-and-prune (skipped when intersection snap is off)
        const sOptCur = state.snapOptions || { endpoint: true, intersection: true, center: true, stroke: true };
        if (sOptCur.intersection && (segs.length > 1 || arcs.length > 1)) {
          const tol = 2.5;
          const maxSegs = Math.min(segs.length, 2000);
          const boxed = new Array(maxSegs);
          for (let i = 0; i < maxSegs; i++) {
            const s = segs[i];
            const a = s.a, b = s.b;
            boxed[i] = {
              s,
              minX: (a.x < b.x ? a.x : b.x) - tol,
              maxX: (a.x > b.x ? a.x : b.x) + tol,
              minY: (a.y < b.y ? a.y : b.y) - tol,
              maxY: (a.y > b.y ? a.y : b.y) + tol
            };
          }
          boxed.sort((u, v) => u.minX - v.minX);
          for (let i = 0; i < maxSegs; i++) {
            const b1 = boxed[i];
            const s1 = b1.s;
            const a = s1.a, b = s1.b;
            const dx1 = b.x - a.x, dy1 = b.y - a.y;
            const len1 = Math.hypot(dx1, dy1);
            if (len1 < 1e-4) continue;
            const e1 = Math.min(0.25, tol / len1);
            for (let j = i + 1; j < maxSegs; j++) {
              const b2 = boxed[j];
              if (b2.minX > b1.maxX) break; // Sweep-and-prune early exit
              if (b2.maxY < b1.minY || b2.minY > b1.maxY) continue;
              const s2 = b2.s;
              if (s1.sid === s2.sid) {
                if (s1.isGeoCurve || Math.abs(s1.si - s2.si) <= 2) continue;
              }
              const c = s2.a, d = s2.b;
              const dx2 = d.x - c.x, dy2 = d.y - c.y;
              const denom = dx1 * dy2 - dy1 * dx2;
              if (Math.abs(denom) < 1e-6) continue;
              const len2 = Math.hypot(dx2, dy2);
              if (len2 < 1e-4) continue;
              const t = ((c.x - a.x) * dy2 - (c.y - a.y) * dx2) / denom;
              const u = ((c.x - a.x) * dy1 - (c.y - a.y) * dx1) / denom;
              const e2 = Math.min(0.25, tol / len2);
              if (t >= -e1 && t <= 1 + e1 && u >= -e2 && u <= 1 + e2) {
                const tc = t < 0 ? 0 : (t > 1 ? 1 : t);
                const ix = a.x + tc * dx1;
                const iy = a.y + tc * dy1;
                // Deduplicate nearly identical intersections from adjacent chord endpoints
                let dup = false;
                for (let k = pts.length - 1; k >= Math.max(0, pts.length - 8); k--) {
                  const pk = pts[k];
                  if (pk.kind === 'intersection' && Math.abs(pk.x - ix) < 0.75 && Math.abs(pk.y - iy) < 0.75) {
                    dup = true;
                    break;
                  }
                }
                if (!dup) pts.push({ x: ix, y: iy, kind: 'intersection' });
              }
            }
          }
          // Exact analytical circle/arc-to-segment intersections for compass arcs
          if (arcs.length > 0) {
            const onArcPts = (arc, ix, iy) => {
              const ap = arc.pts;
              const maxDist = Math.max(4, Math.min(18, arc.r * 0.14));
              const maxDistSq = maxDist * maxDist;
              for (let k = 0; k < ap.length - 1; k++) {
                if (distToSegmentSq(ix, iy, ap[k].x, ap[k].y, ap[k + 1].x, ap[k + 1].y) <= maxDistSq) return true;
              }
              return false;
            };
            for (const arc of arcs) {
              const rSq = arc.r * arc.r;
              for (let i = 0; i < segs.length; i++) {
                const s = segs[i];
                if (s.sid === arc.sid) continue;
                const a = s.a, b = s.b;
                const dx = b.x - a.x, dy = b.y - a.y;
                const fx = a.x - arc.cx, fy = a.y - arc.cy;
                const A = dx * dx + dy * dy;
                if (A < 1e-6) continue;
                const B = 2 * (fx * dx + fy * dy);
                const C = fx * fx + fy * fy - rSq;
                let disc = B * B - 4 * A * C;
                if (disc < -1e-4) continue;
                if (disc < 0) disc = 0;
                const sd = Math.sqrt(disc);
                const len = Math.sqrt(A);
                const eSeg = tol / len;
                const t1 = (-B - sd) / (2 * A);
                const t2 = (-B + sd) / (2 * A);
                for (const t of (sd < 1e-6 ? [t1] : [t1, t2])) {
                  if (t >= -eSeg && t <= 1 + eSeg) {
                    const tc = t < 0 ? 0 : (t > 1 ? 1 : t);
                    const ix = a.x + tc * dx;
                    const iy = a.y + tc * dy;
                    if (onArcPts(arc, ix, iy)) {
                      pts.push({ x: ix, y: iy, kind: 'intersection' });
                    }
                  }
                }
              }
            }
            // Exact analytical circle/arc-to-circle/arc intersections
            for (let i = 0; i < arcs.length; i++) {
              const a1 = arcs[i];
              for (let j = i + 1; j < arcs.length; j++) {
                const a2 = arcs[j];
                if (a1.sid === a2.sid) continue;
                const dx = a2.cx - a1.cx, dy = a2.cy - a1.cy;
                const d = Math.hypot(dx, dy);
                if (d < 1e-4 || d > a1.r + a2.r + tol || d < Math.abs(a1.r - a2.r) - tol) continue;
                const a = (a1.r * a1.r - a2.r * a2.r + d * d) / (2 * d);
                const hSq = a1.r * a1.r - a * a;
                const h = hSq > 0 ? Math.sqrt(hSq) : 0;
                const xm = a1.cx + (a * dx) / d;
                const ym = a1.cy + (a * dy) / d;
                const rx = (-dy * h) / d;
                const ry = (dx * h) / d;
                const candidates = h < 1e-4
                  ? [{ x: xm, y: ym }]
                  : [{ x: xm + rx, y: ym + ry }, { x: xm - rx, y: ym - ry }];
                for (const cp of candidates) {
                  if (onArcPts(a1, cp.x, cp.y) && onArcPts(a2, cp.x, cp.y)) {
                    pts.push({ x: cp.x, y: cp.y, kind: 'intersection' });
                  }
                }
              }
            }
          }
        }
        return { pts, segs, _page: page };
      }

      let geoSnapCache = null;

      function snapGeoPoint(pt, page, z) {
        const sOpt = state.snapOptions || { endpoint: true, intersection: true, center: true, stroke: true };
        if (!sOpt.endpoint && !sOpt.intersection && !sOpt.center && !sOpt.stroke) {
          state.geoSnapPoint = null;
          return pt;
        }
        if (!geoSnapCache || geoSnapCache._page !== page) {
          geoSnapCache = getGeoSnapCandidates(page);
        }
        const { pts, segs } = geoSnapCache;
        const tol = 14 / z;
        let bestIx = null;
        let bestIxDist = tol;
        let best = null;
        let bestDist = tol;
        for (const c of pts) {
          if (c.kind === 'endpoint' && !sOpt.endpoint) continue;
          if (c.kind === 'intersection' && !sOpt.intersection) continue;
          if (c.kind === 'center' && !sOpt.center) continue;
          const d = Math.hypot(pt.x - c.x, pt.y - c.y);
          if (c.kind === 'intersection') {
            if (d < bestIxDist) {
              bestIxDist = d;
              bestIx = c;
            }
          } else if (d < bestDist) {
            bestDist = d;
            best = c;
          }
        }
        const winner = bestIx || best;
        if (winner) {
          state.geoSnapPoint = winner;
          return { x: winner.x, y: winner.y, p: pt.p };
        }

        if (!sOpt.stroke) {
          state.geoSnapPoint = null;
          return pt;
        }

        // Snap to nearest point on any stroke segment when very near
        const strokeTol = 8 / z;
        let bestSegPt = null;
        let bestSegDist = strokeTol;
        for (let i = 0; i < segs.length; i++) {
          const a = segs[i].a, b = segs[i].b;
          const minX = Math.min(a.x, b.x) - strokeTol, maxX = Math.max(a.x, b.x) + strokeTol;
          if (pt.x < minX || pt.x > maxX) continue;
          const minY = Math.min(a.y, b.y) - strokeTol, maxY = Math.max(a.y, b.y) + strokeTol;
          if (pt.y < minY || pt.y > maxY) continue;
          const vx = b.x - a.x, vy = b.y - a.y;
          const len2 = vx * vx + vy * vy;
          let t = len2 > 1e-6 ? ((pt.x - a.x) * vx + (pt.y - a.y) * vy) / len2 : 0;
          if (t < 0) t = 0;
          else if (t > 1) t = 1;
          const px = a.x + t * vx, py = a.y + t * vy;
          const d = Math.hypot(pt.x - px, pt.y - py);
          if (d < bestSegDist) {
            bestSegDist = d;
            bestSegPt = { x: px, y: py, kind: 'stroke' };
          }
        }
        if (bestSegPt) {
          state.geoSnapPoint = bestSegPt;
          return { x: bestSegPt.x, y: bestSegPt.y, p: pt.p };
        }

        state.geoSnapPoint = null;
        return pt;
      }

      function snapPointToRuler(pt, z) {
        const r = state.geoInstruments.ruler;
        if (!r.active) return pt;
        const cos = Math.cos(r.angle), sin = Math.sin(r.angle);
        const vx = pt.x - r.x, vy = pt.y - r.y;
        const along = vx * cos + vy * sin;
        const perp = -vx * sin + vy * cos;
        if (along >= -16 && along <= r.length + 16) {
          if (Math.abs(perp) <= 18 / z) {
            return { x: r.x + along * cos, y: r.y + along * sin, p: pt.p };
          }
          if (Math.abs(perp - 48) <= 18 / z) {
            return { x: r.x + along * cos - 48 * sin, y: r.y + along * sin + 48 * cos, p: pt.p };
          }
        }
        return pt;
      }

      function getCompassApex(compass) {
        const px = compass.cx + compass.radius * Math.cos(compass.angle);
        const py = compass.cy + compass.radius * Math.sin(compass.angle);
        const midX = (compass.cx + px) / 2;
        const midY = (compass.cy + py) / 2;
        const nx = -(py - compass.cy) / (compass.radius || 1);
        const ny = (px - compass.cx) / (compass.radius || 1);
        const legH = Math.max(48, compass.radius * 0.78);
        const apexX = midX + nx * legH;
        const apexY = midY + ny * legH;
        const tBar = 0.54;
        const barX1 = apexX + (compass.cx - apexX) * tBar;
        const barY1 = apexY + (compass.cy - apexY) * tBar;
        const barX2 = apexX + (px - apexX) * tBar;
        const barY2 = apexY + (py - apexY) * tBar;
        const lockX = (barX1 + barX2) / 2;
        const lockY = (barY1 + barY2) / 2;
        return { px, py, apexX, apexY, barX1, barY1, barX2, barY2, lockX, lockY };
      }

      function drawGeometryInstruments(ctx, isInfinite) {
        const z = isInfinite ? state.zoom : 1;
        const { ruler, compass } = state.geoInstruments;

        // 1. Ruler (Centimeters with Millimeter Marks; 0°->360° CCW from bottom to top)
        if (ruler.active) {
          ctx.save();
          ctx.translate(ruler.x, ruler.y);
          ctx.rotate(ruler.angle);
          const h = 48;
          ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5 / z;
          ctx.fillRect(0, 0, ruler.length, h);
          ctx.strokeRect(0, 0, ruler.length, h);

          const totalMm = Math.floor(ruler.length / PX_PER_MM);
          ctx.beginPath();
          for (let mm = 0; mm <= totalMm; mm++) {
            const tx = mm * PX_PER_MM;
            const isCm = mm % 10 === 0;
            const isHalfCm = mm % 5 === 0;
            const th = isCm ? 15 : (isHalfCm ? 10 : 6);
            ctx.moveTo(tx, 0);
            ctx.lineTo(tx, th);
          }
          ctx.stroke();

          ctx.fillStyle = '#38bdf8';
          ctx.font = `600 ${Math.round(10 / z)}px sans-serif`;
          ctx.textAlign = 'center';
          for (let cm = 0; cm <= Math.floor(totalMm / 10); cm++) {
            const tx = cm * PX_PER_CM;
            if (tx <= ruler.length - 6) {
              ctx.fillText(String(cm), tx === 0 ? 6 : tx, 26);
            }
          }
          ctx.textAlign = 'left';
          const deg = getSignedRulerDeg(ruler.angle).toFixed(1);
          const lockBadge = ruler.lockedLength && ruler.lockedAngle ? ' · Locked'
            : ruler.lockedLength ? ' · Len Locked'
            : ruler.lockedAngle ? ' · Ang Locked' : '';
          ctx.fillText(`${deg}° · cm${lockBadge}`, 8, h - 7);

          // Single unified Resize & Rotate handle at top-right sharp corner
          const anyLocked = ruler.lockedLength || ruler.lockedAngle;
          ctx.fillStyle = anyLocked ? '#fef3c7' : '#ffffff';
          ctx.strokeStyle = anyLocked ? '#f59e0b' : '#38bdf8';
          ctx.lineWidth = 1.8 / z;
          ctx.beginPath();
          ctx.arc(ruler.length, 0, 7.5 / z, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = anyLocked ? '#d97706' : '#f59e0b';
          ctx.beginPath();
          ctx.arc(ruler.length, 0, 3 / z, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        // 2. Compass (Red pin = move/place, Blue tip = resize/rotate, Green top = drag to draw arc/circle, Crossbar = lock/unlock radius)
        if (compass.active) {
          ctx.save();
          const { px, py, apexX, apexY, barX1, barY1, barX2, barY2, lockX, lockY } = getCompassApex(compass);

          ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
          ctx.lineWidth = 1.2 / z;
          ctx.setLineDash([5 / z, 4 / z]);
          ctx.beginPath();
          ctx.arc(compass.cx, compass.cy, compass.radius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);

          // Compass legs
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 3 / z;
          ctx.beginPath();
          ctx.moveTo(compass.cx, compass.cy);
          ctx.lineTo(apexX, apexY);
          ctx.lineTo(px, py);
          ctx.stroke();

          // Crossbar strut between the two legs
          ctx.strokeStyle = compass.locked ? '#f59e0b' : '#94a3b8';
          ctx.lineWidth = 2.2 / z;
          ctx.beginPath();
          ctx.moveTo(barX1, barY1);
          ctx.lineTo(barX2, barY2);
          ctx.stroke();

          // Lock / Unlock circular toggle button on crossbar
          const lockR = 9.5 / z;
          ctx.fillStyle = compass.locked ? '#f59e0b' : '#1e293b';
          ctx.strokeStyle = compass.locked ? '#ffffff' : '#94a3b8';
          ctx.lineWidth = 1.6 / z;
          ctx.beginPath();
          ctx.arc(lockX, lockY, lockR, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Padlock icon inside toggle button
          ctx.save();
          ctx.translate(lockX, lockY);
          const s = 1 / z;
          ctx.strokeStyle = compass.locked ? '#0f172a' : '#e2e8f0';
          ctx.fillStyle = compass.locked ? '#0f172a' : '#e2e8f0';
          ctx.lineWidth = 1.4 * s;
          // Lock body
          ctx.beginPath();
          ctx.roundRect(-3.6 * s, -0.5 * s, 7.2 * s, 5.2 * s, 1.2 * s);
          ctx.fill();
          // Shackle (closed if locked, open/shifted if unlocked)
          ctx.beginPath();
          if (compass.locked) {
            ctx.arc(0, -0.5 * s, 2.3 * s, Math.PI, 0, false);
          } else {
            ctx.arc(1.2 * s, -1.8 * s, 2.3 * s, Math.PI, 0.15, false);
          }
          ctx.stroke();
          ctx.restore();

          // Green top (drag to resize radius, snaps to endpoints/intersections)
          ctx.fillStyle = '#22c55e';
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5 / z;
          ctx.beginPath();
          ctx.arc(apexX, apexY, 6.5 / z, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Red pin (drag to place center, snaps to endpoints/intersections)
          ctx.fillStyle = '#ef4444';
          ctx.beginPath();
          ctx.arc(compass.cx, compass.cy, 6.5 / z, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          // Blue pencil tip (click & drag to draw arc/circle)
          ctx.fillStyle = '#38bdf8';
          ctx.beginPath();
          ctx.arc(px, py, 7 / z, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();

          const rCm = (compass.radius / PX_PER_CM).toFixed(1);
          ctx.fillStyle = '#38bdf8';
          ctx.font = `700 ${Math.round(11 / z)}px sans-serif`;
          ctx.fillText(`r = ${rCm} cm`, compass.cx + 12 / z, compass.cy - 10 / z);
          ctx.restore();
        }

        // 3. Snap Indicator (Center / Endpoint / Intersection / Stroke)
        if (state.geoSnapPoint) {
          const sp = state.geoSnapPoint;
          ctx.save();
          const col = sp.kind === 'center' ? '#e879f9' : (sp.kind === 'intersection' ? '#f59e0b' : (sp.kind === 'stroke' ? '#38bdf8' : '#22c55e'));
          const fill = sp.kind === 'center' ? 'rgba(232, 121, 249, 0.22)' : (sp.kind === 'intersection' ? 'rgba(245, 158, 11, 0.25)' : (sp.kind === 'stroke' ? 'rgba(56, 189, 248, 0.22)' : 'rgba(34, 197, 94, 0.25)'));
          ctx.strokeStyle = col;
          ctx.fillStyle = fill;
          ctx.lineWidth = 2 / z;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 7 / z, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          if (sp.kind === 'center') {
            const cr = 5 / z;
            ctx.beginPath();
            ctx.moveTo(sp.x - cr, sp.y); ctx.lineTo(sp.x + cr, sp.y);
            ctx.moveTo(sp.x, sp.y - cr); ctx.lineTo(sp.x, sp.y + cr);
            ctx.stroke();
          }
          ctx.restore();
        }
      }


      // =====================================================================
      // 7D. CAD-STYLE DIMENSION TOOLS (LENGTH, RADIUS, ANGLE)
      // =====================================================================
      function setDimTool(toolName) {
        state.dimDraft = null;
        state.dimLengthDraft = null;
        state.dimRadiusDraft = null;
        state.dimAngleDraft = null;
        state.geoSnapPoint = null;
        state.tool = (state.tool === toolName) ? 'pen' : toolName;
        updateToolbarUI();
        renderActiveView();
        if (state.tool === 'dim-length') {
          showToast('Length: Click P1, Click P2, then Click to place dimension line');
        } else if (state.tool === 'dim-radius') {
          showToast('Radius: Click a circle (or Center), then Click to place');
        } else if (state.tool === 'dim-angle') {
          showToast('Angle: Click Vertex, Ray 1, Ray 2, then Click to place arc');
        }
      }

      el.toolDimLength.addEventListener('click', () => setDimTool('dim-length'));
      el.toolDimRadius.addEventListener('click', () => setDimTool('dim-radius'));
      el.toolDimAngle.addEventListener('click', () => setDimTool('dim-angle'));
      el.toolTrim.addEventListener('click', () => {
        state.tool = 'trim';
        state.trimPreview = null;
        state.selectedImageId = null;
        closePopovers();
        updateToolbarUI();
        renderActiveView();
      });
      el.btnGeoSnapSettings.addEventListener('click', (e) => {
        e.stopPropagation();
        const isOpen = el.snapPopover.classList.contains('open');
        closePopovers();
        if (!isOpen) {
          updateToolbarUI();
          positionPopover(el.snapPopover, el.btnGeoSnapSettings);
          el.snapPopover.classList.add('open');
        }
      });
      el.btnCloseSnapPopover.addEventListener('click', closePopovers);
      const saveSnapOptions = () => {
        geoSnapCache = null;
        state.geoSnapPoint = null;
        dbSetSetting('snapOptions', state.snapOptions);
        updateToolbarUI();
        renderActiveView();
      };
      el.chkSnapAll.addEventListener('change', () => {
        const val = el.chkSnapAll.checked;
        state.snapOptions.endpoint = val;
        state.snapOptions.intersection = val;
        state.snapOptions.center = val;
        state.snapOptions.stroke = val;
        saveSnapOptions();
      });
      [
        ['chkSnapEndpoint', 'endpoint'],
        ['chkSnapIntersection', 'intersection'],
        ['chkSnapCenter', 'center'],
        ['chkSnapStroke', 'stroke']
      ].forEach(([chkKey, optKey]) => {
        el[chkKey].addEventListener('change', () => {
          state.snapOptions[optKey] = el[chkKey].checked;
          saveSnapOptions();
        });
      });

      function moveDimBy(d, dx, dy) {
        if (d.kind === 'length') {
          d.x1 += dx; d.y1 += dy; d.x2 += dx; d.y2 += dy;
        } else if (d.kind === 'radius') {
          d.cx += dx; d.cy += dy; d.px += dx; d.py += dy;
          if (d.lx !== undefined) { d.lx += dx; d.ly += dy; }
        } else if (d.kind === 'angle') {
          d.vx += dx; d.vy += dy;
          d.p1x += dx; d.p1y += dy;
          d.p2x += dx; d.p2y += dy;
        }
      }

      function scaleDimFrom(d, orig, ax, ay, sx, sy, su) {
        if (d.kind === 'length') {
          d.x1 = ax + (orig.x1 - ax) * sx;
          d.y1 = ay + (orig.y1 - ay) * sy;
          d.x2 = ax + (orig.x2 - ax) * sx;
          d.y2 = ay + (orig.y2 - ay) * sy;
          d.offset = (orig.offset ?? 28) * su;
        } else if (d.kind === 'radius') {
          d.cx = ax + (orig.cx - ax) * sx;
          d.cy = ay + (orig.cy - ay) * sy;
          d.px = ax + (orig.px - ax) * sx;
          d.py = ay + (orig.py - ay) * sy;
          if (orig.lx !== undefined) {
            d.lx = ax + (orig.lx - ax) * sx;
            d.ly = ay + (orig.ly - ay) * sy;
          }
        } else if (d.kind === 'angle') {
          d.vx = ax + (orig.vx - ax) * sx;
          d.vy = ay + (orig.vy - ay) * sy;
          d.p1x = ax + (orig.p1x - ax) * sx;
          d.p1y = ay + (orig.p1y - ay) * sy;
          d.p2x = ax + (orig.p2x - ax) * sx;
          d.p2y = ay + (orig.p2y - ay) * sy;
          d.r = (orig.r ?? 44) * su;
        }
      }

      function getDimBBox(d) {
        if (d.kind === 'length') {
          const dx = d.x2 - d.x1, dy = d.y2 - d.y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const off = d.offset ?? 28;
          const ax = d.x1 + nx * off, ay = d.y1 + ny * off;
          const bx = d.x2 + nx * off, by = d.y2 + ny * off;
          return {
            x0: Math.min(d.x1, d.x2, ax, bx) - 16,
            y0: Math.min(d.y1, d.y2, ay, by) - 16,
            x1: Math.max(d.x1, d.x2, ax, bx) + 16,
            y1: Math.max(d.y1, d.y2, ay, by) + 16
          };
        }
        if (d.kind === 'radius') {
          const lx = d.lx !== undefined ? d.lx : d.px;
          const ly = d.ly !== undefined ? d.ly : d.py;
          return {
            x0: Math.min(d.cx, d.px, lx) - 18,
            y0: Math.min(d.cy, d.py, ly) - 18,
            x1: Math.max(d.cx, d.px, lx) + 18,
            y1: Math.max(d.cy, d.py, ly) + 18
          };
        }
        const r = d.r ?? 44;
        const a1 = Math.atan2(d.p1y - d.vy, d.p1x - d.vx);
        let a2 = Math.atan2(d.p2y - d.vy, d.p2x - d.vx);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (d.reflex) {
          diff = diff >= 0 ? diff - Math.PI * 2 : diff + Math.PI * 2;
        }
        const startAng = diff >= 0 ? a1 : a1 + diff;
        const sweep = Math.abs(diff);
        const angleInArc = (ang) => {
          let delta = (ang - startAng) % (Math.PI * 2);
          if (delta < 0) delta += Math.PI * 2;
          return delta <= sweep + 1e-6;
        };
        const midAng = a1 + diff / 2;
        const xs = [d.vx, d.p1x, d.p2x, d.vx + r * Math.cos(a1), d.vx + r * Math.cos(a1 + diff), d.vx + r * Math.cos(midAng)];
        const ys = [d.vy, d.p1y, d.p2y, d.vy + r * Math.sin(a1), d.vy + r * Math.sin(a1 + diff), d.vy + r * Math.sin(midAng)];
        for (const card of [0, Math.PI / 2, Math.PI, Math.PI * 1.5]) {
          if (angleInArc(card)) {
            xs.push(d.vx + r * Math.cos(card));
            ys.push(d.vy + r * Math.sin(card));
          }
        }
        return {
          x0: Math.min(...xs) - 18,
          y0: Math.min(...ys) - 14,
          x1: Math.max(...xs) + 18,
          y1: Math.max(...ys) + 14
        };
      }

      function hitTestDim(d, pt, tol) {
        if (d.kind === 'length') {
          const dx = d.x2 - d.x1, dy = d.y2 - d.y1;
          const len = Math.hypot(dx, dy) || 1;
          const nx = -dy / len, ny = dx / len;
          const off = d.offset ?? 28;
          const ax = d.x1 + nx * off, ay = d.y1 + ny * off;
          const bx = d.x2 + nx * off, by = d.y2 + ny * off;
          const tSq = tol * tol;
          return distToSegmentSq(pt.x, pt.y, ax, ay, bx, by) <= tSq ||
                 distToSegmentSq(pt.x, pt.y, d.x1, d.y1, ax, ay) <= tSq ||
                 distToSegmentSq(pt.x, pt.y, d.x2, d.y2, bx, by) <= tSq;
        }
        if (d.kind === 'radius') {
          const lx = d.lx !== undefined ? d.lx : d.px;
          const ly = d.ly !== undefined ? d.ly : d.py;
          return distToSegmentSq(pt.x, pt.y, d.cx, d.cy, lx, ly) <= tol * tol;
        }
        const tSq = tol * tol;
        if (distToSegmentSq(pt.x, pt.y, d.vx, d.vy, d.p1x, d.p1y) <= tSq) return true;
        if (distToSegmentSq(pt.x, pt.y, d.vx, d.vy, d.p2x, d.p2y) <= tSq) return true;
        const r = d.r ?? 44;
        const dist = Math.hypot(pt.x - d.vx, pt.y - d.vy);
        if (Math.abs(dist - r) > tol) return false;
        const a1 = Math.atan2(d.p1y - d.vy, d.p1x - d.vx);
        let a2 = Math.atan2(d.p2y - d.vy, d.p2x - d.vx);
        let diff = a2 - a1;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        if (d.reflex) {
          diff = diff >= 0 ? diff - Math.PI * 2 : diff + Math.PI * 2;
        }
        const startAng = diff >= 0 ? a1 : a1 + diff;
        const sweep = Math.abs(diff);
        let rel = (Math.atan2(pt.y - d.vy, pt.x - d.vx) - startAng) % (Math.PI * 2);
        if (rel < 0) rel += Math.PI * 2;
        const angTol = r > 1 ? Math.min(0.4, tol / r) : 0.4;
        return rel <= sweep + angTol || rel >= Math.PI * 2 - angTol;
      }

      function drawCadArrowhead(ctx, x, y, angle, size, color) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-size, size * 0.36);
        ctx.lineTo(-size * 0.78, 0);
        ctx.lineTo(-size, -size * 0.36);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      function drawDimPillLabel(ctx, text, x, y, color, fontSize, z) {
        ctx.save();
        ctx.font = `600 ${fontSize}px ui-monospace, SFMono-Regular, Menlo, sans-serif`;
        const metrics = ctx.measureText(text);
        const padX = 5;
        const padY = 2.5;
        const w = metrics.width + padX * 2;
        const h = fontSize + padY * 2;
        ctx.fillStyle = state.theme === 'light' ? 'rgba(248, 250, 252, 0.9)' : 'rgba(13, 16, 22, 0.88)';
        ctx.strokeStyle = color;
        ctx.lineWidth = 1 / z;
        ctx.beginPath();
        ctx.roundRect(x - w / 2, y - h / 2, w, h, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = color;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y + 0.5);
        ctx.restore();
      }

      function drawDimObject(ctx, d, z = 1) {
        const color = d.color || '#38bdf8';
        const fontSize = d.fontSize || 12;
        const arrowSz = Math.max(7, 9 / z);

        ctx.save();
        ctx.strokeStyle = color;
        ctx.fillStyle = color;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        if (d.kind === 'length') {
          const dx = d.x2 - d.x1, dy = d.y2 - d.y1;
          const len = Math.hypot(dx, dy);
          if (len < 2) { ctx.restore(); return; }
          const ux = dx / len, uy = dy / len;
          const nx = -uy, ny = ux;
          const off = d.offset ?? 28;
          const sign = off >= 0 ? 1 : -1;
          const gap = 3 * sign;
          const over = 5 * sign;

          const ax = d.x1 + nx * off, ay = d.y1 + ny * off;
          const bx = d.x2 + nx * off, by = d.y2 + ny * off;

          // Extension lines
          ctx.lineWidth = 1 / z;
          ctx.globalAlpha = 0.72;
          ctx.beginPath();
          ctx.moveTo(d.x1 + nx * gap, d.y1 + ny * gap);
          ctx.lineTo(ax + nx * over, ay + ny * over);
          ctx.moveTo(d.x2 + nx * gap, d.y2 + ny * gap);
          ctx.lineTo(bx + nx * over, by + ny * over);
          ctx.stroke();

          // Dimension line & arrowheads
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1.5 / z;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(bx, by);
          ctx.stroke();

          const ang = Math.atan2(dy, dx);
          drawCadArrowhead(ctx, ax, ay, ang + Math.PI, arrowSz, color);
          drawCadArrowhead(ctx, bx, by, ang, arrowSz, color);

          const cm = (len / PX_PER_CM).toFixed(2);
          drawDimPillLabel(ctx, `${cm} cm`, (ax + bx) / 2, (ay + by) / 2, color, fontSize, z);
        } else if (d.kind === 'radius') {
          const dx = d.px - d.cx, dy = d.py - d.cy;
          const r = Math.hypot(dx, dy);
          const crossR = 5 / z;

          // Center crosshair
          ctx.lineWidth = 1.2 / z;
          ctx.beginPath();
          ctx.moveTo(d.cx - crossR, d.cy); ctx.lineTo(d.cx + crossR, d.cy);
          ctx.moveTo(d.cx, d.cy - crossR); ctx.lineTo(d.cx, d.cy + crossR);
          ctx.stroke();

          if (r >= 2) {
            const lx = d.lx !== undefined ? d.lx : d.px;
            const ly = d.ly !== undefined ? d.ly : d.py;
            const lDist = Math.hypot(lx - d.cx, ly - d.cy);
            const isOutside = d.lx !== undefined && lDist > r + 4;

            ctx.lineWidth = 1.5 / z;
            ctx.beginPath();
            if (isOutside) {
              ctx.moveTo(d.px, d.py);
              ctx.lineTo(lx, ly);
            } else {
              ctx.moveTo(d.cx, d.cy);
              ctx.lineTo(d.px, d.py);
            }
            ctx.stroke();

            const ang = Math.atan2(dy, dx);
            if (isOutside) {
              drawCadArrowhead(ctx, d.px, d.py, ang + Math.PI, arrowSz, color);
            } else {
              drawCadArrowhead(ctx, d.px, d.py, ang, arrowSz, color);
            }
            const rCm = (r / PX_PER_CM).toFixed(2);
            const labelX = isOutside ? lx : (d.cx + d.px) / 2;
            const labelY = isOutside ? ly : (d.cy + d.py) / 2;
            drawDimPillLabel(ctx, `R ${rCm} cm`, labelX, labelY, color, fontSize, z);
          }
        } else if (d.kind === 'angle') {
          const r = d.r ?? 44;
          const a1 = Math.atan2(d.p1y - d.vy, d.p1x - d.vx);
          let a2 = Math.atan2(d.p2y - d.vy, d.p2x - d.vx);
          let diff = a2 - a1;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          if (d.reflex) {
            diff = diff >= 0 ? diff - Math.PI * 2 : diff + Math.PI * 2;
          }
          const ccw = diff < 0;

          // Extension rays
          ctx.lineWidth = 1 / z;
          ctx.globalAlpha = 0.72;
          ctx.setLineDash([4 / z, 3 / z]);
          ctx.beginPath();
          ctx.moveTo(d.vx, d.vy);
          ctx.lineTo(d.p1x, d.p1y);
          ctx.moveTo(d.vx, d.vy);
          ctx.lineTo(d.p2x, d.p2y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Angle arc
          ctx.globalAlpha = 1;
          ctx.lineWidth = 1.5 / z;
          ctx.beginPath();
          ctx.arc(d.vx, d.vy, r, a1, a1 + diff, ccw);
          ctx.stroke();

          // Arrowheads tangent to arc
          const pArc1x = d.vx + r * Math.cos(a1), pArc1y = d.vy + r * Math.sin(a1);
          const pArc2x = d.vx + r * Math.cos(a1 + diff), pArc2y = d.vy + r * Math.sin(a1 + diff);
          const tan1 = a1 + (ccw ? Math.PI / 2 : -Math.PI / 2);
          const tan2 = (a1 + diff) + (ccw ? -Math.PI / 2 : Math.PI / 2);
          drawCadArrowhead(ctx, pArc1x, pArc1y, tan1, arrowSz, color);
          drawCadArrowhead(ctx, pArc2x, pArc2y, tan2, arrowSz, color);

          const midAng = a1 + diff / 2;
          const deg = Math.abs((diff * 180) / Math.PI).toFixed(1);
          drawDimPillLabel(ctx, `${deg}°`, d.vx + r * Math.cos(midAng), d.vy + r * Math.sin(midAng), color, fontSize, z);
        }
        ctx.restore();
      }

      function hitTestGeoInstruments(pt, z) {
        const { ruler, compass } = state.geoInstruments;
        const hitR = 14 / z;

        if (compass.active) {
          const { px, py, apexX, apexY, lockX, lockY } = getCompassApex(compass);
          if (Math.hypot(pt.x - lockX, pt.y - lockY) <= hitR) return { type: 'geo-compass-lock-toggle' };
          if (Math.hypot(pt.x - px, pt.y - py) <= hitR) return { type: 'geo-compass-resize' };
          if (Math.hypot(pt.x - apexX, pt.y - apexY) <= hitR) return { type: 'geo-compass-sweep' };
          if (Math.hypot(pt.x - compass.cx, pt.y - compass.cy) <= hitR) return { type: 'geo-compass-center' };
        }

        if (ruler.active) {
          const lx = pt.x - ruler.x, ly = pt.y - ruler.y;
          const cos = Math.cos(-ruler.angle), sin = Math.sin(-ruler.angle);
          const rx = lx * cos - ly * sin;
          const ry = lx * sin + ly * cos;
          if (Math.hypot(rx - ruler.length, ry) <= hitR) return { type: 'geo-ruler-transform' };
          if (rx >= 0 && rx <= ruler.length && ry >= 0 && ry <= 48) return { type: 'geo-ruler-move' };
        }

        return null;
      }

      let selRenderRaf = null;
      let selLatexTimer = null;
      function scheduleSelPageRender(pageIdx) {
        if (selRenderRaf) return;
        selRenderRaf = requestAnimationFrame(() => {
          selRenderRaf = null;
          renderSinglePage(pageIdx);
        });
      }

      el.selColorInput.addEventListener('input', () => {
        const note = getActiveNote();
        const pageIdx = state.selection?.pageIdx;
        const page = note?.pages[pageIdx];
        if (!page || getSelectionLockState(page).allLocked) return;
        const color = el.selColorInput.value;
        const rawObjs = getSelectedObjects(page);
        const objs = {
          strokes: (rawObjs.strokes || []).filter(o => !o.locked),
          fills: (rawObjs.fills || []).filter(o => !o.locked),
          texts: (rawObjs.texts || []).filter(o => !o.locked),
          dims: (rawObjs.dims || []).filter(o => !o.locked),
          equations: (rawObjs.equations || []).filter(o => !o.locked)
        };
        objs.strokes.forEach(s => { s.color = color; });
        objs.fills.forEach(fl => { fl.color = color; });
        objs.texts.forEach(t => { t.color = color; });
        (objs.dims || []).forEach(d => { d.color = color; });
        if (objs.equations.length > 0) {
          clearTimeout(selLatexTimer);
          selLatexTimer = setTimeout(() => {
            objs.equations.forEach(eq => {
              eq.color = color;
              const rendered = latexToSvgDataUrl(eq.latex, color, eq.fontSize || 26);
              eq.svgDataUrl = rendered.dataUrl;
              getCachedImage(rendered.dataUrl);
            });
            renderSinglePage(pageIdx);
          }, 90);
        }
        scheduleSelPageRender(pageIdx);
      });
      el.selColorInput.addEventListener('change', () => {
        const note = getActiveNote();
        const pageIdx = state.selection?.pageIdx;
        const page = note?.pages[pageIdx];
        if (!page || getSelectionLockState(page).allLocked) return;
        const color = el.selColorInput.value;
        const rawObjs = getSelectedObjects(page);
        const objs = {
          equations: (rawObjs.equations || []).filter(o => !o.locked)
        };
        objs.equations.forEach(eq => {
          eq.color = color;
          const rendered = latexToSvgDataUrl(eq.latex, color, eq.fontSize || 26);
          eq.svgDataUrl = rendered.dataUrl;
          getCachedImage(rendered.dataUrl);
        });
        scheduleSave();
        renderSinglePage(pageIdx);
      });

      el.selSizeInput.addEventListener('input', () => {
        const note = getActiveNote();
        const pageIdx = state.selection?.pageIdx;
        const page = note?.pages[pageIdx];
        if (!page || getSelectionLockState(page).allLocked) return;
        const val = Math.max(1, Math.min(120, parseFloat(el.selSizeInput.value) || 4));
        const rawObjs = getSelectedObjects(page);
        const objs = {
          strokes: (rawObjs.strokes || []).filter(o => !o.locked),
          texts: (rawObjs.texts || []).filter(o => !o.locked),
          dims: (rawObjs.dims || []).filter(o => !o.locked),
          equations: (rawObjs.equations || []).filter(o => !o.locked)
        };
        objs.strokes.forEach(s => { s.width = val; s._bbox = null; });
        objs.texts.forEach(t => { t.fontSize = Math.max(8, val); });
        (objs.dims || []).forEach(d => { d.fontSize = Math.max(8, Math.min(36, val)); });
        objs.equations.forEach(eq => {
          const oldSize = eq.fontSize || 26;
          const ratio = Math.max(8, val) / oldSize;
          eq.fontSize = Math.max(8, val);
          eq.w = Math.max(16, eq.w * ratio);
          eq.h = Math.max(12, eq.h * ratio);
        });
        scheduleSave();
        scheduleSelPageRender(pageIdx);
      });

      el.selFontSelect.addEventListener('change', () => {
        const note = getActiveNote();
        const page = note?.pages[state.selection?.pageIdx];
        if (!page || getSelectionLockState(page).allLocked) return;
        const objs = getSelectedObjects(page);
        pushUndoSnapshot();
        objs.texts.filter(t => !t.locked).forEach(t => { t.fontFamily = el.selFontSelect.value; });
        scheduleSave();
        renderActiveView();
      });

      el.selOpacityInput.addEventListener('input', () => {
        const note = getActiveNote();
        const pageIdx = state.selection?.pageIdx;
        const page = note?.pages[pageIdx];
        if (!page || getSelectionLockState(page).allLocked) return;
        const pct = parseInt(el.selOpacityInput.value, 10) || 45;
        el.selOpacityVal.textContent = pct + '%';
        getSelectedObjects(page).fills.filter(fl => !fl.locked).forEach(fl => { fl.opacity = pct / 100; });
        scheduleSelPageRender(pageIdx);
      });
      el.selOpacityInput.addEventListener('change', () => scheduleSave());
      el.toolPan.addEventListener('click', () => {
        state.tool = 'pan';
        state.selectedImageId = null;
        state.selectedItem = null;
        closePopovers();
        updateToolbarUI();
        renderActiveView();
      });
      el.toolText.addEventListener('click', () => {
        state.tool = 'text';
        state.selectedImageId = null;
        state.selectedItem = null;
        closePopovers();
        updateToolbarUI();
        renderActiveView();
        showToast('Click anywhere on the canvas to add a textbox');
      });
      el.toolLatex.addEventListener('click', () => {
        state.tool = 'latex';
        state.selectedImageId = null;
        state.selectedItem = null;
        closePopovers();
        updateToolbarUI();
        renderActiveView();
        showToast('Click anywhere on the canvas to insert a LaTeX equation');
      });
      el.btnTheme.addEventListener('click', () => {
        if (el.themePopover.classList.contains('open')) {
          closePopovers();
        } else {
          closePopovers();
          renderThemeList();
          const rect = el.btnTheme.getBoundingClientRect();
          el.themePopover.style.left = Math.min(window.innerWidth - 242, Math.max(12, rect.right - 230)) + 'px';
          el.themePopover.style.top = (rect.bottom + 8) + 'px';
          el.themePopover.classList.add('open');
        }
      });
      el.btnCloseThemePopover.addEventListener('click', closePopovers);

      el.btnPressure.addEventListener('click', () => {
        state.pressureEnabled = !state.pressureEnabled;
        dbSetSetting('pressureEnabled', state.pressureEnabled);
        updateToolbarUI();
        showToast(state.pressureEnabled ? 'Stylus pressure sensitivity enabled' : 'Constant stroke width (pressure off)');
      });
      function getInfinitePageGridSpec() {
        const key = state.infinitePagePreset || 'A4';
        if (key === 'CUSTOM') {
          const w = Math.max(200, Math.min(4000, Math.round(state.infinitePageCustomW || 794)));
          const h = Math.max(200, Math.min(4000, Math.round(state.infinitePageCustomH || 1123)));
          return { key: 'CUSTOM', label: 'Custom', w, h, pdfW: w * 0.75, pdfH: h * 0.75 };
        }
        const preset = PAGE_PRESETS[key] || PAGE_PRESETS.A4;
        return { key, label: preset.label, w: preset.w, h: preset.h, pdfW: preset.pdfW, pdfH: preset.pdfH };
      }

      function syncInfGridPopoverUI() {
        if (!el.infGridPopover) return;
        const spec = getInfinitePageGridSpec();
        if (el.btnToggleInfGridLines) {
          el.btnToggleInfGridLines.textContent = state.showInfinitePageBorders ? 'On' : 'Off';
          el.btnToggleInfGridLines.classList.toggle('btn-primary', !!state.showInfinitePageBorders);
          el.btnToggleInfGridLines.classList.toggle('btn-surface', !state.showInfinitePageBorders);
        }
        if (el.infGridSizeList) {
          el.infGridSizeList.querySelectorAll('.inf-size-btn').forEach(btn => {
            const active = btn.dataset.preset === spec.key;
            btn.classList.toggle('btn-primary', active);
            btn.classList.toggle('btn-surface', !active);
          });
        }
        if (el.infGridCustomRow) {
          el.infGridCustomRow.style.display = spec.key === 'CUSTOM' ? 'flex' : 'none';
        }
        if (el.infGridCustomW && document.activeElement !== el.infGridCustomW) {
          el.infGridCustomW.value = state.infinitePageCustomW || 794;
        }
        if (el.infGridCustomH && document.activeElement !== el.infGridCustomH) {
          el.infGridCustomH.value = state.infinitePageCustomH || 1123;
        }
        if (el.infGridDimHint) {
          el.infGridDimHint.textContent = `${spec.label} • ${spec.w} × ${spec.h} px`;
        }
      }

      if (el.btnInfinitePageBorders) {
        el.btnInfinitePageBorders.addEventListener('click', () => {
          if (el.infGridPopover.classList.contains('open')) {
            closePopovers();
          } else {
            closePopovers();
            syncInfGridPopoverUI();
            const rect = el.btnInfinitePageBorders.getBoundingClientRect();
            el.infGridPopover.style.left = Math.min(window.innerWidth - 260, Math.max(12, rect.right - 248)) + 'px';
            el.infGridPopover.style.top = (rect.bottom + 8) + 'px';
            el.infGridPopover.classList.add('open');
          }
        });
      }
      if (el.btnCloseInfGridPopover) el.btnCloseInfGridPopover.addEventListener('click', closePopovers);
      if (el.btnToggleInfGridLines) {
        el.btnToggleInfGridLines.addEventListener('click', () => {
          state.showInfinitePageBorders = !state.showInfinitePageBorders;
          dbSetSetting('showInfinitePageBorders', state.showInfinitePageBorders);
          syncInfGridPopoverUI();
          updateToolbarUI();
          renderActiveView();
          const spec = getInfinitePageGridSpec();
          showToast(state.showInfinitePageBorders ? `Page borders ON (${spec.label})` : 'Page borders OFF');
        });
      }
      if (el.infGridSizeList) {
        el.infGridSizeList.querySelectorAll('.inf-size-btn').forEach(btn => {
          btn.addEventListener('click', () => {
            const presetKey = btn.dataset.preset || 'A4';
            state.infinitePagePreset = presetKey;
            dbSetSetting('infinitePagePreset', presetKey);
            if (!state.showInfinitePageBorders) {
              state.showInfinitePageBorders = true;
              dbSetSetting('showInfinitePageBorders', true);
            }
            syncInfGridPopoverUI();
            updateToolbarUI();
            renderActiveView();
          });
        });
      }
      const applyCustomInfGrid = () => {
        const w = Math.max(200, Math.min(4000, parseInt(el.infGridCustomW.value, 10) || 794));
        const h = Math.max(200, Math.min(4000, parseInt(el.infGridCustomH.value, 10) || 1123));
        state.infinitePageCustomW = w;
        state.infinitePageCustomH = h;
        dbSetSetting('infinitePageCustomW', w);
        dbSetSetting('infinitePageCustomH', h);
        syncInfGridPopoverUI();
        renderActiveView();
      };
      if (el.infGridCustomW) el.infGridCustomW.addEventListener('change', applyCustomInfGrid);
      if (el.infGridCustomH) el.infGridCustomH.addEventListener('change', applyCustomInfGrid);
      el.btnPenOnly.addEventListener('click', () => {
        state.penOnly = !state.penOnly;
        dbSetSetting('penOnly', state.penOnly);
        updateToolbarUI();
        showToast(state.penOnly ? 'Stylus Only mode enabled (touch ignored)' : 'Touch & Stylus drawing enabled');
      });
      el.btnUndo.addEventListener('click', undo);
      el.btnRedo.addEventListener('click', redo);

      // =====================================================================
      // 8. NOTES LIST & NOTE MANAGEMENT
      // =====================================================================
      function formatTime(ts) {
        const d = new Date(ts);
        return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }) +
          ' ' + d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
      }

      // =====================================================================
      // 8A. LOCAL PC FOLDER WORKSPACE (FILE SYSTEM ACCESS API)
      // =====================================================================
      function sanitizeFileName(name) {
        const cleaned = (name || 'Untitled').replace(/[<>:"/\\|?*\x00-\x1f]/g, '_').trim();
        return cleaned || 'Untitled';
      }

      async function readDirectoryTree(dirHandle, path = '', parentHandle = null) {
        const node = {
          name: dirHandle.name,
          kind: 'directory',
          path,
          handle: dirHandle,
          parentHandle,
          children: []
        };
        const dirs = [];
        const files = [];
        for await (const entry of dirHandle.values()) {
          if (entry.name.startsWith('.')) continue;
          const entryPath = path ? `${path}/${entry.name}` : entry.name;
          if (entry.kind === 'directory') {
            dirs.push(await readDirectoryTree(entry, entryPath, dirHandle));
          } else if (entry.kind === 'file') {
            const lower = entry.name.toLowerCase();
            if (lower.endsWith('.goatnote') || lower.endsWith('.inknote') || lower.endsWith('.json') || lower.endsWith('.pdf')) {
              files.push({
                name: entry.name,
                kind: 'file',
                path: entryPath,
                handle: entry,
                parentHandle: dirHandle
              });
            }
          }
        }
        dirs.sort((a, b) => a.name.localeCompare(b.name));
        files.sort((a, b) => a.name.localeCompare(b.name));
        node.children = [...dirs, ...files];
        return node;
      }

      function findDirNodeByPath(node, targetPath) {
        if (!node) return null;
        if (node.path === targetPath) return node;
        for (const ch of node.children || []) {
          if (ch.kind === 'directory') {
            const found = findDirNodeByPath(ch, targetPath);
            if (found) return found;
          }
        }
        return null;
      }

      function getTargetDirHandle() {
        if (!state.fsRootHandle) return null;
        const found = findDirNodeByPath(state.fsTree, state.selectedDirPath);
        return found ? found.handle : state.fsRootHandle;
      }

      async function refreshFolderTree() {
        if (!state.fsRootHandle) return;
        state.fsTree = await readDirectoryTree(state.fsRootHandle, '', null);
        renderNotesList();
      }

      function updateFolderUI() {
        const connected = !!state.fsRootHandle;
        el.btnNewFolder.style.display = connected ? 'inline-flex' : 'none';
        el.btnRefreshTree.style.display = connected ? 'inline-flex' : 'none';
        if (connected) {
          el.folderNameLabel.textContent = '📁 ' + state.fsRootHandle.name;
          el.btnOpenFolder.textContent = 'Change';
          el.btnReconnectFolder.style.display = 'none';
          el.settingsStorageInfo.textContent = `Local PC Folder: ${state.fsRootHandle.name}`;
          el.btnSettingsReconnect.style.display = 'none';
          el.btnSettingsDisconnect.style.display = 'inline-flex';
        } else {
          el.folderNameLabel.textContent = 'Browser Storage';
          el.btnOpenFolder.textContent = 'Open Folder';
          el.btnReconnectFolder.style.display = state.fsSavedHandle ? 'inline-flex' : 'none';
          if (state.fsSavedHandle) {
            el.btnReconnectFolder.textContent = `Reconnect: ${state.fsSavedHandle.name}`;
            el.btnSettingsReconnect.textContent = `Reconnect: ${state.fsSavedHandle.name}`;
            el.btnSettingsReconnect.style.display = 'inline-flex';
          } else {
            el.btnSettingsReconnect.style.display = 'none';
          }
          el.settingsStorageInfo.textContent = 'Browser Storage (IndexedDB)';
          el.btnSettingsDisconnect.style.display = 'none';
        }
      }

      async function connectDirectoryHandle(dirHandle) {
        state.fsRootHandle = dirHandle;
        state.fsSavedHandle = dirHandle;
        state.selectedDirPath = '';
        state.expandedDirs = new Set(['']);
        state.activeFileHandle = null;
        state.activeFilePath = null;
        await dbSetSetting('savedFolderHandle', dirHandle);
        updateFolderUI();
        await refreshFolderTree();
        // Open first .goatnote file if any exists, otherwise keep/create empty state
        const firstNote = findFirstNoteFile(state.fsTree);
        if (firstNote) {
          await openLocalFileNote(firstNote);
        }
        showToast(`Opened folder "${dirHandle.name}"`);
      }

      function findFirstNoteFile(node) {
        if (!node) return null;
        for (const ch of node.children || []) {
          if (ch.kind === 'file' && (ch.name.toLowerCase().endsWith('.goatnote') || ch.name.toLowerCase().endsWith('.inknote') || ch.name.toLowerCase().endsWith('.json'))) {
            return ch;
          }
        }
        for (const ch of node.children || []) {
          if (ch.kind === 'directory') {
            const found = findFirstNoteFile(ch);
            if (found) return found;
          }
        }
        return null;
      }

      async function pickLocalFolder() {
        if (!('showDirectoryPicker' in window)) {
          showToast('Your browser does not support local folder access. Use Chrome or Edge on your PC.', 4200);
          return;
        }
        try {
          const dirHandle = await window.showDirectoryPicker({ mode: 'readwrite' });
          await connectDirectoryHandle(dirHandle);
          el.settingsModalBackdrop.classList.remove('open');
        } catch (err) {
          if (err && err.name !== 'AbortError') {
            console.error(err);
            showToast('Folder access blocked in preview. Save this HTML file on your PC and open in Chrome/Edge.', 4500);
          }
        }
      }

      async function reconnectSavedFolder() {
        if (!state.fsSavedHandle) return;
        try {
          const perm = await state.fsSavedHandle.requestPermission({ mode: 'readwrite' });
          if (perm === 'granted') {
            await connectDirectoryHandle(state.fsSavedHandle);
            el.settingsModalBackdrop.classList.remove('open');
          } else {
            showToast('Permission denied for folder.');
          }
        } catch (err) {
          console.error(err);
          showToast('Could not reconnect folder. Try choosing it again.');
        }
      }

      async function openLocalFileNote(fileNode) {
        try {
          const file = await fileNode.handle.getFile();
          if (fileNode.name.toLowerCase().endsWith('.pdf')) {
            await importPdfFileIntoWorkspace(file, fileNode.parentHandle);
            return;
          }
          const text = await file.text();
          const parsed = JSON.parse(text);
          if (!parsed || !Array.isArray(parsed.pages)) {
            showToast('Not a valid InkCanvas Studio note file.');
            return;
          }
          // Replace or insert in state.notes in-memory for active viewing
          const idx = state.notes.findIndex(n => n.id === parsed.id);
          if (idx >= 0) state.notes[idx] = parsed;
          else state.notes.push(parsed);

          state.activeFileHandle = fileNode.handle;
          state.activeFilePath = fileNode.path;
          openNote(parsed.id);
        } catch (err) {
          console.error(err);
          showToast('Failed to open file.');
        }
      }

      async function saveNewNoteToTargetFolder(note, customExt = '.goatnote') {
        const dirHandle = getTargetDirHandle();
        if (!dirHandle) return;
        let baseName = sanitizeFileName(note.title);
        // Allow user-typed extension if provided (e.g. "notes.goatnote" or "lab.json")
        let fileName = /\.[a-z0-9]{2,8}$/i.test(baseName) ? baseName : (baseName + customExt);
        // Avoid accidental overwrite by appending counter if file exists
        let counter = 1;
        while (true) {
          try {
            await dirHandle.getFileHandle(fileName, { create: false });
            const stem = fileName.replace(/(\.[^.]+)$/, '');
            const ext = fileName.match(/(\.[^.]+)$/)?.[1] || customExt;
            fileName = `${stem} (${counter++})${ext}`;
          } catch {
            break;
          }
        }
        const fileHandle = await dirHandle.getFileHandle(fileName, { create: true });
        await writeNoteToFileHandle(fileHandle, note);
        state.activeFileHandle = fileHandle;
        state.activeFilePath = state.selectedDirPath ? `${state.selectedDirPath}/${fileName}` : fileName;
        state.expandedDirs.add(state.selectedDirPath);
        await refreshFolderTree();
      }

      let renameTargetCtx = null;

      async function copyDirectoryContents(srcDir, destDir) {
        for await (const entry of srcDir.values()) {
          if (entry.kind === 'file') {
            const file = await entry.getFile();
            const buf = await file.arrayBuffer();
            const newFile = await destDir.getFileHandle(entry.name, { create: true });
            const w = await newFile.createWritable();
            await w.write(buf);
            await w.close();
          } else if (entry.kind === 'directory') {
            const subDest = await destDir.getDirectoryHandle(entry.name, { create: true });
            await copyDirectoryContents(entry, subDest);
          }
        }
      }

      function openRenameModal(itemNode) {
        renameTargetCtx = itemNode;
        el.renameModalTitle.textContent = itemNode.kind === 'directory' ? 'Rename Folder' : 'Rename File';
        el.inputRenameTarget.value = itemNode.name;
        el.renameModalBackdrop.classList.add('open');
        setTimeout(() => {
          el.inputRenameTarget.focus();
          const dotIdx = itemNode.kind === 'file' ? itemNode.name.lastIndexOf('.') : -1;
          el.inputRenameTarget.setSelectionRange(0, dotIdx > 0 ? dotIdx : itemNode.name.length);
        }, 30);
      }

      function closeRenameModal() {
        el.renameModalBackdrop.classList.remove('open');
        renameTargetCtx = null;
      }

      el.btnCloseRenameModal.addEventListener('click', closeRenameModal);
      el.btnCancelRenameModal.addEventListener('click', closeRenameModal);
      el.inputRenameTarget.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') el.btnConfirmRenameModal.click();
        else if (e.key === 'Escape') closeRenameModal();
      });

      el.btnConfirmRenameModal.addEventListener('click', async () => {
        const item = renameTargetCtx;
        if (!item) return;
        if (item.kind === 'layer') {
          const newName = el.inputRenameTarget.value.trim();
          if (newName) {
            item.layer.name = newName;
            scheduleSave();
            renderLayersPanel();
          }
          closeRenameModal();
          return;
        }
        const newName = sanitizeFileName(el.inputRenameTarget.value);
        if (!newName || newName === item.name) {
          closeRenameModal();
          return;
        }
        try {
          if (item.kind === 'file') {
            let newHandle = null;
            if (typeof item.handle.move === 'function') {
              await item.handle.move(newName);
              newHandle = item.handle;
            } else {
              const f = await item.handle.getFile();
              const buf = await f.arrayBuffer();
              newHandle = await item.parentHandle.getFileHandle(newName, { create: true });
              const w = await newHandle.createWritable();
              await w.write(buf);
              await w.close();
              await item.parentHandle.removeEntry(item.name);
            }
            const parentPrefix = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/') + 1) : '';
            const newPath = parentPrefix + newName;
            if (state.activeFilePath === item.path) {
              state.activeFileHandle = newHandle;
              state.activeFilePath = newPath;
              const note = getActiveNote();
              if (note) {
                note.title = newName.replace(/\.(goatnote|inknote|json)$/i, '');
                await writeNoteToFileHandle(newHandle, note);
              }
            }
          } else {
            const newDir = await item.parentHandle.getDirectoryHandle(newName, { create: true });
            await copyDirectoryContents(item.handle, newDir);
            await item.parentHandle.removeEntry(item.name, { recursive: true });
            const parentPrefix = item.path.includes('/') ? item.path.slice(0, item.path.lastIndexOf('/') + 1) : '';
            const newPath = parentPrefix + newName;
            if (state.selectedDirPath === item.path) state.selectedDirPath = newPath;
            else if (state.selectedDirPath.startsWith(item.path + '/')) {
              state.selectedDirPath = newPath + state.selectedDirPath.slice(item.path.length);
            }
            state.expandedDirs.add(newPath);
          }
          closeRenameModal();
          await refreshFolderTree();
          showToast(`Renamed to "${newName}"`);
        } catch (err) {
          console.error(err);
          showToast('Could not rename (name may already exist).');
        }
      });

      function renderFolderTreeNodes(node, depth, container) {
        for (const child of node.children || []) {
          if (child.kind === 'directory') {
            const isExp = state.expandedDirs.has(child.path);
            const isSel = state.selectedDirPath === child.path;
            const row = document.createElement('div');
            row.className = 'tree-row' + (isSel ? ' selected-dir' : '');
            row.style.paddingLeft = (8 + depth * 14) + 'px';
            row.innerHTML = `
              <span class="tree-chevron">${isExp ? '▾' : '▸'}</span>
              <span style="font-size:13px;">📁</span>
              <span class="tree-label"></span>
              <span class="tree-row-actions">
                <button class="tree-mini-btn add-note" title="New Note Here">+</button>
                <button class="tree-mini-btn rename" title="Rename Folder">✎</button>
                <button class="tree-mini-btn del" title="Delete Folder">✕</button>
              </span>
            `;
            row.querySelector('.tree-label').textContent = child.name;
            row.addEventListener('click', (e) => {
              if (e.target.closest('.tree-mini-btn')) return;
              state.selectedDirPath = child.path;
              if (state.expandedDirs.has(child.path)) state.expandedDirs.delete(child.path);
              else state.expandedDirs.add(child.path);
              renderNotesList();
            });
            row.querySelector('.add-note').addEventListener('click', (e) => {
              e.stopPropagation();
              state.selectedDirPath = child.path;
              state.expandedDirs.add(child.path);
              openNoteModal('create');
            });
            row.querySelector('.rename').addEventListener('click', (e) => {
              e.stopPropagation();
              openRenameModal(child);
            });
            row.querySelector('.del').addEventListener('click', (e) => {
              e.stopPropagation();
              openConfirm('Delete Folder?', `Delete folder "${child.name}" and all its contents from your PC?`, async () => {
                try {
                  await child.parentHandle.removeEntry(child.name, { recursive: true });
                  if (state.selectedDirPath === child.path || state.selectedDirPath.startsWith(child.path + '/')) {
                    state.selectedDirPath = '';
                  }
                  await refreshFolderTree();
                  showToast('Folder deleted');
                } catch {
                  showToast('Could not delete folder.');
                }
              });
            });
            container.appendChild(row);
            if (isExp) {
              renderFolderTreeNodes(child, depth + 1, container);
            }
          } else {
            const isActive = state.activeFilePath === child.path;
            const isPdf = child.name.toLowerCase().endsWith('.pdf');
            const row = document.createElement('div');
            row.className = 'tree-row' + (isActive ? ' active-file' : '');
            row.style.paddingLeft = (22 + depth * 14) + 'px';
            row.innerHTML = `
              <span style="font-size:12px;">${isPdf ? '📕' : '📝'}</span>
              <span class="tree-label"></span>
              <span class="tree-row-actions">
                <button class="tree-mini-btn rename" title="Rename File">✎</button>
                <button class="tree-mini-btn del" title="Delete File">✕</button>
              </span>
            `;
            row.querySelector('.tree-label').textContent = child.name;
            row.addEventListener('click', (e) => {
              if (e.target.closest('.tree-mini-btn')) return;
              openLocalFileNote(child);
            });
            row.querySelector('.rename').addEventListener('click', (e) => {
              e.stopPropagation();
              openRenameModal(child);
            });
            row.querySelector('.del').addEventListener('click', (e) => {
              e.stopPropagation();
              openConfirm('Delete File?', `Permanently delete "${child.name}" from your PC?`, async () => {
                try {
                  await child.parentHandle.removeEntry(child.name);
                  if (state.activeFilePath === child.path) {
                    state.activeFileHandle = null;
                    state.activeFilePath = null;
                  }
                  await refreshFolderTree();
                  showToast('File deleted');
                } catch {
                  showToast('Could not delete file.');
                }
              });
            });
            container.appendChild(row);
          }
        }
      }

      function renderNotesList() {
        el.notesList.innerHTML = '';
        if (state.fsRootHandle && state.fsTree) {
          // Root directory selector row
          const rootRow = document.createElement('div');
          rootRow.className = 'tree-row' + (state.selectedDirPath === '' ? ' selected-dir' : '');
          rootRow.style.paddingLeft = '6px';
          rootRow.innerHTML = `
            <span class="tree-chevron">▾</span>
            <span style="font-size:13px;">🗂️</span>
            <span class="tree-label"></span>
          `;
          rootRow.querySelector('.tree-label').textContent = state.fsRootHandle.name + ' (root)';
          rootRow.addEventListener('click', () => {
            state.selectedDirPath = '';
            renderNotesList();
          });
          el.notesList.appendChild(rootRow);

          renderFolderTreeNodes(state.fsTree, 1, el.notesList);
          if (state.fsTree.children.length === 0) {
            const empty = document.createElement('div');
            empty.style.cssText = 'padding:14px 10px; font-size:12px; color:var(--text-muted); text-align:center;';
            empty.textContent = 'Folder is empty. Click + New Note to create a note here.';
            el.notesList.appendChild(empty);
          }
          return;
        }
        const sorted = [...state.notes].sort((a, b) => b.updatedAt - a.updatedAt);
        sorted.forEach((note) => {
          const item = document.createElement('div');
          item.className = 'note-item' + (note.id === state.activeNoteId ? ' active' : '');
          const modeText = note.mode === 'page'
            ? (note.pageConfig?.isPdfDoc
                ? `PDF • ${note.pages.length}p`
                : `Page • ${note.pageConfig?.preset === 'CUSTOM' ? 'Custom' : (PAGE_PRESETS[note.pageConfig?.preset]?.label || 'A4')} (${note.pages.length}p)`)
            : 'Infinite';
          item.innerHTML = `
            <div class="note-item-info">
              <div class="note-item-name"></div>
              <div class="note-item-meta"><span>${modeText}</span><span>•</span><span>${formatTime(note.updatedAt)}</span></div>
            </div>
            <button class="note-item-del" title="Delete Note">✕</button>
          `;
          item.querySelector('.note-item-name').textContent = note.title || 'Untitled Note';
          item.addEventListener('click', (e) => {
            if (e.target.closest('.note-item-del')) return;
            openNote(note.id);
          });
          item.querySelector('.note-item-del').addEventListener('click', (e) => {
            e.stopPropagation();
            openConfirm(
              'Delete Note?',
              `"${note.title || 'Untitled Note'}" will be permanently removed from local storage.`,
              async () => {
                await dbDeleteNote(note.id);
                state.notes = state.notes.filter(n => n.id !== note.id);
                if (state.notes.length === 0) {
                  const fresh = createDefaultNoteObject('Untitled Note', 'infinite');
                  state.notes.push(fresh);
                  await dbPutNote(fresh);
                }
                if (state.activeNoteId === note.id) {
                  openNote(state.notes[0].id);
                } else {
                  renderNotesList();
                }
              }
            );
          });
          el.notesList.appendChild(item);
        });
      }

      function createDefaultNoteObject(title, mode = 'infinite', pageConfig = null) {
        return {
          id: uid('note'),
          title: title || 'Untitled Note',
          mode,
          pageConfig: pageConfig || {
            preset: 'A4',
            w: 794,
            h: 1123,
            pdfW: 595.28,
            pdfH: 841.89,
            bg: '#161a23',
            templateDataUrl: null
          },
          pages: [{ id: uid('page'), strokes: [], images: [] }],
          createdAt: Date.now(),
          updatedAt: Date.now()
        };
      }

      function renderLayersPanel() { /* Layers removed — unified z-order surface */ }

      function openNote(noteId) {
        const note = state.notes.find(n => n.id === noteId);
        if (!note) return;
        state.activeNoteId = note.id;
        state.undoStack = [];
        state.redoStack = [];
        state.selectedImageId = null;
        state.activePageIndex = 0;
        state.zoom = 1;
        state.panX = 0;
        state.panY = 0;
        updateUndoRedoUI();
        updateZoomLabel();

        if (note.mode === 'page') {
          const label = note.pageConfig?.isPdfDoc
            ? `PDF • ${note.pages.length}p`
            : (note.pageConfig?.templateDataUrl
                ? 'Page • Template'
                : `Page • ${PAGE_PRESETS[note.pageConfig?.preset]?.label || 'Custom'}`);
          el.btnModeBadge.textContent = label;
        } else {
          el.btnModeBadge.textContent = 'Infinite';
        }
        if (el.btnInfinitePageBorders) {
          el.btnInfinitePageBorders.style.display = note.mode === 'infinite' ? 'inline-flex' : 'none';
          el.btnInfinitePageBorders.classList.toggle('active', !!state.showInfinitePageBorders);
        }

        renderNotesList();
        rebuildOrRenderPages();
        renderLayersPanel();
      }

      el.btnSidebarToggle.addEventListener('click', () => {
        el.sidebar.classList.toggle('collapsed');
        setTimeout(() => {
          if (getActiveNote()?.mode === 'infinite') resizeInfiniteCanvas();
        }, 220);
      });

      // =====================================================================
      // 9. NEW NOTE / MODE SETTINGS MODAL & PDF TEMPLATE LOADER
      // =====================================================================
      function setModalModeSelection(mode) {
        state.modalDraftMode = mode;
        el.cardModeInfinite.classList.toggle('selected', mode === 'infinite');
        el.cardModePage.classList.toggle('selected', mode === 'page');
        el.pageOptionsGroup.style.display = mode === 'page' ? 'flex' : 'none';
      }

      el.cardModeInfinite.addEventListener('click', () => setModalModeSelection('infinite'));
      el.cardModePage.addEventListener('click', () => setModalModeSelection('page'));

      el.modalPagePreset.addEventListener('change', () => {
        const val = el.modalPagePreset.value;
        el.customSizeRow.style.display = val === 'CUSTOM' ? 'grid' : 'none';
        if (val !== 'CUSTOM' && PAGE_PRESETS[val]) {
          el.modalCustomW.value = PAGE_PRESETS[val].w;
          el.modalCustomH.value = PAGE_PRESETS[val].h;
        }
      });

      function openNoteModal(mode = 'create') {
        state.modalMode = mode;
        const note = getActiveNote();
        if (mode === 'edit' && note) {
          el.noteModalHeading.textContent = 'Note & Page Settings';
          el.btnConfirmNoteModal.textContent = 'Apply Changes';
          el.modalNoteTitle.value = note.title;
          setModalModeSelection(note.mode);
          const cfg = note.pageConfig || {};
          el.modalPagePreset.value = cfg.preset || 'A4';
          el.customSizeRow.style.display = el.modalPagePreset.value === 'CUSTOM' ? 'grid' : 'none';
          el.modalCustomW.value = cfg.w || 794;
          el.modalCustomH.value = cfg.h || 1123;
          el.modalPaperBg.value = cfg.bg || '#161a23';
          state.modalTemplateDataUrl = cfg.templateDataUrl || null;
          state.modalTemplateW = cfg.w || null;
          state.modalTemplateH = cfg.h || null;
        } else {
          el.noteModalHeading.textContent = 'Create New Note';
          el.btnConfirmNoteModal.textContent = 'Create Note';
          el.modalNoteTitle.value = '';
          setModalModeSelection('page');
          el.modalPagePreset.value = 'A4';
          el.customSizeRow.style.display = 'none';
          el.modalCustomW.value = 794;
          el.modalCustomH.value = 1123;
          el.modalPaperBg.value = '#161a23';
          state.modalTemplateDataUrl = null;
          state.modalTemplateW = null;
          state.modalTemplateH = null;
        }
        updateTemplateStatusUI();
        el.noteModalBackdrop.classList.add('open');
      }

      function closeNoteModal() {
        el.noteModalBackdrop.classList.remove('open');
      }

      function updateTemplateStatusUI() {
        if (state.modalTemplateDataUrl) {
          el.templateStatus.textContent = `Template loaded (${state.modalTemplateW} × ${state.modalTemplateH} px). Repeated on every page.`;
          el.btnClearTemplate.style.display = 'inline-flex';
        } else {
          el.templateStatus.textContent = 'No template selected. Repeated across all pages.';
          el.btnClearTemplate.style.display = 'none';
        }
      }

      el.btnNewNote.addEventListener('click', () => openNoteModal('create'));
      el.btnOpenPdf.addEventListener('click', () => el.openPdfFileInput.click());
      async function importPdfFileIntoWorkspace(file) {
        if (typeof pdfjsLib === 'undefined') {
          showToast('PDF parser requires internet once to load. Try again when online.', 4200);
          return;
        }
        try {
          pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
          const buf = await file.arrayBuffer();
          const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
          const total = pdf.numPages;
          const pages = [];

          for (let i = 1; i <= total; i++) {
            showToast(`Loading PDF page ${i} of ${total}…`, 5000);
            const page = await pdf.getPage(i);
            const baseVp = page.getViewport({ scale: 1 });
            const targetW = Math.min(1100, Math.max(650, Math.round(baseVp.width * 1.35)));
            const logicalScale = targetW / baseVp.width;
            const targetH = Math.round(baseVp.height * logicalScale);

            const renderScale = logicalScale * 1.8;
            const renderVp = page.getViewport({ scale: renderScale });
            const off = document.createElement('canvas');
            off.width = Math.round(renderVp.width);
            off.height = Math.round(renderVp.height);
            await page.render({ canvasContext: off.getContext('2d'), viewport: renderVp }).promise;

            pages.push({
              id: uid('page'),
              strokes: [],
              images: [],
              bgDataUrl: off.toDataURL('image/jpeg', 0.88),
              w: targetW,
              h: targetH,
              pdfW: baseVp.width,
              pdfH: baseVp.height
            });
          }

          const title = file.name.replace(/\.pdf$/i, '') || 'PDF Note';
          const first = pages[0];
          const note = createDefaultNoteObject(title, 'page', {
            preset: 'CUSTOM',
            w: first.w,
            h: first.h,
            pdfW: first.pdfW,
            pdfH: first.pdfH,
            bg: '#ffffff',
            templateDataUrl: null,
            isPdfDoc: true
          });
          note.pages = pages;
          state.notes.push(note);
          if (state.fsRootHandle) {
            await saveNewNoteToTargetFolder(note, '.goatnote');
          } else {
            await dbPutNote(note);
          }
          openNote(note.id);
          showToast(`Opened "${title}" (${total} page${total > 1 ? 's' : ''})`);
        } catch (err) {
          console.error(err);
          showToast('Could not open PDF file.', 3200);
        }
      }

      el.openPdfFileInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        el.openPdfFileInput.value = '';
        if (file) await importPdfFileIntoWorkspace(file);
      });
      el.btnModeBadge.addEventListener('click', () => openNoteModal('edit'));
      el.btnCloseNoteModal.addEventListener('click', closeNoteModal);
      el.btnCancelNoteModal.addEventListener('click', closeNoteModal);

      el.btnPickTemplate.addEventListener('click', () => el.templateFileInput.click());
      el.btnClearTemplate.addEventListener('click', () => {
        state.modalTemplateDataUrl = null;
        state.modalTemplateW = null;
        state.modalTemplateH = null;
        el.templateFileInput.value = '';
        updateTemplateStatusUI();
      });

      el.templateFileInput.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          if (typeof pdfjsLib === 'undefined') {
            showToast('PDF template parser requires internet once, or use a PNG/JPG page image offline.', 4200);
            return;
          }
          try {
            el.templateStatus.textContent = 'Rendering PDF page 1…';
            pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
            const buf = await file.arrayBuffer();
            const pdf = await pdfjsLib.getDocument({ data: buf }).promise;
            const page = await pdf.getPage(1);
            const baseVp = page.getViewport({ scale: 1 });
            // Normalize logical page width around 900px, render at 2x for crispness
            const targetW = Math.min(1200, Math.max(600, Math.round(baseVp.width * 1.35)));
            const logicalScale = targetW / baseVp.width;
            const targetH = Math.round(baseVp.height * logicalScale);

            const renderScale = logicalScale * 2;
            const renderVp = page.getViewport({ scale: renderScale });
            const off = document.createElement('canvas');
            off.width = Math.round(renderVp.width);
            off.height = Math.round(renderVp.height);
            await page.render({ canvasContext: off.getContext('2d'), viewport: renderVp }).promise;

            state.modalTemplateDataUrl = off.toDataURL('image/png');
            state.modalTemplateW = targetW;
            state.modalTemplateH = targetH;
            el.modalPagePreset.value = 'CUSTOM';
            el.customSizeRow.style.display = 'grid';
            el.modalCustomW.value = targetW;
            el.modalCustomH.value = targetH;
            updateTemplateStatusUI();
            showToast('PDF template ready!');
          } catch (err) {
            console.error(err);
            showToast('Could not parse PDF. Try a PNG/JPG image template.');
            updateTemplateStatusUI();
          }
        } else if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = () => {
            const img = new Image();
            img.onload = () => {
              const targetW = Math.min(1200, Math.max(500, img.width));
              const targetH = Math.round(img.height * (targetW / img.width));
              state.modalTemplateDataUrl = reader.result;
              state.modalTemplateW = targetW;
              state.modalTemplateH = targetH;
              el.modalPagePreset.value = 'CUSTOM';
              el.customSizeRow.style.display = 'grid';
              el.modalCustomW.value = targetW;
              el.modalCustomH.value = targetH;
              updateTemplateStatusUI();
              showToast('Image template ready!');
            };
            img.src = reader.result;
          };
          reader.readAsDataURL(file);
        }
      });

      el.btnConfirmNoteModal.addEventListener('click', async () => {
        const title = el.modalNoteTitle.value.trim() || 'Untitled Note';
        const mode = state.modalDraftMode;
        const preset = el.modalPagePreset.value;
        let w = 794, h = 1123, pdfW = 595.28, pdfH = 841.89;

        if (preset !== 'CUSTOM' && PAGE_PRESETS[preset]) {
          ({ w, h, pdfW, pdfH } = PAGE_PRESETS[preset]);
        } else {
          w = Math.max(200, Math.min(4000, parseInt(el.modalCustomW.value, 10) || 794));
          h = Math.max(200, Math.min(4000, parseInt(el.modalCustomH.value, 10) || 1123));
          pdfW = w * 0.75;
          pdfH = h * 0.75;
        }

        if (state.modalTemplateDataUrl && state.modalTemplateW && state.modalTemplateH && preset === 'CUSTOM') {
          w = state.modalTemplateW;
          h = state.modalTemplateH;
          pdfW = w * 0.75;
          pdfH = h * 0.75;
        }

        const pageConfig = {
          preset,
          w,
          h,
          pdfW,
          pdfH,
          bg: el.modalPaperBg.value,
          templateDataUrl: state.modalTemplateDataUrl || null
        };

        if (state.modalMode === 'edit') {
          const note = getActiveNote();
          if (note) {
            note.title = title;
            note.mode = mode;
            note.pageConfig = pageConfig;
            if (!note.pages || note.pages.length === 0) {
              note.pages = [{ id: uid('page'), strokes: [], images: [] }];
            }
            if (state.fsRootHandle && state.activeFileHandle) {
              await writeNoteToFileHandle(state.activeFileHandle, note);
            } else {
              await dbPutNote(note);
            }
            openNote(note.id);
          }
        } else {
          const note = createDefaultNoteObject(title, mode, pageConfig);
          state.notes.push(note);
          if (state.fsRootHandle) {
            await saveNewNoteToTargetFolder(note, '.goatnote');
          } else {
            await dbPutNote(note);
          }
          openNote(note.id);
        }
        closeNoteModal();
      });

      // =====================================================================
      // 10. STROKE SMOOTHING & ERASER MATH
      // =====================================================================
      const fillRenderCache = new Map();

      function drawFillObject(ctx, fl) {
        const maskImg = getCachedImage(fl.maskDataUrl);
        if (!maskImg || !maskImg.complete || maskImg.naturalWidth === 0) return;

        const key = `${fl.id}|${fl.fillMode}|${fl.color}|${fl.opacity}|${fl.hatchSpacing}|${fl.hatchWidth}|${Math.round(fl.w)}|${Math.round(fl.h)}`;
        let off = fillRenderCache.get(key);
        if (!off) {
          if (fillRenderCache.size > 80) fillRenderCache.clear();
          off = document.createElement('canvas');
          const cw = Math.max(1, maskImg.naturalWidth);
          const ch = Math.max(1, maskImg.naturalHeight);
          off.width = cw;
          off.height = ch;
          const octx = off.getContext('2d');
          octx.drawImage(maskImg, 0, 0, cw, ch);
          octx.globalCompositeOperation = 'source-in';

          if (fl.fillMode === 'hatch') {
            const scaleX = cw / Math.max(1, fl.w);
            const spacing = Math.max(4, fl.hatchSpacing || 10) * scaleX;
            const lw = Math.max(0.5, fl.hatchWidth || 2) * scaleX;
            octx.strokeStyle = fl.color || '#38bdf8';
            octx.lineWidth = lw;
            octx.beginPath();
            for (let d = -ch; d < cw + ch; d += spacing) {
              octx.moveTo(d, 0);
              octx.lineTo(d - ch, ch);
            }
            octx.stroke();
          } else {
            octx.fillStyle = fl.color || '#38bdf8';
            octx.fillRect(0, 0, cw, ch);
          }
          fillRenderCache.set(key, off);
        }

        ctx.save();
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        if (fl.fillMode !== 'hatch') {
          ctx.globalAlpha = fl.opacity ?? 0.45;
        }
        ctx.drawImage(off, fl.x, fl.y, fl.w, fl.h);
        ctx.restore();
      }

      function floodFillStrokesRegion(page, wx, wy) {
        const layer = getActiveLayer(page);
        if (!layer || !layer.strokes || layer.strokes.length === 0) {
          showToast('Draw a closed stroke region first');
          return null;
        }

        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        for (const st of layer.strokes) {
          for (const pt of st.points) {
            const r = (st.width || 3) + 4;
            if (pt.x - r < minX) minX = pt.x - r;
            if (pt.y - r < minY) minY = pt.y - r;
            if (pt.x + r > maxX) maxX = pt.x + r;
            if (pt.y + r > maxY) maxY = pt.y + r;
          }
        }
        if (!isFinite(minX) || wx < minX || wx > maxX || wy < minY || wy > maxY) {
          showToast('Click inside a closed stroke region');
          return null;
        }

        const pad = 6;
        minX -= pad; minY -= pad; maxX += pad; maxY += pad;
        const worldW = maxX - minX;
        const worldH = maxY - minY;
        const maxDim = 2400;
        const scale = Math.min(3.5, maxDim / Math.max(worldW, worldH));
        const cw = Math.max(8, Math.ceil(worldW * scale));
        const ch = Math.max(8, Math.ceil(worldH * scale));

        const maskCanvas = document.createElement('canvas');
        maskCanvas.width = cw;
        maskCanvas.height = ch;
        const mctx = maskCanvas.getContext('2d');
        mctx.setTransform(scale, 0, 0, scale, -minX * scale, -minY * scale);
        for (const st of layer.strokes) {
          drawStroke(mctx, { ...st, color: '#ffffff', width: Math.max(2, st.width) });
        }

        const imgData = mctx.getImageData(0, 0, cw, ch);
        const data = imgData.data;
        const sx = Math.floor((wx - minX) * scale);
        const sy = Math.floor((wy - minY) * scale);
        if (sx < 1 || sx >= cw - 1 || sy < 1 || sy >= ch - 1) {
          showToast('Region is not closed');
          return null;
        }
        const startIdx = (sy * cw + sx) * 4;
        if (data[startIdx + 3] > 60) {
          showToast('Click inside the closed region, not on a stroke');
          return null;
        }

        const visited = new Uint8Array(cw * ch);
        const stack = new Int32Array(cw * ch);
        let sp = 0;
        stack[sp++] = sy * cw + sx;
        visited[sy * cw + sx] = 1;

        let bMinX = cw, bMinY = ch, bMaxX = -1, bMaxY = -1;
        let leaked = false;

        while (sp > 0) {
          const idx = stack[--sp];
          const x = idx % cw;
          const y = (idx - x) / cw;
          if (x === 0 || x === cw - 1 || y === 0 || y === ch - 1) {
            leaked = true;
            break;
          }
          if (x < bMinX) bMinX = x;
          if (x > bMaxX) bMaxX = x;
          if (y < bMinY) bMinY = y;
          if (y > bMaxY) bMaxY = y;

          const nbs = [idx - 1, idx + 1, idx - cw, idx + cw];
          for (let k = 0; k < 4; k++) {
            const ni = nbs[k];
            if (!visited[ni] && data[ni * 4 + 3] <= 60) {
              visited[ni] = 1;
              stack[sp++] = ni;
            }
          }
        }

        if (leaked || bMaxX < bMinX) {
          showToast('Region is not closed');
          return null;
        }

        bMinX = Math.max(0, bMinX - 1);
        bMinY = Math.max(0, bMinY - 1);
        bMaxX = Math.min(cw - 1, bMaxX + 1);
        bMaxY = Math.min(ch - 1, bMaxY + 1);

        const outW = bMaxX - bMinX + 1;
        const outH = bMaxY - bMinY + 1;
        const outCanvas = document.createElement('canvas');
        outCanvas.width = outW;
        outCanvas.height = outH;
        const octx = outCanvas.getContext('2d');
        const outImg = octx.createImageData(outW, outH);
        const od = outImg.data;

        const rawAlpha = new Uint8Array(outW * outH);
        for (let y = bMinY; y <= bMaxY; y++) {
          for (let x = bMinX; x <= bMaxX; x++) {
            const vi = y * cw + x;
            const oi = (y - bMinY) * outW + (x - bMinX);
            if (visited[vi]) {
              rawAlpha[oi] = 255;
            } else if ((x > 0 && visited[vi - 1]) || (x < cw - 1 && visited[vi + 1]) ||
                       (y > 0 && visited[vi - cw]) || (y < ch - 1 && visited[vi + cw])) {
              rawAlpha[oi] = Math.max(32, 255 - data[vi * 4 + 3]);
            }
          }
        }

        // Smooth 3x3 Gaussian pass on boundary pixels to eliminate jagged stair-steps
        for (let ly = 0; ly < outH; ly++) {
          for (let lx = 0; lx < outW; lx++) {
            const oi = ly * outW + lx;
            const center = rawAlpha[oi];
            let alpha = center;
            const isInterior = center === 255 &&
              lx > 0 && lx < outW - 1 && ly > 0 && ly < outH - 1 &&
              rawAlpha[oi - 1] === 255 && rawAlpha[oi + 1] === 255 &&
              rawAlpha[oi - outW] === 255 && rawAlpha[oi + outW] === 255;
            if (!isInterior) {
              let sum = 0, wsum = 0;
              for (let dy = -1; dy <= 1; dy++) {
                const ny = ly + dy;
                if (ny < 0 || ny >= outH) continue;
                for (let dx = -1; dx <= 1; dx++) {
                  const nx = lx + dx;
                  if (nx < 0 || nx >= outW) continue;
                  const wt = (dx === 0 && dy === 0) ? 4 : ((dx === 0 || dy === 0) ? 2 : 1);
                  sum += rawAlpha[ny * outW + nx] * wt;
                  wsum += wt;
                }
              }
              alpha = Math.round(sum / wsum);
            }
            if (alpha > 0) {
              const pi = oi * 4;
              od[pi] = 255;
              od[pi + 1] = 255;
              od[pi + 2] = 255;
              od[pi + 3] = alpha;
            }
          }
        }
        octx.putImageData(outImg, 0, 0);

        const maskDataUrl = outCanvas.toDataURL('image/png');
        const fillObj = {
          id: uid('fill'),
          x: minX + bMinX / scale,
          y: minY + bMinY / scale,
          w: outW / scale,
          h: outH / scale,
          maskDataUrl,
          fillMode: state.bucket.mode,
          color: state.bucket.color,
          opacity: state.bucket.opacity,
          hatchSpacing: state.bucket.hatchSpacing,
          hatchWidth: state.bucket.hatchWidth
        };
        getCachedImage(maskDataUrl);
        return fillObj;
      }

      function smoothHandwritingStroke(pts) {
        if (!pts || pts.length < 4) return;
        for (let pass = 0; pass < 2; pass++) {
          const orig = pts.map(p => ({ x: p.x, y: p.y, p: p.p }));
          for (let i = 1; i < pts.length - 1; i++) {
            const prev = orig[i - 1], cur = orig[i], next = orig[i + 1];
            const v1x = cur.x - prev.x, v1y = cur.y - prev.y;
            const v2x = next.x - cur.x, v2y = next.y - cur.y;
            const l1 = Math.hypot(v1x, v1y), l2 = Math.hypot(v2x, v2y);
            let cornerSharp = false;
            if (l1 > 1e-4 && l2 > 1e-4) {
              const cosA = (v1x * v2x + v1y * v2y) / (l1 * l2);
              if (cosA < 0.35) cornerSharp = true;
            }
            const w = cornerSharp ? 0.08 : 0.48;
            const avgX = (prev.x + 2 * cur.x + next.x) * 0.25;
            const avgY = (prev.y + 2 * cur.y + next.y) * 0.25;
            pts[i].x = cur.x + (avgX - cur.x) * w;
            pts[i].y = cur.y + (avgY - cur.y) * w;
            if (cur.p !== undefined) {
              const avgP = ((prev.p ?? 0.5) + 2 * (cur.p ?? 0.5) + (next.p ?? 0.5)) * 0.25;
              pts[i].p = (cur.p ?? 0.5) + (avgP - (cur.p ?? 0.5)) * 0.5;
            }
          }
        }
      }

      function drawStroke(ctx, stroke) {
        const pts = stroke.points;
        if (!pts || pts.length === 0) return;

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        if (stroke.isHighlighter) {
          ctx.globalAlpha = stroke.opacity ?? 0.38;
        }
        ctx.strokeStyle = stroke.color;
        ctx.fillStyle = stroke.color;

        if (pts.length === 1) {
          const r = Math.max(0.6, (stroke.width * (pts[0].p ?? 0.6)) / 2);
          ctx.beginPath();
          ctx.arc(pts[0].x, pts[0].y, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
          return;
        }

        if (stroke.sharp) {
          ctx.lineWidth = stroke.width;
          ctx.lineJoin = stroke.closed ? 'miter' : 'round';
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length; i++) {
            ctx.lineTo(pts[i].x, pts[i].y);
          }
          if (stroke.closed) ctx.closePath();
          ctx.stroke();
          ctx.restore();
          return;
        }

        // Check if pressure varies meaningfully (cached per stroke when not live-drawing)
        let hasPressure = false;
        if (!stroke.isHighlighter) {
          if (stroke._hasPressure !== undefined && stroke._bbox) {
            hasPressure = stroke._hasPressure;
          } else {
            for (let i = 0; i < pts.length; i++) {
              const p = pts[i].p;
              if (p !== undefined && p !== 0.5) { hasPressure = true; break; }
            }
            if (stroke._bbox) stroke._hasPressure = hasPressure;
          }
        }
        if (!hasPressure) {
          ctx.lineWidth = stroke.width;
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let i = 1; i < pts.length - 1; i++) {
            const mx = (pts[i].x + pts[i + 1].x) / 2;
            const my = (pts[i].y + pts[i + 1].y) / 2;
            ctx.quadraticCurveTo(pts[i].x, pts[i].y, mx, my);
          }
          const last = pts[pts.length - 1];
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        } else {
          // Variable width segments with midpoint smoothing
          for (let i = 0; i < pts.length - 1; i++) {
            const p0 = pts[i];
            const p1 = pts[i + 1];
            const pressure = ((p0.p ?? 0.5) + (p1.p ?? 0.5)) / 2;
            const curved = Math.pow(Math.max(0.05, Math.min(1, pressure)), 0.85);
            ctx.lineWidth = Math.max(0.6, stroke.width * (0.2 + 1.45 * curved));
            ctx.beginPath();
            if (i === 0) {
              ctx.moveTo(p0.x, p0.y);
              ctx.lineTo((p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
            } else {
              const prev = pts[i - 1];
              ctx.moveTo((prev.x + p0.x) / 2, (prev.y + p0.y) / 2);
              ctx.quadraticCurveTo(p0.x, p0.y, (p0.x + p1.x) / 2, (p0.y + p1.y) / 2);
            }
            ctx.stroke();
          }
          const last = pts[pts.length - 1];
          const prev = pts[pts.length - 2];
          const lastCurved = Math.pow(Math.max(0.05, Math.min(1, last.p ?? 0.5)), 0.85);
          ctx.lineWidth = Math.max(0.6, stroke.width * (0.2 + 1.45 * lastCurved));
          ctx.beginPath();
          ctx.moveTo((prev.x + last.x) / 2, (prev.y + last.y) / 2);
          ctx.lineTo(last.x, last.y);
          ctx.stroke();
        }
        ctx.restore();
      }

      function distToSegmentSq(px, py, ax, ay, bx, by) {
        const dx = bx - ax;
        const dy = by - ay;
        const lenSq = dx * dx + dy * dy;
        if (lenSq === 0) return (px - ax) ** 2 + (py - ay) ** 2;
        let t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const cx = ax + t * dx;
        const cy = ay + t * dy;
        return (px - cx) ** 2 + (py - cy) ** 2;
      }

      function segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy) {
        const cross = (p1x, p1y, p2x, p2y, p3x, p3y) =>
          (p2x - p1x) * (p3y - p1y) - (p2y - p1y) * (p3x - p1x);
        const d1 = cross(cx, cy, dx, dy, ax, ay);
        const d2 = cross(cx, cy, dx, dy, bx, by);
        const d3 = cross(ax, ay, bx, by, cx, cy);
        const d4 = cross(ax, ay, bx, by, dx, dy);
        return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) &&
               ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0));
      }

      function segToSegDistSq(ax, ay, bx, by, cx, cy, dx, dy) {
        if (segmentsIntersect(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
        return Math.min(
          distToSegmentSq(ax, ay, cx, cy, dx, dy),
          distToSegmentSq(bx, by, cx, cy, dx, dy),
          distToSegmentSq(cx, cy, ax, ay, bx, by),
          distToSegmentSq(dx, dy, ax, ay, bx, by)
        );
      }

      function eraseAtSegment(page, ax, ay, bx, by, radius, mode = 'size') {
        const layer = getActiveLayer(page);
        if (!layer) return false;
        let changed = false;
        const nextStrokes = [];

        for (const stroke of (layer.strokes || [])) {
          if (stroke.locked) { nextStrokes.push(stroke); continue; }
          const effRadiusSq = (radius + stroke.width * 0.45) ** 2;

          if (mode === 'stroke') {
            let hit = false;
            const pts = stroke.points;
            if (pts.length === 1) {
              hit = distToSegmentSq(pts[0].x, pts[0].y, ax, ay, bx, by) <= effRadiusSq;
            } else {
              for (let i = 0; i < pts.length - 1; i++) {
                if (segToSegDistSq(pts[i].x, pts[i].y, pts[i + 1].x, pts[i + 1].y, ax, ay, bx, by) <= effRadiusSq) {
                  hit = true;
                  break;
                }
              }
            }
            if (hit) {
              changed = true;
            } else {
              nextStrokes.push(stroke);
            }
            continue;
          }

          let currentSeg = [];
          let strokeTouched = false;

          for (let i = 0; i < stroke.points.length; i++) {
            const pt = stroke.points[i];
            const dSq = distToSegmentSq(pt.x, pt.y, ax, ay, bx, by);
            if (dSq <= effRadiusSq) {
              strokeTouched = true;
              changed = true;
              if (currentSeg.length >= 2) {
                nextStrokes.push({ ...stroke, id: uid('st'), points: currentSeg, closed: false, _bbox: null });
              }
              currentSeg = [];
            } else {
              currentSeg.push(pt);
            }
          }

          if (!strokeTouched) {
            nextStrokes.push(stroke);
          } else if (currentSeg.length >= 2) {
            nextStrokes.push({ ...stroke, id: uid('st'), points: currentSeg, closed: false, _bbox: null });
          }
        }

        if (changed) {
          layer.strokes = nextStrokes;
          geoSnapCache = null;
        }
        return changed;
      }

      // =====================================================================
      // 11. RENDERING (PAGE MODE & INFINITE MODE)
      // =====================================================================
      function wrapTextLines(ctx, text, maxW) {
        const out = [];
        const paras = (text || '').split('\n');
        for (const para of paras) {
          if (para === '') {
            out.push('');
            continue;
          }
          const tokens = para.split(/(\s+)/);
          let cur = '';
          for (const tok of tokens) {
            if (!tok) continue;
            const test = cur + tok;
            if (cur === '' || ctx.measureText(test).width <= maxW) {
              cur = test;
            } else {
              if (cur.trimEnd() !== '') out.push(cur.trimEnd());
              let rem = tok.trimStart();
              while (rem.length > 0 && ctx.measureText(rem).width > maxW) {
                let cut = 1;
                while (cut < rem.length && ctx.measureText(rem.slice(0, cut + 1)).width <= maxW) {
                  cut++;
                }
                out.push(rem.slice(0, cut));
                rem = rem.slice(cut);
              }
              cur = rem;
            }
          }
          if (cur !== '') out.push(cur);
        }
        return out;
      }

      function drawTextObject(ctx, txt) {
        ctx.save();
        const fontSize = txt.fontSize || 20;
        const fontFamily = txt.fontFamily || 'sans-serif';
        ctx.font = `${fontSize}px ${fontFamily}`;
        ctx.fillStyle = txt.color || '#f1f5f9';
        ctx.textBaseline = 'top';
        const lineH = fontSize * 1.3;
        const padX = 4;
        const padY = 2;

        if (!txt.w || !txt.h) {
          const rawLines = (txt.text || '').split('\n');
          let maxW = 80;
          for (const l of rawLines) {
            maxW = Math.max(maxW, ctx.measureText(l).width + padX * 2 + 6);
          }
          if (!txt.w) txt.w = Math.min(380, Math.max(120, Math.ceil(maxW)));
          const wrapped = wrapTextLines(ctx, txt.text, Math.max(8, txt.w - padX * 2));
          if (!txt.h) txt.h = Math.max(lineH + padY * 2, Math.ceil(wrapped.length * lineH + padY * 2));
        }

        txt._w = txt.w;
        txt._h = txt.h;

        ctx.beginPath();
        ctx.rect(txt.x, txt.y, txt.w, txt.h);
        ctx.clip();

        const wrappedLines = wrapTextLines(ctx, txt.text, Math.max(8, txt.w - padX * 2));
        for (let i = 0; i < wrappedLines.length; i++) {
          const ly = txt.y + padY + i * lineH;
          if (ly > txt.y + txt.h) break;
          ctx.fillText(wrappedLines[i], txt.x + padX, ly);
        }
        ctx.restore();
      }

      function renderPageContent(ctx, note, page, logicalW, logicalH, isInfinite = false, pageIdx = 0, forExport = false, skipGeoInstruments = false) {
        ctx.save();
        ctx.imageSmoothingEnabled = true;
        // Background
        if (isInfinite) {
          const themeVars = (THEMES[state.theme] || THEMES.midnight).vars;
          ctx.fillStyle = themeVars['--canvas-bg'];
          ctx.fillRect(0, 0, logicalW, logicalH);
          ctx.translate(state.panX, state.panY);
          ctx.scale(state.zoom, state.zoom);

          // Subtle infinite dot grid (adaptive spacing when zoomed far out to prevent lag)
          let gridStep = 36;
          while (gridStep * state.zoom < 14) gridStep *= 2;
          const dotSize = Math.max(1.5, 1.5 / Math.min(1, state.zoom));
          const halfDot = dotSize / 2;
          const startX = Math.floor((-state.panX / state.zoom) / gridStep) * gridStep;
          const startY = Math.floor((-state.panY / state.zoom) / gridStep) * gridStep;
          const endX = startX + logicalW / state.zoom + gridStep * 2;
          const endY = startY + logicalH / state.zoom + gridStep * 2;
          ctx.fillStyle = themeVars['--grid-dot'];
          for (let gx = startX; gx < endX; gx += gridStep) {
            for (let gy = startY; gy < endY; gy += gridStep) {
              ctx.fillRect(gx - halfDot, gy - halfDot, dotSize, dotSize);
            }
          }

          // Optional page border lines in Infinite Mode
          if (state.showInfinitePageBorders && !forExport) {
            const gridSpec = getInfinitePageGridSpec();
            const infW = gridSpec.w;
            const infH = gridSpec.h;
            const visLeft = -state.panX / state.zoom;
            const visTop = -state.panY / state.zoom;
            const visRight = visLeft + logicalW / state.zoom;
            const visBottom = visTop + logicalH / state.zoom;
            const colStart = Math.floor(visLeft / infW);
            const colEnd = Math.ceil(visRight / infW);
            const rowStart = Math.floor(visTop / infH);
            const rowEnd = Math.ceil(visBottom / infH);
            const isLightTheme = state.theme === 'paper';

            ctx.save();
            ctx.strokeStyle = isLightTheme ? 'rgba(37, 99, 235, 0.34)' : 'rgba(56, 189, 248, 0.36)';
            ctx.lineWidth = Math.max(1 / state.zoom, 0.75 / state.zoom);
            ctx.setLineDash([10 / state.zoom, 6 / state.zoom]);
            const colStep = Math.max(1, Math.ceil((colEnd - colStart) / 60));
            const rowStep = Math.max(1, Math.ceil((rowEnd - rowStart) / 60));
            const alignedColStart = Math.floor(colStart / colStep) * colStep;
            const alignedRowStart = Math.floor(rowStart / rowStep) * rowStep;
            ctx.beginPath();
            for (let col = alignedColStart; col <= colEnd; col += colStep) {
              const bx = col * infW;
              ctx.moveTo(bx, visTop);
              ctx.lineTo(bx, visBottom);
            }
            for (let row = alignedRowStart; row <= rowEnd; row += rowStep) {
              const by = row * infH;
              ctx.moveTo(visLeft, by);
              ctx.lineTo(visRight, by);
            }
            ctx.stroke();
            ctx.setLineDash([]);

            // Subtle page coordinate tag inside each visible cell
            if (state.zoom >= 0.22) {
              ctx.fillStyle = isLightTheme ? 'rgba(37, 99, 235, 0.42)' : 'rgba(56, 189, 248, 0.42)';
              const fontPx = Math.min(28, Math.max(10, 12 / state.zoom));
              ctx.font = `600 ${fontPx}px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`;
              ctx.textBaseline = 'top';
              const maxCols = Math.min(colEnd, colStart + 20);
              const maxRows = Math.min(rowEnd, rowStart + 20);
              for (let row = rowStart; row < maxRows; row++) {
                for (let col = colStart; col < maxCols; col++) {
                  const tag = `R${row + 1} · C${col + 1}`;
                  ctx.fillText(tag, col * infW + 10 / state.zoom, row * infH + 8 / state.zoom);
                }
              }
            }
            ctx.restore();
          }
        } else {
          ctx.fillStyle = note.pageConfig?.bg || '#161a23';
          ctx.fillRect(0, 0, logicalW, logicalH);

          // Per-page PDF background or repeated PDF/Image Template
          const bgSrc = page.bgDataUrl || note.pageConfig?.templateDataUrl;
          if (bgSrc) {
            const bgImg = getCachedImage(bgSrc);
            if (bgImg && bgImg.complete && bgImg.naturalWidth > 0) {
              ctx.drawImage(bgImg, 0, 0, logicalW, logicalH);
            }
          }
        }

        ensurePageLayers(page);
        const layer = page.layers[0];
        if (layer) {
          const sortedObjs = getSortedLayerObjects(layer);
          const vMinX = isInfinite ? -state.panX / state.zoom - 40 : -Infinity;
          const vMinY = isInfinite ? -state.panY / state.zoom - 40 : -Infinity;
          const vMaxX = isInfinite ? (logicalW - state.panX) / state.zoom + 40 : Infinity;
          const vMaxY = isInfinite ? (logicalH - state.panY) / state.zoom + 40 : Infinity;
          const zRender = isInfinite ? state.zoom : 1;

          for (const entry of sortedObjs) {
            const { kind, obj } = entry;
            if (selDragSkipSet && selDragSkipSet.has(obj.id)) continue;
            if (kind === 'image') {
              const im = getCachedImage(obj.src);
              ctx.save();
              if (obj.rotation) {
                const icx = obj.x + obj.w / 2, icy = obj.y + obj.h / 2;
                ctx.translate(icx, icy);
                ctx.rotate(obj.rotation);
                ctx.translate(-icx, -icy);
              }
              if (im && im.complete && im.naturalWidth > 0) {
                ctx.drawImage(im, obj.x, obj.y, obj.w, obj.h);
              } else {
                ctx.fillStyle = 'rgba(255,255,255,0.06)';
                ctx.fillRect(obj.x, obj.y, obj.w, obj.h);
              }
              ctx.restore();
              if (state.selectedImageId === obj.id) {
                ctx.save();
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2 / zRender;
                ctx.setLineDash([6 / zRender, 4 / zRender]);
                ctx.strokeRect(obj.x, obj.y, obj.w, obj.h);
                ctx.setLineDash([]);
                const hs = 12 / zRender;
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(obj.x + obj.w - hs / 2, obj.y + obj.h - hs / 2, hs, hs);
                const bs = 18 / zRender;
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.arc(obj.x + obj.w, obj.y, bs / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.font = `bold ${Math.round(12 / zRender)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('×', obj.x + obj.w, obj.y + 0.5);
                ctx.restore();
              }
            } else if (kind === 'text') {
              if (state.editingTextCtx?.existing?.id === obj.id) continue;
              ctx.save();
              if (obj.rotation) {
                const tcx = obj.x + (obj.w || obj._w || 60) / 2;
                const tcy = obj.y + (obj.h || obj._h || 24) / 2;
                ctx.translate(tcx, tcy);
                ctx.rotate(obj.rotation);
                ctx.translate(-tcx, -tcy);
              }
              drawTextObject(ctx, obj);
              ctx.restore();
              if (state.selectedItem?.kind === 'text' && state.selectedItem.id === obj.id) {
                ctx.save();
                const pad = 6;
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.5 / zRender;
                ctx.setLineDash([5, 3]);
                ctx.strokeRect(obj.x - pad, obj.y - pad, obj._w + pad * 2, obj._h + pad * 2);
                ctx.setLineDash([]);
                const bs = 16 / zRender;
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.arc(obj.x + obj._w + pad, obj.y - pad, bs / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.font = `bold ${Math.round(11 / zRender)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('×', obj.x + obj._w + pad, obj.y - pad + 0.5);
                ctx.restore();
              }
            } else if (kind === 'eq') {
              const im = getCachedImage(obj.svgDataUrl);
              if (im && im.complete && im.naturalWidth > 0) {
                ctx.save();
                if (obj.rotation) {
                  const ecx = obj.x + obj.w / 2, ecy = obj.y + obj.h / 2;
                  ctx.translate(ecx, ecy);
                  ctx.rotate(obj.rotation);
                  ctx.translate(-ecx, -ecy);
                }
                ctx.drawImage(im, obj.x, obj.y, obj.w, obj.h);
                ctx.restore();
              }
              if (state.selectedItem?.kind === 'eq' && state.selectedItem.id === obj.id) {
                ctx.save();
                const pad = 6;
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1.5 / zRender;
                ctx.setLineDash([5, 3]);
                ctx.strokeRect(obj.x - pad, obj.y - pad, obj.w + pad * 2, obj.h + pad * 2);
                ctx.setLineDash([]);
                const bs = 16 / zRender;
                ctx.fillStyle = '#ef4444';
                ctx.beginPath();
                ctx.arc(obj.x + obj.w + pad, obj.y - pad, bs / 2, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.font = `bold ${Math.round(11 / zRender)}px sans-serif`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText('×', obj.x + obj.w + pad, obj.y - pad + 0.5);
                ctx.restore();
              }
            } else if (kind === 'fill') {
              ctx.save();
              if (obj.rotation) {
                const fcx = obj.x + obj.w / 2, fcy = obj.y + obj.h / 2;
                ctx.translate(fcx, fcy);
                ctx.rotate(obj.rotation);
                ctx.translate(-fcx, -fcy);
              }
              drawFillObject(ctx, obj);
              ctx.restore();
            } else if (kind === 'stroke') {
              if (isInfinite) {
                if (!obj._bbox && obj.points.length > 0) {
                  let sx0 = Infinity, sy0 = Infinity, sx1 = -Infinity, sy1 = -Infinity;
                  for (const pt of obj.points) {
                    if (pt.x < sx0) sx0 = pt.x;
                    if (pt.y < sy0) sy0 = pt.y;
                    if (pt.x > sx1) sx1 = pt.x;
                    if (pt.y > sy1) sy1 = pt.y;
                  }
                  obj._bbox = { x0: sx0 - obj.width, y0: sy0 - obj.width, x1: sx1 + obj.width, y1: sy1 + obj.width };
                }
                const bb = obj._bbox;
                if (bb && (bb.x1 < vMinX || bb.x0 > vMaxX || bb.y1 < vMinY || bb.y0 > vMaxY)) continue;
              }
              drawStroke(ctx, obj);
            } else if (kind === 'dim') {
              drawDimObject(ctx, obj, zRender);
            }
          }
        } // end unified z-order render loop

        // Unified Selection Bounding Box & 4 Corner Control Points (hidden on PDF export)
        if (!forExport && !selDragSkipSet && state.selection && state.selection.pageIdx === pageIdx && state.selection.items.length > 0) {
          const b = getSelectionBounds(page);
          if (b) {
            const z = isInfinite ? state.zoom : 1;
            const lockInfo = getSelectionLockState(page);
            const isSelLocked = lockInfo.allLocked;
            const borderCol = isSelLocked ? '#f59e0b' : '#38bdf8';
            ctx.save();
            ctx.strokeStyle = borderCol;
            ctx.lineWidth = 1.5 / z;
            ctx.setLineDash([6 / z, 4 / z]);
            ctx.strokeRect(b.x, b.y, b.w, b.h);
            ctx.setLineDash([]);

            if (!isSelLocked) {
              // 4 corner resize handles
              const hs = 10 / z;
              const selObjs = getSelectedObjects(page);
              const textOnlySel = selObjs.texts.length > 0 &&
                selObjs.strokes.length === 0 &&
                selObjs.equations.length === 0 &&
                selObjs.images.length === 0 &&
                selObjs.fills.length === 0;
              const corners = [
                [b.x, b.y],
                [b.x + b.w, b.y],
                [b.x, b.y + b.h],
                [b.x + b.w, b.y + b.h]
              ];
              if (textOnlySel) {
                corners.push(
                  [b.x + b.w / 2, b.y],
                  [b.x + b.w / 2, b.y + b.h],
                  [b.x, b.y + b.h / 2],
                  [b.x + b.w, b.y + b.h / 2]
                );
              }
              for (const [cx, cy] of corners) {
                ctx.fillStyle = '#ffffff';
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 2 / z;
                ctx.fillRect(cx - hs / 2, cy - hs / 2, hs, hs);
                ctx.strokeRect(cx - hs / 2, cy - hs / 2, hs, hs);
              }

              // Top-center Rotation Handle (stem + circular grip)
              const rx = b.x + b.w / 2;
              const ry = b.y - 26 / z;
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 1.5 / z;
              ctx.beginPath();
              ctx.moveTo(rx, b.y);
              ctx.lineTo(rx, ry);
              ctx.stroke();

              ctx.fillStyle = '#0f172a';
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 2 / z;
              ctx.beginPath();
              ctx.arc(rx, ry, 7.5 / z, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              // Tiny curved arrow inside rotation handle
              ctx.strokeStyle = '#38bdf8';
              ctx.lineWidth = 1.4 / z;
              ctx.beginPath();
              ctx.arc(rx, ry, 3.6 / z, -Math.PI * 0.75, Math.PI * 0.45);
              ctx.stroke();

              // Live rotation angle readout while dragging rotation handle
              if (activePointer && activePointer.mode === 'sel-rotate') {
                const deg = Math.round((activePointer.lastDelta * 180) / Math.PI);
                ctx.fillStyle = 'rgba(13, 16, 22, 0.9)';
                ctx.strokeStyle = '#38bdf8';
                ctx.lineWidth = 1 / z;
                const pillW = 46 / z, pillH = 20 / z;
                ctx.beginPath();
                ctx.roundRect(rx + 14 / z, ry - pillH / 2, pillW, pillH, 5 / z);
                ctx.fill();
                ctx.stroke();
                ctx.fillStyle = '#38bdf8';
                ctx.font = `600 ${Math.round(11 / z)}px ui-monospace, monospace`;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(`${deg >= 0 ? '+' : ''}${deg}°`, rx + 14 / z + pillW / 2, ry + 0.5);
              }
            }

            // Top-right lock/unlock badge (right beside delete × badge)
            const bs = 18 / z;
            const lx = b.x + b.w - 10 / z;
            const ly = b.y - 14 / z;
            ctx.fillStyle = isSelLocked ? '#f59e0b' : '#1e293b';
            ctx.strokeStyle = isSelLocked ? '#fde68a' : '#64748b';
            ctx.lineWidth = 1.3 / z;
            ctx.beginPath();
            ctx.arc(lx, ly, bs / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
            // Padlock vector icon
            const bw = 7.4 / z, bh = 5.4 / z;
            ctx.fillStyle = isSelLocked ? '#0f172a' : '#e2e8f0';
            ctx.beginPath();
            ctx.roundRect(lx - bw / 2, ly - 0.6 / z, bw, bh, 1.3 / z);
            ctx.fill();
            ctx.strokeStyle = isSelLocked ? '#0f172a' : '#e2e8f0';
            ctx.lineWidth = 1.4 / z;
            ctx.beginPath();
            if (isSelLocked) {
              ctx.arc(lx, ly - 0.9 / z, 2.3 / z, Math.PI, 0, false);
            } else {
              ctx.arc(lx + 0.9 / z, ly - 1.5 / z, 2.3 / z, Math.PI * 1.15, Math.PI * 0.05, false);
            }
            ctx.stroke();

            // Top-right delete badge
            const dx = b.x + b.w + 14 / z;
            const dy = b.y - 14 / z;
            ctx.fillStyle = isSelLocked ? '#475569' : '#ef4444';
            ctx.beginPath();
            ctx.arc(dx, dy, bs / 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = isSelLocked ? '#cbd5e1' : '#ffffff';
            ctx.font = `bold ${Math.round(12 / z)}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('×', dx, dy + 0.5);
            ctx.restore();
          }
        }

        // Box / Lasso Marquee Overlay
        if (activePointer && activePointer.pageIdx === pageIdx) {
          const z = isInfinite ? state.zoom : 1;
          if (activePointer.mode === 'box-select') {
            const rx = Math.min(activePointer.startX, activePointer.curX);
            const ry = Math.min(activePointer.startY, activePointer.curY);
            const rw = Math.abs(activePointer.curX - activePointer.startX);
            const rh = Math.abs(activePointer.curY - activePointer.startY);
            ctx.save();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5 / z;
            ctx.setLineDash([5 / z, 3 / z]);
            ctx.fillRect(rx, ry, rw, rh);
            ctx.strokeRect(rx, ry, rw, rh);
            ctx.restore();
          } else if (activePointer.mode === 'lasso-select' && activePointer.points.length > 1) {
            ctx.save();
            ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
            ctx.strokeStyle = '#38bdf8';
            ctx.lineWidth = 1.5 / z;
            ctx.setLineDash([5 / z, 3 / z]);
            ctx.beginPath();
            ctx.moveTo(activePointer.points[0].x, activePointer.points[0].y);
            for (let i = 1; i < activePointer.points.length; i++) {
              ctx.lineTo(activePointer.points[i].x, activePointer.points[i].y);
            }
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
            ctx.restore();
          }
        }

        if (!forExport && (isInfinite || pageIdx === state.activePageIndex)) {
          const zLive = isInfinite ? state.zoom : 1;
          if (state.dimDraft) {
            drawDimObject(ctx, state.dimDraft, zLive);
          }
          if (state.dimLengthDraft) {
            const ld = state.dimLengthDraft;
            ctx.save();
            ctx.fillStyle = ld.color;
            ctx.strokeStyle = ld.color;
            ctx.lineWidth = 1.2 / zLive;
            ctx.beginPath();
            ctx.arc(ld.x1, ld.y1, 4.5 / zLive, 0, Math.PI * 2);
            ctx.fill();
            if (ld.step === 1 && ld.curPt) {
              ctx.setLineDash([4 / zLive, 3 / zLive]);
              ctx.beginPath();
              ctx.moveTo(ld.x1, ld.y1);
              ctx.lineTo(ld.curPt.x, ld.curPt.y);
              ctx.stroke();
              ctx.setLineDash([]);
              drawDimObject(ctx, {
                kind: 'length',
                x1: ld.x1, y1: ld.y1,
                x2: ld.curPt.x, y2: ld.curPt.y,
                offset: 28,
                color: ld.color,
                fontSize: 12
              }, zLive);
            } else if (ld.step === 2) {
              drawDimObject(ctx, {
                kind: 'length',
                x1: ld.x1, y1: ld.y1,
                x2: ld.x2, y2: ld.y2,
                offset: ld.offset ?? 28,
                color: ld.color,
                fontSize: 12
              }, zLive);
            }
            ctx.restore();
          }
          if (state.dimRadiusDraft) {
            const rd = state.dimRadiusDraft;
            drawDimObject(ctx, {
              kind: 'radius',
              cx: rd.cx, cy: rd.cy,
              px: rd.px, py: rd.py,
              lx: rd.lx, ly: rd.ly,
              color: rd.color,
              fontSize: 12
            }, zLive);
          }
          if (state.dimAngleDraft) {
            const ad = state.dimAngleDraft;
            ctx.save();
            ctx.fillStyle = ad.color;
            ctx.strokeStyle = ad.color;
            ctx.lineWidth = 1.5 / zLive;
            ctx.beginPath();
            ctx.arc(ad.vx, ad.vy, 5 / zLive, 0, Math.PI * 2);
            ctx.fill();
            if (ad.step === 1 && ad.curPt) {
              ctx.setLineDash([4 / zLive, 3 / zLive]);
              ctx.beginPath();
              ctx.moveTo(ad.vx, ad.vy);
              ctx.lineTo(ad.curPt.x, ad.curPt.y);
              ctx.stroke();
              ctx.setLineDash([]);
            } else if (ad.step === 2) {
              ctx.setLineDash([4 / zLive, 3 / zLive]);
              ctx.beginPath();
              ctx.moveTo(ad.vx, ad.vy);
              ctx.lineTo(ad.p1x, ad.p1y);
              ctx.stroke();
              ctx.setLineDash([]);
              if (ad.curPt) {
                const r = Math.max(24, Math.min(64, Math.hypot(ad.p1x - ad.vx, ad.p1y - ad.vy) * 0.45));
                drawDimObject(ctx, {
                  kind: 'angle',
                  vx: ad.vx, vy: ad.vy,
                  p1x: ad.p1x, p1y: ad.p1y,
                  p2x: ad.curPt.x, p2y: ad.curPt.y,
                  r,
                  color: ad.color,
                  fontSize: 12
                }, zLive);
              }
            } else if (ad.step === 3) {
              drawDimObject(ctx, {
                kind: 'angle',
                vx: ad.vx, vy: ad.vy,
                p1x: ad.p1x, p1y: ad.p1y,
                p2x: ad.p2x, p2y: ad.p2y,
                r: ad.r ?? 44,
                reflex: !!ad.reflex,
                color: ad.color,
                fontSize: 12
              }, zLive);
            }
            ctx.restore();
          }
          if (!skipGeoInstruments) drawGeometryInstruments(ctx, isInfinite);

          // Node / Endpoint Edit handles & box-selection overlay
          if (state.tool === 'node-edit') {
            const activeL = getActiveLayer(page);
            const zN = isInfinite ? state.zoom : 1;
            if (activeL && activeL.visible !== false && activeL.strokes) {
              const rN = 4.6 / zN;
              ctx.save();
              for (const st of activeL.strokes) {
                const nodes = getStrokeEditableNodes(st);
                for (const n of nodes) {
                  const isCurveHandle = (n.mode === 'move-curve');
                  const isSelectedNode = state.selectedNodesPageIdx === pageIdx && state.selectedNodes.some(sn => sn.strokeId === st.id && sn.idx === n.idx);
                  ctx.beginPath();
                  ctx.arc(n.x, n.y, isSelectedNode ? rN * 1.4 : rN, 0, Math.PI * 2);
                  ctx.fillStyle = isSelectedNode ? '#f59e0b' : (isCurveHandle ? '#e0f2fe' : '#ffffff');
                  ctx.fill();
                  ctx.lineWidth = (isSelectedNode ? 2.2 : 1.7) / zN;
                  ctx.strokeStyle = isSelectedNode ? '#ffffff' : (isCurveHandle ? '#a855f7' : '#38bdf8');
                  ctx.stroke();
                }
              }
              ctx.restore();
            }
            if (activePointer && activePointer.mode === 'node-edit' && activePointer.pageIdx === pageIdx && activePointer.activeExtGuide) {
              const g = activePointer.activeExtGuide;
              const extPad = 48 / zN;
              const dirSign = ((g.tx - g.fx) * g.ux + (g.ty - g.fy) * g.uy) >= 0 ? 1 : -1;
              const endX = g.tx + g.ux * extPad * dirSign;
              const endY = g.ty + g.uy * extPad * dirSign;
              ctx.save();
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 1.6 / zN;
              ctx.setLineDash([6 / zN, 4 / zN]);
              ctx.beginPath();
              ctx.moveTo(g.fx, g.fy);
              ctx.lineTo(endX, endY);
              ctx.stroke();
              ctx.setLineDash([]);
              // Extension snap indicator dot
              ctx.fillStyle = '#10b981';
              ctx.beginPath();
              ctx.arc(g.tx, g.ty, 4.5 / zN, 0, Math.PI * 2);
              ctx.fill();
              // Compact angle readout pill near endpoint
              const deg = Math.round((Math.atan2(-g.uy, g.ux) * 180) / Math.PI);
              const label = `EXT ${deg}°`;
              ctx.font = `600 ${Math.round(10.5 / zN)}px ui-monospace, monospace`;
              const tw = ctx.measureText(label).width;
              const pw = tw + 10 / zN, ph = 18 / zN;
              const lx = g.tx + 12 / zN, ly = g.ty - 22 / zN;
              ctx.fillStyle = 'rgba(13, 16, 22, 0.88)';
              ctx.strokeStyle = '#10b981';
              ctx.lineWidth = 1 / zN;
              ctx.beginPath();
              ctx.roundRect(lx, ly, pw, ph, 4 / zN);
              ctx.fill();
              ctx.stroke();
              ctx.fillStyle = '#34d399';
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(label, lx + pw / 2, ly + ph / 2 + 0.5 / zN);
              ctx.restore();
            }
            if (activePointer && activePointer.mode === 'node-box-select' && activePointer.pageIdx === pageIdx) {
              const bx = Math.min(activePointer.startX, activePointer.curX);
              const by = Math.min(activePointer.startY, activePointer.curY);
              const bw = Math.abs(activePointer.curX - activePointer.startX);
              const bh = Math.abs(activePointer.curY - activePointer.startY);
              ctx.save();
              ctx.fillStyle = 'rgba(245, 158, 11, 0.14)';
              ctx.strokeStyle = '#f59e0b';
              ctx.lineWidth = 1.5 / zN;
              ctx.setLineDash([5 / zN, 3 / zN]);
              ctx.fillRect(bx, by, bw, bh);
              ctx.strokeRect(bx, by, bw, bh);
              ctx.restore();
            }
          }

          // AutoCAD Quick Trim hover preview highlight
          if (state.tool === 'trim' && state.trimPreview && state.trimPreview.pageIdx === pageIdx && state.trimPreview.points?.length > 1) {
            const zT = isInfinite ? state.zoom : 1;
            const tp = state.trimPreview.points;
            ctx.save();
            ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
            ctx.lineWidth = Math.max(3, 4 / zT);
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.setLineDash([6 / zT, 4 / zT]);
            ctx.beginPath();
            ctx.moveTo(tp[0].x, tp[0].y);
            for (let i = 1; i < tp.length; i++) ctx.lineTo(tp[i].x, tp[i].y);
            ctx.stroke();
            ctx.restore();
          }


        }

        ctx.restore();
      }

      function rebuildOrRenderPages() {
        const note = getActiveNote();
        if (!note) return;

        if (note.mode === 'infinite') {
          el.pageScrollArea.style.display = 'none';
          el.infiniteContainer.style.display = 'block';
          resizeInfiniteCanvas();
        } else {
          el.infiniteContainer.style.display = 'none';
          el.pageScrollArea.style.display = 'flex';
          buildPageModeDOM(note);
        }
      }

      const liveCacheCanvas = document.createElement('canvas');
      let selDragSkipSet = null;
      let selMoveRaf = null;

      function snapshotCanvasToLiveCache(canvas) {
        liveCacheCanvas.width = canvas.width;
        liveCacheCanvas.height = canvas.height;
        const cctx = liveCacheCanvas.getContext('2d');
        cctx.setTransform(1, 0, 0, 1, 0, 0);
        cctx.clearRect(0, 0, liveCacheCanvas.width, liveCacheCanvas.height);
        cctx.drawImage(canvas, 0, 0);
      }

      function renderLiveStrokeWithCache(canvas, stroke, isInfinite) {
        const dpr = window.devicePixelRatio || 1;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(liveCacheCanvas, 0, 0);
        if (isInfinite) {
          ctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
        } else {
          const lw = parseFloat(canvas.dataset.logicalW);
          const lh = parseFloat(canvas.dataset.logicalH);
          const sx = lw > 0 ? canvas.width / lw : dpr * state.zoom;
          const sy = lh > 0 ? canvas.height / lh : dpr * state.zoom;
          ctx.setTransform(sx, 0, 0, sy, 0, 0);
        }
        drawStroke(ctx, stroke);
      }

      function renderBasePageToLiveCache(pageIdx, skipGeoInstruments = true) {
        const note = getActiveNote();
        if (!note) return;
        const dpr = window.devicePixelRatio || 1;
        if (note.mode === 'infinite') {
          const canvas = el.infiniteCanvas;
          liveCacheCanvas.width = canvas.width;
          liveCacheCanvas.height = canvas.height;
          const cctx = liveCacheCanvas.getContext('2d');
          cctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderPageContent(cctx, note, note.pages[0], canvas.width / dpr, canvas.height / dpr, true, 0, false, skipGeoInstruments);
        } else {
          const canvas = el.pageScrollArea.querySelector(`canvas.draw-canvas[data-page-index="${pageIdx}"]`);
          const page = note.pages[pageIdx];
          if (!canvas || !page) return;
          const cfg = note.pageConfig;
          const pw = page.w || cfg.w;
          const ph = page.h || cfg.h;
          liveCacheCanvas.width = canvas.width;
          liveCacheCanvas.height = canvas.height;
          const cctx = liveCacheCanvas.getContext('2d');
          cctx.setTransform(canvas.width / pw, 0, 0, canvas.height / ph, 0, 0);
          renderPageContent(cctx, note, page, pw, ph, false, pageIdx, false, skipGeoInstruments);
        }
      }

      function renderSelMoveFromCache(pageIdx, movingEntries) {
        const note = getActiveNote();
        if (!note) return;
        const isInfinite = note.mode === 'infinite';
        const page = isInfinite ? note.pages[0] : note.pages[pageIdx];
        const canvas = isInfinite
          ? el.infiniteCanvas
          : el.pageScrollArea.querySelector(`canvas.draw-canvas[data-page-index="${pageIdx}"]`);
        if (!canvas || !page) return;
        const dpr = window.devicePixelRatio || 1;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(liveCacheCanvas, 0, 0);
        if (isInfinite) {
          ctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
        } else {
          const lw = parseFloat(canvas.dataset.logicalW);
          const lh = parseFloat(canvas.dataset.logicalH);
          const sx = lw > 0 ? canvas.width / lw : dpr * state.zoom;
          const sy = lh > 0 ? canvas.height / lh : dpr * state.zoom;
          ctx.setTransform(sx, 0, 0, sy, 0, 0);
        }
        ctx.imageSmoothingEnabled = true;
        const zRender = isInfinite ? state.zoom : 1;

        for (const entry of movingEntries) {
          const { kind, obj } = entry;
          if (kind === 'image') {
            const im = getCachedImage(obj.src);
            ctx.save();
            if (obj.rotation) {
              const icx = obj.x + obj.w / 2, icy = obj.y + obj.h / 2;
              ctx.translate(icx, icy); ctx.rotate(obj.rotation); ctx.translate(-icx, -icy);
            }
            if (im && im.complete && im.naturalWidth > 0) ctx.drawImage(im, obj.x, obj.y, obj.w, obj.h);
            ctx.restore();
          } else if (kind === 'text') {
            ctx.save();
            if (obj.rotation) {
              const tcx = obj.x + (obj.w || obj._w || 60) / 2, tcy = obj.y + (obj.h || obj._h || 24) / 2;
              ctx.translate(tcx, tcy); ctx.rotate(obj.rotation); ctx.translate(-tcx, -tcy);
            }
            drawTextObject(ctx, obj);
            ctx.restore();
          } else if (kind === 'eq') {
            const im = obj.svgDataUrl ? getCachedImage(obj.svgDataUrl) : null;
            if (im && im.complete && im.naturalWidth > 0) {
              ctx.save();
              if (obj.rotation) {
                const ecx = obj.x + obj.w / 2, ecy = obj.y + obj.h / 2;
                ctx.translate(ecx, ecy); ctx.rotate(obj.rotation); ctx.translate(-ecx, -ecy);
              }
              ctx.drawImage(im, obj.x, obj.y, obj.w, obj.h);
              ctx.restore();
            }
          } else if (kind === 'fill') {
            ctx.save();
            if (obj.rotation) {
              const fcx = obj.x + obj.w / 2, fcy = obj.y + obj.h / 2;
              ctx.translate(fcx, fcy); ctx.rotate(obj.rotation); ctx.translate(-fcx, -fcy);
            }
            drawFillObject(ctx, obj);
            ctx.restore();
          } else if (kind === 'stroke') {
            drawStroke(ctx, obj);
          } else if (kind === 'dim') {
            drawDimObject(ctx, obj, zRender);
          }
        }

        // Draw live selection bounding box around moved items
        const b = getSelectionBounds(page);
        if (b) {
          ctx.save();
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.5 / zRender;
          ctx.setLineDash([6 / zRender, 4 / zRender]);
          ctx.strokeRect(b.x, b.y, b.w, b.h);
          ctx.setLineDash([]);
          ctx.restore();
        }
        // Draw snap target indicator if snapping while dragging
        if (state.geoSnapPoint) {
          const sp = state.geoSnapPoint;
          ctx.save();
          ctx.strokeStyle = '#facc15';
          ctx.lineWidth = 2 / zRender;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 6 / zRender, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      function renderGeoOverlayFromCache(canvas, isInfinite, liveStroke = null) {
        const dpr = window.devicePixelRatio || 1;
        const ctx = canvas.getContext('2d');
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.drawImage(liveCacheCanvas, 0, 0);
        if (isInfinite) {
          ctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
        } else {
          const lw = parseFloat(canvas.dataset.logicalW);
          const lh = parseFloat(canvas.dataset.logicalH);
          const sx = lw > 0 ? canvas.width / lw : dpr * state.zoom;
          const sy = lh > 0 ? canvas.height / lh : dpr * state.zoom;
          ctx.setTransform(sx, 0, 0, sy, 0, 0);
        }
        if (liveStroke) drawStroke(ctx, liveStroke);
        drawGeometryInstruments(ctx, isInfinite);
      }

      function renderSinglePage(pageIdx, cachedCanvas = null) {
        const note = getActiveNote();
        if (!note) return;
        const dpr = window.devicePixelRatio || 1;
        if (note.mode === 'infinite') {
          const canvas = el.infiniteCanvas;
          const ctx = canvas.getContext('2d');
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          renderPageContent(ctx, note, note.pages[0], canvas.width / dpr, canvas.height / dpr, true, 0);
        } else {
          const canvas = cachedCanvas || el.pageScrollArea.querySelector(`canvas.draw-canvas[data-page-index="${pageIdx}"]`);
          const page = note.pages[pageIdx];
          if (!canvas || !page) return;
          const cfg = note.pageConfig;
          const pw = page.w || cfg.w;
          const ph = page.h || cfg.h;
          const ctx = canvas.getContext('2d');
          ctx.setTransform(canvas.width / pw, 0, 0, canvas.height / ph, 0, 0);
          renderPageContent(ctx, note, page, pw, ph, false, pageIdx);
        }
        if (state.tool === 'laser' || state.laser.points.length > 0 || state.laser.activePages.has(pageIdx)) {
          renderLaserOverlay(pageIdx);
        }
      }

      function renderActiveView() {
        const note = getActiveNote();
        if (!note) return;
        if (note.mode === 'infinite') {
          renderSinglePage(0);
        } else {
          const canvases = el.pageScrollArea.querySelectorAll('canvas.draw-canvas');
          canvases.forEach((canvasEl, idx) => renderSinglePage(idx, canvasEl));
        }
      }

      function resizeInfiniteCanvas() {
        const rect = el.infiniteContainer.getBoundingClientRect();
        const dpr = window.devicePixelRatio || 1;
        el.infiniteCanvas.width = Math.max(1, Math.floor(rect.width * dpr));
        el.infiniteCanvas.height = Math.max(1, Math.floor(rect.height * dpr));
        el.infiniteCanvas.style.width = rect.width + 'px';
        el.infiniteCanvas.style.height = rect.height + 'px';
        if (el.infiniteLaserCanvas) {
          el.infiniteLaserCanvas.width = el.infiniteCanvas.width;
          el.infiniteLaserCanvas.height = el.infiniteCanvas.height;
          el.infiniteLaserCanvas.style.width = rect.width + 'px';
          el.infiniteLaserCanvas.style.height = rect.height + 'px';
        }
        renderActiveView();
      }

      function buildPageModeDOM(note) {
        el.pageScrollArea.style.transform = '';
        el.pageScrollArea.style.transformOrigin = '';
        el.pageScrollArea.innerHTML = '';
        const cfg = note.pageConfig;
        const dpr = window.devicePixelRatio || 1;

        note.pages.forEach((page, idx) => {
          const pw = page.w || cfg.w;
          const ph = page.h || cfg.h;
          const dispW = Math.round(pw * state.zoom);
          const dispH = Math.round(ph * state.zoom);
          const wrapper = document.createElement('div');
          wrapper.className = 'page-wrapper';
          wrapper.style.width = dispW + 'px';
          wrapper.style.height = dispH + 'px';

          const tag = document.createElement('div');
          tag.className = 'page-header-tag';
          tag.textContent = `Page ${idx + 1} / ${note.pages.length}`;
          wrapper.appendChild(tag);

          if (note.pages.length > 1) {
            const delBtn = document.createElement('button');
            delBtn.className = 'page-delete-btn';
            delBtn.textContent = 'Delete Page';
            delBtn.addEventListener('click', () => {
              pushUndoSnapshot();
              note.pages.splice(idx, 1);
              if (state.activePageIndex >= note.pages.length) state.activePageIndex = note.pages.length - 1;
              scheduleSave();
              buildPageModeDOM(note);
            });
            wrapper.appendChild(delBtn);
          }

          const canvas = document.createElement('canvas');
          canvas.className = 'draw-canvas';
          // Cap backing pixel buffer so high zoom in Page Mode stays smooth without bloating GPU/RAM
          const MAX_PAGE_DIM = 3600;
          const MAX_PAGE_AREA = 8000000;
          let bw = Math.max(1, Math.round(dispW * dpr));
          let bh = Math.max(1, Math.round(dispH * dpr));
          const dimScale = Math.min(1, MAX_PAGE_DIM / bw, MAX_PAGE_DIM / bh);
          if (dimScale < 1) {
            bw = Math.max(1, Math.round(bw * dimScale));
            bh = Math.max(1, Math.round(bh * dimScale));
          }
          if (bw * bh > MAX_PAGE_AREA) {
            const areaScale = Math.sqrt(MAX_PAGE_AREA / (bw * bh));
            bw = Math.max(1, Math.round(bw * areaScale));
            bh = Math.max(1, Math.round(bh * areaScale));
          }
          canvas.width = bw;
          canvas.height = bh;
          canvas.style.width = dispW + 'px';
          canvas.style.height = dispH + 'px';
          canvas.dataset.pageIndex = idx;
          canvas.dataset.logicalW = pw;
          canvas.dataset.logicalH = ph;

          const laserCanvas = document.createElement('canvas');
          laserCanvas.className = 'laser-overlay-canvas';
          laserCanvas.width = canvas.width;
          laserCanvas.height = canvas.height;
          laserCanvas.style.width = dispW + 'px';
          laserCanvas.style.height = dispH + 'px';
          laserCanvas.dataset.pageIndex = idx;

          attachCanvasPointerHandlers(canvas, idx);
          wrapper.appendChild(canvas);
          wrapper.appendChild(laserCanvas);
          el.pageScrollArea.appendChild(wrapper);
        });

        const addBar = document.createElement('div');
        addBar.className = 'add-page-bar';
        const addBtn = document.createElement('button');
        addBtn.className = 'btn btn-surface';
        addBtn.innerHTML = '+ Add Page';
        addBtn.addEventListener('click', () => {
          pushUndoSnapshot();
          note.pages.push({ id: uid('page'), strokes: [], images: [] });
          state.activePageIndex = note.pages.length - 1;
          scheduleSave();
          buildPageModeDOM(note);
          el.pageScrollArea.scrollTo({ top: el.pageScrollArea.scrollHeight, behavior: 'smooth' });
        });
        addBar.appendChild(addBtn);
        el.pageScrollArea.appendChild(addBar);

        updateCanvasCursors();
        renderActiveView();
      }

      // =====================================================================
      // 12. POINTER / GRAPHICS TABLET INTERACTION
      // =====================================================================
      let activePointer = null; // { id, mode: 'draw'|'erase'|'pan'|'img-move'|'img-resize', pageIdx, ... }
      let lastPointerType = 'mouse';
      let spaceHeld = false;
      let zHeld = false;
      let spacePanLast = null;
      let zZoomAnchor = null;
      let navRafId = null;
      function commitActiveZZoom() {
        if (activePointer && activePointer.mode === 'z-zoom') {
          if (activePointer.pageZoomStart && typeof activePointer.pendingZoom === 'number') {
            const pz = activePointer.pageZoomStart;
            const docX = (pz.scrollLeft + pz.localX) / pz.origZoom;
            const docY = (pz.scrollTop + pz.localY) / pz.origZoom;
            el.pageScrollArea.style.transform = '';
            el.pageScrollArea.style.transformOrigin = '';
            setZoom(activePointer.pendingZoom);
            el.pageScrollArea.scrollLeft = Math.max(0, docX * state.zoom - pz.localX);
            el.pageScrollArea.scrollTop = Math.max(0, docY * state.zoom - pz.localY);
          } else {
            el.pageScrollArea.style.transform = '';
            el.pageScrollArea.style.transformOrigin = '';
          }
          zZoomAnchor = null;
          activePointer = null;
          return true;
        }
        return false;
      }
      function scheduleNavRender() {
        if (navRafId !== null) return;
        navRafId = requestAnimationFrame(() => {
          navRafId = null;
          renderActiveView();
        });
      }

      function getCanvasPoint(canvas, e, isInfinite, fallbackPressure = 0.5) {
        const rect = canvas.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        const p = (state.pressureEnabled && e.pointerType === 'pen')
          ? (e.pressure > 0 ? e.pressure : fallbackPressure)
          : 0.5;
        if (isInfinite) {
          return {
            x: (sx - state.panX) / state.zoom,
            y: (sy - state.panY) / state.zoom,
            p
          };
        }
        const lw = parseFloat(canvas.dataset.logicalW);
        const lh = parseFloat(canvas.dataset.logicalH);
        if (lw > 0 && lh > 0 && rect.width > 0 && rect.height > 0) {
          return {
            x: (sx / rect.width) * lw,
            y: (sy / rect.height) * lh,
            p
          };
        }
        return {
          x: sx / state.zoom,
          y: sy / state.zoom,
          p
        };
      }

      function attachCanvasPointerHandlers(canvas, fixedPageIdx = null) {
        canvas.addEventListener('pointerdown', (e) => {
          lastPointerType = e.pointerType || 'mouse';
          if (e.pointerType === 'pen' && e.button === 0) {
            e.preventDefault();
          }
          const note = getActiveNote();
          if (!note) return;
          if (state.editingTextCtx) {
            commitTextEditor();
          }
          closePopovers();

          const isInfinite = note.mode === 'infinite';
          const pageIdx = isInfinite ? 0 : fixedPageIdx;
          if (state.activePageIndex !== pageIdx) {
            state.activePageIndex = pageIdx;
            renderLayersPanel();
          }
          const page = ensurePageLayers(note.pages[pageIdx]);
          if (!page) return;
          const activeLayer = getActiveLayer(page);

          // Palm rejection: if Stylus Only is on, ignore touch for drawing (allow mouse & pen)
          if (state.penOnly && e.pointerType === 'touch') {
            return;
          }

          canvas.setPointerCapture(e.pointerId);

          // Middle mouse button or Space+Drag or Pan Tool
          if (zHeld && e.button !== 2) {
            e.preventDefault();
            zZoomAnchor = { clientX: e.clientX, clientY: e.clientY, lastX: e.clientX, lastY: e.clientY };
            activePointer = { id: e.pointerId, mode: 'z-zoom', clientX: e.clientX, clientY: e.clientY, lastX: e.clientX, lastY: e.clientY };
            return;
          }

          if (e.button === 1 || spaceHeld || state.tool === 'pan') {
            spacePanLast = { x: e.clientX, y: e.clientY };
            activePointer = {
              id: e.pointerId,
              mode: 'pan',
              startX: e.clientX,
              startY: e.clientY,
              origPanX: state.panX,
              origPanY: state.panY,
              origScrollLeft: el.pageScrollArea.scrollLeft,
              origScrollTop: el.pageScrollArea.scrollTop
            };
            canvas.classList.add('cursor-panning');
            return;
          }

          if (e.button === 2) return;

          // Ctrl + Drag on viewport to switch highlighter color palette in real time
          if (e.ctrlKey && !e.altKey && state.tool === 'highlighter' && HIGHLIGHTER_SWATCHES.length > 1) {
            e.preventDefault();
            const curHex = (state.highlighter.color || '').toLowerCase();
            const curIdx = Math.max(0, HIGHLIGHTER_SWATCHES.findIndex(h => h.toLowerCase() === curHex));
            const hl = state.highlighter;
            activePointer = {
              id: e.pointerId,
              mode: 'hl-ctrl-switch',
              pageIdx,
              startX: e.clientX,
              startY: e.clientY,
              startIdx: curIdx,
              clientX: e.clientX,
              clientY: e.clientY
            };
            const d = Math.max(3, hl.width * (isInfinite ? state.zoom : 1));
            el.penCursor.style.display = 'block';
            el.penCursor.style.left = e.clientX + 'px';
            el.penCursor.style.top = e.clientY + 'px';
            el.penCursor.style.width = d + 'px';
            el.penCursor.style.height = d + 'px';
            el.penCursor.style.background = hl.color;
            el.penCursor.style.opacity = String(hl.opacity ?? 0.38);
            el.penCursor.style.borderRadius = '3px';
            el.penSizeHud.style.display = 'block';
            el.penSizeHud.style.left = (e.clientX + Math.max(24, d / 2 + 14)) + 'px';
            el.penSizeHud.style.top = (e.clientY - 12) + 'px';
            el.penSizeHud.innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${hl.color};margin-right:6px;vertical-align:middle;border:1px solid rgba(255,255,255,0.45);"></span>Highlighter ${curIdx + 1} · ${hl.width} px`;
            return;
          }

          // Ctrl + Drag on viewport to switch between pens in real time
          if (e.ctrlKey && !e.altKey && state.tool === 'pen' && state.pens.length > 1) {
            e.preventDefault();
            const curIdx = Math.max(0, state.pens.findIndex(p => p.id === state.activePenId));
            const pen = state.pens[curIdx];
            activePointer = {
              id: e.pointerId,
              mode: 'pen-ctrl-switch',
              pageIdx,
              startX: e.clientX,
              startY: e.clientY,
              startIdx: curIdx,
              clientX: e.clientX,
              clientY: e.clientY
            };
            const d = Math.max(3, pen.width * (isInfinite ? state.zoom : 1));
            el.penCursor.style.display = 'block';
            el.penCursor.style.left = e.clientX + 'px';
            el.penCursor.style.top = e.clientY + 'px';
            el.penCursor.style.width = d + 'px';
            el.penCursor.style.height = d + 'px';
            el.penCursor.style.background = pen.color;
            el.penSizeHud.style.display = 'block';
            el.penSizeHud.style.left = (e.clientX + Math.max(24, d / 2 + 14)) + 'px';
            el.penSizeHud.style.top = (e.clientY - 12) + 'px';
            el.penSizeHud.innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${pen.color};margin-right:6px;vertical-align:middle;border:1px solid rgba(255,255,255,0.35);"></span>Pen ${curIdx + 1} · ${pen.width} px`;
            return;
          }

          // Alt + Drag Up/Down on viewport to resize active pen or highlighter thickness in real time
          if (e.altKey && (state.tool === 'pen' || state.tool === 'highlighter')) {
            const pen = state.tool === 'highlighter' ? state.highlighter : (state.pens.find(p => p.id === state.activePenId) || state.pens[0]);
            if (pen) {
              e.preventDefault();
              const isHLResize = (state.tool === 'highlighter');
              activePointer = {
                id: e.pointerId,
                mode: 'pen-alt-resize',
                pageIdx,
                pen,
                isHL: isHLResize,
                startY: e.clientY,
                startW: pen.width,
                clientX: e.clientX,
                clientY: e.clientY
              };
              const d = Math.max(3, pen.width * (isInfinite ? state.zoom : 1));
              el.penCursor.style.display = 'block';
              el.penCursor.style.left = e.clientX + 'px';
              el.penCursor.style.top = e.clientY + 'px';
              el.penCursor.style.width = d + 'px';
              el.penCursor.style.height = d + 'px';
              el.penCursor.style.background = pen.color;
              el.penCursor.style.opacity = isHLResize ? String(pen.opacity ?? 0.38) : '1';
              el.penCursor.style.borderRadius = isHLResize ? '3px' : '50%';
              el.penSizeHud.style.display = 'block';
              el.penSizeHud.style.left = (e.clientX + 24) + 'px';
              el.penSizeHud.style.top = (e.clientY - 12) + 'px';
              el.penSizeHud.textContent = `${pen.width} px`;
              return;
            }
          }

          const pt = getCanvasPoint(canvas, e, isInfinite);
          const z = isInfinite ? state.zoom : 1;

          // 0. Check Geometry Instruments first (no redundant snap-build before hit-test)
          const geoHit = hitTestGeoInstruments(pt, z);
          if (geoHit) {
            if (geoHit.type === 'geo-compass-lock-toggle') {
              state.geoInstruments.compass.locked = !state.geoInstruments.compass.locked;
              renderSinglePage(pageIdx);
              showToast(state.geoInstruments.compass.locked ? 'Compass radius locked' : 'Compass radius unlocked');
              return;
            }
            if (geoHit.type === 'geo-compass-sweep') {
              const pen = state.pens.find(p => p.id === state.activePenId) || state.pens[0];
              if (pen) {
                pushUndoSnapshot();
                // Snapshot page WITHOUT instruments & BEFORE pushing live stroke for 60-120fps sweeping
                renderBasePageToLiveCache(pageIdx, true);
                const comp = state.geoInstruments.compass;
                const a0 = comp.angle;
                const apexPtrAng = Math.atan2(pt.y - comp.cy, pt.x - comp.cx);
                const newStroke = {
                  id: uid('st'),
                  color: pen.color,
                  width: pen.width,
                  points: [{ x: comp.cx + comp.radius * Math.cos(a0), y: comp.cy + comp.radius * Math.sin(a0), p: 0.5 }],
                  geoCenter: { x: comp.cx, y: comp.cy },
                  geoRadius: comp.radius,
                  _bbox: null
                };
                if (!activeLayer.strokes) activeLayer.strokes = [];
                activeLayer.strokes.push(newStroke);
                activePointer = {
                  id: e.pointerId,
                  mode: 'geo-compass-sweep',
                  pageIdx,
                  startAngle: a0,
                  lastAngle: a0,
                  angleOffset: a0 - apexPtrAng,
                  stroke: newStroke,
                  hasCache: true
                };
                return;
              }
            }
            const isRulerDrag = geoHit.type.startsWith('geo-ruler');
            const isCompDrag = geoHit.type.startsWith('geo-compass');
            geoSnapCache = getGeoSnapCandidates(page, null, isRulerDrag, isCompDrag);
            // Snapshot page WITHOUT instruments for instant 60-120fps dragging in both Page & Infinite Mode
            renderBasePageToLiveCache(pageIdx, true);
            activePointer = {
              id: e.pointerId,
              mode: geoHit.type,
              pageIdx,
              startX: pt.x,
              startY: pt.y,
              origRuler: { ...state.geoInstruments.ruler },
              origComp: { ...state.geoInstruments.compass },
              hasCache: true
            };
            return;
          }
          if ((state.tool.startsWith('shape-') || state.tool.startsWith('dim-')) && (!geoSnapCache || geoSnapCache._page !== page)) {
            geoSnapCache = getGeoSnapCandidates(page);
          }

          // CAD Dimension Tools (AutoCAD style)
          if (state.tool === 'dim-length') {
            const pen = state.pens.find(p => p.id === state.activePenId) || state.pens[0];
            const color = pen ? pen.color : '#38bdf8';
            const sPt = snapGeoPoint(pt, page, z);
            if (!state.dimLengthDraft || state.dimLengthDraft.pageIdx !== pageIdx) {
              state.dimLengthDraft = { pageIdx, step: 1, x1: sPt.x, y1: sPt.y, curPt: sPt, color };
              renderSinglePage(pageIdx);
            } else if (state.dimLengthDraft.step === 1) {
              let x2 = sPt.x, y2 = sPt.y;
              if (e.shiftKey) {
                const dx = x2 - state.dimLengthDraft.x1, dy = y2 - state.dimLengthDraft.y1;
                const len = Math.hypot(dx, dy);
                const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
                x2 = state.dimLengthDraft.x1 + len * Math.cos(ang);
                y2 = state.dimLengthDraft.y1 + len * Math.sin(ang);
              }
              if (Math.hypot(x2 - state.dimLengthDraft.x1, y2 - state.dimLengthDraft.y1) >= 4) {
                state.dimLengthDraft.x2 = x2;
                state.dimLengthDraft.y2 = y2;
                state.dimLengthDraft.offset = 28;
                state.dimLengthDraft.step = 2;
                renderSinglePage(pageIdx);
              }
            } else if (state.dimLengthDraft.step === 2) {
              const ld = state.dimLengthDraft;
              pushUndoSnapshot();
              if (!activeLayer.dims) activeLayer.dims = [];
              activeLayer.dims.push({
                id: uid('dim'),
                kind: 'length',
                x1: ld.x1, y1: ld.y1,
                x2: ld.x2, y2: ld.y2,
                offset: ld.offset ?? 28,
                color: ld.color,
                fontSize: 12
              });
              state.dimLengthDraft = null;
              state.geoSnapPoint = null;
              geoSnapCache = null;
              scheduleSave();
              renderSinglePage(pageIdx);
            }
            return;
          }
          if (state.tool === 'dim-radius') {
            const pen = state.pens.find(p => p.id === state.activePenId) || state.pens[0];
            const color = pen ? pen.color : '#38bdf8';
            if (!state.dimRadiusDraft || state.dimRadiusDraft.pageIdx !== pageIdx) {
              const hitCircle = findCircleAtPoint(page, pt, 16 / z);
              if (hitCircle) {
                const ang = Math.atan2(pt.y - hitCircle.cy, pt.x - hitCircle.cx);
                const px = hitCircle.cx + hitCircle.r * Math.cos(ang);
                const py = hitCircle.cy + hitCircle.r * Math.sin(ang);
                state.dimRadiusDraft = {
                  pageIdx,
                  lockedCircle: hitCircle,
                  cx: hitCircle.cx, cy: hitCircle.cy,
                  px, py,
                  lx: pt.x, ly: pt.y,
                  color
                };
                activePointer = {
                  id: e.pointerId,
                  mode: 'dim-radius-circle',
                  pageIdx,
                  hitCircle,
                  color
                };
                renderSinglePage(pageIdx);
                return;
              } else {
                const sPt = snapGeoPoint(pt, page, z);
                state.dimRadiusDraft = {
                  pageIdx,
                  lockedCircle: null,
                  cx: sPt.x, cy: sPt.y,
                  px: sPt.x, py: sPt.y,
                  color
                };
              }
              renderSinglePage(pageIdx);
            } else {
              const rd = state.dimRadiusDraft;
              if (Math.hypot(rd.px - rd.cx, rd.py - rd.cy) >= 4) {
                pushUndoSnapshot();
                if (!activeLayer.dims) activeLayer.dims = [];
                activeLayer.dims.push({
                  id: uid('dim'),
                  kind: 'radius',
                  cx: rd.cx, cy: rd.cy,
                  px: rd.px, py: rd.py,
                  lx: rd.lx, ly: rd.ly,
                  color: rd.color,
                  fontSize: 12
                });
                scheduleSave();
              }
              state.dimRadiusDraft = null;
              state.geoSnapPoint = null;
              geoSnapCache = null;
              renderSinglePage(pageIdx);
            }
            return;
          }
          if (state.tool === 'dim-angle') {
            const pen = state.pens.find(p => p.id === state.activePenId) || state.pens[0];
            const color = pen ? pen.color : '#38bdf8';
            const sPt = snapGeoPoint(pt, page, z);
            if (!state.dimAngleDraft || state.dimAngleDraft.pageIdx !== pageIdx) {
              state.dimAngleDraft = { pageIdx, step: 1, vx: sPt.x, vy: sPt.y, curPt: sPt, color };
              renderSinglePage(pageIdx);
            } else if (state.dimAngleDraft.step === 1) {
              state.dimAngleDraft.p1x = sPt.x;
              state.dimAngleDraft.p1y = sPt.y;
              state.dimAngleDraft.step = 2;
              state.dimAngleDraft.curPt = sPt;
              renderSinglePage(pageIdx);
            } else if (state.dimAngleDraft.step === 2) {
              const ad = state.dimAngleDraft;
              const r = Math.max(24, Math.min(64, Math.min(Math.hypot(ad.p1x - ad.vx, ad.p1y - ad.vy), Math.hypot(sPt.x - ad.vx, sPt.y - ad.vy)) * 0.45));
              ad.p2x = sPt.x;
              ad.p2y = sPt.y;
              ad.r = r;
              ad.reflex = false;
              ad.step = 3;
              renderSinglePage(pageIdx);
            } else if (state.dimAngleDraft.step === 3) {
              const ad = state.dimAngleDraft;
              pushUndoSnapshot();
              if (!activeLayer.dims) activeLayer.dims = [];
              activeLayer.dims.push({
                id: uid('dim'),
                kind: 'angle',
                vx: ad.vx, vy: ad.vy,
                p1x: ad.p1x, p1y: ad.p1y,
                p2x: ad.p2x, p2y: ad.p2y,
                r: ad.r ?? 44,
                reflex: !!ad.reflex,
                color: ad.color,
                fontSize: 12
              });
              state.dimAngleDraft = null;
              state.geoSnapPoint = null;
              geoSnapCache = null;
              scheduleSave();
              renderSinglePage(pageIdx);
            }
            return;
          }

          // Shape Tools (Line, Arrow, Rect, Circle, Ellipse, Triangle, Polygon)
          if (state.tool.startsWith('shape-')) {
            const pen = state.pens.find(p => p.id === state.activePenId) || state.pens[0];
            if (!pen) return;
            const sPt = snapGeoPoint(pt, page, z);
            pushUndoSnapshot();
            snapshotCanvasToLiveCache(canvas);
            const newStroke = buildShapeStroke(state.tool, sPt, sPt, e.shiftKey, pen.color, pen.width, state.polygonSides);
            activePointer = {
              id: e.pointerId,
              mode: 'shape',
              pageIdx,
              tool: state.tool,
              startPt: sPt,
              color: pen.color,
              width: pen.width,
              stroke: newStroke
            };
            renderLiveStrokeWithCache(canvas, newStroke, isInfinite);
            return;
          }

          // Paint Bucket Tool: flood-fill closed stroke region on active layer
          if (state.tool === 'bucket') {
            const fillObj = floodFillStrokesRegion(page, pt.x, pt.y);
            if (fillObj) {
              pushUndoSnapshot();
              if (!activeLayer.fills) activeLayer.fills = [];
              activeLayer.fills.push(fillObj);
              scheduleSave();
              renderSinglePage(pageIdx);
            }
            return;
          }

          // Text Tool: click existing to edit inline, or drag/click to create new MS Word-style textbox
          if (state.tool === 'text') {
            if (!activeLayer.texts) activeLayer.texts = [];
            const hit = [...activeLayer.texts].reverse().find(t =>
              pt.x >= t.x - 6 && pt.x <= t.x + (t.w || t._w || 80) + 6 &&
              pt.y >= t.y - 6 && pt.y <= t.y + (t.h || t._h || 30) + 6
            );
            if (hit) {
              openTextEditor(pageIdx, hit.x, hit.y, e.clientX, e.clientY, hit);
              return;
            }
            activePointer = {
              id: e.pointerId,
              mode: 'text-create',
              pageIdx,
              startX: pt.x,
              startY: pt.y,
              curX: pt.x,
              curY: pt.y,
              clientX: e.clientX,
              clientY: e.clientY
            };
            return;
          }

          // LaTeX Tool: click to create or edit equation
          if (state.tool === 'latex') {
            if (!activeLayer.equations) activeLayer.equations = [];
            const hit = [...activeLayer.equations].reverse().find(eq =>
              pt.x >= eq.x - 6 && pt.x <= eq.x + eq.w + 6 &&
              pt.y >= eq.y - 6 && pt.y <= eq.y + eq.h + 6
            );
            openLatexEditor(pageIdx, pt.x, pt.y, e.clientX, e.clientY, hit || null);
            return;
          }

          // Select / Move / Resize (Single, Box, Lasso)
          if (state.tool === 'select') {
            const hitScale = isInfinite ? state.zoom : 1;

            // 1. Check active selection handles (Delete badge, resize handles, or drag-move)
            const isShiftMulti = e.shiftKey && state.selectMode !== 'lasso';
            if (!isShiftMulti && state.selection && state.selection.pageIdx === pageIdx && state.selection.items.length > 0) {
              const b = getSelectionBounds(page);
              if (b) {
                // Top-right lock/unlock badge (right beside delete × badge)
                if (Math.hypot(pt.x - (b.x + b.w - 10 / hitScale), pt.y - (b.y - 14 / hitScale)) <= 11 / hitScale) {
                  toggleSelectionLock();
                  return;
                }
                // Top-right delete badge
                if (Math.hypot(pt.x - (b.x + b.w + 14 / hitScale), pt.y - (b.y - 14 / hitScale)) <= 11 / hitScale) {
                  deleteCurrentSelection();
                  return;
                }
                const lockInfoPd = getSelectionLockState(page);
                if (!lockInfoPd.allLocked) {
                  const unlocked = (arr) => (arr || []).filter(o => !o.locked);
                  // Top-center rotation handle
                  if (Math.hypot(pt.x - (b.x + b.w / 2), pt.y - (b.y - 26 / hitScale)) <= 12 / hitScale) {
                    pushUndoSnapshot();
                    const objs = getSelectedObjects(page);
                    const rcx = b.x + b.w / 2, rcy = b.y + b.h / 2;
                    activePointer = {
                      id: e.pointerId,
                      mode: 'sel-rotate',
                      pageIdx,
                      cx: rcx,
                      cy: rcy,
                      startAng: Math.atan2(pt.y - rcy, pt.x - rcx),
                      lastDelta: 0,
                      origStrokes: unlocked(objs.strokes).map(s => ({ ref: s, points: s.points.map(p => ({ ...p })), geoCenter: s.geoCenter ? { ...s.geoCenter } : null })),
                      origDims: unlocked(objs.dims).map(d => ({ ref: d, orig: { ...d } })),
                      origTexts: unlocked(objs.texts).map(t => ({ ref: t, x: t.x, y: t.y, w: t.w || t._w || 60, h: t.h || t._h || 24, rotation: t.rotation || 0 })),
                      origEqs: unlocked(objs.equations).map(eq => ({ ref: eq, x: eq.x, y: eq.y, w: eq.w, h: eq.h, rotation: eq.rotation || 0 })),
                      origImgs: unlocked(objs.images).map(im => ({ ref: im, x: im.x, y: im.y, w: im.w, h: im.h, rotation: im.rotation || 0 })),
                      origFills: unlocked(objs.fills).map(fl => ({ ref: fl, x: fl.x, y: fl.y, w: fl.w, h: fl.h, rotation: fl.rotation || 0 }))
                    };
                    return;
                  }
                  // Resize control points (8 handles for text-only, 4 corners otherwise)
                  const objsNow = getSelectedObjects(page);
                  const textOnlyNow = objsNow.texts.length > 0 &&
                    objsNow.strokes.length === 0 &&
                    objsNow.equations.length === 0 &&
                    objsNow.images.length === 0 &&
                    objsNow.fills.length === 0;
                  const corners = [
                    { name: 'tl', x: b.x, y: b.y, ax: b.x + b.w, ay: b.y + b.h },
                    { name: 'tr', x: b.x + b.w, y: b.y, ax: b.x, ay: b.y + b.h },
                    { name: 'bl', x: b.x, y: b.y + b.h, ax: b.x + b.w, ay: b.y },
                    { name: 'br', x: b.x + b.w, y: b.y + b.h, ax: b.x, ay: b.y }
                  ];
                  if (textOnlyNow) {
                    corners.push(
                      { name: 'tm', x: b.x + b.w / 2, y: b.y, ax: b.x, ay: b.y + b.h },
                      { name: 'bm', x: b.x + b.w / 2, y: b.y + b.h, ax: b.x, ay: b.y },
                      { name: 'lm', x: b.x, y: b.y + b.h / 2, ax: b.x + b.w, ay: b.y },
                      { name: 'rm', x: b.x + b.w, y: b.y + b.h / 2, ax: b.x, ay: b.y }
                    );
                  }
                  const hitCorner = corners.find(c => Math.hypot(pt.x - c.x, pt.y - c.y) <= 9 / hitScale);
                  if (hitCorner) {
                    pushUndoSnapshot();
                    const objs = getSelectedObjects(page);
                    activePointer = {
                      id: e.pointerId,
                      mode: 'sel-resize',
                      pageIdx,
                      corner: hitCorner.name,
                      ax: hitCorner.ax,
                      ay: hitCorner.ay,
                      origW: Math.max(16, Math.abs(hitCorner.x - hitCorner.ax)),
                      origH: Math.max(16, Math.abs(hitCorner.y - hitCorner.ay)),
                      origStrokes: unlocked(objs.strokes).map(s => ({ ref: s, width: s.width, points: s.points.map(p => ({ ...p })), geoCenter: s.geoCenter ? { ...s.geoCenter } : null, geoRadius: s.geoRadius })),
                      origDims: unlocked(objs.dims).map(d => ({ ref: d, orig: { ...d } })),
                      origTexts: unlocked(objs.texts).map(t => ({ ref: t, x: t.x, y: t.y, w: t.w || t._w || 160, h: t.h || t._h || 40, fontSize: t.fontSize })),
                      origEqs: unlocked(objs.equations).map(eq => ({ ref: eq, x: eq.x, y: eq.y, w: eq.w, h: eq.h, fontSize: eq.fontSize || 26 })),
                      origFills: unlocked(objs.fills).map(fl => ({ ref: fl, x: fl.x, y: fl.y, w: fl.w, h: fl.h })),
                      origImgs: unlocked(objs.images).map(im => ({ ref: im, x: im.x, y: im.y, w: im.w, h: im.h }))
                    };
                    return;
                  }
                  // Drag inside selection bounds to move all unlocked selected items
                  if (pt.x >= b.x && pt.x <= b.x + b.w && pt.y >= b.y && pt.y <= b.y + b.h) {
                    const objs = getSelectedObjects(page);
                    const mvStrokes = unlocked(objs.strokes);
                    const selStrokeIds = new Set(mvStrokes.map(s => s.id));
                    activePointer = {
                      selStrokeIds,
                      id: e.pointerId,
                      mode: 'sel-move',
                      pageIdx,
                      startX: pt.x,
                      startY: pt.y,
                      startClientX: e.clientX,
                      startClientY: e.clientY,
                      dragThreshold: (e.pointerType === 'pen' || e.pointerType === 'touch') ? 9 : 5,
                      dragging: false,
                      origStrokes: mvStrokes.map(s => ({ ref: s, points: s.points.map(p => ({ ...p })), geoCenter: s.geoCenter ? { ...s.geoCenter } : null })),
                      origTexts: unlocked(objs.texts).map(t => ({ ref: t, x: t.x, y: t.y })),
                      origEqs: unlocked(objs.equations).map(eq => ({ ref: eq, x: eq.x, y: eq.y })),
                      origFills: unlocked(objs.fills).map(fl => ({ ref: fl, x: fl.x, y: fl.y })),
                      origImgs: unlocked(objs.images).map(im => ({ ref: im, x: im.x, y: im.y })),
                      origDims: unlocked(objs.dims).map(d => ({ ref: d, orig: { ...d } }))
                    };
                    return;
                  }
                }
              }
            }

            // 2. Lasso selection
            if (state.selectMode === 'lasso') {
              clearSelection();
              renderBasePageToLiveCache(pageIdx, false);
              activePointer = { id: e.pointerId, mode: 'lasso-select', pageIdx, points: [pt], hasCache: true };
              return;
            }

            // 3. Merged Click / Box Selection: hit-test first; if empty space, start box-select
            let picked = null;
            for (let i = (activeLayer.equations || []).length - 1; i >= 0; i--) {
              const eq = activeLayer.equations[i];
              if (pt.x >= eq.x && pt.x <= eq.x + eq.w && pt.y >= eq.y && pt.y <= eq.y + eq.h) {
                picked = { kind: 'eq', id: eq.id }; break;
              }
            }
            if (!picked) {
              for (let i = (activeLayer.texts || []).length - 1; i >= 0; i--) {
                const t = activeLayer.texts[i];
                const tw = t.w || t._w || 60;
                const th = t.h || t._h || 24;
                if (pt.x >= t.x && pt.x <= t.x + tw && pt.y >= t.y && pt.y <= t.y + th) {
                  picked = { kind: 'text', id: t.id }; break;
                }
              }
            }
            if (!picked) {
              for (let i = (activeLayer.strokes || []).length - 1; i >= 0; i--) {
                const st = activeLayer.strokes[i];
                const tolSq = (st.width * 0.5 + 3 / hitScale) ** 2;
                const pts = st.points;
                let hit = false;
                if (pts.length === 1) {
                  hit = distToSegmentSq(pt.x, pt.y, pts[0].x, pts[0].y, pts[0].x, pts[0].y) <= tolSq;
                } else {
                  for (let j = 0; j < pts.length - 1; j++) {
                    if (distToSegmentSq(pt.x, pt.y, pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y) <= tolSq) {
                      hit = true; break;
                    }
                  }
                }
                if (hit) { picked = { kind: 'stroke', id: st.id }; break; }
              }
            }
            if (!picked) {
              for (let i = (activeLayer.images || []).length - 1; i >= 0; i--) {
                const im = activeLayer.images[i];
                if (pt.x >= im.x && pt.x <= im.x + im.w && pt.y >= im.y && pt.y <= im.y + im.h) {
                  picked = { kind: 'image', id: im.id }; break;
                }
              }
            }
            if (!picked) {
              for (let i = (activeLayer.dims || []).length - 1; i >= 0; i--) {
                const d = activeLayer.dims[i];
                if (hitTestDim(d, pt, 10 / hitScale)) {
                  picked = { kind: 'dim', id: d.id }; break;
                }
              }
            }
            if (!picked) {
              for (let i = (activeLayer.fills || []).length - 1; i >= 0; i--) {
                const fl = activeLayer.fills[i];
                if (pt.x >= fl.x && pt.x <= fl.x + fl.w && pt.y >= fl.y && pt.y <= fl.y + fl.h) {
                  picked = { kind: 'fill', id: fl.id }; break;
                }
              }
            }

            if (isShiftMulti) {
              if (picked) {
                if (state.selection && state.selection.pageIdx === pageIdx) {
                  const idx = state.selection.items.findIndex(it => it.kind === picked.kind && it.id === picked.id);
                  if (idx >= 0) {
                    state.selection.items.splice(idx, 1);
                    if (state.selection.items.length === 0) state.selection = null;
                  } else {
                    state.selection.items.push(picked);
                  }
                } else {
                  state.selection = { pageIdx, items: [picked] };
                }
                updateSelectionBar();
              } else {
                renderBasePageToLiveCache(pageIdx, false);
                activePointer = { id: e.pointerId, mode: 'box-select', pageIdx, startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y, additive: true, hasCache: true };
              }
            } else if (picked) {
              state.selection = { pageIdx, items: [picked] };
              updateSelectionBar();
              if (getSelectionLockState(page).allLocked) {
                renderActiveView();
                return;
              }
              const objs = getSelectedObjects(page);
              activePointer = {
                id: e.pointerId,
                mode: 'sel-move',
                pageIdx,
                startX: pt.x,
                startY: pt.y,
                startClientX: e.clientX,
                startClientY: e.clientY,
                dragThreshold: (e.pointerType === 'pen' || e.pointerType === 'touch') ? 9 : 5,
                dragging: false,
                origStrokes: objs.strokes.map(s => ({ ref: s, points: s.points.map(p => ({ ...p })), geoCenter: s.geoCenter ? { ...s.geoCenter } : null })),
                origTexts: objs.texts.map(t => ({ ref: t, x: t.x, y: t.y })),
                origEqs: objs.equations.map(eq => ({ ref: eq, x: eq.x, y: eq.y })),
                origFills: objs.fills.map(fl => ({ ref: fl, x: fl.x, y: fl.y })),
                origImgs: objs.images.map(im => ({ ref: im, x: im.x, y: im.y })),
                origDims: (objs.dims || []).map(d => ({ ref: d, orig: { ...d } }))
              };
            } else {
              clearSelection();
              renderBasePageToLiveCache(pageIdx, false);
              activePointer = { id: e.pointerId, mode: 'box-select', pageIdx, startX: pt.x, startY: pt.y, curX: pt.x, curY: pt.y, additive: false, hasCache: true };
            }
            renderActiveView();
            return;
          }

          // Eraser
          if (state.tool === 'eraser') {
            pushUndoSnapshot();
            const radius = state.eraserRadius / (isInfinite ? state.zoom : 1);
            const changed = eraseAtSegment(page, pt.x, pt.y, pt.x, pt.y, radius, state.eraserMode);
            activePointer = {
              id: e.pointerId,
              mode: 'erase',
              pageIdx,
              lastX: pt.x,
              lastY: pt.y,
              didChange: changed
            };
            if (changed) renderActiveView();
            return;
          }

          // Dedicated Node / Endpoint Edit tool (single drag, multi-node drag, & box selection)
          if (state.tool === 'node-edit') {
            const hitScale = isInfinite ? state.zoom : 1;
            const hit = findNearestEditableNode(activeLayer, pt, 14 / hitScale);
            if (hit) {
              const alreadySelected = state.selectedNodesPageIdx === pageIdx &&
                state.selectedNodes.some(sn => sn.strokeId === hit.stroke.id && sn.idx === hit.node.idx);
              let moveList;
              if (alreadySelected && state.selectedNodes.length > 0) {
                moveList = state.selectedNodes;
              } else {
                moveList = [{ strokeId: hit.stroke.id, idx: hit.node.idx, mode: hit.node.mode, closed: hit.node.closed }];
                state.selectedNodes = moveList;
                state.selectedNodesPageIdx = pageIdx;
              }
              const excludeIds = new Set(moveList.map(m => m.strokeId));
              geoSnapCache = getGeoSnapCandidates(page, excludeIds);

              const strokeMap = new Map();
              for (const st of (activeLayer.strokes || [])) strokeMap.set(st.id, st);

              const curveStrokes = new Map();
              const arrowMap = new Map();
              const vertexItems = [];
              for (const m of moveList) {
                const st = strokeMap.get(m.strokeId);
                if (!st || !st.points) continue;
                if (m.mode === 'move-curve') {
                  if (!curveStrokes.has(st.id)) {
                    curveStrokes.set(st.id, {
                      stroke: st,
                      origPts: st.points.map(p => ({ ...p })),
                      origGeoCenter: st.geoCenter ? { ...st.geoCenter } : null
                    });
                  }
                } else if (m.mode === 'arrow-end') {
                  const info = detectArrowStrokeInfo(st);
                  if (info) {
                    const key = st.id;
                    let entry = arrowMap.get(key);
                    if (!entry) {
                      entry = { stroke: st, mode: info.mode, x0: info.x0, y0: info.y0, x1: info.x1, y1: info.y1, moveStart: false, moveEnd: false };
                      arrowMap.set(key, entry);
                    }
                    if (m.idx === 'arrow-start') entry.moveStart = true;
                    if (m.idx === 'arrow-end') entry.moveEnd = true;
                  }
                } else if (st.points[m.idx]) {
                  vertexItems.push({
                    stroke: st,
                    idx: m.idx,
                    closed: m.closed,
                    origX: st.points[m.idx].x,
                    origY: st.points[m.idx].y
                  });
                }
              }

              const arrowItemsArr = Array.from(arrowMap.values());
              const extRays = [];
              const addExtRay = (fx, fy, ox, oy) => {
                const vx = ox - fx, vy = oy - fy;
                const len = Math.hypot(vx, vy);
                if (len < 1e-3) return;
                const ux = vx / len, uy = vy / len;
                // Deduplicate identical collinear rays
                if (extRays.some(r => Math.hypot(r.fx - fx, r.fy - fy) < 1 && Math.abs(r.ux * uy - r.uy * ux) < 0.01 && (r.ux * ux + r.uy * uy) > 0.99)) return;
                extRays.push({ fx, fy, ox, oy, ux, uy });
              };
              // Arrows: extend along shaft angle when dragging only start or only end
              for (const a of arrowItemsArr) {
                if (a.moveEnd && !a.moveStart) addExtRay(a.x0, a.y0, a.x1, a.y1);
                else if (a.moveStart && !a.moveEnd) addExtRay(a.x1, a.y1, a.x0, a.y0);
              }
              // Sharp lines / polylines: extend along adjacent fixed segment(s)
              for (const v of vertexItems) {
                const st = v.stroke;
                if (!st.sharp || !st.points || st.points.length < 2) continue;
                const nPts = st.points.length;
                const movingIdxSet = new Set(vertexItems.filter(o => o.stroke === st).map(o => o.idx));
                if (v.closed && movingIdxSet.has(0)) movingIdxSet.add(nPts - 1);
                const maxIdx = v.closed ? nPts - 1 : nPts;
                const neighbors = [];
                if (v.idx > 0) neighbors.push(v.idx - 1);
                else if (v.closed && nPts > 2) neighbors.push(nPts - 2);
                if (v.idx < maxIdx - 1) neighbors.push(v.idx + 1);
                else if (v.closed && nPts > 2) neighbors.push(0);
                for (const ni of neighbors) {
                  if (movingIdxSet.has(ni)) continue;
                  const nb = st.points[ni];
                  if (nb) addExtRay(nb.x, nb.y, v.origX, v.origY);
                }
              }

              activePointer = {
                id: e.pointerId,
                mode: 'node-edit',
                pageIdx,
                startClientX: e.clientX,
                startClientY: e.clientY,
                dragThreshold: (e.pointerType === 'pen' || e.pointerType === 'touch') ? 9 : 5,
                dragging: false,
                origAnchor: { x: hit.node.x, y: hit.node.y },
                vertexItems,
                arrowItems: arrowItemsArr,
                curveItems: Array.from(curveStrokes.values()),
                extRays,
                activeExtGuide: null,
                didMove: false
              };
              renderSinglePage(pageIdx);
              return;
            }

            // Clicked empty canvas -> start box selection for multiple overlapping endpoints
            activePointer = {
              id: e.pointerId,
              mode: 'node-box-select',
              pageIdx,
              startX: pt.x,
              startY: pt.y,
              curX: pt.x,
              curY: pt.y,
              additive: !!e.shiftKey
            };
            if (!e.shiftKey) {
              state.selectedNodes = [];
              state.selectedNodesPageIdx = pageIdx;
            }
            renderSinglePage(pageIdx);
            return;
          }

          // AutoCAD Quick Trim (click or drag across segments)
          if (state.tool === 'trim') {
            pushUndoSnapshot();
            const changed = applyTrimAtPoint(page, activeLayer, pt, 14 / z);
            state.trimPreview = null;
            activePointer = { id: e.pointerId, mode: 'trim', pageIdx, didChange: changed };
            if (changed) renderActiveView();
            return;
          }

          // Laser Pointer (ephemeral fading presentation trail, no undo/save)
          if (state.tool === 'laser') {
            state.laser.pageIdx = pageIdx;
            state.laser.cursorPt = pt;
            state.laser.points.push({ x: pt.x, y: pt.y, t: performance.now(), pageIdx, brk: true });
            activePointer = { id: e.pointerId, mode: 'laser', pageIdx };
            startLaserAnimationLoop();
            renderLaserOverlay(pageIdx);
            return;
          }

          // Pen or Highlighter Drawing
          const isHL = state.tool === 'highlighter';
          const pen = isHL ? state.highlighter : (state.pens.find(p => p.id === state.activePenId) || state.pens[0]);
          if (!pen) return;
          pushUndoSnapshot();
          snapshotCanvasToLiveCache(canvas);
          const snappedPt = snapPointToRuler(pt, z);
          const newStroke = {
            id: uid('st'),
            color: pen.color,
            width: pen.width,
            isHighlighter: isHL || undefined,
            opacity: isHL ? (pen.opacity ?? 0.38) : undefined,
            points: [snappedPt]
          };
          if (!activeLayer.strokes) activeLayer.strokes = [];
          activeLayer.strokes.push(newStroke);
          activePointer = {
            id: e.pointerId,
            mode: 'draw',
            pageIdx,
            stroke: newStroke,
            smoothPt: { x: snappedPt.x, y: snappedPt.y, p: snappedPt.p }
          };
          renderLiveStrokeWithCache(canvas, newStroke, isInfinite);
        });

        canvas.addEventListener('pointermove', (e) => {
          // Only pan when stylus is pressed down with Space held
          if (spaceHeld && activePointer && activePointer.id === e.pointerId && activePointer.mode === 'pan') {
            e.preventDefault();
            el.penCursor.style.display = 'none';
            el.eraserCursor.style.display = 'none';
            if (spacePanLast) {
              const dx = e.clientX - spacePanLast.x;
              const dy = e.clientY - spacePanLast.y;
              if (dx !== 0 || dy !== 0) {
                const note = getActiveNote();
                if (note?.mode === 'infinite') {
                  state.panX += dx;
                  state.panY += dy;
                  scheduleNavRender();
                } else {
                  el.pageScrollArea.scrollLeft -= dx;
                  el.pageScrollArea.scrollTop -= dy;
                }
              }
            }
            spacePanLast = { x: e.clientX, y: e.clientY };
            return;
          }

          // Only zoom when stylus is pressed down with Z held
          if (zHeld && activePointer && activePointer.id === e.pointerId && activePointer.mode === 'z-zoom') {
            e.preventDefault();
            el.penCursor.style.display = 'none';
            el.eraserCursor.style.display = 'none';
            if (!zZoomAnchor) {
              zZoomAnchor = { clientX: e.clientX, clientY: e.clientY, lastX: e.clientX, lastY: e.clientY };
            } else {
              const delta = (e.clientX - zZoomAnchor.lastX) + (zZoomAnchor.lastY - e.clientY);
              zZoomAnchor.lastX = e.clientX;
              zZoomAnchor.lastY = e.clientY;
              if (Math.abs(delta) > 0.25) {
                const factor = Math.exp(delta * 0.0055);
                const baseZoom = (typeof activePointer.pendingZoom === 'number') ? activePointer.pendingZoom : state.zoom;
                const nextZoom = Math.max(0.25, Math.min(4, baseZoom * factor));
                const note = getActiveNote();
                if (note?.mode === 'infinite') {
                  const rect = el.infiniteContainer.getBoundingClientRect();
                  const cx = zZoomAnchor.clientX - rect.left;
                  const cy = zZoomAnchor.clientY - rect.top;
                  const worldX = (cx - state.panX) / state.zoom;
                  const worldY = (cy - state.panY) / state.zoom;
                  state.zoom = nextZoom;
                  state.panX = cx - worldX * state.zoom;
                  state.panY = cy - worldY * state.zoom;
                  updateZoomLabel();
                  scheduleNavRender();
                } else {
                  // GPU-accelerated CSS preview during Page Mode drag (commit crisp DOM rebuild on pointerup)
                  if (!activePointer.pageZoomStart) {
                    const rect = el.pageScrollArea.getBoundingClientRect();
                    activePointer.pageZoomStart = {
                      origZoom: state.zoom,
                      localX: zZoomAnchor.clientX - rect.left,
                      localY: zZoomAnchor.clientY - rect.top,
                      scrollLeft: el.pageScrollArea.scrollLeft,
                      scrollTop: el.pageScrollArea.scrollTop
                    };
                  }
                  const pz = activePointer.pageZoomStart;
                  activePointer.pendingZoom = nextZoom;
                  const ratio = nextZoom / pz.origZoom;
                  el.pageScrollArea.style.transformOrigin = `${pz.scrollLeft + pz.localX}px ${pz.scrollTop + pz.localY}px`;
                  el.pageScrollArea.style.transform = `scale(${ratio})`;
                  el.zoomLabel.textContent = Math.round(nextZoom * 100) + '%';
                }
              }
            }
            return;
          }
          if (activePointer && activePointer.id === e.pointerId && activePointer.mode === 'hl-ctrl-switch') {
            e.preventDefault();
            const delta = (activePointer.startY - e.clientY) + (e.clientX - activePointer.startX);
            const steps = Math.round(delta / 72);
            const n = HIGHLIGHTER_SWATCHES.length;
            const nextIdx = ((activePointer.startIdx + steps) % n + n) % n;
            const nextHex = HIGHLIGHTER_SWATCHES[nextIdx];
            if (state.highlighter.color !== nextHex) {
              state.highlighter.color = nextHex;
              el.highlighterSwatch.style.background = nextHex;
            }
            const hl = state.highlighter;
            const note = getActiveNote();
            const zCur = note?.mode === 'infinite' ? state.zoom : 1;
            const d = Math.max(3, hl.width * zCur);
            el.penCursor.style.display = 'block';
            el.penCursor.style.left = activePointer.clientX + 'px';
            el.penCursor.style.top = activePointer.clientY + 'px';
            el.penCursor.style.width = d + 'px';
            el.penCursor.style.height = d + 'px';
            el.penCursor.style.background = hl.color;
            el.penCursor.style.opacity = String(hl.opacity ?? 0.38);
            el.penCursor.style.borderRadius = '3px';
            el.penSizeHud.style.display = 'block';
            el.penSizeHud.style.left = (activePointer.clientX + Math.max(24, d / 2 + 14)) + 'px';
            el.penSizeHud.style.top = (activePointer.clientY - 12) + 'px';
            el.penSizeHud.innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:${hl.color};margin-right:6px;vertical-align:middle;border:1px solid rgba(255,255,255,0.45);"></span>Highlighter ${nextIdx + 1} · ${hl.width} px`;
            return;
          }

          if (activePointer && activePointer.id === e.pointerId && activePointer.mode === 'pen-ctrl-switch') {
            e.preventDefault();
            const delta = (activePointer.startY - e.clientY) + (e.clientX - activePointer.startX);
            const steps = Math.round(delta / 72);
            const n = state.pens.length;
            const nextIdx = ((activePointer.startIdx + steps) % n + n) % n;
            const pen = state.pens[nextIdx];
            if (pen && state.activePenId !== pen.id) {
              state.activePenId = pen.id;
              renderPensBar();
            }
            if (pen) {
              const note = getActiveNote();
              const zCur = note?.mode === 'infinite' ? state.zoom : 1;
              const d = Math.max(3, pen.width * zCur);
              el.penCursor.style.display = 'block';
              el.penCursor.style.left = activePointer.clientX + 'px';
              el.penCursor.style.top = activePointer.clientY + 'px';
              el.penCursor.style.width = d + 'px';
              el.penCursor.style.height = d + 'px';
              el.penCursor.style.background = pen.color;
              el.penSizeHud.style.display = 'block';
              el.penSizeHud.style.left = (activePointer.clientX + Math.max(24, d / 2 + 14)) + 'px';
              el.penSizeHud.style.top = (activePointer.clientY - 12) + 'px';
              el.penSizeHud.innerHTML = `<span style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${pen.color};margin-right:6px;vertical-align:middle;border:1px solid rgba(255,255,255,0.35);"></span>Pen ${nextIdx + 1} · ${pen.width} px`;
            }
            return;
          }

          if (activePointer && activePointer.id === e.pointerId && activePointer.mode === 'pen-alt-resize') {
            e.preventDefault();
            const dy = activePointer.startY - e.clientY;
            const minW = activePointer.isHL ? 6 : 1;
            const maxW = activePointer.isHL ? 44 : 36;
            const stepMult = activePointer.isHL ? 1 : 2;
            const nextW = Math.max(minW, Math.min(maxW, Math.round((activePointer.startW + dy * 0.05) * stepMult) / stepMult));
            activePointer.pen.width = nextW;
            const note = getActiveNote();
            const zCur = note?.mode === 'infinite' ? state.zoom : 1;
            const d = Math.max(3, nextW * zCur);
            el.penCursor.style.display = 'block';
            el.penCursor.style.left = activePointer.clientX + 'px';
            el.penCursor.style.top = activePointer.clientY + 'px';
            el.penCursor.style.width = d + 'px';
            el.penCursor.style.height = d + 'px';
            el.penCursor.style.background = activePointer.pen.color;
            el.penCursor.style.opacity = activePointer.isHL ? String(activePointer.pen.opacity ?? 0.38) : '1';
            el.penCursor.style.borderRadius = activePointer.isHL ? '3px' : '50%';
            el.penSizeHud.style.display = 'block';
            el.penSizeHud.style.left = (activePointer.clientX + Math.max(24, d / 2 + 14)) + 'px';
            el.penSizeHud.style.top = (activePointer.clientY - 12) + 'px';
            el.penSizeHud.textContent = `${nextW} px`;
            if (!activePointer.isHL) {
              const activeBtn = el.pensContainer.querySelector('.pen-btn.active .pen-size-label');
              if (activeBtn) activeBtn.textContent = nextW;
            }
            return;
          }

          // Update custom pen, highlighter, or eraser cursor
          if ((state.tool === 'pen' || state.tool === 'highlighter') && !spaceHeld) {
            const isHL = state.tool === 'highlighter';
            const pen = isHL ? state.highlighter : (state.pens.find(p => p.id === state.activePenId) || state.pens[0]);
            if (pen) {
              const d = Math.max(3, pen.width * state.zoom);
              el.penCursor.style.display = 'block';
              el.penCursor.style.left = e.clientX + 'px';
              el.penCursor.style.top = e.clientY + 'px';
              el.penCursor.style.width = d + 'px';
              el.penCursor.style.height = d + 'px';
              el.penCursor.style.background = pen.color;
              el.penCursor.style.opacity = isHL ? String(pen.opacity ?? 0.38) : '1';
              el.penCursor.style.borderRadius = isHL ? '3px' : '50%';
            }
            el.eraserCursor.style.display = 'none';
          } else if (state.tool === 'eraser' && !spaceHeld) {
            el.penCursor.style.display = 'none';
            el.eraserCursor.style.display = 'block';
            el.eraserCursor.style.left = e.clientX + 'px';
            el.eraserCursor.style.top = e.clientY + 'px';
            const d = state.eraserRadius * 2;
            el.eraserCursor.style.width = d + 'px';
            el.eraserCursor.style.height = d + 'px';
          } else {
            el.penCursor.style.display = 'none';
            el.eraserCursor.style.display = 'none';
          }

          if (!activePointer && state.tool === 'trim') {
            const note = getActiveNote();
            const isInf = note?.mode === 'infinite';
            const pgIdx = isInf ? 0 : fixedPageIdx;
            const pg = note?.pages[pgIdx];
            if (pg) {
              const activeL = getActiveLayer(pg);
              const p = getCanvasPoint(canvas, e, isInf);
              const res = findTrimTarget(pg, activeL, p, 14 / (isInf ? state.zoom : 1));
              const nextPrev = res ? { pageIdx: pgIdx, points: res.previewPts } : null;
              const hadPrev = !!state.trimPreview;
              state.trimPreview = nextPrev;
              if (hadPrev || nextPrev) renderSinglePage(pgIdx);
            }
            return;
          }

          if (!activePointer && state.tool === 'laser') {
            const note = getActiveNote();
            const isInf = note?.mode === 'infinite';
            const pgIdx = isInf ? 0 : fixedPageIdx;
            const prevPg = state.laser.pageIdx;
            state.laser.pageIdx = pgIdx;
            state.laser.cursorPt = getCanvasPoint(canvas, e, isInf);
            if (prevPg !== pgIdx) renderLaserOverlay(prevPg);
            renderLaserOverlay(pgIdx);
            return;
          }

          if (!activePointer && state.tool.startsWith('shape-')) {
            const note = getActiveNote();
            const isInf = note?.mode === 'infinite';
            const pgIdx = isInf ? 0 : fixedPageIdx;
            const pg = note?.pages[pgIdx];
            if (pg) {
              const p = getCanvasPoint(canvas, e, isInf);
              const zH = isInf ? state.zoom : 1;
              if (!geoSnapCache || geoSnapCache._page !== pg) geoSnapCache = getGeoSnapCandidates(pg);
              snapGeoPoint(p, pg, zH);
              renderSinglePage(pgIdx);
            }
            return;
          }

          if (!activePointer && state.tool.startsWith('dim-')) {
            const note = getActiveNote();
            const isInf = note?.mode === 'infinite';
            const pgIdx = isInf ? 0 : fixedPageIdx;
            const pg = note?.pages[pgIdx];
            if (pg) {
              const p = getCanvasPoint(canvas, e, isInf);
              const zH = isInf ? state.zoom : 1;
              if (!geoSnapCache || geoSnapCache._page !== pg) geoSnapCache = getGeoSnapCandidates(pg);

              if (state.tool === 'dim-length' && state.dimLengthDraft && state.dimLengthDraft.pageIdx === pgIdx) {
                const ld = state.dimLengthDraft;
                if (ld.step === 1) {
                  let cur = snapGeoPoint(p, pg, zH);
                  if (e.shiftKey) {
                    const dx = cur.x - ld.x1, dy = cur.y - ld.y1;
                    const len = Math.hypot(dx, dy);
                    const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
                    cur = { x: ld.x1 + len * Math.cos(ang), y: ld.y1 + len * Math.sin(ang) };
                  }
                  ld.curPt = cur;
                } else if (ld.step === 2) {
                  state.geoSnapPoint = null;
                  const dx = ld.x2 - ld.x1, dy = ld.y2 - ld.y1;
                  const len = Math.hypot(dx, dy) || 1;
                  const nx = -dy / len, ny = dx / len;
                  ld.offset = (p.x - ld.x1) * nx + (p.y - ld.y1) * ny;
                }
                renderSinglePage(pgIdx);
                return;
              }
              if (state.tool === 'dim-radius' && state.dimRadiusDraft && state.dimRadiusDraft.pageIdx === pgIdx) {
                const rd = state.dimRadiusDraft;
                if (rd.lockedCircle) {
                  state.geoSnapPoint = null;
                  const ang = Math.atan2(p.y - rd.cy, p.x - rd.cx);
                  rd.px = rd.cx + rd.lockedCircle.r * Math.cos(ang);
                  rd.py = rd.cy + rd.lockedCircle.r * Math.sin(ang);
                  rd.lx = p.x;
                  rd.ly = p.y;
                } else {
                  const sPt = snapGeoPoint(p, pg, zH);
                  rd.px = sPt.x;
                  rd.py = sPt.y;
                }
                renderSinglePage(pgIdx);
                return;
              }
              if (state.tool === 'dim-angle' && state.dimAngleDraft && state.dimAngleDraft.pageIdx === pgIdx) {
                const ad = state.dimAngleDraft;
                if (ad.step === 1 || ad.step === 2) {
                  ad.curPt = snapGeoPoint(p, pg, zH);
                } else if (ad.step === 3) {
                  state.geoSnapPoint = null;
                  ad.r = Math.max(18, Math.hypot(p.x - ad.vx, p.y - ad.vy));
                  const a1 = Math.atan2(ad.p1y - ad.vy, ad.p1x - ad.vx);
                  const a2 = Math.atan2(ad.p2y - ad.vy, ad.p2x - ad.vx);
                  const aC = Math.atan2(p.y - ad.vy, p.x - ad.vx);
                  let diff = a2 - a1;
                  while (diff > Math.PI) diff -= Math.PI * 2;
                  while (diff < -Math.PI) diff += Math.PI * 2;
                  let dCur = aC - a1;
                  while (dCur > Math.PI) dCur -= Math.PI * 2;
                  while (dCur < -Math.PI) dCur += Math.PI * 2;
                  const inMinor = diff >= 0 ? (dCur >= 0 && dCur <= diff) : (dCur <= 0 && dCur >= diff);
                  ad.reflex = !inMinor;
                }
                renderSinglePage(pgIdx);
                return;
              }

              // Hover snap preview before first click on any dim tool
              snapGeoPoint(p, pg, zH);
              renderSinglePage(pgIdx);
              return;
            }
          }
          if (!activePointer || activePointer.id !== e.pointerId) return;
          const note = getActiveNote();
          if (!note) return;
          const isInfinite = note.mode === 'infinite';

          if (activePointer.mode === 'z-zoom') {
            commitActiveZZoom();
            return;
          }

          if (activePointer.mode === 'pan') {
            const dx = e.clientX - activePointer.startX;
            const dy = e.clientY - activePointer.startY;
            if (isInfinite) {
              state.panX = activePointer.origPanX + dx;
              state.panY = activePointer.origPanY + dy;
              scheduleNavRender();
            } else {
              el.pageScrollArea.scrollLeft = activePointer.origScrollLeft - dx;
              el.pageScrollArea.scrollTop = activePointer.origScrollTop - dy;
            }
            return;
          }

          const page = note.pages[activePointer.pageIdx];
          if (!page) return;

          if (activePointer.mode === 'node-box-select') {
            const pt = getCanvasPoint(canvas, e, isInfinite);
            activePointer.curX = pt.x;
            activePointer.curY = pt.y;
            renderSinglePage(activePointer.pageIdx);
            return;
          }

          if (activePointer.mode === 'node-edit') {
            if (!activePointer.dragging) {
              if (Math.hypot(e.clientX - activePointer.startClientX, e.clientY - activePointer.startClientY) < activePointer.dragThreshold) {
                return;
              }
              activePointer.dragging = true;
              pushUndoSnapshot();
            }
            const pt = getCanvasPoint(canvas, e, isInfinite);
            const z = isInfinite ? state.zoom : 1;
            let snapped = snapGeoPoint(pt, page, z);
            activePointer.activeExtGuide = null;

            // Extension snapping along original line / arrow angle
            const extRays = activePointer.extRays || [];
            if (extRays.length > 0) {
              const extTol = 12 / z;
              const ox0 = activePointer.origAnchor.x;
              const oy0 = activePointer.origAnchor.y;
              let bestRay = null;
              let bestPerp = extTol;
              let bestProj = 0;
              for (const ray of extRays) {
                // Evaluate cursor offset relative to the ray passing through the anchor point
                const vx = pt.x - ox0;
                const vy = pt.y - oy0;
                const perp = Math.abs(vx * (-ray.uy) + vy * ray.ux);
                if (perp < bestPerp) {
                  bestPerp = perp;
                  bestRay = ray;
                  bestProj = vx * ray.ux + vy * ray.uy;
                }
              }
              if (bestRay) {
                const extX = ox0 + bestRay.ux * bestProj;
                const extY = oy0 + bestRay.uy * bestProj;
                const objSnap = state.geoSnapPoint;
                const hasHardObjSnap = objSnap && objSnap.kind !== 'stroke';
                if (hasHardObjSnap) {
                  const snapPerp = Math.abs((snapped.x - ox0) * (-bestRay.uy) + (snapped.y - oy0) * bestRay.ux);
                  if (snapPerp <= 2 / z) {
                    activePointer.activeExtGuide = {
                      fx: bestRay.fx, fy: bestRay.fy,
                      ox: bestRay.ox, oy: bestRay.oy,
                      tx: bestRay.ox + (snapped.x - ox0),
                      ty: bestRay.oy + (snapped.y - oy0),
                      ux: bestRay.ux, uy: bestRay.uy
                    };
                  }
                } else {
                  snapped = { x: extX, y: extY, p: pt.p };
                  state.geoSnapPoint = { x: extX, y: extY, kind: 'extension' };
                  activePointer.activeExtGuide = {
                    fx: bestRay.fx, fy: bestRay.fy,
                    ox: bestRay.ox, oy: bestRay.oy,
                    tx: bestRay.ox + (extX - ox0),
                    ty: bestRay.oy + (extY - oy0),
                    ux: bestRay.ux, uy: bestRay.uy
                  };
                }
              }
            }

            const dx = snapped.x - activePointer.origAnchor.x;
            const dy = snapped.y - activePointer.origAnchor.y;
            for (const c of activePointer.curveItems) {
              const st = c.stroke;
              for (let i = 0; i < st.points.length; i++) {
                st.points[i].x = c.origPts[i].x + dx;
                st.points[i].y = c.origPts[i].y + dy;
              }
              if (c.origGeoCenter && st.geoCenter) {
                st.geoCenter.x = c.origGeoCenter.x + dx;
                st.geoCenter.y = c.origGeoCenter.y + dy;
              }
              st._bbox = null;
            }
            for (const a of (activePointer.arrowItems || [])) {
              const nx0 = a.moveStart ? a.x0 + dx : a.x0;
              const ny0 = a.moveStart ? a.y0 + dy : a.y0;
              const nx1 = a.moveEnd ? a.x1 + dx : a.x1;
              const ny1 = a.moveEnd ? a.y1 + dy : a.y1;
              a.stroke.arrowMeta = { mode: a.mode, x0: nx0, y0: ny0, x1: nx1, y1: ny1 };
              a.stroke.points = rebuildArrowStrokePoints(nx0, ny0, nx1, ny1, a.mode, a.stroke.width);
              a.stroke._bbox = null;
            }
            for (const v of activePointer.vertexItems) {
              const st = v.stroke;
              st.points[v.idx].x = v.origX + dx;
              st.points[v.idx].y = v.origY + dy;
              if (v.closed && v.idx === 0 && st.points.length > 1) {
                st.points[st.points.length - 1].x = v.origX + dx;
                st.points[st.points.length - 1].y = v.origY + dy;
              }
              st._bbox = null;
            }
            if (Math.hypot(dx, dy) > 0.1) activePointer.didMove = true;
            renderSinglePage(activePointer.pageIdx);
            return;
          }

          if (activePointer.mode === 'trim') {
            const pt = getCanvasPoint(canvas, e, isInfinite);
            const z = isInfinite ? state.zoom : 1;
            const activeL = getActiveLayer(page);
            if (applyTrimAtPoint(page, activeL, pt, 14 / z)) {
              activePointer.didChange = true;
              renderSinglePage(activePointer.pageIdx);
            }
            return;
          }

          if (activePointer.mode === 'laser') {
            const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
            const z = isInfinite ? state.zoom : 1;
            const nowL = performance.now();
            const lPts = state.laser.points;
            const lastBefore = lPts[lPts.length - 1];
            const tStart = lastBefore && lastBefore.pageIdx === activePointer.pageIdx ? Math.min(lastBefore.t, nowL) : nowL;
            const count = events.length || 1;
            for (let ei = 0; ei < count; ei++) {
              const ev = events[ei] || e;
              const pt = getCanvasPoint(canvas, ev, isInfinite);
              const tEv = count > 1 ? tStart + ((nowL - tStart) * (ei + 1)) / count : nowL;
              const last = lPts[lPts.length - 1];
              if (!last || last.brk || Math.hypot(pt.x - last.x, pt.y - last.y) >= 1.0 / z) {
                lPts.push({ x: pt.x, y: pt.y, t: tEv, pageIdx: activePointer.pageIdx });
              }
              state.laser.cursorPt = pt;
            }
            state.laser.pageIdx = activePointer.pageIdx;
            startLaserAnimationLoop();
            renderLaserOverlay(activePointer.pageIdx);
            return;
          }

          if (activePointer.mode === 'draw') {
            const events = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
            const outerP = e.pressure > 0 ? e.pressure : 0.5;
            const zDraw = isInfinite ? state.zoom : 1;
            const sm = activePointer.smoothPt;
            const minStep = 2.2 / zDraw;
            let added = false;
            for (const ev of events) {
              const raw = getCanvasPoint(canvas, ev, isInfinite, outerP);
              const snapped = snapPointToRuler(raw, zDraw);
              const wasSnappedToRuler = (snapped.x !== raw.x || snapped.y !== raw.y);
              let outPt;
              if (wasSnappedToRuler || !sm) {
                outPt = snapped;
                if (sm) { sm.x = snapped.x; sm.y = snapped.y; sm.p = snapped.p; }
              } else {
                const d = Math.hypot(snapped.x - sm.x, snapped.y - sm.y);
                if (d < 0.7 / zDraw) continue;
                const alpha = Math.min(0.85, Math.max(0.26, d / (11 / zDraw)));
                sm.x = sm.x + (snapped.x - sm.x) * alpha;
                sm.y = sm.y + (snapped.y - sm.y) * alpha;
                sm.p = sm.p * 0.65 + (snapped.p ?? 0.5) * 0.35;
                outPt = { x: sm.x, y: sm.y, p: sm.p };
              }
              const pts = activePointer.stroke.points;
              const last = pts[pts.length - 1];
              if (!last || Math.hypot(outPt.x - last.x, outPt.y - last.y) >= minStep) {
                pts.push(outPt);
                added = true;
              }
            }
            if (added) {
              activePointer.stroke._bbox = null;
              renderLiveStrokeWithCache(canvas, activePointer.stroke, isInfinite);
            }
            return;
          }

          if (activePointer.mode === 'erase') {
            const pt = getCanvasPoint(canvas, e, isInfinite);
            const radius = state.eraserRadius / (isInfinite ? state.zoom : 1);
            if (eraseAtSegment(page, activePointer.lastX, activePointer.lastY, pt.x, pt.y, radius, state.eraserMode)) {
              activePointer.didChange = true;
              renderSinglePage(activePointer.pageIdx);
            }
            activePointer.lastX = pt.x;
            activePointer.lastY = pt.y;
            return;
          }

          const pt = getCanvasPoint(canvas, e, isInfinite);
          const z = isInfinite ? state.zoom : 1;
          if (activePointer.mode === 'text-create') {
            activePointer.curX = pt.x;
            activePointer.curY = pt.y;
            renderSinglePage(activePointer.pageIdx);
            const pctx = canvas.getContext('2d');
            pctx.save();
            const dpr = window.devicePixelRatio || 1;
            if (isInfinite) {
              pctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
            } else {
              const lw = parseFloat(canvas.dataset.logicalW);
              const lh = parseFloat(canvas.dataset.logicalH);
              pctx.setTransform(lw > 0 ? canvas.width / lw : dpr * state.zoom, 0, 0, lh > 0 ? canvas.height / lh : dpr * state.zoom, 0, 0);
            }
            const rx = Math.min(activePointer.startX, pt.x);
            const ry = Math.min(activePointer.startY, pt.y);
            const rw = Math.abs(pt.x - activePointer.startX);
            const rh = Math.abs(pt.y - activePointer.startY);
            pctx.strokeStyle = '#38bdf8';
            pctx.lineWidth = 1.5 / z;
            pctx.setLineDash([5 / z, 3 / z]);
            pctx.strokeRect(rx, ry, rw, rh);
            pctx.restore();
            return;
          }

          if (activePointer && activePointer.mode === 'dim-radius-circle' && state.dimRadiusDraft) {
            const rd = state.dimRadiusDraft;
            const ang = Math.atan2(pt.y - rd.cy, pt.x - rd.cx);
            rd.px = rd.cx + rd.lockedCircle.r * Math.cos(ang);
            rd.py = rd.cy + rd.lockedCircle.r * Math.sin(ang);
            rd.lx = pt.x;
            rd.ly = pt.y;
            renderSinglePage(activePointer.pageIdx);
            return;
          }

          if (activePointer && activePointer.mode === 'dim-drag') {
            const snapped = snapGeoPoint(pt, page, z);
            if (activePointer.tool === 'dim-length') {
              let x2 = snapped.x, y2 = snapped.y;
              if (e.shiftKey) {
                const dx = x2 - activePointer.startPt.x, dy = y2 - activePointer.startPt.y;
                const len = Math.hypot(dx, dy);
                const ang = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
                x2 = activePointer.startPt.x + len * Math.cos(ang);
                y2 = activePointer.startPt.y + len * Math.sin(ang);
              }
              state.dimDraft = {
                kind: 'length',
                x1: activePointer.startPt.x, y1: activePointer.startPt.y,
                x2, y2,
                offset: 28,
                color: activePointer.color,
                fontSize: 12
              };
            } else {
              state.dimDraft = {
                kind: 'radius',
                cx: activePointer.startPt.x, cy: activePointer.startPt.y,
                px: snapped.x, py: snapped.y,
                color: activePointer.color,
                fontSize: 12
              };
            }
            renderSinglePage(activePointer.pageIdx);
            return;
          }

          if (activePointer.mode === 'shape') {
            const snapped = snapGeoPoint(pt, page, z);
            activePointer.stroke = buildShapeStroke(
              activePointer.tool,
              activePointer.startPt,
              snapped,
              e.shiftKey,
              activePointer.color,
              activePointer.width,
              state.polygonSides
            );
            renderLiveStrokeWithCache(canvas, activePointer.stroke, isInfinite);
            if (state.geoSnapPoint) {
              const dpr = window.devicePixelRatio || 1;
              const sctx = canvas.getContext('2d');
              sctx.save();
              if (isInfinite) {
                sctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
              } else {
                const lw = parseFloat(canvas.dataset.logicalW);
                const lh = parseFloat(canvas.dataset.logicalH);
                sctx.setTransform(lw > 0 ? canvas.width / lw : dpr * state.zoom, 0, 0, lh > 0 ? canvas.height / lh : dpr * state.zoom, 0, 0);
              }
              sctx.strokeStyle = state.geoSnapPoint.kind === 'center' ? '#e879f9' : (state.geoSnapPoint.kind === 'intersection' ? '#f59e0b' : (state.geoSnapPoint.kind === 'stroke' ? '#38bdf8' : '#22c55e'));
              sctx.lineWidth = 2 / z;
              sctx.beginPath();
              sctx.arc(state.geoSnapPoint.x, state.geoSnapPoint.y, 7 / z, 0, Math.PI * 2);
              sctx.stroke();
              if (state.geoSnapPoint.kind === 'center') {
                const cr = 5 / z;
                sctx.beginPath();
                sctx.moveTo(state.geoSnapPoint.x - cr, state.geoSnapPoint.y); sctx.lineTo(state.geoSnapPoint.x + cr, state.geoSnapPoint.y);
                sctx.moveTo(state.geoSnapPoint.x, state.geoSnapPoint.y - cr); sctx.lineTo(state.geoSnapPoint.x, state.geoSnapPoint.y + cr);
                sctx.stroke();
              }
              sctx.restore();
            }
            return;
          }
          if (activePointer.mode.startsWith('geo-')) {
            const dx = pt.x - activePointer.startX;
            const dy = pt.y - activePointer.startY;
            const { ruler, compass } = state.geoInstruments;
            if (activePointer.mode === 'geo-ruler-move') {
              let mdx = dx, mdy = dy;
              if (e.shiftKey) {
                if (!activePointer.orthoAxis && Math.hypot(dx, dy) > 4 / z) {
                  activePointer.orthoAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
                }
                if (activePointer.orthoAxis === 'x') {
                  mdy = 0;
                } else if (activePointer.orthoAxis === 'y') {
                  mdx = 0;
                } else if (Math.abs(dx) >= Math.abs(dy)) {
                  mdy = 0;
                } else {
                  mdx = 0;
                }
              } else {
                activePointer.orthoAxis = null;
              }
              const rawOrigin = { x: activePointer.origRuler.x + mdx, y: activePointer.origRuler.y + mdy, p: 0.5 };
              const snapped = snapGeoPoint(rawOrigin, page, z);
              ruler.x = snapped.x;
              ruler.y = snapped.y;
            } else if (activePointer.mode === 'geo-ruler-transform') {
              const snapped = snapGeoPoint(pt, page, z);
              let targetLen = ruler.length;
              let ang = ruler.angle;
              const snapRulerLen = (rawPx) => {
                if (state.geoSnapPoint) {
                  return Math.max(1 * PX_PER_CM, Math.min(40 * PX_PER_CM, rawPx));
                }
                const cm = Math.round((rawPx / PX_PER_CM) * 2) / 2;
                return Math.max(1, Math.min(40, cm)) * PX_PER_CM;
              };
              if (ruler.lockedAngle && !ruler.lockedLength) {
                const cosA = Math.cos(ruler.angle), sinA = Math.sin(ruler.angle);
                const proj = (snapped.x - ruler.x) * cosA + (snapped.y - ruler.y) * sinA;
                targetLen = snapRulerLen(proj);
                ruler.length = targetLen;
              } else {
                const dist = Math.hypot(snapped.x - ruler.x, snapped.y - ruler.y);
                targetLen = ruler.lockedLength
                  ? ruler.length
                  : snapRulerLen(dist);
                if (!ruler.lockedLength) {
                  ruler.length = targetLen;
                }
                if (!ruler.lockedAngle) {
                  ang = Math.atan2(snapped.y - ruler.y, snapped.x - ruler.x);
                  if (e.shiftKey) ang = Math.round(ang / (Math.PI / 12)) * (Math.PI / 12);
                  ruler.angle = ang;
                }
              }
              if (document.activeElement !== el.geoRulerAngleInput) {
                el.geoRulerAngleInput.value = Math.round(getSignedRulerDeg(ang));
              }
              if (document.activeElement !== el.geoRulerLengthInput) {
                el.geoRulerLengthInput.value = Math.round((targetLen / PX_PER_CM) * 10) / 10;
              }
            } else if (activePointer.mode === 'geo-compass-center') {
              let mdx = dx, mdy = dy;
              if (e.shiftKey) {
                if (!activePointer.orthoAxis && Math.hypot(dx, dy) > 4 / z) {
                  activePointer.orthoAxis = Math.abs(dx) >= Math.abs(dy) ? 'x' : 'y';
                }
                if (activePointer.orthoAxis === 'x') {
                  mdy = 0;
                } else if (activePointer.orthoAxis === 'y') {
                  mdx = 0;
                } else if (Math.abs(dx) >= Math.abs(dy)) {
                  mdy = 0;
                } else {
                  mdx = 0;
                }
              } else {
                activePointer.orthoAxis = null;
              }
              const rawCenter = { x: activePointer.origComp.cx + mdx, y: activePointer.origComp.cy + mdy, p: 0.5 };
              const snapped = snapGeoPoint(rawCenter, page, z);
              compass.cx = snapped.x;
              compass.cy = snapped.y;
            } else if (activePointer.mode === 'geo-compass-resize') {
              const snapped = snapGeoPoint(pt, page, z);
              if (!compass.locked) {
                compass.radius = Math.max(18, Math.hypot(snapped.x - compass.cx, snapped.y - compass.cy));
              }
              let cAng = Math.atan2(snapped.y - compass.cy, snapped.x - compass.cx);
              if (e.shiftKey) cAng = Math.round(cAng / (Math.PI / 12)) * (Math.PI / 12);
              compass.angle = cAng;
            } else if (activePointer.mode === 'geo-compass-sweep') {
              const ang = Math.atan2(pt.y - compass.cy, pt.x - compass.cx) + activePointer.angleOffset;
              let delta = ang - activePointer.lastAngle;
              while (delta > Math.PI) delta -= Math.PI * 2;
              while (delta < -Math.PI) delta += Math.PI * 2;
              const steps = Math.max(1, Math.ceil(Math.abs(delta) / 0.08));
              for (let i = 1; i <= steps; i++) {
                const a = activePointer.lastAngle + (delta * i) / steps;
                activePointer.stroke.points.push({
                  x: compass.cx + compass.radius * Math.cos(a),
                  y: compass.cy + compass.radius * Math.sin(a),
                  p: 0.5
                });
              }
              activePointer.lastAngle = ang;
              compass.angle = ang;
              activePointer.stroke._bbox = null;
              if (activePointer.hasCache) {
                renderGeoOverlayFromCache(canvas, isInfinite, activePointer.stroke);
              } else {
                renderSinglePage(activePointer.pageIdx);
              }
              return;
            }
            if (activePointer.hasCache) {
              renderGeoOverlayFromCache(canvas, isInfinite, null);
            } else {
              renderSinglePage(activePointer.pageIdx);
            }
            return;
          }
          if (activePointer.mode === 'box-select') {
            activePointer.curX = pt.x;
            activePointer.curY = pt.y;
            if (activePointer.hasCache) {
              const dpr = window.devicePixelRatio || 1;
              const mctx = canvas.getContext('2d');
              mctx.setTransform(1, 0, 0, 1, 0, 0);
              mctx.drawImage(liveCacheCanvas, 0, 0);
              if (isInfinite) {
                mctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
              } else {
                const lw = parseFloat(canvas.dataset.logicalW);
                const lh = parseFloat(canvas.dataset.logicalH);
                mctx.setTransform(lw > 0 ? canvas.width / lw : dpr * state.zoom, 0, 0, lh > 0 ? canvas.height / lh : dpr * state.zoom, 0, 0);
              }
              const rx = Math.min(activePointer.startX, activePointer.curX);
              const ry = Math.min(activePointer.startY, activePointer.curY);
              const rw = Math.abs(activePointer.curX - activePointer.startX);
              const rh = Math.abs(activePointer.curY - activePointer.startY);
              mctx.save();
              mctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
              mctx.strokeStyle = '#38bdf8';
              mctx.lineWidth = 1.5 / z;
              mctx.setLineDash([5 / z, 3 / z]);
              mctx.fillRect(rx, ry, rw, rh);
              mctx.strokeRect(rx, ry, rw, rh);
              mctx.restore();
            } else {
              renderSinglePage(activePointer.pageIdx);
            }
          } else if (activePointer.mode === 'lasso-select') {
            const last = activePointer.points[activePointer.points.length - 1];
            if (!last || Math.hypot(pt.x - last.x, pt.y - last.y) >= 4) {
              activePointer.points.push(pt);
              if (activePointer.hasCache && activePointer.points.length > 1) {
                const dpr = window.devicePixelRatio || 1;
                const mctx = canvas.getContext('2d');
                mctx.setTransform(1, 0, 0, 1, 0, 0);
                mctx.drawImage(liveCacheCanvas, 0, 0);
                if (isInfinite) {
                  mctx.setTransform(dpr * state.zoom, 0, 0, dpr * state.zoom, state.panX * dpr, state.panY * dpr);
                } else {
                  const lw = parseFloat(canvas.dataset.logicalW);
                  const lh = parseFloat(canvas.dataset.logicalH);
                  mctx.setTransform(lw > 0 ? canvas.width / lw : dpr * state.zoom, 0, 0, lh > 0 ? canvas.height / lh : dpr * state.zoom, 0, 0);
                }
                mctx.save();
                mctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
                mctx.strokeStyle = '#38bdf8';
                mctx.lineWidth = 1.5 / z;
                mctx.setLineDash([5 / z, 3 / z]);
                mctx.beginPath();
                mctx.moveTo(activePointer.points[0].x, activePointer.points[0].y);
                for (let i = 1; i < activePointer.points.length; i++) {
                  mctx.lineTo(activePointer.points[i].x, activePointer.points[i].y);
                }
                mctx.closePath();
                mctx.fill();
                mctx.stroke();
                mctx.restore();
              } else {
                renderSinglePage(activePointer.pageIdx);
              }
            }
          } else if (activePointer.mode === 'sel-rotate') {
            const ap = activePointer;
            const curAng = Math.atan2(pt.y - ap.cy, pt.x - ap.cx);
            let delta = curAng - ap.startAng;
            if (e.shiftKey) {
              delta = Math.round(delta / (Math.PI / 12)) * (Math.PI / 12);
            }
            ap.lastDelta = delta;
            const cosA = Math.cos(delta), sinA = Math.sin(delta);

            ap.origStrokes.forEach(o => {
              for (let i = 0; i < o.ref.points.length; i++) {
                const rp = rotatePointAround(o.points[i].x, o.points[i].y, ap.cx, ap.cy, cosA, sinA);
                o.ref.points[i].x = rp.x;
                o.ref.points[i].y = rp.y;
              }
              if (o.geoCenter) {
                o.ref.geoCenter = rotatePointAround(o.geoCenter.x, o.geoCenter.y, ap.cx, ap.cy, cosA, sinA);
              }
              o.ref._bbox = null;
            });
            (ap.origDims || []).forEach(o => {
              Object.assign(o.ref, o.orig);
              rotateDimAround(o.ref, o.orig, ap.cx, ap.cy, cosA, sinA);
            });
            ap.origTexts.forEach(o => {
              const rc = rotatePointAround(o.x + o.w / 2, o.y + o.h / 2, ap.cx, ap.cy, cosA, sinA);
              o.ref.x = rc.x - o.w / 2;
              o.ref.y = rc.y - o.h / 2;
              o.ref.rotation = o.rotation + delta;
            });
            ap.origEqs.forEach(o => {
              const rc = rotatePointAround(o.x + o.w / 2, o.y + o.h / 2, ap.cx, ap.cy, cosA, sinA);
              o.ref.x = rc.x - o.w / 2;
              o.ref.y = rc.y - o.h / 2;
              o.ref.rotation = o.rotation + delta;
            });
            ap.origImgs.forEach(o => {
              const rc = rotatePointAround(o.x + o.w / 2, o.y + o.h / 2, ap.cx, ap.cy, cosA, sinA);
              o.ref.x = rc.x - o.w / 2;
              o.ref.y = rc.y - o.h / 2;
              o.ref.rotation = o.rotation + delta;
            });
            (ap.origFills || []).forEach(o => {
              const rc = rotatePointAround(o.x + o.w / 2, o.y + o.h / 2, ap.cx, ap.cy, cosA, sinA);
              o.ref.x = rc.x - o.w / 2;
              o.ref.y = rc.y - o.h / 2;
              o.ref.rotation = o.rotation + delta;
            });
            scheduleSelPageRender(ap.pageIdx);
          } else if (activePointer.mode === 'sel-move') {
            if (!activePointer.dragging) {
              if (Math.hypot(e.clientX - activePointer.startClientX, e.clientY - activePointer.startClientY) < activePointer.dragThreshold) {
                return;
              }
              activePointer.dragging = true;
              pushUndoSnapshot();
              // Build one-time background cache excluding moving objects for smooth 60-120fps dragging
              const mvIds = new Set();
              const mvEntries = [];
              activePointer.origStrokes.forEach(o => { mvIds.add(o.ref.id); mvEntries.push({ kind: 'stroke', obj: o.ref, z: o.ref.z || 0 }); });
              activePointer.origTexts.forEach(o => { mvIds.add(o.ref.id); mvEntries.push({ kind: 'text', obj: o.ref, z: o.ref.z || 0 }); });
              activePointer.origEqs.forEach(o => { mvIds.add(o.ref.id); mvEntries.push({ kind: 'eq', obj: o.ref, z: o.ref.z || 0 }); });
              (activePointer.origFills || []).forEach(o => { mvIds.add(o.ref.id); mvEntries.push({ kind: 'fill', obj: o.ref, z: o.ref.z || 0 }); });
              activePointer.origImgs.forEach(o => { mvIds.add(o.ref.id); mvEntries.push({ kind: 'image', obj: o.ref, z: o.ref.z || 0 }); });
              (activePointer.origDims || []).forEach(o => { mvIds.add(o.ref.id); mvEntries.push({ kind: 'dim', obj: o.ref, z: o.ref.z || 0 }); });
              mvEntries.sort((a, b) => (a.z || 0) - (b.z || 0));
              activePointer.movingEntries = mvEntries;
              activePointer.hasMoveCache = true;
              selDragSkipSet = mvIds;
              try {
                renderBasePageToLiveCache(activePointer.pageIdx, false);
              } finally {
                selDragSkipSet = null;
              }
              // Lazy geo-snap cache: only compute when dragging 1-4 geometric/short strokes
              if (activePointer.origStrokes.length > 0 && activePointer.origStrokes.length <= 4) {
                const wantsSnap = activePointer.origStrokes.some(o => o.geoCenter || (o.ref.sharp && o.points.length <= 16));
                if (wantsSnap) {
                  const dragNote = getActiveNote();
                  const dragPage = dragNote?.pages[activePointer.pageIdx];
                  if (dragPage) {
                    const exclIds = activePointer.selStrokeIds || new Set(activePointer.origStrokes.map(o => o.ref.id));
                    geoSnapCache = getGeoSnapCandidates(dragPage, exclIds);
                  }
                }
              }
            }
            let dx = pt.x - activePointer.startX;
            let dy = pt.y - activePointer.startY;
            // Snap key anchor points (circle center or sharp vertices) of dragged geo figures to nearby snap targets
            if (geoSnapCache && activePointer.origStrokes.length > 0 && activePointer.origStrokes.length <= 4) {
              const anchors = [];
              for (const o of activePointer.origStrokes) {
                if (o.geoCenter) anchors.push(o.geoCenter);
                if (o.ref.sharp && o.points.length <= 16) {
                  for (const p of o.points) anchors.push(p);
                } else if (o.points.length > 0) {
                  anchors.push(o.points[0], o.points[o.points.length - 1]);
                }
              }
              const snapTol = 12 / z;
              let bestDist = snapTol;
              let bestSnap = null;
              let bestOffset = null;
              for (const a of anchors) {
                const movedA = { x: a.x + dx, y: a.y + dy };
                for (const c of geoSnapCache.pts) {
                  const d = Math.hypot(movedA.x - c.x, movedA.y - c.y);
                  if (d < bestDist) {
                    bestDist = d;
                    bestSnap = c;
                    bestOffset = { ox: c.x - movedA.x, oy: c.y - movedA.y };
                  }
                }
              }
              if (bestOffset) {
                dx += bestOffset.ox;
                dy += bestOffset.oy;
                state.geoSnapPoint = bestSnap;
              } else {
                state.geoSnapPoint = null;
              }
            } else {
              state.geoSnapPoint = null;
            }
            activePointer.origStrokes.forEach(o => {
              for (let i = 0; i < o.ref.points.length; i++) {
                o.ref.points[i].x = o.points[i].x + dx;
                o.ref.points[i].y = o.points[i].y + dy;
              }
              if (o.geoCenter) {
                o.ref.geoCenter = { x: o.geoCenter.x + dx, y: o.geoCenter.y + dy };
              }
              o.ref._bbox = null;
            });
            activePointer.origTexts.forEach(o => { o.ref.x = o.x + dx; o.ref.y = o.y + dy; });
            activePointer.origEqs.forEach(o => { o.ref.x = o.x + dx; o.ref.y = o.y + dy; });
            (activePointer.origFills || []).forEach(o => { o.ref.x = o.x + dx; o.ref.y = o.y + dy; });
            activePointer.origImgs.forEach(o => { o.ref.x = o.x + dx; o.ref.y = o.y + dy; });
            (activePointer.origDims || []).forEach(o => {
              Object.assign(o.ref, o.orig);
              moveDimBy(o.ref, dx, dy);
            });
            if (activePointer.hasMoveCache && activePointer.movingEntries) {
              if (!selMoveRaf) {
                const pIdx = activePointer.pageIdx;
                const mvE = activePointer.movingEntries;
                selMoveRaf = requestAnimationFrame(() => {
                  selMoveRaf = null;
                  if (activePointer && activePointer.mode === 'sel-move' && activePointer.hasMoveCache) {
                    renderSelMoveFromCache(pIdx, mvE);
                  }
                });
              }
            } else {
              scheduleSelPageRender(activePointer.pageIdx);
            }
          } else if (activePointer.mode === 'sel-resize') {
            const ap = activePointer;
            const rawW = ap.corner.includes('r') ? (pt.x - ap.ax) : (ap.ax - pt.x);
            const rawH = ap.corner.includes('b') ? (pt.y - ap.ay) : (ap.ay - pt.y);
            const textOnly = ap.origTexts.length > 0 &&
              ap.origStrokes.length === 0 &&
              ap.origEqs.length === 0 &&
              ap.origImgs.length === 0 &&
              (ap.origFills || []).length === 0 &&
              (ap.origDims || []).length === 0;
            let sx, sy, su;
            if (textOnly) {
              const lockX = ap.corner === 'tm' || ap.corner === 'bm';
              const lockY = ap.corner === 'lm' || ap.corner === 'rm';
              sx = lockX ? 1 : Math.max(24 / ap.origW, rawW / ap.origW);
              sy = lockY ? 1 : Math.max(20 / ap.origH, rawH / ap.origH);
              su = 1;
            } else {
              const minScale = Math.max(16 / ap.origW, 16 / ap.origH);
              const scale = Math.max(minScale, Math.max(rawW / ap.origW, rawH / ap.origH));
              sx = scale;
              sy = scale;
              su = scale;
            }

            ap.origStrokes.forEach(o => {
              for (let i = 0; i < o.ref.points.length; i++) {
                o.ref.points[i].x = ap.ax + (o.points[i].x - ap.ax) * sx;
                o.ref.points[i].y = ap.ay + (o.points[i].y - ap.ay) * sy;
              }
              if (o.geoCenter) {
                o.ref.geoCenter = { x: ap.ax + (o.geoCenter.x - ap.ax) * sx, y: ap.ay + (o.geoCenter.y - ap.ay) * sy };
                if (typeof o.geoRadius === 'number') o.ref.geoRadius = o.geoRadius * su;
              }
              o.ref.width = Math.max(0.8, o.width * su);
              o.ref._bbox = null;
            });
            ap.origTexts.forEach(o => {
              o.ref.x = ap.ax + (o.x - ap.ax) * sx;
              o.ref.y = ap.ay + (o.y - ap.ay) * sy;
              o.ref.w = Math.max(24, o.w * sx);
              o.ref.h = Math.max(20, o.h * sy);
              o.ref._w = o.ref.w;
              o.ref._h = o.ref.h;
            });
            ap.origEqs.forEach(o => {
              o.ref.x = ap.ax + (o.x - ap.ax) * sx;
              o.ref.y = ap.ay + (o.y - ap.ay) * sy;
              o.ref.w = Math.max(16, o.w * sx);
              o.ref.h = Math.max(12, o.h * sy);
              o.ref.fontSize = Math.max(8, Math.round(o.fontSize * su));
            });
            ap.origImgs.forEach(o => {
              o.ref.x = ap.ax + (o.x - ap.ax) * sx;
              o.ref.y = ap.ay + (o.y - ap.ay) * sy;
              o.ref.w = Math.max(16, o.w * sx);
              o.ref.h = Math.max(16, o.h * sy);
            });
            (ap.origDims || []).forEach(o => {
              scaleDimFrom(o.ref, o.orig, ap.ax, ap.ay, sx, sy, su);
            });
            (ap.origFills || []).forEach(o => {
              o.ref.x = ap.ax + (o.x - ap.ax) * sx;
              o.ref.y = ap.ay + (o.y - ap.ay) * sy;
              o.ref.w = Math.max(8, o.w * sx);
              o.ref.h = Math.max(8, o.h * sy);
            });
            scheduleSelPageRender(activePointer.pageIdx);
          }
        });

        function pointInPolygon(px, py, poly) {
          let inside = false;
          for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
            const xi = poly[i].x, yi = poly[i].y;
            const xj = poly[j].x, yj = poly[j].y;
            const intersect = ((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi + 1e-9) + xi);
            if (intersect) inside = !inside;
          }
          return inside;
        }

        function endPointer(e) {
          if (!activePointer || activePointer.id !== e.pointerId) return;
          canvas.classList.remove('cursor-panning');
          if (commitActiveZZoom()) {
            return;
          }
          const note = getActiveNote();
          const page = note?.pages[activePointer.pageIdx];

          if (activePointer.mode === 'hl-ctrl-switch') {
            el.penSizeHud.style.display = 'none';
            dbSetSetting('highlighter', state.highlighter);
            updateToolbarUI();
            activePointer = null;
            return;
          }

          if (activePointer.mode === 'pen-ctrl-switch') {
            el.penSizeHud.style.display = 'none';
            updateToolbarUI();
            activePointer = null;
            return;
          }

          if (activePointer.mode === 'node-box-select') {
            const x1 = Math.min(activePointer.startX, activePointer.curX);
            const y1 = Math.min(activePointer.startY, activePointer.curY);
            const x2 = Math.max(activePointer.startX, activePointer.curX);
            const y2 = Math.max(activePointer.startY, activePointer.curY);
            const pg = note.pages[activePointer.pageIdx];
            const activeL = pg ? getActiveLayer(pg) : null;
            if (activeL && (x2 - x1 > 2 || y2 - y1 > 2)) {
              const picked = activePointer.additive ? [...state.selectedNodes] : [];
              for (const st of (activeL.strokes || [])) {
                const nodes = getStrokeEditableNodes(st);
                for (const n of nodes) {
                  if (n.x >= x1 && n.x <= x2 && n.y >= y1 && n.y <= y2) {
                    if (!picked.some(sn => sn.strokeId === st.id && sn.idx === n.idx)) {
                      picked.push({ strokeId: st.id, idx: n.idx, mode: n.mode, closed: n.closed });
                    }
                  }
                }
              }
              state.selectedNodes = picked;
              state.selectedNodesPageIdx = activePointer.pageIdx;
            }
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'node-edit') {
            if (activePointer.didMove && activePointer.dragging) {
              scheduleSave();
            }
            state.geoSnapPoint = null;
            geoSnapCache = null;
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'trim') {
            if (activePointer.didChange) {
              scheduleSave();
            } else {
              state.undoStack.pop();
            }
            state.trimPreview = null;
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'laser') {
            activePointer = null;
            return;
          }

          if (activePointer.mode === 'pen-alt-resize') {
            el.penSizeHud.style.display = 'none';
            if (activePointer.isHL) {
              dbSetSetting('highlighter', state.highlighter);
            } else {
              dbSetSetting('pens', state.pens);
            }
            updateToolbarUI();
            activePointer = null;
            return;
          }

          if (activePointer.mode === 'text-create' && page) {
            const dragW = Math.abs(activePointer.curX - activePointer.startX);
            const dragH = Math.abs(activePointer.curY - activePointer.startY);
            const bx = dragW > 18 ? Math.min(activePointer.startX, activePointer.curX) : activePointer.startX;
            const by = dragH > 18 ? Math.min(activePointer.startY, activePointer.curY) : activePointer.startY;
            const bw = dragW > 18 ? Math.max(60, dragW) : 220;
            const bh = dragH > 18 ? Math.max(32, dragH) : 56;
            const pIdx = activePointer.pageIdx;
            const cx = activePointer.clientX;
            const cy = activePointer.clientY;
            activePointer = null;
            renderSinglePage(pIdx);
            openTextEditor(pIdx, bx, by, cx, cy, null, bw, bh);
            return;
          }

          if (activePointer.mode === 'dim-radius-circle' && page) {
            const rd = state.dimRadiusDraft;
            state.dimRadiusDraft = null;
            state.geoSnapPoint = null;
            geoSnapCache = null;
            const layer = getActiveLayer(page);
            if (layer && rd && Math.hypot(rd.px - rd.cx, rd.py - rd.cy) >= 4) {
              pushUndoSnapshot();
              if (!layer.dims) layer.dims = [];
              layer.dims.push({
                id: uid('dim'),
                kind: 'radius',
                cx: rd.cx, cy: rd.cy,
                px: rd.px, py: rd.py,
                lx: rd.lx, ly: rd.ly,
                color: rd.color,
                fontSize: 12
              });
              scheduleSave();
            }
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'dim-drag' && page) {
            const draft = state.dimDraft;
            state.dimDraft = null;
            state.geoSnapPoint = null;
            geoSnapCache = null;
            const layer = getActiveLayer(page);
            if (layer && draft) {
              const valid = draft.kind === 'length'
                ? Math.hypot(draft.x2 - draft.x1, draft.y2 - draft.y1) >= 4
                : Math.hypot(draft.px - draft.cx, draft.py - draft.cy) >= 4;
              if (valid) {
                pushUndoSnapshot();
                if (!layer.dims) layer.dims = [];
                layer.dims.push({ id: uid('dim'), ...draft });
                scheduleSave();
              }
            }
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'shape' && page) {
            state.geoSnapPoint = null;
            geoSnapCache = null;
            const layer = getActiveLayer(page);
            if (layer && activePointer.stroke.points.length >= 2) {
              if (!layer.strokes) layer.strokes = [];
              layer.strokes.push(activePointer.stroke);
              scheduleSave();
            }
            activePointer = null;
            renderActiveView();
            return;
          }
          if (activePointer.mode === 'geo-compass-sweep') {
            state.geoSnapPoint = null;
            geoSnapCache = null;
            scheduleSave();
            activePointer = null;
            renderActiveView();
            return;
          }
          if (activePointer.mode.startsWith('geo-')) {
            state.geoSnapPoint = null;
            geoSnapCache = null;
            activePointer = null;
            renderActiveView();
            return;
          }
          if (activePointer.mode === 'box-select' && page) {
            const layer = getActiveLayer(page);
            const rx = Math.min(activePointer.startX, activePointer.curX);
            const ry = Math.min(activePointer.startY, activePointer.curY);
            const rx2 = Math.max(activePointer.startX, activePointer.curX);
            const ry2 = Math.max(activePointer.startY, activePointer.curY);
            const items = [];
            for (const st of (layer.strokes || [])) {
              if (st.points.some(p => p.x >= rx && p.x <= rx2 && p.y >= ry && p.y <= ry2)) {
                items.push({ kind: 'stroke', id: st.id });
              }
            }
            for (const t of (layer.texts || [])) {
              const tw = t._w || 60, th = t._h || 24;
              if (t.x <= rx2 && t.x + tw >= rx && t.y <= ry2 && t.y + th >= ry) items.push({ kind: 'text', id: t.id });
            }
            for (const eq of (layer.equations || [])) {
              if (eq.x <= rx2 && eq.x + eq.w >= rx && eq.y <= ry2 && eq.y + eq.h >= ry) items.push({ kind: 'eq', id: eq.id });
            }
            for (const im of (layer.images || [])) {
              if (im.x <= rx2 && im.x + im.w >= rx && im.y <= ry2 && im.y + im.h >= ry) items.push({ kind: 'image', id: im.id });
            }
            for (const fl of (layer.fills || [])) {
              if (fl.x <= rx2 && fl.x + fl.w >= rx && fl.y <= ry2 && fl.y + fl.h >= ry) items.push({ kind: 'fill', id: fl.id });
            }
            for (const d of (layer.dims || [])) {
              const b = getDimBBox(d);
              if (b.x0 <= rx2 && b.x1 >= rx && b.y0 <= ry2 && b.y1 >= ry) items.push({ kind: 'dim', id: d.id });
            }
            if (activePointer.additive && state.selection && state.selection.pageIdx === activePointer.pageIdx) {
              for (const it of items) {
                if (!state.selection.items.some(ex => ex.kind === it.kind && ex.id === it.id)) {
                  state.selection.items.push(it);
                }
              }
            } else {
              state.selection = items.length ? { pageIdx: activePointer.pageIdx, items } : null;
            }
            updateSelectionBar();
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'lasso-select' && page) {
            const layer = getActiveLayer(page);
            const poly = activePointer.points;
            const items = [];
            if (poly.length >= 3) {
              for (const st of (layer.strokes || [])) {
                if (st.points.some(p => pointInPolygon(p.x, p.y, poly))) items.push({ kind: 'stroke', id: st.id });
              }
              for (const t of (layer.texts || [])) {
                const cx = t.x + (t._w || 60) / 2, cy = t.y + (t._h || 24) / 2;
                if (pointInPolygon(cx, cy, poly)) items.push({ kind: 'text', id: t.id });
              }
              for (const eq of (layer.equations || [])) {
                if (pointInPolygon(eq.x + eq.w / 2, eq.y + eq.h / 2, poly)) items.push({ kind: 'eq', id: eq.id });
              }
              for (const im of (layer.images || [])) {
                if (pointInPolygon(im.x + im.w / 2, im.y + im.h / 2, poly)) items.push({ kind: 'image', id: im.id });
              }
              for (const fl of (layer.fills || [])) {
                if (pointInPolygon(fl.x + fl.w / 2, fl.y + fl.h / 2, poly)) items.push({ kind: 'fill', id: fl.id });
              }
              for (const d of (layer.dims || [])) {
                const b = getDimBBox(d);
                if (pointInPolygon((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, poly)) items.push({ kind: 'dim', id: d.id });
              }
            }
            state.selection = items.length ? { pageIdx: activePointer.pageIdx, items } : null;
            updateSelectionBar();
            activePointer = null;
            renderActiveView();
            return;
          }

          if (activePointer.mode === 'draw' && activePointer.stroke && !state.geoInstruments.ruler.active) {
            smoothHandwritingStroke(activePointer.stroke.points);
            activePointer.stroke._bbox = null;
            renderSinglePage(activePointer.pageIdx);
          }

          if (selMoveRaf) {
            cancelAnimationFrame(selMoveRaf);
            selMoveRaf = null;
          }
          state.geoSnapPoint = null;
          geoSnapCache = null;
          if (activePointer.mode === 'sel-move' && activePointer.dragging) {
            renderSinglePage(activePointer.pageIdx);
          }
          if (activePointer.mode === 'sel-resize') {
            updateSelectionBar();
          }
          if (activePointer.mode === 'erase' && !activePointer.didChange) {
            state.undoStack.pop();
            updateUndoRedoUI();
          } else if (activePointer.mode === 'sel-move' && !activePointer.dragging) {
            // Plain click/tap without crossing drag threshold — nothing moved, no undo pushed
          } else if (activePointer.mode !== 'pan') {
            scheduleSave();
          }
          activePointer = null;
        }

        canvas.addEventListener('pointerup', endPointer);
        canvas.addEventListener('pointercancel', endPointer);
        canvas.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          if (activePointer || e.pointerType === 'pen' || e.pointerType === 'touch' || lastPointerType === 'pen' || lastPointerType === 'touch') {
            return;
          }
          const note = getActiveNote();
          if (!note) return;
          const isInfinite = note.mode === 'infinite';
          const pageIdx = isInfinite ? 0 : fixedPageIdx;
          const pt = getCanvasPoint(canvas, e, isInfinite);
          const page = ensurePageLayers(note.pages[pageIdx]);
          if (page) {
            const layer = getActiveLayer(page);
            const hitScale = isInfinite ? state.zoom : 1;
            const ordered = getSortedLayerObjects(layer);
            let picked = null;
            for (let i = ordered.length - 1; i >= 0; i--) {
              const { kind, obj } = ordered[i];
              if (kind === 'eq') {
                if (pt.x >= obj.x && pt.x <= obj.x + obj.w && pt.y >= obj.y && pt.y <= obj.y + obj.h) { picked = { kind, id: obj.id }; break; }
              } else if (kind === 'text') {
                if (pt.x >= obj.x - 4 && pt.x <= obj.x + (obj._w || 60) + 4 && pt.y >= obj.y - 4 && pt.y <= obj.y + (obj._h || 24) + 4) { picked = { kind, id: obj.id }; break; }
              } else if (kind === 'image' || kind === 'fill') {
                if (pt.x >= obj.x && pt.x <= obj.x + obj.w && pt.y >= obj.y && pt.y <= obj.y + obj.h) { picked = { kind, id: obj.id }; break; }
              } else if (kind === 'stroke') {
                const tolSq = (obj.width * 0.6 + 8 / hitScale) ** 2;
                const pts = getClosedStrokePoints(obj);
                let hit = pts.length === 1 ? distToSegmentSq(pt.x, pt.y, pts[0].x, pts[0].y, pts[0].x, pts[0].y) <= tolSq : false;
                for (let j = 0; !hit && j < pts.length - 1; j++) {
                  if (distToSegmentSq(pt.x, pt.y, pts[j].x, pts[j].y, pts[j + 1].x, pts[j + 1].y) <= tolSq) hit = true;
                }
                if (hit) { picked = { kind, id: obj.id }; break; }
              } else if (kind === 'dim') {
                if (hitTestDim(obj, pt, 10 / hitScale)) { picked = { kind, id: obj.id }; break; }
              }
            }
            if (picked) {
              const alreadySelected = state.selection && state.selection.pageIdx === pageIdx &&
                state.selection.items.some(it => it.kind === picked.kind && it.id === picked.id);
              if (!alreadySelected) {
                state.selection = { pageIdx, items: [picked] };
                updateSelectionBar();
                renderActiveView();
              }
            }
          }
          openCanvasContextMenu(e.clientX, e.clientY, pageIdx, pt.x, pt.y);
        });
        canvas.addEventListener('dblclick', (e) => {
          const note = getActiveNote();
          if (!note) return;
          const isInfinite = note.mode === 'infinite';
          const pageIdx = isInfinite ? 0 : fixedPageIdx;
          const page = note.pages[pageIdx];
          if (!page) return;
          const pt = getCanvasPoint(canvas, e, isInfinite);
          const layer = getActiveLayer(page);
          const hitEq = [...(layer.equations || [])].reverse().find(eq =>
            pt.x >= eq.x && pt.x <= eq.x + eq.w && pt.y >= eq.y && pt.y <= eq.y + eq.h
          );
          if (hitEq) {
            openLatexEditor(pageIdx, hitEq.x, hitEq.y, e.clientX, e.clientY, hitEq);
            return;
          }
          const hitTxt = [...(layer.texts || [])].reverse().find(t =>
            pt.x >= t.x - 4 && pt.x <= t.x + (t._w || 60) + 4 && pt.y >= t.y - 4 && pt.y <= t.y + (t._h || 24) + 4
          );
          if (hitTxt) {
            openTextEditor(pageIdx, hitTxt.x, hitTxt.y, e.clientX, e.clientY, hitTxt);
            return;
          }
          if (state.tool === 'select') {
            const hitGraph = [...(layer.images || [])].reverse().find(im =>
              im.graphData && pt.x >= im.x && pt.x <= im.x + im.w && pt.y >= im.y && pt.y <= im.y + im.h
            );
            if (hitGraph) {
              openGraphModal(pageIdx, hitGraph);
            }
          }
        });

        canvas.addEventListener('pointerleave', () => {
          el.penCursor.style.display = 'none';
          el.eraserCursor.style.display = 'none';
          if (!activePointer) {
            geoSnapCache = null;
            state.geoSnapPoint = null;
          }
          if (state.tool === 'trim' && state.trimPreview) {
            state.trimPreview = null;
            const note = getActiveNote();
            const pgIdx = note?.mode === 'infinite' ? 0 : fixedPageIdx;
            renderSinglePage(pgIdx);
          }
          if (state.tool === 'laser' && !activePointer) {
            state.laser.cursorPt = null;
            const note = getActiveNote();
            const pgIdx = note?.mode === 'infinite' ? 0 : fixedPageIdx;
            renderLaserOverlay(pgIdx);
          }
        });
      }

      // Attach handlers to the single Infinite Mode canvas
      attachCanvasPointerHandlers(el.infiniteCanvas, 0);

      // =====================================================================
      // 13. ZOOM & INFINITE WHEEL PAN
      // =====================================================================
      function updateZoomLabel() {
        el.zoomLabel.textContent = Math.round(state.zoom * 100) + '%';
      }

      function setZoom(newZoom, centerX = null, centerY = null) {
        const clamped = Math.max(0.25, Math.min(4, newZoom));
        const note = getActiveNote();
        if (!note) return;

        if (note.mode === 'infinite') {
          const rect = el.infiniteContainer.getBoundingClientRect();
          const cx = centerX !== null ? centerX : rect.width / 2;
          const cy = centerY !== null ? centerY : rect.height / 2;
          const worldX = (cx - state.panX) / state.zoom;
          const worldY = (cy - state.panY) / state.zoom;
          state.zoom = clamped;
          state.panX = cx - worldX * state.zoom;
          state.panY = cy - worldY * state.zoom;
          renderActiveView();
        } else {
          state.zoom = clamped;
          buildPageModeDOM(note);
        }
        updateZoomLabel();
      }

      el.btnZoomIn.addEventListener('click', () => setZoom(state.zoom * 1.15));
      el.btnZoomOut.addEventListener('click', () => setZoom(state.zoom / 1.15));
      el.btnZoomReset.addEventListener('click', () => {
        state.panX = 0;
        state.panY = 0;
        setZoom(1);
      });

      el.infiniteContainer.addEventListener('wheel', (e) => {
        e.preventDefault();
        if (e.ctrlKey || e.metaKey) {
          const rect = el.infiniteContainer.getBoundingClientRect();
          const factor = e.deltaY < 0 ? 1.1 : 0.9;
          setZoom(state.zoom * factor, e.clientX - rect.left, e.clientY - rect.top);
        } else {
          state.panX -= e.deltaX;
          state.panY -= e.deltaY;
          renderActiveView();
        }
      }, { passive: false });

      // =====================================================================
      // 14. IMAGE INSERTION (CLIPBOARD PASTE & FILE PICKER)
      // =====================================================================
      function addImageDataUrlToActivePage(dataUrl) {
        const note = getActiveNote();
        if (!note) return;
        const pageIdx = note.mode === 'infinite' ? 0 : Math.min(state.activePageIndex, note.pages.length - 1);
        const page = note.pages[pageIdx];
        if (!page) return;

        const img = new Image();
        img.onload = () => {
          // Scale down if very large to keep local storage snappy
          let srcToSave = dataUrl;
          const maxDim = 1800;
          let natW = img.width;
          let natH = img.height;
          if (natW > maxDim || natH > maxDim) {
            const s = maxDim / Math.max(natW, natH);
            const off = document.createElement('canvas');
            off.width = Math.round(natW * s);
            off.height = Math.round(natH * s);
            off.getContext('2d').drawImage(img, 0, 0, off.width, off.height);
            srcToSave = off.toDataURL('image/png');
            natW = off.width;
            natH = off.height;
          }

          const targetW = Math.min(420, natW);
          const targetH = targetW * (natH / natW);

          let x = 80, y = 80;
          if (note.mode === 'infinite') {
            const rect = el.infiniteContainer.getBoundingClientRect();
            x = (rect.width / 2 - state.panX) / state.zoom - targetW / 2;
            y = (rect.height / 2 - state.panY) / state.zoom - targetH / 2;
          } else {
            const pw = page.w || note.pageConfig.w;
            const ph = page.h || note.pageConfig.h;
            x = Math.max(20, (pw - targetW) / 2);
            y = Math.max(20, (ph - targetH) / 2);
          }

          pushUndoSnapshot();
          ensurePageLayers(page);
          const imgObj = { id: uid('img'), src: srcToSave, x, y, w: targetW, h: targetH };
          const imgLayer = {
            id: uid('layer'),
            name: `Image ${page.layers.length + 1}`,
            visible: true,
            strokes: [],
            images: [imgObj],
            texts: [],
            equations: []
          };
          page.layers.push(imgLayer);
          state.activeLayerId = imgLayer.id;
          state.selection = { pageIdx, items: [{ kind: 'image', id: imgObj.id }] };
          imageCache.set(srcToSave, img);
          state.tool = 'select';
          updateToolbarUI();
          updateSelectionBar();
          renderLayersPanel();
          scheduleSave();
          renderActiveView();
          showToast(`Image added as "${imgLayer.name}"`);
        };
        img.src = dataUrl;
      }

      el.btnAddImage.addEventListener('click', () => el.imageFileInput.click());
      el.imageFileInput.addEventListener('change', (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => addImageDataUrlToActivePage(reader.result);
        reader.readAsDataURL(file);
        el.imageFileInput.value = '';
      });

      window.addEventListener('paste', (e) => {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'TEXTAREA') return;
        const items = e.clipboardData?.items;
        if (items) {
          for (const item of items) {
            if (item.type.startsWith('image/')) {
              e.preventDefault();
              const blob = item.getAsFile();
              const reader = new FileReader();
              reader.onload = () => addImageDataUrlToActivePage(reader.result);
              reader.readAsDataURL(blob);
              return;
            }
          }
        }
        if (state.clipboard) {
          e.preventDefault();
          pasteFromClipboard();
        }
      });

      // =====================================================================
      // 14B. TEXTBOX & LATEX EQUATION EDITORS + RENDERER
      // =====================================================================
      function openTextEditor(pageIdx, wx, wy, clientX, clientY, existing = null, boxW = 220, boxH = 56) {
        if (existing && existing.locked) {
          showToast('Unlock text before editing');
          return;
        }
        closeLatexEditor();
        const note = getActiveNote();
        const isInfinite = note?.mode === 'infinite';
        const canvas = isInfinite
          ? el.infiniteCanvas
          : el.pageScrollArea.querySelector(`canvas.draw-canvas[data-page-index="${pageIdx}"]`);
        const w = existing ? (existing.w || existing._w || 220) : boxW;
        const h = existing ? (existing.h || existing._h || 56) : boxH;
        const tx = existing ? existing.x : wx;
        const ty = existing ? existing.y : wy;

        state.editingTextCtx = { pageIdx, wx: tx, wy: ty, w, h, existing };
        const fontFamily = existing ? existing.fontFamily : 'sans-serif';
        const fontSize = existing ? existing.fontSize : 20;
        const color = existing ? existing.color : '#f1f5f9';

        el.textFontSelect.value = fontFamily;
        el.textSizeInput.value = fontSize;
        el.textColorInput.value = color;
        el.textEditorInput.value = existing ? existing.text : '';
        el.textEditorInput.style.fontFamily = fontFamily;
        el.textEditorInput.style.fontSize = (fontSize * state.zoom) + 'px';
        el.textEditorInput.style.color = color;
        el.textEditorInput.style.padding = `${2 * state.zoom}px ${4 * state.zoom}px`;

        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          const panX = isInfinite ? state.panX : 0;
          const panY = isInfinite ? state.panY : 0;
          const sx = rect.left + panX + tx * state.zoom;
          const sy = rect.top + panY + ty * state.zoom;
          el.textEditorBox.style.left = sx + 'px';
          el.textEditorBox.style.top = sy + 'px';
          el.textEditorInput.style.width = Math.max(40, w * state.zoom) + 'px';
          el.textEditorInput.style.height = Math.max(24, h * state.zoom) + 'px';
        } else {
          el.textEditorBox.style.left = Math.min(window.innerWidth - 280, Math.max(12, clientX)) + 'px';
          el.textEditorBox.style.top = Math.min(window.innerHeight - 160, Math.max(60, clientY)) + 'px';
          el.textEditorInput.style.width = w + 'px';
          el.textEditorInput.style.height = h + 'px';
        }

        el.textEditorBox.classList.add('open');
        if (existing) renderSinglePage(pageIdx);
        setTimeout(() => el.textEditorInput.focus(), 20);
      }

      function commitTextEditor() {
        if (!state.editingTextCtx) return;
        const { pageIdx, wx, wy, w, h, existing } = state.editingTextCtx;
        const textVal = el.textEditorInput.value;
        el.textEditorBox.classList.remove('open');
        state.editingTextCtx = null;

        const note = getActiveNote();
        const page = note?.pages[pageIdx];
        if (!page) return;
        const layer = getActiveLayer(page);
        if (!layer.texts) layer.texts = [];

        if (!textVal.trim()) {
          if (existing) {
            pushUndoSnapshot();
            layer.texts = layer.texts.filter(t => t.id !== existing.id);
            scheduleSave();
          }
          renderActiveView();
          return;
        }

        pushUndoSnapshot();
        const fontFamily = el.textFontSelect.value;
        const fontSize = Math.max(8, Math.min(120, parseInt(el.textSizeInput.value, 10) || 20));
        const color = el.textColorInput.value;

        if (existing) {
          existing.text = textVal;
          existing.fontFamily = fontFamily;
          existing.fontSize = fontSize;
          existing.color = color;
        } else {
          layer.texts.push({ id: uid('txt'), x: wx, y: wy, w, h, text: textVal, fontFamily, fontSize, color });
        }
        scheduleSave();
        renderActiveView();
      }

      el.textFontSelect.addEventListener('change', () => {
        el.textEditorInput.style.fontFamily = el.textFontSelect.value;
      });
      el.textSizeInput.addEventListener('input', () => {
        const fs = Math.max(8, Math.min(120, parseInt(el.textSizeInput.value, 10) || 20));
        el.textEditorInput.style.fontSize = (fs * state.zoom) + 'px';
      });
      el.textColorInput.addEventListener('input', () => {
        el.textEditorInput.style.color = el.textColorInput.value;
      });
      el.btnTextDone.addEventListener('click', commitTextEditor);
      el.textEditorInput.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
          e.preventDefault();
          commitTextEditor();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          el.textEditorBox.classList.remove('open');
          state.editingTextCtx = null;
        }
      });

      function renderFallbackLatexSvg(latex, color, fontSize) {
        // Lightweight offline LaTeX symbol & fraction renderer
        const map = {
          '\\alpha':'α','\\beta':'β','\\gamma':'γ','\\delta':'δ','\\epsilon':'ε','\\theta':'θ',
          '\\lambda':'λ','\\mu':'μ','\\pi':'π','\\sigma':'σ','\\phi':'φ','\\omega':'ω',
          '\\Delta':'Δ','\\Sigma':'Σ','\\Omega':'Ω','\\Pi':'Π','\\infty':'∞','\\pm':'±',
          '\\times':'×','\\cdot':'·','\\div':'÷','\\neq':'≠','\\leq':'≤','\\geq':'≥',
          '\\approx':'≈','\\rightarrow':'→','\\leftarrow':'←','\\Rightarrow':'⇒','\\sum':'∑',
          '\\int':'∫','\\prod':'∏','\\partial':'∂','\\nabla':'∇','\\sqrt':'√'
        };
        let txt = latex;
        for (const [k, v] of Object.entries(map)) {
          txt = txt.replace(new RegExp(k + '(?![a-zA-Z])', 'g'), v);
        }
        txt = txt.replace(/\\frac\{([^}]*)\}\{([^}]*)\}/g, '($1)/($2)');
        txt = txt.replace(/[{}]/g, '');
        const esc = txt.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const w = Math.max(80, Math.round(esc.length * fontSize * 0.62 + 24));
        const h = Math.round(fontSize * 1.6);
        const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><text x="8" y="${Math.round(fontSize * 1.1)}" fill="${color}" font-family="Georgia, serif" font-size="${fontSize}">${esc}</text></svg>`;
        return { dataUrl: 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(svg))), w, h };
      }

      function latexToSvgDataUrl(latex, color, fontSize) {
        if (window.MathJax && typeof window.MathJax.tex2svg === 'function') {
          try {
            const wrapper = window.MathJax.tex2svg(latex, { display: true });
            const svgEl = wrapper.querySelector('svg');
            if (svgEl) {
              svgEl.setAttribute('color', color);
              svgEl.style.color = color;
              const exW = parseFloat(svgEl.getAttribute('width')) || 6;
              const exH = parseFloat(svgEl.getAttribute('height')) || 2;
              const pxPerEx = fontSize * 0.52;
              const w = Math.max(24, Math.round(exW * pxPerEx));
              const h = Math.max(18, Math.round(exH * pxPerEx));
              svgEl.setAttribute('width', w + 'px');
              svgEl.setAttribute('height', h + 'px');
              const serialized = new XMLSerializer().serializeToString(svgEl);
              return {
                dataUrl: 'data:image/svg+xml;base64,' + btoa(unescape(encodeURIComponent(serialized))),
                w,
                h
              };
            }
          } catch (err) {
            console.warn('MathJax render error, using fallback:', err);
          }
        }
        return renderFallbackLatexSvg(latex, color, fontSize);
      }

      function openLatexEditor(pageIdx, wx, wy, clientX, clientY, existing = null) {
        if (existing && existing.locked) {
          showToast('Unlock equation before editing');
          return;
        }
        commitTextEditor();
        state.editingLatexCtx = { pageIdx, wx: existing ? existing.x : wx, wy: existing ? existing.y : wy, existing };
        el.latexSizeInput.value = existing ? existing.fontSize : 26;
        el.latexColorInput.value = existing ? existing.color : '#f1f5f9';
        el.latexEditorInput.value = existing ? existing.latex : '';

        el.latexEditorBox.style.left = Math.min(window.innerWidth - 310, Math.max(12, clientX)) + 'px';
        el.latexEditorBox.style.top = Math.min(window.innerHeight - 170, Math.max(60, clientY)) + 'px';
        el.latexEditorBox.classList.add('open');
        setTimeout(() => el.latexEditorInput.focus(), 20);
      }

      function closeLatexEditor() {
        el.latexEditorBox.classList.remove('open');
        state.editingLatexCtx = null;
      }

      function commitLatexEditor() {
        if (!state.editingLatexCtx) return;
        const { pageIdx, wx, wy, existing } = state.editingLatexCtx;
        const latex = el.latexEditorInput.value.trim();
        closeLatexEditor();

        const note = getActiveNote();
        const page = note?.pages[pageIdx];
        if (!page) return;
        const layer = getActiveLayer(page);
        if (!layer.equations) layer.equations = [];

        if (!latex) {
          if (existing) {
            pushUndoSnapshot();
            layer.equations = layer.equations.filter(eq => eq.id !== existing.id);
            scheduleSave();
            renderActiveView();
          }
          return;
        }

        const fontSize = Math.max(14, Math.min(72, parseInt(el.latexSizeInput.value, 10) || 26));
        const color = el.latexColorInput.value;
        const rendered = latexToSvgDataUrl(latex, color, fontSize);

        pushUndoSnapshot();
        if (existing) {
          existing.latex = latex;
          existing.fontSize = fontSize;
          existing.color = color;
          existing.svgDataUrl = rendered.dataUrl;
          existing.w = rendered.w;
          existing.h = rendered.h;
        } else {
          layer.equations.push({
            id: uid('eq'),
            x: wx,
            y: wy,
            latex,
            fontSize,
            color,
            svgDataUrl: rendered.dataUrl,
            w: rendered.w,
            h: rendered.h
          });
        }
        getCachedImage(rendered.dataUrl);
        scheduleSave();
        renderActiveView();
      }

      el.btnLatexTick.addEventListener('click', commitLatexEditor);
      el.btnLatexCancel.addEventListener('click', closeLatexEditor);

      // =====================================================================
      // 15. PURE-JS OFFLINE PDF GENERATOR (NO EXTERNAL LIBRARIES)
      // =====================================================================
      function dataUrlToUint8Array(dataUrl) {
        const base64 = dataUrl.split(',')[1];
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        return bytes;
      }

      function buildPdfFromJpegPages(jpegPages) {
        // jpegPages: [{ bytes: Uint8Array, pxW, pxH, ptW, ptH }]
        const enc = new TextEncoder();
        const chunks = [];
        let offset = 0;
        const offsets = [0]; // 1-indexed object offsets

        function pushBytes(u8) {
          chunks.push(u8);
          offset += u8.length;
        }
        function pushStr(s) {
          pushBytes(enc.encode(s));
        }

        pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

        // Object 1: Catalog, Object 2: Pages
        const pageCount = jpegPages.length;
        const pageObjIds = [];
        for (let i = 0; i < pageCount; i++) {
          pageObjIds.push(3 + i * 3);
        }

        // Obj 1: Catalog
        offsets[1] = offset;
        pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

        // Obj 2: Pages
        offsets[2] = offset;
        pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map(id => id + ' 0 R').join(' ')}] /Count ${pageCount} >>\nendobj\n`);

        for (let i = 0; i < pageCount; i++) {
          const p = jpegPages[i];
          const pageId = 3 + i * 3;
          const imgId = pageId + 1;
          const contentId = pageId + 2;

          // Page object
          offsets[pageId] = offset;
          pushStr(
            `${pageId} 0 obj\n` +
            `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${p.ptW.toFixed(2)} ${p.ptH.toFixed(2)}] ` +
            `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\n` +
            `endobj\n`
          );

          // Image XObject
          offsets[imgId] = offset;
          pushStr(
            `${imgId} 0 obj\n` +
            `<< /Type /XObject /Subtype /Image /Width ${p.pxW} /Height ${p.pxH} ` +
            `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.bytes.length} >>\nstream\n`
          );
          pushBytes(p.bytes);
          pushStr('\nendstream\nendobj\n');

          // Content stream
          const streamStr = `q\n${p.ptW.toFixed(2)} 0 0 ${p.ptH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
          offsets[contentId] = offset;
          pushStr(`${contentId} 0 obj\n<< /Length ${streamStr.length} >>\nstream\n${streamStr}endstream\nendobj\n`);
        }

        const xrefStart = offset;
        const totalObjs = 3 + pageCount * 3;
        pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
        for (let i = 1; i < totalObjs; i++) {
          pushStr(String(offsets[i]).padStart(10, '0') + ' 00000 n \n');
        }
        pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefStart}\n%%EOF`);

        const out = new Uint8Array(offset);
        let pos = 0;
        for (const c of chunks) {
          out.set(c, pos);
          pos += c.length;
        }
        return new Blob([out], { type: 'application/pdf' });
      }

      function getInfiniteObjectBoxes(page) {
        const boxes = [];
        ensurePageLayers(page);
        for (const layer of page.layers) {
          if (layer.visible === false) continue;
          for (const st of (layer.strokes || [])) {
            if (!st.points || st.points.length === 0) continue;
            let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
            const pad = (st.width || 2);
            for (const pt of st.points) {
              if (pt.x - pad < x0) x0 = pt.x - pad;
              if (pt.y - pad < y0) y0 = pt.y - pad;
              if (pt.x + pad > x1) x1 = pt.x + pad;
              if (pt.y + pad > y1) y1 = pt.y + pad;
            }
            boxes.push({ x0, y0, x1, y1 });
          }
          for (const fl of (layer.fills || [])) {
            boxes.push({ x0: fl.x, y0: fl.y, x1: fl.x + fl.w, y1: fl.y + fl.h });
          }
          for (const im of (layer.images || [])) {
            boxes.push({ x0: im.x, y0: im.y, x1: im.x + im.w, y1: im.y + im.h });
          }
          for (const t of (layer.texts || [])) {
            boxes.push({ x0: t.x, y0: t.y, x1: t.x + (t._w || t.w || 120), y1: t.y + (t._h || t.h || 32) });
          }
          for (const eq of (layer.equations || [])) {
            boxes.push({ x0: eq.x, y0: eq.y, x1: eq.x + eq.w, y1: eq.y + eq.h });
          }
          for (const d of (layer.dims || [])) {
            boxes.push(getDimBBox(d));
          }
        }
        return boxes;
      }

      function getInfiniteOccupiedGridCells(page) {
        const gridSpec = getInfinitePageGridSpec();
        const infW = gridSpec.w;
        const infH = gridSpec.h;
        const boxes = getInfiniteObjectBoxes(page);
        if (boxes.length === 0) return [{ col: 0, row: 0 }];
        const cellMap = new Map();
        for (const b of boxes) {
          const c0 = Math.floor(b.x0 / infW);
          const c1 = Math.floor((b.x1 - 0.01) / infW);
          const r0 = Math.floor(b.y0 / infH);
          const r1 = Math.floor((b.y1 - 0.01) / infH);
          for (let r = r0; r <= r1; r++) {
            for (let c = c0; c <= c1; c++) {
              const key = `${r},${c}`;
              if (!cellMap.has(key)) cellMap.set(key, { col: c, row: r });
            }
          }
        }
        return Array.from(cellMap.values()).sort((a, b) => (a.row - b.row) || (a.col - b.col));
      }

      function drawInfiniteSceneForExport(ctx, page) {
        ensurePageLayers(page);
        for (const layer of page.layers) {
          if (layer.visible === false) continue;
          const sortedObjs = getSortedLayerObjects(layer);
          for (const entry of sortedObjs) {
            const { kind, obj } = entry;
            if (kind === 'image') {
              const loaded = getCachedImage(obj.src);
              if (loaded && loaded.complete && loaded.naturalWidth > 0) {
                ctx.save();
                if (obj.rotation) {
                  const icx = obj.x + obj.w / 2, icy = obj.y + obj.h / 2;
                  ctx.translate(icx, icy);
                  ctx.rotate(obj.rotation);
                  ctx.translate(-icx, -icy);
                }
                ctx.drawImage(loaded, obj.x, obj.y, obj.w, obj.h);
                ctx.restore();
              }
            } else if (kind === 'fill') {
              drawFillObject(ctx, obj);
            } else if (kind === 'text') {
              drawTextObject(ctx, obj);
            } else if (kind === 'eq') {
              const loaded = getCachedImage(obj.svgDataUrl);
              if (loaded && loaded.complete && loaded.naturalWidth > 0) {
                ctx.save();
                if (obj.rotation) {
                  const ecx = obj.x + obj.w / 2, ecy = obj.y + obj.h / 2;
                  ctx.translate(ecx, ecy);
                  ctx.rotate(obj.rotation);
                  ctx.translate(-ecx, -ecy);
                }
                ctx.drawImage(loaded, obj.x, obj.y, obj.w, obj.h);
                ctx.restore();
              }
            } else if (kind === 'stroke') {
              drawStroke(ctx, obj);
            } else if (kind === 'dim') {
              drawDimObject(ctx, obj, 1);
            }
          }
        }
      }

      function closeInfiniteExportModal() {
        if (el.infiniteExportModalBackdrop) el.infiniteExportModalBackdrop.classList.remove('open');
      }

      function openInfiniteExportModal() {
        const note = getActiveNote();
        if (!note || note.mode !== 'infinite') return;
        const page = ensurePageLayers(note.pages[0]);
        const cells = getInfiniteOccupiedGridCells(page);
        if (el.infSplitDesc) {
          const gridSpec = getInfinitePageGridSpec();
          el.infSplitDesc.textContent = `Slices along the ${gridSpec.label} (${gridSpec.w}×${gridSpec.h}) border grid into ${cells.length} page${cells.length === 1 ? '' : 's'}.`;
        }
        el.infiniteExportModalBackdrop.classList.add('open');
      }

      async function exportActiveNoteToPdf(infiniteMode = 'single') {
        const note = getActiveNote();
        if (!note) return;
        showToast('Generating PDF…');

        const prevSel = state.selectedImageId;
        state.selectedImageId = null;

        const jpegPages = [];
        const renderScale = 2; // Crisp 2x export

        if (note.mode === 'page') {
          const cfg = note.pageConfig;

          for (const page of note.pages) {
            const pw = page.w || cfg.w;
            const ph = page.h || cfg.h;
            const pxW = Math.round(pw * renderScale);
            const pxH = Math.round(ph * renderScale);
            const ptW = page.pdfW || cfg.pdfW || pw * 0.75;
            const ptH = page.pdfH || cfg.pdfH || ph * 0.75;

            const off = document.createElement('canvas');
            off.width = pxW;
            off.height = pxH;
            const ctx = off.getContext('2d');
            ctx.scale(renderScale, renderScale);
            renderPageContent(ctx, note, page, pw, ph, false, 0, true);
            const jpgUrl = off.toDataURL('image/jpeg', 0.92);
            jpegPages.push({ bytes: dataUrlToUint8Array(jpgUrl), pxW, pxH, ptW, ptH });
          }
        } else if (infiniteMode === 'split') {
          const page = ensurePageLayers(note.pages[0]);
          const gridSpec = getInfinitePageGridSpec();
          const infW = gridSpec.w;
          const infH = gridSpec.h;
          const ptW = gridSpec.pdfW;
          const ptH = gridSpec.pdfH;
          const cells = getInfiniteOccupiedGridCells(page);
          const bg = (THEMES[state.theme] || THEMES.midnight).vars['--canvas-bg'];
          const pxW = Math.round(infW * renderScale);
          const pxH = Math.round(infH * renderScale);

          for (const cell of cells) {
            const originX = cell.col * infW;
            const originY = cell.row * infH;
            const off = document.createElement('canvas');
            off.width = pxW;
            off.height = pxH;
            const ctx = off.getContext('2d');
            ctx.fillStyle = bg;
            ctx.fillRect(0, 0, pxW, pxH);
            ctx.scale(renderScale, renderScale);
            ctx.translate(-originX, -originY);
            ctx.save();
            ctx.beginPath();
            ctx.rect(originX, originY, infW, infH);
            ctx.clip();
            drawInfiniteSceneForExport(ctx, page);
            ctx.restore();
            const jpgUrl = off.toDataURL('image/jpeg', 0.92);
            jpegPages.push({ bytes: dataUrlToUint8Array(jpgUrl), pxW, pxH, ptW, ptH });
          }
        } else {
          // Infinite mode (single page): compute bounding box across all visible layers
          const page = ensurePageLayers(note.pages[0]);
          const boxes = getInfiniteObjectBoxes(page);
          let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
          for (const b of boxes) {
            if (b.x0 < minX) minX = b.x0;
            if (b.y0 < minY) minY = b.y0;
            if (b.x1 > maxX) maxX = b.x1;
            if (b.y1 > maxY) maxY = b.y1;
          }
          if (!isFinite(minX)) {
            minX = 0; minY = 0; maxX = 800; maxY = 600;
          }
          const pad = 48;
          minX -= pad; minY -= pad; maxX += pad; maxY += pad;
          const worldW = Math.max(200, maxX - minX);
          const worldH = Math.max(200, maxY - minY);

          const maxExportPx = 3200;
          const scale = Math.min(renderScale, maxExportPx / Math.max(worldW, worldH));
          const pxW = Math.round(worldW * scale);
          const pxH = Math.round(worldH * scale);

          const off = document.createElement('canvas');
          off.width = pxW;
          off.height = pxH;
          const ctx = off.getContext('2d');
          ctx.fillStyle = (THEMES[state.theme] || THEMES.midnight).vars['--canvas-bg'];
          ctx.fillRect(0, 0, pxW, pxH);
          ctx.scale(scale, scale);
          ctx.translate(-minX, -minY);
          drawInfiniteSceneForExport(ctx, page);

          const jpgUrl = off.toDataURL('image/jpeg', 0.92);
          jpegPages.push({
            bytes: dataUrlToUint8Array(jpgUrl),
            pxW,
            pxH,
            ptW: worldW * 0.75,
            ptH: worldH * 0.75
          });
        }

        state.selectedImageId = prevSel;
        const pdfBlob = buildPdfFromJpegPages(jpegPages);
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = (note.title || 'note').replace(/[^a-z0-9_\- ]/gi, '_') + '.pdf';
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
        showToast(note.mode === 'infinite' && infiniteMode === 'split'
          ? `PDF exported (${jpegPages.length} page${jpegPages.length === 1 ? '' : 's'})!`
          : 'PDF exported!');
      }

      el.btnExportPdf.addEventListener('click', () => {
        const note = getActiveNote();
        if (!note) return;
        if (note.mode === 'infinite') {
          openInfiniteExportModal();
        } else {
          exportActiveNoteToPdf('single');
        }
      });
      if (el.btnCloseInfExportModal) el.btnCloseInfExportModal.addEventListener('click', closeInfiniteExportModal);
      if (el.btnCancelInfExportModal) el.btnCancelInfExportModal.addEventListener('click', closeInfiniteExportModal);
      if (el.infiniteExportModalBackdrop) {
        el.infiniteExportModalBackdrop.addEventListener('click', (e) => {
          if (e.target === el.infiniteExportModalBackdrop) closeInfiniteExportModal();
        });
      }
      if (el.btnExportInfSingle) {
        el.btnExportInfSingle.addEventListener('click', () => {
          closeInfiniteExportModal();
          exportActiveNoteToPdf('single');
        });
      }
      if (el.btnExportInfSplit) {
        el.btnExportInfSplit.addEventListener('click', () => {
          closeInfiniteExportModal();
          exportActiveNoteToPdf('split');
        });
      }

      // =====================================================================
      // 17. KEYBOARD SHORTCUTS & RESIZE
      // =====================================================================
      window.addEventListener('keydown', (e) => {
        if (document.activeElement?.tagName === 'INPUT' || document.activeElement?.tagName === 'SELECT' || document.activeElement?.tagName === 'TEXTAREA' || document.activeElement?.isContentEditable) {
          if (e.key === 'Escape') {
            commitTextEditor();
            closeLatexEditor();
          }
          return;
        }

        if (e.code === 'Space') {
          e.preventDefault();
          if (!spaceHeld) {
            spaceHeld = true;
            spacePanLast = null;
            updateCanvasCursors();
          }
        }
        if (e.code === 'KeyZ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
          if (!zHeld) {
            zHeld = true;
            zZoomAnchor = null;
            el.penCursor.style.display = 'none';
            el.eraserCursor.style.display = 'none';
            updateCanvasCursors();
          }
        }
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
          e.preventDefault();
          if (e.shiftKey) redo(); else undo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
          e.preventDefault();
          redo();
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            copySelectionToClipboard();
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            cutSelectionToClipboard();
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            duplicateSelection();
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key === ']') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            reorderSelectedObjects(e.shiftKey ? 'front' : 'forward');
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key === '[') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            reorderSelectedObjects(e.shiftKey ? 'back' : 'backward');
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key === '}') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            reorderSelectedObjects('front');
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key === '{') {
          if (state.selection && state.selection.items.length > 0) {
            e.preventDefault();
            reorderSelectedObjects('back');
          }
        } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
          e.preventDefault();
          selectAllInActiveLayer();
        } else if (e.key === 'Delete' || e.key === 'Backspace') {
          if (state.selection && state.selection.items.length > 0) {
            deleteCurrentSelection();
            return;
          }
          if (state.selectedImageId || state.selectedItem) {
            const note = getActiveNote();
            const page = note?.pages[state.activePageIndex];
            if (page) {
              pushUndoSnapshot();
              if (state.selectedImageId) {
                page.images = page.images.filter(im => im.id !== state.selectedImageId);
                state.selectedImageId = null;
              }
              if (state.selectedItem?.kind === 'text') {
                page.texts = (page.texts || []).filter(t => t.id !== state.selectedItem.id);
              } else if (state.selectedItem?.kind === 'eq') {
                page.equations = (page.equations || []).filter(eq => eq.id !== state.selectedItem.id);
              }
              state.selectedItem = null;
              scheduleSave();
              renderActiveView();
            }
          }
        } else if (e.key.toLowerCase() === 'e') {
          state.tool = 'eraser';
          updateToolbarUI();
        } else if (e.key.toLowerCase() === 'g') {
          state.tool = 'bucket';
          updateToolbarUI();
        } else if (e.key.toLowerCase() === 'v') {
          state.tool = 'select';
          updateToolbarUI();
        } else if (e.key.toLowerCase() === 'h') {
          state.tool = 'pan';
          updateToolbarUI();
        } else if (e.key.toLowerCase() === 't') {
          state.tool = 'text';
          updateToolbarUI();
        } else if (e.key.toLowerCase() === 'm') {
          state.tool = 'latex';
          updateToolbarUI();
        } else if (e.key.toLowerCase() === 'b') {
          el.btnSidebarToggle.click();
        } else if (!e.ctrlKey && !e.metaKey && !e.altKey && /^Numpad[0-9]$/.test(e.code)) {
          const digit = parseInt(e.code.slice(6), 10);
          const penIdx = digit === 0 ? 9 : digit - 1;
          const targetPen = state.pens[penIdx];
          if (targetPen) {
            e.preventDefault();
            state.tool = 'pen';
            state.activePenId = targetPen.id;
            state.selectedImageId = null;
            closePopovers();
            updateToolbarUI();
            renderActiveView();
          }
        } else if (e.key === 'Escape') {
          closePopovers();
          closeNoteModal();
          closeConfirm();
          if (typeof closeUpdateModal === 'function') closeUpdateModal();
          state.selectedImageId = null;
          renderActiveView();
        }
      });

      window.addEventListener('keyup', (e) => {
        if (e.code === 'Space') {
          spaceHeld = false;
          spacePanLast = null;
          updateCanvasCursors();
        }
        if (e.code === 'KeyZ') {
          zHeld = false;
          commitActiveZZoom();
          zZoomAnchor = null;
          updateCanvasCursors();
        }
      });

      window.addEventListener('blur', () => {
        if (spaceHeld || zHeld || activePointer?.mode === 'z-zoom') {
          commitActiveZZoom();
          spaceHeld = false;
          zHeld = false;
          spacePanLast = null;
          zZoomAnchor = null;
          updateCanvasCursors();
        }
      });

      window.addEventListener('resize', () => {
        if (getActiveNote()?.mode === 'infinite') {
          resizeInfiniteCanvas();
        }
      });

      window.addEventListener('mousedown', (e) => {
        if (!e.target.closest('.popover') && !e.target.closest('.pen-btn') && !e.target.closest('#btnNewPen') && !e.target.closest('#toolEraser') && !e.target.closest('#toolBucket') && !e.target.closest('#btnTheme') && !e.target.closest('#toolSelect')) {
          closePopovers();
        }
        if (!e.target.closest('#canvasContextMenu')) {
          closeCanvasContextMenu();
        }
      });

      // =====================================================================
      // 18. INITIALIZATION
      // =====================================================================
      // Folder & Settings Listeners
      el.btnOpenFolder.addEventListener('click', pickLocalFolder);
      el.btnSettingsPickFolder.addEventListener('click', pickLocalFolder);
      el.btnReconnectFolder.addEventListener('click', reconnectSavedFolder);
      el.btnSettingsReconnect.addEventListener('click', reconnectSavedFolder);
      el.btnRefreshTree.addEventListener('click', refreshFolderTree);

      el.btnFolderSettings.addEventListener('click', () => {
        updateFolderUI();
        el.settingsModalBackdrop.classList.add('open');
      });
      el.btnCloseSettingsModal.addEventListener('click', () => el.settingsModalBackdrop.classList.remove('open'));
      el.btnDoneSettingsModal.addEventListener('click', () => el.settingsModalBackdrop.classList.remove('open'));
      function triggerJsonDownload(payload, filename) {
        const json = JSON.stringify(payload);
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      }

      if (el.btnExportCurrentNote) {
        el.btnExportCurrentNote.addEventListener('click', () => {
          const note = getActiveNote();
          if (!note) { showToast('No active note to export'); return; }
          const safeName = (note.title || 'note').replace(/[^a-z0-9_\- ]/gi, '_').trim() || 'note';
          triggerJsonDownload(
            { format: 'goat-note-single', version: 1, exportedAt: Date.now(), note },
            `${safeName}.goatnote`
          );
          showToast('Note backup exported!');
        });
      }

      if (el.btnExportAllNotes) {
        el.btnExportAllNotes.addEventListener('click', () => {
          if (!state.notes || state.notes.length === 0) { showToast('No notes to export'); return; }
          const stamp = new Date().toISOString().slice(0, 10);
          triggerJsonDownload(
            {
              format: 'goat-note-backup',
              version: 1,
              exportedAt: Date.now(),
              notes: state.notes,
              settings: {
                theme: state.theme,
                pens: state.pens,
                highlighter: state.highlighter,
                snapOptions: state.snapOptions,
                pressureEnabled: state.pressureEnabled,
                penOnly: state.penOnly,
                showInfinitePageBorders: state.showInfinitePageBorders,
                infinitePagePreset: state.infinitePagePreset,
                infinitePageCustomW: state.infinitePageCustomW,
                infinitePageCustomH: state.infinitePageCustomH
              }
            },
            `InkCanvas-Studio-Backup-${stamp}.goatnote`
          );
          showToast(`Exported ${state.notes.length} note${state.notes.length === 1 ? '' : 's'}!`);
        });
      }

      if (el.btnImportBackup && el.importBackupFileInput) {
        el.btnImportBackup.addEventListener('click', () => {
          el.importBackupFileInput.value = '';
          el.importBackupFileInput.click();
        });
        el.importBackupFileInput.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          try {
            const raw = await file.text();
            const parsed = JSON.parse(raw);
            let incomingNotes = [];
            if (parsed && parsed.format === 'goat-note-backup' && Array.isArray(parsed.notes)) {
              incomingNotes = parsed.notes;
            } else if (parsed && parsed.format === 'goat-note-single' && parsed.note && Array.isArray(parsed.note.pages)) {
              incomingNotes = [parsed.note];
            } else if (parsed && Array.isArray(parsed.pages)) {
              // Raw .goatnote (or legacy .inknote) file saved by PC local folder sync
              incomingNotes = [parsed];
            } else if (Array.isArray(parsed)) {
              incomingNotes = parsed.filter(n => n && Array.isArray(n.pages));
            }
            if (incomingNotes.length === 0) {
              showToast('Invalid or empty backup file');
              return;
            }
            const existingIds = new Set(state.notes.map(n => n.id));
            let lastImportedId = null;
            for (const srcNote of incomingNotes) {
              const copy = JSON.parse(JSON.stringify(srcNote));
              if (!copy.id || existingIds.has(copy.id)) {
                copy.id = uid('note');
                copy.title = (copy.title || 'Imported Note') + ' (Imported)';
              }
              copy.updatedAt = Date.now();
              if (!copy.createdAt) copy.createdAt = copy.updatedAt;
              if (Array.isArray(copy.pages)) {
                copy.pages.forEach(pg => ensurePageLayers(pg));
              }
              state.notes.push(copy);
              existingIds.add(copy.id);
              await dbPutNote(copy);
              lastImportedId = copy.id;
            }
            renderNotesList();
            if (lastImportedId) openNote(lastImportedId);
            showToast(`Imported ${incomingNotes.length} note${incomingNotes.length === 1 ? '' : 's'}!`);
          } catch (err) {
            console.error('Import failed:', err);
            showToast('Could not import file — invalid JSON');
          }
        });
      }

      el.btnSettingsDisconnect.addEventListener('click', () => {
        state.fsRootHandle = null;
        state.fsTree = null;
        state.activeFileHandle = null;
        state.activeFilePath = null;
        updateFolderUI();
        renderNotesList();
        el.settingsModalBackdrop.classList.remove('open');
        showToast('Switched to Browser Storage');
      });

      el.btnNewFolder.addEventListener('click', () => {
        el.inputNewFolderName.value = '';
        el.folderModalBackdrop.classList.add('open');
        setTimeout(() => el.inputNewFolderName.focus(), 50);
      });
      el.btnCloseFolderModal.addEventListener('click', () => el.folderModalBackdrop.classList.remove('open'));
      el.btnCancelFolderModal.addEventListener('click', () => el.folderModalBackdrop.classList.remove('open'));
      el.btnCreateFolderConfirm.addEventListener('click', async () => {
        const name = sanitizeFileName(el.inputNewFolderName.value);
        const dirHandle = getTargetDirHandle();
        if (!dirHandle || !name) return;
        try {
          await dirHandle.getDirectoryHandle(name, { create: true });
          const newPath = state.selectedDirPath ? `${state.selectedDirPath}/${name}` : name;
          state.expandedDirs.add(state.selectedDirPath);
          state.expandedDirs.add(newPath);
          state.selectedDirPath = newPath;
          el.folderModalBackdrop.classList.remove('open');
          await refreshFolderTree();
          showToast(`Created folder "${name}"`);
        } catch (err) {
          console.error(err);
          showToast('Could not create folder.');
        }
      });

      async function init() {
        if (window.innerWidth <= 860 && el.sidebar) el.sidebar.classList.add('collapsed');
        db = await openDB();
        const savedPens = await dbGetSetting('pens', null);
        if (Array.isArray(savedPens) && savedPens.length > 0) {
          state.pens = savedPens;
          state.activePenId = savedPens[0].id;
        }
        state.theme = await dbGetSetting('theme', 'midnight');
        applyTheme(state.theme);
        const savedSelMode = await dbGetSetting('selectMode', 'box');
        state.selectMode = savedSelMode === 'lasso' ? 'lasso' : 'box';
        const savedSnapOpts = await dbGetSetting('snapOptions', null);
        if (savedSnapOpts && typeof savedSnapOpts === 'object') {
          state.snapOptions = {
            endpoint: savedSnapOpts.endpoint !== false,
            intersection: savedSnapOpts.intersection !== false,
            center: savedSnapOpts.center !== false,
            stroke: savedSnapOpts.stroke !== false
          };
        }
        state.eraserMode = await dbGetSetting('eraserMode', 'size');
        state.eraserRadius = await dbGetSetting('eraserRadius', 18);
        state.pressureEnabled = await dbGetSetting('pressureEnabled', true);
        state.penOnly = await dbGetSetting('penOnly', false);
        state.showInfinitePageBorders = await dbGetSetting('showInfinitePageBorders', false);
        state.infinitePagePreset = await dbGetSetting('infinitePagePreset', 'A4');
        state.infinitePageCustomW = await dbGetSetting('infinitePageCustomW', 794);
        state.infinitePageCustomH = await dbGetSetting('infinitePageCustomH', 1123);

        state.notes = await dbGetAllNotes();
        if (state.notes.length === 0) {
          const starter = createDefaultNoteObject('Quick Note', 'infinite');
          state.notes.push(starter);
          await dbPutNote(starter);
        }

        // Check for remembered local PC folder handle
        const savedDir = await dbGetSetting('savedFolderHandle', null);
        if (savedDir && typeof savedDir.queryPermission === 'function') {
          state.fsSavedHandle = savedDir;
          try {
            const perm = await savedDir.queryPermission({ mode: 'readwrite' });
            if (perm === 'granted') {
              await connectDirectoryHandle(savedDir);
              updateToolbarUI();
              return;
            }
          } catch {}
        }

        updateFolderUI();
        const sorted = [...state.notes].sort((a, b) => b.updatedAt - a.updatedAt);
        updateToolbarUI();
        openNote(sorted[0].id);
      }

      const updateModalBackdrop = document.getElementById('updateModalBackdrop');
      const btnCloseUpdateModal = document.getElementById('btnCloseUpdateModal');

      function closeUpdateModal() {
        if (updateModalBackdrop) updateModalBackdrop.classList.remove('open');
      }

      if (btnCloseUpdateModal) {
        btnCloseUpdateModal.addEventListener('click', closeUpdateModal);
      }
      if (updateModalBackdrop) {
        updateModalBackdrop.addEventListener('click', (e) => {
          if (e.target === updateModalBackdrop) closeUpdateModal();
        });
      }

      const VERSION_CACHE_KEY = 'goatnote_latest_release_cache';
      const appVersionBadge = document.getElementById('appVersionBadge');
      let latestReleaseInfo = {
        version: 'v1.5.0',
        date: 'Dec 19, 2026',
        details: []
      };

      function renderUpdateModalContent(info) {
        const verEl = document.getElementById('updateModalVersion');
        const dateEl = document.getElementById('updateModalDate');
        const titleEl = document.getElementById('updateModalTitle');
        const listEl = document.getElementById('updateModalList');
        if (verEl) verEl.textContent = info.version || 'Update';
        if (dateEl) dateEl.textContent = info.date || '';
        if (titleEl) titleEl.textContent = "What's New";
        if (listEl) {
          listEl.innerHTML = '';
          const details = Array.isArray(info.details) ? info.details : [];
          if (details.length > 0) {
            listEl.style.display = 'flex';
            details.forEach((itemText) => {
              const li = document.createElement('li');
              li.textContent = itemText;
              listEl.appendChild(li);
            });
          } else {
            listEl.style.display = 'none';
          }
        }
      }

      function applyVersionBadgeLabel(label) {
        if (!appVersionBadge || !label) return;
        const clean = String(label).trim();
        appVersionBadge.textContent = /^v\d/i.test(clean) ? clean : (clean.length > 14 ? clean.slice(0, 14) + '…' : clean);
      }

      if (appVersionBadge) {
        appVersionBadge.addEventListener('click', () => {
          renderUpdateModalContent(latestReleaseInfo);
          if (updateModalBackdrop) updateModalBackdrop.classList.add('open');
        });
      }

      // Restore cached release label immediately for offline sessions
      try {
        const cachedRaw = localStorage.getItem(VERSION_CACHE_KEY);
        if (cachedRaw) {
          const cached = JSON.parse(cachedRaw);
          if (cached && cached.version && /^v\d+\.\d+(\.\d+)?$/i.test(String(cached.version).trim())) {
            latestReleaseInfo = cached;
            applyVersionBadgeLabel(cached.version);
          }
        }
      } catch {}

      async function maybeShowUpdateModal() {
        if (!updateModalBackdrop || !window.fetch) return;
        let lastSeen = null;
        try { lastSeen = localStorage.getItem(UPDATE_SEEN_KEY); } catch {}

        try {
          const res = await fetch(GITHUB_UPDATE_API, {
            cache: 'no-store',
            headers: { Accept: 'application/vnd.github+json' }
          });
          if (!res.ok) return;
          const commits = await res.json();
          const latest = Array.isArray(commits) ? commits[0] : null;
          const sha = latest && latest.sha ? String(latest.sha) : '';
          if (!sha) return;

          const rawMsg = (latest.commit && latest.commit.message ? String(latest.commit.message) : 'Update').trim();
          const msgLines = rawMsg.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
          const headline = msgLines[0] || 'Update';
          // Only version commits (e.g. "v1.4.1") drive the badge / What's New.
          // Other commits (docs, guide uploads) must not replace the version label.
          if (!/^v\d+\.\d+(\.\d+)?$/i.test(headline)) return;
          const detailLines = msgLines.slice(1).map(l => l.replace(/^[-*•]\s*/, '')).filter(Boolean);

          const rawDate = latest.commit && latest.commit.author && latest.commit.author.date;
          const formattedDate = rawDate
            ? new Date(rawDate).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
            : '';

          latestReleaseInfo = { version: headline, date: formattedDate, details: detailLines };
          applyVersionBadgeLabel(headline);
          try { localStorage.setItem(VERSION_CACHE_KEY, JSON.stringify(latestReleaseInfo)); } catch {}

          if (sha === lastSeen) return;

          renderUpdateModalContent(latestReleaseInfo);

          const reveal = () => {
            updateModalBackdrop.classList.add('open');
            try { localStorage.setItem(UPDATE_SEEN_KEY, sha); } catch {}
          };

          const checkSplash = () => {
            const splash = document.getElementById('appSplash');
            if (!splash || splash.classList.contains('is-leaving')) {
              setTimeout(reveal, splash ? 460 : 80);
            } else {
              setTimeout(checkSplash, 150);
            }
          };
          checkSplash();
        } catch {
          // Offline or API rate-limited: keep cached badge and fail silently
        }
      }

      init();
      maybeShowUpdateModal();
    })();
