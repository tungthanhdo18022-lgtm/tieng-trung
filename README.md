# Hán Mỗi Ngày

**Mở web: https://tungthanhdo18022-lgtm.github.io/tieng-trung/**

Web học tiếng Trung cho người Việt bắt đầu từ con số 0, theo chuẩn HSK 3.0 (đề cương 11/2025, thi từ 7/2026). Toàn bộ hướng dẫn bằng tiếng Việt. Không cần tài khoản, không có máy chủ: tiến độ và giọng nói nằm trên máy người học.

## Có gì bên trong

- **Hôm nay học gì, học thế nào.** Mỗi ngày web xếp sẵn việc theo số phút bạn có: ôn từ sắp quên, sửa âm hay sai, học chặng mới, tự nói. Việc nào cũng ghi lý do và cách làm.
- **Lộ trình đầy đủ.** 7 bài nhập môn (pinyin, thanh điệu, cách viết chữ), 15 bài HSK 1, 10 bài HSK 2, 20 chủ đề từ vựng HSK 3. Biết trước ngày học xong, có thể chỉnh theo ngày thi.
- **Bài giảng chi tiết.** Mỗi bài có giảng từ vựng theo nhóm, ngữ pháp kèm công thức, ba dạng câu, lỗi người Việt hay mắc, và bài tập ngay bên dưới.
- **Sửa phát âm.** Đọc vào micro, AI chạy ngay trong trình duyệt chấm từng phụ âm, vần, thanh điệu, vẽ đường giọng của bạn cạnh giọng mẫu và chỉ cách đặt môi lưỡi để sửa.
- **Kho 11.000 từ HSK 1–9.** Pinyin, nghĩa Việt, âm Hán Việt, phồn thể, giọng đọc, cách viết từng nét. Từ HSK 1–3 có thêm câu ví dụ, mẹo nhớ và lịch ôn.
- **Ôn tập ngắt quãng (FSRS)** tính riêng ba mặt của mỗi từ: đọc, nghe, tự nói ra.
- **15 tình huống đóng vai**, thư viện bài đọc ngắn, góc đối chiếu Việt–Trung, sổ câu sai, thi thử HSK 1 và 2 theo cấu trúc mới, đề bù cho phần sai.
- **Học không cần mạng**, chế độ yên lặng, cỡ chữ lớn, giao diện tối, sao lưu ra tệp, giao bài qua đường link.
- **Nghe và nói**: 15 tình huống, mỗi tình huống đi qua nghe ý, nghe chép 4 mức, nhắc lại và nói đuổi, tự đáp khi tắt vai, tổng kết. Thêm 5 đoạn nghe để làm việc, kể lại, hỏi lại và sửa hiểu lầm. Người học có thể tạo bài từ đoạn âm thanh của mình, chỉ lưu trên máy.

## Chạy trên máy

Cần Node.js 22 trở lên.

```bash
npm install
```

```bash
npm run dev
```

Dựng bản đưa lên mạng (kết quả nằm trong thư mục `dist`):

```bash
npm run build
```

## Đưa lên GitHub Pages

1. Tài khoản GitHub miễn phí chỉ mở được Pages cho kho **Public**. Kho đang để Private thì vào **Settings → General**, kéo xuống cuối trang, chọn **Change visibility**.
2. Vào **Settings → Pages**, mục **Source** chọn **GitHub Actions**. Để ở "Deploy from a branch" thì trang sẽ trắng.
3. Vào tab **Actions**, mở lần chạy gần nhất rồi bấm **Re-run all jobs**.
4. Từ đó mỗi lần đẩy code lên nhánh `main`, web tự kiểm tra nội dung rồi tự cập nhật.

Micro chỉ hoạt động trên địa chỉ `https://` (GitHub Pages có sẵn) hoặc `localhost`.

## Sửa nội dung bài học

Nội dung nằm trong thư mục `content/`, là tệp chữ thường, mở bằng trình soạn thảo nào cũng được. Sửa xong thì chạy:

```bash
npm run content
```

Lệnh này kiểm tra pinyin, từ vượt cấp, đáp án trùng, thiếu câu ví dụ, rồi dựng lại dữ liệu trong `public/data`. Câu mới chưa có tệp đọc sẽ dùng giọng của trình duyệt.

| Thư mục | Nội dung |
|---|---|
| `content/hsk1`, `hsk2`, `hsk3` | Bài học và chủ đề từ vựng |
| `content/guide` | Phần giảng nhóm từ |
| `content/exam` | Ngân hàng câu hỏi thi thử |
| `content/scenes.txt`, `free.txt`, `read.txt`, `viettrung.txt` | Đóng vai, tự trả lời, bài đọc, góc Việt–Trung |
| `content/chuan.json` | Bảng đối chiếu đề cương HSK 3.0 |
| `src/lib/plan.ts` | Cách web xếp lịch mỗi ngày |
| `src/lib/asr-core.mjs` | Bộ chấm phát âm |

## Kiểm tra

```bash
npm test
```

## Giới hạn cần biết

- Bài giảng, câu ví dụ và đề thi thử được soạn với sự trợ giúp của AI và kiểm tra tự động. **Chưa có giáo viên bản ngữ duyệt từng câu.**
- Điểm phát âm là ước tính của một mô hình nhỏ. Số đo cụ thể ghi trong `docs/cham-phat-am.md`.
- HSK 3 mới có phần từ vựng; HSK 4–9 mới có kho từ để tra.
- Web độc lập, không thuộc đơn vị tổ chức thi HSK.

Nguồn dữ liệu và giấy phép: xem [NGUON.md](NGUON.md).
- Nhận xét nhịp nói (hụt âm, ngắt giữa cụm, chậm dần) là ước lượng. Thử trên câu mẫu tổng hợp: bắt đúng 28/28 chỗ ngắt sai, báo nhầm 3/75 câu đọc đúng. Chưa thử với giọng người học thật.
- Câu trong phần Nghe và nói dùng giọng máy, chưa có giáo viên duyệt. Nội dung ở `content/nghenoi.txt`.
