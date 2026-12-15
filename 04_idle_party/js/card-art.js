const artDirectory = 'assets/runtime/pic/heroes-r2/';

export function cardPortrait(id) {
  return artDirectory + id + '-face.webp';
}

export function cardArt(id) {
  return artDirectory + id + '-card.webp';
}
