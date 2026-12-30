'use strict';
// electron-builder calls this for every Windows executable it makes: the app inside the
// portable package and the portable EXE itself. In the release workflow (FB_SIGN=1) each
// one is signed with Azure Artifact Signing and its signature must then be Valid, or the
// build stops. Anywhere else (local and CI builds) it leaves files unsigned, but on Windows
// it still reads each file's signature, so CI proves the reader the release relies on works.
// Same setup as the owner's other apps; see docs/CODE_SIGNING.md.
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const { reuseHelper } = require('./reuse-signed.cjs');

// Returns "<Status>|<signer subject>", for example "Valid|CN=..." or "NotSigned|".
// Windows PowerShell 5.1 started from PowerShell 7 (the shell of the CI and release steps)
// inherits PowerShell 7's module path and then cannot load Microsoft.PowerShell.Security,
// which made Get-AuthenticodeSignature return nothing. Drop the inherited path and put its
// own modules first, as app/update-install.ps1 does.
function readSignature(file) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([key]) => key.toLowerCase() !== 'psmodulepath'));
  return execFileSync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command',
    "$ErrorActionPreference = 'Stop'; $env:PSModulePath = [IO.Path]::Combine($PSHOME, 'Modules') + [IO.Path]::PathSeparator + $env:PSModulePath; " +
    'Import-Module Microsoft.PowerShell.Security; $s = Get-AuthenticodeSignature -LiteralPath $env:FB_SIGNED_FILE; "$($s.Status)|$($s.SignerCertificate.Subject)"'],
  { env: { ...env, FB_SIGNED_FILE: file }, encoding: 'utf8', windowsHide: true }).trim();
}

module.exports = async function sign(config) {
  const file = config.path;
  if (process.env.FB_SIGN !== '1') {
    console.log('  unsigned build (FB_SIGN is not 1): ' + path.basename(file));
    if (process.platform === 'win32') {
      const status = readSignature(file);
      console.log('  signature check of ' + path.basename(file) + ': ' + status);
      if (!/^\w+\|/.test(status)) throw new Error('Unable to read the signature of ' + file + ': ' + status);
    }
    return;
  }
  for (const name of ['SIGN_ENDPOINT', 'SIGN_ACCOUNT', 'SIGN_PROFILE', 'SIGNER']) if (!process.env[name]) throw new Error(name + ' is not set');
  // electron-builder's own elevate.exe is the same file in every release: keep the signature it already has.
  const reused = process.env.RESIGN !== '1' && reuseHelper(file);
  if (reused) console.log('  reusing the signed ' + path.basename(file) + ' from the latest release');
  else execFileSync('sign', ['code', 'trusted-signing', file,
    '--trusted-signing-endpoint', process.env.SIGN_ENDPOINT,
    '--trusted-signing-account', process.env.SIGN_ACCOUNT,
    '--trusted-signing-certificate-profile', process.env.SIGN_PROFILE,
    '--description', 'Frame Builder', '--description-url', 'https://github.com/TechSavageWorks/Frame-Builder'], { stdio: 'inherit' });
  const status = readSignature(file);
  console.log('  signature of ' + path.basename(file) + ': ' + status);
  if (status !== 'Valid|' + process.env.SIGNER) throw new Error('The signature of ' + file + ' is not valid: ' + status);
  fs.mkdirSync('dist', { recursive: true });
  fs.appendFileSync(path.join('dist', 'signed-files.txt'), path.basename(file) + '\n');
};
module.exports.readSignature = readSignature;
