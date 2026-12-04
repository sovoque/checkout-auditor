# Checkout Auditor

A payment can succeed while the order itself is wrong. In made-to-order e-commerce, one missing product option can mean a wasted production run or a shipment that has to be replaced.

This repository checks the boundary between the submitted cart and the stored order. It includes a local checkout fixture that deliberately drops an engraving field so the failure can be reproduced without touching a live store.

| Healthy checkout | Fault injected |
|---|---|
| [Order receipt](docs/evidence/healthy.png) | [Order receipt](docs/evidence/broken.png) |
| [Audit JSON](docs/evidence/healthy.json) | [Audit JSON](docs/evidence/broken.json) |

## Run it

Node.js 22+ is required. The offline checks use only the standard library.

```sh
npm test
node audit.mjs fixtures/cart.json fixtures/order-ok.json
node audit.mjs fixtures/cart.json fixtures/order-broken.json
```

The last command returns exit code 1. Exit code 2 means invalid input. Monetary values are integer minor units, not floating-point amounts.

For the end-to-end browser demonstration, install the locked dependencies and point to a local Chrome or Chromium executable:

```sh
npm ci
CHROME_PATH=/usr/bin/google-chrome npm run browser
```

The browser starts two isolated loopback-only shops, submits an order, reads the outgoing checkout request and retrieves the stored receipt. It writes JSON reports and screenshots to `artifacts/`. No payment gateway or API key is needed. The run fails if the healthy order fails or the deliberately broken order passes.

The committed evidence was produced by running the browser demonstration on a Linux server. The shop and data are synthetic; this is not a recorded customer incident.

## What it checks

Currency, total, SKU membership, quantities and product options. The comparison rejects malformed snapshots and uses a deterministic SHA-256 digest of the compared data to identify the inputs. The hash is not a digital signature.

The fixture uses a single consolidated line per SKU and scalar options. This is not a tax calculator, payment reconciliation system or generic adapter for every checkout platform. It does not publish private store code or customer details. An adapter for a real store should independently capture the pre-submit cart and retrieve the authoritative persisted order, with permission, in a staging environment.

## Layout

- `audit.mjs`: pure comparison and CLI
- `demo/shop.mjs`: local checkout fixture with optional fault injection
- `demo/browser.mjs`: browser test and evidence capture
- `test/`: unit tests
- `ci/`: example GitHub Actions workflow (not yet enabled)

[Project portfolio](https://sovoque.com)
