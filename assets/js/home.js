// Keep the mailto link usable even when clipboard access is unavailable.
(() => {
  const copy = document.querySelector('.author__copy');
  if (!copy || !navigator.clipboard?.writeText) return;

  const email = copy.parentElement.querySelector('a');
  const status = copy.parentElement.querySelector('[role="status"]');
  let timeout;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(email.textContent.trim());
      status.textContent = 'Copied!';
    } catch {
      window.getSelection().selectAllChildren(email);
      status.textContent = 'Select and copy manually';
    }
    clearTimeout(timeout);
    timeout = setTimeout(() => { status.textContent = ''; }, 2000);
  });
})();

// Leave the full timeline readable without JavaScript.
(() => {
  const toggle = document.querySelector('.news-toggle');
  if (!toggle) return;
  const older = Array.from(document.querySelectorAll('#news-feed li')).slice(5);
  if (!older.length) return;

  function showOlder(expanded) {
    for (const item of older) item.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Show fewer' : 'Show all news';
  }

  showOlder(false);
  toggle.hidden = false;
  toggle.addEventListener('click', () => {
    const expand = older[0].hidden;
    showOlder(expand);
    if (expand) {
      older[0].tabIndex = -1;
      older[0].focus({ preventScroll: true });
      older[0].scrollIntoView({ block: 'nearest' });
    } else {
      toggle.scrollIntoView({ block: 'nearest' });
    }
  });
})();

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

  function positionUnderline() {
    // Overflow links keep their active color, but are outside the horizontal row.
    if (menu.contains(current)) {
      nav.style.setProperty('--nav-width', '0px');
      return;
    }
    const { left, width } = current.getBoundingClientRect();
    nav.style.setProperty('--nav-left', `${left - nav.getBoundingClientRect().left}px`);
    nav.style.setProperty('--nav-width', `${width}px`);
  }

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
    positionUnderline();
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
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !menu.classList.contains('hidden')) {
      closeMenu();
      toggle.focus();
    }
  });
  window.addEventListener('scroll', updateCurrent, { passive: true });
  window.addEventListener('resize', updateCurrent);
  window.addEventListener('resize', positionUnderline);
  updateCurrent();
  document.fonts.ready.then(positionUnderline);
})();
