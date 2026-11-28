(() => {
  const root = document.querySelector('#nearby');
  if (!root) return;
  const data = JSON.parse(root.querySelector('#brookdale-map-data').textContent);
  const plot = root.querySelector('.map-plot');
  const basemap = root.querySelector('.map-base');
  const leaders = root.querySelector('.map-lines');
  const pins = root.querySelector('.map-pins');
  const controls = Array.from(root.querySelectorAll('[data-map-view]'));
  const info = root.querySelector('.map-context');
  const svgNS = 'http://www.w3.org/2000/svg';
  let view = 'nearby';
  let selected = '';
  const directory = root.querySelector('.nearby-directory');
  root.querySelector('.map-mode').hidden = false;
  info.hidden = false;
  directory.open = location.hash.startsWith('#nearby-place-');
  let queued = false;

  function showInfo(id) {
    const place = data.places.find(p => p.id === id);
    selected = id;
    pins.querySelectorAll('button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.id === id)));
    info.replaceChildren();
    const heading = document.createElement('h4');
    const note = document.createElement('p');
    heading.textContent = place ? place.name : 'Select a destination';
    note.textContent = place
      ? [place.address, place.hint].filter(Boolean).join(' · ')
      : 'Tap or click a marker for the address and directions.';
    if (place?.time) {
      if (note.textContent) note.append(document.createTextNode(' · '));
      const icon = document.createElementNS(svgNS,'svg');
      icon.setAttribute('viewBox','0 0 24 24');
      icon.setAttribute('aria-hidden','true');
      icon.classList.add('ico');
      const mark = document.createElementNS(svgNS,'use');
      mark.setAttribute('href','#brookdale-' + place.mode);
      icon.append(mark);
      note.append(icon,document.createTextNode(place.time));
    }
    info.append(heading, note);
    if (place) {
      const details = document.createElement('a');
      details.href = '#nearby-' + place.id;
      details.addEventListener('click', () => { directory.open = true; });
      details.textContent = 'Guide entry';
      if (place.route) {
        const route = document.createElement('a');
        route.href = place.route;
        route.textContent = place.mode === 'walking' ? 'Walking directions' : 'Driving directions';
        info.append(route, document.createTextNode(' · '));
      }
      info.append(details);
    }
  }

  function render() {
    const box = plot.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const small = box.width < 600;
    const diameter = small ? 27 : 33;
    const gap = diameter + 5;
    const buffer = diameter / 2 + 2;
    const placed = [];
    const visible = data.places.filter(p => p.view === view);
    leaders.setAttribute('viewBox', '0 0 ' + box.width + ' ' + box.height);
    leaders.replaceChildren();
    pins.replaceChildren();

    for (const place of visible) {
      const [normX,normY] = place.xy;
      const x = normX * box.width;
      const y = normY * box.height;
      let marker = [x, y];
      const options = [[x, y]];
      for (const radius of [gap, gap * 1.45, gap * 1.95, gap * 2.5]) {
        for (let step = 0; step < 16; step++) {
          const angle = step * Math.PI / 8;
          options.push([x + radius * Math.cos(angle), y + radius * Math.sin(angle)]);
        }
      }
      marker = options.find(([a,b]) => a >= buffer && b >= buffer && a <= box.width-buffer && b <= box.height-buffer
        && placed.every(([p,q]) => Math.hypot(a-p,b-q) >= gap)) ?? [Math.min(box.width-buffer,Math.max(buffer,x)),Math.min(box.height-buffer,Math.max(buffer,y))];
      placed.push(marker);

      if (Math.hypot(marker[0]-x,marker[1]-y) > 3) {
        const line = document.createElementNS(svgNS,'line');
        for (const [k,v] of Object.entries({x1:x,y1:y,x2:marker[0],y2:marker[1]})) line.setAttribute(k,v);
        const dot = document.createElementNS(svgNS,'circle');
        for (const [k,v] of Object.entries({cx:x,cy:y,r:3})) dot.setAttribute(k,v);
        leaders.append(line,dot);
      }
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'map-pin';
      button.dataset.id = place.id;
      button.style.left = marker[0] / box.width * 100 + '%';
      button.style.top = marker[1] / box.height * 100 + '%';
      button.style.setProperty('--pin-color', data.colors[place.category]);
      button.setAttribute('aria-label', place.name);
      button.setAttribute('aria-pressed', String(place.id === selected));
      button.title = place.name;
      button.innerHTML = '<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><use href="#brookdale-' + place.category + '"></use></svg>';
      button.addEventListener('click', () => showInfo(place.id));
      pins.append(button);

    }
  }

  function choose(next) {
    view = next;
    controls.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mapView === view)));
    basemap.src = view === 'nearby' ? 'assets/nearby-local.webp' : 'assets/nearby-region.webp';
    basemap.alt = view === 'nearby' ? 'Street map of the Brookdale neighborhood in Santa Clara' : 'Street map of the wider Santa Clara and Cupertino area';
    showInfo('');
    render();
  }
  controls.forEach(button => button.addEventListener('click', () => choose(button.dataset.mapView)));
  new ResizeObserver(() => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; render(); });
  }).observe(plot);
  choose('nearby');
})();
