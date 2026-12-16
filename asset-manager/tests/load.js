// 테스트용: 브라우저와 같은 순서로 core 스크립트를 읽어 전역 AM을 만든다.
const path = require('path');
const files = ['util', 'rules', 'regions-data', 'regions', 'family', 'tax-gift', 'tax-inherit', 'tax-transfer', 'property', 'tax-holding', 'pension', 'catalog', 'advice', 'timeline', 'sample'];
for (const f of files) {
  try { require(path.join(__dirname, '..', 'js', 'core', f + '.js')); }
  catch (e) { if (e.code !== 'MODULE_NOT_FOUND') throw e; }
}
module.exports = globalThis.AM;
