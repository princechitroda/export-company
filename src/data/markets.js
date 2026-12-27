// Where the company sells, or plans to. `status` is shown as written: say "Serving" only once an order has gone there.
// `path` is the sea route as [longitude, latitude] points; the map is drawn from it at build time.
export const ORIGIN = { name: 'Gujarat', at: [69.7, 22.7] };
const RED_SEA = [[67, 20.5], [60, 15.5], [52, 12.6], [45, 12], [43.2, 12.8], [40, 17.5], [36, 24.5], [33.6, 28], [32.5, 30], [32.4, 31.6], [25, 33.8], [15.5, 36], [10.8, 37.8], [2, 37.4], [-5.6, 35.95]];
export const markets = [
  { country: 'United Arab Emirates', port: 'Jebel Ali', status: 'Planned', path: [[66, 23], [60.5, 24.4], [57.3, 25.3], [56.5, 26.4], [55, 25.1]] },
  { country: 'United Kingdom', port: 'Felixstowe', status: 'Planned', path: [...RED_SEA, [-9.8, 37], [-10.4, 43.6], [-5.8, 48.9], [0.4, 50.4], [1.4, 51.9]] },
  { country: 'United States', port: 'New York', status: 'Planned', path: [...RED_SEA, [-12, 36.6], [-32, 39.5], [-55, 41], [-73.8, 40.4]] },
];
