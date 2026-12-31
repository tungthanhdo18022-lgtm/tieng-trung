#!/usr/bin/env python3
"""Tạo data/dict.tsv (11.000 từ HSK 3.0) từ các nguồn mở. Chỉ cần chạy lại khi nguồn thay đổi.

Dùng: python3 scripts/prepare_dict.py <thư-mục-nguồn>
Thư mục nguồn chứa bản clone của:
  - ph0ngp/CVDICT                       (nghĩa tiếng Việt, CC BY-SA 4.0)
  - ph0ngp/hanviet-pinyin-wordlist      (âm Hán Việt theo pinyin, MIT)
data/hsk30-words.tsv lấy từ aixwork/hsk-3.0-word-list (CC BY 4.0).
"""
import csv, re, sys, unicodedata, collections, pathlib
S = pathlib.Path(sys.argv[1]); R = pathlib.Path(__file__).resolve().parent.parent
MARK = {'\u0304': '1', '\u0301': '2', '\u030c': '3', '\u0300': '4'}

def plain(py):
    """'Zhōngguó' -> ('zhongguo', '11')  (bỏ dấu, giữ dãy thanh điệu)"""
    out, tones = '', ''
    for c in unicodedata.normalize('NFD', py):
        if c in MARK: tones += MARK[c]
        elif c == '\u0308': out = out[:-1] + 'v'
        elif c.isalpha(): out += c.lower()
    return out, tones

ced = collections.defaultdict(list)
for line in open(S / 'ph0ngp_CVDICT/CVDICT.u8', encoding='utf8'):
    m = re.match(r'(\S+) (\S+) \[([^\]]*)\] /(.*)/', line)
    if m: ced[m[2]].append((m[1], m[3], m[4]))
# chữ giản thể ứng với nhiều chữ phồn thể (后/後, 里/裡...): đếm xem dạng nào hay gặp nhất với âm đó
share = collections.Counter()
for w0, L in ced.items():
    if len(w0) < 2: continue
    for t, n, _ in L:
        y = n.lower().split()
        if len(y) == len(w0) == len(t):
            for a, b, c in zip(w0, t, y): share[a, b, c] += 1
hv = {}
for r in csv.DictReader(open(S / 'ph0ngp_hanviet-pinyin-wordlist/hanviet.csv', encoding='utf8')):
    hv.setdefault((r['char'], r['pinyin']), r['hanviet'].strip("[]'").split("', '")[0])

# Âm Hán Việt quen dùng, ghi đè chỗ dữ liệu gốc thiếu hoặc chọn âm hiếm gặp
FIX = {'你': 'nhĩ', '喝': 'hát', '哪': 'ná', '只': 'chỉ', '隻': 'chích', '詞': 'từ', '拿': 'nã', '最': 'tối', '什': 'thập',
       '推': 'thôi', '戴': 'đái', '上': 'thượng', '司': 'ty', '晴': 'tình', '媽': 'ma', '啥': 'xá', '搬': 'ban', '找': 'trảo',
       '碗': 'oản', '法': 'pháp', '留': 'lưu', '卻': 'khước', '深': 'thâm', '據': 'cứ', '以': 'dĩ', '岸': 'ngạn', '島': 'đảo', '暖': 'noãn', '散': 'tán',
       '射': 'xạ', '胸': 'hung', '鵝': 'nga', '帆': 'phàm', '糊': 'hồ', '俊': 'tuấn', '馱': 'đà', '爬': 'ba', '句': 'cú', '箱': 'tương', '於': 'vu', '受': 'thụ',
       '胖': 'phán', '卡': 'ca', '的': 'đích', '了': 'liễu', '們': 'môn', '嗎': 'ma', '呢': 'ni', '吧': 'ba', '個': 'cá', '這': 'giá', '那': 'na', '她': 'tha', '他': 'tha', '它': 'tha'}
# Nghĩa bổ sung cho các từ mới chưa có trong từ điển nguồn: từ -> (phồn thể, Hán Việt, nghĩa)
ADD = {'标识': ('標識', 'tiêu chí', 'dấu hiệu, ký hiệu nhận biết; đánh dấu'), '新媒体': ('新媒體', 'tân môi thể', 'phương tiện truyền thông mới (mạng xã hội, báo mạng...)'), '新能源': ('', 'tân năng nguyên', 'năng lượng mới, năng lượng tái tạo'),
       '不予': ('', 'bất dư', 'không cho, từ chối (dùng trong văn bản)'), '精彩纷呈': ('精彩紛呈', 'tinh thái phân trình', 'đặc sắc và phong phú, nhiều điều hay cùng xuất hiện'),
       '居于': ('居於', 'cư vu', 'đứng ở, xếp ở (vị trí, thứ hạng)'), '来之不易': ('來之不易', 'lai chi bất dị', 'có được không dễ dàng'), '两翼': ('兩翼', 'lưỡng dực', 'hai cánh; hai bên sườn'),
       '上半场': ('上半場', 'thượng bán trường', 'hiệp một, nửa đầu (trận đấu)'), '下半场': ('下半場', 'hạ bán trường', 'hiệp hai, nửa sau (trận đấu)'), '审视': ('審視', 'thẩm thị', 'xem xét kỹ, nhìn nhận lại'),
       '压轴': ('壓軸', 'áp trục', 'tiết mục đinh, phần hay nhất để dành về cuối'), '致力于': ('致力於', 'trí lực vu', 'dốc sức cho, tận tâm với')}

def clean(defs):
    out = []
    for d in defs.split('/'):
        d = re.sub(r'\s*\[[a-zA-Z0-9: ]+\]', '', d).strip()
        d = re.sub(r'\S+\|(\S+)', r'\1', d)
        if not re.search(r'[A-Za-zÀ-ỹ]', d) or re.match(r'(CL|LTC|Lượng từ|lượng từ):', d): continue
        if re.match(r'(biến thể|xem |họ [A-Z]|dạng cổ|tương đương với|viết tắt của \S+$)', d) and defs.count('/') > 0: continue
        out.append(d)
    return '; '.join(out[:3])[:160]

def hanviet(trad, num):
    res = []
    syl = num.split()
    if len(syl) != len(trad): return ''
    for c, y in zip(trad, syl):
        y = y.lower().replace('u:', 'v')
        cand = 'giác' if (c, y[:-1]) == ('覺', 'jiao') else FIX.get(c)
        for t in (y, y[:-1] + '5', '*', y[:-1] + '1', y[:-1] + '2', y[:-1] + '3', y[:-1] + '4'):
            for k in (t, t.replace('v', 'u:'), t.replace('v', 'ü')):
                cand = cand or hv.get((c, k))
        if not cand:
            cand = next((v for (cc, _), v in hv.items() if cc == c), None)
        if not cand: return ''
        res.append(cand)
    return ' '.join(res)

rows, miss = [], 0
for line in open(R / 'data/hsk30-words.tsv', encoding='utf8'):
    raw, py, pos, lv = line.rstrip('\n').split('\t')
    w = re.sub(r'\d+$', '', raw)
    lab, tn = plain(py.split('/')[0])
    best, bs = None, -1
    for t, n, d in ced.get(w, []):
        l2 = re.sub(r'[^a-z]', '', n.lower().replace('u:', 'v')); t2 = re.sub(r'[^1-4]', '', n)
        s = (4 if l2 == lab else 2 if l2.rstrip('r') == lab.rstrip('r') else 0) + (2 if t2 == tn else 0) + (1 if clean(d) else 0) - (2 if n[:1].isupper() and not py[:1].isupper() else 0)
        if len(w) == 1: s += 2 * share[w, t, n.lower()] / (1 + sum(share[w, t2, n2.lower()] for t2, n2, _ in ced[w] if n2.lower() == n.lower()))
        if re.match(r'(biến thể|dạng cổ)', d): s -= 2
        if any('\u3400' <= c <= '\u4dbf' for c in t): s -= 3  # tự dạng hiếm
        if s > bs: best, bs = (t, n, d), s
    if best is None and w.endswith('儿'):
        c = ced.get(w[:-1])
        if c: best = (c[0][0] + '兒', c[0][1] + ' r5', c[0][2])
    if best: trad, num, d = best; vi = clean(d); h = hanviet(trad, num)
    else: trad, vi, h = w, '', ''; miss += 1
    m = re.match(r'(?:biến thể(?: er hoá)? của|xem) ([\u4e00-\u9fff]+)', vi)
    if m:  # nghĩa chỉ trỏ sang từ khác -> lấy nghĩa của từ đó
        alt = next((clean(d) for _, _, d in ced.get(m[1], []) if clean(d) and not re.match('biến thể|xem ', clean(d))), '')
        vi = alt or vi
    if raw in ADD: trad, h, vi = ADD[raw]
    if not h and len(w) == 1: h = FIX.get(trad or w) or FIX.get(w) or ''
    rows.append([raw, py, pos, lv, trad if trad != w else '', h, vi])
open(R / 'data/dict.tsv', 'w', encoding='utf8').write('\n'.join('\t'.join(r) for r in rows) + '\n')
print(len(rows), 'từ; thiếu nghĩa', sum(1 for r in rows if not r[6]), '; thiếu Hán Việt', sum(1 for r in rows if not r[5]))
print([r[0] for r in rows if not r[6]][:60])
