'use strict';
// electron-builder calls this for every Windows executable it makes: the app inside the
// portable package and the portable EXE itself. In the release workflow (FB_SIGN=1) each
// one is signed with Azure Artifact Signing and its signature must then be Valid, or the
// build stops. Anywhere else (local and CI builds) it leaves files unsigned.
// Same setup as the owner's other apps; see docs/CODE_SIGNING.md.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

module.exports = async function sign(config) {
  const file = config.path;
  if (process.env.FB_SIGN !== '1') {
    console.log('  unsigned build (FB_SIGN is not 1): ' + path.basename(file));
    return;
  }
  for (const name of ['SIGN_ENDPOINT', 'SIGN_ACCOUNT', 'SIGN_PROFILE', 'SIGNER']) if (!process.env[name]) throw new Error(name + ' is not set');
  execFileSync('sign', ['code', 'trusted-signing', file,
    '--trusted-signing-endpoint', process.env.SIGN_ENDPOINT,
    '--trusted-signing-account', process.env.SIGN_ACCOUNT,
    '--trusted-signing-certificate-profile', process.env.SIGN_PROFILE,
    '--description', 'Frame Builder', '--description-url', 'https://github.com/TechSavageWorks/Frame-Builder'], { stdio: 'inherit' });
  const status = execFileSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
    '$s = Get-AuthenticodeSignature -LiteralPath $env:FB_SIGNED_FILE; "$($s.Status)|$($s.SignerCertificate.Subject)"'],
  { env: { ...process.env, FB_SIGNED_FILE: file }, encoding: 'utf8' }).trim();
  console.log('  signature of ' + path.basename(file) + ': ' + status);
  if (status !== 'Valid|' + process.env.SIGNER) throw new Error('The signature of ' + file + ' is not valid: ' + status);
  fs.mkdirSync('dist', { recursive: true });
  fs.appendFileSync(path.join('dist', 'signed-files.txt'), path.basename(file) + '\n');
};
