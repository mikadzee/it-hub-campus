import type { Ref } from 'vue';

/** Reversible scroll scenes; one context per rendered home view. */
export function useImmersiveMotion(root: Ref<HTMLElement | undefined>, revision: Ref<unknown>) {
  let cleanup: (() => void) | undefined;
  let generation = 0;
  let mounted = false;
  let introPlayed = false;
  let introCleanup: (() => void) | undefined;
  async function rebuild() {
    const id = ++generation;
    cleanup?.(); cleanup = undefined;
    if (!mounted) return;
    await nextTick();
    const host = root.value;
    if (!host) return;
    const [{ gsap }, { ScrollTrigger }] = await Promise.all([
      import('gsap'), import('gsap/ScrollTrigger'),
    ]);
    if (!mounted || generation !== id) return;
    gsap.registerPlugin(ScrollTrigger);
    // The opening scene has its own lifecycle, independent of API-driven
    // rebuilds of the scroll scenes. The real heading moves; no duplicate overlay.
    if (!introPlayed && window.scrollY < 120) {
      introPlayed = true;
      const introMedia = gsap.matchMedia();
      introMedia.add('(prefers-reduced-motion: no-preference)', () => {
        const hero = host.querySelector<HTMLElement>('.imm-hero');
        const title = hero?.querySelector<HTMLElement>('.imm-hero-title');
        const copy = hero?.querySelector<HTMLElement>('.imm-hero-copy');
        const art = hero?.querySelector<HTMLElement>('.imm-hero-art');
        if (!hero || !title || !copy || !art) return;
        const desktop = window.innerWidth > 840;
        const lines = [...title.querySelectorAll<HTMLElement>('.imm-title-line > span')];
        const support = [...copy.querySelectorAll<HTMLElement>('.imm-greeting, p, .imm-actions')];
        const photo = art.querySelector<HTMLElement>('.photo-main');
        const small = art.querySelector<HTMLElement>('.photo-small');
        const accents = art.querySelectorAll<HTMLElement>('.imm-hero-sticker,.imm-hero-petal,.imm-hero-spark');
        const rect = title.getBoundingClientRect();
        const workspace = host.closest('.v4-workspace')?.getBoundingClientRect();
        const left = desktop ? (workspace?.left ?? 0) : 0;
        const available = window.innerWidth - left;
        const usableHeight = window.innerHeight - (desktop ? 80 : 155);
        const scale = Math.max(1, Math.min(desktop ? 2.2 : 1.48,
          (available - (desktop ? 90 : 28)) / Math.max(1, rect.width),
          (usableHeight * .74) / Math.max(1, rect.height)));
        const x = left + available / 2 - (rect.left + rect.width / 2);
        const y = (desktop ? window.innerHeight * .47 : usableHeight * .51 + 42) - (rect.top + rect.height / 2);
        const intro = gsap.timeline({ defaults: { ease: 'power3.out' } });
        intro.set(title, { x, y, scale, transformOrigin: '50% 50%' }, 0)
          .set(support, { autoAlpha: 0 }, 0)
          .set(art, { autoAlpha: 0, xPercent: desktop ? 56 : 13, yPercent: desktop ? 12 : 42, rotation: desktop ? 15 : -16, scale: .58 }, 0)
          .fromTo(lines, { yPercent: 112, rotation: 3, opacity: .25 }, { yPercent: 0, rotation: 0, opacity: 1, duration: .58, stagger: .13 }, 0)
          .to(title, { x: 0, y: 0, scale: 1, duration: .92, ease: 'power4.inOut' }, 1.04)
          .to(art, { autoAlpha: 1, xPercent: 0, yPercent: 0, rotation: 0, scale: 1, duration: 1.13, ease: 'power3.out' }, 1.32)
          .fromTo(support, { y: 18, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: .52, stagger: .08 }, 1.67);
        if (photo) intro.fromTo(photo, { clipPath: 'circle(4% at 50% 65%)' }, { clipPath: 'circle(90% at 50% 50%)', duration: .95, ease: 'power2.inOut' }, 1.38);
        if (small) intro.fromTo(small, { xPercent: 35, yPercent: 28, scale: .22, autoAlpha: 0 }, { xPercent: 0, yPercent: 0, scale: 1, autoAlpha: 1, duration: .7, ease: 'back.out(1.2)' }, 1.75);
        intro.fromTo(accents, { scale: .15, autoAlpha: 0 }, { scale: 1, autoAlpha: 1, stagger: .065, duration: .55, ease: 'back.out(1.3)' }, 1.72);
        intro.set([title, ...lines, ...support, art, ...accents, ...(photo ? [photo] : []), ...(small ? [small] : [])], { clearProps: 'transform,opacity,visibility,clipPath' });
      });
      introCleanup = () => introMedia.revert();
    }
    const media = gsap.matchMedia();
    media.add({ desktop: '(min-width: 841px)', mobile: '(max-width: 840px)', motion: '(prefers-reduced-motion: no-preference)' }, context => {
      if (!context.conditions?.motion) return;
      const isDesktop = context.conditions.desktop;
      const select = gsap.utils.selector(host);
      const atmosphere = host.closest('.immersive-shell')?.querySelector('.imm-atmosphere');
      const scenes = gsap.utils.toArray<HTMLElement>(select('[data-imm-scene]'));
      const scrub = (element: HTMLElement, start = 'top 92%', end = 'top 37%') =>
        ({ trigger: element, start, end, scrub: .4, invalidateOnRefresh: true });
      const hero = host.querySelector<HTMLElement>('.imm-hero');
      if (hero) {
        gsap.to(select('.imm-hero-visual'), { yPercent: 6, rotation: -9, scale: .82, ease: 'none', scrollTrigger: scrub(hero, 'top top', 'bottom top') });
        gsap.to(select('.imm-hero-copy'), { yPercent: -3, ease: 'none', scrollTrigger: scrub(hero, 'top top', 'bottom top') });
      }
      Array.from(atmosphere?.querySelectorAll<HTMLElement>('.imm-float') ?? []).forEach((el, i) => {
        gsap.to(el, { y: (i % 2 ? -1 : 1) * (isDesktop ? 330 : 130), x: (i % 2 ? 1 : -1) * 65, rotation: 48 * (i % 2 ? -1 : 1), ease: 'none', scrollTrigger: scrub(host, 'top top', 'bottom bottom') });
      });
      scenes.forEach(scene => {
        const mode = scene.dataset.immScene;
        if (mode === 'projects') {
          const cards = [...scene.querySelectorAll<HTMLElement>('.imm-project')];
          if (!cards.length) {
            const cover=scene.querySelector('.imm-empty-cover');
            if(cover)gsap.from(cover,{rotation: -29,scale:.64,xPercent: isDesktop ? 24 : 9,yPercent:26,ease:'none',scrollTrigger:scrub(scene)});
            return;
          }
          const timeline = gsap.timeline({ scrollTrigger: scrub(scene, 'top 100%', 'top 12%'), defaults: { ease: 'none' } });
          cards.forEach((card, i) => {
            const side = i % 2 ? 1 : -1;
            timeline.from(card, { x: () => {
              const cardBox=card.getBoundingClientRect(), canvas=host.getBoundingClientRect();
              const wanted=(i===0?1:i===cards.length-1?-1:side)*cardBox.width*(isDesktop?.95:.16);
              const edgePadding=18;
              return Math.max(canvas.left+edgePadding-cardBox.left,Math.min(canvas.right-edgePadding-cardBox.right,wanted));
            }, yPercent: 45 + i * 9, rotation: side * (isDesktop ? 23 : 8), scale: .67, transformOrigin: '50% 80%' }, i * .12);
          });
          timeline.from(scene.querySelector('.imm-project-more'), { clipPath: 'inset(0 100% 0 0 round 40px)' }, .4);
        } else if (mode === 'people') {
          const collage=scene.querySelector('.imm-collage');
          if(collage)gsap.from(collage,{rotation:22,scale:.68,xPercent:isDesktop?-26:-9,ease:'none',scrollTrigger:scrub(scene)});
          Array.from(scene.querySelectorAll<HTMLElement>('.imm-person')).forEach((card, i) => {
            gsap.from(card, { x: isDesktop ? (i - 2) * 110 : (i%2?70:-70), y: (i % 2 ? 1 : -1) * 105, scale: .48, rotation: (i - 2) * 16, ease: 'none', scrollTrigger: scrub(card, 'top 96%', 'top 55%') });
          });
        } else if (mode === 'events') {
          const poster=scene.querySelector('.imm-event-empty .v5-slider');
          if(poster)gsap.from(poster,{xPercent:isDesktop?-13:-5,rotation:-9,scale:.72,clipPath:'inset(0 55% 0 0 round 65px)',ease:'none',scrollTrigger:scrub(scene)});
          scene.querySelectorAll<HTMLElement>('.imm-event-media').forEach((media, i) => {
            gsap.from(media, { xPercent:i%2?14:-14,rotation:i%2?12:-12,scale:.76,clipPath: i % 2 ? 'inset(0 0 0 65% round 44% 12% 35% 12%)' : 'inset(0 65% 0 0 round 12% 40% 12% 40%)', ease: 'none', scrollTrigger: scrub(media, 'top 97%', 'top 50%') });
          });
        } else if (mode === 'dialogue') {
          const bubbles=scene.querySelectorAll('.imm-bubble-art .icon');
          if(bubbles.length)gsap.from(bubbles,{xPercent:(i:number)=>i===0?-28:28,rotation:(i:number)=>i===0?-18:30,scale:.72,stagger:.15,ease:'none',scrollTrigger:scrub(scene)});
          scene.querySelectorAll<HTMLElement>('.imm-message').forEach((bubble, i) => {
            gsap.from(bubble, { xPercent: (i % 2 ? 1 : -1) * (isDesktop ? 26 : 8), rotation: i % 2 ? 13 : -13, scale: .65, ease: 'none', scrollTrigger: scrub(bubble, 'top 98%', 'top 63%') });
          });
        } else if (mode === 'network') {
          const nodes=scene.querySelectorAll('.imm-network-item');
          if(nodes.length)gsap.from(nodes, { scale: .58, rotationY: -48, transformOrigin: 'center center', stagger: .08, ease: 'none', scrollTrigger: scrub(scene) });
        }
      });
      const listeners = new AbortController();
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        host.addEventListener('pointermove', event => {
          const button=event.target instanceof Element ? event.target.closest<HTMLElement>('.imm-cta') : null;
          if (!button || event.pointerType!=='mouse') return;
          const box=button.getBoundingClientRect();
          button.style.setProperty('--mag-x', Math.max(-4,Math.min(4,(event.clientX-box.left-box.width/2)*.075))+'px');
          button.style.setProperty('--mag-y', Math.max(-3,Math.min(3,(event.clientY-box.top-box.height/2)*.075))+'px');
        }, {passive:true,signal:listeners.signal});
        host.querySelectorAll<HTMLElement>('.imm-cta').forEach(button=>{
          button.addEventListener('pointerleave',()=>{button.style.removeProperty('--mag-x');button.style.removeProperty('--mag-y');},{signal:listeners.signal});
        });
      }
      const decoration=Array.from(atmosphere?.querySelectorAll<HTMLElement>('.imm-object,.imm-dust') ?? []);
      let safetyFrame=0;
      const checkDecoration=()=>{
        safetyFrame=0;
        const safe=Array.from(host.querySelectorAll<HTMLElement>('.imm-hero-copy,.imm-home-top,.imm-stats,.imm-section-head,.imm-project-info,.imm-event-info,.imm-person-link,.imm-message,.imm-network-grid,.imm-footer'))
          .map(el=>el.getBoundingClientRect());
        const results=decoration.map(el=>{
          const box=el.getBoundingClientRect();
          const margin=el.classList.contains('imm-object')?46:10;
          return safe.some(zone=>box.left<zone.right+margin&&box.right>zone.left-margin&&box.top<zone.bottom+margin&&box.bottom>zone.top-margin);
        });
        decoration.forEach((el,i)=>el.classList.toggle('imm-decor-hidden',Boolean(results[i])));
      };
      const scheduleSafety=()=>{if(!safetyFrame)safetyFrame=requestAnimationFrame(checkDecoration);};
      window.addEventListener('pointermove',scheduleSafety,{passive:true,signal:listeners.signal});
      window.addEventListener('scroll',scheduleSafety,{passive:true,signal:listeners.signal});
      window.addEventListener('resize',scheduleSafety,{passive:true,signal:listeners.signal});
      scheduleSafety();
      const observer = new ResizeObserver(() => { ScrollTrigger.refresh(); scheduleSafety(); });
      observer.observe(host);
      return () => { observer.disconnect(); listeners.abort(); cancelAnimationFrame(safetyFrame); decoration.forEach(el=>el.classList.remove('imm-decor-hidden')); host.querySelectorAll<HTMLElement>('.imm-cta').forEach(button=>{button.style.removeProperty('--mag-x');button.style.removeProperty('--mag-y');}); };
    }, host);
    cleanup = () => media.revert();
  }
  onMounted(() => { mounted = true; void rebuild().catch(() => { cleanup?.(); }); });
  watch(revision, () => { if (mounted) void rebuild().catch(() => { cleanup?.(); }); }, { flush: 'post' });
  onBeforeUnmount(() => { mounted = false; generation++; cleanup?.(); introCleanup?.(); });
}
