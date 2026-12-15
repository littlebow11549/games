(() => {
  if (new URLSearchParams(location.search).get('icons') !== '35d') return;
  // The two administration pages live one level below the player entry.
  const gameRoot = new URL('../', document.currentScript.src);
  const folder = 'assets/runtime/pic/branding/creator-35d/';
  document.querySelectorAll('link[rel="icon"],link[rel="apple-touch-icon"]').forEach(link => link.remove());
  function install(rel, path, size) {
    const link = document.createElement('link');
    link.rel = rel;
    link.href = new URL(path, gameRoot).href;
    if (size) {
      link.type = 'image/png';
      link.sizes = size + 'x' + size;
    }
    document.head.append(link);
  }
  install('icon', folder + 'favicon-16.png', 16);
  install('icon', folder + 'favicon-32.png', 32);
  install('apple-touch-icon', folder + 'portrait-180.png', 180);
  install('manifest', 'creator-35d.webmanifest');
})();
