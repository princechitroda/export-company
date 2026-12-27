import { check, compose, FIELDS, route, send } from '../enquiry/enquiry.js';

const SAID = {
  form: 'Enquiry sent. We will reply to your email.',
  whatsapp: 'WhatsApp is open with your enquiry. Press send there to finish.',
  email: 'Your email app is open with your enquiry. Press send there to finish.',
  none: 'Not sent: this draft has no email or WhatsApp number yet. Your enquiry is ready below to copy.',
};

export function createForm() {
  const form = document.querySelector('#enquiry-form');
  const said = document.querySelector('#enquiry-said');
  const preview = document.querySelector('#enquiry-preview');
  const button = form.querySelector('[type=submit]');
  const values = () => Object.fromEntries(FIELDS.map(({ id }) => [id, form.elements[id].value]));

  const mark = (id, problem) => {
    form.elements[id].toggleAttribute('aria-invalid', !!problem);
    if (problem) form.elements[id].setAttribute('aria-invalid', 'true');
    document.querySelector(`#e-${id}`).textContent = problem ?? '';
  };
  // A corrected field stops complaining as soon as it is right.
  form.addEventListener('input', ({ target }) => {
    if (target.getAttribute('aria-invalid') && !check(values())[target.name]) mark(target.name);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (form.elements.website.value) return; // only robots fill this in
    const problems = check(values());
    for (const { id } of FIELDS) mark(id, problems[id]);
    const [first] = Object.keys(problems);
    preview.hidden = true;
    if (first) {
      said.textContent = '';
      form.elements[first].focus();
      return;
    }
    button.disabled = true;
    said.textContent = route() === 'form' ? 'Sending…' : '';
    try {
      const way = await send(values());
      said.textContent = SAID[way];
      if (way === 'form') form.reset();
      if (way === 'none') {
        preview.querySelector('pre').textContent = compose(values());
        preview.hidden = false;
      }
    } catch {
      said.textContent = 'The enquiry did not go through. Check your connection and send it again.';
    }
    button.disabled = false;
  });

  preview.querySelector('button').addEventListener('click', async ({ target }) => {
    try {
      await navigator.clipboard.writeText(preview.querySelector('pre').textContent);
      target.textContent = 'Copied';
    } catch {
      getSelection().selectAllChildren(preview.querySelector('pre'));
      target.textContent = 'Selected, now copy it';
    }
    setTimeout(() => (target.textContent = 'Copy enquiry'), 2500);
  });

  // "Get a quote" beside a product fills that product in.
  for (const link of document.querySelectorAll('[data-ask]')) {
    link.addEventListener('click', () => {
      form.elements.product.value = link.dataset.ask;
      mark('product');
    });
  }
}
