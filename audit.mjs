import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';

export function audit(expected, actual) {
  const issues = [];
  const check = (field, want, got) => {
    if (want !== got) issues.push({field, expected: want ?? null, actual: got ?? null});
  };
  check('currency', expected.currency, actual.currency);
  check('totalMinor', expected.totalMinor, actual.totalMinor);
  for (const [sku, item] of Object.entries(expected.items)) {
    const received = actual.items?.[sku];
    check(sku + '.quantity', item.quantity, received?.quantity);
    for (const [key, value] of Object.entries(item.options ?? {}))
      check(sku + '.options.' + key, value, received?.options?.[key]);
  }
  for (const sku of Object.keys(actual.items ?? {}))
    if (!Object.hasOwn(expected.items, sku)) issues.push({field: sku, expected: null, actual: 'unexpected item'});
  const evidence = createHash('sha256').update(JSON.stringify({expected,actual})).digest('hex');
  return {passed: issues.length === 0, issues, evidence};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [expected, actual] = await Promise.all(process.argv.slice(2,4).map(async p => JSON.parse(await readFile(p,'utf8'))));
    const report = audit(expected, actual);
    console.log(JSON.stringify(report,null,2));
    process.exitCode = report.passed ? 0 : 1;
  } catch (error) {
    console.error('Cannot audit:', error.message);
    process.exitCode = 2;
  }
}
