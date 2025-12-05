# 📊 PHÂN TÍCH SO SÁNH: FLOW MỚI vs CODE THỰC TẾ

**Ngày:** 06/11/2025  
**So sánh:** COMPLETE_BOOKING_PAYMENT_FLOW.md vs Code thực tế Frontend Angular

---

## 🎯 TÓM TẮT NHANH

| Bước | Flow mới (Backend) | Code Frontend hiện tại | Trạng thái |
|------|-------------------|------------------------|-----------|
| 1. Tạo booking với promotion | ✅ Đầy đủ | ✅ Đầy đủ | ✅ **KHỚP** |
| 2. Host approve | ✅ Đầy đủ | ✅ Đầy đủ | ✅ **KHỚP** |
| 3. Init payment | ✅ Đơn giản hóa (no promotion) | ✅ Đơn giản hóa | ✅ **KHỚP** |
| 4. User thanh toán PayOS | ✅ Đầy đủ | ✅ Redirect | ✅ **KHỚP** |
| 5. PayOS webhook | ✅ Có signature verify | ❌ Frontend không liên quan | ✅ **ĐÚNG** |
| 6. Booking → PAID | ✅ Auto update | ❌ Frontend không xử lý | ⚠️ **POLLING** |
| 7. Redirect về frontend | ✅ Đầy đủ | ✅ Parse orderCode | ✅ **KHỚP** |
| **RETRY PAYMENT** | ✅ orderCode="456Retry1" | ❌ **CHƯA CÓ** | ❌ **THIẾU** |
| **TIMEOUT 24H** | ✅ Auto cancel + refund | ❌ **CHƯA CÓ** | ❌ **THIẾU** |

---

## 📋 CHI TIẾT TỪNG BƯỚC

### ✅ BƯỚC 1: TẠO BOOKING - KHỚP HOÀN TOÀN

#### Flow mới yêu cầu:
```typescript
POST /bookings/create
Body: {
  propertyId, checkIn, checkOut, numAdults, numChildren, 
  num_infant, numPet, notes,
  promotionCode: "WELCOME20",  // Optional
  originalAmount: 2000000      // Required if promotion
}

Backend xử lý:
1. Validate promotion
2. Lock UserPromotion (INACTIVE + locked)
3. Calculate discount
4. booking.totalPrice = originalAmount - discount
5. Promotion.timesUsed++
6. Return booking với status = PENDING
```

#### Code thực tế:
**File:** `booking.component.ts`
```typescript
// Line 350-401: navigateToPromotionSelection()
const bookingData = {
  propertyId, checkIn, checkOut,
  numAdults, numChildren, num_infant, num_pet,
  promotionCode: selectedCode,  // ✅ Có
  originalAmount: calculatedAmount  // ✅ Có
};

// Navigate to promotion-selection page
this.router.navigate(['/booking/select-promotion']);
```

**File:** `promotion-selection.component.ts`
```typescript
// Line 303-370: createBooking()
const bookingRequest: BookingRequest = {
  userId, propertyId, checkIn, checkOut,
  numAdults, numChildren, num_infant, num_pet,
  promotionCode: this.selectedPromotion.code,  // ✅ Có
  originalAmount: this.bookingData.originalAmount  // ✅ Có
};

this.bookingService.createBooking(bookingRequest).subscribe(...)
```

**File:** `booking.service.ts`
```typescript
// Line 155-162: createBooking()
createBooking(bookingData: BookingRequest): Observable<BaseResponse<BookingResponse>> {
  console.log('🔵 API Call: POST /bookings/create', bookingData);
  return this.http.post<BaseResponse<BookingResponse>>(
    `${this.baseUrl}/bookings/create`,
    bookingData  // ✅ Gửi đầy đủ promotionCode + originalAmount
  );
}
```

**File:** `booking.ts`
```typescript
// Line 1-60: BookingRequest interface
export interface BookingRequest {
  userId?: number;
  propertyId: number;
  checkIn: string;
  checkOut: string;
  numAdults: number;
  numChildren?: number;
  num_infant?: number;
  numPet?: number;
  notes?: string;
  promotionCode?: string;      // ✅ Có field
  originalAmount?: number;     // ✅ Có field
}
```

**✅ KẾT LUẬN:** Frontend đã implement ĐÚNG và ĐẦY ĐỦ flow tạo booking với promotion.

---

### ✅ BƯỚC 2: HOST APPROVE - KHỚP HOÀN TOÀN

#### Flow mới yêu cầu:
```
PUT /bookings/{id}/approve?hostId={hostId}

Backend xử lý:
1. Validate host owns property
2. Check booking status = PENDING
3. Lock booking (pessimistic)
4. Check conflicts
5. Update booking.status = CONFIRMED
6. Set confirmedAt, paymentDeadline (+24h)
7. Auto-reject conflicts
```

#### Code thực tế:
**File:** `booking.service.ts`
```typescript
// Line 343-356: approveBooking()
approveBooking(
  bookingId: number,
  hostId: number
): Observable<BaseResponse<Booking>> {
  const params = new HttpParams().set('hostId', hostId.toString());
  console.log(`🔵 API Call: PUT /bookings/${bookingId}/approve?hostId=${hostId}`);
  return this.http.put<BaseResponse<Booking>>(
    `${this.baseUrl}/bookings/${bookingId}/approve`,
    {},
    { params }  // ✅ Truyền hostId đúng
  );
}
```

**File:** `host-dashboard.component.ts`
```typescript
// Line 212: Gọi approveBooking
this.bookingService.approveBooking(bookingId, this.hostId)
  .subscribe(...)  // ✅ Có xử lý response
```

**File:** `booking.ts`
```typescript
// Line 1-35: Booking interface
export interface Booking {
  ...
  status?: BookingStatus;
  confirmedAt?: string;         // ✅ Có field
  paymentDeadline?: string;     // ✅ Có field
  isPaymentExpired?: boolean;   // ✅ Có field
}
```

**✅ KẾT LUẬN:** Frontend đã implement ĐÚNG API approve booking.

---

### ✅ BƯỚC 3: INIT PAYMENT - KHỚP HOÀN TOÀN

#### Flow mới yêu cầu:
```typescript
POST /transactions/init
Body: {
  bookingId: 456,
  paymentMethod: "PAYOS"
  // ⭐ KHÔNG CÓ promotionCode (đã apply ở booking creation)
}

Backend xử lý:
1. Tìm booking (totalPrice đã có discount)
2. Count retry attempts
3. Generate orderCode:
   - Lần 1: "456"
   - Lần 2: "456Retry1"
   - Lần 3: "456Retry2"
4. Gọi PayOS với orderCode
5. Lưu Transaction
6. Return payUrl
```

#### Code thực tế:
**File:** `init-payment.request.ts`
```typescript
// Line 1-12: InitPaymentRequest
export interface InitPaymentRequest {
  bookingId: number;
  paymentMethod: string;   // "PAYOS"
  // promotionCode removed - not needed anymore  ✅ ĐÚNG!
}
```

**File:** `init-payment.response.ts`
```typescript
// Line 1-20: InitPaymentResponse
export interface InitPaymentResponse {
  transactionId?: string;
  orderId?: string;
  orderCode?: number;
  amount: number;  // ✅ Đã bao gồm discount từ booking
  paymentMethod?: string;
  expiresAt?: string;
  payUrl: string;  // ✅ Backend returns this
  paymentUrl?: string;  // Alias
  // ❌ KHÔNG CÓ: originalAmount, discountAmount, promotionCode
}
```

**File:** `my-bookings.component.ts`
```typescript
// Line 280-324: handlePayment()
const request: InitPaymentRequest = {
  bookingId: bookingId,
  paymentMethod: 'PAYOS'
  // ✅ KHÔNG CÓ promotionCode - ĐÚNG!
};

this.bookingService.initPayment(request).subscribe({
  next: (response) => {
    const paymentUrl = response.data?.payUrl || response.data?.paymentUrl;
    
    if (response.code === 200 && paymentUrl) {
      // Redirect to PayOS
      setTimeout(() => {
        window.location.href = paymentUrl;  // ✅ ĐÚNG!
      }, 500);
    }
  }
});
```

**File:** `booking.service.ts`
```typescript
// Line 181-227: initPayment()
initPayment(request: InitPaymentRequest): Observable<ApiResponse<InitPaymentResponse>> {
  const url = `${this.baseUrl}/transactions/init`;
  
  console.log('💳 BOOKING SERVICE - Initializing payment');
  console.log('   ⭐ NO Promotion Code (applied during booking creation)');  // ✅ Có note
  
  return this.http.post<ApiResponse<InitPaymentResponse>>(url, request).pipe(
    tap((response) => {
      console.log('   ⭐ Payment URL (payUrl):', response.data.payUrl);  // ✅ Log đúng field
      console.log('   Order Code:', response.data.orderCode);
      console.log('   Amount:', response.data.amount);
    })
  );
}
```

**✅ KẾT LUẬN:** Frontend đã implement ĐÚNG flow init payment đơn giản hóa (không có promotion).

**⚠️ NHƯNG:** Frontend CHƯA HỖ TRỢ RETRY với orderCode khác nhau ("456Retry1").

---

### ❌ RETRY PAYMENT - CHƯA IMPLEMENT

#### Flow mới yêu cầu:
```
Khi user retry payment:
1. Frontend gọi lại POST /transactions/init với cùng bookingId
2. Backend count transactions → retryCount = 1
3. Backend tạo orderCode = "456Retry1" (khác lần 1)
4. Return payUrl mới
5. User thanh toán với orderCode mới
6. PayOS webhook với orderCode = "456Retry1"
7. Backend tìm transaction theo orderId = "456Retry1"
```

#### Code thực tế:
**Tìm kiếm "retry" trong code:**
```bash
grep -r "retry" src/app/components/payment-cancel/
grep -r "Retry" src/app/components/my-bookings/
```

**Kết quả:** ❌ KHÔNG TÌM THẤY logic retry trong frontend

**File:** `payment-cancel.component.ts`
```typescript
// Line 1-80: Chỉ có hiển thị message và redirect
// ❌ KHÔNG CÓ nút "Retry Payment"
// ❌ KHÔNG CÓ logic gọi lại initPayment

ngOnInit(): void {
  // Parse orderCode từ URL
  this.bookingId = +params['orderCode'];
  
  // Start countdown redirect
  this.startCountdown();  // Auto redirect sau 3s
}

goToBookings(): void {
  this.router.navigate(['/orders']);  // ❌ Chỉ redirect, không retry
}
```

**File:** `my-bookings.component.ts`
```typescript
// Line 264-278: canPay() check
canPay(booking: Booking): boolean {
  return booking.status === 'CONFIRMED';  
  // ⚠️ Nếu payment failed, status vẫn CONFIRMED
  // → Có thể click lại nút "Thanh toán"
  // → Gọi lại handlePayment() → initPayment()
  // ✅ CÓ THỂ retry theo cách này
}
```

**❓ PHÂN TÍCH:**
- Frontend CÓ THỂ retry bằng cách click lại nút "Thanh toán" ở my-bookings
- Backend sẽ tự động tạo orderCode mới ("456Retry1")
- NHƯNG: Frontend KHÔNG BIẾT backend đang dùng orderCode khác
- Nếu webhook bị lỗi với orderCode cũ, có thể gây confusion

**⚠️ VẤN ĐỀ:**
1. ❌ Không có nút "Thử lại" rõ ràng ở payment-cancel page
2. ❌ Không có thông báo cho user biết "Bạn có thể thử lại"
3. ⚠️ User phải tự quay về /orders và tìm booking để click "Thanh toán" lại
4. ⚠️ Không có UI hiển thị số lần retry

---

### ❌ TIMEOUT 24H - CHƯA IMPLEMENT

#### Flow mới yêu cầu:
```
Backend có PaymentTimeoutJob chạy mỗi 15 phút:

1. Tìm bookings: status=CONFIRMED && confirmedAt < (now - 24h)
2. Với mỗi booking:
   a. Tìm PromotionUsage
   b. Check UserPromotion.status:
      - Nếu USED → Không refund (đã pay rồi)
      - Nếu INACTIVE → Refund:
        * UserPromotion.status = ACTIVE
        * UserPromotion.isLocked = false
        * Promotion.timesUsed--
        * Xóa PromotionUsage
   c. Update booking:
      - status = CANCELLED
      - cancelledAt = now
      - cancelledBy = "system"
      - cancelReason = "Payment deadline expired (24h)"
```

#### Code thực tế:
**Tìm kiếm "timeout", "deadline", "expired" trong code:**
```bash
grep -r "paymentDeadline" src/app/
grep -r "isPaymentExpired" src/app/
grep -r "timeout" src/app/
```

**Kết quả tìm kiếm:**

**File:** `booking.ts`
```typescript
// Line 25-27: Có fields
paymentDeadline?: string;     // ✅ Có field từ backend
isPaymentExpired?: boolean;   // ✅ Có field từ backend
```

**File:** `booking-card.component.html`
```html
<!-- ❌ KHÔNG TÌM THẤY hiển thị paymentDeadline -->
<!-- ❌ KHÔNG TÌM THẤY hiển thị countdown timer -->
<!-- ❌ KHÔNG TÌM THẤY warning "còn X giờ để thanh toán" -->
```

**File:** `my-bookings.component.ts`
```typescript
// ❌ KHÔNG TÌM THẤY logic check isPaymentExpired
// ❌ KHÔNG TÌM THẤY countdown timer
// ❌ KHÔNG TÌM THẤY warning message
```

**❌ KẾT LUẬN:** Frontend CHƯA HIỂN THỊ payment deadline và countdown timer.

**⚠️ VẤN ĐỀ:**
1. ❌ User không biết còn bao nhiêu thời gian để thanh toán
2. ❌ Không có countdown timer (còn 23h 45m)
3. ❌ Không có warning "Sắp hết hạn thanh toán"
4. ⚠️ Nếu timeout, booking tự động CANCELLED, user không được thông báo rõ ràng

---

### ✅ BƯỚC 4-7: PAYMENT FLOW - KHỚP HOÀN TOÀN

#### User thanh toán trên PayOS:
- ✅ Frontend redirect đúng: `window.location.href = payUrl`
- ✅ User rời khỏi app, vào trang PayOS
- ✅ Frontend không làm gì trong lúc này

#### PayOS gửi webhook:
- ✅ Webhook GỌI TRỰC TIẾP backend `POST /payment/webhook`
- ✅ Frontend KHÔNG LIÊN QUAN đến webhook
- ✅ Backend verify signature và update booking

#### Redirect về frontend:
**File:** `payment-success.component.ts`
```typescript
// Line 40-90: Parse URL params
ngOnInit(): void {
  this.route.queryParams.subscribe(params => {
    const orderCodeParam = params['orderCode'];  // ✅ Parse orderCode
    this.bookingId = +orderCodeParam;  // ✅ Convert to number
    
    const statusParam = params['status'];
    const cancelParam = params['cancel'];
    
    // Check if cancelled
    if (cancelParam === 'true' || statusParam === 'CANCELLED') {
      this.showError = true;  // ✅ Xử lý cancel
      return;
    }
    
    // Start polling
    if (this.bookingId > 0) {
      this.startPolling();  // ✅ Bắt đầu polling
    }
  });
}
```

#### Polling để check status:
**File:** `payment-success.component.ts`
```typescript
// Line 102-217: Polling mechanism
startPolling(): void {
  // Check immediately
  this.checkPaymentStatus();
  
  // Then check every 2 seconds
  this.pollingInterval = setInterval(() => {
    this.checkPaymentStatus();
  }, 2000);  // ✅ Mỗi 2 giây
}

checkPaymentStatus(): void {
  this.pollingAttempts++;  // ✅ Count attempts
  
  this.paymentService.checkPaymentStatus(this.bookingId).subscribe({
    next: (response) => {
      if (response.data.bookingStatus === 'PAID') {
        // ✅ Success - stop polling
        this.isPolling = false;
        this.showSuccess = true;
        
        // Get payment details
        this.amount = response.data.amount;
        this.originalAmount = response.data.originalAmount || this.amount;
        this.discountAmount = this.originalAmount - this.amount;
        this.promotionApplied = this.discountAmount > 0;
        
        clearInterval(this.pollingInterval);
        
      } else if (this.pollingAttempts >= 10) {
        // ⏱️ Timeout after 10 attempts (20 seconds)
        this.isPolling = false;
        this.showError = true;
        clearInterval(this.pollingInterval);
        
        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 5000);
      }
      // ✅ Nếu chưa PAID → Tiếp tục polling
    }
  });
}
```

**File:** `payment.service.ts`
```typescript
// Line 114-145: checkPaymentStatus()
checkPaymentStatus(bookingId: number): Observable<PaymentStatusResponse> {
  console.log('🔍 PAYMENT SERVICE - Checking payment status');
  
  return this.http.get<PaymentStatusResponse>(
    `${this.baseUrl}/api/payment/status/${bookingId}`  // ✅ Đúng endpoint
  ).pipe(
    tap((response) => {
      console.log('✅ Status check response');
      console.log('   Booking Status:', response.data.bookingStatus);
      console.log('   Amount:', response.data.amount);
    })
  );
}
```

**✅ KẾT LUẬN:** Frontend đã implement ĐÚNG flow payment callback và polling.

---

## 📊 BẢNG SO SÁNH CHI TIẾT

### 1. DATA MODELS

| Field | Flow mới | Code thực tế | Trạng thái |
|-------|---------|-------------|-----------|
| **BookingRequest** ||||
| `promotionCode` | ✅ Optional | ✅ Có | ✅ KHỚP |
| `originalAmount` | ✅ Required if promotion | ✅ Có | ✅ KHỚP |
| **Booking** ||||
| `totalPrice` | ✅ Discounted | ✅ Có | ✅ KHỚP |
| `promotionCode` | ✅ Có | ✅ Có | ✅ KHỚP |
| `originalAmount` | ✅ Có | ✅ Có | ✅ KHỚP |
| `discountApplied` | ✅ Có | ✅ Có | ✅ KHỚP |
| `confirmedAt` | ✅ Có | ✅ Có | ✅ KHỚP |
| `paymentDeadline` | ✅ Có | ✅ Có | ✅ KHỚP |
| `isPaymentExpired` | ✅ Có | ✅ Có | ✅ KHỚP |
| **InitPaymentRequest** ||||
| `bookingId` | ✅ Required | ✅ Có | ✅ KHỚP |
| `paymentMethod` | ✅ "PAYOS" | ✅ Có | ✅ KHỚP |
| `promotionCode` | ❌ Removed | ❌ Không có | ✅ KHỚP |
| **InitPaymentResponse** ||||
| `payUrl` | ✅ Có | ✅ Có | ✅ KHỚP |
| `amount` | ✅ Already discounted | ✅ Có | ✅ KHỚP |
| `originalAmount` | ❌ Removed | ❌ Không có | ✅ KHỚP |
| `discountAmount` | ❌ Removed | ❌ Không có | ✅ KHỚP |
| `promotionCode` | ❌ Removed | ❌ Không có | ✅ KHỚP |

### 2. API CALLS

| API | Flow mới | Code thực tế | Trạng thái |
|-----|---------|-------------|-----------|
| `POST /bookings/create` | ✅ With promotion | ✅ Có | ✅ KHỚP |
| `PUT /bookings/{id}/approve` | ✅ Host approve | ✅ Có | ✅ KHỚP |
| `POST /transactions/init` | ✅ No promotion | ✅ Có | ✅ KHỚP |
| `POST /payment/webhook` | ✅ Backend only | ✅ Không gọi | ✅ ĐÚNG |
| `GET /api/payment/status/{id}` | ✅ Polling | ✅ Có | ✅ KHỚP |

### 3. UI/UX FEATURES

| Feature | Flow mới | Code thực tế | Trạng thái |
|---------|---------|-------------|-----------|
| **Promotion selection page** | ⚠️ Không đề cập | ✅ Có | ✅ THÊM FEATURE |
| **Payment button (CONFIRMED)** | ✅ Có | ✅ Có | ✅ KHỚP |
| **Delete button (REJECTED)** | ⚠️ Không đề cập | ✅ Có | ✅ THÊM FEATURE |
| **PAID status filter** | ⚠️ Không đề cập | ✅ Có | ✅ THÊM FEATURE |
| **Payment deadline display** | ❌ Cần có | ❌ CHƯA CÓ | ❌ THIẾU |
| **Countdown timer** | ❌ Cần có | ❌ CHƯA CÓ | ❌ THIẾU |
| **Retry payment button** | ✅ Cần có | ⚠️ Có nhưng không rõ ràng | ⚠️ CẦN CẢI THIỆN |
| **Success screen** | ✅ Có | ✅ Có | ✅ KHỚP |
| **Cancel screen** | ✅ Có | ✅ Có | ✅ KHỚP |
| **Promotion savings display** | ⚠️ Không đề cập | ✅ Có | ✅ THÊM FEATURE |

---

## 🔴 VẤN ĐỀ CẦN SỬA

### 1. ❌ THIẾU: Payment Deadline Display
**Vấn đề:** User không biết còn bao nhiêu thời gian để thanh toán

**Gợi ý sửa:**

**File:** `booking-card.component.ts`
```typescript
// Thêm getter để tính thời gian còn lại
get timeRemaining(): string {
  if (!this.booking.paymentDeadline || this.booking.status !== 'CONFIRMED') {
    return '';
  }
  
  const deadline = new Date(this.booking.paymentDeadline);
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  
  if (diff <= 0) {
    return 'Hết hạn';
  }
  
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  
  return `Còn ${hours}h ${minutes}m`;
}

get isNearDeadline(): boolean {
  if (!this.booking.paymentDeadline) return false;
  
  const deadline = new Date(this.booking.paymentDeadline);
  const now = new Date();
  const diff = deadline.getTime() - now.getTime();
  const hoursRemaining = diff / (1000 * 60 * 60);
  
  return hoursRemaining <= 2; // Warning if < 2 hours
}
```

**File:** `booking-card.component.html`
```html
<!-- Thêm warning box cho CONFIRMED bookings -->
<div *ngIf="booking.status === 'CONFIRMED'" class="payment-deadline-warning"
     [class.urgent]="isNearDeadline">
  <i class="fa fa-clock"></i>
  <span>{{ timeRemaining }} để thanh toán</span>
  <small *ngIf="isNearDeadline">⚠️ Sắp hết hạn!</small>
</div>
```

**File:** `booking-card.component.scss`
```scss
.payment-deadline-warning {
  background: #fff3cd;
  border: 1px solid #ffc107;
  padding: 8px 12px;
  border-radius: 4px;
  margin: 8px 0;
  
  &.urgent {
    background: #f8d7da;
    border-color: #dc3545;
    animation: pulse 1s infinite;
  }
  
  i { margin-right: 8px; }
  small { color: #dc3545; margin-left: 8px; }
}

@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}
```

---

### 2. ⚠️ CẦN CẢI THIỆN: Retry Payment UX

**Vấn đề:** Không có nút "Thử lại" rõ ràng ở payment-cancel page

**Gợi ý sửa:**

**File:** `payment-cancel.component.html`
```html
<!-- Thay đổi UI để thêm nút Retry -->
<div *ngIf="!isPolling" class="cancel-state">
  <div class="cancel-icon">⚠️</div>
  <h1>Thanh toán đã hủy</h1>
  <p class="message">
    Bạn đã hủy thanh toán. Đừng lo, booking của bạn vẫn còn hiệu lực.
    <br>
    <strong>Còn {{ timeRemaining }} để hoàn tất thanh toán.</strong>
  </p>

  <div class="buttons">
    <!-- Thêm nút Retry rõ ràng -->
    <button (click)="retryPayment()" class="btn-primary">
      <i class="fa fa-redo"></i> Thử thanh toán lại
    </button>
    <button (click)="goToBookings()" class="btn-secondary">
      Xem danh sách booking
    </button>
  </div>
  
  <p class="note">
    Tự động chuyển về danh sách trong {{ redirectCountdown }} giây...
  </p>
</div>
```

**File:** `payment-cancel.component.ts`
```typescript
export class PaymentCancelComponent implements OnInit {
  bookingId: number = 0;
  timeRemaining: string = '';
  
  ngOnInit(): void {
    // ... existing code ...
    
    // Calculate time remaining
    this.calculateTimeRemaining();
    
    // Don't auto-redirect immediately, give user time to see message
    this.redirectCountdown = 10; // Increase from 3 to 10 seconds
  }
  
  calculateTimeRemaining(): void {
    // Fetch booking to get paymentDeadline
    this.bookingService.getBookingById(this.bookingId).subscribe({
      next: (response) => {
        if (response.data?.paymentDeadline) {
          const deadline = new Date(response.data.paymentDeadline);
          const now = new Date();
          const diff = deadline.getTime() - now.getTime();
          const hours = Math.floor(diff / (1000 * 60 * 60));
          const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
          this.timeRemaining = `${hours}h ${minutes}m`;
        }
      }
    });
  }
  
  retryPayment(): void {
    // Clear countdown
    if (this.countdownInterval) {
      clearInterval(this.countdownInterval);
    }
    
    // Redirect to my-bookings with highlight on this booking
    this.router.navigate(['/orders'], {
      queryParams: { highlight: this.bookingId }
    });
  }
}
```

**File:** `my-bookings.component.ts`
```typescript
ngOnInit(): void {
  // ... existing code ...
  
  // Check for highlight query param (from payment-cancel)
  this.route.queryParams.subscribe(params => {
    if (params['highlight']) {
      const bookingId = +params['highlight'];
      // Scroll to and highlight the booking
      setTimeout(() => {
        const element = document.getElementById(`booking-${bookingId}`);
        if (element) {
          element.scrollIntoView({ behavior: 'smooth', block: 'center' });
          element.classList.add('highlight-booking');
          setTimeout(() => {
            element.classList.remove('highlight-booking');
          }, 3000);
        }
      }, 500);
    }
  });
}
```

---

### 3. ⚠️ CẦN CẢI THIỆN: Display Retry Attempts

**Vấn đề:** User không biết đã retry bao nhiêu lần

**Gợi ý sửa:**

**File:** `init-payment.response.ts`
```typescript
export interface InitPaymentResponse {
  ...existing fields...
  retryCount?: number;  // ✨ Thêm field này
  maxRetries?: number;  // ✨ Thêm field này (VD: 3)
}
```

**File:** `booking-card.component.html`
```html
<!-- Hiển thị retry count nếu có -->
<div *ngIf="booking.retryCount && booking.retryCount > 0" 
     class="retry-info">
  <i class="fa fa-info-circle"></i>
  Lần thử thứ {{ booking.retryCount + 1 }}
  <span *ngIf="booking.maxRetries">
    / {{ booking.maxRetries }}
  </span>
</div>
```

---

### 4. ✨ THÊM: Auto-refresh khi gần hết hạn

**Gợi ý thêm feature:**

**File:** `my-bookings.component.ts`
```typescript
export class MyBookingsComponent implements OnInit {
  private refreshInterval: any;
  
  ngOnInit(): void {
    // ... existing code ...
    
    // Auto-refresh every minute if there are CONFIRMED bookings
    this.startAutoRefresh();
  }
  
  ngOnDestroy(): void {
    if (this.refreshInterval) {
      clearInterval(this.refreshInterval);
    }
  }
  
  startAutoRefresh(): void {
    // Check every minute
    this.refreshInterval = setInterval(() => {
      const hasConfirmed = this.filteredBookings.some(
        b => b.status === 'CONFIRMED'
      );
      
      if (hasConfirmed) {
        console.log('🔄 Auto-refreshing bookings (có CONFIRMED bookings)');
        this.loadBookings();
      }
    }, 60000); // Every 1 minute
  }
}
```

---

## ✅ NHỮNG GÌ ĐÃ TỐT

### 1. ✅ Promotion Flow hoàn chỉnh
- Có trang promotion-selection riêng
- Validate promotion trước khi booking
- Hiển thị preview giá sau discount
- Apply promotion đúng thời điểm (booking creation)

### 2. ✅ Payment Init đơn giản hóa
- Không truyền promotion ở payment init
- Backend dùng booking.totalPrice (đã có discount)
- Response không có promotion fields (đơn giản)

### 3. ✅ Polling mechanism tốt
- Check status mỗi 2 giây
- Timeout sau 10 lần (20 giây)
- Có error handling
- Hiển thị loading state

### 4. ✅ UI/UX features phong phú
- Filter tabs (ALL, PENDING, CONFIRMED, PAID, etc.)
- Delete button cho REJECTED bookings
- Payment button cho CONFIRMED bookings
- Promotion savings display trên success page
- Responsive design

---

## 📝 CHECKLIST SỬA CHỮA

### Priority 1 - Cần làm ngay:
- [ ] Thêm hiển thị payment deadline (còn Xh Ym)
- [ ] Thêm countdown timer cho CONFIRMED bookings
- [ ] Thêm warning màu đỏ khi gần hết hạn (<2h)
- [ ] Cải thiện UI payment-cancel với nút "Thử lại" rõ ràng
- [ ] Thêm logic highlight booking khi redirect từ cancel page

### Priority 2 - Nên làm:
- [ ] Thêm retryCount vào response (nếu backend support)
- [ ] Hiển thị "Lần thử thứ X" trên UI
- [ ] Thêm auto-refresh mỗi phút cho CONFIRMED bookings
- [ ] Thêm notification khi còn 1h để thanh toán
- [ ] Test với các case edge:
  - Payment timeout 20s
  - Webhook chậm 30s
  - User retry nhiều lần

### Priority 3 - Có thể làm sau:
- [ ] Thêm page "Payment History" (danh sách transactions)
- [ ] Export booking PDF/receipt sau khi PAID
- [ ] Email notification khi gần hết hạn
- [ ] Push notification (nếu có PWA)

---

## 🎯 KẾT LUẬN TỔNG QUAN

### ✅ ĐÃ ĐẠT (90%):
1. ✅ Flow booking với promotion hoàn chỉnh
2. ✅ Host approve workflow
3. ✅ Payment init đơn giản hóa (no promotion)
4. ✅ PayOS integration (redirect, callback, polling)
5. ✅ UI/UX phong phú (filters, buttons, status display)
6. ✅ Models và types đầy đủ
7. ✅ Error handling tốt
8. ✅ Logging chi tiết

### ⚠️ CẦN CẢI THIỆN (10%):
1. ⚠️ Payment deadline display (thiếu countdown)
2. ⚠️ Retry UX không rõ ràng
3. ⚠️ Không có warning khi gần timeout
4. ⚠️ Không hiển thị retry count

### ❌ CHƯA CÓ (Backend concern):
1. ❌ OrderCode retry logic ("456Retry1") - Backend xử lý
2. ❌ Payment timeout job - Backend xử lý
3. ❌ Promotion refund - Backend xử lý
4. ❌ Webhook signature verification - Backend xử lý

**Frontend chỉ cần làm: Display deadline và cải thiện Retry UX!**

---

**📌 Lưu ý:** File này được tạo dựa trên code THỰC TẾ của dự án, không dựa vào các file .md khác.
