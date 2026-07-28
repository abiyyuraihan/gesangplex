// Script to generate RSA 2048-bit key pair for DOKU integration
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: {
    type: 'spki',
    format: 'pem',
  },
  privateKeyEncoding: {
    type: 'pkcs8',
    format: 'pem',
  },
});

const keysDir = path.join(__dirname, 'keys');
if (!fs.existsSync(keysDir)) {
  fs.mkdirSync(keysDir);
}

fs.writeFileSync(path.join(keysDir, 'private.pem'), privateKey);
fs.writeFileSync(path.join(keysDir, 'public.pem'), publicKey);

console.log('\n=== RSA 2048-bit Key Pair Generated ===\n');
console.log('Private key saved to: keys/private.pem');
console.log('Public key saved to: keys/public.pem\n');

console.log('=== PUBLIC KEY (upload this to DOKU Dashboard) ===\n');
console.log(publicKey);

console.log('=== PRIVATE KEY (for .env.local DOKU_PRIVATE_KEY) ===\n');
// Output as a single-line string for .env.local
const singleLineKey = privateKey.replace(/\n/g, '\\n');
console.log('Copy this value into your .env.local DOKU_PRIVATE_KEY:\n');
console.log(singleLineKey);
