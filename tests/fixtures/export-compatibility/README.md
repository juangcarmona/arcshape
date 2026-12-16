# Loopback Confluence fixture certificate

`localhost.crt` and `localhost.key` are a test-only self-signed TLS fixture.
The certificate is valid from 2026-12-16 through 2036-12-13 and has `127.0.0.1`
and `localhost` subject alternative names. The packed-export test trusts this
certificate only in the child process that contacts its loopback HTTPS server.
The key has no production use or authority outside that test fixture.
