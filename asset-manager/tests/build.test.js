const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { build, OUT } = require('../build');

const ROOT = path.join(__dirname, '..');

test('한 파일 HTML: 모든 CSS·JS를 안에 넣고 바깥 파일을 읽지 않는다', () => {
  const src = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const html = build({ write: false });
  assert.ok(!/<script src=/.test(html), '외부 스크립트가 남아 있음');
  assert.ok(!/href="css\//.test(html), '외부 CSS가 남아 있음');
  const srcScripts = (src.match(/<script src="js\/[^"]+"><\/script>/g) || []).length;
  const inline = html.match(/<script>\/\* (js\/[^ ]+) \*\/\n([\s\S]*?)<\/script>/g) || [];
  assert.equal(inline.length, srcScripts);
  assert.ok(html.includes('/* js/core/pension.js */') && html.includes('/* js/app/views-pension.js */'));
  // 넣은 스크립트가 모두 문법상 올바른지(실행하지 않고 컴파일만)
  for (const block of inline) {
    const [, name, code] = /<script>\/\* (js\/[^ ]+) \*\/\n([\s\S]*?)<\/script>/.exec(block);
    assert.doesNotThrow(() => new vm.Script(code, { filename: name }), name);
  }
});

test('dist/자산관리기.html은 지금 소스로 만든 결과와 같다(node build.js로 갱신)', () => {
  assert.ok(fs.existsSync(OUT), 'dist 파일이 없습니다 — node build.js를 실행하세요');
  assert.equal(fs.readFileSync(OUT, 'utf8'), build({ write: false }), 'dist 파일이 오래됐습니다 — node build.js를 실행하세요');
});
