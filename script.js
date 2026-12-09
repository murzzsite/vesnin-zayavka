const LEAD_ENDPOINT = 'https://leads.vesninbase.ru/api/v1/leads';

(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasGsap = !!(window.gsap && window.ScrollTrigger);
  const fmt = n => Math.round(n).toLocaleString('ru-RU');
  const plural = (n, a, b, c) => { n = Math.abs(n) % 100; const d = n % 10; if (n > 10 && n < 20) return c; if (d > 1 && d < 5) return b; if (d === 1) return a; return c; };

  const yearEl = $('#year'); if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* header + burger */
  const header = $('#header');
  const onScroll = () => header && header.classList.toggle('scrolled', window.scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = $('#burger'), nav = $('#nav');
  const setNav = open => { burger.classList.toggle('is-open', open); nav.classList.toggle('is-open', open); burger.setAttribute('aria-expanded', open); };
  burger && burger.addEventListener('click', () => setNav(!nav.classList.contains('is-open')));
  nav && $$('a', nav).forEach(a => a.addEventListener('click', () => setNav(false)));

  /* smooth scroll (lenis) */
  let lenis = null;
  if (!reduce && window.Lenis) {
    lenis = new Lenis({ duration: 1.1, smoothWheel: true });
    if (hasGsap) {
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add(t => lenis.raf(t * 1000));
      gsap.ticker.lagSmoothing(0);
    } else {
      const raf = t => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
    }
  }
  $$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
    const href = a.getAttribute('href'); if (href.length < 2) return;
    const t = $(href); if (!t) return;
    e.preventDefault();
    if (lenis) lenis.scrollTo(t, { offset: -72 });
    else window.scrollTo({ top: t.getBoundingClientRect().top + scrollY - 72, behavior: reduce ? 'auto' : 'smooth' });
  }));

  /* hero title: word masks */
  const h1 = $('[data-split]');
  if (h1 && hasGsap && !reduce) {
    h1.innerHTML = h1.textContent.trim().split(' ').map(w => `<span class="ln"><span>${w}</span></span>`).join(' ');
    gsap.from($$('.ln > span', h1), { yPercent: 110, duration: 1.2, ease: 'expo.out', stagger: .09, delay: .1 });
    gsap.from(['.hero__sub', '.hero__act', '.hero__note'], { y: 24, opacity: 0, duration: 1, ease: 'power3.out', stagger: .08, delay: .45 });
  }

  /* day scene */
  const day = $('#day');
  const moving = $$('.blk:not(.blk--keep)', day);
  const freedH = $('#freedH'), freedM = $('#freedM'), now = $('#dayNow');
  const total = moving.reduce((s, b) => s + +b.dataset.min, 0);
  const setFreed = min => { freedH.textContent = Math.floor(min / 60); freedM.textContent = String(Math.floor(min % 60)).padStart(2, '0'); };
  const finalText = 'Осталось главное: планёрка и разговоры с клиентами.';
  if (hasGsap && !reduce && day) {
    gsap.registerPlugin(ScrollTrigger);
    const tl = gsap.timeline({ defaults: { ease: 'power3.inOut' } });
    moving.forEach((b, i) => {
      tl.to(b, { x: () => b.offsetWidth + 8, duration: 1 }, i)
        .to($('.blk__a', b), { opacity: 1, duration: .45, ease: 'power1.out' }, i + .5);
    });
    tl.to({}, { duration: .6 });
    let last = -2;
    const nb = t => t.replace(/(\d) (\d)/g, '$1 $2').replace(/ ₽/g, ' ₽');
    tl.eventCallback('onUpdate', () => {
        const t = tl.time();
        let freed = 0;
        moving.forEach((b, i) => { freed += Math.min(1, Math.max(0, t - i)) * +b.dataset.min; });
        setFreed(freed);
        const idx = Math.min(moving.length, Math.floor(t + .5));
        if (idx !== last) {
          last = idx;
          now.textContent = idx === 0 ? 'Пример дня, время условное.' : idx >= moving.length ? finalText : nb('Забирает: ' + moving[idx - 1].dataset.sol);
        }
    });
    ScrollTrigger.create({
      trigger: day, start: 'top top', end: () => '+=' + Math.round(innerHeight * 2.6),
      pin: '.day__pin', scrub: .6, animation: tl, invalidateOnRefresh: true
    });
  } else if (day) {
    day.classList.add('is-done'); setFreed(total); now.textContent = finalText;
  }

  /* manifest words */
  const man = $('[data-words]');
  if (man && hasGsap && !reduce) {
    man.innerHTML = man.textContent.trim().split(/\s+/).map(w => `<span class="w">${w}</span>`).join(' ');
    const ws = $$('.w', man);
    ScrollTrigger.create({
      trigger: man, start: 'top 80%', end: 'bottom 45%', scrub: true,
      onUpdate: s => { const k = s.progress * ws.length; ws.forEach((w, i) => { w.style.opacity = i < k ? 1 : .18; }); }
    });
  }

  /* marquee, speed follows scroll velocity */
  const track = $('#marquee');
  if (track && !reduce) {
    track.innerHTML += track.innerHTML;
    let x = 0, half = 0, vis = true;
    const measure = () => { half = track.scrollWidth / 2; };
    measure(); addEventListener('resize', measure);
    if ('IntersectionObserver' in window) new IntersectionObserver(e => { vis = e[0].isIntersecting; }).observe(track);
    let prev = performance.now();
    const loop = t => {
      const dt = Math.min(64, t - prev); prev = t;
      if (vis && half) {
        const v = lenis ? Math.min(40, Math.abs(lenis.velocity || 0)) : 0;
        x -= (0.05 + v * 0.02) * dt;
        if (-x >= half) x += half;
        track.style.transform = `translate3d(${x}px,0,0)`;
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /* section entrances */
  if (hasGsap && !reduce) {
    $$('main section:not(.hero):not(.day)').forEach(sec => {
      const parts = $$('.h2, .calc__intro p, .sol__top p, .contact__txt p, .chips, .calc__box, .form, .pay', sec);
      if (!parts.length) return;
      gsap.from(parts, { y: 28, opacity: 0, duration: 1, ease: 'power3.out', stagger: .08,
        scrollTrigger: { trigger: sec, start: 'top 78%', once: true } });
    });
  }

  /* counters in cases */
  const counters = $$('[data-count]');
  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const el = e.target, to = +el.dataset.count, t0 = performance.now();
      const tick = t => { const p = Math.min(1, (t - t0) / 1200); el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(tick); };
      requestAnimationFrame(tick); io.unobserve(el);
    }), { threshold: .5 });
    counters.forEach(c => io.observe(c));
  }

  /* calculator */
  const rP = $('#rPeople'), rH = $('#rHours'), rR = $('#rRate');
  const calc = () => {
    const p = +rP.value, h = +rH.value, r = +rR.value;
    $('#oPeople').textContent = p; $('#oHours').textContent = h; $('#oRate').textContent = fmt(r);
    const hours = Math.round(p * h * 52 / 12);
    const money = hours * r;
    $('#resHours').textContent = fmt(hours);
    $('#resHours').nextElementSibling.textContent = plural(hours, 'час', 'часа', 'часов') + ' в месяц уходит на рутину';
    $('#resMoney').textContent = fmt(money) + ' ₽';
    $('#resYear').textContent = fmt(money * 12) + ' ₽';
    [rP, rH, rR].forEach(i => i.style.setProperty('--p', ((i.value - i.min) / (i.max - i.min) * 100) + '%'));
  };
  [rP, rH, rR].forEach(i => i && i.addEventListener('input', calc));
  if (rP) calc();

  /* solution filter */
  const chips = $$('.chip'), rows = $$('.srow');
  chips.forEach(c => c.addEventListener('click', () => {
    chips.forEach(x => { x.classList.toggle('is-on', x === c); x.setAttribute('aria-pressed', x === c); });
    const f = c.dataset.f;
    const show = rows.filter(r => f === 'all' || r.dataset.c.split(' ').includes(f));
    rows.forEach(r => r.classList.toggle('is-hidden', !show.includes(r)));
    if (hasGsap && !reduce) gsap.fromTo(show, { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: .5, ease: 'power3.out', stagger: .035 });
    if (hasGsap) ScrollTrigger.refresh();
  }));

  /* метка канала: ?from=... (или utm_source) уходит в бота как ?start= */
  const qs = new URLSearchParams(location.search);
  const from = (qs.get('from') || qs.get('utm_source') || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 64);
  if (from) $$('a[data-bot]').forEach(a => { a.href = 'https://t.me/agent_systembot?start=' + from; });

  /* lead form -> client API */
  const form = $('#leadForm'), msg = $('#formMsg');
  const uuid = () => crypto.randomUUID ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g, c => (+c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> +c / 4).toString(16));
  let pending = null; // неподтверждённая заявка: повтор тех же данных идёт с тем же request_id
  let sending = false;
  form && form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
    const btn = $('button[type="submit"]', form);
    const fd = new FormData(form);
    const val = k => String(fd.get(k) || '').trim();
    if (val('_gotcha')) return;
    const data = { name: val('name'), contact: val('contact') };
    if (val('topic')) data.topic = val('topic');
    if (val('message')) data.message = val('message');
    $$('.is-err', form).forEach(x => x.classList.remove('is-err'));
    msg.className = 'form__msg'; msg.textContent = '';
    const errs = [];
    if (!data.name) { form.elements.name.classList.add('is-err'); errs.push('имя'); }
    if (data.contact.length < 4) { form.elements.contact.classList.add('is-err'); errs.push('Telegram или телефон'); }
    if (!form.elements.consent.checked) { form.elements.consent.closest('.agree').classList.add('is-err'); errs.push('согласие на обработку данных'); }
    if (errs.length) { msg.classList.add('err'); msg.textContent = 'Заполните: ' + errs.join(', ') + '.'; return; }
    const key = JSON.stringify(data);
    if (!pending || pending.key !== key) pending = { key, id: uuid() };
    const payload = { request_id: pending.id, ...data, consent: true, consent_version: 'web-1.1' };
    if (from) payload.source = from;
    const orig = btn.textContent; sending = true; btn.disabled = true; btn.textContent = 'Отправляем...';
    try {
      const resp = await fetch(LEAD_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
      if (resp.status !== 200 && resp.status !== 201) throw new Error('HTTP ' + resp.status);
      pending = null;
      form.reset(); msg.classList.add('ok'); msg.textContent = 'Заявка отправлена. Мы свяжемся с вами, чтобы договориться о разборе.';
    } catch (err) {
      msg.classList.add('err'); msg.innerHTML = 'Не удалось отправить. Попробуйте ещё раз или <a href="https://t.me/ttonechkaa?text=%D0%97%D0%B4%D1%80%D0%B0%D0%B2%D1%81%D1%82%D0%B2%D1%83%D0%B9%D1%82%D0%B5%21%20%D0%A5%D0%BE%D1%87%D1%83%20%D1%80%D0%B0%D0%B7%D0%BE%D0%B1%D1%80%D0%B0%D1%82%D1%8C%2C%20%D1%87%D1%82%D0%BE%20%D0%B2%20%D0%BC%D0%BE%D1%91%D0%BC%20%D0%B1%D0%B8%D0%B7%D0%BD%D0%B5%D1%81%D0%B5%20%D0%BC%D0%BE%D0%B6%D0%BD%D0%BE%20%D0%B0%D0%B2%D1%82%D0%BE%D0%BC%D0%B0%D1%82%D0%B8%D0%B7%D0%B8%D1%80%D0%BE%D0%B2%D0%B0%D1%82%D1%8C." target="_blank" rel="noopener">напишите нам в Telegram</a>.';
    } finally { sending = false; btn.disabled = false; btn.textContent = orig; }
  });

  if (hasGsap) addEventListener('load', () => ScrollTrigger.refresh());
})();
