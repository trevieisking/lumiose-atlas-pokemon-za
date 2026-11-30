(() => {
  const search = document.querySelector('#alpha-filter');
  const cards = [...document.querySelectorAll('.alpha-location')];
  const empty = document.querySelector('#alpha-no-results');
  search?.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const card of cards) {
      const matches = !query || (card.dataset.alphaSearch + ' ' + card.textContent).toLocaleLowerCase().includes(query);
      card.hidden = !matches;
      if (matches) visible++;
    }
    empty.hidden = visible > 0;
  });
  const dlcSearch = document.querySelector('#alpha-dlc-filter');
  const rows = [...document.querySelectorAll('[data-alpha-dlc-search]')];
  dlcSearch?.addEventListener('input', () => {
    const query = dlcSearch.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const row of rows) {
      row.hidden = !!query && !row.dataset.alphaDlcSearch.includes(query);
      if (!row.hidden) visible++;
    }
    document.querySelector('#alpha-dlc-empty').hidden = visible > 0;
  });
})();
