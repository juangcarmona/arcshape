# Loopback Confluence TLS fixture

The packed-export integration test creates a short-lived self-signed
certificate and private key in its owned temporary directory for the mock
Confluence HTTPS endpoint. It passes only that certificate to the installed
CLI through `NODE_EXTRA_CA_CERTS`, retaining normal certificate verification.
The certificate has `127.0.0.1` and `localhost` subject alternative names and
is trusted only by the child process that contacts the loopback server. The
key is temporary test data with no production use or authority.

After running `npm ci` at the repository root, run
`npm run test:prepare-offline-export-cache` before the first offline packed
export test. CI runs this cache preparation step before that test.

OpenSSL is resolved from PATH or a standard Git for Windows installation.
The fallback includes both `ucrt64/bin` and the older `mingw64/bin` location;
[Git for Windows 2.56 moved its internal runtime to UCRT64](https://github.com/git-for-windows/git/releases/tag/v2.56.0.windows.1).
The fixture still creates and trusts its own ephemeral certificate; it does not
disable TLS verification or skip export checks when a prerequisite is missing.
