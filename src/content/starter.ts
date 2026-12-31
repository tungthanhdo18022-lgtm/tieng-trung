/** Khoá nhập môn cho người chưa biết gì: 7 bài Pinyin và chữ Hán */
export type Quiz = { q: string; say?: string; a: string[]; why: string };
export type Block =
  | { k: 'text'; h: string; p: string }
  | { k: 'tones' }
  | { k: 'sounds'; h: string; kind: 'i' | 'f'; ids: string[] }
  | { k: 'pairs'; ids: string[] }
  | { k: 'table'; h: string; head: string[]; rows: string[][]; note?: string }
  | { k: 'say'; h: string; p?: string; items: [string, string, string][] }
  | { k: 'strokes'; h: string; p?: string; items: { c: string; name: string; how: string }[] }
  | { k: 'order'; h: string; items: { rule: string; c: string; how: string }[] }
  | { k: 'radicals'; h: string; p?: string; items: [string, string, string, string][] };
export type Starter = {
  id: string; no: number; title: string; sub: string; goals: string[]; mins: number; blocks: Block[];
  listen: { tone?: string[]; pair?: [string, string][] }; speak: string[]; quiz: Quiz[];
};
export const STARTER: Starter[] = [
  {
    id: 'p0-1', no: 1, title: 'Bốn thanh điệu', sub: 'Phần quan trọng nhất, học trước tiên', mins: 25,
    goals: ['Hiểu một âm tiết tiếng Trung gồm những gì', 'Nghe và đọc được 4 thanh cùng thanh nhẹ', 'Biết thanh nào giống, thanh nào khác dấu tiếng Việt'],
    blocks: [
      { k: 'text', h: 'Tin vui cho người Việt', p: 'Tiếng Việt cũng có thanh điệu nên bạn có lợi thế rất lớn so với người Anh, người Mỹ. Bạn chỉ cần chỉnh lại độ cao cho đúng kiểu tiếng Trung.\nPinyin là cách viết âm tiếng Trung bằng chữ cái Latinh. Mỗi chữ Hán đọc thành **một** âm tiết, gồm ba phần: **thanh mẫu** (phụ âm đầu), **vận mẫu** (phần vần) và **thanh điệu** (dấu).\nVí dụ: **hǎo** (tốt) = h + ao + thanh 3.' },
      { k: 'tones' },
      { k: 'text', h: 'Cách luyện trong 5 phút', p: '1. Bấm nghe từng thanh hai lần, nhìn đường cong để thấy giọng lên hay xuống.\n2. Dùng tay vẽ đường cong trong không khí khi đọc theo. Tay lên thì giọng lên.\n3. Đọc liền bốn thanh: mā má mǎ mà.\n4. Sang phần "Nói thử" bên dưới, thu giọng và xem đường giọng của bạn có trùng với mẫu không.' },
      { k: 'say', h: 'Sai thanh là sai nghĩa', p: 'Cùng là "ma" và "mai", đổi thanh là thành từ khác.', items: [['妈', 'ma1', 'mẹ'], ['马', 'ma3', 'ngựa'], ['骂', 'ma4', 'mắng'], ['买', 'mai3', 'mua'], ['卖', 'mai4', 'bán'], ['汤', 'tang1', 'canh'], ['糖', 'tang2', 'đường, kẹo']] },
    ],
    listen: { tone: ['ma1', 'ma2', 'ma3', 'ma4', 'ba1', 'ba2', 'ba3', 'ba4', 'da1', 'da2', 'da3', 'da4', 'yi1', 'yi2', 'yi3', 'yi4', 'hao3', 'mai4', 'ni3', 'shu1'] },
    speak: ['ma1', 'ma2', 'ma3', 'ma4', 'ba4', 'hao3'],
    quiz: [
      { q: 'Thanh nào cao và phẳng như ngân một nốt nhạc?', a: ['Thanh 1', 'Thanh 2', 'Thanh 3', 'Thanh 4'], why: 'Thanh 1 giữ nguyên độ cao từ đầu đến cuối.' },
      { q: 'Trong câu nói nhanh, điều quan trọng nhất của thanh 3 là gì?', a: ['Giọng xuống thật thấp', 'Giọng vòng lên thật cao', 'Đọc thật to', 'Đọc thật nhanh'], why: 'Trọng tâm của thanh 3 là thấp. Đoạn vòng lên chỉ nghe rõ khi đọc riêng một âm.' },
      { q: 'Âm tiết hǎo gồm những phần nào?', a: ['h + ao + thanh 3', 'ha + o + thanh 3', 'hao + thanh 2', 'h + a + o'], why: 'Thanh mẫu h, vận mẫu ao, thanh 3.' },
      { q: 'Dấu nào là thanh 4?', a: ['mà', 'má', 'mā', 'mǎ'], why: 'Dấu đi xuống (\\) là thanh 4: giọng rơi từ cao xuống thấp.' },
    ],
  },
  {
    id: 'p0-2', no: 2, title: 'Phụ âm dễ và nguyên âm đơn', sub: 'b p m f · d t n l · g k h', mins: 25,
    goals: ['Đọc 11 thanh mẫu đầu tiên', 'Phân biệt âm bật hơi và không bật hơi', 'Đọc a o e i u ü, đặc biệt là e và ü'],
    blocks: [
      { k: 'text', h: 'Cái bẫy lớn nhất: mặt chữ', p: 'Chữ pinyin trông giống tiếng Việt nhưng đọc khác. **d đọc là "t"**, **t đọc là "th"**, **g đọc là "c"**, **b gần như "p"**. Hãy học bằng tai trước, nhìn chữ sau.' },
      { k: 'text', h: 'Bài tập tờ giấy', p: 'Cầm một tờ giấy mỏng trước miệng 5 cm.\nĐọc **p, t, k**: giấy phải bay lên vì có hơi bật mạnh.\nĐọc **b, d, g**: giấy đứng yên.\nĐây là cách kiểm tra nhanh nhất mà không cần ai sửa.' },
      { k: 'sounds', h: 'Âm môi', kind: 'i', ids: ['b', 'p', 'm', 'f'] },
      { k: 'sounds', h: 'Âm đầu lưỡi', kind: 'i', ids: ['d', 't', 'n', 'l'] },
      { k: 'sounds', h: 'Âm cuống lưỡi', kind: 'i', ids: ['g', 'k', 'h'] },
      { k: 'sounds', h: 'Sáu nguyên âm đơn', kind: 'f', ids: ['a', 'o', 'e', 'i', 'u', 'v'] },
      { k: 'pairs', ids: ['hoi', 'nl'] },
    ],
    listen: { pair: [['ba4', 'pa4'], ['da1', 'ta1'], ['gan1', 'kan1'], ['bao3', 'pao3'], ['dui4', 'tui4'], ['ge1', 'ke1'], ['nan2', 'lan2'], ['ni3', 'li3'], ['lu4', 'lv4'], ['nu3', 'nv3'], ['bi3', 'pi3'], ['du2', 'tu2']] },
    speak: ['pa2', 'ba1', 'ta1', 'da4', 'ke4', 'he1', 'nv3', 'li3'],
    quiz: [
      { q: 'Chữ d trong pinyin (ví dụ dà) đọc giống âm nào tiếng Việt?', a: ['t trong "ta"', 'đ trong "đa"', 'd trong "da"', 'th trong "tha"'], why: 'd đọc như "t" nhẹ, cổ không rung.' },
      { q: 'Đọc âm nào thì tờ giấy trước miệng phải bay?', a: ['p', 'b', 'd', 'g'], why: 'p, t, k là các âm bật hơi mạnh.' },
      { q: 'Âm e đứng một mình trong hē (uống) đọc gần giống gì?', a: ['ơ / ưa', 'e trong "me"', 'ê trong "mê"', 'i'], why: 'e trong pinyin nằm giữa "ơ" và "ưa", môi không tròn.' },
      { q: 'Muốn đọc ü, bạn làm thế nào?', a: ['Đọc "i" rồi chúm tròn môi', 'Đọc "u" rồi cười', 'Đọc "uy" thật nhanh', 'Đọc "ư"'], why: 'Lưỡi của i cộng môi của u.' },
    ],
  },
  {
    id: 'p0-3', no: 3, title: 'Ba nhóm âm khó nhất', sub: 'j q x · z c s · zh ch sh r', mins: 30,
    goals: ['Đặt lưỡi đúng cho ba nhóm', 'Nghe ra sự khác nhau giữa chúng', 'Biết vì sao si không đọc là "xi"'],
    blocks: [
      { k: 'text', h: 'Nhớ bằng vị trí đầu lưỡi', p: '**j q x**: đầu lưỡi ở sau răng DƯỚI, miệng cười dẹt.\n**z c s**: đầu lưỡi sát răng TRÊN, lưỡi thẳng.\n**zh ch sh r**: đầu lưỡi CUỘN lên vòm miệng.\nBa nhóm này chỉ khác nhau ở chỗ đặt đầu lưỡi. Đọc chậm, dừng ở tư thế lưỡi hai giây rồi mới phát ra âm.' },
      { k: 'sounds', h: 'Nhóm miệng cười', kind: 'i', ids: ['j', 'q', 'x'] },
      { k: 'sounds', h: 'Nhóm lưỡi thẳng', kind: 'i', ids: ['z', 'c', 's'] },
      { k: 'sounds', h: 'Nhóm cong lưỡi', kind: 'i', ids: ['zh', 'ch', 'sh', 'r'] },
      { k: 'sounds', h: 'Chữ i đặc biệt', kind: 'f', ids: ['ii', 'iii'] },
      { k: 'pairs', ids: ['zhz', 'jzh'] },
      { k: 'text', h: 'Người miền nào dễ sai chỗ nào?', p: 'Người miền Bắc thường đọc zh ch sh thành thẳng lưỡi, vì "tr" và "ch", "s" và "x" đã nhập làm một. Người miền Trung và miền Nam có sẵn "tr", "s" cong lưỡi nên nhóm này dễ hơn.\nCả ba miền đều cần tập c và q vì tiếng Việt không có hai âm này.' },
    ],
    listen: { pair: [['zhi1', 'zi1'], ['shi4', 'si4'], ['ji1', 'zhi1'], ['xi1', 'shi1'], ['qi1', 'chi1'], ['chi2', 'ci2'], ['ji1', 'qi1'], ['zai4', 'cai4'], ['shan1', 'san1'], ['xiao3', 'shao3'], ['zhu1', 'chu1'], ['zhao3', 'zao3']] },
    speak: ['zhi1', 'chi1', 'shi4', 'zi4', 'ci2', 'si4', 'xi1', 'qi1', 'ji1', 're4'],
    quiz: [
      { q: 'Khi đọc x, đầu lưỡi đặt ở đâu?', a: ['Sau răng dưới', 'Chạm răng trên', 'Cuộn lên vòm miệng', 'Giữa hai hàm răng'], why: 'j q x: đầu lưỡi ở sau răng dưới, miệng cười.' },
      { q: 'sì (bốn) đọc gần giống gì?', a: ['xư', 'xi', 'si', 'xơ'], why: 'Sau z c s, chữ i đọc như "ư".' },
      { q: 'Âm nào cong lưỡi và bật hơi mạnh?', a: ['ch', 'zh', 'q', 's'], why: 'ch là bản bật hơi của zh.' },
      { q: 'Chữ c trong cài (món ăn) đọc thế nào?', a: ['Xì "ts" bật hơi', 'c như "ca"', 'k như "kha"', 'x như "xa"'], why: 'c trong pinyin luôn là âm xì bật hơi, không bao giờ là "c/k".' },
    ],
  },
  {
    id: 'p0-4', no: 4, title: 'Vần kép và vần mũi', sub: 'ai ei ao ou · an ang en eng in ing', mins: 30,
    goals: ['Đọc hết các vần còn lại', 'Không bị mặt chữ lừa ở iu, ui, un, ian', 'Phân biệt đuôi n và đuôi ng'],
    blocks: [
      { k: 'sounds', h: 'Vần kép cơ bản', kind: 'f', ids: ['ai', 'ei', 'ao', 'ou'] },
      { k: 'table', h: 'Bốn vần "viết một đằng, đọc một nẻo"', head: ['Viết', 'Thật ra là', 'Đọc gần như', 'Ví dụ'], rows: [['iu', 'iou', 'i-âu', 'liù (sáu)'], ['ui', 'uei', 'uây', 'shuǐ (nước)'], ['un', 'uen', 'uân', 'chūn (xuân)'], ['ian', 'ien', 'i-en', 'tiān (trời)']], note: 'Pinyin viết tắt cho gọn. Khi đọc phải thêm lại âm đã bị giấu.' },
      { k: 'sounds', h: 'Vần bắt đầu bằng i', kind: 'f', ids: ['ia', 'ie', 'iao', 'iu', 'ian', 'in', 'iang', 'ing', 'iong'] },
      { k: 'sounds', h: 'Vần bắt đầu bằng u', kind: 'f', ids: ['ua', 'uo', 'uai', 'ui', 'uan', 'un', 'uang'] },
      { k: 'sounds', h: 'Vần bắt đầu bằng ü', kind: 'f', ids: ['ve', 'van', 'vn'] },
      { k: 'sounds', h: 'Vần mũi: n và ng', kind: 'f', ids: ['an', 'ang', 'en', 'eng', 'ong', 'er'] },
      { k: 'pairs', ids: ['ng', 'u'] },
    ],
    listen: { pair: [['shan1', 'shang1'], ['ren2', 'reng2'], ['xin1', 'xing1'], ['jin1', 'jing1'], ['qian2', 'qiang2'], ['guan1', 'guang1'], ['fen1', 'feng1'], ['zhu1', 'ju1'], ['shu1', 'xu1'], ['duo1', 'dou1'], ['xie4', 'xue4'], ['wu3', 'yu3']] },
    speak: ['liu4', 'shui3', 'tian1', 'xue2', 'ting1', 'zhong1', 'huang2', 'yuan2'],
    quiz: [
      { q: 'liù (sáu) đọc gần giống gì?', a: ['li-âu', 'liu', 'li-u', 'lêu'], why: 'iu là viết tắt của iou nên đọc "i-âu".' },
      { q: 'tiān (trời) đọc gần giống gì?', a: ['thi-en', 'thi-an', 'ti-an', 'tiên (không bật hơi)'], why: 't bật hơi như "th", ian đọc "i-en".' },
      { q: 'zhōng (giữa) có vần giống vần nào tiếng Việt?', a: ['ung', 'ong', 'ông', 'uông'], why: 'ong trong pinyin đọc như "ung", không ngậm môi ở cuối.' },
      { q: 'Kết thúc âm "ang", đầu lưỡi có chạm lợi không?', a: ['Không, cuống lưỡi nâng lên', 'Có, chạm lợi trên', 'Có, chạm răng dưới', 'Mím môi lại'], why: 'Đuôi n mới chạm lợi. Đuôi ng dùng cuống lưỡi.' },
    ],
  },
  {
    id: 'p0-5', no: 5, title: 'Biến điệu khi nói', sub: 'nǐ hǎo đọc thành "ní hǎo"', mins: 25,
    goals: ['Đọc đúng hai thanh 3 đứng cạnh nhau', 'Biết khi nào 不 và 一 đổi thanh', 'Đọc thanh nhẹ và âm uốn lưỡi 儿'],
    blocks: [
      { k: 'text', h: 'Vì sao phải đổi thanh?', p: 'Để nói cho trôi chảy. Hai thanh 3 đứng cạnh nhau rất khó đọc nên người Trung đổi thanh thứ nhất thành thanh 2. Mặt chữ vẫn viết thanh 3, chỉ khi nói mới đổi.' },
      { k: 'table', h: 'Ba quy tắc cần nhớ', head: ['Gặp', 'Đọc thành', 'Ví dụ'], rows: [['thanh 3 + thanh 3', 'thanh 2 + thanh 3', 'nǐ hǎo → ní hǎo'], ['不 bù + thanh 4', 'bú', 'bù shì → bú shì'], ['一 yī + thanh 4', 'yí', 'yī gè → yí gè'], ['一 yī + thanh 1, 2, 3', 'yì', 'yī bēi → yì bēi'], ['一 khi đếm, số thứ tự', 'giữ yī', 'dì yī (thứ nhất)']], note: 'Trong web này, 不 và 一 đã được viết sẵn theo cách đọc thật để bạn khỏi phải nhẩm.' },
      { k: 'say', h: 'Nghe và đọc theo', items: [['你好', 'ni3.hao3', 'xin chào'], ['很好', 'hen3.hao3', 'rất tốt'], ['不是', 'bu2.shi4', 'không phải'], ['不好', 'bu4.hao3', 'không tốt'], ['一个', 'yi2.ge5', 'một cái'], ['一起', 'yi4.qi3', 'cùng nhau'], ['水果', 'shui3.guo3', 'hoa quả']] },
      { k: 'text', h: 'Thanh nhẹ', p: 'Một số âm không có dấu, đọc ngắn và nhẹ, ví dụ âm thứ hai trong bàba (bố), xièxie (cảm ơn), hay các từ de, le, ma, ne. Hãy nghĩ đến âm "mà" lướt nhanh cuối câu tiếng Việt.' },
      { k: 'say', h: 'Từ có thanh nhẹ và đuôi 儿', items: [['爸爸', 'ba4.ba5', 'bố'], ['谢谢', 'xie4.xie5', 'cảm ơn'], ['朋友', 'peng2.you5', 'bạn'], ['哪儿', 'nar3', 'ở đâu'], ['一点儿', 'yi4.dianr3', 'một chút'], ['玩儿', 'wanr2', 'chơi']] },
      { k: 'text', h: 'Đuôi 儿 (r)', p: 'Người Bắc Kinh hay thêm âm "r" cong lưỡi vào cuối từ. Chữ 儿 không tạo thành âm tiết riêng mà dính vào âm trước. Âm n hoặc i ở cuối thường bị nuốt mất: yìdiǎnr đọc gần như "yì diǎr".' },
    ],
    listen: { tone: ['ni3', 'hao3', 'bu2', 'bu4', 'yi1', 'yi2', 'yi4', 'shi4', 'ge4', 'qi3', 'lao3', 'shui3', 'guo3', 'xie4', 'peng2'] },
    speak: ['ni3.hao3', 'hen3.hao3', 'bu2.shi4', 'yi4.qi3', 'xie4.xie5', 'shui3.guo3'],
    quiz: [
      { q: 'nǐ hǎo khi nói thật ra đọc thế nào?', a: ['ní hǎo', 'nǐ háo', 'nì hǎo', 'nī hǎo'], why: 'Thanh 3 trước thanh 3 đổi thành thanh 2.' },
      { q: '不 trong 不是 (shì, thanh 4) đọc là gì?', a: ['bú', 'bù', 'bǔ', 'bū'], why: 'Trước thanh 4, 不 đổi thành thanh 2.' },
      { q: '一 trong 一起 (qǐ, thanh 3) đọc là gì?', a: ['yì', 'yí', 'yī', 'yǐ'], why: 'Trước thanh 1, 2, 3 thì 一 đọc yì.' },
      { q: 'Âm thứ hai của 爸爸 đọc thế nào?', a: ['Ngắn và nhẹ', 'Thanh 4 mạnh', 'Kéo dài, lên cao', 'Bỏ hẳn'], why: 'Đó là thanh nhẹ.' },
    ],
  },
  {
    id: 'p0-6', no: 6, title: 'Quy tắc viết Pinyin và gõ chữ', sub: 'Đọc đúng phụ đề, gõ được chữ Hán', mins: 20,
    goals: ['Biết khi nào i, u, ü viết thành y, w, yu', 'Đặt dấu thanh đúng chỗ', 'Cài bàn phím và gõ được chữ đầu tiên'],
    blocks: [
      { k: 'table', h: 'Khi không có phụ âm đầu', head: ['Vần', 'Viết thành', 'Ví dụ'], rows: [['i, in, ing', 'yi, yin, ying', 'yī (một), yīn (âm u)'], ['ia, ie, iao, iu, ian', 'ya, ye, yao, you, yan', 'yào (muốn), yǒu (có)'], ['u', 'wu', 'wǔ (năm)'], ['ua, uo, uai, ui, uan, un', 'wa, wo, wai, wei, wan, wen', 'wǒ (tôi), wèn (hỏi)'], ['ü, üe, üan, ün', 'yu, yue, yuan, yun', 'yuè (tháng), yuán (đồng)']], note: 'y và w không phải âm mới, chỉ là cách viết khi vần đứng một mình.' },
      { k: 'text', h: 'Hai chấm của ü biến mất', p: 'Sau **j, q, x, y** không bao giờ có âm "u" thật, nên người ta bỏ hai chấm cho gọn: **qù** (đi) đọc là "q + ü", **xué** (học) đọc là "x + üe".\nSau **n, l** thì phải giữ hai chấm vì có cả hai âm: **nǔ** (cố gắng) khác **nǚ** (nữ).' },
      { k: 'text', h: 'Dấu thanh đặt ở đâu?', p: 'Có **a** hoặc **e** thì đặt trên a, e: hǎo, xiè.\nCó **ou** thì đặt trên o: gǒu.\nCòn lại đặt trên nguyên âm cuối: liù, shuǐ, guó.' },
      { k: 'text', h: 'Gõ chữ Hán trên điện thoại và máy tính', p: '**iPhone**: Cài đặt → Cài đặt chung → Bàn phím → Thêm bàn phím → Tiếng Trung (giản thể) → Pinyin.\n**Android (Gboard)**: Cài đặt bàn phím → Ngôn ngữ → Thêm → Tiếng Trung giản thể → Pinyin.\n**Windows / Mac**: Cài đặt ngôn ngữ → thêm Chinese (Simplified) → Pinyin.\nGõ pinyin không dấu, ví dụ **nihao**, rồi chọn 你好. Âm ü gõ bằng phím **v**: 女 gõ là **nv**.' },
    ],
    listen: { pair: [['nu3', 'nv3'], ['lu4', 'lv4'], ['yu2', 'wu2'], ['you3', 'yao3'], ['yue4', 'ye4'], ['yuan2', 'yan2'], ['wen4', 'yun4'], ['wei4', 'wai4'], ['xu1', 'xi1'], ['qu4', 'qi4']] },
    speak: ['wo3', 'you3', 'yue4', 'yuan2', 'wen4', 'xue2'],
    quiz: [
      { q: 'Vần iou đứng một mình viết thế nào?', a: ['you', 'yiu', 'iou', 'yo'], why: 'Không có phụ âm đầu thì i đổi thành y và viết đủ: you.' },
      { q: 'Chữ u trong qù (đi) đọc là âm gì?', a: ['ü', 'u', 'ư', 'uy tách hai âm'], why: 'Sau j q x y, chữ u luôn là ü.' },
      { q: 'Vần "ie" với thanh 4 viết đúng là gì?', a: ['xiè', 'xìe', 'xíè', 'xie`'], why: 'Có e thì dấu đặt trên e.' },
      { q: 'Muốn gõ chữ 女 (nǚ) thì gõ gì?', a: ['nv', 'nu', 'ny', 'nuu'], why: 'Bàn phím dùng phím v thay cho ü.' },
    ],
  },
  {
    id: 'p0-7', no: 7, title: 'Chữ Hán viết thế nào?', sub: 'Nét, thứ tự nét và bộ thủ', mins: 30,
    goals: ['Nhận ra 8 nét cơ bản', 'Viết đúng thứ tự nét', 'Hiểu bộ thủ giúp đoán nghĩa như thế nào'],
    blocks: [
      { k: 'text', h: 'Chữ Hán không phải bức tranh ngẫu nhiên', p: 'Chữ nào cũng ghép từ vài nét quen, và phần lớn chữ gồm một phần **gợi nghĩa** cộng một phần **gợi âm**. Ví dụ 妈 (mẹ) = 女 (phụ nữ, gợi nghĩa) + 马 (mǎ, gợi âm). Biết cách ghép thì học chữ như chơi xếp hình.' },
      { k: 'strokes', h: 'Tám nét cơ bản', p: 'Bấm vào từng chữ để xem nét chạy.', items: [{ c: '一', name: 'Nét ngang (横 héng)', how: 'Từ trái sang phải' }, { c: '十', name: 'Nét sổ (竖 shù)', how: 'Từ trên xuống dưới' }, { c: '八', name: 'Nét phẩy (撇 piě)', how: 'Từ trên phải xuống dưới trái' }, { c: '人', name: 'Nét mác (捺 nà)', how: 'Từ trên trái xuống dưới phải' }, { c: '六', name: 'Nét chấm (点 diǎn)', how: 'Chấm ngắn, ấn xuống' }, { c: '我', name: 'Nét hất (提 tí)', how: 'Từ dưới trái hất lên phải' }, { c: '小', name: 'Nét móc (钩 gōu)', how: 'Cuối nét hất nhẹ thành móc' }, { c: '口', name: 'Nét gập (折 zhé)', how: 'Đi ngang rồi gập xuống' }] },
      { k: 'order', h: 'Bảy quy tắc thứ tự nét', items: [{ rule: 'Ngang trước, sổ sau', c: '十', how: 'Nét ngang rồi đến nét sổ' }, { rule: 'Phẩy trước, mác sau', c: '人', how: 'Bên trái trước, bên phải sau' }, { rule: 'Trên trước, dưới sau', c: '三', how: 'Viết từ nét trên cùng' }, { rule: 'Trái trước, phải sau', c: '你', how: 'Viết xong 亻 rồi mới sang phần bên phải' }, { rule: 'Ngoài trước, trong sau', c: '月', how: 'Viết khung rồi mới viết ruột' }, { rule: 'Vào nhà rồi mới đóng cửa', c: '国', how: 'Nét ngang đáy viết cuối cùng' }, { rule: 'Giữa trước, hai bên sau', c: '小', how: 'Nét giữa trước, rồi trái, rồi phải' }] },
      { k: 'radicals', h: '16 bộ thủ gặp nhiều nhất', p: 'Thấy bộ là đoán được nhóm nghĩa.', items: [['氵', 'thủy', 'nước', '河 sông, 洗 rửa'], ['亻', 'nhân', 'người', '你 bạn, 他 anh ấy'], ['口', 'khẩu', 'miệng', '吃 ăn, 喝 uống'], ['女', 'nữ', 'phụ nữ', '妈 mẹ, 姐 chị'], ['讠', 'ngôn', 'lời nói', '说 nói, 语 ngôn ngữ'], ['扌', 'thủ', 'tay', '打 đánh, 找 tìm'], ['木', 'mộc', 'cây, gỗ', '桌 bàn, 椅 ghế'], ['艹', 'thảo', 'cây cỏ', '茶 trà, 花 hoa'], ['忄', 'tâm', 'cảm xúc', '忙 bận, 快 vui, nhanh'], ['辶', 'sước', 'đi lại', '这 này, 远 xa'], ['饣', 'thực', 'đồ ăn', '饭 cơm, 饿 đói'], ['日', 'nhật', 'mặt trời, thời gian', '明 sáng, 时 giờ'], ['火', 'hỏa', 'lửa', '烧 đốt, 炒 xào'], ['钅', 'kim', 'kim loại', '钱 tiền, 银 bạc'], ['宀', 'miên', 'mái nhà', '家 nhà, 室 phòng'], ['纟', 'mịch', 'sợi tơ', '红 đỏ, 给 cho']] },
      { k: 'text', h: 'Nên luyện viết bao nhiêu?', p: 'HSK 1 chỉ cần nhận mặt chữ. Từ HSK 2 đề thi mới yêu cầu viết 100 chữ đơn giản. Vì vậy mỗi bài trong web chỉ cho bạn viết khoảng 6 chữ, đủ để nhớ lâu mà không ngán.' },
    ],
    listen: { tone: ['shi2', 'ren2', 'san1', 'ni3', 'yue4', 'guo2', 'xiao3', 'kou3'] },
    speak: ['yi1', 'er4', 'san1', 'si4', 'wu3'],
    quiz: [
      { q: 'Chữ 国 viết nét nào sau cùng?', a: ['Nét ngang đáy khung', 'Nét sổ bên trái', 'Phần bên trong', 'Nét gập trên phải'], why: 'Vào nhà rồi mới đóng cửa: viết ruột xong mới đóng đáy.' },
      { q: 'Thấy bộ 氵 thì chữ thường liên quan đến gì?', a: ['Nước', 'Lửa', 'Cây cỏ', 'Lời nói'], why: '氵 là ba chấm thủy: nước.' },
      { q: 'Trong chữ 妈 (mā, mẹ), phần nào gợi âm?', a: ['马 (mǎ)', '女 (nǚ)', 'Cả hai', 'Không phần nào'], why: '女 gợi nghĩa phụ nữ, 马 gợi âm "ma".' },
      { q: 'Viết chữ 十 theo thứ tự nào?', a: ['Ngang rồi sổ', 'Sổ rồi ngang', 'Tùy ý', 'Từ dưới lên'], why: 'Ngang trước, sổ sau.' },
    ],
  },
];
