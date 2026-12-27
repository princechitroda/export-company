// The goods inside the container, on the product boxes and in the enquiry form. `id` names the 3D set in src/gl/goods.js
// and the pictures in src/assets/products/.
export const products = [
  {
    id: 'spices',
    name: 'Spices',
    line: 'Turmeric, red chilli, cumin and coriander.',
    specs: [
      ['Forms', 'Whole or ground'],
      ['Packing', '25 kg jute or paper bags'],
      ['Checked for', 'Moisture, purity, colour'],
    ],
  },
  {
    id: 'rice',
    name: 'Rice and pulses',
    line: 'Basmati and non-basmati rice, chickpeas and lentils.',
    specs: [
      ['Forms', 'Raw, steamed or parboiled rice'],
      ['Packing', '5, 10, 25 or 50 kg bags'],
      ['Checked for', 'Moisture, broken grain, purity'],
    ],
  },
  {
    id: 'textiles',
    name: 'Textiles',
    line: 'Cotton fabric, printed cloth and home linen.',
    specs: [
      ['Forms', 'Rolls, cut lengths or finished pieces'],
      ['Packing', 'Rolls in poly wrap, or bales'],
      ['Checked for', 'Weight, width, colour fastness'],
    ],
  },
  {
    id: 'crafts',
    name: 'Handicrafts',
    line: 'Brassware, clay pots and carved wood.',
    specs: [
      ['Forms', 'Made to order or from stock'],
      ['Packing', 'Padded cartons in wooden crates'],
      ['Checked for', 'Finish, size, breakage'],
    ],
  },
];
export const findProduct = (id) => products.find((p) => p.id === id);
