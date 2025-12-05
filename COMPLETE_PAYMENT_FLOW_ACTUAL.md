# 📖 FLOW BOOKING & PAYMENT - TOÀN BỘ QUÁ TRÌNH (CODE THỰC TẾ)

**Ngày cập nhật:** 07/11/2025  
**Nguồn:** Đọc từ code thực tế Frontend Angular & Backend documentation

---

## 🎯 TỔNG QUAN

Đây là flow **hoàn chỉnh** từ khi user tạo booking đến khi thanh toán xong, bao gồm:
1. User tạo booking (có thể dùng promotion)
2. Host approve booking
3. User thanh toán qua PayOS
4. PayOS gửi webhook về backend
5. Backend cập nhật status
6. User xem kết quả

---

## 📋 BƯỚC 1: TẠO BOOKING VỚI PROMOTION

### Người dùng thao tác:
1. Vào trang property detail
2. Chọn dates, số khách → Click "Đặt ngay"
3. Chuyển đến `/booking` (booking form)
4. Click "Tiếp tục" → Chuyển đến `/booking/select-promotion`
5. Chọn promotion (hoặc bỏ qua) → Click "Tạo booking"

### Frontend gọi API:
```
POST http://localhost:8080/bookings/create

Headers:
  Content-Type: application/json
  Authorization: Bearer <JWT_TOKEN>

Body:
{
  "userId": 1,
  "propertyId": 123,
  "checkIn": "2025-12-01T14:00:00",
  "checkOut": "2025-12-03T10:00:00",
  "numAdults": 2,
  "numChildren": 0,
  "num_infant": 0,
  "numPet": 0,
  "notes": "Ghi chú của khách",
  "promotionCode": "SUMMER2025",    // Optional - nếu user chọn
  "originalAmount": 2000000         // Required nếu có promotionCode
}
```

**Code:** `promotion-selection.component.ts` → `createBooking()` → `bookingService.createBooking()`

### Backend xử lý:
1. **Validate dates:** checkIn < checkOut, checkIn >= today
2. **Validate capacity:** numAdults <= maxAdults, etc.
3. **Check conflicts:** Tìm bookings CONFIRMED/PAID trùng dates
4. **Tính giá gốc:** `totalPrice = pricePerNight × nights`
5. **Nếu có promotionCode:**
   - Validate promotion còn hạn, user có quyền dùng
   - Calculate discount
   - **Lock promotion:** UserPromotion.status = INACTIVE, isLocked = true
   - Promotion.timesUsed++
   - Tạo PromotionUsage record
   - `totalPrice = totalPrice - discount`
6. **Tạo Booking:**
   - status = **PENDING** (chờ host approve)
   - totalPrice = giá sau discount (nếu có)
   - Lưu promotionCode vào booking
7. **Return booking**

### Response:
```json
{
  "code": 201,
  "message": "Booking request submitted successfully",
  "data": {
    "booking": {
      "id": 456,
      "userId": 1,
      "propertyId": 123,
      "checkIn": "2025-12-01T14:00:00",
      "checkOut": "2025-12-03T10:00:00",
      "totalPrice": 1800000,           // Đã trừ discount
      "status": "PENDING",
      "promotionCode": "SUMMER2025",   // Promotion đã dùng
      "originalAmount": 2000000,       // Giá gốc trước discount
      "discountApplied": 200000,       // Số tiền được giảm
      "createdAt": "2025-11-07T10:00:00"
    }
  }
}
```

### Frontend xử lý:
- Hiển thị success message: "Đã tạo booking với mã SUMMER2025! Tiết kiệm 200.000đ"
- Chờ 2 giây
- Redirect về `/orders` (my-bookings page)

**Code:** `promotion-selection.component.ts` line 326-370

### Lưu ý quan trọng:
- **Promotion đã được LOCK** ngay khi tạo booking
- UserPromotion.status = INACTIVE (không dùng được nữa)
- Nếu booking bị reject/cancel → Backend sẽ refund promotion
- Nếu thanh toán thành công → Promotion.status = USED (vĩnh viễn)

---

## 📋 BƯỚC 2: HOST APPROVE BOOKING

### Host thao tác:
1. Vào `/host-dashboard`
2. Xem tab "Pending Bookings"
3. Click "Preview" để xem conflicts
4. Click "Approve" để xác nhận

### Frontend gọi API:
```
PUT http://localhost:8080/bookings/456/approve?hostId=5

Headers:
  Authorization: Bearer <HOST_JWT_TOKEN>

Body: (empty)
```

**Code:** `host-dashboard.component.ts` → `approveBooking()` → `bookingService.approveBooking()`

### Backend xử lý:
1. **Validate:** Host owns property, booking status = PENDING
2. **Lock booking** (pessimistic locking để tránh race condition)
3. **Check conflicts lần nữa** (final check)
4. **Update booking:**
   - status = **CONFIRMED**
   - confirmedAt = now()
   - paymentDeadline = confirmedAt + 24 hours
5. **Auto-reject conflicts:**
   - Tìm các PENDING bookings khác trùng dates
   - Set status = REJECTED
   - **Refund promotion nếu có:**
     * UserPromotion.status = ACTIVE
     * UserPromotion.isLocked = false
     * Promotion.timesUsed--
     * Xóa PromotionUsage

### Response:
```json
{
  "code": 200,
  "message": "Booking approved successfully",
  "data": {
    "id": 456,
    "status": "CONFIRMED",
    "confirmedAt": "2025-11-07T10:30:00",
    "paymentDeadline": "2025-11-08T10:30:00",  // +24h
    "isPaymentExpired": false
  }
}
```

### Frontend xử lý:
- Hiển thị success message
- Reload booking list
- Booking chuyển sang tab "Confirmed"

### Lưu ý quan trọng:
- **User có 24 giờ** kể từ lúc confirmed để thanh toán
- Sau 24h, backend tự động cancel booking
- Promotion vẫn INACTIVE, chưa USED (chờ payment)

---

## 📋 BƯỚC 3: USER KHỞI TẠO THANH TOÁN

### User thao tác:
1. Vào `/orders` (my-bookings page)
2. Xem booking đã CONFIRMED
3. Thấy cảnh báo: "**Còn 23h 45m để thanh toán**" (màu vàng)
4. Click nút "**Thanh Toán**" (màu xanh lá, nổi bật)

### Logic hiển thị nút:
```typescript
// Code: my-bookings.component.ts line 578
canPay(booking: Booking): boolean {
  return booking.status === 'CONFIRMED' && !booking.isPaymentExpired;
}
```

**Giải thích:**
- Chỉ booking **CONFIRMED** mới có nút "Thanh toán"
- Nếu **PAID** → không có nút (chỉ có "Xem chi tiết")
- Nếu **isPaymentExpired = true** → không có nút (hết hạn)
- User có thể click nhiều lần nếu thanh toán thất bại → **RETRY tự động**

### Frontend gọi API:
```
POST http://localhost:8080/transactions/init

Headers:
  Content-Type: application/json
  Authorization: Bearer <JWT_TOKEN>

Body:
{
  "bookingId": 456,
  "paymentMethod": "PAYOS"
}
```

**Lưu ý:** KHÔNG CÓ `promotionCode` trong request! Promotion đã apply ở bước tạo booking.

**Code:** `my-bookings.component.ts` line 280-324 → `handlePayment()` → `bookingService.initPayment()`

### Backend xử lý:
1. **Tìm booking với ID = 456**
2. **Validate:**
   - Booking belongs to current user
   - status = CONFIRMED
   - paymentDeadline chưa quá
3. **Count retry attempts:**
   - Đếm số transactions với bookingId = 456
   - retryCount = 0 → lần đầu tiên
   - retryCount = 1 → retry lần 1
   - retryCount = 2 → retry lần 2
4. **Generate unique orderCode:**
   - Lần đầu: `orderCode = 456` (bookingId)
   - Retry 1: `orderCode = hash("456Retry1")` → VD: `456001`
   - Retry 2: `orderCode = hash("456Retry2")` → VD: `456002`
5. **Lấy thông tin promotion (nếu có):**
   - Tìm PromotionUsage với bookingId
   - Lấy discount amount, promotion code (chỉ để log/tracking)
6. **Gọi PayOS API:**
   ```
   POST https://api-merchant.payos.vn/v2/payment-requests
   Headers:
     x-client-id: <CLIENT_ID>
     x-api-key: <API_KEY>
   Body:
     {
       "orderCode": 456,  // hoặc 456001 nếu retry
       "amount": 1800000,  // booking.totalPrice (đã có discount)
       "description": "Thanh toan booking #456",
       "returnUrl": "http://yourapp.com/payment/success",
       "cancelUrl": "http://yourapp.com/payment/cancel"
     }
   ```
7. **Lưu Transaction:**
   - orderId = "456" (lần đầu) hoặc "456Retry1" (retry)
   - bookingId = 456
   - paymentStatus = "PENDING"
   - totalAmount = 1800000
   - paymentMethod = "PAYOS"
   - payUrl = <URL từ PayOS>
   - createdAt = now()

### Response từ Backend:
```json
{
  "code": 200,
  "message": "Payment initialized successfully",
  "data": {
    "transactionId": 789,
    "orderId": "456",
    "orderCode": 456,
    "amount": 1800000,
    "paymentMethod": "PAYOS",
    "expiresAt": "2025-11-07T11:45:00",  // +15 phút
    "payUrl": "https://pay.payos.vn/web/abc123xyz456"
  }
}
```

### Frontend xử lý:
```typescript
// Code: my-bookings.component.ts line 300-324
const paymentUrl = response.data?.payUrl || response.data?.paymentUrl;

if (response.code === 200 && paymentUrl) {
  console.log('✅ Payment URL received:', paymentUrl);
  
  // Redirect to PayOS after 500ms
  setTimeout(() => {
    window.location.href = paymentUrl;  // ← REDIRECT RA KHỎI APP
  }, 500);
}
```

**Kết quả:** Browser redirect đến `https://pay.payos.vn/web/abc123xyz456`

### Lưu ý quan trọng về RETRY:
- Nếu user cancel payment → quay về app → click "Thanh toán" lại
- Frontend gọi **CÙNG API** với **CÙNG REQUEST** (bookingId + paymentMethod)
- Backend **TỰ ĐỘNG** tạo orderCode mới → Tránh duplicate
- Frontend **KHÔNG CẦN** biết logic retry, chỉ gọi API bình thường

---

## 📋 BƯỚC 4: USER THANH TOÁN TRÊN PayOS

### User thao tác trên trang PayOS:
1. Chọn ngân hàng (VietcomBank, TechcomBank, etc.)
2. Scan QR code HOẶC nhập thông tin thẻ
3. Nhập OTP xác nhận
4. Hoàn tất thanh toán

### Trong lúc này:
- Frontend **RỜI KHỎI APP**, đang ở domain `pay.payos.vn`
- Backend **KHÔNG LÀM GÌ CẢ**, đợi webhook từ PayOS
- User thấy màn hình loading trên PayOS

### PayOS xử lý:
- Kết nối với ngân hàng
- Trừ tiền từ tài khoản user
- Lưu kết quả giao dịch
- **Chuẩn bị gửi webhook về backend**

---

## 📋 BƯỚC 5: PayOS GỬI WEBHOOK VỀ BACKEND

### ⚠️ QUAN TRỌNG: 
**Frontend KHÔNG LIÊN QUAN** đến bước này! Đây là giao tiếp trực tiếp PayOS → Backend.

### PayOS gửi POST request:
```
POST http://yourbackend.com/payment/webhook

Headers:
  Content-Type: application/json
  x-webhook-signature: <SIGNATURE_ĐỂ_VERIFY>

Body:
{
  "code": "00",
  "desc": "success",
  "success": true,
  "data": {
    "orderCode": 456,  // Hoặc 456001 nếu retry
    "amount": 1800000,
    "description": "Thanh toan booking #456",
    "accountNumber": "9704000000001",
    "reference": "FT25307123456",  // Mã giao dịch ngân hàng
    "transactionDateTime": "2025-11-07 10:45:30",
    "paymentLinkId": "pl_abc123",
    "code": "00",
    "desc": "Giao dịch thành công",
    "currency": "VND"
  },
  "signature": "9f8d7e6c5b4a3f2e1d0c9b8a7f6e5d4c"
}
```

### Backend xử lý webhook:
1. **Check test webhook:** Nếu data = null → return (PayOS test connection)

2. **Verify signature:**
   - Lấy tất cả fields trong data
   - Sort theo alphabet
   - Xử lý null → ""
   - Build string: `amount=1800000&code=00&desc=success&...`
   - Calculate HMAC SHA256 với checksumKey
   - So sánh với signature từ PayOS
   - **Nếu không khớp → throw exception (reject webhook)**

3. **Tìm transaction:**
   - Thử tìm theo orderId (VD: "456" hoặc "456Retry1")
   - Nếu không có → **FALLBACK:** Parse orderCode → bookingId, tìm transaction mới nhất
   - Nếu vẫn không có → return (bỏ qua webhook)

4. **Check đã xử lý chưa:**
   - Nếu transaction.paymentStatus = "SUCCESS" → return (đã xử lý, tránh duplicate)

5. **Nếu SUCCESS (code = "00"):**
   
   a. **Update transaction:**
   - paymentStatus = "SUCCESS"
   - accountNumber, reference, paymentLinkId từ webhook
   - transactionDateTime
   - webhookSignature
   - message = "Payment completed successfully"
   
   b. **Update booking:**
   - status = **PAID** ✅
   - paidAt = now()
   - Save booking
   
   c. **Mark promotion as USED (nếu có):**
   - Tìm PromotionUsage với bookingId
   - UserPromotion.status = **USED** ✅
   - UserPromotion.isLocked = true (vẫn locked, không thể refund)
   - Save UserPromotion
   
   d. **Log success** và return 200 OK

6. **Nếu FAILED (code != "00"):**
   
   a. **Update transaction:**
   - paymentStatus = "FAILED"
   - message = "Payment failed: <reason>"
   - webhookSignature
   
   b. **KHÔNG** thay đổi booking status (vẫn CONFIRMED)
   
   c. **KHÔNG** thay đổi promotion status (vẫn INACTIVE)
   
   d. **User có thể retry** (click lại nút "Thanh toán")

### Response về PayOS:
```json
{
  "code": "00",
  "message": "Webhook processed successfully"
}
```

### Lưu ý quan trọng:
- Webhook có thể đến **TRƯỚC** khi user redirect về app
- Webhook có thể **retry nhiều lần** (PayOS mechanism)
- Backend phải **idempotent** (xử lý nhiều lần không sao)
- Frontend **KHÔNG BAO GIỜ** gọi webhook API

---

## 📋 BƯỚC 6: PayOS REDIRECT USER VỀ APP

### PayOS tự động redirect:

**Nếu SUCCESS:**
```
GET http://yourapp.com/payment/success?
  orderCode=456&
  status=PAID&
  code=00&
  cancel=false&
  id=pl_abc123
```

**Nếu USER CANCEL:**
```
GET http://yourapp.com/payment/cancel?
  orderCode=456&
  status=CANCELLED&
  cancel=true
```

### Frontend component được load:

#### A. Payment Success Page

**Code:** `payment-success.component.ts`

```typescript
// Line 40-90: Parse URL parameters
ngOnInit(): void {
  this.route.queryParams.subscribe(params => {
    console.log('🔙 User returned from PayOS');
    
    // Parse orderCode từ URL
    const orderCodeParam = params['orderCode'];  // "456"
    this.bookingId = +orderCodeParam;  // 456
    
    const statusParam = params['status'];  // "PAID"
    const cancelParam = params['cancel'];  // "false"
    
    // Check if user cancelled
    if (cancelParam === 'true' || statusParam === 'CANCELLED') {
      this.showError = true;
      this.errorMessage = 'Payment was cancelled';
      return;
    }
    
    // Start polling to check status
    if (this.bookingId > 0) {
      this.startPolling();
    }
  });
}
```

**Lưu ý:** Component này KHÔNG gọi webhook! Chỉ parse URL và bắt đầu polling.

#### B. Start Polling

**Code:** `payment-success.component.ts` line 102-117

```typescript
startPolling(): void {
  console.log('🔄 Starting payment status polling...');
  
  // Check ngay lập tức
  this.checkPaymentStatus();
  
  // Sau đó check mỗi 2 giây
  this.pollingInterval = setInterval(() => {
    this.checkPaymentStatus();
  }, 2000);
}
```

**Mục đích:** Đợi webhook cập nhật backend xong, rồi mới lấy status mới nhất.

#### C. Polling API Call

**Frontend gọi API:**
```
GET http://localhost:8080/api/payment/status/456

Headers:
  Authorization: Bearer <JWT_TOKEN>
```

**Code:** `payment-success.component.ts` line 120-217

```typescript
checkPaymentStatus(): void {
  this.pollingAttempts++;  // 1, 2, 3, ...
  
  console.log(`🔍 Polling attempt ${this.pollingAttempts}/${this.maxPollingAttempts}`);
  
  this.paymentService.checkPaymentStatus(this.bookingId).subscribe({
    next: (response) => {
      if (response.data.bookingStatus === 'PAID') {
        // ✅ THÀNH CÔNG!
        this.isPolling = false;
        this.showSuccess = true;
        
        // Lưu thông tin để hiển thị
        this.amount = response.data.amount;
        this.originalAmount = response.data.originalAmount || this.amount;
        this.discountAmount = this.originalAmount - this.amount;
        this.promotionApplied = this.discountAmount > 0;
        this.transactionId = response.data.transactionId;
        
        // Dừng polling
        clearInterval(this.pollingInterval);
        
        console.log('🎉 Payment confirmed! Booking status: PAID');
        
      } else if (this.pollingAttempts >= 10) {
        // ⏱️ TIMEOUT sau 10 lần thử (20 giây)
        this.isPolling = false;
        this.showError = true;
        this.errorMessage = 'Payment đang xử lý. Vui lòng check lại sau.';
        clearInterval(this.pollingInterval);
        
        // Redirect về bookings sau 5 giây
        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 5000);
      }
      // Nếu chưa PAID và chưa timeout → Tiếp tục polling
    }
  });
}
```

**Response từ Backend:**
```json
{
  "code": 200,
  "message": "Success",
  "data": {
    "bookingId": 456,
    "bookingStatus": "PAID",  // ← Webhook đã update!
    "transactionStatus": "SUCCESS",
    "amount": 1800000,
    "originalAmount": 2000000,  // Nếu có promotion
    "discountAmount": 200000,   // Nếu có promotion
    "paidAt": "2025-11-07T10:45:35",
    "transactionId": "789",
    "orderCode": 456
  }
}
```

### Timeline thực tế:

```
T+0s   : User hoàn tất thanh toán trên PayOS
T+0.5s : PayOS gửi webhook → Backend
T+1s   : Backend xử lý webhook → Update booking status = PAID
T+1s   : PayOS redirect user về /payment/success?orderCode=456
T+1.5s : Frontend component load
T+1.5s : Start polling - Attempt #1
T+1.6s : GET /api/payment/status/456 → Response: status = PAID ✅
T+1.6s : Stop polling, hiển thị success screen
```

**Trường hợp webhook chậm:**
```
T+0s   : PayOS redirect user về app (webhook chưa đến)
T+0s   : Start polling - Attempt #1 → status = CONFIRMED (chưa PAID)
T+2s   : Polling - Attempt #2 → status = CONFIRMED
T+3s   : Webhook đến backend → Update status = PAID
T+4s   : Polling - Attempt #3 → status = PAID ✅ Done!
```

### Hiển thị Success Screen:

Màn hình hiển thị:
- ✅ Icon checkmark xanh lá
- "Thanh toán thành công!"
- Booking ID: #456
- Số tiền: 1.800.000 VND
- Nếu có promotion:
  - 🎉 "Đã tiết kiệm 200.000 VND với mã SUMMER2025!"
  - Giá gốc: 2.000.000 VND (gạch ngang)
  - Giảm giá: -200.000 VND
  - Thành tiền: 1.800.000 VND
- Transaction ID: 789
- Thời gian: 07/11/2025 10:45

**Code:** `payment-success.component.html` line 15-84

---

## 📋 BƯỚC 7: USER XEM BOOKING ĐÃ PAID

### User click "Xem đơn hàng":
- Navigate to `/orders` (my-bookings page)
- Booking hiện ở tab "**PAID**" (màu xanh lá)
- Status badge: "Đã thanh toán" với border xanh

### UI hiển thị:
- **KHÔNG CÒN** nút "Thanh toán" (đã paid rồi)
- **CHỈ CÓ** nút "Xem chi tiết"
- Nếu có promotion:
  - Badge "Tiết kiệm 200.000đ" màu xanh
  - Giá gốc gạch ngang
  - Giá final màu xanh lá

**Code logic:**
```typescript
// my-bookings.component.ts line 578
canPay(booking: Booking): boolean {
  return booking.status === 'CONFIRMED' && !booking.isPaymentExpired;
}
// → PAID booking không có nút vì status !== 'CONFIRMED'
```

---

## 🔄 FLOW KHI RETRY PAYMENT

### Scenario: User cancel payment lần đầu

1. **User vào PayOS → Click "Hủy"**
2. **PayOS redirect về:** `/payment/cancel?orderCode=456&cancel=true`
3. **Frontend hiển thị:**
   - ⚠️ "Thanh toán đã hủy"
   - "Booking của bạn vẫn còn hiệu lực"
   - Countdown 10 giây → Auto redirect về /orders

**Code:** `payment-cancel.component.ts`

4. **User về /orders:**
   - Booking vẫn **CONFIRMED** (không đổi)
   - Vẫn có nút "**Thanh toán**"
   - Vẫn thấy countdown: "Còn 22h 30m để thanh toán"

5. **User click "Thanh toán" lần nữa:**
   - Frontend gọi API: `POST /transactions/init { bookingId: 456 }`
   - Backend đếm transactions: retryCount = 1
   - Backend tạo orderCode mới: `456001` (khác lần 1)
   - Return payUrl mới
   - User redirect đến PayOS với URL mới

6. **User thanh toán thành công:**
   - PayOS webhook với `orderCode: 456001`
   - Backend tìm transaction theo orderId = "456Retry1"
   - Update booking → PAID
   - User về app → Polling → Success ✅

### Lưu ý:
- **Frontend chỉ gọi API bình thường**, không cần logic retry đặc biệt
- **Backend tự động handle** unique orderCode cho mỗi lần retry
- **User không thấy khác biệt**, chỉ thấy nút "Thanh toán" vẫn còn
- **Promotion vẫn INACTIVE** cho đến khi payment SUCCESS

---

## ⏱️ FLOW KHI TIMEOUT 24H

### Backend có PaymentTimeoutJob (chạy mỗi 15 phút):

1. **Tìm bookings hết hạn:**
   ```sql
   SELECT * FROM booking 
   WHERE status = 'CONFIRMED' 
   AND confirmed_at < (NOW() - INTERVAL 24 HOUR)
   ```

2. **Với mỗi booking:**
   
   a. **Tìm PromotionUsage** (nếu có)
   
   b. **Check UserPromotion.status:**
   - Nếu **USED** → KHÔNG refund (đã thanh toán rồi, webhook đã xử lý)
   - Nếu **INACTIVE** → **REFUND:**
     * UserPromotion.status = **ACTIVE** (có thể dùng lại)
     * UserPromotion.isLocked = false
     * Promotion.timesUsed-- (trả lại quota)
     * Xóa PromotionUsage record
   
   c. **Update booking:**
   - status = **CANCELLED**
   - cancelledAt = now()
   - cancelledBy = "system"
   - cancelReason = "Payment deadline expired (24h)"
   - isPaymentExpired = true

3. **Frontend tự động update:**
   - Khi user load `/orders` → Booking đã CANCELLED
   - Status badge: "Đã hủy" (màu đỏ)
   - Không còn nút "Thanh toán"
   - Có nút "Xóa" để xóa booking khỏi danh sách

### Lưu ý:
- **Frontend không làm gì**, chỉ hiển thị status mới từ backend
- **Backend tự động xử lý** timeout và refund
- **User sẽ nhận được email** thông báo booking bị cancel (nếu có email service)

---

## 📊 TÓM TẮT CÁC API CALLS

| Bước | API Endpoint | Method | Body | Response |
|------|-------------|--------|------|----------|
| 1. Tạo booking | `/bookings/create` | POST | userId, propertyId, dates, promotionCode, originalAmount | Booking with status=PENDING |
| 2. Host approve | `/bookings/{id}/approve?hostId={id}` | PUT | Empty | Booking with status=CONFIRMED, paymentDeadline |
| 3. Init payment | `/transactions/init` | POST | bookingId, paymentMethod | payUrl, orderCode, amount |
| 4. **PayOS webhook** | `/payment/webhook` | POST | orderCode, amount, signature | 200 OK |
| 5. Check status | `/api/payment/status/{id}` | GET | Empty | bookingStatus, amount, paidAt |

---

## 🔑 ĐIỂM QUAN TRỌNG

### 1. Promotion Flow:
- **Tạo booking:** Promotion = INACTIVE (locked)
- **Approve:** Không đổi
- **Payment SUCCESS:** Promotion = USED (vĩnh viễn)
- **Cancel/Timeout:** Promotion = ACTIVE (refund)

### 2. Retry Logic:
- Frontend gọi API bình thường, không biết retry
- Backend tự động tạo orderCode unique
- User chỉ cần click lại nút "Thanh toán"

### 3. Webhook vs Polling:
- **Webhook:** PayOS → Backend (cập nhật status)
- **Polling:** Frontend → Backend (check status đã update chưa)
- Frontend KHÔNG BAO GIỜ gọi webhook

### 4. Payment Deadline:
- **Frontend:** Hiển thị countdown "Còn Xh Ym"
- **Backend:** Tự động cancel sau 24h
- **Warning:** Màu đỏ khi còn < 2h

### 5. Button Logic:
- **CONFIRMED:** Có nút "Thanh toán" (màu xanh)
- **PAID:** KHÔNG có nút thanh toán, chỉ "Xem chi tiết"
- **Expired:** Không có nút gì

---

## ✅ CHECKLIST IMPLEMENTATION

### Frontend (Angular):
- [x] Promotion selection page
- [x] Create booking với promotionCode
- [x] Display promotion savings
- [x] Payment button cho CONFIRMED bookings
- [x] Payment deadline countdown (màu vàng/đỏ)
- [x] Payment init API call
- [x] Redirect to PayOS
- [x] Payment success page với polling
- [x] Payment cancel page
- [x] PAID status display
- [x] Retry logic (click lại nút)
- [x] Auto-refresh bookings

### Backend (Spring Boot):
- [x] Create booking với promotion validation
- [x] Lock promotion (INACTIVE)
- [x] Approve booking workflow
- [x] Init payment với retry support
- [x] PayOS integration
- [x] Webhook handler với signature verification
- [x] Transaction fallback logic
- [x] Update booking → PAID
- [x] Mark promotion → USED
- [x] Payment timeout scheduler
- [x] Refund promotion logic

---

**📌 File này được tạo dựa trên CODE THỰC TẾ, không tự đoán mò!**
