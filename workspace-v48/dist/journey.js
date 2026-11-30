(() => {
  const search = document.querySelector('#journey-search');
  const stages = [...document.querySelectorAll('.journey-stage')];
  const help = document.querySelector('#journey-search-help');
  search?.addEventListener('input', () => {
    const query = search.value.trim().toLocaleLowerCase();
    let visible = 0;
    for (const stage of stages) {
      stage.hidden = !!query && !stage.textContent.toLocaleLowerCase().includes(query);
      if (!stage.hidden) visible++;
    }
    help.textContent = query ? `${visible} matching chapters. Clear the search to follow the full route.` : 'Type to find the matching chapter; the route stays in story order.';
  });
})();
