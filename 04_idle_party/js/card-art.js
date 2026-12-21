const originalArt = new Set([
  'pot', 'bear', 'flag', 'medic', 'runner', 'runner-sr', 'nilo',
  'neon', 'yaocen', 'kuroha', 'queen', 'frostbear'
]);

function artDirectory(id) {
  if (originalArt.has(id)) return 'assets/runtime/pic/heroes-r2/';
  if (id === 'selevna') return 'assets/runtime/pic/heroes-17a/';
  return 'assets/runtime/pic/heroes-17d/';
}

export function cardPortrait(id) {
  return artDirectory(id) + id + '-face.webp';
}

export function cardArt(id) {
  return artDirectory(id) + id + '-card.webp';
}

// Reused squad slots can change members before the next portrait finishes decoding.
export function showCardPortrait(image, id) {
  const source = cardPortrait(id);
  if (image.getAttribute('src') === source) return;
  image.style.visibility = 'hidden';
  image.src = source;
  image.decode().then(() => {
    if (image.getAttribute('src') === source) image.style.removeProperty('visibility');
  }, () => {});
}
