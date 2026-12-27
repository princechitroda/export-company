// How an order runs. `paper` is what the buyer has in hand at the end of each step.
export const steps = [
  { name: 'Enquiry', what: 'You tell us the product, the quantity and your port.', paper: 'A reply, with any questions' },
  { name: 'Quote', what: 'We price the goods, packing and freight on the terms you choose.', paper: 'Proforma invoice' },
  { name: 'Confirmation', what: 'You approve the quote and arrange the advance or letter of credit.', paper: 'Sales contract' },
  { name: 'Quality check', what: 'We inspect the goods against the agreed sample before they are packed.', paper: 'Inspection report and photos' },
  { name: 'Shipping', what: 'The container is loaded, sealed, cleared through customs and put on board.', paper: 'Bill of lading' },
  { name: 'Documents', what: 'We send the full set to you or your bank, so you can clear the goods on arrival.', paper: 'Invoice, packing list, certificate of origin' },
];

export const reasons = [
  ['Bought at the source', 'We deal with the growers, mills and workshops ourselves, so you know where your goods come from.'],
  ['Checked before it ships', 'Nothing is packed until it matches the sample you approved. You see the photos first.'],
  ['Paperwork handled', 'Customs, certificates and shipping documents are prepared here, in the form your side needs.'],
  ['One person to call', 'The same person answers you from the first message to the day the container arrives.'],
];

export const faqs = [
  ['What is the minimum order?', 'It depends on the product. Small lots can share a container with other cargo; bulk goods such as rice usually ship as a full 20 ft container. Tell us the quantity you want and we will say what is practical.'],
  ['Which delivery terms do you offer?', 'FOB, CFR and CIF are the usual ones. With FOB you arrange the sea freight. With CFR we arrange it, and with CIF we also insure the goods to your port.'],
  ['How do I pay?', 'By bank transfer, with an advance and the balance against documents, or by letter of credit. The terms are written on the proforma invoice before you commit to anything.'],
  ['Can I get a sample first?', 'Yes. The approved sample is also what we check your order against before packing.'],
  ['Which documents will I receive?', 'A commercial invoice, packing list, bill of lading and certificate of origin. Food and plant products also need a phytosanitary certificate, and some countries ask for more. We confirm the list for yours in the quote.'],
];
