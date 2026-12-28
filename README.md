# Bài thực hành 4 và 6

| Thư mục | Cổng | Database | Thay đổi |
|---|---|---|---|
| auth-service (bài 2) | 3000 | – | giữ nguyên |
| product-service (bài 3) | 3001 | product_db | thêm cột `cost`, bật CORS |
| order-service (bài 4) | 3002 | order_db (tự tạo) | mới, kèm giao diện bài 6 |
| report-service (bài 5) | 3003 | report_db | bật CORS |

## Chạy
1. Bật MySQL, tạo database: `CREATE DATABASE product_db; CREATE DATABASE report_db;`
2. Trong `report-service`, chép `.env.example` thành `.env`. Sửa mật khẩu MySQL nếu khác `123456`
   (order-service đọc biến môi trường DB_PASSWORD, product-service sửa trong `src/app.module.ts`).
3. Mở 4 terminal, mỗi thư mục chạy `npm install`, rồi:
   - auth-service: `node server.js`
   - product-service: `npm start`
   - order-service: `npm start`
   - report-service: `npm start`
4. Mở http://localhost:3002, đăng nhập `admin` / `MTIzNDU2` (đúng chuỗi này, theo bài 2).

## Kiểm thử bằng Postman
1. `POST :3000/login` `{"userName":"admin","password":"MTIzNDU2"}`, lấy accessToken,
   chọn Authorization > Bearer Token cho các request cổng 3002 và 3003.
2. `POST :3001/products` `{"name":"Chuột","description":"x","price":100,"cost":60,"quantity":10}`
3. `GET :3001/products`
4. `POST :3002/orders` `{"customer_name":"An","customer_email":"an@x.vn","items":[{"product_id":1,"quantity":2}]}`
   (chỉ kiểm tra tồn kho và tạo đơn, chưa thêm mặt hàng)
5. `POST :3002/order_items` `{"order_id":1,"product_id":1,"quantity":2}` (giá lấy từ service sản phẩm)
6. `PUT :3001/products/1` `{"quantity":8}`
7. `PUT :3002/orders/1` `{"status":"completed"}`
8. `POST :3003/reports/orders` `{"orderId":1}`
9. `POST :3003/reports/products` `{"orderReportId":1,"productId":1}` (orderReportId là id trả về ở bước 8)
10. `GET :3003/reports/orders`, `/reports/orders/1`, `/reports/products`, `/reports/products/1`

## Ghi chú
- Đề ghi bảng `other_items`, ở đây đặt là `order_items` cho khớp API.
- Sản phẩm cũ có `cost = 0`, cần `PUT` giá gốc trước khi tạo báo cáo.
- Chỉ đơn `pending` mới sửa được. Giao diện hoàn kho khi bấm Hủy (chỉ đúng nếu đơn đã trừ kho).
- Quy trình gọi nhiều service không có transaction: nếu lỗi giữa chừng, cần kiểm tra lại đơn và tồn kho.
