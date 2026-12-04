# Checkout Auditor

A payment can succeed while the order itself is wrong. In made-to-order e-commerce, one missing product option can mean a wasted production run or a shipment that has to be replaced.

This repository checks two boundaries: the configured product to the checkout request, and the request to the stored order. A local fixture injects faults at each boundary independently, without touching a live store.

| Case | Receipt | Audit |
|---|---|---|
| Healthy | [Screenshot](docs/evidence/healthy.png) | [JSON](docs/evidence/healthy.json) |
| Storage drops an option | [Screenshot](docs/evidence/broken.png) | [JSON](docs/evidence/broken.json) |
| Request sends the wrong option | [Screenshot](docs/evidence/request-broken.png) | [JSON](docs/evidence/request-broken.json) |

[Screen recording of the three browser scenarios (MP4)](docs/evidence/checkout-demo.mp4). Recorded from the local test fixture; the audit result is rendered from the actual JSON output.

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

The browser starts three isolated loopback-only shops. It captures the configured field before submission, reads the outgoing checkout request and retrieves the stored receipt. It writes JSON reports and screenshots to `artifacts/`. No payment gateway or API key is needed. The run asserts the expected outcome at each boundary, not just whether the order is wrong.

The committed evidence was produced by running the browser demonstration on a Linux server. The shop and data are synthetic; this is not a recorded customer incident.

Set `RECORD=1` to capture a WebM recording of each scenario (requires FFmpeg).

## What it checks

Currency, total, SKU membership, quantities and product options. The comparison rejects malformed snapshots and uses a deterministic SHA-256 digest of the compared data to identify the inputs. The hash is not a digital signature.

The fixture uses a single consolidated line per SKU and scalar options. This is not a tax calculator, payment reconciliation system or generic adapter for every checkout platform. It does not publish private store code or customer details. An adapter for a real store should independently capture the pre-submit cart and retrieve the authoritative persisted order, with permission, in a staging environment.

## Layout

- `audit.mjs`: pure comparison and CLI
- `demo/shop.mjs`: local checkout fixture with optional fault injection
- `demo/browser.mjs`: browser test and evidence capture
- `test/`: unit tests
- `.github/workflows/`: GitHub Actions regression checks

[Project portfolio](https://sovoque.com)
