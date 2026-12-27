import { company as real, displayName, whatsappUrl } from '../data/company.js';

export const FIELDS = [
  { id: 'name', label: 'Your name', required: true, autocomplete: 'name' },
  { id: 'company', label: 'Company', autocomplete: 'organization' },
  { id: 'country', label: 'Country', required: true, autocomplete: 'country-name' },
  { id: 'email', label: 'Email', required: true, type: 'email', autocomplete: 'email' },
  { id: 'phone', label: 'WhatsApp or phone, with country code', type: 'tel', autocomplete: 'tel' },
  { id: 'product', label: 'Product', required: true, type: 'product' },
  { id: 'quantity', label: 'Quantity', hint: 'For example 5 tonnes, or one 20 ft container' },
  { id: 'port', label: 'Destination port' },
  { id: 'message', label: 'Anything else we should know', type: 'area' },
];

/** Problems by field, in words that say how to fix them. Empty when the enquiry can go. */
export function check(values) {
  const problems = {};
  for (const { id, label, required } of FIELDS) {
    if (required && !values[id]?.trim()) problems[id] = id === 'product' ? 'Choose a product.' : `Enter your ${label.toLowerCase().replace('your ', '')}.`;
  }
  if (!problems.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(values.email.trim())) problems.email = 'Enter an email address like name@company.com.';
  return problems;
}

export function compose(values, c = real) {
  const lines = FIELDS.filter(({ id }) => values[id]?.trim()).map(({ id, label }) => `${id === 'phone' ? 'WhatsApp or phone' : id === 'name' ? 'Name' : id === 'message' ? 'Message' : label}: ${values[id].trim()}`);
  return `Enquiry for ${displayName(c)}\n\n${lines.join('\n')}`;
}

/** How an enquiry leaves the page: the form service if there is one, else WhatsApp, else email, else nowhere yet. */
export const route = (c = real) => (c.formEndpoint ? 'form' : c.whatsapp ? 'whatsapp' : c.email ? 'email' : 'none');

/** Hand the enquiry over. Resolves to the route it took; throws if the form service did not accept it. */
export async function send(values, { c = real, open = (url) => window.open(url, '_blank', 'noopener'), post = fetch } = {}) {
  const way = route(c);
  const text = compose(values, c);
  if (way === 'form') {
    const answer = await post(c.formEndpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ ...c.formExtras, subject: `Enquiry: ${values.product}, ${values.country}`, ...values }),
    });
    if (!answer.ok) throw new Error(`The form service answered ${answer.status}`);
  }
  if (way === 'whatsapp') open(whatsappUrl(text, c));
  if (way === 'email') open(`mailto:${c.email}?subject=${encodeURIComponent(`Enquiry: ${values.product}`)}&body=${encodeURIComponent(text)}`);
  return way;
}
