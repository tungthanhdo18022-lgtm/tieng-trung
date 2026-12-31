# Bộ chấm phát âm

Chạy hoàn toàn trong trình duyệt, tệp nặng 1,1 MB (`public/data/voice.bin`). Giọng của người học không được gửi đi đâu.

## Cách chấm

1. Cắt khoảng lặng, đổi tiếng nói thành đặc trưng âm thanh.
2. Một mạng nơ-ron nhỏ đoán phụ âm, vần và thanh điệu theo từng khoảnh khắc.
3. So câu cần đọc với các cách đọc gần giống (đổi một phụ âm, một vần hoặc một thanh). Câu đúng càng thắng rõ thì điểm càng cao.
4. Phần nào dưới 78 điểm thì web chỉ ra âm máy nghe thành gì và cách sửa.
5. Nếu tiếng thu khác hẳn câu mẫu hoặc quá nhỏ, web không chấm và mời đọc lại.

Điểm một âm tiết: phụ âm 30%, vần 33%, thanh điệu 37%. Âm tiết không có phụ âm đầu thì vần và thanh mỗi phần một nửa.

## Số đo

Đo trên giọng của một người Trung (Chen Wang, bộ audio-cmn) **không có trong dữ liệu huấn luyện**, đọc từng âm tiết rời. Lấy 480 âm tiết: một nửa để chọn ngưỡng, bảng dưới tính trên nửa còn lại. "Lỗi" được tạo bằng cách giữ nguyên tiếng đọc rồi yêu cầu máy chấm theo một âm khác gần giống.

| Phần chấm | Bắt được lỗi | Báo sai oan |
|---|---|---|
| Thanh điệu | 96% | 4% |
| Phụ âm đầu | 91% | 16% |
| Vần | 83% | 13% |
| Đuôi n / ng | 58% | 3% |

Khi trộn thêm tiếng ồn (tiếng nói lớn hơn tiếng ồn 12 dB, tính trên 120 âm tiết):

| Phần chấm | Bắt được lỗi | Báo sai oan |
|---|---|---|
| Thanh điệu | 93% | 3% |
| Phụ âm đầu | 69% | 12% |
| Vần | 81% | 14% |
| Đuôi n / ng | 41% | 3% |

## Điểm yếu đã biết

- **Đuôi n / ng:** máy bỏ sót nhiều lỗi. Web nhắc người học nghe mẫu rồi tự so.
- **q với j, shang với shan:** ở mẫu thử, máy chấm hai cách đọc bằng điểm nhau. Bài kiểm tra ghi hai cặp này là việc còn phải làm.
- **Chưa thử với người Việt.** Dữ liệu huấn luyện chủ yếu là giọng tổng hợp Kokoro, cộng một phần giọng người thật (Yue Tan). Giọng người học có thể cho kết quả khác bảng trên.
- **Chưa đo với câu dài do người thật đọc.** Bảng trên chỉ tính âm tiết rời.

Vì vậy điểm số là gợi ý để luyện, không thay được tai của giáo viên.

## Kiểm tra lại

```bash
npm test
```

Ngưỡng nằm ở hằng số `CAL` trong `src/lib/asr-core.mjs`.
