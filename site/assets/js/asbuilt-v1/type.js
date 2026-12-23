/* Kinetic headings. Every sheet title is lettered on drawn guidelines that sweep in,
   then set in its own way:
   rise (A-101)      characters rise out of their line masks
   calibrate (A-201) characters swing like instrument needles and settle
   stack (A-301)     words drop into place last-first, like floors
   ink (A-401)       hidden-line outlines are inked in, letter by letter
   night (A-501)     words lift, then the full stop lands and rings out
   The specification paragraphs ink in word by word as they cross the reading zone. */

const START = 'top 85%';

const VARIANTS = {
  rise: {
    split: { type: 'lines,chars', mask: 'lines', autoSplit: true },
    play: (gsap, self) => gsap.from(self.chars, { yPercent: 115, duration: 0.9, ease: 'expo.out', stagger: 0.035 }),
  },
  calibrate: {
    split: { type: 'chars' },
    play: (gsap, self) => gsap.from(self.chars, {
      yPercent: 'random(-90, 90)',
      rotation: 'random(-14, 14)',
      opacity: 0,
      duration: 1.2,
      ease: 'elastic.out(1, 0.55)',
      stagger: { each: 0.05, from: 'random' },
    }),
  },
  stack: {
    split: { type: 'words' },
    play: (gsap, self) => gsap.from(self.words, {
      yPercent: -140,
      opacity: 0,
      duration: 0.75,
      ease: 'back.out(1.7)',
      stagger: { each: 0.1, from: 'end' },
    }),
  },
  ink: {
    split: { type: 'chars', charsClass: 'char' },
    play: (gsap, self) => gsap.fromTo(
      self.chars,
      { color: 'rgba(15, 27, 45, 0)', '--stroke': '1.5px' },
      { color: 'rgba(15, 27, 45, 1)', '--stroke': '0px', duration: 0.6, ease: 'power2.inOut', stagger: 0.09 },
    ),
  },
  night: {
    split: { type: 'words' },
    play: (gsap, self) => {
      const tl = gsap.timeline();
      tl.from(self.words, { yPercent: 70, skewY: 7, opacity: 0, duration: 0.9, ease: 'expo.out', stagger: 0.08 });
      const stop = self.elements[0].querySelector('.stop');
      if (stop) {
        tl.from(stop, { yPercent: -260, opacity: 0, duration: 0.7, ease: 'bounce.out' }, '-=0.45')
          .fromTo(stop, { '--ring-s': 0.2, '--ring-o': 1 }, { '--ring-s': 4, '--ring-o': 0, duration: 0.9, ease: 'expo.out' }, '-=0.12');
      }
      return tl;
    },
  },
};

function guides(gsap) {
  gsap.utils.toArray('.h2').forEach((heading) => {
    gsap.fromTo(heading, { '--guide-w': '0%' }, {
      '--guide-w': '100%',
      duration: 1.2,
      ease: 'expo.inOut',
      scrollTrigger: { trigger: heading, start: 'top 90%' },
    });
  });
}

function kinetic(gsap, SplitText, heading) {
  const variant = VARIANTS[heading.dataset.kinetic];
  if (!variant) return;
  SplitText.create(heading, {
    ...variant.split,
    tag: 'span',
    // Returned animations survive re-splits (fonts loading, width changes).
    onSplit: (self) => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: heading, start: START } });
      tl.add(variant.play(gsap, self));
      return tl;
    },
  });
}

function inkParagraphs(gsap, SplitText) {
  gsap.utils.toArray('[data-ink]').forEach((paragraph) => {
    SplitText.create(paragraph, {
      type: 'words',
      tag: 'span',
      aria: 'none', // paragraphs keep their real text for assistive technology
      onSplit: (self) => gsap.fromTo(self.words, { opacity: 0.2 }, {
        opacity: 1,
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: { trigger: paragraph, start: 'top 85%', end: 'bottom 55%', scrub: true },
      }),
    });
  });
}

/** @returns {null} SplitText instances and tweens are reverted by the matchMedia context */
export function initType() {
  const { gsap, SplitText } = window;
  guides(gsap);
  document.querySelectorAll('[data-kinetic]').forEach((heading) => kinetic(gsap, SplitText, heading));
  inkParagraphs(gsap, SplitText);
  return null;
}
