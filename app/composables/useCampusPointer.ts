import type { Ref } from 'vue';

/** Shared, viewport-space cursor tracking for every route in the campus layout. */
export function useCampusPointer(shell: Ref<HTMLElement | undefined>) {
  let dispose: (() => void) | undefined;
  onMounted(() => {
    const host = shell.value;
    if (!host) return;
    const media = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
    const listeners = new AbortController();
    const current = [0, 0, innerWidth * .6, innerHeight * .35];
    const target = [...current];
    const names = ['--pointer-x', '--pointer-y', '--cursor-x', '--cursor-y'];
    let frame = 0;
    function tick() {
      frame = 0;
      let active = false;
      names.forEach((name, i) => {
        current[i]! += (target[i]! - current[i]!) * .14;
        host!.style.setProperty(name, current[i]!.toFixed(2) + 'px');
        if (Math.abs(target[i]! - current[i]!) > .15) active = true;
      });
      if (active) frame = requestAnimationFrame(tick);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(tick); }
    function reset() {
      target[0] = target[1] = 0;
      target[2] = innerWidth * .6; target[3] = innerHeight * .35;
      schedule();
    }
    window.addEventListener('pointermove', event => {
      if (!media.matches || event.pointerType !== 'mouse') return;
      target[0] = (event.clientX / innerWidth - .5) * 104;
      target[1] = (event.clientY / innerHeight - .5) * 78;
      target[2] = event.clientX; target[3] = event.clientY;
      schedule();
    }, { passive: true, signal: listeners.signal });
    document.documentElement.addEventListener('pointerleave', reset, { signal: listeners.signal });
    window.addEventListener('blur', reset, { signal: listeners.signal });
    window.addEventListener('resize', reset, { passive: true, signal: listeners.signal });
    media.addEventListener('change', reset, { signal: listeners.signal });
    dispose = () => { listeners.abort(); cancelAnimationFrame(frame); names.forEach(name => host.style.removeProperty(name)); };
  });
  onBeforeUnmount(() => dispose?.());
}
