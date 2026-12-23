(function () {
  const root = document.documentElement;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = selector => document.querySelector(selector);
  const $$ = selector => Array.from(document.querySelectorAll(selector));

  /* Years of experience, counted from January 2016 */
  const now = new Date();
  const months = (now.getFullYear() - 2016) * 12 + now.getMonth();
  $$('.years').forEach(element => {
    element.textContent = months % 12 === 0 ? months / 12 : (months / 12).toFixed(1);
  });

  /* The name always fills the width */
  const title = $('h1');
  function fitName() {
    title.style.setProperty('--name', '100px');
    const letters = title.lastElementChild.offsetLeft + title.lastElementChild.offsetWidth - title.firstElementChild.offsetLeft;
    const byWidth = title.clientWidth / letters * 100;
    title.style.setProperty('--name', `${Math.min(byWidth, innerHeight * 0.62).toFixed(2)}px`);
  }

  /* About: words darken as they are read */
  const statement = $('.statement');
  const words = statement.textContent.trim().split(/\s+/).map(word => {
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  statement.replaceChildren(...words.flatMap((span, i) => i ? [' ', span] : [span]));

  /* Navigation */
  const bar = $('#bar'), toggle = $('#toggle'), pill = $('.pill');
  const links = $$('#menu a');
  const targets = links.map(link => $(link.getAttribute('href')));
  let current = null;

  function movePill() {
    pill.style.opacity = current ? 1 : 0;
    if (!current) return;
    pill.style.setProperty('--x', `${current.offsetLeft}px`);
    pill.style.setProperty('--w', `${current.offsetWidth}px`);
  }

  function setMenu(open) {
    bar.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    toggle.querySelector('use').setAttribute('href', open ? '#i-close' : '#i-menu');
  }
  toggle.addEventListener('click', () => setMenu(!bar.classList.contains('open')));
  links.forEach(link => link.addEventListener('click', () => setMenu(false)));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && bar.classList.contains('open')) {
      setMenu(false);
      toggle.focus();
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!bar.contains(event.target)) setMenu(false);
  });

  /* Tint: the page's pale colour blends from one section to the next */
  const tint = $('#tint');
  const tinted = $$('[data-scene]').map(element => ({ element, viz: element.querySelector('.viz') }));
  let tintNow = '';

  function readTints() {
    tinted.forEach(section => {
      const hex = getComputedStyle(section.element).getPropertyValue('--tint').trim();
      section.rgb = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    });
    tintNow = '';
  }

  function paintTint(top) {
    let i = 0;
    while (i < tinted.length - 1 && tinted[i + 1].top - top < view * 0.85) i++;
    let rgb = tinted[i].rgb;
    if (i) {
      const travel = Math.min(1, Math.max(0, (0.85 - (tinted[i].top - top) / view) / 0.7));
      const amount = travel * travel * (3 - 2 * travel);
      rgb = tinted[i - 1].rgb.map((value, n) => Math.round(value + (rgb[n] - value) * amount));
    }
    const colour = `rgb(${rgb.join(' ')})`;
    if (colour === tintNow) return;
    tintNow = colour;
    tint.style.backgroundColor = colour;
    // On phones the picture is a solid panel that the words slide under
    if (innerWidth <= 800) tinted.forEach(section => { if (section.viz) section.viz.style.setProperty('--bg', colour); });
  }

  /* Scroll: positions are measured on resize, so each frame only does arithmetic */
  let tops = [], statementTop = 0, statementHeight = 0, view = innerHeight, queued = false;

  function measure() {
    view = innerHeight;
    tops = targets.map(target => target.getBoundingClientRect().top + scrollY);
    tinted.forEach(section => { section.top = section.element.getBoundingClientRect().top + scrollY; });
    tintNow = '';
    const box = statement.getBoundingClientRect();
    statementTop = box.top + scrollY;
    statementHeight = box.height;
    movePill();
    update();
  }

  function update() {
    queued = false;
    const top = scrollY;
    paintTint(top);
    let index = -1;
    tops.forEach((value, i) => { if (value <= top + view * 0.45) index = i; });
    if (top + view >= root.scrollHeight - 4) index = tops.length - 1;
    if (links[index] !== (current || undefined)) {
      if (current) current.removeAttribute('aria-current');
      current = links[index] || null;
      if (current) current.setAttribute('aria-current', 'true');
      movePill();
    }
    if (!still && Math.abs(statementTop + statementHeight / 2 - top) < view * 2) {
      const read = (top + view * 0.8 - statementTop) / (statementHeight + view * 0.2) * (words.length + 6);
      words.forEach((span, i) => {
        const amount = Math.min(1, Math.max(0, (read - i) / 6));
        if (span.amount === amount) return;
        span.amount = amount;
        span.style.setProperty('--o', 0.26 + amount * 0.74);
      });
    }
  }
  addEventListener('scroll', () => {
    if (!queued) requestAnimationFrame(update);
    queued = true;
  }, { passive: true });

  /* Reveal copy once as it arrives */
  if (!still && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.filter(entry => entry.isIntersecting).forEach((entry, i) => {
        entry.target.style.setProperty('--delay', `${Math.min(i, 7) * 0.045}s`);
        entry.target.classList.add('in');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    $$('.chapter header > *, .facts li, .big, .card, .awards .lead, .rows li, .contact .copy > .giant, .contact .lead, .ways li').forEach(element => {
      element.classList.add('reveal');
      observer.observe(element);
    });
  }

  /* Theme */
  const theme = $('#theme');
  function paintTheme() {
    const dark = root.classList.contains('dark');
    theme.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
    theme.querySelector('use').setAttribute('href', dark ? '#i-sun' : '#i-moon');
    readTints();
    paintTint(scrollY);
    $('meta[name="theme-color"]').content = dark ? '#0a0a0b' : '#e8effb';
    dispatchEvent(new Event('themechange'));
  }
  theme.addEventListener('click', () => {
    const dark = root.classList.toggle('dark');
    try { localStorage.setItem('darkMode', dark); } catch (error) { }
    paintTheme();
  });

  fitName();
  readTints();
  measure();
  paintTheme();
  let width = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth !== width) fitName();
    width = innerWidth;
    measure();
  });
  if (document.fonts) document.fonts.ready.then(() => { fitName(); measure(); });
  new ResizeObserver(measure).observe(document.body);
})();
