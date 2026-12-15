import { RECORDS } from './archive-data.js?v=20261215-R3.3';

export const ARCHIVE = RECORDS.map(([id, title, kind, rarity, note, key]) => ({
  id, code: String(id).padStart(3, '0'), title, kind, rarity, note, key
}));

export function previewPath(entry, frame = 0) {
  const suffix = entry.kind === '短片' && frame ? '-' + frame : '';
  return './assets/runtime/pic/archive/idle_party_folio' + entry.code + suffix + '.webp';
}

export function relatedEntries(entry) {
  return entry.key ? ARCHIVE.filter(other => other.id !== entry.id && other.key === entry.key) : [];
}

export function archivePage(query = '', filter = '全部', page = 0) {
  const search = query.trim().toLowerCase().replace(/^#/, '');
  const entries = ARCHIVE.filter(entry => {
    if (filter !== '全部' && filter !== entry.kind && filter !== entry.rarity) return false;
    if (!search) return true;
    if (/^\d{1,3}$/.test(search)) return entry.id === Number(search);
    return [entry.title, entry.note, entry.key, entry.rarity].join(' ').toLowerCase().includes(search);
  });
  const limit = 12;
  const pages = Math.ceil(entries.length / limit);
  return { items: entries.slice(page * limit, (page + 1) * limit), count: entries.length, pages };
}
