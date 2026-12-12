// Keep the active link when the theme moves items into the overflow menu.
(() => {
  const nav = document.getElementById('site-nav');
  const toggle = nav.querySelector('button');
  const menu = nav.querySelector('.hidden-links');
  const sections = Array.from(nav.querySelectorAll('li:not(.masthead__menu-item--lg) a'), link => ({
    link,
    heading: document.getElementById(link.hash.slice(1))
  }));
  let current;

  function updateCurrent() {
    const threshold = nav.getBoundingClientRect().bottom + 24;
    // The last heading may never reach the masthead on a tall screen.
    const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 1;
    let active = sections[0].link;
    for (const { link, heading } of sections) {
      if (heading && (atEnd || heading.getBoundingClientRect().top <= threshold)) active = link;
    }
    if (current === active) return;
    if (current) current.removeAttribute('aria-current');
    active.setAttribute('aria-current', 'location');
    current = active;
  }

  function closeMenu() {
    if (!menu.classList.contains('hidden')) toggle.click();
  }

  function syncMenuState() {
    toggle.setAttribute('aria-expanded', String(!menu.classList.contains('hidden')));
  }

  toggle.addEventListener('click', syncMenuState);
  window.addEventListener('resize', syncMenuState);
  syncMenuState();
  document.addEventListener('click', event => {
    if (!nav.contains(event.target) || event.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
      closeMenu();
      toggle.focus();
    }
  });
  window.addEventListener('scroll', updateCurrent, { passive: true });
  window.addEventListener('resize', updateCurrent);
  updateCurrent();
})();
