# DEKA Visual Lab — Signature Edition

Ứng dụng thiết kế background studio và chuẩn bị file in, với năm không gian **Design · Camera · Compose · Compare · Production**. Source này dành cho Worker của Site đang sử dụng; không phải một Node HTTP server độc lập.

## Wall Demo · giao diện chính

`/` và `/xuong-in/` chỉ còn **Mặt tường** và **Mockup camera**: đúng tỷ lệ nhập, căn bốn góc trên ảnh thật, mask giữ MC/bàn, Before/After và tải PNG demo. Không có AI/bảng điểm/grid trên màn hình chính. Công cụ in và dữ liệu cũ giữ tại `/production/`. [Workflow và giới hạn](docs/wall-demo.md).

## Lobby Studio · công cụ nâng cao

Mở `/production/`: sảnh dài nhiều vị trí MC, ba bố cục bất đối xứng, layer editor, texture theo kích thước thật, kiểm tra trang phục và nguồn SVG/layer. [Workflow và giới hạn](docs/lobby-studio.md).

## Final Production

Luồng mới nối redesign4K, layer nguồn/PNG từ Designer, grid AI tự tối ưu, batch Magnific có consent/resume, ghép master, kiểm tra và xuất TIFF. Grid xử lý có thể có hàng; **file in vẫn chỉ có dải đứng nguyên chiều cao**. Đặt4 panel kiểm tra khổ máy trước khi áp dụng.

Nguồn tham số có layer thật; ảnh phẳng dùng Auto Layers trong Magnific Designer rồi nhập PNG cùng khung. TIFF trình duyệt là RGB8 lossless; TIFF16 lớn dùng native disk-backed, checksum và một lần downsample Lanczos3 toàn master. [Hướng dẫn đầy đủ](docs/final-production.md).

## Build và kiểm tra trên Windows/macOS/Linux

Cài Node.js 24 trở lên, mở terminal tại thư mục chứa `package.json`:

```sh
npm ci
npm run build
npm test
```

Build không cần Python hoặc API key. `dist/server/index.js` chứa backend và các tài nguyên giao diện. `dist/build-manifest.json` ghi SHA256 của Worker, tài nguyên và ZIP print worker. Hosting dùng `.openai/hosting.json`; giữ nguyên danh tính Site khi cập nhật Site hiện tại.

Các bài kiểm tra dùng native canvas và DOM giả lập; chúng không thay thế kiểm tra trình duyệt/WebGL hoặc camera thật. Kết quả lần chạy gần nhất nằm ở `.reports/checks.json`. Fixture được tạo trong thư mục tạm của hệ điều hành, dùng chung cho bộ ghi Node và bộ đọc Python, rồi xóa khi kiểm tra thành công.

Three.js đã được bundle và lưu trong source. Chỉ cần build lại bundle khi sửa `scripts/renderer-build/entry.mjs` hoặc cập nhật dependency:

```sh
npm ci --prefix scripts/renderer-build
npm run build:renderer
npm run build
```

## Chức năng và giới hạn thực tế

- Sáu họ kiến trúc; mỗi session tạo ba ý tưởng khác cấu trúc. Phản biện và tinh chỉnh cục bộ dùng quy tắc; điểm là heuristic và giữ trống tiêu chí chưa có bằng chứng.
- Camera dùng kích thước, pose, HFOV hoặc sensor/focal length/crop. Mockup 2D và cảnh WebGL/PBR tách riêng; thông số chưa được hiệu chuẩn độc lập.
- Compose nhận ảnh MC/bàn, PNG alpha hoặc mask, props, ảnh Before và master. App không tự khôi phục vật thể hoặc phản xạ kính bị thiếu trong ảnh.
- Compare có thanh trượt Before/After, dùng cùng camera và ánh sáng cho các concept.
- Production chỉ tạo **dải đứng nguyên chiều cao**, mặc định cao **2,4 m**. Giữ geometryVersion của dự án cũ. Bleed, mí, lề máy và dải số là các phần riêng; nội dung mí dùng chung tọa độ pixel.
- Xuất PNG, PDF RGB có ICC và page boxes, TIFF RGB8 trong trình duyệt; có luồng PSD/source layers trước đây. Native exporter tạo TIFF RGB16/CMYK16 từ master đúng kích thước, đọc lại pixel và so mí. Không có chứng nhận PDF/X, BigTIFF hoặc chất lượng hình ảnh tự động.
- Adobe Firefly: tạo master, structure reference tùy chọn, fill vùng chọn, kiểm tra OAuth. Magnific: tạo ảnh và Precision upscale. Gemini: sáu góc nhìn chuyên gia trong một yêu cầu phân tích. Tất cả cần quyền API tương ứng và sự đồng ý rõ trong giao diện trước tác vụ trả phí.
- Chia tile AI là kế hoạch xử lý riêng với dải in. Không có hàng đợi GPU phân tán tự chạy hoặc cam kết rằng upscale tạo được chi tiết thật còn thiếu.

Chi tiết: [Signature](docs/signature-edition.md), [Production](docs/deka-production.md), [Adobe](docs/adobe-api.md), [Native exporter](native-print/README.txt).

## Sao lưu và chuyển máy

Dùng nút ZIP dự án trong Signature. Gói chứa `project.json`, state, ảnh đang tham chiếu, **ảnh nguồn Production đang hoạt động** và `backup-manifest.json`. Nội dung trùng byte được lưu một lần. Manifest báo rõ nguồn nào còn thiếu; app không gọi bản sao thiếu nguồn là hoàn chỉnh.

Để khôi phục: giải nén ZIP, mở `project.json`, nạp lại file tại `productionSource.path` trong Production và các ảnh trong Compose/References theo manifest. App kiểm tra SHA256 trước khi liên kết lại ảnh và mô hình in. ZIP là bản sao lưu có hướng dẫn, chưa phải chức năng nhập ZIP một bước. Khi IndexedDB hoặc localStorage đầy, ảnh có thể chỉ còn trong phiên; tải ZIP trước khi đóng tab.

## Kiểm tra file in bằng công cụ độc lập

Cài Python 3.10+ và ImageMagick 7 (`magick` trên PATH). Tạo môi trường Python và cài dependency kiểm tra:

```sh
python -m venv .venv
```

Windows PowerShell:

```powershell
.\.venv\Scripts\python.exe -m pip install -r tests/requirements.txt
$env:DEKA_PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
npm run check:native
```

macOS/Linux:

```sh
.venv/bin/python -m pip install -r tests/requirements.txt
DEKA_PYTHON="$PWD/.venv/bin/python" npm run check:native
```

Bộ kiểm tra đọc lại TIFF16, ICC, kích thước vật lý, pixel vùng core/mí, PDF boxes và layer/alpha PSD. Lệnh này tạo fixture nhỏ; không xuất một wall master thương mại hoặc gọi AI trả phí.

## API và triển khai

Worker cần R2 binding `BUCKET` và secret `APP_ENCRYPTION_KEY` (32 byte base64). Giữ secret ổn định; thay khóa không kèm migration sẽ làm mất khả năng giải mã credential đã lưu. Khóa provider được nhập ở **Kết nối API**, mã hóa AES-GCM và phân tách theo người dùng. Giữ API key, ảnh khách hàng và file `.env` ngoài Git. Subscription giao diện Adobe/Gemini/Magnific không mặc nhiên bao gồm API entitlement.

CMYK qua HTTP cần print worker riêng sau HTTPS, `PRINT_ENGINE_URL`, `PRINT_ENGINE_TOKEN` và ICC nhà in. [Hướng dẫn worker](print-worker/README.md). Native TIFF16 là một luồng CLI riêng; giữ master gốc và dùng thư mục output mới cho mỗi phiên bản.

`npm run clean` chỉ dọn `__pycache__`, `.DS_Store` và `Thumbs.db`. Lệnh giữ source, ảnh, profile, exporter, skill, dependency và output của người dùng. Gói print worker tải từ app chỉ lấy bốn file trong allowlist; không gom cả thư mục hoặc cấu hình cá nhân.
