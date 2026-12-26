(() => {
  const container = document.getElementById('gallery-grid');
  if (!container) return;

  // The thumbnail dimensions are available even before a lazy image is fetched.
  const items = Array.from(container.querySelectorAll('.jg-item'), link => {
    const img = link.querySelector('img');
    const width = Number(img.getAttribute('width'));
    const height = Number(img.getAttribute('height'));
    return { link, ratio: width > 0 && height > 0 ? width / height : 1 };
  });
  if (!items.length) return;

  const targetHeight = 165;
  const minHeight = 130;
  const maxHeight = 210;
  const gap = 8;
  let previousWidth = 0;

  function layout() {
    const width = container.clientWidth;
    if (!width || width === previousWidth) return;
    previousWidth = width;

    const minItems = width >= 760 ? 4 : (width >= 520 ? 3 : 2);
    const rows = [];
    let row = [];
    let ratio = 0;

    for (const item of items) {
      row.push(item);
      ratio += item.ratio;
      if (row.length < minItems) continue;

      const available = width - (row.length - 1) * gap;
      const fit = available / ratio;
      const height = Math.max(minHeight, Math.min(maxHeight, fit));
      const filled = Math.abs(ratio * height - available) < targetHeight * 0.35;
      if (filled || fit < minHeight) {
        rows.push({ items: row, fit, height });
        row = [];
        ratio = 0;
      }
    }
    if (row.length) rows.push({ items: row, height: targetHeight });

    const fragment = document.createDocumentFragment();
    rows.forEach((group, index) => {
      const wrapper = document.createElement('div');
      wrapper.className = 'jg-row';
      const height = index === rows.length - 1 ? group.height : group.fit;
      for (const item of group.items) {
        // Flex shares any remaining space in the last row. Keep the original
        // links and their lightbox handlers when regrouping on resize.
        item.link.style.flex = `1 1 ${height * item.ratio}px`;
        item.link.style.height = `${Math.round(height)}px`;
        wrapper.appendChild(item.link);
      }
      fragment.appendChild(wrapper);
    });
    container.replaceChildren(fragment);
  }

  layout();
  if ('ResizeObserver' in window) {
    new ResizeObserver(() => {
      if (container.clientWidth !== previousWidth) requestAnimationFrame(layout);
    }).observe(container);
  } else {
    window.addEventListener('resize', layout);
  }
})();
