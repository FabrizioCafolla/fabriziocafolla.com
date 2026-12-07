# Security

## Report a problem

Write to `contact@fabriziocafolla.com` with what you saw and how to reproduce it. Do not open a
public issue with the details of a vulnerability.

## What stays out of the repository

- Keys, tokens, AWS credentials, `.env` files.
- Personal data that the site does not already show.
- Location data in images: the content recipes strip it and a test checks `src/assets/`.

Deployment uses GitHub OIDC, with no stored AWS keys. The role and bucket names are GitHub secrets.

## If a secret is committed

Consider it public: revoke and replace it at the issuer first, then remove it from the code.

## Dependencies

`just audit` reports advisories of high severity and above; `just check` runs it.
