/* GitHub source preview: never write analytics or reports from a copied site. */
(() => {
  const pages = new URL('https://trevieisking.github.io/lumiose-atlas-pokemon-za/');
  const form = new URL('feedback.html', pages);
  const name = location.pathname.split('/').pop() || 'index.html';
  if (/^[a-z0-9-]+\.html$/i.test(name)) form.searchParams.set('page', pages.pathname + name);
  const tools = document.createElement('aside');
  tools.className = 'atlas-tools';
  tools.setAttribute('aria-label', 'Atlas feedback links');
  const link = (label, url) => {
    const a = document.createElement('a');
    a.textContent = label;
    a.href = url;
    return a;
  };
  tools.append(link('Report a problem or send a photo', form),
    ' · ', link('Private feedback admin', new URL('feedback-owner.html', pages)));
  document.body.append(tools);
})();
