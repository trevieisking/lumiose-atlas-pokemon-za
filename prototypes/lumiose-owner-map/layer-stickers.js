(() => {
  const controls = [...document.querySelectorAll('input[data-layer]')];
  function sync() {
    for (const box of controls) document.getElementById('layer-'+box.dataset.layer).style.display=box.checked?'':'none';
  }
  for (const box of controls) box.addEventListener('change',sync);
  document.getElementById('clearLayers').addEventListener('click',() => {
    controls.forEach(box => { box.checked=false; });
    sync();
  });
  sync();
})();
