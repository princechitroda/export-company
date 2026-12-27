import { findProduct } from '../data/products.js';

/** The list beside the container: choosing a product changes the load. */
export function createPicker({ onGoods }) {
  const picker = document.querySelector('#picker');
  const line = document.querySelector('#picker-line');
  picker.addEventListener('click', (e) => {
    const button = e.target.closest('[data-goods]');
    if (!button || button.ariaPressed === 'true') return;
    for (const b of picker.children) b.ariaPressed = String(b === button);
    line.textContent = findProduct(button.dataset.goods).line;
    onGoods(button.dataset.goods);
  });
}
