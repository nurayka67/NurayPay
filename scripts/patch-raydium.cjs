const fs = require('fs');
const path = 'node_modules/@raydium-io/raydium-sdk-v2/lib/index.js';
const code = fs.readFileSync(path, 'utf8');
const old = 'tickArrays:Object.values(i[e])';
const fixed = 'tickArrays:Object.values(i[e]??{})';

if (code.includes(old)) {
  fs.writeFileSync(path, code.replace(old, fixed));
  console.log('Raydium SDK patch: SUCCESS');
} else if (code.includes(fixed)) {
  console.log('Raydium SDK patch: already applied');
} else {
  throw new Error('Unsupported SDK version');
}
