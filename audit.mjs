import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';

const record = v => v !== null && typeof v === 'object' && !Array.isArray(v);
const scalar = v => typeof v === 'string' || typeof v === 'boolean' || Number.isFinite(v);
export function validate(order) {
  if (!record(order) || typeof order.currency !== 'string' ||
      !/^[A-Z]{3}$/.test(order.currency) || !Number.isSafeInteger(order.totalMinor) ||
      order.totalMinor < 0 || !record(order.items) || !Object.keys(order.items).length)
    throw new TypeError('Expected currency, nonnegative integer totalMinor and nonempty items');
  for (const [sku, item] of Object.entries(order.items)) {
    if (!sku || !record(item) || !Number.isSafeInteger(item.quantity) || item.quantity < 1 ||
        (item.options !== undefined && (!record(item.options) ||
        !Object.values(item.options).every(scalar))))
      throw new TypeError('Invalid item: ' + sku);
  }
}
function canonical(value) {
  if (record(value)) return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  return value;
}
export function audit(expected, actual) {
  validate(expected); validate(actual);
  const issues = [];
  const check = (field, want, got) => {
    if (want !== got) issues.push({field, expected: want ?? null, actual: got ?? null});
  };
  check('currency', expected.currency, actual.currency);
  check('totalMinor', expected.totalMinor, actual.totalMinor);
  for (const [sku, item] of Object.entries(expected.items)) {
    const received = Object.hasOwn(actual.items, sku) ? actual.items[sku] : undefined;
    check(sku + '.quantity', item.quantity, received?.quantity);
    for (const [key, value] of Object.entries(item.options ?? {}))
      check(sku + '.options.' + key, value, Object.hasOwn(received?.options ?? {}, key) ? received.options[key] : undefined);
    for (const key of Object.keys(received?.options ?? {}))
      if (!Object.hasOwn(item.options ?? {}, key)) check(sku + '.options.' + key, undefined, received.options[key]);
  }
  for (const sku of Object.keys(actual.items))
    if (!Object.hasOwn(expected.items, sku)) issues.push({field: sku, expected: null, actual: 'unexpected item'});
  const evidence = createHash('sha256').update(JSON.stringify(canonical({expected,actual}))).digest('hex');
  return {passed: issues.length === 0, issues, evidence};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv.length !== 4) throw new Error('Usage: node audit.mjs CART.json ORDER.json');
    const [expected, actual] = await Promise.all(process.argv.slice(2).map(async p => JSON.parse(await readFile(p,'utf8'))));
    const report = audit(expected, actual);
    console.log(JSON.stringify(report,null,2));
    process.exitCode = report.passed ? 0 : 1;
  } catch (error) {
    console.error('Cannot audit:', error.message);
    process.exitCode = 2;
  }
}
