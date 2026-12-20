// Render the final state by default, including with JS off or reduced motion.
const tour = document.querySelector<HTMLElement>('.tour')!;
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

if (tour && 'IntersectionObserver' in window) {
  const scenes = tour.querySelectorAll<HTMLElement>('[data-motion]');
  const sections = [...tour.querySelectorAll<HTMLElement>('[data-tone]')];
  const active = new Set<HTMLElement>();
  let frame = 0;
  let tone = '';

  function paint(time: number) {
    frame = 0;
    const center = innerHeight * .52;
    const section = sections.find(el => el.getBoundingClientRect().bottom > center);
    if (section?.dataset.tone && tone !== section.dataset.tone) {
      tone = section.dataset.tone;
      tour.style.setProperty('--tone', tone);
    }
    for (const scene of active) {
      const rect = scene.getBoundingClientRect();
      const progress = (innerHeight - rect.top) / (innerHeight * .5 + rect.height * .5);
      scene.style.setProperty('--enter', Math.min(1, Math.max(0, progress)).toFixed(3));
      if (scene.dataset.start && !scene.hasAttribute('data-counted')) {
        const elapsed = (time - Number(scene.dataset.start)) / 1100;
        for (const el of scene.querySelectorAll<HTMLElement>('[data-value]')) {
          const value = Number(el.dataset.value);
          const current = value * (1 - (1 - Math.min(1, Math.max(0, elapsed))) ** 3);
          el.textContent = current.toFixed(Number.isInteger(value) ? 0 : 1);
        }
        if (elapsed < 1) schedule();
        else scene.dataset.counted = '';
      }
    }
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(paint);
  }

  const observer = new IntersectionObserver(entries => {
    for (const {target, isIntersecting} of entries) {
      const scene = target as HTMLElement;
      if (isIntersecting) {
        active.add(scene);
        if (scene.querySelector('[data-value]')) scene.dataset.start ??= String(performance.now());
        scene.classList.add('playing');
        scene.classList.remove('paused');
      } else {
        active.delete(scene);
        scene.classList.add('paused');
      }
    }
    schedule();
  });
  function configure() {
    observer.disconnect();
    active.clear();
    cancelAnimationFrame(frame);
    frame = 0;
    window.removeEventListener('scroll', schedule);
    window.removeEventListener('resize', schedule);
    tour.classList.toggle('animated', motion.matches);
    for (const scene of scenes) {
      if (motion.matches) observer.observe(scene);
      else scene.querySelectorAll<HTMLElement>('[data-value]').forEach(el => el.textContent = el.dataset.value!);
    }
    if (motion.matches) {
      window.addEventListener('scroll', schedule, {passive:true});
      window.addEventListener('resize', schedule);
      schedule();
    } else {
      tone = '';
      tour.style.removeProperty('--tone');
    }
  }
  motion.addEventListener('change', configure);
  configure();
}
