// Only use structured node:test events. A file with no tests can emit test:pass
// for the filename but has no per-file summary for an executed test.
export default async function* report(events) {
  const tests = [];
  let summary;
  for await (const {type,data} of events) {
    if (type === 'test:summary' && data.file) summary = data.counts;
    if (type !== 'test:pass' && type !== 'test:fail') continue;
    const cause = data.details.error?.cause;
    tests.push({
      name:data.name, passed:type === 'test:pass', skipped:Boolean(data.skip || data.todo),
      assertion:cause?.name === 'AssertionError' && cause.code === 'ERR_ASSERTION' ? cause.message : null,
    });
  }
  const ranOne = summary?.tests === 1 && summary.passed + summary.failed === 1
    && !summary.skipped && !summary.todo && !summary.cancelled && !summary.suites;
  yield JSON.stringify(ranOne ? tests : []);
}
