import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // 受限沙箱禁止 fork 子进程（spawn EPERM）；用 worker_threads 跑测试。
    pool: 'threads',
    include: ['tests/**/*.test.ts'],
  },
});
