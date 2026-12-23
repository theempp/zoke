const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8').replace(/\r\n/g, '\n');
const rules = read('AGENTS.md');
const leads = {
  Command: ['regroup', 'Ketchup', 'Cavecrew'],
  Design: ['zoke-design-system', 'zoke-interactive-preview', '21st.dev'],
  Engineering: ['zoke-engineering', 'Superpowers', 'Foundation'],
  Intelligence: ['zoke-research', 'Last30Days', 'Graphify'],
  Quality: ['zoke-qa', 'Interrogate', 'Foundation'],
};
for (const [crew, [lead, ...requirements]] of Object.entries(leads)) {
  test(crew + ' has a single documented lead, boundaries and proof', () => {
    const rows = rules.split('\n').filter(line => line.startsWith('| ' + crew + ' |'));
    assert.equal(rows.length, 1);
    assert.ok(rows[0].includes('(.agents/skills/' + lead + '/SKILL.md)'));
    const skill = read('.agents/skills/' + lead + '/SKILL.md');
    assert.ok(skill.startsWith('---\nname: ' + lead + '\ndescription: '));
    for (const term of [...requirements, '## ' + crew + ' crew', '**Boundary**', '**Evidence**']) {
      assert.ok(skill.includes(term), lead + ' missing ' + term);
    }
  });
}

test('the development workflow accounts for the full Superpowers catalog', () => {
  const guide = read('docs/Zoke-crews.md');
  for (const name of ['brainstorming','diagnosing-superpowers','dispatching-parallel-agents',
    'executing-plans','finishing-a-development-branch','receiving-code-review',
    'requesting-code-review','subagent-driven-development','systematic-debugging',
    'test-driven-development','using-git-worktrees','using-superpowers',
    'verification-before-completion','writing-plans','writing-skills']) {
    assert.ok(guide.includes(name), name);
  }
  assert.match(rules, /Superpowers is the primary development workflow/);
});

test('eight opt-in specialists and third-party files match their pins', () => {
  const lock = JSON.parse(read('docs/crew-sources.json'));
  const expected = ['accessibility-engineering', 'api-and-interface-design',
    'code-review-and-quality', 'context-engineering', 'grill-me', 'no-ai-slop',
    'performance-optimization', 'source-driven-development'];
  assert.deepEqual(lock.flatMap(s => s.skills).sort(), expected);
  for (const source of lock) {
    assert.match(source.commit, /^[a-f0-9]{40}$/);
    assert.ok(Object.keys(source.files).some(f => f.endsWith('/LICENSE')));
    for (const [file, sha] of Object.entries(source.files)) {
      const bytes = fs.readFileSync(path.join(root, file));
      assert.equal(createHash('sha256').update(bytes).digest('hex'), sha, file);
    }
    for (const name of source.skills) {
      const dir = '.agents/skills/' + name;
      const spec = dir + '/SKILL.md';
      assert.ok(source.files[spec]);
      assert.ok(read(spec).startsWith('---\nname: ' + name + '\ndescription: '));
      assert.match(read(dir + '/agents/openai.yaml'), /^policy:\n  allow_implicit_invocation: false$/m);
      for (const [resource] of read(spec).matchAll(/(?:scripts|references)\/[\w./-]+\.(?:sh|md)/g)) {
        assert.ok(source.files[dir + '/' + resource], resource);
      }
      for (const file of fs.readdirSync(path.join(root, dir), { recursive: true })) {
        const key = dir + '/' + file.replaceAll('\\', '/');
        if (!fs.lstatSync(path.join(root, key)).isDirectory()) assert.ok(source.files[key], key);
      }
    }
  }
});

test('Command requires an explicit Grill Me request', () => {
  assert.match(rules, /explicit.*Grill Me/i);
  assert.match(read('.agents/skills/regroup/SKILL.md'), /grill-me/);
  assert.match(read('.agents/skills/grill-me/SKILL.md'), /disable-model-invocation: true/);
  assert.match(read('.agents/skills/grill-me/agents/openai.yaml'), /allow_implicit_invocation: false/);
});
