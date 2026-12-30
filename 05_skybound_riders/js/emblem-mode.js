// Art review is opt-in for this page only. Keep training, rewards, storage and
// input independent of it. Importing these modules in Node or a worker is safe.
export const artPreview = new URLSearchParams(globalThis.location?.search || '').get('art') === 'celestial';
