// Both docks use the same actions as the expedition buttons. A modal owns its
// own dock because browsers make everything outside an open dialog inert.
const destinations = [
  ['march','遠征'], ['roster','隊伍'], ['expeditions','副本'], ['draw','招募'], ['shop','商城']
];

const panel = document.getElementById('panel');
const fieldDock = document.getElementById('game-dock');
const panelDock = document.createElement('nav');
panelDock.className = 'panel-dock';
panelDock.setAttribute('aria-label', '遊戲主選單');
panel.append(panelDock);

function fillDock(dock) {
  for (const [screen, label] of destinations) {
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
    const icon = document.createElement('img');
    icon.className = 'dock-emblem';
    icon.src = 'assets/runtime/pic/gui-v7/nav_' + ({march:'expedition_compass',roster:'party_roster',expeditions:'dungeon_tome',draw:'recruit_invitation',shop:'shop_storefront'})[screen] + '.png';
    icon.alt = '';
    icon.draggable = false;
    const caption = document.createElement('span');
    caption.className = 'dock-caption';
    caption.textContent = label;
    button.append(icon, caption);
    dock.append(button);
  }
}
fillDock(fieldDock);
fillDock(panelDock);
fieldDock.hidden = false;
fieldDock.firstElementChild.setAttribute('aria-current', 'page');

function updatePanelDock() {
  const screen = panel.dataset.screen;
  const parentScreen = {
    history:'draw', weapon:'draw', featured:'draw', limited:'draw',
    armory:'roster', training:'roster', archive:'roster',
    material:'expeditions', daily:'march', camp:'march', maps:'march', help:'march', station:'march'
  };
  const current = panel.open ? (parentScreen[screen] || screen) : null;
  const march = fieldDock.firstElementChild;
  if (panel.open) march.removeAttribute('aria-current');
  else march.setAttribute('aria-current', 'page');
  for (const button of panelDock.children) {
    if (button.dataset.destination === current) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  }
  document.getElementById('panel-body').scrollTop = 0;
}
new MutationObserver(updatePanelDock).observe(panel, {attributes:true, attributeFilter:['data-screen','open']});
