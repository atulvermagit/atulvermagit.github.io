{
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;

  /* Day and night */
  const tint = () => { $('meta[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--bg').trim(); };
  $('.theme').addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'night' ? 'day' : 'night';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    tint();
  });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', e => {
    let saved = null; try { saved = localStorage.getItem('theme'); } catch {}
    if (!saved) { root.dataset.theme = e.matches ? 'night' : 'day'; tint(); }
  });
  tint();

  /* Hero: pick a line or topic to light up its links and see the work behind it. Pick it again to clear. */
  for (const [box, say] of [[$('.attn'), $('.attn .say')], [$('.ring'), $('.ringbox .say')]]) {
    const picks = $$('button', box), lines = $$('path[data-p]', box);
    picks.forEach((b, i) => {
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => {
        const on = b.getAttribute('aria-pressed') !== 'true';
        picks.forEach(o => o.setAttribute('aria-pressed', o === b && on));
        box.classList.toggle('picked', on);
        lines.forEach(l => l.classList.toggle('hot', l.dataset.p.split(' ').includes(String(i))));
        if (!on) { say.textContent = say.dataset.rest; return; }
        const to = b.dataset.to, card = $(`.card[href="${to}"] .txt p`), link = document.createElement('a');
        link.href = to;
        link.textContent = card ? 'Read the case study' : 'See more';
        say.replaceChildren((b.dataset.say ?? card.textContent) + ' ', link);
      });
    });
  }

  /* Case studies: the address decides which one is open, so each can be shared as a link */
  const cases = $$('dialog.case');
  const sync = () => {
    const want = cases.find(d => '#' + d.id === location.hash);
    for (const d of cases) if (d !== want && d.open) d.close();
    if (want && !want.open) { want.showModal(); want.scrollTop = 0; }
  };
  for (const d of cases) {
    d.addEventListener('close', () => {
      if (location.hash === '#' + d.id) history.replaceState(null, '', location.pathname + location.search);
    });
    $('.x', d).addEventListener('click', () => d.close());
  }
  addEventListener('hashchange', sync);
  sync();

  /* Phone menu */
  const menu = $('.menu'), nav = $('#nav');
  const show = on => { nav.classList.toggle('show', on); menu.setAttribute('aria-expanded', on); };
  menu.addEventListener('click', () => show(!nav.classList.contains('show')));
  nav.addEventListener('click', e => { if (e.target.closest('a')) show(false); });
  addEventListener('keydown', e => { if (e.key === 'Escape') show(false); });

  /* Mark the section being read in the header */
  const links = new Map($$('#nav a').map(a => [a.hash.slice(1), a]));
  const reading = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      const a = links.get(target.id);
      if (isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    }
  }, { rootMargin: '-45% 0px -54% 0px' });
  for (const id of links.keys()) reading.observe(document.getElementById(id));

  /* Copy email */
  const copy = $('#copy');
  copy.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(copy.dataset.copy); copy.textContent = 'Copied'; }
    catch { copy.textContent = 'Copy failed'; }
    setTimeout(() => { copy.textContent = 'Copy email'; }, 1800);
  });
}
