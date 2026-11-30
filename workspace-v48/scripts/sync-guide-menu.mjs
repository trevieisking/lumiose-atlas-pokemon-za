import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// The overview navigation is the source of truth for every public guide page.
const directory = new URL('../dist/', import.meta.url).pathname;
const overview = readFileSync(join(directory, 'index.html'), 'utf8');
const menu = overview.match(/<nav id="sideNav">([\s\S]*?)<\/nav>/)?.[1];
if (!menu) throw new Error('Overview menu missing');
const sharedMenu = menu.replace(/href="#/g, 'href="/#');
for (const file of readdirSync(directory).filter(name => name.endsWith('.html') && !['index.html', 'feedback-admin.html'].includes(name))) {
  const path = join(directory, file);
  let html = readFileSync(path, 'utf8');
  if (!html.includes('guide-subpage-header')) throw new Error(`Public page lacks a header: ${file}`);
  html = html.replace(/<details class="guide-submenu">[\s\S]*?<\/details>/, '');
  html = html.replace(/<aside class="guide-site-menu"[\s\S]*?<\/aside>/, '');
  const aside = `<aside class="guide-site-menu" aria-label="Guide navigation"><div class="side-kicker">EXPLORE THE GUIDE</div><nav aria-label="All guide sections">${sharedMenu}</nav></aside>`;
  html = html.replace(/<\/header>/, `</header>${aside}`);
  html = html.replace(/<body(?![^>]*class=)([^>]*)>/, '<body class="guide-with-menu"$1>');
  if (!html.includes('class="guide-with-menu"')) throw new Error(`Missing page layout: ${file}`);
  writeFileSync(path, html);
}
