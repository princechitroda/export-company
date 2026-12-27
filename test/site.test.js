import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { company, displayName, isDraft, missing } from '../src/data/company.js';
import { products } from '../src/data/products.js';
import { markets } from '../src/data/markets.js';
import { check, compose, FIELDS, route, send } from '../src/enquiry/enquiry.js';
import { renderHead, renderPage } from '../src/page/page.js';
import { ACTS, BLEND, copyPresence, storyProgress } from '../src/scroll/acts.js';
import { createTimeline } from '../src/scroll/timeline.js';
import { halfBeam } from '../src/gl/hull.js';
import { SLOT } from '../src/gl/layout.js';

const finished = {
  ...company,
  name: 'Test & Sons Exports',
  legalName: 'Test and Sons Exports LLP',
  url: 'https://example.com',
  city: 'Testpur',
  address: '1 Test Road',
  email: 'trade@example.com',
  whatsapp: '910000000000',
  registrations: company.registrations.map((r) => ({ ...r, value: 'TEST' })),
  confirmed: { products: true, terms: true, markets: true, story: true },
};
const blank = { ...finished, name: null, email: null, whatsapp: null, formEndpoint: null };
const enquiry = { name: 'Asha', company: '', country: 'Kenya', email: 'asha@example.com', phone: '', product: 'Spices', quantity: '5 tonnes', port: 'Mombasa', message: '' };

test('an unfinished site says so, shows its gaps and stays out of search', () => {
  assert.ok(missing(blank).includes('company name'));
  assert.equal(displayName(blank), 'Your Company');
  assert.match(renderHead(blank), /noindex/);
  assert.match(renderPage(blank), /class="draft"/);
  assert.match(renderPage(blank), /WhatsApp number to add/);
});

test('a finished site has no placeholder left anywhere', () => {
  assert.deepEqual(missing(finished), []);
  const html = renderHead(finished) + renderPage(finished);
  assert.doesNotMatch(html, /todo|class="draft"|noindex|Your Company|to be confirmed/);
  assert.match(html, /Test &amp; Sons Exports/);
  assert.match(html, /rel="canonical" href="https:\/\/example\.com\/"/);
});

test('the page never prints a broken value, and every link inside it leads somewhere', () => {
  for (const c of [company, finished]) {
    const html = renderPage(c);
    assert.doesNotMatch(html, /undefined|\bNaN\b|\[object|>null</);
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length, 'ids are unique');
    for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), `#${id}`);
  }
});

test('no contact detail or registration is ever made up', () => {
  if (!isDraft()) return;
  const html = renderPage(company);
  if (!company.whatsapp) assert.doesNotMatch(html, /wa\.me/);
  if (!company.email) assert.doesNotMatch(html, /mailto:/);
});

test('an enquiry needs a name, country, product and a working email', () => {
  assert.deepEqual(check(enquiry), {});
  assert.deepEqual(Object.keys(check({ ...enquiry, name: ' ', email: 'asha@' })), ['name', 'email']);
  assert.equal(check({ ...enquiry, product: '' }).product, 'Choose a product.');
  assert.equal(check({ ...enquiry, email: '' }).email, 'Enter your email.');
});

test('an enquiry goes by the best route there is, with everything in it', async () => {
  const text = compose(enquiry, finished);
  assert.match(text, /^Enquiry for Test & Sons Exports\n\nName: Asha\nCountry: Kenya/);
  assert.doesNotMatch(text, /Message|Company:/);
  assert.equal(route(blank), 'none');
  assert.equal(route({ ...blank, email: 'a@b.co' }), 'email');
  assert.equal(route(finished), 'whatsapp');

  const opened = [];
  await send(enquiry, { c: finished, open: (url) => opened.push(url) });
  assert.equal(new URL(opened[0]).searchParams.get('text'), text);

  const c = { ...finished, formEndpoint: 'https://example.com/form', formExtras: { key: 'k' } };
  let body;
  assert.equal(await send(enquiry, { c, post: async (_, o) => ((body = JSON.parse(o.body)), { ok: true }) }), 'form');
  assert.equal(body.key, 'k');
  assert.equal(body.port, 'Mombasa');
  await assert.rejects(send(enquiry, { c, post: async () => ({ ok: false, status: 500 }) }));
});

test('every product has a picture that is quick to load', () => {
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  for (const { id } of products) {
    const url = new URL(`../src/assets/products/${id}.webp`, import.meta.url);
    assert.ok(existsSync(url), id);
    assert.ok(statSync(url).size < 160e3, id);
  }
  for (const shape of ['wide', 'tall']) assert.ok(statSync(new URL(`../src/assets/hero-${shape}.webp`, import.meta.url)).size < 220e3);
  assert.match(readFileSync(new URL('../src/gl/goods.js', import.meta.url), 'utf8'), new RegExp(`SETS = \\{ ${products.map((p) => p.id).join(', ')} \\}`));
});

test('markets are labelled and their routes end at sea or in port', () => {
  for (const m of markets) {
    assert.match(m.status, /^(Planned|Serving)$/, m.country);
    for (const [lon, lat] of m.path) assert.ok(Math.abs(lon) <= 180 && Math.abs(lat) <= 75, m.country);
  }
});

test('the story meets every boundary and stays in range', () => {
  const tops = [0, 100, 300];
  tops.forEach((t, i) => assert.equal(storyProgress(t, tops, 2000), ACTS[i].from));
  assert.equal(storyProgress(-50, tops, 2000), 0);
  assert.equal(storyProgress(9999, tops, 2000), 1);
  const [sea, goods] = ACTS;
  assert.equal(copyPresence(0, sea), 1);
  assert.equal(copyPresence(sea.to - BLEND / 2, sea), 0);
  assert.equal(copyPresence(sea.to - BLEND / 2, goods), 0);
  assert.equal(copyPresence(goods.from, goods, 0.48), 1);
  assert.equal(copyPresence(0.48, goods, 0.48), 1);
  assert.equal(copyPresence(0.54, goods, 0.48), 0, 'gone before it reaches the header');
});

test('the container starts on the stack, clears the ship and only then opens', () => {
  const { state, seek } = createTimeline();
  seek(0);
  assert.equal(state.hy, SLOT.hy);
  assert.equal(state.doors, 0);
  for (let p = 0; p <= 1; p += 0.01) {
    seek(p);
    if (state.doors > 0) assert.ok(state.hz > halfBeam(state.hx, 9) + 3, `clear of the ship at ${p.toFixed(2)}`);
    if (Math.abs(state.turn - Math.PI / 2) > 0.02) assert.ok(state.hy > SLOT.hy + 5, `high enough to turn at ${p.toFixed(2)}`);
  }
  seek(ACTS[1].from + 0.03);
  assert.equal(state.doors, 1);
  seek(0);
  assert.equal(state.hy, SLOT.hy);
});
