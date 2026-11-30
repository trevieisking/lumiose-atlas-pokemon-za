const field = document.getElementById('field-item-search');
const status = document.getElementById('field-item-results');
const zones = [...document.querySelectorAll('#field-item-zones > article')];
const normalize = value => value.toLowerCase().trim().replace(/\btm\s+(?=\d)/g, 'tm');
field.hidden = false;
field.addEventListener('input', () => {
  const query = normalize(field.value);
  let count = 0;
  for (const zone of zones) {
    let shown = 0;
    for (const row of zone.querySelectorAll('.item-list > li')) {
      row.hidden = query !== '' && !normalize(row.textContent).includes(query);
      // Some guide lists use an explicit display value, so hidden also needs a style.
      row.style.display = row.hidden ? 'none' : '';
      if (!row.hidden) shown++;
    }
    zone.hidden = shown === 0;
    zone.style.display = zone.hidden ? 'none' : '';
    count += shown;
  }
  status.textContent = query ? count + (count === 1 ? ' matching entry' : ' matching entries') : '';
});
