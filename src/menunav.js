// Keyboard navigation for simple button menus: arrows / W S move, Enter or Space picks, Esc goes back.
export function menuNav(items, opt = {}) {
  let i = Math.max(0, Math.min(items.length - 1, opt.start || 0));
  const mark = () => items.forEach((b, k) => { b.classList.toggle('ksel', k === i); if (k === i && b.scrollIntoView) b.scrollIntoView({ block: 'nearest' }); });
  const move = d => { for (let n = 0; n < items.length; n++) { i = (i + d + items.length) % items.length; if (!items[i].disabled) break; } mark(); };
  const onKey = e => {
    const c = e.code;
    if (c === 'ArrowDown' || c === 'KeyS') move(1);
    else if (c === 'ArrowUp' || c === 'KeyW') move(-1);
    else if ((c === 'ArrowLeft' || c === 'KeyA') && opt.left) opt.left();
    else if ((c === 'ArrowRight' || c === 'KeyD') && opt.right) opt.right();
    else if (c === 'Enter' || c === 'Space' || c === 'KeyE') items[i] && items[i].click();
    else if ((c === 'Escape' || c === 'KeyP' || c === 'Backspace') && opt.back) opt.back();
    else return;
    e.preventDefault(); e.stopImmediatePropagation();
  };
  addEventListener('keydown', onKey, true); mark();
  return { stop() { removeEventListener('keydown', onKey, true); items.forEach(b => b.classList.remove('ksel')); } };
}
