(() => {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, {threshold: 0.06});
  document.querySelectorAll('.page-title,.section > h2,.application,.photo,.contact-list,.coil-model,.preview,.spec > div,.facts-inner > div,.work > .panel,.tint .work > div').forEach(item => observer.observe(item));
})();