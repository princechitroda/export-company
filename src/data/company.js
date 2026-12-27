/**
 * Everything about the company, in one place. The page, the ship, the container and the enquiry all read from here.
 * `null` means "not decided yet": the page then shows a dashed "to add" mark instead of an invented fact, stays out of
 * Google, and `npm run check:live` fails.
 */
export const company = {
  name: null, // e.g. 'Portline Exports'
  legalName: null, // as registered
  url: null, // 'https://www.example.com', once the domain is bought
  city: null,
  region: 'Gujarat, India',
  address: null,
  email: null,
  whatsapp: null, // digits only, with country code: '919800000000'
  // Where the enquiry form sends its entries (Formspree, Web3Forms or your own server). Without it, a WhatsApp number
  // or an email address above is used instead.
  formEndpoint: null,
  formExtras: {}, // anything the form service needs with every entry, such as an access key
  registrations: [
    { label: 'Importer Exporter Code (IEC)', value: null },
    { label: 'GSTIN', value: null },
    { label: 'Export council membership (RCMC)', value: null },
  ],
  // Sample trade details below are ordinary export practice, not yet confirmed by the partners.
  confirmed: { products: false, terms: false, markets: false, story: false },
};

export const PLACEHOLDER_NAME = 'Your Company';
export const displayName = (c = company) => c.name ?? PLACEHOLDER_NAME;

/** What still has to be decided before the page can go live, in plain words. */
export function missing(c = company) {
  const list = [];
  const need = (value, label) => value || list.push(label);
  need(c.name, 'company name');
  need(c.legalName, 'registered legal name');
  need(c.url, 'web address');
  need(c.city, 'city');
  need(c.address, 'address');
  need(c.email, 'business email');
  need(c.whatsapp, 'WhatsApp number');
  for (const { label, value } of c.registrations) need(value, label);
  need(c.confirmed.products, 'products, grades and packing confirmed');
  need(c.confirmed.terms, 'order steps, minimum order and payment terms confirmed');
  need(c.confirmed.markets, 'markets confirmed');
  need(c.confirmed.story, '"who we are" and "why buy through us" texts confirmed');
  return list;
}
export const isDraft = (c = company) => missing(c).length > 0;

export const whatsappUrl = (text, c = company) => (c.whatsapp ? `https://wa.me/${c.whatsapp}?text=${encodeURIComponent(text)}` : null);
