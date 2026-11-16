import { mkdtempSync, rmSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { runBenchmark } from '../../src/benchmarks/runner';

describe('N1 orchestration benchmark', () => {
  it('passes acceptance and reproduces for the same seed', () => {
    const out = mkdtempSync(path.join(process.cwd(), 'artifacts', 'test-n1-'));
    try {
      const summary = runBenchmark({ profile: 'orchestration', outDir: path.join(out, 'run'), runs: 2 });
      expect(summary.runs).toHaveLength(2);
      expect(summary.reproducible).toBe(true);
      expect(summary.acceptance.completedAtLeast10).toBe(true);
      expect(summary.acceptance.boardConsistency).toBe(true);
      expect(summary.acceptance.eventCoverage95).toBe(true);
      expect(summary.acceptance.evidenceCoverage).toBe(true);
      expect(summary.runs[0]?.completed).toBeGreaterThanOrEqual(10);
      expect(summary.runs[0]?.metrics.G31).toBe(0);
    } finally {
      rmSync(out, { recursive: true, force: true });
    }
  });
});
