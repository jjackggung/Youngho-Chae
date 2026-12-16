/* 한 파일 HTML 만들기: index.html이 읽는 CSS·JS를 모두 안에 넣어 dist/자산관리기.html로 저장한다.
 * 이 파일 하나만 있으면 더블클릭(파일로 열기)이나 메일 첨부로 그대로 쓸 수 있다.
 * 사용: node build.js   (테스트는 require('./build').build({ write: false })로 결과만 받는다) */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const OUT = path.join(ROOT, 'dist', '자산관리기.html');

// <script> 안에서 HTML 해석을 끝내 버리는 글자 묶음을 같은 뜻의 \x3C 표기로 바꾼다(문자열·정규식 모두 안전)
const safeScript = (code) => code.replace(/<\/script/gi, '\\x3C/script').replace(/<!--/g, '\\x3C!--');
const safeStyle = (css) => css.replace(/<\/style/gi, '\\3C/style');

function build(opts) {
  opts = opts || {};
  let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const missing = [];
  const read = (rel) => {
    const f = path.join(ROOT, rel);
    if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f)) { missing.push(rel); return null; }
    return fs.readFileSync(f, 'utf8');
  };
  // 바꿀 내용에 $가 들어 있어도 그대로 들어가도록 함수로 바꾼다
  html = html.replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g, (m, href) => {
    const css = read(href); return css === null ? m : `<style>\n${safeStyle(css)}</style>`;
  });
  html = html.replace(/<script src="(js\/[^"]+)"><\/script>/g, (m, src) => {
    const js = read(src); return js === null ? m : `<script>/* ${src} */\n${safeScript(js)}</script>`;
  });
  if (missing.length) throw new Error('index.html이 읽는 파일이 없습니다: ' + missing.join(', '));
  html = html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n<meta name="generator" content="asset-manager build.js (한 파일 버전)">');
  if (opts.write !== false) {
    fs.mkdirSync(path.dirname(OUT), { recursive: true });
    fs.writeFileSync(OUT, html);
  }
  return html;
}

module.exports = { build, OUT };

if (require.main === module) {
  const html = build();
  console.log(`${path.relative(process.cwd(), OUT)} 만듦 — ${(Buffer.byteLength(html) / 1024).toFixed(0)} KB`);
}
