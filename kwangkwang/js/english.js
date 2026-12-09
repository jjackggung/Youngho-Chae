// 영어 놀이에 쓰는 단어와 문장 (일곱 살 눈높이: 그림으로 뜻을 알 수 있는 쉬운 말만)
// 단어: [영어, 그림, 우리말]. 1단계는 세 글자, 2단계는 네다섯 글자, 3단계는 긴 단어예요.
'use strict';

const English = (() => {
  const W1 = [
    ['cat', '🐱', '고양이'], ['dog', '🐶', '강아지'], ['pig', '🐷', '돼지'], ['fox', '🦊', '여우'], ['hen', '🐔', '암탉'],
    ['ant', '🐜', '개미'], ['bee', '🐝', '벌'], ['cow', '🐮', '소'], ['owl', '🦉', '부엉이'], ['bat', '🦇', '박쥐'],
    ['sun', '☀️', '해'], ['bus', '🚌', '버스'], ['egg', '🥚', '달걀'], ['hat', '🎩', '모자'], ['cup', '🥤', '컵'],
    ['bed', '🛏️', '침대'], ['box', '📦', '상자'], ['car', '🚗', '자동차'], ['key', '🔑', '열쇠'], ['pen', '🖊️', '펜'],
  ];
  const W2 = [
    ['fish', '🐟', '물고기'], ['frog', '🐸', '개구리'], ['duck', '🦆', '오리'], ['bird', '🐦', '새'], ['lion', '🦁', '사자'],
    ['bear', '🐻', '곰'], ['star', '⭐', '별'], ['moon', '🌙', '달'], ['tree', '🌳', '나무'], ['cake', '🎂', '케이크'],
    ['milk', '🥛', '우유'], ['ball', '⚽', '공'], ['book', '📖', '책'], ['ship', '🚢', '배'], ['hand', '✋', '손'],
    ['apple', '🍎', '사과'], ['grape', '🍇', '포도'], ['lemon', '🍋', '레몬'], ['pizza', '🍕', '피자'], ['horse', '🐴', '말'],
    ['mouse', '🐭', '쥐'], ['sheep', '🐑', '양'], ['snake', '🐍', '뱀'], ['shark', '🦈', '상어'], ['whale', '🐳', '고래'],
    ['train', '🚂', '기차'], ['truck', '🚚', '트럭'], ['house', '🏠', '집'], ['clock', '⏰', '시계'], ['robot', '🤖', '로봇'],
  ];
  const W3 = [
    ['banana', '🍌', '바나나'], ['monkey', '🐵', '원숭이'], ['rabbit', '🐰', '토끼'], ['tiger', '🐯', '호랑이'], ['zebra', '🦓', '얼룩말'],
    ['panda', '🐼', '판다'], ['turtle', '🐢', '거북이'], ['penguin', '🐧', '펭귄'], ['dolphin', '🐬', '돌고래'], ['octopus', '🐙', '문어'],
    ['flower', '🌸', '꽃'], ['rainbow', '🌈', '무지개'], ['pencil', '✏️', '연필'], ['orange', '🍊', '오렌지'], ['carrot', '🥕', '당근'],
    ['cookie', '🍪', '쿠키'], ['rocket', '🚀', '로켓'], ['guitar', '🎸', '기타'], ['balloon', '🎈', '풍선'], ['giraffe', '🦒', '기린'],
    ['elephant', '🐘', '코끼리'], ['dinosaur', '🦕', '공룡'], ['umbrella', '☂️', '우산'], ['strawberry', '🍓', '딸기'], ['butterfly', '🦋', '나비'],
    ['airplane', '✈️', '비행기'], ['snowman', '⛄', '눈사람'], ['gorilla', '🦍', '고릴라'],
  ];
  const TIERS = [W1, W2, W3];

  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pickOne = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuf = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const batchim = (w) => { const c = w.charCodeAt(w.length - 1); return c >= 0xAC00 && c <= 0xD7A3 && (c - 0xAC00) % 28 !== 0; };
  const iyeyo = (w) => w + (batchim(w) ? '이에요' : '예요');
  const iga = (w) => w + (batchim(w) ? '이' : '가');
  const eulreul = (w) => w + (batchim(w) ? '을' : '를');
  // 같은 문제가 바로 또 나오지 않게 최근에 낸 것을 기억해요
  const recent = [];
  function fresh(list, keyOf, n) {
    const ok = list.filter((x) => !recent.includes(keyOf(x)));
    const pickFrom = ok.length >= (n || 1) ? ok : list;
    const x = pickOne(pickFrom);
    recent.push(keyOf(x)); if (recent.length > 12) recent.shift();
    return x;
  }

  // ---------- 단어 문제: 그림 → 단어 또는 단어 → 그림 ----------
  function wordQuestion(level, idx) {
    const tier = TIERS[Math.max(0, Math.min(2, level - 1))];
    const w = fresh(tier, (x) => x[0]);
    const nChoices = level === 1 ? 3 : 4;
    const others = shuf(tier.filter((x) => x[0] !== w[0] && x[1] !== w[1])).slice(0, nChoices - 1);
    const opts = shuf([w, ...others]);
    const toWord = idx % 2 === 0; // 짝수 번째는 그림을 보고 단어 고르기
    return { word: w[0], pic: w[1], ko: w[2], toWord, choices: opts.map((o) => ({ en: o[0], pic: o[1], ok: o === w })) };
  }

  // ---------- 숫자 블록에 쓰는 짧은 단어 (블록 한 칸에 들어가는 3~4글자) ----------
  function blockWord(level) {
    const pool = level >= 3 ? W1.concat(W2.filter((x) => x[0].length === 4)) : W1;
    const w = fresh(pool, (x) => x[0]);
    // 1단계는 첫 글자가 서로 다른 단어만 섞어요 (첫 소리로 찾을 수 있게)
    let others = pool.filter((x) => x[0] !== w[0] && x[1] !== w[1] && (level > 1 || x[0][0] !== w[0][0]));
    others = shuf(others);
    const picked = [];
    for (const o of others) { if (picked.length >= 2) break; if (level > 1 || !picked.some((p) => p[0][0] === o[0][0])) picked.push(o); }
    return { word: w[0], pic: w[1], ko: w[2], choices: shuf([w[0], ...picked.map((o) => o[0])]) };
  }

  // ---------- 문장 문제: 문장을 읽고 맞는 그림 고르기 ----------
  // 그림 하나: { e: 그림 글자, n: 개수, size: 'big' | 'small' }
  const ANIMALS = [['cat', '🐱', '고양이'], ['dog', '🐶', '강아지'], ['pig', '🐷', '돼지'], ['cow', '🐮', '소'], ['duck', '🦆', '오리'], ['frog', '🐸', '개구리'], ['fish', '🐟', '물고기'], ['bear', '🐻', '곰'], ['lion', '🦁', '사자'], ['rabbit', '🐰', '토끼']];
  const LIKES = [['apples', '🍎', '사과'], ['bananas', '🍌', '바나나'], ['grapes', '🍇', '포도'], ['cookies', '🍪', '쿠키'], ['carrots', '🥕', '당근'], ['strawberries', '🍓', '딸기']];
  const SEES = [['sun', '☀️', '해'], ['bus', '🚌', '버스'], ['car', '🚗', '자동차'], ['star', '⭐', '별'], ['moon', '🌙', '달'], ['tree', '🌳', '나무'], ['house', '🏠', '집'], ['ball', '⚽', '공']];
  const COLORS = [['red', '❤️', '빨간'], ['blue', '💙', '파란'], ['green', '💚', '초록'], ['yellow', '💛', '노란'], ['purple', '💜', '보라']];
  const NUMS = ['zero', 'one', 'two', 'three', 'four', 'five'];
  const NUMS_KO = ['', '한', '두', '세', '네', '다섯'];
  const COUNTABLE = [['apple', 'apples', '🍎', '사과', '개'], ['ball', 'balls', '⚽', '공', '개'], ['star', 'stars', '⭐', '별', '개'], ['cat', 'cats', '🐱', '고양이', '마리'], ['fish', 'fish', '🐟', '물고기', '마리']];
  const FEEL = [['happy', '😀', '기뻐요'], ['sad', '😢', '슬퍼요'], ['angry', '😠', '화가 나요'], ['sleepy', '😴', '졸려요']];
  const WEATHER = [['sunny', '☀️', '해가 쨍쨍해요'], ['rainy', '🌧️', '비가 와요'], ['snowy', '❄️', '눈이 와요'], ['cloudy', '☁️', '구름이 꼈어요']];
  const CAN = {
    fly: { ko: '날 수 있어요', yes: ['🐦', '🦋', '🐝'], no: ['🐟', '🐢', '🐌', '🐘', '🦒', '🐷'] },
    swim: { ko: '헤엄칠 수 있어요', yes: ['🐟', '🐳', '🐬', '🐙'], no: ['🦒', '🐌', '🦋', '🐝', '🐔'] },
    jump: { ko: '깡충 뛸 수 있어요', yes: ['🐸', '🐰'], no: ['🐌', '🐢', '🐙', '🐘'] },
  };
  const P = (e, n, size) => ({ e, n: n || 1, size: size || '' });
  function sentenceQuestion(level) {
    const pool = level === 1 ? ['itis', 'like', 'see'] : level === 2 ? ['color', 'count', 'feel', 'weather', 'size', 'itis'] : ['can', 'count2', 'colorCount', 'size', 'feel', 'weather'];
    const kind = fresh(pool, (x) => 'k:' + x, 2);
    let q;
    switch (kind) {
      case 'itis': {
        const a = fresh(ANIMALS, (x) => x[0]), o = shuf(ANIMALS.filter((x) => x !== a)).slice(0, 2);
        q = { text: `It is a ${a[0]}.`, ko: iyeyo(a[2]) + '.', ans: P(a[1]), wrong: o.map((x) => P(x[1])) };
        break;
      }
      case 'like': {
        const a = fresh(LIKES, (x) => x[0]), o = shuf(LIKES.filter((x) => x !== a)).slice(0, 2);
        q = { text: `I like ${a[0]}.`, ko: `나는 ${eulreul(a[2])} 좋아해요.`, ans: P(a[1], 2), wrong: o.map((x) => P(x[1], 2)) };
        break;
      }
      case 'see': {
        const a = fresh(SEES, (x) => x[0]), o = shuf(SEES.filter((x) => x !== a)).slice(0, 2);
        q = { text: `I see a ${a[0]}.`, ko: `${iga(a[2])} 보여요.`, ans: P(a[1]), wrong: o.map((x) => P(x[1])) };
        break;
      }
      case 'color': {
        const a = fresh(COLORS, (x) => x[0]), o = shuf(COLORS.filter((x) => x !== a)).slice(0, 3);
        q = { text: `It is a ${a[0]} heart.`, ko: `${a[2]} 하트예요.`, ans: P(a[1]), wrong: o.map((x) => P(x[1])) };
        break;
      }
      case 'count': case 'count2': {
        const it = pickOne(COUNTABLE), n = kind === 'count' ? ri(1, 3) : ri(2, 5);
        const nouns = n === 1 ? it[0] : it[1];
        const alts = shuf([n - 1, n + 1, n + 2, n - 2].filter((v) => v >= 1 && v <= 6 && v !== n)).slice(0, 2);
        q = { text: `I have ${NUMS[n]} ${nouns}.`, ko: `${iga(it[3])} ${NUMS_KO[n]} ${it[4]} 있어요.`, ans: P(it[2], n), wrong: alts.map((v) => P(it[2], v)) };
        break;
      }
      case 'colorCount': {
        const a = pickOne(COLORS), b = pickOne(COLORS.filter((x) => x !== a)), n = ri(2, 4);
        const m = n === 2 ? 3 : n - 1;
        q = { text: `I see ${NUMS[n]} ${a[0]} hearts.`, ko: `${a[2]} 하트가 ${NUMS_KO[n]} 개 보여요.`, ans: P(a[1], n), wrong: [P(b[1], n), P(a[1], m)] };
        break;
      }
      case 'feel': {
        const a = fresh(FEEL, (x) => x[0]), o = shuf(FEEL.filter((x) => x !== a)).slice(0, 2);
        q = { text: `I am ${a[0]}.`, ko: `나는 ${a[2]}.`, ans: P(a[1]), wrong: o.map((x) => P(x[1])) };
        break;
      }
      case 'weather': {
        const a = fresh(WEATHER, (x) => x[0]), o = shuf(WEATHER.filter((x) => x !== a)).slice(0, 2);
        q = { text: `It is ${a[0]}.`, ko: `${a[2]}.`, ans: P(a[1]), wrong: o.map((x) => P(x[1])) };
        break;
      }
      case 'size': {
        const a = pickOne(ANIMALS), other = pickOne(ANIMALS.filter((x) => x !== a)), big = Math.random() < 0.5;
        q = {
          text: level >= 3 ? `The ${a[0]} is ${big ? 'big' : 'small'}.` : `It is a ${big ? 'big' : 'small'} ${a[0]}.`,
          ko: level >= 3 ? `${a[2]}${batchim(a[2]) ? '은' : '는'} ${big ? '커요' : '작아요'}.` : `${big ? '큰' : '작은'} ${iyeyo(a[2])}.`,
          ans: P(a[1], 1, big ? 'big' : 'small'), wrong: [P(a[1], 1, big ? 'small' : 'big'), P(other[1], 1, big ? 'big' : 'small')],
        };
        break;
      }
      default: { // can
        const verb = pickOne(Object.keys(CAN)), d = CAN[verb];
        q = { text: `It can ${verb}.`, ko: `${d.ko}.`, ans: P(pickOne(d.yes)), wrong: shuf(d.no).slice(0, 2).map((e) => P(e)) };
      }
    }
    q.choices = shuf([{ pic: q.ans, ok: true }, ...q.wrong.map((w) => ({ pic: w, ok: false }))]);
    return q;
  }

  // ---------- 순서 놀이: 1단계는 알파벳으로 단어 만들기, 2·3단계는 단어로 문장 만들기 ----------
  const ORDER2 = [
    ['I like cats.', '🐱', '나는 고양이를 좋아해요.'], ['I see dogs.', '🐶🐶', '강아지들이 보여요.'], ['Fish can swim.', '🐟', '물고기는 헤엄칠 수 있어요.'],
    ['Birds can fly.', '🐦', '새는 날 수 있어요.'], ['Frogs can jump.', '🐸', '개구리는 깡충 뛸 수 있어요.'], ['I am happy.', '😀', '나는 기뻐요.'],
    ['I am sleepy.', '😴', '나는 졸려요.'], ['It is big.', '🐘', '커요.'], ['It is red.', '❤️', '빨개요.'], ['I love bananas.', '🍌', '나는 바나나가 정말 좋아요.'],
    ['I love you.', '🥰', '사랑해요.'], ['It is sunny.', '☀️', '해가 쨍쨍해요.'], ['I like milk.', '🥛', '나는 우유를 좋아해요.'],
  ];
  const ORDER3 = [
    ['The cat is big.', '🐱', '고양이는 커요.'], ['I like red apples.', '🍎', '나는 빨간 사과를 좋아해요.'], ['The bird can fly.', '🐦', '새는 날 수 있어요.'],
    ['I see a fish.', '🐟', '물고기가 보여요.'], ['It is a big dog.', '🐕', '큰 강아지예요.'], ['I have two balls.', '⚽⚽', '나는 공이 두 개 있어요.'],
    ['The sun is hot.', '☀️', '해는 뜨거워요.'], ['The monkey eats bananas.', '🐵🍌', '원숭이가 바나나를 먹어요.'], ['I can see the moon.', '🌙', '달이 보여요.'],
    ['The duck can swim.', '🦆', '오리는 헤엄칠 수 있어요.'], ['It is a red car.', '🚗', '빨간 자동차예요.'], ['I have three stars.', '⭐⭐⭐', '나는 별이 세 개 있어요.'],
  ];
  function orderQuestion(level) {
    if (level <= 1) {
      const w = fresh(W1, (x) => x[0]);
      const tokens = w[0].split('');
      return { mode: 'letters', text: w[0], pic: w[1], ko: w[2], tokens, pool: scramble(tokens) };
    }
    const s = fresh(level === 2 ? ORDER2 : ORDER3, (x) => x[0]);
    const tokens = s[0].split(' ');
    return { mode: 'words', text: s[0], pic: s[1], ko: s[2], tokens, pool: scramble(tokens) };
  }
  // 섞었는데 그대로면 다시 섞어요 (같은 글자가 겹쳐도 다른 순서가 되게)
  function scramble(tokens) {
    const key = tokens.join('\u0001');
    for (let k = 0; k < 20; k++) { const s = shuf(tokens); if (s.join('\u0001') !== key) return s; }
    return tokens.slice().reverse();
  }

  // 테스트용: 모든 그림이 서로 다른지, 문장 문제가 늘 정답 하나인지
  function selfCheck() {
    const bad = [];
    const all = [...W1, ...W2, ...W3];
    const seenPic = {}, seenWord = {};
    for (const [w, p] of all) {
      if (seenPic[p]) bad.push(`그림 겹침: ${p} ${seenPic[p]} / ${w}`);
      if (seenWord[w]) bad.push(`단어 겹침: ${w}`);
      seenPic[p] = w; seenWord[w] = true;
    }
    for (let lv = 1; lv <= 3; lv++) {
      for (let i = 0; i < 200; i++) {
        const q = sentenceQuestion(lv);
        if (q.choices.filter((c) => c.ok).length !== 1) bad.push(`정답 수: ${q.text}`);
        const keys = q.choices.map((c) => `${c.pic.e}|${c.pic.n}|${c.pic.size}`);
        if (new Set(keys).size !== keys.length) bad.push(`같은 그림 보기: ${q.text} ${keys.join(',')}`);
        const wq = wordQuestion(lv, i);
        if (wq.choices.filter((c) => c.ok).length !== 1) bad.push(`단어 정답 수: ${wq.word}`);
        const oq = orderQuestion(lv);
        if (oq.pool.join(' ') === oq.tokens.join(' ')) bad.push(`안 섞임: ${oq.text}`);
        const bw = blockWord(lv);
        if (bw.choices.length !== 3 || new Set(bw.choices).size !== 3 || !bw.choices.includes(bw.word)) bad.push(`블록 단어: ${bw.word} ${bw.choices}`);
        if (bw.choices.some((c) => c.length > 4)) bad.push(`블록 단어가 길어요: ${bw.choices}`);
      }
    }
    return [...new Set(bad)];
  }

  return { wordQuestion, sentenceQuestion, orderQuestion, blockWord, selfCheck, iyeyo };
})();
