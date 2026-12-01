const regionalKey = {Lumiose:'lumiose', Hyperspace:'hyperspace'};

export function readDexAddress(search) {
  const params = new URLSearchParams(search);
  const key = params.get('dex');
  return {
    name: params.get('pokemon')?.trim() || '',
    source: key==='hyperspace' ? 'Hyperspace' : key==='lumiose' ? 'Lumiose' : ''
  };
}

export function dexCardHref(name, source) {
  const params = new URLSearchParams();
  params.set('dex', regionalKey[source]);
  params.set('pokemon', name);
  return 'index.html?' + params + '#pokedex';
}

export function updateDexAddress(href, source, name) {
  const url = new URL(href);
  if (regionalKey[source]) url.searchParams.set('dex', regionalKey[source]);
  else url.searchParams.delete('dex');
  if (name && regionalKey[source]) url.searchParams.set('pokemon', name);
  else url.searchParams.delete('pokemon');
  return url.pathname + url.search + url.hash;
}

export function resolveDexSource(name, requested, base, hyper) {
  const inBase = base.some(p=>p.name===name);
  const inHyper = hyper.some(p=>p.name===name);
  if (requested==='Hyperspace' && inHyper) return 'Hyperspace';
  if (requested==='Lumiose' && inBase) return 'Lumiose';
  return inBase ? 'Lumiose' : inHyper ? 'Hyperspace' : '';
}
