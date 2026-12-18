# 쾅쾅 뭉치 지도 만들기 도구. 사용법: python3 tools/make_levels.py > js/maps.js  (지도 미리보기: python3 tools/make_levels.py show [이름])
# 10단계: 사막, 바닷가, 바나나 마을, 얼음 동굴, 화산, 곰 동굴, 오싹 숲, 노래 동굴, 거미 동굴, 티라노 대왕의 성
import json
import random
import sys

SOLID = 'dgsRbcx#wM%oCYq'


class M:
    def __init__(s, w, h, fill='d'):
        s.w, s.h = w, h
        s.g = [[fill] * w for _ in range(h)]
        s.signs = {}
        s.quizzes = {}
        s.numpuz = {}
        s.ladders = []

    def inb(s, x, y):
        return 0 <= x < s.w and 0 <= y < s.h

    def put(s, x, y, c):
        if s.inb(x, y):
            s.g[y][x] = c

    def get(s, x, y):
        return s.g[y][x] if s.inb(x, y) else '#'

    def rect(s, x0, y0, x1, y1, c):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                s.put(x, y, c)

    def ell(s, cx, cy, rx, ry, c, only=None):
        for y in range(cy - ry, cy + ry + 1):
            for x in range(cx - rx, cx + rx + 1):
                if ((x - cx) / (rx + 0.5)) ** 2 + ((y - cy) / (ry + 0.5)) ** 2 <= 1:
                    if only is None or s.get(x, y) in only:
                        s.put(x, y, c)

    def sprinkle(s, x0, y0, x1, y1, c, p, only, rng):
        for y in range(y0, y1 + 1):
            for x in range(x0, x1 + 1):
                if s.get(x, y) in only and rng.random() < p:
                    s.put(x, y, c)

    def room(s, x0, y0, x1, y1, rng, rough=2):
        s.rect(x0, y0, x1, y1, '.')
        if rough:
            h = 0
            for x in range(x0, x1 + 1):
                h = max(0, min(rough, h + rng.choice([-1, 0, 0, 1])))
                for j in range(1, h + 1):
                    s.put(x, y0 - j, '.')

    def sign(s, x, y, text):
        s.put(x, y, 'T')
        s.signs[f'{x},{y}'] = text

    def resign(s, x, y, text):
        # 이미 있는 표지판의 글만 바꿔요
        assert s.get(x, y) == 'T' and f'{x},{y}' in s.signs, ('no sign here', x, y, s.get(x, y))
        s.signs[f'{x},{y}'] = text

    def place(s, x, y, c, ok='.'):
        # 정해 둔 글자 위에만 놓아요 (실수로 벽이나 다른 물건을 지우지 않게)
        assert s.get(x, y) in ok, ('place blocked', c, x, y, s.get(x, y))
        s.put(x, y, c)

    def swap_all(s, a, b):
        for row in s.g:
            for i, c in enumerate(row):
                if c == a:
                    row[i] = b

    def ladder(s, x, y0, y1):
        # 사다리는 맨 마지막에 놓아요 (나중에 판 방이 사다리를 지우지 않게)
        s.ladders.append((x, y0, y1))

    def finish(s):
        for (x, y0, y1) in s.ladders:
            for y in range(y0, y1 + 1):
                s.put(x, y, 'H')

    def quiz(s, x, y, game, kb=0):
        # 2칸 x 2칸 물음표 바위. 왼쪽 위가 q, 나머지는 %
        s.rect(x, y, x + 1, y + 1, '%')
        s.put(x, y, 'q')
        s.quizzes[f'{x},{y}'] = {'game': game, 'md': kb}

    def quiz_floor(s, x, y, game, kb=0, ok='.B'):
        # 바닥 위에 바로 놓이는 물음표 바위 (위는 비어 있고 아래는 단단해야 해요)
        for dx in (0, 1):
            for dy in (0, 1):
                assert s.get(x + dx, y + dy) in ok, ('quiz cell busy', game, x, y, (x + dx, y + dy), s.get(x + dx, y + dy))
            assert s.get(x + dx, y - 1) in '.B', ('quiz no headroom', game, x, y, s.get(x + dx, y - 1))
            assert s.get(x + dx, y + 2) in SOLID, ('quiz no floor', game, x, y, s.get(x + dx, y + 2))
        s.quiz(x, y, game, kb)

    def numpuz_at(s, kind, x, y, carve=False):
        # 숫자 블록 퍼즐: 숫자 블록 3개 (x, x+2, x+4) + 금빛 우리 2칸 x 2칸 (x+6..x+7, y-1..y).
        # 블록 위 3줄은 문제판 자리라서 비어 있어야 해요. carve=True 면 그 자리를 파서 만들어요.
        if carve:
            s.rect(x, y - 3, x + 7, y, '.')
        for dx in range(8):
            for j in range(4):
                c = s.get(x + dx, y - j)
                assert c == '.', ('numpuz not free', kind, x, y, (x + dx, y - j), c)
            f = s.get(x + dx, y + 1)
            assert f in 'dgsRM#cb=', ('numpuz no floor', kind, x, y, (x + dx, y + 1), f)
        for dx in (0, 2, 4):
            s.put(x + dx, y, 'o')
        s.rect(x + 6, y - 1, x + 7, y, 'C')
        s.numpuz[f'{x},{y}'] = {'kind': kind, 'blocks': [[x, y], [x + 2, y], [x + 4, y]], 'cage': [x + 6, y - 1, x + 7, y]}

    def icicles(s, rng, x0, x1, y0, y1, gap=4, avoid=()):
        # 천장 아래 빈칸에 고드름(I)을 달아요. 아래로 3칸 이상 비어 있고, 9칸 안에 바닥이 있어야 해요.
        cands = []
        for x in range(x0, x1 + 1):
            if any(abs(x - ax) <= 3 for ax in avoid):
                continue
            for y in range(y0, y1 + 1):
                if s.get(x, y) != '.' or s.get(x, y - 1) not in 'dsRc#b':
                    continue
                free = 0
                while free < 12 and s.get(x, y + free) == '.':
                    free += 1
                if 3 <= free <= 9 and s.get(x, y + free) in SOLID + '=':
                    cands.append((x, y))
        chosen = []
        for (x, y) in cands:
            if any(abs(x - cx) < gap and abs(y - cy) < 7 for (cx, cy) in chosen):
                continue
            if rng.random() < 0.75:
                chosen.append((x, y))
                s.put(x, y, 'I')
        return len(chosen)

    def check(s, name):
        for k in list(s.signs):
            x, y = map(int, k.split(','))
            assert s.get(x, y) == 'T', (name, 'sign overwritten', k)
        for k in list(s.quizzes):
            x, y = map(int, k.split(','))
            assert s.get(x, y) == 'q', (name, 'quiz overwritten', k)
        for k, v in s.numpuz.items():
            for (x, y) in v['blocks']:
                assert s.get(x, y) == 'o', (name, 'number block overwritten', k)
            x0, y0, x1, y1 = v['cage']
            for y in range(y0, y1 + 1):
                for x in range(x0, x1 + 1):
                    assert s.get(x, y) == 'C', (name, 'cage overwritten', k)
        ids = []
        for y in range(s.h):
            for x in range(s.w):
                c = s.g[y][x]
                if c in '123456':
                    ids.append(int(c))
                    if s.get(x - 1, y) in '#MZ':
                        print('  WARNING', name, 'medal next to unbreakable', c, file=sys.stderr)
        ids += [q['md'] for q in s.quizzes.values() if q['md']]
        return sorted(ids)

    def count(s, c):
        return sum(row.count(c) for row in s.g)

    def rows(s):
        return [''.join(r) for r in s.g]


# ===================== 예전 지도 바탕 (5층까지 쓰던 지도들) =====================
def base_jungle():
    rng = random.Random(11)
    W, H = 84, 34
    m = M(W, H, '.')
    m.rect(0, 12, 12, H - 1, 'd'); m.rect(0, 12, 12, 12, 'g')
    m.rect(13, 10, W - 1, H - 1, 'd'); m.rect(13, 10, W - 1, 10, 'g')
    for _ in range(26):
        cx = rng.randint(2, W - 3); cy = rng.randint(15, H - 2)
        m.ell(cx, cy, rng.randint(1, 3), rng.randint(1, 2), 's', only='d')
    for x in range(W):
        for y in range(H - 3, H):
            if rng.random() < 0.7:
                m.put(x, y, 's')
    m.sprinkle(0, 12, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 20, W - 1, H - 1, 'c', 0.012, 'ds', rng)

    m.put(2, 11, 'P')
    m.sign(4, 11, '{call}, 안녕! 나는 뭉치야. {move} 눌러서 오른쪽으로 가 보자!')
    for x in range(6, 11):
        m.put(x, 11, 'B')
    for (x, y) in [(7, 8), (8, 7), (9, 7), (10, 8)]:
        m.put(x, y, 'B')
    m.sign(11, 11, '{jump} 누르면 점프! 계단 위로 폴짝!')
    for (x, y) in [(14, 8), (15, 7), (16, 7), (17, 8)]:
        m.put(x, y, 'B')
    m.rect(20, 5, 22, 9, 'd'); m.rect(20, 5, 22, 5, 'g'); m.put(21, 7, 'b')
    m.sign(18, 9, '{punch} 누르면 펀치! 흙벽을 쾅쾅 부숴 봐!')
    m.rect(24, 9, 27, 9, 'b'); m.rect(25, 8, 26, 8, 'b')
    m.sign(23, 9, '바나나 블록을 부수면 바나나가 와르르! 냠냠!')
    # 물음표 바위 (더하기) → 왕바나나 4
    m.quiz(28, 8, 'add', 4)
    # 땅파기 → 동굴 속 왕바나나 1
    m.rect(29, 14, 39, 17, 's')
    m.rect(31, 11, 37, 13, 'd')
    m.rect(30, 14, 38, 16, '.')
    m.put(34, 15, '1')
    for x in (31, 32, 33, 35):
        m.put(x, 16, 'B')
    m.put(36, 16, 'w')
    m.ladder(38, 10, 16)
    m.sign(31, 9, '{down} 누른 채로 {punch}! 땅을 파고 내려가요. 바로 아래에 왕바나나가 있어!')
    m.sign(37, 16, '사다리에서 {up} 누르면 올라가요!')
    m.sign(30, 16, '{clap} 누르면 짝짝! 숨은 왕바나나가 있는 쪽을 알려 줘요.')
    m.put(39, 9, 'F')
    m.sign(41, 9, '두더지 졸병이다! 펀치하거나 위에서 꾹 밟아요!')
    m.put(42, 9, 'e'); m.put(43, 9, 'e')
    # 절벽 위 왕바나나 2 (사다리 + 벽타기)
    m.rect(46, 4, 51, 9, 'd'); m.rect(46, 4, 51, 4, 'g')
    m.put(48, 6, 'b'); m.put(50, 8, 'b')
    m.ladder(45, 4, 9)
    m.sign(44, 9, '절벽 위에 왕바나나가 반짝! 사다리나 벽을 타고 올라가 봐!')
    m.put(49, 2, '2')
    for x in (48, 50, 51):
        m.put(x, 3, 'B')
    m.sign(47, 3, '높이 점프! 공중에서 {down} 누른 채로 {punch} 하면 쿵 내려찍기!')
    m.rect(53, 12, 55, 12, 'b')
    # 바위 속 왕바나나 3
    m.rect(58, 7, 60, 9, 'R'); m.put(59, 8, '3')
    m.sign(56, 9, '단단한 바위! 여러 번 쾅쾅 쳐 봐. 안에 뭔가 반짝여!')
    m.quiz(53, 8, 'word')
    m.rect(63, 7, 69, 9, 's')
    for (x, y) in [(63, 8), (63, 9), (64, 8), (66, 9), (68, 8)]:
        m.put(x, y, 'x')
    m.sign(61, 9, '빨간 폭탄 블록을 치면... 펑!')
    # 구멍 + 문 방
    m.rect(72, 10, 75, 21, '.')
    m.rect(62, 22, 82, 27, '.')
    m.rect(61, 28, 83, 28, 's')
    m.rect(72, 14, 73, 14, '=')
    m.ladder(75, 10, 27)
    for y in (11, 12, 13):
        m.put(74, y, 'B')
    for y in (15, 16, 17):
        m.put(73, y, 'B')
    for y in (19, 20, 21):
        m.put(74, y, 'B')
    m.sign(70, 9, '이 구멍 아래에 다음 층으로 가는 문이 있어요! 사다리로 내려가요.')
    m.put(78, 25, 'D')
    m.put(65, 27, 'F')
    m.put(70, 27, 'e')
    m.sign(72, 27, '문 둘레의 금색 블록과 반짝이는 쇠 블록은 절대 안 부서져요!')
    for x in (67, 68, 69, 76, 77):
        m.put(x, 27, 'B')
    # 오른쪽 언덕: 숫자 세기 퍼즐
    m.numpuz_at('count', 76, 9)
    caves = [(12, 19, 3, 2), (24, 25, 4, 2), (43, 19, 3, 2), (58, 22, 3, 1), (36, 29, 5, 1), (9, 25, 2, 2)]
    for (cx, cy, rx, ry) in caves:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(10, 20), (11, 20), (13, 20), (14, 20), (22, 26), (23, 26), (25, 26), (26, 26),
                   (41, 20), (42, 20), (44, 20), (32, 29), (33, 29), (34, 29), (38, 29), (39, 29), (40, 29)]:
        m.put(x, y, 'B')
    m.put(12, 20, 'e'); m.put(24, 26, 'e'); m.put(58, 22, 'v'); m.put(36, 29, 'h')
    # 깊은 곳 보물 (수정) + 올라오는 사다리
    m.ell(5, 29, 2, 2, 's')
    for (x, y) in [(3, 28), (7, 30), (5, 27), (7, 28), (5, 29), (4, 29)]:
        m.put(x, y, 'c')
    m.ladder(1, 12, 29)
    m.rect(2, 29, 3, 30, '.')
    # 단단한 바위 방 왕바나나 5
    m.rect(47, 23, 53, 27, 'R'); m.rect(48, 24, 52, 26, '.')
    m.put(50, 25, '5')
    for x in (48, 49, 51, 52):
        m.put(x, 26, 'B')
    m.put(46, 25, 'x'); m.put(46, 26, 'x')
    return m


def base_mushroom():
    rng = random.Random(55)
    W, H = 88, 36
    m = M(W, H, 'd')
    for _ in range(30):
        m.ell(rng.randint(2, W - 3), rng.randint(18, H - 2), rng.randint(1, 3), rng.randint(1, 2), 's')
    for _ in range(12):
        m.ell(rng.randint(2, W - 3), rng.randint(24, H - 2), rng.randint(1, 2), rng.randint(1, 2), 'R')
    m.sprinkle(0, 17, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 17, W - 1, H - 1, 'c', 0.015, 'ds', rng)
    # 커다란 버섯 숲 동굴
    m.room(1, 2, 86, 15, rng, 2)
    m.rect(0, 16, W - 1, 16, 'g')
    m.put(3, 15, 'P')
    m.sign(5, 15, '새로운 힘! {grab} 누르면 블록을 번쩍! 한 번 더 누르면 휙 던지기!')
    m.put(8, 15, 'd'); m.put(9, 15, 'b'); m.put(9, 14, 'b')
    # 통통 버섯 → 왕바나나 1
    m.sign(11, 15, '{call}, 통통 버섯을 밟으면 높이 뛰어올라요!')
    m.put(13, 15, 'u')
    m.rect(14, 8, 18, 8, '=')
    m.put(16, 6, '1')
    for x in (14, 15, 17, 18):
        m.put(x, 7, 'B')
    m.rect(20, 11, 23, 11, '=')
    for x in (20, 21, 22, 23):
        m.put(x, 10, 'B')
    m.sign(24, 15, '달팽이는 느릿느릿. 펀치로 톡!')
    m.put(26, 15, 'a')
    # 버섯 집 → 왕바나나 2
    m.rect(30, 11, 35, 15, 's')
    m.rect(31, 13, 34, 15, '.')
    m.put(33, 14, '2'); m.put(31, 15, 'B'); m.put(34, 15, 'B')
    m.rect(29, 10, 36, 10, '=')
    m.sign(28, 15, '버섯 집 안에 왕바나나가 숨어 있대!')
    m.put(38, 15, 'F')
    # 통통 버섯 두 번 → 높은 곳 왕바나나 5
    m.put(41, 15, 'u')
    m.rect(43, 8, 47, 8, '=')
    m.put(47, 7, 'u')
    m.rect(50, 4, 54, 4, '=')
    m.put(52, 3, '5')
    for x in (43, 44, 45):
        m.put(x, 7, 'B')
    m.put(44, 15, 'a'); m.put(48, 15, 'e')
    # 물음표 바위 (미로) → 왕바나나 3
    m.sign(54, 15, '물음표 바위! 펀치하면 미로 놀이가 나와요. 길을 찾으면 왕바나나!')
    m.quiz(56, 14, 'maze', 3)
    for x in (59, 60, 61):
        m.put(x, 15, 'B')
    m.put(58, 6, 'v'); m.put(70, 5, 'v'); m.put(30, 4, 'v')
    # 덩굴 사다리로 문 방까지
    m.sign(64, 15, '덩굴 사다리를 타고 내려가요. {down} 누르면 내려가요!')
    m.ladder(66, 16, 33)
    m.put(72, 15, 'e'); m.put(78, 15, 'u')
    m.rect(79, 9, 83, 9, '=')
    for x in (79, 80, 81, 82, 83):
        m.put(x, 8, 'B')
    m.put(81, 7, 'Q')
    m.room(58, 29, 86, 33, rng, 1)
    m.rect(58, 34, 86, 34, 's')
    m.put(80, 31, 'D')
    m.put(69, 33, 'F')
    m.put(74, 33, 'a')
    for x in (62, 63, 64, 76, 77):
        m.put(x, 33, 'B')
    # 아래쪽 동굴들
    for (cx, cy, rx, ry) in [(10, 22, 4, 2), (25, 27, 5, 2), (44, 22, 3, 1), (36, 31, 4, 1), (52, 26, 3, 2)]:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(8, 23), (9, 23), (11, 23), (12, 23), (22, 28), (23, 28), (27, 28), (28, 28), (43, 22), (45, 22),
                   (34, 31), (35, 31), (37, 31), (38, 31), (51, 27), (53, 27)]:
        m.put(x, y, 'B')
    m.put(10, 23, 'a'); m.put(25, 28, 'e'); m.put(52, 27, 'h')
    m.ladder(6, 16, 28)
    m.rect(7, 27, 8, 28, '.')
    # 뿌리 속 숨은 왕바나나 4
    m.ell(40, 30, 2, 2, 'R')
    m.put(40, 30, '4')
    # 숫자 블록 퍼즐
    m.numpuz_at('add', 14, 15)
    m.numpuz_at('word', 79, 15)
    return m


def base_sand():
    rng = random.Random(22)
    W, H = 90, 40
    m = M(W, H, 'd')
    for y in range(H):
        if y % 7 in (3, 4):
            for x in range(W):
                if rng.random() < 0.8:
                    m.put(x, y, 's')
    for _ in range(14):
        m.ell(rng.randint(2, W - 3), rng.randint(27, H - 2), rng.randint(1, 3), rng.randint(1, 2), 'R')
    m.sprinkle(0, 0, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 10, W - 1, H - 1, 'c', 0.012, 'ds', rng)
    m.sprinkle(0, 12, W - 1, H - 1, 'x', 0.006, 'd', rng)

    m.room(1, 2, 14, 8, rng, 1)
    m.rect(0, 9, 15, 9, 's')
    m.put(3, 8, 'P')
    m.sign(5, 8, '새로운 힘! 공중에서 {jump} 한 번 더 누르면 두 번 점프!')
    m.put(8, 8, 'd'); m.put(9, 8, 'b'); m.put(9, 7, 'b')
    m.quiz(11, 7, 'word', 5)
    m.put(14, 8, 'w')
    for x in (6, 7, 8):
        m.put(x, 5, 'B')
    m.rect(15, 6, 22, 8, '.')
    m.sign(16, 8, '모래 게는 단단해서 두 번 쳐야 해요!')
    m.put(19, 8, 'k')
    for x in (17, 18, 20, 21):
        m.put(x, 7, 'B')
    m.room(23, 3, 45, 14, rng, 2)
    m.rect(23, 15, 45, 15, 's')
    rows = [(14, 28, 38), (13, 29, 37), (12, 30, 36), (11, 31, 35), (10, 32, 34), (9, 33, 33)]
    for (y, a, b) in rows:
        m.rect(a, y, b, y, 's')
    m.rect(32, 12, 34, 13, '.')
    m.put(33, 13, '1')
    for (x, y) in [(30, 13), (36, 13), (33, 10)]:
        m.put(x, y, 'b')
    for (x, y) in [(31, 12), (35, 12)]:
        m.put(x, y, 'c')
    m.rect(41, 5, 43, 14, 's'); m.put(42, 9, 'b'); m.put(41, 12, 'b')
    m.put(42, 4, '2')
    m.put(24, 14, 'F')
    m.sign(26, 14, '모래 피라미드 안에 왕바나나가 숨어 있대!')
    m.sign(39, 14, '박쥐는 펀치로 혼내 줘요!')
    m.put(30, 5, 'v'); m.put(38, 4, 'v'); m.put(44, 6, 'v')
    for (x, y) in [(25, 10), (26, 9), (27, 9), (28, 10), (38, 9), (39, 10), (40, 11)]:
        m.put(x, y, 'B')
    for i in range(8):
        m.rect(44 + i, 13 + i, 46 + i, 15 + i, '.')
    for i in range(8):
        m.put(44 + i, 16 + i, 'M')
    m.room(47, 20, 70, 27, rng, 2)
    m.rect(46, 28, 71, 28, 's')
    m.rect(58, 21, 66, 27, 's')
    m.rect(60, 23, 64, 26, '.')
    m.put(62, 25, '3')
    for (x, y) in [(58, 26), (59, 24), (60, 22), (62, 21), (64, 21), (66, 22)]:
        m.put(x, y, 'x')
    for x in (60, 61, 63, 64):
        m.put(x, 26, 'B')
    m.rect(42, 25, 46, 28, '#')
    m.rect(43, 26, 45, 27, '.')
    m.put(46, 26, 'Y'); m.put(46, 27, 'Y')
    m.put(44, 26, '4'); m.put(43, 27, 'B'); m.put(45, 27, 'B')
    m.sign(48, 27, '금 간 유리는 블록을 던져야만 깨져요! {grab} 두 번!')
    m.put(50, 27, 'F')
    m.sign(53, 27, '폭탄 블록이 줄줄이! 하나만 쳐도 펑펑펑!')
    m.put(55, 27, 'e'); m.put(68, 27, 'e')
    m.rect(67, 28, 69, 32, '.')
    m.ladder(69, 28, 37)
    m.room(66, 33, 88, 37, rng, 1)
    m.rect(66, 38, 88, 38, 's')
    m.put(84, 35, 'D')
    m.put(71, 37, 'F')
    m.sign(81, 37, '왕바나나 3개를 모으면 이 문이 열려요!')
    m.ell(6, 35, 3, 2, 'R')
    m.ell(6, 35, 1, 1, 'c')
    pockets = [(10, 20, 3, 2), (20, 28, 4, 2), (32, 22, 3, 1), (79, 9, 5, 3), (84, 22, 3, 2), (30, 34, 4, 2), (55, 34, 4, 2)]
    for (cx, cy, rx, ry) in pockets:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(9, 21), (10, 21), (11, 21), (18, 29), (19, 29), (21, 29), (22, 29), (31, 22), (32, 22), (33, 22),
                   (76, 11), (77, 11), (78, 11), (80, 11), (81, 11), (82, 11), (83, 22), (85, 22), (28, 35), (29, 35), (31, 35), (32, 35),
                   (53, 35), (54, 35), (56, 35), (57, 35)]:
        m.put(x, y, 'B')
    m.put(79, 11, 'Q'); m.put(84, 23, 'h')
    m.put(79, 7, 'v'); m.put(81, 8, 'v'); m.put(20, 29, 'k'); m.put(55, 35, 'e'); m.put(30, 35, 'k')
    # 숫자 블록 퍼즐
    m.numpuz_at('sub', 15, 14, carve=True)
    m.numpuz_at('add', 72, 37)
    return m


def base_dino():
    rng = random.Random(66)
    W, H = 90, 38
    m = M(W, H, 'd')
    for y in range(H):
        if y % 7 in (5, 6):
            for x in range(W):
                if rng.random() < 0.8:
                    m.put(x, y, 's')
    for _ in range(14):
        m.ell(rng.randint(2, W - 3), rng.randint(10, H - 2), rng.randint(1, 2), rng.randint(1, 2), 'R')
    m.sprinkle(0, 0, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 0, W - 1, H - 1, 'c', 0.02, 'ds', rng)
    m.sprinkle(0, 10, W - 1, H - 1, 'x', 0.005, 'd', rng)
    # 출발 방: 슈퍼 연습용 바나나 잔뜩
    m.room(1, 2, 16, 8, rng, 1)
    m.rect(0, 9, 17, 9, 's')
    m.put(3, 8, 'P')
    m.sign(5, 8, '새로운 힘! 바나나를 모으면 별이 차올라요. 가득 차면 {super} 눌러서 슈퍼 뭉치로 변신!')
    for x in range(7, 16):
        m.put(x, 8, 'B')
    for x in range(7, 15):
        m.put(x, 5, 'B')
    for x in range(9, 13):
        m.put(x, 3, 'B')
    m.rect(14, 6, 16, 7, 'b')
    m.ladder(13, 9, 32)
    m.rect(17, 6, 22, 8, '.')
    m.sign(18, 8, '아기 랩터는 빨라요! 펀치나 밟기로 혼내 줘요.')
    # 공룡 화석 동굴
    m.room(23, 3, 50, 14, rng, 2)
    m.rect(23, 15, 50, 15, 's')
    m.put(24, 14, 'F')
    # 목 긴 공룡 뼈대 (화석 블록)
    for (y, a, b) in [(10, 31, 38), (11, 30, 39), (12, 30, 40), (13, 31, 38)]:
        m.rect(a, y, b, y, 'c')
    m.rect(40, 12, 44, 12, 'c'); m.rect(43, 13, 46, 13, 'c')
    m.put(32, 14, 'c'); m.put(37, 14, 'c')
    for (x, y) in [(30, 9), (29, 8), (28, 7), (27, 6), (26, 5)]:
        m.put(x, y, 'c')
    m.rect(23, 4, 26, 5, 'c')
    m.put(25, 5, '1')
    m.sign(28, 14, '공룡 화석 머리 속에 왕바나나가 숨어 있대!')
    m.put(34, 14, 'r'); m.put(44, 14, 'r')
    for (x, y) in [(33, 8), (34, 8), (35, 8), (36, 8), (42, 10), (43, 10), (45, 11)]:
        m.put(x, y, 'B')
    # 천장 화석 속 숨은 왕바나나 4
    m.ell(47, 3, 1, 1, 'c')
    m.put(46, 3, 'c'); m.put(47, 3, '4')
    # 계단 (쇠 블록) 아래로
    for i in range(7):
        m.rect(49 + i, 13 + i, 51 + i, 15 + i, '.')
    for i in range(7):
        m.put(49 + i, 16 + i, 'M')
    m.room(54, 20, 80, 28, rng, 2)
    m.rect(53, 29, 81, 29, 's')
    m.put(56, 28, 'F')
    m.sign(58, 28, '물음표 바위! 같은 그림 짝을 찾으면 왕바나나!')
    m.quiz(60, 27, 'memory', 3)
    # 호박 방 (폭탄 줄) 왕바나나 2
    m.rect(66, 21, 74, 28, 's')
    m.rect(68, 24, 72, 27, '.')
    m.put(70, 26, '2')
    for (x, y) in [(66, 27), (67, 25), (68, 23), (70, 22), (72, 22), (74, 23)]:
        m.put(x, y, 'x')
    for x in (68, 69, 71, 72):
        m.put(x, 27, 'B')
    m.sign(64, 28, '폭탄 블록을 치면 펑펑펑! 호박 방이 열려요.')
    m.put(77, 28, 'r'); m.put(62, 24, 'v'); m.put(78, 23, 'v')
    # 문 방
    m.ladder(78, 29, 35)
    m.room(60, 31, 88, 35, rng, 1)
    m.rect(60, 36, 88, 36, 's')
    m.put(84, 33, 'D')
    m.put(63, 35, 'F')
    for x in (74, 75, 76):
        m.put(x, 35, 'B')
    # 깊은 동굴: 물음표 바위 (빼기) 왕바나나 5
    m.room(4, 28, 16, 32, rng, 1)
    m.rect(4, 33, 16, 33, 's')
    m.quiz(7, 31, 'sentence', 5)
    for x in (10, 11, 12):
        m.put(x, 32, 'B')
    m.put(15, 32, 'h')
    for (cx, cy, rx, ry) in [(30, 22, 4, 2), (42, 27, 3, 2), (24, 33, 3, 1), (86, 15, 2, 3), (40, 34, 4, 1)]:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(28, 23), (29, 23), (31, 23), (32, 23), (41, 28), (43, 28), (23, 33), (25, 33), (86, 17), (38, 34), (39, 34), (41, 34), (42, 34)]:
        m.put(x, y, 'B')
    m.put(30, 23, 'r'); m.put(86, 16, 'Q'); m.put(40, 34, 'k')
    # 숫자 블록 퍼즐
    m.numpuz_at('next', 65, 35)
    return m


def base_ice():
    rng = random.Random(33)
    W, H = 90, 40
    m = M(W, H, 'd')
    for _ in range(40):
        m.ell(rng.randint(2, W - 3), rng.randint(2, H - 2), rng.randint(1, 4), rng.randint(1, 2), 's')
    for _ in range(12):
        m.ell(rng.randint(2, W - 3), rng.randint(24, H - 2), rng.randint(1, 3), rng.randint(1, 2), 'R')
    m.sprinkle(0, 0, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 0, W - 1, H - 1, 'c', 0.014, 'ds', rng)

    m.room(1, 2, 18, 9, rng, 1)
    m.rect(0, 10, 19, 10, 's')
    m.put(3, 9, 'P')
    m.sign(5, 9, '새로운 힘! 바나나 자석! 멀리 있는 바나나도 쏙쏙 끌려와요.')
    for x in range(7, 18):
        m.put(x, 9, 'B')
    for x in range(8, 17):
        m.put(x, 6, 'B')
    for x in range(10, 15):
        m.put(x, 4, 'B')
    m.rect(15, 7, 17, 8, 'b')
    m.rect(19, 7, 24, 9, '.')
    m.room(25, 4, 44, 14, rng, 2)
    m.rect(24, 15, 45, 15, 's')
    m.sign(26, 14, '얼음 바닥은 미끌미끌! 천천히 걸어요.')
    m.ell(35, 12, 3, 2, 'c')
    m.rect(32, 14, 38, 14, 'c')
    m.put(34, 12, 'c'); m.put(35, 12, '1')
    m.rect(29, 9, 31, 9, '='); m.rect(39, 8, 41, 8, '=')
    m.put(30, 8, 'n'); m.put(40, 7, 'n')
    m.sign(30, 14, '눈뭉치 두더지가 눈덩이를 던져요. 펀치로 막아요!')
    m.put(27, 14, 'F')
    for (x, y) in [(29, 12), (30, 11), (31, 11), (39, 11), (40, 11), (41, 12)]:
        m.put(x, y, 'B')
    m.rect(46, 3, 49, 15, 's')
    m.rect(45, 15, 50, 15, 's')
    m.room(45, 1, 52, 2, rng, 0)
    m.put(48, 1, '3')
    m.put(46, 2, 'B'); m.put(47, 2, 'B'); m.put(49, 2, 'B')
    m.room(50, 6, 58, 14, rng, 1)
    m.rect(50, 15, 58, 15, 's')
    m.ladder(50, 3, 14)
    m.put(54, 10, 'v')
    m.sign(52, 14, '얼음 탑 꼭대기에 왕바나나! 사다리로 올라가요.')
    m.quiz(55, 13, 'diff', 5)
    m.rect(55, 15, 57, 18, '.')
    m.ladder(57, 15, 25)
    m.room(36, 19, 72, 25, rng, 2)
    m.rect(36, 26, 72, 26, 's')
    m.rect(44, 19, 49, 25, 'R')
    m.put(46, 22, 'R'); m.put(47, 22, '2')
    m.sign(51, 25, '파란 바위는 엄청 단단해요. 슈퍼 뭉치면 한 방에 쾅!')
    m.put(53, 25, 'F')
    m.put(60, 25, 'e'); m.put(66, 25, 'e'); m.put(64, 21, 'v')
    for (x, y) in [(55, 25), (56, 25), (62, 22), (63, 22)]:
        m.put(x, y, 'B')
    m.rect(60, 27, 68, 30, '.')
    m.rect(60, 30, 68, 30, '^')
    m.rect(59, 31, 69, 31, 's')
    m.put(64, 28, '4')
    m.rect(62, 26, 63, 26, '='); m.rect(65, 26, 66, 26, '=')
    m.sign(58, 25, '뾰족 고드름은 아야! 조심조심!')
    m.rect(70, 26, 72, 32, '.')
    m.ladder(72, 26, 37)
    m.room(70, 33, 88, 37, rng, 1)
    m.rect(70, 38, 88, 38, 's')
    m.put(85, 35, 'D')
    m.put(74, 37, 'F')
    m.put(83, 37, 'B')
    m.ell(85, 3, 2, 1, 'c')
    pockets = [(10, 18, 4, 2), (24, 30, 4, 2), (12, 33, 3, 2), (80, 14, 4, 2), (78, 24, 3, 2), (40, 34, 4, 2), (30, 22, 3, 1)]
    for (cx, cy, rx, ry) in pockets:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(8, 19), (9, 19), (11, 19), (12, 19), (22, 31), (23, 31), (25, 31), (26, 31), (11, 34), (13, 34),
                   (78, 15), (79, 15), (81, 15), (82, 15), (77, 25), (79, 25), (38, 35), (39, 35), (41, 35), (42, 35),
                   (29, 22), (31, 22)]:
        m.put(x, y, 'B')
    m.put(10, 19, 'e'); m.put(24, 31, 'n'); m.put(80, 15, 'Q'); m.put(78, 25, 'h'); m.put(40, 35, 'e'); m.put(30, 22, 'h')
    m.put(78, 12, 'v')
    m.quiz(40, 13, 'order')
    # 숫자 블록 퍼즐
    m.numpuz_at('big', 36, 25)
    m.numpuz_at('sub', 75, 37)
    return m


def base_candy():
    rng = random.Random(77)
    W, H = 90, 38
    m = M(W, H, 'd')
    for _ in range(36):
        m.ell(rng.randint(2, W - 3), rng.randint(2, H - 2), rng.randint(1, 3), rng.randint(1, 2), 's')
    for _ in range(14):
        m.ell(rng.randint(2, W - 3), rng.randint(16, H - 2), rng.randint(1, 2), rng.randint(1, 2), 'R')
    m.sprinkle(0, 0, W - 1, H - 1, 'b', 0.04, 'd', rng)
    m.sprinkle(0, 0, W - 1, H - 1, 'c', 0.016, 'ds', rng)
    m.room(1, 2, 14, 8, rng, 1)
    m.rect(0, 9, 15, 9, 's')
    m.put(3, 8, 'P')
    m.sign(5, 8, '새로운 힘! 왕주먹! 이제 펀치 한 번에 더 넓게 부서져요!')
    m.rect(9, 6, 10, 8, 'R')
    for x in (12, 13):
        m.put(x, 8, 'B')
    m.ladder(12, 9, 34)
    m.rect(15, 6, 16, 8, '.')
    # 달콤한 골짜기
    m.room(16, 2, 62, 13, rng, 2)
    m.rect(15, 14, 63, 14, 'g')
    m.put(17, 13, 'F')
    m.sign(20, 13, '{call}, 젤리 블록을 밟으면 통통 높이 뛰어요!')
    m.put(22, 13, 'u')
    m.rect(24, 8, 27, 8, '=')
    for x in (24, 25, 26, 27):
        m.put(x, 7, 'B')
    m.put(28, 13, 'j')
    m.put(33, 13, 'u')
    m.rect(35, 7, 39, 7, '=')
    m.put(37, 5, '1')
    m.put(36, 6, 'B'); m.put(38, 6, 'B')
    # 초콜릿 케이크 → 왕바나나 2
    m.rect(42, 9, 48, 13, 'R')
    m.rect(42, 11, 48, 11, 's')
    m.rect(44, 11, 46, 12, '.')
    m.put(45, 12, '2')
    m.rect(41, 8, 49, 8, '=')
    m.sign(40, 13, '초콜릿 케이크 속에 왕바나나가 들어 있대!')
    m.put(51, 13, 'j'); m.put(30, 4, 'f')
    m.put(53, 13, 'F')
    m.put(50, 13, 'u')
    m.rect(52, 6, 55, 6, '=')
    for x in (52, 53, 54, 55):
        m.put(x, 5, 'B')
    m.sign(55, 13, '물음표 바위! 영어 문장을 읽으면 왕바나나!')
    m.quiz(57, 12, 'sentence', 3)
    # 사탕 지팡이 사다리
    m.ladder(61, 14, 30)
    m.sign(60, 13, '사탕 지팡이 사다리로 내려가요!')
    # 아래 동굴
    m.room(20, 24, 68, 30, rng, 2)
    m.rect(20, 31, 68, 31, 's')
    m.put(58, 30, 'F')
    m.put(50, 30, 'j'); m.put(30, 30, 'j'); m.put(40, 26, 'f')
    m.rect(36, 32, 44, 34, '.')
    m.rect(36, 34, 44, 34, '^')
    m.rect(35, 35, 45, 35, 's')
    m.put(40, 32, '4')
    m.rect(38, 31, 39, 31, '='); m.rect(41, 31, 42, 31, '=')
    m.sign(34, 30, '사탕 가시는 아야! 조심조심!')
    m.put(26, 30, 'u')
    m.rect(27, 25, 30, 25, '=')
    for x in (27, 28, 29, 30):
        m.put(x, 24, 'B')
    for x in (45, 46, 47, 52, 53, 54):
        m.put(x, 30, 'B')
    # 문 방
    m.ladder(66, 31, 36)
    m.room(66, 32, 88, 36, rng, 1)
    m.rect(66, 37, 88, 37, 's')
    m.put(84, 34, 'D')
    m.put(70, 36, 'F')
    for x in (80, 81):
        m.put(x, 36, 'B')
    # 깊은 동굴: 물음표 바위 (미로) 왕바나나 5
    m.room(4, 30, 16, 34, rng, 1)
    m.rect(4, 35, 16, 35, 's')
    m.quiz(6, 33, 'maze', 5)
    for x in (9, 10, 14):
        m.put(x, 34, 'B')
    m.put(15, 34, 'h')
    for (cx, cy, rx, ry) in [(78, 8, 4, 2), (84, 22, 3, 2), (30, 19, 3, 1), (8, 22, 3, 2)]:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(76, 9), (77, 9), (79, 9), (80, 9), (83, 23), (85, 23), (29, 19), (31, 19), (7, 23), (9, 23)]:
        m.put(x, y, 'B')
    m.put(78, 9, 'Q'); m.put(84, 23, 'h'); m.put(8, 23, 'j')
    # 숫자 블록 퍼즐
    m.numpuz_at('word', 41, 7)
    m.numpuz_at('add', 72, 36)
    return m


def base_lava():
    rng = random.Random(44)
    W, H = 90, 40
    m = M(W, H, 'd')
    for _ in range(46):
        m.ell(rng.randint(2, W - 3), rng.randint(2, H - 2), rng.randint(1, 4), rng.randint(1, 2), 's')
    for _ in range(16):
        m.ell(rng.randint(2, W - 3), rng.randint(2, H - 2), rng.randint(1, 2), rng.randint(1, 2), 'R')
    m.sprinkle(0, 0, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 0, W - 1, H - 1, 'c', 0.012, 'ds', rng)
    m.sprinkle(0, 0, W - 1, H - 1, 'x', 0.005, 'd', rng)

    m.room(1, 2, 14, 8, rng, 1)
    m.rect(0, 9, 15, 9, 's')
    m.put(3, 8, 'P')
    m.sign(5, 8, '새로운 힘! 하트가 하나 더 생겼어요! 이제 하트 5개!')
    m.rect(9, 6, 11, 8, 'R')
    for x in (12, 13):
        m.put(x, 8, 'B')
    for i in range(6):
        m.rect(15 + i, 6 + i, 17 + i, 8 + i, '.')
    m.room(21, 8, 52, 19, rng, 2)
    m.rect(21, 20, 52, 21, 'L')
    m.rect(20, 22, 53, 22, 's')
    m.rect(21, 16, 24, 19, 's')
    m.rect(49, 16, 52, 19, 's')
    m.put(22, 15, 'F')
    m.sign(23, 15, '용암은 뜨거워요! 발판을 밟고 건너가요.')
    for (a, b, y) in [(27, 29, 17), (32, 33, 15), (43, 44, 15), (46, 47, 17)]:
        m.rect(a, y, b, y, '=')
    m.rect(36, 14, 40, 19, 'R')
    m.rect(36, 13, 40, 13, 'M')
    m.put(38, 11, '1')
    for (x, y) in [(28, 16), (32, 14), (33, 14), (43, 14), (44, 14), (47, 16), (37, 12), (39, 12)]:
        m.put(x, y, 'B')
    m.put(30, 11, 'v'); m.put(45, 10, 'v')
    m.put(51, 15, 'f')
    m.sign(50, 15, '불꽃 젤리는 통통 튀어요. 펀치로 퐁!')
    m.room(54, 10, 70, 15, rng, 1)
    m.rect(53, 16, 71, 16, 's')
    m.rect(53, 14, 53, 15, '.')
    m.rect(63, 10, 68, 15, 'R')
    m.rect(64, 12, 67, 14, '.')
    m.put(66, 13, '2')
    m.rect(69, 16, 70, 29, '.')
    m.ladder(70, 16, 36)
    m.put(65, 14, 'B'); m.put(67, 14, 'B')
    m.put(58, 15, 'f'); m.put(56, 15, 'B'); m.put(57, 15, 'B'); m.put(60, 15, 'B')
    m.sign(61, 15, '검은 바위 금고! 왕주먹으로 쾅쾅!')
    m.room(8, 24, 34, 29, rng, 1)
    m.rect(8, 30, 34, 30, 's')
    m.rect(14, 15, 16, 23, '.')
    m.rect(14, 10, 16, 14, '.')
    m.ladder(16, 9, 29)
    m.rect(22, 24, 30, 29, 's')
    m.rect(25, 26, 28, 28, '.')
    m.put(27, 27, '3')
    for (x, y) in [(22, 28), (23, 26), (24, 24), (26, 24), (28, 24), (30, 25)]:
        m.put(x, y, 'x')
    m.put(26, 28, 'B'); m.put(28, 28, 'B')
    m.sign(18, 29, '폭탄 블록 줄줄이! 펑펑펑 터뜨려 봐!')
    m.put(10, 29, 'F')
    m.put(13, 29, 'f'); m.put(32, 29, 'k')
    m.rect(1, 25, 5, 29, '#')
    m.rect(2, 26, 4, 28, '.')
    m.put(5, 28, 'Y'); m.put(5, 27, 'Y')
    m.rect(6, 25, 7, 29, '.')
    m.put(3, 27, '4'); m.put(2, 28, 'B'); m.put(4, 28, 'B')
    m.sign(7, 29, '금 간 유리! 블록을 들고 던져 봐!')
    m.room(36, 30, 70, 36, rng, 2)
    m.rect(36, 37, 70, 37, 's')
    m.rect(45, 36, 47, 37, 'L'); m.rect(57, 36, 59, 37, 'L')
    m.rect(45, 38, 47, 38, 's'); m.rect(57, 38, 59, 38, 's')
    m.rect(33, 29, 35, 30, '.')
    m.put(37, 36, 'F')
    m.quiz(39, 35, 'sub', 5)
    m.sign(42, 36, '물음표 바위! 빼기 문제를 풀면 왕바나나!')
    m.put(52, 36, 'f'); m.put(55, 32, 'v')
    for (x, y) in [(46, 33), (47, 33), (58, 33), (51, 36), (53, 36)]:
        m.put(x, y, 'B')
    m.room(71, 31, 88, 36, rng, 1)
    m.rect(70, 37, 88, 37, 's')
    m.put(85, 34, 'D')
    m.put(73, 36, 'F')
    m.sign(81, 36, '이 문 너머에 두더지 대왕이 있어요! 왕바나나 3개면 열려요.')
    for x in (75, 76, 77, 78):
        m.put(x, 36, 'B')
    m.put(79, 36, 'h')
    m.ell(83, 8, 2, 2, 'R')
    m.ell(83, 8, 1, 1, 'c')
    pockets = [(77, 20, 4, 2), (60, 24, 4, 2), (45, 27, 3, 1), (5, 17, 3, 2), (86, 26, 2, 2)]
    for (cx, cy, rx, ry) in pockets:
        m.ell(cx, cy, rx, ry, '.')
    for (x, y) in [(74, 21), (75, 21), (79, 21), (80, 21), (58, 25), (59, 25), (61, 25), (62, 25), (44, 27), (46, 27),
                   (4, 18), (6, 18), (86, 27)]:
        m.put(x, y, 'B')
    m.put(77, 21, 'Q'); m.put(60, 25, 'f'); m.put(5, 18, 'h'); m.put(45, 27, 'k')
    m.quiz(49, 35, 'order')
    # 숫자 블록 퍼즐
    m.numpuz_at('add', 61, 36)
    return m




def drop(m, x, y):
    # (x, y) 에서 아래로 내려가서 바닥 바로 위 빈칸을 찾아요
    while m.get(x, y + 1) == '.':
        y += 1
    return y


def stock(m, cx, cy, mid=None, xs=(-2, -1, 1, 2)):
    # 동굴 바닥에 바나나를 깔고 가운데에 친구(적, 하트)를 놓아요
    for dx in xs:
        if m.get(cx + dx, cy) == '.':
            m.put(cx + dx, drop(m, cx + dx, cy), 'B')
    if mid and m.get(cx, cy) == '.':
        m.put(cx, drop(m, cx, cy), mid)


def canopy(m, x0, x1, y):
    # 천막 지붕 (한쪽으로만 통과하는 발판). 모래폭풍을 막아 줘요
    m.rect(x0, y, x1, y, '=')


def tunnel(m, x0, x1, top, fill='s'):
    # 바위 언덕을 뚫은 굴. 지붕이 있어서 태풍을 피할 수 있어요
    m.rect(x0, top, x1, 9, fill)
    m.rect(x0, top, x1, top, 'g')
    m.rect(x0, 7, x1, 9, '.')


# ===================== 1단계: 모래바람 사막 (모래폭풍 피하기) =====================
def stage_desert():
    rng = random.Random(101)
    W, H = 96, 34
    m = M(W, H, '.')
    m.rect(0, 10, W - 1, H - 1, 'd'); m.rect(0, 10, W - 1, 10, 'g')
    for _ in range(24):
        cx = rng.randint(2, W - 3); cy = rng.randint(14, H - 2)
        m.ell(cx, cy, rng.randint(1, 3), rng.randint(1, 2), 's', only='d')
    for x in range(W):
        for y in range(H - 3, H):
            if rng.random() < 0.7:
                m.put(x, y, 's')
    m.sprinkle(0, 11, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 18, W - 1, H - 1, 'c', 0.012, 'ds', rng)

    # 출발: 천막 아래
    canopy(m, 0, 6, 5)
    m.put(2, 9, 'P')
    m.sign(4, 9, '{call}, 안녕! 나는 뭉치야. {move} 눌러서 오른쪽으로 가 보자!')
    for x in range(6, 10):
        m.put(x, 9, 'B')
    # 점프: 모래 언덕 (위에 천막)
    m.sign(10, 9, '{jump} 누르면 점프! 모래 언덕 위로 폴짝!')
    m.rect(12, 8, 17, 9, 'd'); m.rect(12, 8, 17, 8, 'g')
    canopy(m, 12, 18, 4)
    for (x, y) in [(11, 6), (13, 6), (15, 6), (17, 6)]:
        m.put(x, y, 'B')
    # 펀치: 모래 기둥
    m.sign(19, 9, '{punch} 누르면 펀치! 모래벽을 쾅쾅 부숴 봐!')
    m.rect(21, 4, 23, 9, 'd'); m.rect(21, 4, 23, 4, 'g'); m.put(22, 6, 'b')
    # 바나나 블록
    m.sign(25, 9, '바나나 블록을 부수면 바나나가 와르르! 냠냠!')
    m.rect(26, 9, 29, 9, 'b'); m.rect(27, 8, 28, 8, 'b')
    # 물음표 바위 (더하기) → 금메달 4
    m.quiz(31, 8, 'add', 4)
    # 미션 안내 + 천막 1
    canopy(m, 35, 41, 5)
    m.sign(36, 9, '미션! 모래폭풍이 오면 지붕 밑이나 땅속 동굴로 쏙! 폭풍을 3번 잘 피하면 성공!')
    for x in (38, 39, 40):
        m.put(x, 9, 'B')
    # 땅파기 → 동굴 속 금메달 1
    m.rect(43, 14, 53, 17, 's')
    m.rect(45, 11, 51, 13, 'd')
    m.rect(44, 14, 52, 16, '.')
    m.put(48, 15, '1')
    for x in (45, 46, 47, 49):
        m.put(x, 16, 'B')
    m.put(50, 16, 'w')
    m.ladder(52, 10, 16)
    m.sign(45, 9, '{down} 누른 채로 {punch}! 땅을 파고 내려가요. 바로 아래에 금메달이 있어!')
    m.sign(51, 16, '사다리에서 {up} 누르면 올라가요!')
    m.sign(44, 16, '{clap} 누르면 짝짝! 숨은 금메달이 있는 쪽을 알려 줘요.')
    # 깃발 + 두더지 (천막 2)
    canopy(m, 53, 58, 5)
    m.put(54, 9, 'F')
    m.sign(56, 9, '두더지 졸병이다! 펀치하거나 위에서 꾹 밟아요!')
    m.put(57, 9, 'e'); m.put(58, 9, 'e')
    # 바위 언덕 위 금메달 2 + 언덕 아래 피난 굴
    m.rect(61, 3, 67, 9, 'd'); m.rect(61, 3, 67, 3, 'g')
    m.rect(63, 7, 67, 9, '.')
    for x in (64, 65, 66):
        m.put(x, 9, 'B')
    m.ladder(60, 3, 9)
    m.sign(59, 9, '언덕 위에 금메달이 반짝! 사다리나 벽을 타고 올라가 봐!')
    m.put(64, 1, '2')
    for x in (63, 65, 66):
        m.put(x, 2, 'B')
    m.sign(62, 2, '높이 점프! 공중에서 {down} 누른 채로 {punch} 하면 쿵 내려찍기!')
    # 단단한 바위 속 금메달 3
    m.rect(71, 7, 73, 9, 'R'); m.put(72, 8, '3')
    m.sign(69, 9, '단단한 바위! 여러 번 쾅쾅 쳐 봐. 안에 뭔가 반짝여!')
    # 천막 3 + 물음표 바위 (영어 단어)
    canopy(m, 75, 80, 5)
    m.quiz(77, 8, 'word')
    # 폭탄 블록
    m.rect(83, 7, 87, 9, 's')
    for (x, y) in [(83, 8), (83, 9), (84, 8), (86, 9), (87, 8)]:
        m.put(x, y, 'x')
    m.sign(82, 9, '빨간 폭탄 블록을 치면... 펑!')
    # 구멍 + 문 방
    m.rect(89, 10, 92, 21, '.')
    m.rect(68, 22, 94, 27, '.')
    m.rect(67, 28, 95, 28, 's')
    m.rect(89, 14, 90, 14, '=')
    m.ladder(92, 10, 27)
    for y in (11, 12, 13):
        m.put(91, y, 'B')
    for y in (15, 16, 17):
        m.put(90, y, 'B')
    for y in (19, 20, 21):
        m.put(91, y, 'B')
    m.sign(88, 9, '이 구멍 아래에 다음 단계로 가는 문이 있어요! 사다리로 내려가요.')
    m.put(80, 25, 'D')
    m.put(90, 27, 'F')
    m.put(86, 27, 'e')
    m.sign(88, 27, '문 둘레의 금색 블록과 반짝이는 쇠 블록은 절대 안 부서져요!')
    for x in (83, 84, 85):
        m.put(x, 27, 'B')
    m.numpuz_at('count', 69, 27)
    # 땅속 동굴들
    caves = [(10, 18, 3, 2), (24, 24, 4, 2), (35, 19, 3, 2), (64, 17, 3, 1), (78, 16, 3, 2), (9, 25, 2, 2)]
    for (cx, cy, rx, ry) in caves:
        m.ell(cx, cy, rx, ry, '.')
    stock(m, 10, 18, 'e'); stock(m, 24, 24, 'k'); stock(m, 35, 19, 'h'); stock(m, 64, 17, None); stock(m, 78, 16, 'e')
    m.put(64, 16, 'v')
    # 단단한 바위 방 금메달 5
    m.rect(56, 23, 62, 27, 'R'); m.rect(57, 24, 61, 26, '.')
    m.put(59, 25, '5')
    for x in (57, 58, 60, 61):
        m.put(x, 26, 'B')
    m.put(55, 25, 'x'); m.put(55, 26, 'x')
    # 깊은 굴: 물음표 바위 (미로) → 금메달 6
    m.room(16, 28, 31, 31, rng, 1)
    m.rect(16, 32, 31, 32, 's')
    m.quiz_floor(28, 30, 'maze', 6)
    m.sign(25, 31, '물음표 바위! 미로 길을 찾으면 금메달이 나와요!')
    for x in (18, 19, 21, 22):
        m.put(x, 31, 'B')
    m.put(23, 31, 'h')
    # 깊은 곳 보물 (수정) + 올라오는 사다리
    m.ell(6, 30, 2, 2, 's')
    for (x, y) in [(4, 29), (8, 31), (6, 28), (8, 29), (6, 30), (5, 30)]:
        m.put(x, y, 'c')
    m.ladder(1, 10, 30)
    m.rect(2, 30, 3, 31, '.')
    return m


# ===================== 2단계: 출렁출렁 바닷가 (태풍 피하기) =====================
def stage_sea():
    rng = random.Random(202)
    W, H = 96, 34
    m = M(W, H, '.')
    m.rect(0, 10, W - 1, H - 1, 'd'); m.rect(0, 10, W - 1, 10, 'g')
    for _ in range(26):
        cx = rng.randint(2, W - 3); cy = rng.randint(13, H - 2)
        m.ell(cx, cy, rng.randint(1, 3), rng.randint(1, 2), 's', only='d')
    for _ in range(8):
        m.ell(rng.randint(2, W - 3), rng.randint(20, H - 2), rng.randint(1, 2), rng.randint(1, 2), 'R', only='ds')
    for x in range(W):
        for y in range(H - 3, H):
            if rng.random() < 0.7:
                m.put(x, y, 's')
    m.sprinkle(0, 11, W - 1, H - 1, 'b', 0.035, 'd', rng)
    m.sprinkle(0, 16, W - 1, H - 1, 'c', 0.014, 'ds', rng)

    m.put(3, 9, 'P')
    m.sign(5, 9, '새로운 힘! {grab} 누르면 블록을 번쩍! 한 번 더 누르면 휙 던지기!')
    m.put(8, 9, 'd'); m.put(9, 9, 'b'); m.put(9, 8, 'b')
    m.sign(11, 9, '미션! 태풍이 오면 바위 동굴이나 땅속으로 숨어요! 태풍을 3번 잘 피하면 성공!')
    # 바위 굴 1
    tunnel(m, 14, 22, 5)
    for x in range(16, 21):
        m.put(x, 9, 'B')
    # 보물 상자 (금 간 유리) → 금메달 1
    m.sign(24, 9, '보물 상자의 금 간 유리는 블록을 던져야만 깨져요! {grab} 두 번!')
    m.rect(26, 6, 30, 9, '#'); m.rect(27, 7, 29, 8, '.')
    m.put(26, 7, 'Y'); m.put(26, 8, 'Y')
    m.put(28, 7, '1'); m.put(27, 8, 'B'); m.put(29, 8, 'B')
    # 물음표 바위 (영어 단어) → 금메달 4
    m.quiz(33, 8, 'word', 4)
    # 바위 굴 2 (깃발)
    tunnel(m, 37, 45, 4)
    m.put(40, 9, 'F')
    for x in (42, 43, 44):
        m.put(x, 9, 'B')
    # 통통 블록 → 하늘 섬 금메달 2
    m.sign(47, 9, '통통 블록을 밟으면 높이 뛰어올라요!')
    m.put(49, 9, 'u')
    m.rect(50, 3, 55, 3, '=')
    m.put(53, 1, '2')
    for x in (50, 51, 54, 55):
        m.put(x, 2, 'B')
    # 바위 굴 3: 천장 바위 속 금메달 3
    tunnel(m, 57, 67, 3)
    m.rect(61, 5, 63, 6, 'R'); m.put(62, 6, '3')
    m.sign(59, 9, '굴 천장의 바위 속에 뭔가 반짝여! {up} 누른 채로 {punch}!')
    for x in (64, 65, 66):
        m.put(x, 9, 'B')
    m.put(65, 9, 'w')
    # 숫자 블록 퍼즐 (더하기)
    m.numpuz_at('add', 70, 9)
    # 바위 굴 4
    tunnel(m, 79, 86, 5)
    m.put(82, 9, 'k')
    # 구멍 + 문 방
    m.sign(88, 9, '이 구멍 아래에 다음 단계로 가는 문이 있어요!')
    m.rect(89, 10, 92, 21, '.')
    m.rect(66, 22, 94, 27, '.')
    m.rect(65, 28, 95, 28, 's')
    m.rect(89, 15, 90, 15, '=')
    m.ladder(92, 10, 27)
    for y in (11, 12, 13, 17, 18, 19):
        m.put(91, y, 'B')
    m.put(75, 25, 'D')
    m.put(88, 27, 'F')
    m.put(84, 27, 'k'); m.put(70, 27, 'e')
    for x in (80, 81, 82, 86):
        m.put(x, 27, 'B')
    m.put(68, 27, 'h')
    m.put(35, 9, 'k'); m.put(69, 9, 'k')
    # 땅속 동굴들
    caves = [(10, 17, 3, 2), (22, 20, 4, 1), (44, 17, 3, 2), (56, 22, 4, 2), (12, 26, 3, 1), (78, 16, 3, 2)]
    for (cx, cy, rx, ry) in caves:
        m.ell(cx, cy, rx, ry, '.')
    stock(m, 10, 17, 'k'); stock(m, 22, 20, 'e'); stock(m, 44, 17, 'h'); stock(m, 56, 22, 'k'); stock(m, 12, 26, 'e'); stock(m, 78, 16, None)
    m.put(44, 15, 'v'); m.put(78, 15, 'v')
    # 진주 무더기 속 금메달 5
    m.ell(31, 22, 3, 2, 'c')
    m.put(31, 22, '5')
    # 깊은 굴: 물음표 바위 (미로 → 금메달 6, 문장 순서)
    m.room(38, 28, 56, 31, rng, 1)
    m.rect(38, 32, 56, 32, 's')
    m.quiz_floor(52, 30, 'maze', 6)
    m.quiz_floor(41, 30, 'order')
    for x in (45, 46, 48, 49):
        m.put(x, 31, 'B')
    m.put(47, 31, 'e')
    m.sign(50, 31, '물음표 바위! 미로 길을 찾으면 금메달이 나와요!')
    m.ladder(1, 10, 30)
    m.rect(2, 30, 3, 31, '.')
    m.ell(6, 30, 2, 1, 's')
    for (x, y) in [(5, 30), (7, 30), (6, 29)]:
        m.put(x, y, 'c')
    return m


# ===================== 3단계: 흔들흔들 바나나 마을 (지진 대비하기) =====================
def stage_land():
    m = base_jungle()
    m.resign(4, 11, '새로운 힘! 공중에서 {jump} 한 번 더 누르면 두 번 점프!')
    m.resign(11, 11, '지진 미션! 비상 가방에 넣을 물, 손전등, 구급상자를 찾아요!')
    m.resign(18, 9, '지진이 나면 튼튼한 탁자 밑으로 쏙! 머리를 지켜요.')
    m.resign(23, 9, '흔들림이 멈추면 초록 깃발 대피소로 가요!')
    m.resign(31, 9, '{down} 누른 채로 {punch}! 땅을 파고 내려가요. 바로 아래에 금메달이 있어!')
    m.resign(30, 16, '{clap} 누르면 짝짝! 숨은 금메달이 있는 쪽을 알려 줘요.')
    m.resign(44, 9, '절벽 위에 금메달이 반짝! 사다리나 벽을 타고 올라가 봐!')
    m.resign(70, 9, '이 구멍 아래에 다음 단계로 가는 문이 있어요! 사다리로 내려가요.')
    # 비상 가방 물건 (i) 3개
    m.place(34, 16, 'i')
    m.place(49, 3, 'i')
    m.place(21, 26, 'i')
    # 튼튼한 탁자 (t, 2칸)
    m.place(15, 9, 't')
    m.place(32, 9, 't')
    m.place(50, 3, 't', '.B')
    m.place(62, 27, 't')
    m.place(11, 21, 't')
    m.place(27, 26, 't')
    # 대피소
    m.place(36, 9, 'E')
    # 깊은 굴: 물음표 바위 (미로) → 금메달 6
    m.quiz_floor(39, 29, 'maze', 6)
    return m


# ===================== 4단계: 꽁꽁 얼음 동굴 (고드름 피하기) =====================
def stage_ice():
    m = base_ice()
    rng = random.Random(404)
    m.resign(5, 9, '새로운 힘! 바나나 40개를 모으면 {super} 눌러 슈퍼 뭉치로 변신!')
    m.sign(18, 9, '미션! 천장 고드름이 흔들리면 얼른 피해요! 10번 피하면 성공!')
    m.resign(52, 14, '얼음 탑 꼭대기에 금메달! 사다리로 올라가요.')
    m.resign(58, 25, '뾰족 얼음 가시는 아야! 조심조심!')
    # 미로 바위 → 금메달 6
    m.quiz_floor(27, 30, 'maze', 6)
    n = m.icicles(rng, 2, m.w - 3, 1, m.h - 2, gap=4, avoid=(3, 5, 85, 86))
    print('  ice icicles', n, file=sys.stderr)
    return m


# ===================== 5단계: 부글부글 화산 (용암과 불꽃 피하기) =====================
def stage_volcano():
    m = base_lava()
    m.resign(5, 8, '새로운 힘! 바나나 자석! 멀리 있는 바나나도 쏙쏙 끌려와요.')
    m.sign(14, 8, '미션! 화산이 부글부글하면 불꽃이 떨어져요. 빨간 그림자를 보고 피해요! 15번 피하면 성공!')
    m.resign(61, 15, '검은 바위 금고! 여러 번 쾅쾅 쳐 봐!')
    m.resign(42, 36, '물음표 바위! 빼기 문제를 풀면 금메달!')
    m.resign(81, 36, '다음은 깜깜한 곰 동굴이에요. 금메달을 모으고 미션을 마치면 문이 열려요!')
    m.quiz_floor(75, 21, 'maze', 6)
    return m


# ===================== 6단계: 깜깜 곰 동굴 (곰 피하기) =====================
def stage_dark():
    m = base_dino()
    m.resign(5, 8, '새로운 힘! 왕주먹! 펀치가 더 세지고, 한 번에 더 넓게 부서져요!')
    m.resign(18, 8, '쉿! 곰이 자고 있어요. {down} 누른 채로 걸으면 살금살금! 깨우지 말고 지나가요.')
    m.resign(28, 14, '공룡 화석 머리 속에 금메달이 숨어 있대!')
    m.resign(58, 28, '물음표 바위! 같은 그림 짝을 찾으면 금메달!')
    m.put(44, 14, '.'); m.put(77, 28, '.')
    # 잠자는 곰 (O)
    m.place(21, 8, 'O')
    m.place(40, 14, 'O')
    m.place(75, 28, 'O')
    m.place(81, 35, 'O')
    # 횃불 (l)
    for (x, y) in [(2, 6), (19, 6), (26, 12), (46, 12), (36, 6), (57, 26), (79, 26), (62, 33), (74, 32), (87, 33), (6, 30), (30, 21)]:
        m.place(x, y, 'l')
    m.quiz_floor(37, 34, 'maze', 6)
    return m


# ===================== 7단계: 오싹오싹 숲 (금메달 찾고 빠져나가기) =====================
def stage_forest():
    m = base_mushroom()
    # 천장을 걷어서 밤하늘이 보이는 숲으로
    for y in (0, 1):
        for x in range(1, m.w - 1):
            if m.get(x, y) == 'd':
                m.put(x, y, '.')
    m.resign(5, 15, '새로운 힘! 하트가 하나 더 생겼어요! 이제 하트 5개!')
    m.sign(7, 15, '미션! 오싹한 숲에서 금메달 6개를 모두 찾아야 문이 열려요. 유령은 펀치로 펑!')
    m.resign(28, 15, '버섯 집 안에 금메달이 숨어 있대!')
    m.resign(54, 15, '물음표 바위! 펀치하면 미로 놀이가 나와요. 길을 찾으면 금메달!')
    # 뿌리 바위 속 금메달 6
    assert m.get(17, 30) == 'R' and m.get(16, 30) == 'R', ('forest medal 6 rock', m.get(16, 30), m.get(17, 30))
    m.put(17, 30, '6')
    m.quiz_floor(13, 22, 'word')
    # 유령 (G)
    for (x, y) in [(22, 5), (40, 9), (62, 10), (76, 4), (44, 21), (72, 31)]:
        m.place(x, y, 'G')
    return m


# ===================== 8단계: 노래하는 동굴 (오싹해지지 않고 나가기) =====================
def stage_echo():
    m = base_candy()
    m.swap_all('j', 'e')
    m.swap_all('f', 'v')
    m.resign(5, 8, '새로운 힘! 슈퍼 뭉치 시간이 더 길어졌어요!')
    m.sign(14, 8, '미션! 노래 상자 소리를 오래 들으면 오싹오싹! 상자를 펀치 3번으로 멈춰요. 5개 멈추면 성공! 등불 옆은 따뜻해요.')
    m.resign(20, 13, '통통 블록을 밟으면 높이 뛰어요!')
    m.resign(40, 13, '보라 바위 속에 금메달이 들어 있대!')
    m.resign(55, 13, '물음표 바위! 영어 문장을 읽으면 금메달!')
    m.resign(60, 13, '사다리로 내려가요!')
    m.resign(34, 30, '수정 가시는 아야! 조심조심!')
    # 노래 상자 (N)
    for (x, y) in [(26, 13), (37, 13), (62, 13), (32, 30), (48, 30), (56, 30), (82, 36), (13, 34)]:
        m.place(x, y, 'N')
    # 등불 (l)
    for (x, y) in [(18, 13), (52, 13), (24, 30), (40, 30), (64, 30), (73, 34), (8, 33), (3, 6)]:
        m.place(x, y, 'l')
    m.place(84, 21, '6')
    return m


# ===================== 9단계: 거미줄 동굴 (거미줄 피하기) =====================
def stage_spider():
    m = base_sand()
    m.swap_all('v', 'S')
    m.resign(5, 8, '새로운 힘! 하트가 또 하나! 이제 하트 6개!')
    m.sign(13, 8, '미션! 거미가 거미줄을 쏴요. 거미줄을 피하거나 펀치로 팡! 10번 피하면 성공!')
    m.resign(16, 8, '게는 단단해서 두 번 쳐야 해요!')
    m.resign(26, 14, '모래 피라미드 안에 금메달이 숨어 있대!')
    m.resign(39, 14, '거미는 펀치하면 줄을 타고 위로 도망가요!')
    m.resign(81, 37, '이 문 너머에 티라노 대왕이 있어요! 금메달을 모으고 미션을 마치면 열려요.')
    for (x, y) in [(52, 21), (68, 22), (76, 34), (80, 33), (12, 19)]:
        m.place(x, y, 'S')
    m.quiz_floor(28, 35, 'maze', 6)
    return m


# ===================== 10단계: 티라노 대왕의 성 =====================
def stage_trex():
    W, H = 48, 20
    m = M(W, H, '.')
    m.rect(0, 17, W - 1, H - 1, '#')
    m.rect(4, 13, 9, 13, '='); m.rect(38, 13, 43, 13, '='); m.rect(19, 9, 28, 9, '=')
    m.ladder(10, 13, 16); m.ladder(37, 13, 16); m.ladder(29, 9, 16)
    m.rect(0, 14, 1, 16, 'b'); m.rect(46, 14, 47, 16, 'b')
    m.put(23, 8, 'h'); m.put(24, 8, 'h')
    m.put(5, 16, 'P')
    m.put(32, 4, 'K')
    for x in (4, 5, 8, 9, 38, 39, 42, 43):
        m.put(x, 12, 'B')
    for x in (20, 21, 26, 27):
        m.put(x, 8, 'B')
    return m


STAGE_FUNCS = [('desert', stage_desert), ('sea', stage_sea), ('land', stage_land), ('ice', stage_ice), ('volcano', stage_volcano),
               ('dark', stage_dark), ('forest', stage_forest), ('echo', stage_echo), ('spider', stage_spider), ('trex', stage_trex)]

out = {}
for name, fn in STAGE_FUNCS:
    mp = fn()
    mp.finish()
    ids = mp.check(name)
    if name != 'trex' and ids != [1, 2, 3, 4, 5, 6]:
        print('ERROR', name, 'medal ids', ids, file=sys.stderr)
        sys.exit(1)
    extra = {c: mp.count(c) for c in 'itEOlGNSI' if mp.count(c)}
    print(name, 'ok', len(mp.rows()[0]), 'x', len(mp.rows()), 'quizzes', {k: (v['game'], v['md']) for k, v in mp.quizzes.items()},
          'numpuz', {k: v['kind'] for k, v in mp.numpuz.items()}, extra, file=sys.stderr)
    out[name] = {'rows': mp.rows(), 'signs': mp.signs, 'quizzes': mp.quizzes, 'numpuz': mp.numpuz}

if len(sys.argv) > 1 and sys.argv[1] == 'show':
    only = sys.argv[2] if len(sys.argv) > 2 else None
    for name, v in out.items():
        if only and name != only:
            continue
        print('=====', name)
        for i, r in enumerate(v['rows']):
            print(f'{i:2d} {r}')
else:
    js = ['// 자동 생성된 지도 데이터 (각 글자 = 블록 한 칸). 범례는 README.md 의 지도 고치기 표 참고.', 'const MAPS = {']
    for name, v in out.items():
        js.append(f'  {name}: {{')
        js.append('    rows: [')
        for r in v['rows']:
            js.append('      ' + json.dumps(r) + ',')
        js.append('    ],')
        js.append('    signs: ' + json.dumps(v['signs'], ensure_ascii=False) + ',')
        js.append('    quizzes: ' + json.dumps(v['quizzes'], ensure_ascii=False) + ',')
        if v['numpuz']:
            js.append('    numpuz: ' + json.dumps(v['numpuz'], ensure_ascii=False) + ',')
        js.append('  },')
    js.append('};')
    print('\n'.join(js))
