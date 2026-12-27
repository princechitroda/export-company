import { displayName, isDraft, whatsappUrl } from '../data/company.js';
import { products } from '../data/products.js';
import { faqs, reasons, steps } from '../data/trade.js';
import { markets } from '../data/markets.js';
import { FIELDS } from '../enquiry/enquiry.js';
import { drawMap } from './map.js';

export const esc = (text) => String(text).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const todo = (text) => `<span class="todo">${esc(text)}</span>`;
const known = (value, label) => (value ? esc(value) : todo(label));
const sample = (confirmed, text) => (confirmed ? '' : `<p class="sample">${todo(text)}</p>`);

function whatsapp(c, className) {
  return c.whatsapp
    ? `<a class="${className}" href="${esc(whatsappUrl('Hello, I would like a quote.', c))}" target="_blank" rel="noopener">Message on WhatsApp</a>`
    : `<span class="${className} todo">WhatsApp number to add</span>`;
}

function field({ id, label, required, type = 'text', autocomplete, hint }) {
  const about = `id="f-${id}" name="${id}"${required ? ' required' : ''} aria-describedby="${hint ? `h-${id} ` : ''}e-${id}"${autocomplete ? ` autocomplete="${autocomplete}"` : ''}`;
  const control =
    type === 'area' ? `<textarea ${about} rows="4"></textarea>`
    : type === 'product' ? `<select ${about}><option value="">Choose one</option>${products.map((p) => `<option>${esc(p.name)}</option>`).join('')}<option>Something else</option></select>`
    : `<input ${about} type="${type}">`;
  return `<div class="field field--${id}"><label for="f-${id}">${esc(label)}${required ? '' : ' <small>optional</small>'}</label>${control}${hint ? `<small id="h-${id}">${esc(hint)}</small>` : ''}<p class="field__error" id="e-${id}"></p></div>`;
}

export function renderHead(c) {
  const name = displayName(c);
  const about = `${products.map((p) => p.name).join(', ')} from India, checked before shipping and delivered to your port with the export paperwork done.`;
  const tags = [`<title>${esc(name)} | Indian goods, delivered to your port</title>`, `<meta name="description" content="${esc(about)}">`];
  if (isDraft(c)) tags.push('<meta name="robots" content="noindex, nofollow">');
  tags.push(`<meta property="og:title" content="${esc(name)}">`, `<meta property="og:description" content="${esc(about)}">`, '<meta property="og:type" content="website">');
  if (c.url) tags.push(`<link rel="canonical" href="${esc(c.url)}/">`, `<meta property="og:url" content="${esc(c.url)}/">`, `<meta property="og:image" content="${esc(c.url)}/social.jpg">`, '<meta name="twitter:card" content="summary_large_image">');
  return tags.join('\n');
}

export function renderPage(c) {
  const name = esc(displayName(c));
  const first = products[0];
  return `
<header class="head" id="head">
  ${isDraft(c) ? '<p class="draft">Draft: details in dashed boxes are not decided yet.</p>' : ''}
  <div class="head__bar">
    <a class="head__name" href="#sea">${name}</a>
    <nav aria-label="Main"><a href="#products">Products</a><a href="#order">How it works</a><a href="#markets">Markets</a><a href="#questions">Questions</a></nav>
    <a class="btn btn--gold" href="#enquiry">Get a quote</a>
  </div>
</header>
<main>
  <section class="act act--sea" id="sea"><div class="pane pane--sea">
    <h1>Quality Indian products, delivered to your port</h1>
    <div class="hero">
      <p>Spices, rice, textiles and handicrafts. Checked before they ship, with the export paperwork done.</p>
      <div class="hero__do"><a class="btn btn--gold" href="#enquiry">Get a quote</a>${whatsapp(c, 'btn btn--line')}</div>
    </div>
  </div></section>

  <section class="act act--goods" id="goods" aria-labelledby="goods-title"><div class="pane pane--goods">
    <h2 id="goods-title">Inside the container</h2>
    <div class="picker" id="picker" role="group" aria-label="Show in the container">
      ${products.map((p, i) => `<button type="button" data-goods="${p.id}" aria-pressed="${i === 0}">${esc(p.name)}</button>`).join('')}
    </div>
    <p class="picker__line" id="picker-line" aria-live="polite">${esc(first.line)}</p>
    <img class="still" id="still" alt="" hidden>
  </div></section>

  <div class="sheet" id="company">
    <section class="proof" aria-label="Registrations"><dl>
      ${c.registrations.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${known(r.value, 'Number to add')}</dd></div>`).join('')}
      <div><dt>Loading from</dt><dd>${esc(c.region)}</dd></div>
    </dl></section>

    <section class="who" aria-labelledby="who-title">
      <h2 id="who-title">A new export company, run by the two people you will talk to</h2>
      <div class="who__text">
        <p>One of us works in the import and export trade and knows how a shipment gets from a supplier's yard to a buyer's warehouse. The other builds the systems that keep each order, document and payment on record.</p>
        <p>We start small on purpose: a few products, from suppliers we know, for buyers who want the same person to answer every time.</p>
        ${sample(c.confirmed.story, 'Draft text for the partners to correct')}
      </div>
    </section>

    <section class="goods" id="products" aria-labelledby="products-title">
      <h2 id="products-title">What we ship</h2>
      ${sample(c.confirmed.products, 'Sample products and packing, to be confirmed')}
      <ul class="goods__list">
        ${products.map((p) => `<li>
          <img src="/src/assets/products/${p.id}.webp" alt="${esc(p.name)} packed in a shipping container" width="1200" height="900" loading="lazy">
          <h3>${esc(p.name)}</h3><p>${esc(p.line)}</p>
          <dl>${p.specs.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
          <a class="btn btn--ink" href="#enquiry" data-ask="${esc(p.name)}">Get a quote<span class="said"> for ${esc(p.name.toLowerCase())}</span></a>
        </li>`).join('')}
      </ul>
    </section>

    <section class="order" id="order" aria-labelledby="order-title">
      <h2 id="order-title">How an order works</h2>
      <p class="lead">Six steps, with what you receive from us at the end of each.</p>
      ${sample(c.confirmed.terms, 'Usual export practice, to be confirmed')}
      <ol>${steps.map((s, i) => `<li><span class="order__n" aria-hidden="true">${i + 1}</span><h3>${esc(s.name)}</h3><p>${esc(s.what)}</p><p class="order__paper"><span class="said">You receive: </span>${esc(s.paper)}</p></li>`).join('')}</ol>
    </section>

    <section class="markets" id="markets" aria-labelledby="markets-title">
      <div class="markets__text">
        <h2 id="markets-title">${markets.every((m) => m.status === 'Planned') ? 'Where we plan to ship' : 'Where we ship'}</h2>
        ${sample(c.confirmed.markets, 'Sample markets, to be confirmed')}
        <ul>${markets.map((m) => `<li><b>${esc(m.country)}</b><span>${esc(m.port)}</span><em>${esc(m.status)}</em></li>`).join('')}</ul>
        <p>Somewhere else? Send us your port and we will tell you what is possible.</p>
      </div>
      ${drawMap(markets)}
    </section>

    <section class="why" aria-labelledby="why-title">
      <div><h2 id="why-title">Why buy through us</h2>${sample(c.confirmed.story, 'Promises for the partners to confirm')}</div>
      <dl>${reasons.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
    </section>

    <section class="questions" id="questions" aria-labelledby="questions-title">
      <h2 id="questions-title">Questions buyers ask</h2>
      <div>${sample(c.confirmed.terms, 'Usual export practice, to be confirmed')}${faqs.map(([q, a]) => `<details name="faq"><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div>
    </section>

    <section class="enquiry" id="enquiry" aria-labelledby="enquiry-title">
      <div class="enquiry__text">
        <h2 id="enquiry-title">Tell us what you need</h2>
        <p>Send the product, the quantity and your port. We reply with questions or a price.</p>
        ${whatsapp(c, 'btn btn--ink')}
      </div>
      <form id="enquiry-form" novalidate>
        ${FIELDS.map(field).join('')}
        <div class="trap" aria-hidden="true"><label>Leave this empty<input name="website" tabindex="-1" autocomplete="off"></label></div>
        <div class="form__end"><button class="btn btn--navy" type="submit">Send enquiry</button><p id="enquiry-said" role="status"></p></div>
        <div class="preview" id="enquiry-preview" hidden><pre></pre><button type="button" class="btn btn--ink">Copy enquiry</button></div>
      </form>
    </section>

    <footer class="foot">
      <p class="foot__name">${name}</p>
      <address>${known(c.legalName, 'Legal name to add')}<br>${known(c.address, 'Address to add')}<br>${esc([c.city, c.region].filter(Boolean).join(', '))}</address>
      <p>${c.email ? `<a href="mailto:${esc(c.email)}">${esc(c.email)}</a>` : todo('Email to add')}<br>${c.whatsapp ? `<a href="${esc(whatsappUrl('Hello', c))}">+${esc(c.whatsapp)}</a>` : todo('WhatsApp number to add')}</p>
      <p class="foot__privacy">We use the details in your enquiry only to answer it, and do not pass them on for marketing. Ask us and we delete them.</p>
    </footer>
  </div>
</main>`;
}
