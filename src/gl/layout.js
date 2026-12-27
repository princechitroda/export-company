// Real sizes, in metres.
export const BOX = { width: 2.438, height: 2.591, length: 6.058 }; // a 20 ft container
export const SHIP = { length: 150, beam: 24, deck: 9.5, stackBase: 11.4 };
export const BAY = { pitch: 13.1, count: 8, first: -34, rows: 9, long: 12.19 };
// Where the gold container sits before it is lifted: on top of the row nearest the visitor.
export const SLOT = { hx: BAY.first + 5 * BAY.pitch + 3.06, hy: SHIP.stackBase + 4 * (BOX.height + 0.02), hz: 4 * 2.52 };
