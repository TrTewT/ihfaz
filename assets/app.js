/* Language redirects must run before paint. All other enhancements wait for the DOM.
 * The video is only requested after a visitor asks to watch it. No analytics. */
(function () {
  'use strict';

  var root = document.documentElement;
  var KEY = 'ihfaz.lang';
  var LANGS = ['en', 'fr', 'ar'];

  function stored() {
    try {
      var value = window.localStorage.getItem(KEY);
      return LANGS.indexOf(value) >= 0 ? value : null;
    } catch (e) {
      return null; // private browsing, storage refused: the browser's language decides
    }
  }

  function remember(lang) {
    try {
      window.localStorage.setItem(KEY, lang);
    } catch (e) {
      /* nothing to do: the choice simply is not kept */
    }
  }

  function preferred() {
    var kept = stored();
    if (kept) return kept;
    var list =
      navigator.languages && navigator.languages.length
        ? navigator.languages
        : [navigator.language || 'en'];
    for (var i = 0; i < list.length; i++) {
      var code = String(list[i]).slice(0, 2).toLowerCase();
      if (LANGS.indexOf(code) >= 0) return code;
    }
    return 'en';
  }

  // 1. the doors
  var door = root.getAttribute('data-door');
  if (door) {
    window.location.replace(
      door.replace('{lang}', preferred()) + window.location.search + window.location.hash,
    );
    return;
  }

  // Select a timeline before the first frame, including when restoring a scrolled tab.
  const nativeFan =
    CSS.supports('animation-timeline: scroll(root block)') &&
    CSS.supports('animation-range: 0px 100px');
  if (nativeFan) root.classList.add('fan', 'native-fan');
  else if (Element.prototype.getAnimations) root.classList.add('fan');

  // 2. the language chosen by hand wins over the browser's, next time
  document.addEventListener('click', function (event) {
    var target = event.target;
    var link = target && target.closest ? target.closest('a[data-lang]') : null;
    if (link) remember(link.getAttribute('data-lang'));
  });

  // Native menus remain usable with scripts off.
  function start() {
    const all = (s, parent = document) => [...parent.querySelectorAll(s)];
    const one = (s, parent = document) => parent.querySelector(s);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const menus = all('.pop');
    const closeMenus = (except) =>
      menus.forEach((m) => {
        if (m !== except) m.open = false;
      });
    document.addEventListener('click', (e) =>
      closeMenus(e.target.closest('summary')?.closest('.pop')),
    );
    document.addEventListener('focusin', (e) => closeMenus(e.target.closest('.pop')));
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      const menu = one('.pop[open]');
      if (menu) {
        menu.open = false;
        one('summary', menu).focus();
      }
    });

    // The link opens the actual recording even without dialog support.
    const link = one('[data-play]');
    const dialog = one('.cinema');
    if (link && dialog?.showModal) {
      const video = one('video', dialog);
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        if (!video.hasAttribute('src')) video.src = link.href;
        dialog.showModal();
        if (video.ended) video.currentTime = 0;
        video.play().catch(() => {
          /* The native play control is always available. */
        });
      });
      one('.close', dialog).addEventListener('click', () => dialog.close());
      dialog.addEventListener('click', (e) => {
        if (e.target === dialog) dialog.close();
      });
      dialog.addEventListener('close', () => video.pause());
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) video.pause();
      });
      window.addEventListener('pagehide', () => video.pause());
    }

    // Older browsers scrub the very same CSS keyframes. Reuse the paused
    // animations across resizes instead of cancelling them during a gesture.
    const stage = one('.stage');
    if (stage && !nativeFan && stage.getAnimations) {
      let motion = [];
      let distance = 1;
      let pending = false;
      let position = -1;
      function pose() {
        pending = false;
        const progress = Math.max(0, Math.min(1, scrollY / distance));
        if (position === progress) return;
        position = progress;
        for (const animation of motion) animation.currentTime = progress * 1000;
      }
      function schedule() {
        if (!pending && motion.length) {
          pending = true;
          requestAnimationFrame(pose);
        }
      }
      function measure() {
        // Matches the scroll range of the native timeline in styles.css.
        distance = Math.max(1, stage.getBoundingClientRect().width * 1.8);
        motion = reduced.matches
          ? []
          : stage.getAnimations({ subtree: true }).filter((a) => a.animationName === 'fan');
        position = -1;
        pose();
      }
      measure();
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('pageshow', measure);
      reduced.addEventListener('change', measure);
      if (window.ResizeObserver) new ResizeObserver(measure).observe(stage);
      else window.addEventListener('resize', measure);
    }

    // Drive the illustration from the current reading position. The text has
    // one layout and remains available even if JS or an image fails to load.
    for (const sequence of all('.sequence')) {
      const sticky = one('.pinned', sequence);
      const steps = all('[data-step]', sequence);
      const frames = all('[data-state]', sticky);
      let queued = false;
      function sync() {
        queued = false;
        if (!sticky.offsetWidth) return;
        // In portrait the image sits above the copy, never beside it.
        const stacked = getComputedStyle(sequence).display !== 'grid';
        const middle = stacked ? (sticky.offsetHeight + innerHeight) / 2 : innerHeight / 2;
        const active =
          steps.filter((step) => step.getBoundingClientRect().top <= middle).length - 1;
        const index = Math.max(active, 0);
        if (sticky.dataset.current === String(index)) return;
        sticky.dataset.current = String(index);
        steps.forEach((step, i) => {
          step.classList.toggle('current', i === index);
          frames[i].classList.toggle('current', i === index);
        });
      }
      function queue() {
        if (!queued) {
          queued = true;
          requestAnimationFrame(sync);
        }
      }
      sequence.classList.add('enhanced');
      for (const type of ['scroll', 'resize', 'pageshow', 'hashchange'])
        window.addEventListener(type, queue, { passive: true });
      if (window.ResizeObserver) new ResizeObserver(queue).observe(sequence);
      reduced.addEventListener('change', queue);
      sync();
    }

    const search = one('.help-search');
    if (search) {
      const input = one('input', search);
      const status = one('[role=status]', search);
      const groups = all('.chapter.group').map((group) => ({
        group,
        link: one('a[href="#' + group.id + '"]'),
        questions: all('details', group),
      }));
      const normalize = (str) =>
        str
          .normalize('NFKD')
          .toLowerCase()
          .replace(/[٠-٩۰-۹]/g, (n) => String(n.charCodeAt(0) % 16))
          .replace(/[\u0300-\u036f\u064b-\u065f\u0670\u0640]/g, '')
          .replace(/[^a-z0-9\u0621-\u064a]+/g, ' ')
          .trim();
      function filter() {
        const words = normalize(input.value).split(' ').filter(Boolean);
        let count = 0;
        for (const { group, link, questions } of groups) {
          const title = one('h2', group).textContent;
          let any = false;
          for (const d of questions) {
            const text = normalize(
              [
                title,
                one('summary', d).textContent,
                one('p', d).textContent,
                d.dataset.keywords,
              ].join(' '),
            );
            d.hidden = !words.every((w) => text.includes(w));
            if (!d.hidden) {
              count++;
              any = true;
            }
          }
          link.hidden = group.hidden = !any;
        }
        status.textContent = !words.length
          ? ''
          : count
            ? status.dataset.found + ' · ' + count
            : status.dataset.empty;
      }
      search.hidden = false;
      input.addEventListener('input', filter);
      filter();
    }

    function revealQuestion() {
      const target = document.getElementById(location.hash.slice(1));
      if (!target?.matches('details[id]')) return;
      if (target.hidden && search) {
        one('input', search).value = '';
        one('input', search).dispatchEvent(new Event('input'));
      }
      target.open = true;
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
    }
    revealQuestion();
    window.addEventListener('hashchange', revealQuestion);

    // Enhance only visible elements. Content is never hidden while waiting
    // for an observer, even after a fast scroll or a back/forward restore.
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries)
            if (e.isIntersecting) {
              if (!reduced.matches && e.boundingClientRect.top > 0) e.target.classList.add('in');
              observer.unobserve(e.target);
            }
        },
        { rootMargin: '0px 0px -4% 0px' },
      );
      all('.reveal').forEach((el) => observer.observe(el));
    }

    // The first readable chapter owns the highlight. Several short sections
    // can fit on screen, and the last one may never reach the top.
    const contents = one('.toc');
    if (contents) {
      // A tall sticky index can otherwise strand the last focused link below
      // the screen. Measure its real labels after font, width and filter changes.
      function fitIndex() {
        const gap = parseFloat(getComputedStyle(contents).top) || 0;
        contents.classList.toggle('fits', contents.offsetHeight + 2 * gap <= innerHeight);
      }
      window.addEventListener('resize', fitIndex);
      if (window.ResizeObserver) new ResizeObserver(fitIndex).observe(contents);
      fitIndex();
      const chapters = all('.chapter');
      const links = all('a', contents);
      let current;
      let scheduled = false;
      function updateContents() {
        scheduled = false;
        const visible = chapters.filter((c) => !c.hidden);
        const inset = parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;
        const end = Math.ceil(scrollY + innerHeight) >= root.scrollHeight;
        const anchor = visible.find((c) => '#' + c.id === location.hash);
        const top = (c) => c.getBoundingClientRect().top;
        const chapter = end
          ? anchor && top(anchor) >= 0
            ? anchor
            : visible.at(-1)
          : visible.filter((c) => top(c) <= inset + 1).pop() || visible[0];
        if (chapter === current) return;
        current = chapter;
        links.forEach((a) => {
          if (a.hash === '#' + chapter?.id) a.setAttribute('aria-current', 'location');
          else a.removeAttribute('aria-current');
        });
      }
      function scheduleUpdate() {
        if (scheduled) return;
        scheduled = true;
        requestAnimationFrame(updateContents);
      }
      for (const type of ['scroll', 'resize', 'hashchange', 'pageshow'])
        window.addEventListener(type, scheduleUpdate);
      if (window.ResizeObserver) new ResizeObserver(scheduleUpdate).observe(one('.chapters'));
      one('.chapters').addEventListener('animationend', scheduleUpdate);
      search?.addEventListener('input', scheduleUpdate);
      updateContents();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
