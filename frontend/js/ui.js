/**
 * Shared UI helpers — toast, nav, scroll reveals
 */
(function () {
  // Toast
  function ensureHost() {
    let host = document.querySelector('.toast-host');
    if (!host) {
      host = document.createElement('div');
      host.className = 'toast-host';
      host.setAttribute('aria-live', 'polite');
      document.body.appendChild(host);
    }
    return host;
  }

  window.TGToast = function (message, type = 'info', duration = 3200) {
    const host = ensureHost();
    const el = document.createElement('div');
    el.className = 'toast ' + (type || '');
    el.innerHTML = `<span>${type === 'success' ? '✓' : type === 'error' ? '!' : '•'}</span><span>${message}</span>`;
    host.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(-8px)';
      el.style.transition = '0.3s';
      setTimeout(() => el.remove(), 320);
    }, duration);
  };

  // Sticky nav + active section
  document.addEventListener('DOMContentLoaded', () => {
    const nav = document.querySelector('.nav');
    if (nav) {
      const onScroll = () => {
        nav.classList.toggle('scrolled', window.scrollY > 20);
      };
      window.addEventListener('scroll', onScroll, { passive: true });
      onScroll();
    }

    // Mobile nav toggle
    const toggle = document.querySelector('.nav-toggle');
    const links = document.querySelector('.nav-links');
    if (toggle && links) {
      toggle.addEventListener('click', () => {
        links.classList.toggle('open');
        toggle.setAttribute('aria-expanded', links.classList.contains('open'));
      });
      links.querySelectorAll('a').forEach(a => {
        a.addEventListener('click', () => links.classList.remove('open'));
      });
    }

    // Active section highlighting for hash nav
    const sectionIds = ['problem', 'solution', 'how', 'products', 'market', 'pricing', 'team', 'ask'];
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(e => {
          if (e.isIntersecting) {
            document.querySelectorAll('.nav-links a').forEach(a => {
              a.classList.toggle('active', a.getAttribute('href') === '#' + e.target.id);
            });
          }
        });
      },
      { rootMargin: '-40% 0px -50% 0px', threshold: 0 }
    );
    sectionIds.forEach(id => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    // CSS reveal
    const reveals = document.querySelectorAll('.reveal');
    if (reveals.length) {
      const ro = new IntersectionObserver(
        entries => {
          entries.forEach(e => {
            if (e.isIntersecting) {
              e.target.classList.add('in');
              ro.unobserve(e.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
      );
      reveals.forEach(el => ro.observe(el));
    }

    // Animated counters
    document.querySelectorAll('.cnt').forEach(el => {
      const target = Number(el.dataset.n) || 0;
      const obs = new IntersectionObserver(
        entries => {
          if (!entries[0].isIntersecting) return;
          obs.unobserve(el);
          const obj = { v: 0 };
          const start = performance.now();
          const dur = 1800;
          function tick(now) {
            const t = Math.min(1, (now - start) / dur);
            const ease = 1 - Math.pow(1 - t, 3);
            obj.v = target * ease;
            el.textContent = Math.round(obj.v).toLocaleString('en-IN');
            if (t < 1) requestAnimationFrame(tick);
          }
          requestAnimationFrame(tick);
        },
        { threshold: 0.5 }
      );
      obs.observe(el);
    });
  });
})();
