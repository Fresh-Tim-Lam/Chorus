import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (relative: string) => readFileSync(path.join(process.cwd(), relative), 'utf8');

describe('D-165 Tasks sidebar design gate', () => {
  it('keeps the unreviewed Tasks panel out of the user-facing shell', () => {
    const html = read('src/desktop/renderer/index.html');
    expect(html).not.toContain('data-sidebar-tab="tasks"');
    expect(html).not.toContain('data-task-sidebar-host');
    expect((html.match(/data-activity="/g) ?? []).length).toBe(6);
    const design = read('docs/design/0022-tasks-panel-design-review.md');
    expect(design).not.toContain('approval: approved');
  });

  it('uses only shared API client methods', () => {
    const panel = read('src/desktop/renderer/shell/tasks/task-sidebar.js');
    for (const method of ['getTasks()', 'getRoles()', 'runTask(', 'scheduleTasks(']) expect(panel).toContain(method);
    expect(panel).not.toContain('fetch(');
    const api = read('src/desktop/renderer/api.js');
    expect(api).toContain('getRoles:');
    expect(api).toContain('runTask:');
    expect(api).toContain('scheduleTasks:');
  });

  it('does not mount the unreviewed panel even though shared state accepts the tab', () => {
    expect(read('src/desktop/renderer/shell/state/sidebar/owner.js')).toContain("view?.tab === 'tasks'");
    expect(read('src/desktop/renderer/shell/shell.js')).not.toContain('mountTasksSidebar(');
    expect(read('src/desktop/renderer/shell/README.md')).toContain('tasks/README.md');
  });
});
