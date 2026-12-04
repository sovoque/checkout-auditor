# Checkout Auditor

A small order-integrity checker. It compares what a buyer configured in a cart with what the order system actually received.

Custom products can lose an option between checkout and order storage without causing a payment failure. A successful payment is not proof of a correct order.

## Run

Requires Node.js 22 or later. No dependencies or API keys.

```sh
npm test
node audit.mjs fixtures/cart.json fixtures/order-ok.json
node audit.mjs fixtures/cart.json fixtures/order-broken.json
```

The last command deliberately returns exit code 1 and identifies the missing engraving. Exit code 2 means the input could not be processed.

## Scope

The checker compares currency, totals in minor units, quantities, SKU membership and expected product options. The included fixtures are synthetic. The evidence hash identifies the compared inputs; it is not a signature or proof of provenance.

This is the initial offline comparison layer, not a browser runner or a production integration. Inputs must follow the fixture format (one consolidated line per SKU, scalar option values). It does not validate tax calculations or payment settlement. Do not feed real customer data into public logs.

## Next steps

Add schema validation and a browser adapter that captures the cart and persisted order from a local test shop. Keep checkout tests isolated from live payments.

Built as a public engineering example by [SOVOQUE](https://sovoque.com).
