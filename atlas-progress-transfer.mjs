import ids from './atlas-progress-ids.mjs';

export const BACKUP_FORMAT = 'lumiose-atlas-progress-v1';
export const MAX_BACKUP_BYTES = 65536;
const PROGRESS = 'lumiose-atlas-reconstruction-v1';
const HOME = 'lumiose-atlas-gh-pages-home-register-v1';
const MABLE = 'lumiose-atlas-gh-pages-mable-claims-v1';
const nativeKeys = {
  check: 'lumiose-atlas-progress', sideCheck: 'lumiose-atlas-side-progress',
  legendCheck: 'lumiose-atlas-legends', pickup: 'lumiose-atlas-items', screw: 'lumiose-atlas-screws',
};
const allowed = Object.fromEntries(Object.entries(ids).map(([key, values]) => [key, new Set(values)]));
const object = value => value !== null && typeof value === 'object' && !Array.isArray(value);
function read(storage, key, fallback, predicate) {
  const raw = storage.getItem(key);
  const value = raw === null ? fallback : JSON.parse(raw);
  if (!predicate(value)) throw new Error('Existing progress has an unreadable format. Nothing was overwritten.');
  return { raw, value };
}
const isList = x => Array.isArray(x) && x.every(v => typeof v === 'string' || Number.isInteger(v));
const isMap = x => object(x) && Object.values(x).every(v => typeof v === 'boolean');
const isProgress = x => object(x) && Object.keys(nativeKeys).every(k => !Object.hasOwn(x, k) || isMap(x[k]));
const checked = x => Object.keys(x).filter(k => x[k] === true);
const known = (key, values) => [...new Set(values.map(String))].filter(x => allowed[key].has(x));

export function readBackup(text) {
  if (typeof text !== 'string' || new TextEncoder().encode(text).length > MAX_BACKUP_BYTES) throw new Error('This file is too large to be an Atlas backup.');
  let backup;
  try { backup = JSON.parse(text); } catch (_) { throw new Error('Choose a valid Atlas backup file.'); }
  if (!object(backup) || backup.format !== BACKUP_FORMAT || !object(backup.progress)
      || Object.keys(backup.progress).length !== Object.keys(allowed).length)
    throw new Error('This file is not a supported Atlas backup.');
  return Object.fromEntries(Object.entries(allowed).map(([key, permitted]) => {
    const list = Object.hasOwn(backup.progress, key) ? backup.progress[key] : null;
    if (!Array.isArray(list) || list.length > permitted.size || list.some(id => typeof id !== 'string' || !permitted.has(id))
        || new Set(list).size !== list.length) throw new Error('The backup contains unrecognised or duplicate checkmarks. Nothing was changed.');
    return [key, list];
  }));
}

export function makeBackup(storage, edition) {
  if (!['workspace','github'].includes(edition)) throw new Error('Unrecognised Atlas edition.');
  const value = edition === 'github' ? read(storage, PROGRESS, {}, isProgress).value : {};
  const progress = Object.fromEntries(Object.entries(nativeKeys).map(([kind, key]) => [
    kind, known(kind, edition === 'workspace' ? read(storage, key, [], isList).value : checked(value[kind] ?? {})),
  ]));
  progress.home = known('home', checked(read(storage, HOME, {}, isMap).value));
  progress.mable = edition === 'github' ? known('mable', read(storage, MABLE, [], isList).value) : [];
  return {format: BACKUP_FORMAT, progress};
}

export function mergeBackup(storage, text) {
  const progress = readBackup(text);
  const before = read(storage, PROGRESS, {}, isProgress);
  const merged = {...before.value};
  let additions = 0;
  const add = (map, list) => {
    const next = {...map};
    for (const id of list) {
      if (next[id] !== true) { next[id] = true; additions++; }
    }
    return next;
  };
  const writes = [];
  for (const key of Object.keys(nativeKeys)) {
    if (progress[key].length) merged[key] = add(merged[key] ?? {}, progress[key]);
  }
  if (additions) writes.push([PROGRESS, before.raw, merged]);
  if (progress.home.length) {
    const home = read(storage, HOME, {}, isMap);
    const earlier = additions, next = add(home.value, progress.home);
    if (additions !== earlier) writes.push([HOME, home.raw, next]);
  }
  if (progress.mable.length) {
    const mable = read(storage, MABLE, [], isList);
    const have = new Set(mable.value.map(String));
    const extra = progress.mable.filter(id => !have.has(id));
    additions += extra.length;
    if (extra.length) writes.push([MABLE, mable.raw, [...mable.value, ...extra.map(Number)]]);
  }
  const applied = [];
  try {
    for (const [key, raw, value] of writes) {
      storage.setItem(key, JSON.stringify(value));
      applied.push([key, raw]);
    }
  } catch (_) {
    let restored = true;
    for (const [key, raw] of applied.reverse()) {
      try { if (raw === null) storage.removeItem(key); else storage.setItem(key, raw); } catch (_) { restored = false; }
    }
    throw new Error(restored ? 'The browser could not save this import. Your prior progress was not changed.' :
      'The browser interrupted the import. Some checkmarks may have been added; none were intentionally cleared. Keep your backup and check your progress.');
  }
  return additions;
}

// The two GitHub Pages paths share storage but not all progress keys.
export function transferPageEdition(declared, pathname) {
  const isWorkspaceCopy = /(?:^|\/)workspace-v48\/dist(?:\/|$)/i.test(pathname);
  if (isWorkspaceCopy && declared !== 'workspace') return null;
  return ['github', 'workspace'].includes(declared) ? declared : null;
}

if (typeof document !== 'undefined') {
  const edition = transferPageEdition(document.body.dataset.edition, location.pathname);
  const output = document.querySelector('#progress-status');
  const file = document.querySelector('#progress-file');
  const apply = document.querySelector('#progress-apply');
  let pending = null, request = 0;
  const exportButton = document.querySelector('#progress-export');
  if (edition === null) {
    exportButton.disabled = true;
    output.textContent = 'This transfer page does not match this guide. No progress was changed.';
  } else exportButton.addEventListener('click', () => {
    try {
      const backup = makeBackup(localStorage, edition);
      const count = Object.values(backup.progress).reduce((total, group) => total + group.length, 0);
      if (!count) { output.textContent = 'No saved checkmarks were found. Try the browser and device you used to play.'; return; }
      const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type:'application/json'}));
      const link = document.createElement('a');
      link.href = url; link.download = 'lumiose-atlas-progress.json';
      document.body.append(link); link.click(); link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
      output.textContent = 'Downloaded a backup with ' + count + ' checkmarks. Nothing on this site was changed.';
    } catch (_) { output.textContent = 'Could not read your saved progress in this browser. Nothing was changed.'; }
  });
  if (edition === 'github') {
    document.querySelector('#progress-import').hidden = false;
    file.addEventListener('change', async () => {
      const token = ++request;
      pending = null; apply.disabled = true;
      const chosen = file.files[0];
      if (!chosen) {output.textContent = 'No backup selected.'; return;}
      try {
        if (chosen.size > MAX_BACKUP_BYTES) throw new Error('This file is too large to be an Atlas backup.');
        const contents = await chosen.text();
        if (token !== request) return;
        const data = readBackup(contents);
        const count = Object.values(data).reduce((sum, group) => sum + group.length, 0);
        pending = contents; apply.disabled = !count;
        output.textContent = count + ' checkmarks in this backup. Import adds checkmarks without clearing existing ones.';
      } catch (error) { if (token === request) output.textContent = error.message; }
    });
    apply.addEventListener('click', () => {
      if (pending === null) return;
      try {
        const count = mergeBackup(localStorage, pending);
        pending = null; apply.disabled = true; file.value = '';
        output.textContent = count ? 'Added ' + count + ' checkmarks in the root GitHub guide. Reopen that guide to see them.' :
          'No new checkmarks to add. Your existing progress was kept.';
      } catch (error) { output.textContent = error.message; }
    });
  }
}
