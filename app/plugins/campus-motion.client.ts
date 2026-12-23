export default defineNuxtPlugin(nuxt => {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const router = useRouter();
  let lastPath = '';
  let moving: HTMLElement | null = null;
  let frame = 0;
  let point: { x: number; y: number } | undefined;
  let revealObserver: IntersectionObserver | undefined;

  const movements: Record<string, { first: Keyframe; duration: number }> = {
    campus: { first: { opacity: .8, translate: '0 10px' }, duration: 285 },
    conversation: { first: { opacity: .84, translate: '9px 0' }, duration: 245 },
    profile: { first: { opacity: .86, scale: '.985' }, duration: 320 },
    archive: { first: { opacity: .78, translate: '0 6px' }, duration: 225 },
  };
  const pageFamily = (path: string) => path.startsWith('/chats') ? 'conversation'
    : path.startsWith('/friends') ? 'profile'
      : path.startsWith('/admin') || path.endsWith('/manage') ? 'archive' : 'campus';

  function pageMotion() {
    const path = router.currentRoute.value.path;
    if (path === lastPath) return;
    lastPath = path;
    if (reduced.matches || document.hidden || /^\/profile(?:\/|$)/.test(path)) return;
    const host = document.querySelector<HTMLElement>('[data-campus-motion-root]');
    if (!host) return;
    revealObserver?.disconnect();
    host.classList.add('campus-reveal-ready');
    if (!reduced.matches && 'IntersectionObserver' in window) {
      revealObserver = new IntersectionObserver(entries => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('campus-revealed');
          revealObserver?.unobserve(entry.target);
        }
      }, { rootMargin: '0px 0px -7% 0px', threshold: .12 });
      host.querySelectorAll<HTMLElement>(':scope > *, :scope h1, :scope h2, :scope h3, :scope p, :scope li, :scope blockquote')
        .forEach(element => revealObserver?.observe(element));
    } else {
      host.querySelectorAll('.campus-revealed').forEach(element => element.classList.remove('campus-revealed'));
      host.classList.remove('campus-reveal-ready');
    }
    const movement = movements[pageFamily(path)]!;
    const content = [...host.children].filter((child): child is HTMLElement => child instanceof HTMLElement && !child.matches('dialog, [popover]'));
    for (const [index, panel] of content.slice(0, 5).entries()) {
      panel.getAnimations().filter(animation => animation.id === 'campus-route').forEach(animation => animation.cancel());
      const animation = panel.animate([movement.first, { opacity: 1, translate: '0 0', scale: '1' }], {
        duration: movement.duration, delay: index * 24, easing: 'cubic-bezier(.2,.72,.26,1)', fill: 'backwards',
      });
      animation.id = 'campus-route';
    }
  }

  function clearSurface() {
    moving?.removeAttribute('data-pointer-active');
    moving = null;
  }

  function localLight(event: PointerEvent) {
    if (reduced.matches || !pointer.matches || event.pointerType !== 'mouse') return;
    const next = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-campus-light]') : null;
    if (next !== moving) {
      clearSurface();
      moving = next;
    }
    if (!moving) return;
    point = { x: event.clientX, y: event.clientY };
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      if (!moving || !point) return;
      const bounds = moving.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      moving.style.setProperty('--light-x', ((point.x - bounds.left) / bounds.width * 100) + '%');
      moving.style.setProperty('--light-y', ((point.y - bounds.top) / bounds.height * 100) + '%');
      moving.dataset.pointerActive = 'true';
    });
  }

  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  const removePageHook = nuxt.hook('page:finish', pageMotion);
  const removeMountedHook = nuxt.hook('app:mounted', pageMotion);
  document.addEventListener('pointermove', localLight, options);
  document.documentElement.addEventListener('pointerleave', clearSurface, options);
  window.addEventListener('blur', clearSurface, options);
  reduced.addEventListener('change', clearSurface, options);
  if (import.meta.hot) import.meta.hot.dispose(() => {
    listeners.abort();
    removePageHook();
    removeMountedHook();
    clearSurface();
    revealObserver?.disconnect();
    if (frame) cancelAnimationFrame(frame);
  });
});
