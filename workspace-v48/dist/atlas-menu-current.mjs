// Reveal the highlight in its own scroll box, without moving page scroll or focus.
const menu = typeof document === 'undefined' ? null : document.querySelector('.guide-site-menu, .sidebar');
if(menu){
  let last;
  function reveal(){
    const active=menu.querySelector('nav a[aria-current]');
    if(!active||active===last)return;
    last=active;
    const viewport=menu.getBoundingClientRect();
    const link=active.getBoundingClientRect();
    const edge=8;
    if(menu.scrollWidth>menu.clientWidth && (link.left<viewport.left+edge||link.right>viewport.right-edge)){
      const left=menu.scrollLeft+link.left-viewport.left-(menu.clientWidth-link.width)/2;
      menu.scrollLeft=Math.max(0,left);
    }
    if(menu.scrollHeight>menu.clientHeight && (link.top<viewport.top+edge||link.bottom>viewport.bottom-edge)){
      const top=menu.scrollTop+link.top-viewport.top-(menu.clientHeight-link.height)/2;
      menu.scrollTop=Math.max(0,top);
    }
  }
  let frame;
  function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(reveal);}
  new MutationObserver(schedule).observe(menu,{subtree:true,attributes:true,attributeFilter:['aria-current']});
  addEventListener('resize',()=>{last=undefined;schedule();},{passive:true});
  schedule();
}

// A route owns one accent. Swatches are navigation cues, never status or game-type colours.
export const atlasPalette = Object.freeze({
  home: [260, 43, 37], 'section:walkthrough': [216, 65, 31],
  'section:sidequests': [300, 40, 34], 'section:dimension': [275, 48, 32],
  'section:bosses': [9, 67, 34], 'section:alphas': [27, 68, 30],
  'section:maps': [189, 60, 28], 'section:items': [36, 77, 28],
  'section:legends': [229, 53, 34], 'section:secrets': [320, 41, 34],
  'section:rewards': [50, 71, 25], 'section:battles': [347, 62, 33],
  'section:berries': [131, 39, 27], 'section:starters': [169, 56, 27],
  'section:pokedex': [204, 63, 31], 'section:essentials': [155, 33, 28],
  'section:sources': [246, 22, 38],
  alphas: [19, 51, 33], 'atlas-explorer': [182, 58, 25], battles: [356, 58, 30],
  'boss-guide': [2, 65, 34], 'clothing-guide': [331, 43, 35],
  'collectible-fieldbook': [42, 62, 28], coverage: [234, 16, 36],
  'game-content': [12, 51, 36], 'guide-directory': [250, 52, 34],
  'hair-beauty-guide': [290, 42, 33], 'home-connection': [195, 52, 30],
  'hyperspace-maps': [284, 56, 31], items: [30, 74, 30], journey: [211, 49, 39],
  legendaries: [237, 52, 35], 'lumiose-3d': [171, 62, 23],
  'mable-research': [150, 57, 26], maps: [199, 70, 26], 'mega-dimension': [270, 64, 33],
  rewards: [54, 76, 23], 'royale-guide': [344, 69, 30], 'sector-maps': [185, 39, 33],
  sewers: [161, 29, 26], 'shiny-hunting': [315, 62, 32], shops: [72, 63, 24],
  'side-missions': [307, 51, 33], 'type-chart': [223, 47, 36], walkthrough: [208, 72, 28]
});

function sectionKey(id) {
  const key = 'section:' + id;
  return Object.hasOwn(atlasPalette, key) ? key : 'home';
}

export function atlasThemeKey(pathname, hash = '') {
  const slug = pathname.split('/').pop()?.replace(/\.html$/i, '').toLowerCase();
  if (!slug || slug === 'index') return sectionKey(hash.replace(/^#/, '').split(':')[0].toLowerCase());
  return Object.hasOwn(atlasPalette, slug) ? slug : null;
}

function setSwatch(node, key, prefix) {
  const [h,s,l] = atlasPalette[key];
  node.style.setProperty(prefix + '-ink', `hsl(${h} ${s}% ${l}%)`);
  node.style.setProperty(prefix + '-wash', key === 'section:berries' ? '#e3f0dc' :
    `hsl(${h} ${Math.max(29,s-12)}% 92%)`);
}

function colourAtlas() {
  const root = document.documentElement;
  const current = () => {
    const key = atlasThemeKey(location.pathname, location.hash);
    if (!key || root.dataset.atlasTheme === key) return;
    setSwatch(root, key, '--atlas-route');
    root.dataset.atlasTheme = key;
  };
  current();
  if (!root.hasAttribute('data-atlas-theme')) return;
  addEventListener('hashchange', current);
  addEventListener('popstate', current);
  // The home shell changes hashes with replaceState, which emits no hashchange.
  const rail = document.querySelector('#sideNav');
  if (rail) new MutationObserver(current).observe(rail, {
    attributes: true, subtree: true, attributeFilter: ['aria-current']
  });

  for (const node of document.querySelectorAll(
    '#sideNav a[href], .guide-site-menu nav a[href], .atlas-map-mini-menu a[href], .atlas-page-paths a[href], main button[data-go], main .cta[href], main .small-cta[href], main .guide-back[href], main .city-action-links a[href]'
  )) {
    let key;
    if (node.dataset.go) key = sectionKey(node.dataset.go);
    else {
      const raw = node.getAttribute('href');
      if (!raw || raw.startsWith('#') && !document.getElementById('home')) continue;
      try {
        const url = new URL(raw, location.href);
        if (url.origin !== location.origin) continue;
        // Root-relative site links belong to Atlas on the native host, not at a GitHub account's root.
        if (location.pathname.includes('/workspace-v48/dist/') && !url.pathname.includes('/workspace-v48/dist/')) continue;
        key = atlasThemeKey(url.pathname, url.hash);
      } catch { continue; }
    }
    if (key) {
      node.dataset.atlasDestination = key;
      setSwatch(node, key, '--atlas-link');
    }
  }
}
if (typeof document !== 'undefined') colourAtlas();
