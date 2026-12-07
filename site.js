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
(() => {
  const links = [...document.querySelectorAll('.photo a:has(img)')];
  if (!links.length || typeof HTMLDialogElement === 'undefined') return;

  const dialog = document.createElement('dialog');
  dialog.className = 'photo-dialog';
  dialog.setAttribute('aria-label', 'Просмотр фотографий');
  dialog.innerHTML = '<div class="photo-controls"><button type="button" class="photo-close">Закрыть</button></div><img alt=""><p></p>';
  const image = dialog.querySelector('img');
  const caption = dialog.querySelector('p');
  const controls = dialog.querySelector('.photo-controls');
  let active = 0;
  let opener;
  function show(index) {
    active = (index + links.length) % links.length;
    const link = links[active];
    image.src = link.href;
    image.alt = link.querySelector('img').alt;
    caption.textContent = image.alt;
  }
  if (links.length > 1) {
    for (const [label, offset] of [['Предыдущая', -1], ['Следующая', 1]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => show(active + offset);
      controls.insertBefore(button, controls.lastElementChild);
    }
    dialog.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(active + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
  }
  dialog.querySelector('.photo-close').onclick = () => dialog.close();
  dialog.addEventListener('close', () => opener.focus());
  document.body.append(dialog);
  links.forEach((link, index) => link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    show(index);
    dialog.showModal();
  }));
})();
