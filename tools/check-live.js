// Run before pointing a real domain at the site: lists every detail that is still a placeholder.
import { missing } from '../src/data/company.js';

const list = missing();
if (list.length) {
  console.log(`Not ready to go live. Still to decide in src/data/company.js:\n${list.map((l) => `  - ${l}`).join('\n')}`);
  process.exitCode = 1;
} else console.log('Every detail is filled in.');
