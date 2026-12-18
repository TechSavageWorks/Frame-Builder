# Code signing

From 3.52.0, Frame Builder releases are signed with Azure Artifact Signing (Trusted Signing), the same setup as the owner's other apps.

| Setting | Value |
| --- | --- |
| Endpoint | `https://eus.codesigning.azure.net` |
| Signing account | `networktoolkit-signing` |
| Certificate profile | `jpaull-codesign` |
| Sign tool | `sign` 0.9.1-beta.25278.1 (dotnet tool, installed per run) |
| Certificate subject | `CN=James Paull, O=James Paull, L=New Bedford, S=ma, C=US` |

## How it is wired
- The GitHub environment `release` holds the secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID` and `AZURE_SUBSCRIPTION_ID`, with the same values as the owner's other apps.
- The Entra app registration **github-codesign** trusts this repository's `release` environment through a federated credential (the organization-wide `repo:TechSavageWorks/*:environment:release` subject), so `azure/login@v2` signs in with OIDC and no stored password.
- `.github/workflows/release.yml` signs `app/update-install.ps1` (the update helper that ships inside the app), then runs `npm run build:windows` with `FB_SIGN=1`. electron-builder calls `scripts/sign-windows.cjs` for every executable it makes; the script signs each one and stops the build unless `Get-AuthenticodeSignature` reports `Valid` with the expected signer.
- A second step checks the portable EXE and the app inside it again, including the signer's subject, before anything is published. A release whose signature is missing or invalid is never published. Local and CI builds stay unsigned because `FB_SIGN` is not set.

## Publishing
Follow the release rules in `AGENTS.md` and `DEVELOPMENT_HANDOFF.md`: bump the version, archive the previous notes as `docs/releases/v<version>.md`, write `docs/releases/RELEASE_NOTES.md`, merge on green CI, then push the tag `v<version>`. The release reuses CI's passing result for the exact commit and never replaces a published release.

## What the app checks before installing an update
The release and manifest must come from this repository over HTTPS, the EXE's size and SHA-256 must match `update-manifest.json`, and the file must be a Windows program with the right product name and version. A matching hash is not proof of signing; the signature is checked in the release workflow.
