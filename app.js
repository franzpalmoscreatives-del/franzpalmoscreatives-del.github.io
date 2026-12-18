(() => {
  const S = window.SITE, V = window.VIDEOS, CATS = window.CATEGORIES;
  // keep the category order from data.js; videos marked last: true go at the very end
  V.sort((a, b) => (!!a.last - !!b.last) || (CATS.indexOf(a.cat) - CATS.indexOf(b.cat)));
  const $ = s => document.querySelector(s);
  const thumb = v => `assets/thumbs/${v.id}.jpg`;
  const player = v => v.src
    ? `<video src="${v.src}" poster="assets/thumbs/${v.id}.jpg" controls autoplay playsinline></video>`
    : `<iframe src="https://drive.google.com/file/d/${v.id}/preview" allow="autoplay; fullscreen" allowfullscreen></iframe>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // ---------- site text ----------
  $('#yr').textContent = new Date().getFullYear();
  $('#statCount').textContent = V.length + '+';
  const words = ["I Don't Just Edit. I Engineer Attention.", 'AI Video Ads', S.location, 'Talking Heads · Podcasts · Animation'];
  const run = words.map(w => `<span>${esc(w)}</span><i>✦</i>`).join('');
  $('#marquee').innerHTML = run + run + run + run;

  // ---------- theme ----------
  $('#themeBtn').onclick = () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : !matchMedia('(prefers-color-scheme: light)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch (e) {}
  };

  // ---------- poster -> iframe ----------
  function poster(el, v) {
    el.innerHTML = `<div class="poster"><img src="${thumb(v)}" alt=""><span class="big-play">▶</span></div>`;
    el.querySelector('.poster').onclick = () => { el.innerHTML = player(v); };
  }
  const featured = V.find(v => v.featured) || V[0];
  poster($('#featuredPlayer'), featured);

  // ---------- modal ----------
  const modal = $('#modal');
  function open(v) {
    $("#modalFrame").innerHTML = player(v);
    $('#modalTitle').textContent = v.title;
    $('#modalCat').textContent = v.cat;
    modal.hidden = false; document.body.style.overflow = 'hidden';
  }
  function close() { modal.hidden = true; $('#modalFrame').innerHTML = ''; document.body.style.overflow = ''; }
  modal.addEventListener('click', e => { if (e.target.closest('[data-close]')) close(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });

  // ---------- filters ----------
  let cat = 'All', view = 'orbit';
  const filters = $('#filters');
  ['All', ...CATS].forEach(c => {
    const n = c === 'All' ? V.length : V.filter(v => v.cat === c).length;
    if (!n) return;
    const b = document.createElement('button');
    b.innerHTML = `${esc(c)} <sup>${n}</sup>`;
    if (c === cat) b.classList.add('on');
    b.onclick = () => { cat = c; filters.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); render(); };
    filters.appendChild(b);
  });
  document.querySelectorAll('.view-toggle button').forEach(b => b.onclick = () => {
    view = b.dataset.view;
    document.querySelectorAll('.view-toggle button').forEach(x => x.classList.toggle('on', x === b));
    render();
  });

  function list() {
    if (cat !== 'All') return V.filter(v => v.cat === cat);
    if (view === 'wall') return V;
    // Orbit "All": up to 7 of the top categories and 4 of the rest (one per batch) so the circle stays readable
    const seen = new Set(), per = {}, TOP = ['AI Drama & Story', 'AI Animation', 'AI Music Ads'];
    return V.filter(v => !seen.has(v.batch) && (v.last || (per[v.cat] = (per[v.cat] || 0) + 1) <= (TOP.includes(v.cat) ? 7 : 4)) && seen.add(v.batch));
  }

  // ---------- orbit ----------
  const orbit = $('#orbit'), center = $('#orbitCenter');
  function showCenter(v) {
    center.innerHTML = `<img src="${thumb(v)}" alt=""><span class="oc-play">▶</span><div class="oc-cap"><b>${esc(v.title)}</b>${esc(v.cat)}</div>`;
    center.onclick = () => open(v);
    center.style.cursor = 'pointer';
  }
  function renderOrbit(items) {
    orbit.querySelectorAll('.o-item').forEach(n => n.remove());
    // fill row by row (left, right, left, right...) so the list order reads top to bottom
    const sides = [items.filter((_, i) => i % 2 === 0), items.filter((_, i) => i % 2 === 1)];
    const perSide = Math.max(sides[0].length, 1);
    const R = Math.max(250, Math.min(520, perSide * 56 / 1.8));
    const Rx = Math.max(200, Math.min(R, orbit.clientWidth / 2 - 370)); // keep labels on screen
    orbit.style.setProperty('--d', R * 2 + 'px'); orbit.style.setProperty('--dx', Rx * 2 + 'px');
    orbit.style.setProperty('--h', R * 2 + 100 + 'px');
    const W = orbit.clientWidth, cx = W / 2, cy = R + 50;
    sides.forEach((arr, s) => arr.forEach((v, i) => {
      const t = arr.length === 1 ? 0 : -0.9 + (1.8 * i) / (arr.length - 1);
      const y = t * R, x = Rx * Math.sqrt(1 - (y / R) ** 2) + 6;
      const a = document.createElement('button');
      a.className = 'o-item' + (s === 0 ? ' left' : '');
      a.style.left = (s === 0 ? cx - x : cx + x) + 'px';
      a.style.top = cy + y + 'px';
      a.innerHTML = `<span class="dot"></span><img src="${thumb(v)}" alt="" loading="lazy"><span class="t" title="${esc(v.title)}">${esc(v.title)}</span><span class="tag">9:16</span>`;
      a.onmouseenter = () => { orbit.querySelectorAll('.o-item.active').forEach(n => n.classList.remove('active')); a.classList.add('active'); showCenter(v); };
      a.onfocus = a.onmouseenter;
      a.onclick = () => open(v);
      orbit.appendChild(a);
    }));
    if (items[0]) showCenter(items[0]);
  }

  // ---------- wall ----------
  function renderWall(items) {
    $('#wall').innerHTML = items.map((v, i) =>
      `<button class="tile" data-i="${i}"><img src="${thumb(v)}" alt="${esc(v.title)}" loading="lazy"><span class="pl">▶</span><div class="cap"><b>${esc(v.title)}</b><span>${esc(v.cat)}</span></div></button>`).join('');
    $('#wall').querySelectorAll('.tile').forEach(t => t.onclick = () => open(items[+t.dataset.i]));
  }

  function render() {
    const items = list();
    orbit.hidden = view !== 'orbit';
    $('#wall').hidden = view !== 'wall';
    $('#hint').textContent = view === 'orbit' ? 'Point at a name to preview it, click to play.' : 'Click any ad to play.';
    view === 'orbit' ? renderOrbit(items) : renderWall(items);
  }
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => view === 'orbit' && render(), 150); });
  render();

  // ---------- tools ----------
  const tools = [['Pr', 'Adobe Premiere Pro', '#00005b'], ['Ae', 'Adobe After Effects', '#1f0040'], ['Cc', 'CapCut', '#111'], ['Hf', 'Higgsfield', '#3b1d6e'],
    ['Kl', 'Kling AI', '#0b5'], ['Sd', 'Seedance', '#1565c0'], ['Mm', 'MiniMax Hailuo', '#e64a19'], ['Ve', 'Veo 3', '#1a73e8'], ['Gi', 'GPT Image', '#10a37f'],
    ['Nb', 'Nano Banana', '#f9a825'], ['Cl', 'Claude', '#d97757'], ['Su', 'Suno', '#222'], ['El', 'ElevenLabs', '#333'], ['Hg', 'HeyGen', '#6b4eff'], ['Tp', 'Topaz Video AI', '#0d47a1']];
  $('#tools-list').innerHTML = tools.map(([k, n, c]) => `<span><i style="background:${c}">${k}</i>${n}</span>`).join('');

  // ---------- contact ----------
  const btns = [];
  if (S.whatsapp) btns.push(`<a class="pill-btn big" href="https://wa.me/${S.whatsapp}" target="_blank" rel="noopener">Chat on WhatsApp <span>↗</span></a>`);
  if (S.email) btns.push(`<a class="pill-btn big ${btns.length ? 'ghost' : ''}" href="mailto:${S.email}">Email me <span>↗</span></a>`);
  btns.push(`<a class="pill-btn big ${btns.length ? 'ghost' : ''}" href="${S.driveFolder}" target="_blank" rel="noopener">Full portfolio on Drive <span>↗</span></a>`);
  $('#contactBtns').innerHTML = btns.join('');
})();
