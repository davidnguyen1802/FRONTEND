# 📖 BOOKING PAYMENT FLOW - TOÀN BỘ QUÁ TRÌNH

**Phiên bản:** Final (sau merge signature)  
**Ngày:** 06/11/2025  
**Đọc từ:** Code thực tế, không đoán mò

---

## 🎯 TỔNG QUAN FLOW

```
1. User tạo booking (với/không promotion)
   ↓
2. Host approve booking
   ↓
3. User init payment → nhận payment URL
   ↓
4. User thanh toán trên PayOS
   ↓
5. PayOS gửi webhook về server
   ↓
6. Server xử lý webhook → cập nhật booking status
   ↓
7. User được redirect về success/cancel page
```

---

## 📝 CHI TIẾT TỪNG BƯỚC

### BƯỚC 1: TẠO BOOKING

#### API Call:
```
POST /bookings/create
Headers: Authorization: Bearer {token}
Body: {
  "userId": 1,
  "propertyId": 123,
  "checkIn": "2025-12-01T14:00:00",
  "checkOut": "2025-12-03T10:00:00",
  "numAdults": 2,
  "numChildren": 0,
  "num_infant": 0,
  "numPet": 0,
  "promotionCode": "WELCOME20",  // Optional
  "notes": "..."
}
```

#### Backend xử lý (BookingServiceImp.createBooking):

1. **Lấy user từ token** (SecurityUtil)
2. **Validate dates:**
   - checkIn < checkOut
   - checkIn >= hôm nay
3. **Tìm property** trong database
4. **Validate capacity:**
   - numAdults <= property.maxAdults
   - numChildren <= property.maxChildren
   - numInfant <= property.maxInfants
   - numPet <= property.maxPets
5. **Check conflict:**
   - Tìm bookings CONFIRMED/PAID trùng dates
   - PENDING không block (chưa confirmed)
6. **Tính giá:**
   - nights = days between checkIn và checkOut
   - totalPrice = pricePerNight × nights
7. **Nếu có promotionCode:**
   - Validate promotion (còn hạn, đủ điều kiện)
   - Lock UserPromotion (status = INACTIVE, isLocked = true)
   - Promotion.timesUsed++
   - Tính discount: totalPrice = totalPrice - discount
   - Tạo PromotionUsage record
8. **Tạo Booking:**
   - status = PENDING (id=6)
   - Lưu vào database

#### Response:
```json
{
  "code": 201,
  "message": "Booking request submitted successfully. Waiting for host approval.",
  "data": {
    "id": 456,
    "status": "PENDING",
    "totalPrice": 1800000,
    "promotionApplied": "WELCOME20",
    "discountAmount": 200000,
    ...
  }
}
```

#### Promotion state sau bước này:
- UserPromotion: **INACTIVE + locked**
- Promotion: **timesUsed tăng**

---

### BƯỚC 2: HOST APPROVE

#### API Call:
```
PUT /bookings/456/approve?hostId=5
Headers: Authorization: Bearer {host_token}
```

#### Backend xử lý (BookingServiceImp.approveBooking):

1. **Validate:**
   - Host owns property
   - Booking status = PENDING
2. **Lock booking** (pessimistic locking)
3. **Check conflicts lần nữa** (race condition)
4. **Update booking:**
   - status = CONFIRMED (id=7)
   - confirmedAt = now()
5. **Auto-reject conflicts:**
   - Tìm bookings PENDING khác trùng dates
   - Set status = REJECTED (id=11)
   - Refund promotion nếu có

#### Response:
```json
{
  "code": 200,
  "message": "Booking approved successfully",
  "data": {
    "id": 456,
    "status": "CONFIRMED",
    "confirmedAt": "2025-11-06T10:30:00",
    "paymentDeadline": "2025-11-07T10:30:00"  // +24h
  }
}
```

#### Lúc này:
- Booking: **CONFIRMED**, chờ thanh toán trong 24h
- Promotion: vẫn **INACTIVE + locked**

---

### BƯỚC 3: INIT PAYMENT

#### API Call:
```
POST /transactions/init
Headers: Authorization: Bearer {token}
Body: {
  "bookingId": 456,
  "paymentMethod": "PAYOS"
}
```

#### Backend xử lý (TransactionServiceImp.initPayment):

1. **Tìm booking** với details
2. **Validate:**
   - Booking belongs to current user
   - status = CONFIRMED
   - Payment deadline chưa quá (< 24h)
3. **Count retry attempts:**
   - Đếm số transactions cho booking này
   - retryCount = 0 → lần đầu
   - retryCount = 1 → retry lần 1
   - retryCount = 2 → retry lần 2
4. **Generate orderCode:**
   - Lần đầu: `"456"` (bookingId)
   - Retry 1: `"456Retry1"`
   - Retry 2: `"456Retry2"`
5. **Lấy promotion info** (nếu có):
   - Tìm PromotionUsage
   - Lấy discount amount, promotion code
6. **Gọi PayOS** (PayOSServiceImp.createPaymentForBooking):
   
   a. Build PayOS request:
   ```json
   {
     "orderCode": 456,  // hoặc hash("456Retry1")
     "amount": 1800000,
     "description": "Thanh Toan 456",
     "items": [{
       "name": "Luxury Villa Da Lat",
       "price": 900000,
       "quantity": 2,  // số nights
       "unit": "night"
     }],
     "returnUrl": "http://localhost:8080/payment-success.html",
     "cancelUrl": "http://localhost:8080/payment-cancel.html",
     "signature": "abc123..."
   }
   ```
   
   b. POST request tới PayOS API:
   ```
   POST https://api-merchant.payos.vn/v2/payment-requests
   Headers:
     x-client-id: {clientId}
     x-api-key: {apiKey}
   ```
   
   c. PayOS response:
   ```json
   {
     "code": "00",
     "data": {
       "checkoutUrl": "https://pay.payos.vn/web/abc123",
       "paymentLinkId": "pl_abc123",
       "accountNumber": "9704000000001",
       "accountName": "NGUYEN VAN A",
       ...
     }
   }
   ```

7. **Lưu Transaction:**
   - orderId = orderCode ("456" hoặc "456Retry1")
   - paymentStatus = "PENDING"
   - payUrl = checkoutUrl
   - totalAmount = finalPrice (sau discount)
   - promotionCode = "WELCOME20"
   - discountAmount = 200000

#### Response về frontend:
```json
{
  "code": 201,
  "message": "Payment initialized successfully",
  "data": {
    "transactionId": 789,
    "orderId": "456",
    "payUrl": "https://pay.payos.vn/web/abc123",
    "amount": 1800000,
    "paymentMethod": "PAYOS",
    "expiresAt": "2025-11-06T11:45:00"  // +15 phút
  }
}
```

#### Frontend xử lý:
```javascript
// Redirect user tới PayOS payment page
window.location.href = response.data.payUrl;
```

---

### BƯỚC 4: USER THANH TOÁN TRÊN PayOS

#### User thao tác:
1. Browser redirect tới PayOS page
2. User chọn ngân hàng
3. User scan QR code hoặc nhập thông tin thẻ
4. Xác nhận thanh toán

#### PayOS xử lý:
- Xử lý giao dịch với ngân hàng
- Lưu kết quả (SUCCESS/FAILED)

---

### BƯỚC 5: PayOS GỬI WEBHOOK

#### PayOS gửi POST request tới server:
```
POST http://your-server.com/webhooks/payos
Content-Type: application/json
Body: {
  "code": "00",  // "00" = success
  "desc": "success",
  "success": true,
  "data": {
    "orderCode": 456,
    "amount": 1800000,
    "description": "Thanh Toan 456",
    "accountNumber": "9704000000001",
    "reference": "FT25306ABC123",
    "transactionDateTime": "2025-11-06 10:45:30",
    "paymentLinkId": "pl_abc123",
    "code": "00",
    "desc": "Giao dịch thành công",
    "counterAccountBankId": "970407",
    "counterAccountBankName": "Techcombank",
    "counterAccountName": "NGUYEN VAN A",
    "counterAccountNumber": "19036035304018",
    "virtualAccountName": "CONG TY ABC",
    "virtualAccountNumber": "9704000000001",
    "currency": "VND"
  },
  "signature": "9f8d7e6c5b4a3f2e1d0c9b8a7f6e5d4c3b2a1f0e"
}
```

---

### BƯỚC 6: SERVER XỬ LÝ WEBHOOK

#### Backend xử lý (PaymentWebhookServiceImp.processWebhook):

1. **Check test webhook:**
   - Nếu data = null → return (PayOS test connection)

2. **Check success status:**
   ```java
   boolean isSuccess = "00".equals(code) || success == true
   ```

3. **✅ VERIFY SIGNATURE (ĐÃ ENABLE):**
   
   a. Lấy tất cả fields từ webhook data
   b. Sort alphabetically (TreeMap)
   c. Xử lý null/'null'/'undefined' → ""
   d. Build string: `key1=value1&key2=value2&...`
   e. Calculate HMAC SHA256 với checksumKey
   f. So sánh với signature từ PayOS
   g. Nếu không khớp → throw exception

4. **Tìm transaction:**
   
   a. Thử tìm theo orderId:
   ```java
   Transaction t = findByOrderId("456")
   ```
   
   b. Nếu không tìm thấy → **FALLBACK:**
   - Parse orderCode thành Integer (456)
   - Tìm theo bookingId
   - Nếu tìm thấy → fix orderId = "456"
   
   c. Nếu vẫn không tìm thấy → return (bỏ qua webhook)

5. **Check đã xử lý chưa:**
   ```java
   if (transaction.paymentStatus == "SUCCESS") {
     return; // Đã xử lý rồi, bỏ qua
   }
   ```

6. **Nếu SUCCESS:**
   
   a. Update transaction:
   - paymentStatus = "SUCCESS"
   - accountNumber, reference, paymentLinkId...
   - transactionDateTime
   - webhookSignature
   - message = "Payment completed successfully"
   
   b. Update booking:
   - status = **PAID** (id=8) ✅
   - Save booking
   
   c. **Mark promotion as USED:**
   - Tìm PromotionUsage
   - UserPromotion.status = **USED** (id=12) ✅
   - isLocked = true (vẫn locked)
   - Save UserPromotion
   
   d. Log success

7. **Nếu FAILED:**
   
   a. Update transaction:
   - paymentStatus = "FAILED"
   - message = "Payment failed: ..."
   - webhookSignature
   
   b. **KHÔNG** thay đổi booking status
   
   c. **KHÔNG** thay đổi promotion status
   
   d. Log warning
   
   e. User có thể retry (gọi lại /transactions/init)

#### Kết quả:
- Transaction: **SUCCESS** hoặc **FAILED**
- Booking: **PAID** (nếu success) hoặc vẫn **CONFIRMED** (nếu failed)
- Promotion: **USED** (nếu success) hoặc vẫn **INACTIVE** (nếu failed)

---

### BƯỚC 7: REDIRECT USER

#### PayOS redirect user về:

**Nếu SUCCESS:**
```
GET http://localhost:8080/payment-success.html?
  orderCode=456&
  status=PAID&
  cancel=false
```

Frontend hiển thị:
- ✅ Thanh toán thành công
- Booking ID: 456
- Số tiền: 1.800.000 VND
- Trạng thái: PAID

**Nếu CANCELLED (user hủy):**
```
GET http://localhost:8080/payment-cancel.html?
  orderCode=456&
  status=CANCELLED&
  cancel=true
```

Frontend hiển thị:
- ⚠️ Thanh toán đã bị hủy
- Bạn có thể thử lại
- Button: "Thanh toán lại"

**Nếu FAILED (lỗi):**
```
GET http://localhost:8080/payment-cancel.html?
  orderCode=456&
  status=CANCELLED&
  cancel=true
```

Frontend hiển thị:
- ❌ Thanh toán thất bại
- Lý do: ...
- Button: "Thử lại"

---

## 🔄 FLOW KHI RETRY PAYMENT

### User bấm "Thanh toán lại":

1. **Frontend gọi lại:**
   ```javascript
   POST /transactions/init { bookingId: 456 }
   ```

2. **Backend xử lý:**
   - Count transactions: retryCount = 1
   - OrderCode = "456Retry1" ✅
   - Tạo Transaction mới với orderId = "456Retry1"
   - Gọi PayOS với orderCode mới
   - Return payUrl mới

3. **User thanh toán lại:**
   - Redirect tới PayOS
   - Thanh toán với orderCode = "456Retry1"

4. **PayOS webhook:**
   - orderCode = "456Retry1" (khác lần 1!)
   - Tìm transaction theo orderId = "456Retry1"
   - Xử lý như bình thường

**Kết quả:**
- Database có 2 transactions:
  - Transaction #1: orderId="456", status="FAILED"
  - Transaction #2: orderId="456Retry1", status="SUCCESS"
- Booking: **PAID**
- Promotion: **USED**

---

## ⏱️ FLOW KHI TIMEOUT 24H

### PaymentTimeoutJob chạy (mỗi 15 phút):

1. **Tìm bookings expired:**
   ```sql
   SELECT * FROM booking 
   WHERE status = 'CONFIRMED' 
   AND confirmed_at < (NOW() - INTERVAL 24 HOUR)
   ```

2. **Với mỗi booking:**
   
   a. Tìm PromotionUsage
   
   b. Check UserPromotion.status:
   - Nếu **USED** → KHÔNG refund (đã thanh toán rồi)
   - Nếu **INACTIVE** → Refund:
     * UserPromotion.status = ACTIVE
     * UserPromotion.isLocked = false
     * Promotion.timesUsed--
     * Xóa PromotionUsage
   
   c. Update booking:
   - status = CANCELLED (id=10)
   - cancelledAt = now()
   - cancelledBy = "system"
   - cancelReason = "Payment deadline expired (24h)"

---

## 📊 STATE DIAGRAM - PROMOTION

```
[User claim promotion]
    ↓
ACTIVE + unlocked
    ↓
[Tạo booking]
    ↓
INACTIVE + locked
    ↓
    ├─→ [Payment SUCCESS] → USED + locked (KHÔNG THỂ REFUND)
    │
    ├─→ [Cancel/Timeout trước payment] → ACTIVE + unlocked (REFUND)
    │
    └─→ [Payment FAILED] → INACTIVE + locked (vẫn có thể retry/cancel)
```

---

## 📊 STATE DIAGRAM - BOOKING

```
PENDING (user tạo, chờ host approve)
    ↓
    ├─→ [Host approve] → CONFIRMED
    │                        ↓
    │                        ├─→ [Payment SUCCESS] → PAID
    │                        │                         ↓
    │                        │                         └─→ [After checkout] → COMPLETED
    │                        │
    │                        ├─→ [Payment FAILED] → vẫn CONFIRMED (retry được)
    │                        │
    │                        └─→ [Timeout 24h] → CANCELLED
    │
    └─→ [Host reject] → REJECTED
```

---

## 🔐 SECURITY - SIGNATURE VERIFICATION

### Cách PayOS tạo signature:

1. Lấy **TẤT CẢ** fields trong webhook data
2. Xử lý null: `null` hoặc `'null'` hoặc `'undefined'` → `""`
3. Sort alphabetically theo key
4. Build string: `amount=1800000&code=00&desc=success&...`
5. HMAC SHA256 với checksumKey
6. Convert thành hex string

### Server verify:

1. Làm y hệt như PayOS
2. So sánh signature
3. Nếu khớp → accept webhook
4. Nếu không khớp → reject (throw exception)

**✅ ĐÃ ENABLE** trong code hiện tại!

---

## 🎯 CÁC CASE ĐẶC BIỆT

### Case 1: User cancel giữa chừng trên PayOS
- PayOS redirect về cancelUrl
- Webhook **KHÔNG** được gửi
- Transaction vẫn PENDING
- Booking vẫn CONFIRMED
- User có thể retry

### Case 2: Mất mạng khi thanh toán
- PayOS vẫn xử lý nếu bank đã trừ tiền
- Webhook vẫn được gửi
- Server vẫn update booking → PAID
- User check lại booking status để biết

### Case 3: Webhook gửi 2 lần (PayOS retry)
- Lần 1: Update thành công
- Lần 2: Check transaction.status == "SUCCESS" → return early
- Không bị duplicate

### Case 4: OrderId null (data cũ)
- Webhook không tìm thấy transaction
- **FALLBACK:** Parse orderCode thành bookingId
- Tìm theo bookingId
- Fix orderId cho lần sau

### Case 5: Signature không khớp
- Webhook bị reject
- Throw exception
- PayOS sẽ retry sau
- Log error để debug

---

## 📝 CHECKLIST IMPLEMENTATION

### Backend:
- [x] API create booking với promotion
- [x] API approve booking (host)
- [x] API init payment với retry support
- [x] PayOS integration với unique orderCode
- [x] Webhook handler với signature verification
- [x] Transaction fallback logic
- [x] Promotion USED status
- [x] Payment timeout scheduler
- [x] Refund promotion logic

### Database:
- [x] Status USED (id=12)
- [x] Transaction.orderId indexed
- [x] PromotionUsage table

### Security:
- [x] Signature verification enabled
- [x] HMAC SHA256 với checksumKey
- [x] Handle null fields correctly

### Frontend:
- [x] Payment button redirect tới payUrl
- [x] Success page nhận orderCode
- [x] Cancel page với retry button
- [x] Error handling

---

**Tất cả flow đã được implement và test!** ✅

