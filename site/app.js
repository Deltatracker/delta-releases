// Delta website: shared bar, helpers and the small database client.
(function () {
  const CONFIG = {
    supabase: 'https://agtgaqiymnujddajkhak.supabase.co',
    // Public by design: it can only call the three submit/vote functions and read public ideas.
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFndGdhcWl5bW51amRkYWpraGFrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcyNTM0NzYsImV4cCI6MjExMjgyOTQ3Nn0.qZzWHIDsy1A1DxiOAklok7wH4unQv11mpKoVb8b12rs',
    play: 'https://play.google.com/store/apps/details?id=com.airdash.app',
    community: '', // set to the subreddit link once it exists
    email: 'deltalabs.app@gmail.com',
  };
  const root = document.documentElement.dataset.root || '';
  const page = document.body.dataset.page || 'home';

  const ICON = {
    home: 'M4 11.2 12 4l8 7.2V19a1 1 0 0 1-1 1h-4.2v-5.6H9.2V20H5a1 1 0 0 1-1-1z',
    roadmap: 'M5.5 21V4.5M5.5 4.5h11.5l-2.4 4 2.4 4H5.5',
    ideas: 'M9.2 17.6h5.6M10.2 20.6h3.6M12 3.4a6.1 6.1 0 0 0-3.7 11c.6.5.9 1.1.9 1.9v.3h5.6v-.3c0-.8.3-1.4.9-1.9a6.1 6.1 0 0 0-3.7-11z',
    report: 'M8.3 9.4a3.7 3.7 0 0 1 7.4 0v4.8a3.7 3.7 0 0 1-7.4 0zM12 10v8M4.5 12.8h3.8M15.7 12.8h3.8M5.6 7.2l2.8 1.8M18.4 7.2l-2.8 1.8M5.6 18.6l2.8-1.8M18.4 18.6l-2.8-1.8',
    chat: 'M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-8l-4.5 3.5V17H5a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 5 5.5z',
    get: 'M12 4v11m0 0-4.5-4.5M12 15l4.5-4.5M5 19.5h14',
  };
  const TABS = [['home', 'Home', ''], ['roadmap', 'Roadmap', 'roadmap/'], ['ideas', 'Ideas', 'ideas/'], ['report', 'Report', 'report/']];
  const X = { home: 44, roadmap: 108, ideas: 172, report: 236 };

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
    sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    sset(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} },
  };
  const tick = (ms) => { try { navigator.vibrate && navigator.vibrate(ms || 8); } catch (e) {} };
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function svg(d, color, size) {
    return `<svg width="${size || 22}" height="${size || 22}" viewBox="0 0 24 24"><path d="${d}" pathLength="1" fill="none" stroke="${color || 'currentColor'}" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  }
  function tile(href, color, title, sub, icon, ext) {
    return `<a class="pt" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''}><span class="ic" style="background:${color}24">${svg(icon, color, 19)}</span><b>${title}</b><span>${sub}</span></a>`;
  }

  // ---------- the bar ----------
  const dock = document.createElement('nav');
  dock.className = 'dock';
  dock.setAttribute('aria-label', 'Delta website');
  const communityTile = CONFIG.community
    ? tile(CONFIG.community, '#7FD4FF', 'Community', 'Talk with other users', ICON.chat, true)
    : tile(root + 'roadmap/', '#7FD4FF', 'Roadmap', "What's being built", ICON.roadmap);
  dock.innerHTML = `
    <div class="panel" aria-hidden="true">
      <div class="ask">What would you like to do?</div>
      <div class="grid">
        ${tile(root + 'ideas/#suggest', '#B9AEFF', 'Suggest an idea', 'Vote on others too', ICON.ideas)}
        ${tile(root + 'report/', '#FFB25E', 'Report a bug', 'Private to Delta', ICON.report)}
        ${communityTile}
        ${tile(CONFIG.play, '#3DEBB0', 'Get Delta', 'Google Play', ICON.get, true)}
      </div>
      <div class="live"><i></i><span data-building>Being built now</span></div>
    </div>
    <div class="tabs">
      <div class="lamp"></div>
      ${TABS.map(([k, l, href], i) => `<a class="tab" data-k="${k}" href="${root + href}" style="left:${12 + i * 64}px" aria-label="${l}"><span class="hl"></span><svg viewBox="0 0 24 24"><path d="${ICON[k]}" pathLength="1"/></svg><span class="lb">${l}</span></a>`).join('')}
    </div>
    <button class="plus" type="button" aria-label="More" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 20 20"><path d="M10 4v12M4 10h12" stroke="#06140F" stroke-width="2.4" stroke-linecap="round"/></svg></button>`;
  const scrim = document.createElement('div');
  scrim.className = 'scrim';
  document.body.append(scrim, dock);

  const lamp = dock.querySelector('.lamp');
  const tabs = [...dock.querySelectorAll('.tab')];
  const setLamp = (l, w, fast) => { lamp.classList.toggle('fast', !!fast); lamp.style.left = l + 'px'; lamp.style.width = w + 'px'; };
  function activate(k, from) {
    tabs.forEach(t => t.classList.toggle('on', t.dataset.k === k));
    const t = tabs.find(t => t.dataset.k === k);
    if (!t) return;
    if (from && from !== k && X[from] && !reduce) {
      setLamp(X[from] - 14, 28);
      t.classList.add('draw');
      requestAnimationFrame(() => requestAnimationFrame(() => {
        setLamp(Math.min(X[from], X[k]) - 14, Math.abs(X[k] - X[from]) + 28, true);
        t.classList.remove('draw'); t.classList.add('drawn');
        setTimeout(() => setLamp(X[k] - 14, 28), 150);
      }));
    } else {
      setLamp(X[k] - 14, 28);
    }
  }
  // Animate from the tab the visitor just left (multi-page site, so the bar picks up where it was).
  activate(page, store.sget('delta_tab'));
  store.sset('delta_tab', page);

  tabs.forEach(t => t.addEventListener('click', (e) => {
    const k = t.dataset.k;
    if (k === page) { e.preventDefault(); window.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    e.preventDefault(); tick();
    activate(k, page);
    setTimeout(() => { location.href = t.href; }, reduce ? 0 : 230);
  }));

  const plus = dock.querySelector('.plus');
  function setOpen(o) {
    dock.classList.toggle('open', o); scrim.classList.toggle('on', o);
    plus.setAttribute('aria-expanded', String(o));
    dock.querySelector('.panel').setAttribute('aria-hidden', String(!o));
    tick(o ? 12 : 6);
  }
  plus.addEventListener('click', () => setOpen(!dock.classList.contains('open')));
  scrim.addEventListener('click', () => setOpen(false));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });

  // ---------- toast ----------
  let toastEl, toastT;
  function toast(msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.append(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 2200);
  }

  // ---------- database ----------
  const H = { apikey: CONFIG.anonKey, Authorization: 'Bearer ' + CONFIG.anonKey };
  async function rpc(fn, args) {
    const r = await fetch(`${CONFIG.supabase}/rest/v1/rpc/${fn}`, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, H), body: JSON.stringify(args) });
    const text = await r.text();
    if (!r.ok) { let m = 'Something went wrong. Please try again.'; try { const j = JSON.parse(text); if (j.message && /Too many/.test(j.message)) m = j.message; } catch (e) {} throw new Error(m); }
    return text ? JSON.parse(text) : null;
  }
  async function select(path) {
    const r = await fetch(`${CONFIG.supabase}/rest/v1/${path}`, { headers: H });
    if (!r.ok) throw new Error('Could not load');
    return r.json();
  }
  async function upload(file) {
    const ext = (file.type.split('/')[1] || 'png').replace('jpeg', 'jpg');
    const name = `${new Date().toISOString().slice(0, 10)}/${crypto.randomUUID()}.${ext}`;
    const r = await fetch(`${CONFIG.supabase}/storage/v1/object/bug-shots/${name}`, { method: 'POST', headers: Object.assign({ 'Content-Type': file.type, 'x-upsert': 'false' }, H), body: file });
    if (!r.ok) throw new Error('The screenshot could not be added. Try a smaller image (under 6 MB).');
    return name;
  }
  function voterId() {
    let v = store.get('delta_voter');
    if (!v) { v = crypto.randomUUID(); store.set('delta_voter', v); }
    return v;
  }

  // Count what's being built for the panel line.
  fetch(root + 'site/roadmap.json').then(r => r.json()).then(j => {
    const n = (j.items || []).filter(i => i.status === 'building').length;
    const el = dock.querySelector('[data-building]');
    if (el && n) el.textContent = n === 1 ? '1 feature being built now' : `${n} features being built now`;
  }).catch(() => {});

  window.Delta = { CONFIG, root, toast, tick, rpc, select, upload, voterId, store, reduce };
})();
