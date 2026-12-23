/* Section scenes and the transitions between sheets:
   sweep         a construction line is drawn from A-101 to A-201
   service bus   "What I bring" is wired up port by port
   schedules     gauges calibrate and count up; tags are set out
   groundbreak   the hatched ground line the career tower stands on
   hazard tape   two tapes slide past each other: case studies in progress
   details       the case sheet is drafted, its earlier drafts fan out, links ink in */

function initSweep(gsap) {
  const band = document.querySelector('.sweep');
  if (!band) return null;
  const track = band.querySelector('.sweep-track');
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: band, start: 'top 92%', end: 'bottom 45%', scrub: 0.6, invalidateOnRefresh: true },
  });
  tl.fromTo(band.querySelector('.sweep-line'), { scaleX: 0 }, { scaleX: 1 }, 0)
    .fromTo(band.querySelector('.sweep-pen'), { x: 0, opacity: 1 }, { x: () => track.offsetWidth, opacity: 1 }, 0)
    .fromTo(band.querySelector('.sweep-label'), { opacity: 0 }, { opacity: 1, duration: 0.25 }, 0.3);
  return null;
}

function initBus(gsap) {
  const list = document.querySelector('.strengths');
  if (!list) return null;
  const items = Array.from(list.children);
  let height = list.offsetHeight;
  let centres = [];
  const measure = () => {
    height = list.offsetHeight;
    centres = items.map((item) => item.offsetTop + item.offsetHeight / 2);
  };
  const light = (progress) => {
    const reach = progress * height;
    items.forEach((item, i) => item.classList.toggle('is-lit', centres[i] <= reach));
  };
  measure();
  gsap.fromTo(list, { '--bus': 0, '--dot': '0px', '--dot-o': 1 }, {
    '--bus': 1,
    '--dot': () => `${list.offsetHeight}px`,
    '--dot-o': 1,
    ease: 'none',
    scrollTrigger: {
      trigger: list,
      start: 'top 75%',
      end: 'bottom 55%',
      scrub: 0.5,
      invalidateOnRefresh: true,
      onRefresh: (self) => { measure(); light(self.progress); },
      onUpdate: (self) => light(self.progress),
    },
  });
  return () => items.forEach((item) => item.classList.remove('is-lit'));
}

function initMeters(gsap) {
  const restores = [];
  gsap.utils.toArray('.skill-group').forEach((group) => {
    const tl = gsap.timeline({ scrollTrigger: { trigger: group, start: 'top 80%' } });
    group.querySelectorAll('.meter').forEach((meter, i) => {
      const ruler = meter.querySelector('.ruler');
      const value = meter.querySelector('.meter-val');
      if (!ruler || !value) return;
      const target = parseFloat(ruler.style.getPropertyValue('--v')) || parseFloat(value.textContent) || 0;
      const original = value.textContent;
      const counter = { n: 0 };
      restores.push(() => { value.textContent = original; });
      value.textContent = '0';
      tl.fromTo(ruler, { '--p': 0 }, { '--p': target, duration: 1.3, ease: 'expo.out' }, i * 0.12)
        .fromTo(counter, { n: 0 }, {
          n: target,
          duration: 1.3,
          ease: 'expo.out',
          onUpdate: () => { value.textContent = String(Math.round(counter.n)); },
        }, i * 0.12);
    });
  });
  return () => restores.forEach((restore) => restore());
}

function initTags(gsap) {
  const tags = document.querySelectorAll('.tags li');
  if (!tags.length) return null;
  gsap.from(tags, {
    y: 18,
    opacity: 0,
    duration: 0.6,
    ease: 'power3.out',
    stagger: 0.04,
    scrollTrigger: { trigger: '.tags', start: 'top 88%' },
  });
  return null;
}

function initGroundbreak(gsap) {
  const ground = document.querySelector('.groundbreak i');
  if (!ground) return null;
  gsap.fromTo(ground, { clipPath: 'inset(0% 100% 0% 0%)' }, {
    clipPath: 'inset(0% 0% 0% 0%)',
    ease: 'none',
    scrollTrigger: { trigger: ground, start: 'top 95%', end: 'top 55%', scrub: 0.5 },
  });
  return null;
}

function initHazard(gsap) {
  const band = document.querySelector('.hazard');
  if (!band) return null;
  const tl = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: band, start: 'top bottom', end: 'bottom top', scrub: 0.3 },
  });
  tl.fromTo(band.querySelector('.tape--a .tape-track'), { xPercent: 0 }, { xPercent: -15 }, 0)
    .fromTo(band.querySelector('.tape--b .tape-track'), { xPercent: -15 }, { xPercent: 0 }, 0);
  return null;
}

function initWork(gsap) {
  const sheet = document.querySelector('.case');
  if (sheet) {
    gsap.timeline({ scrollTrigger: { trigger: sheet, start: 'top 78%' } })
      .fromTo(sheet.querySelector('.case-sheet'), { clipPath: 'inset(0% 100% 100% 0%)' }, {
        clipPath: 'inset(0% 0% 0% 0%)',
        duration: 0.9,
        ease: 'expo.inOut',
        clearProps: 'clipPath',
      })
      .from(sheet.querySelectorAll('.case-ghost'), { x: 0, y: 0, duration: 0.7, ease: 'back.out(2)', stagger: 0.08 }, '-=0.25');
  }
  const register = document.querySelector('.register');
  if (register) {
    gsap.timeline({ scrollTrigger: { trigger: register, start: 'top 80%' } })
      .from(register.querySelectorAll('a'), { opacity: 0, x: -28, duration: 0.7, ease: 'power3.out', stagger: 0.1 })
      .from(register.querySelectorAll('.leader'), { scaleX: 0, duration: 0.8, ease: 'expo.out', stagger: 0.1 }, 0.2);
  }
  return null;
}

function initContact(gsap) {
  const parts = document.querySelectorAll('.contact-grid > *');
  if (!parts.length) return null;
  gsap.from(parts, {
    y: 36,
    opacity: 0,
    duration: 0.9,
    ease: 'expo.out',
    stagger: 0.12,
    scrollTrigger: { trigger: '.contact-grid', start: 'top 85%' },
  });
  return null;
}

/** @returns {() => void} restores text and classes the scenes changed */
export function initSections() {
  const { gsap } = window;
  const cleanups = [
    initSweep(gsap),
    initBus(gsap),
    initMeters(gsap),
    initTags(gsap),
    initGroundbreak(gsap),
    initHazard(gsap),
    initWork(gsap),
    initContact(gsap),
  ];
  return () => cleanups.forEach((cleanup) => {
    if (typeof cleanup === 'function') cleanup();
  });
}
