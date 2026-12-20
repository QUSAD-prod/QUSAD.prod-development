import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { page } from './pages.ts';
import { visibleCases } from './caseSettings.ts';

const template = readFileSync(new URL('../projects/index.html', import.meta.url), 'utf8');

for (const lang of ['ru', 'en']) {
  test('project catalogue renders styled, linked cards before application scripts in ' + lang, () => {
    const html = page(template, '/projects/', lang, []);
    const head = html.slice(0, html.indexOf('</head>'));
    assert.match(head, /<style>[^]*?#030305[^]*?#f3f6ff[^]*?<\/style>/);
    for (const name of ['Projects', 'ProjectCard', 'ProjectPage']) {
      assert.ok(head.includes('rel="stylesheet" href="/src/components/' + name + '.scss"'));
    }
    assert.doesNotMatch(html, /initial-copy|id="root"|data-reveal/);
    assert.match(html, /<ul class="projects-grid">/);
    assert.equal(html.match(/<article class="project-card">/g)?.length, visibleCases().length);
    for (const { project } of visibleCases()) {
      assert.ok(html.includes('href="/' + lang + '/projects/' + project.id + '/"'));
    }
  });
}
