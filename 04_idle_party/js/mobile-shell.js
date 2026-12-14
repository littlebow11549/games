// Both docks use the same actions as the expedition buttons. A modal owns its
// own dock because browsers make everything outside an open dialog inert.
const destinations = [
  {screen:'march', label:'遠征', path:'M12 2 21 20 12 16 3 20 Z M12 3V15'},
  {screen:'roster', label:'隊伍', path:'M8 4a3 3 0 1 1 0 6a3 3 0 1 1 0-6 M2 20v-2a6 6 0 0 1 12 0v2 Z M15 5a3 3 0 1 1 0 6 M16 13q6 0 6 7h-5'},
  {screen:'story', label:'手記', path:'M12 6Q7 2 2 4v14q5-2 10 2q5-4 10-2V4q-5-2-10 2v14'},
  {screen:'draw', label:'招募', path:'M11 2Q10 10 3 12q7 1 8 9q1-8 8-9q-7-2-8-10Z M19 2v5 M16.5 4.5h5'},
  {screen:'shop', label:'商城', path:'M3 9 5 3h14l2 6 M3 9q1 5 5 1q4 4 8 0q4 4 5-1Z M5 12v9h14v-9 M10 21v-6h4v6'}
];

const panel = document.getElementById('panel');
const fieldDock = document.getElementById('game-dock');
const panelDock = document.createElement('nav');
panelDock.className = 'panel-dock';
panelDock.setAttribute('aria-label', '遊戲主選單');
panel.append(panelDock);

function fillDock(dock) {
  for (const {screen, label, path} of destinations) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.destination = screen;
    if (screen === 'march') {
      button.addEventListener('click', () => {
        if (panel.open) panel.close();
        fieldDock.querySelector('button').focus({preventScroll:true});
        window.scrollTo(0, 0);
      });
    } else {
      button.dataset.open = screen;
    }
    const icon = document.createElement('canvas');
    icon.width = icon.height = 48;
    icon.setAttribute('aria-hidden', 'true');
    const ctx = icon.getContext('2d');
    if (ctx) {
      ctx.scale(2, 2);
      ctx.strokeStyle = '#e7efff';
      ctx.lineWidth = 1.65;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.stroke(new Path2D(path));
    }
    button.append(icon, document.createTextNode(label));
    dock.append(button);
  }
}
fillDock(fieldDock);
fillDock(panelDock);
fieldDock.hidden = false;
fieldDock.firstElementChild.setAttribute('aria-current', 'page');

function updatePanelDock() {
  const screen = panel.dataset.screen;
  const current = ['history','weapon','featured','limited'].includes(screen) ? 'draw' : ['armory','training'].includes(screen) ? 'roster' : screen;
  for (const button of panelDock.children) {
    if (button.dataset.destination === current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  document.getElementById('panel-body').scrollTop = 0;
}
new MutationObserver(updatePanelDock).observe(panel, {attributes:true, attributeFilter:['data-screen','open']});
