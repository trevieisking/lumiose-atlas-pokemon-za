(() => {
  const el = id => document.getElementById(id);
  const select=el("clearSectorSelect"), focus=el("clearSectorFocus"), marker=el("clearSectorMarker");
  const panel=el("clearSectorPhoto"), title=el("clearSectorTitle"), photo=el("clearSectorImage");
  const full=el("clearSectorImageLink"), card=el("clearSectorCard"), status=el("clearSectorStatus");
  const update = () => {
    const { value, selectedOptions:[option] } = select;
    if (!value || !option) {
      marker.hidden=true; panel.hidden=true; status.textContent="Full city view. No sector selected.";
      return;
    }
    const { x, y, photo:src }=option.dataset;
    marker.style.left=x+"%"; marker.style.top=y+"%"; marker.hidden=!focus.checked;
    title.textContent=option.textContent;
    photo.alt="Original in-game close-up for "+option.textContent;
    if(photo.getAttribute("src")!==src) photo.src=src;
    full.href=src;
    card.href="sector-maps.html#"+encodeURIComponent(value);
    panel.hidden=false;
    status.textContent=option.textContent+" photo and directions are available below the map on phones.";
  };
  select.addEventListener("change",update);
  focus.addEventListener("change",update);
  update();
})();
