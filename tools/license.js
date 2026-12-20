#!/usr/bin/env node
// Makes a Starchart Full license key, signed with the private key that matches PUB in assets/full.js.
//   STARCHART_LICENSE_KEY=/path/license-private.pem node tools/license.js "note, e.g. buyer email"
// Never commit the private key. Losing it means no new keys can be made for the current app.
const crypto = require('crypto'), fs = require('fs');
const priv = crypto.createPrivateKey(fs.readFileSync(process.env.STARCHART_LICENSE_KEY || 'license-private.pem'));
const note = (process.argv[2] || '').slice(0, 40);
const payload = Buffer.from(JSON.stringify({ p: 'full', i: crypto.randomBytes(4).toString('hex'), n: note, t: Math.floor(Date.now() / 1000) }));
const sig = crypto.sign('sha256', payload, { key: priv, dsaEncoding: 'ieee-p1363' });
console.log('STAR-' + payload.toString('base64url') + '.' + sig.toString('base64url'));
