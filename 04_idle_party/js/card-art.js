const artDirectory = 'assets/runtime/pic/heroes-17a/';

export function cardPortrait(id) {
  return artDirectory + id + '-face.webp';
}

export function cardArt(id) {
  return artDirectory + id + '-card.webp';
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
