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
  home: [269, 30, 28], 'section:walkthrough': [221, 74, 32],
  'section:sidequests': [285, 57, 28], 'section:dimension': [255, 78, 26],
  'section:bosses': [4, 77, 30], 'section:alphas': [17, 60, 29],
  'section:maps': [174, 86, 24], 'section:items': [43, 87, 25],
  'section:legends': [235, 52, 41], 'section:secrets': [322, 40, 24],
  'section:rewards': [58, 52, 21], 'section:battles': [352, 82, 25],
  'section:berries': [131, 39, 27], 'section:starters': [187, 82, 20],
  'section:pokedex': [24, 92, 33], 'section:essentials': [211, 19, 32],
  'section:sources': [250, 13, 33],
  alphas: [8, 39, 36], 'atlas-explorer': [185, 51, 26], battles: [350, 42, 36],
  'boss-guide': [1, 81, 32], 'clothing-guide': [337, 52, 28],
  'collectible-fieldbook': [31, 34, 24], coverage: [232, 13, 44],
  'game-content': [12, 53, 38], 'guide-directory': [263, 68, 34],
  'hair-beauty-guide': [294, 36, 40], 'home-connection': [196, 72, 26],
  'hyperspace-maps': [280, 49, 40], items: [47, 89, 24], journey: [199, 85, 33],
  legendaries: [237, 57, 29], 'lumiose-3d': [247, 78, 32],
  'mable-research': [12, 29, 27], maps: [172, 82, 25], 'mega-dimension': [260, 58, 28],
  rewards: [51, 43, 31], 'royale-guide': [347, 69, 34], 'sector-maps': [204, 85, 18],
  sewers: [211, 13, 34], 'shiny-hunting': [327, 77, 34], shops: [37, 49, 30],
  'side-missions': [283, 61, 30], 'type-chart': [224, 26, 39], walkthrough: [221, 84, 35]
});

function sectionKey(id) {
  const key = 'section:' + id;
  return Object.hasOwn(atlasPalette, key) ? key : 'home';
}

export function atlasThemeKey(pathname, hash = '') {
  const slug = pathname.split('/').pop()?.replace(/\.html$/i, '').toLowerCase();
  // The original map's sewer chapter is the same destination as the standalone sewer map.
  if (slug === 'maps' && hash.toLowerCase() === '#sewer-maps') return 'sewers';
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
  setSwatch(root, 'maps', '--atlas-map-tab');
  setSwatch(root, 'collectible-fieldbook', '--atlas-photo-tab');
  addEventListener('hashchange', current);
  addEventListener('popstate', current);
  // The home shell changes hashes with replaceState, which emits no hashchange.
  const rail = document.querySelector('#sideNav');
  if (rail) new MutationObserver(current).observe(rail, {
    attributes: true, subtree: true, attributeFilter: ['aria-current']
  });

  for (const node of document.querySelectorAll(
    '#sideNav a[href], .guide-site-menu nav a[href], .atlas-map-mini-menu a[href], .atlas-page-paths a[href], main button[data-go], main .cta[href], main .small-cta[href], main .guide-back[href], main .city-action-links a[href], .atlas-directory nav[aria-label="Popular guide sections"] a[href]'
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
