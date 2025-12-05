# ✅ Payment Init Endpoint - API Documentation

## 🔍 Trả lời câu hỏi

**Câu hỏi:** `POST /api/v1/bookings/init-payment` còn không hay nó đổi qua cái khác rồi?

**Trả lời:** ❌ Endpoint đó **KHÔNG CÒN**! Đã đổi sang:

```
POST /transactions/init
```

---

## 📌 Endpoint Mới

### **POST** `/transactions/init`

**Chức năng:** Khởi tạo payment link (PayOS) cho booking đã được CONFIRMED

**Base URL:** `http://localhost:8080` (hoặc domain của bạn)

**Full URL:** `POST http://localhost:8080/transactions/init`

---

## 🎯 Request Structure

### **Headers:**
```
Content-Type: application/json
Authorization: Bearer <access_token>  (nếu cần authentication)
```

### **Request Body:**
```json
{
  "bookingId": 456,
  "paymentMethod": "PAYOS",
  "promotionCode": "SUMMER2025"  // optional - có thể null
}
```

### **Fields Explanation:**

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `bookingId` | Integer | ✅ Yes | ID của booking cần thanh toán |
| `paymentMethod` | String | ✅ Yes | Phương thức thanh toán (hiện tại chỉ support "PAYOS") |
| `promotionCode` | String | ❌ No | Mã khuyến mãi áp dụng cho thanh toán (optional) |

---

## 📊 Response Structure

### **Success Response (200 OK):**

```json
{
  "code": 200,
  "message": "Payment initialized successfully. Redirect user to payment URL.",
  "data": {
    "transactionId": "TXN-20251105-123456",
    "bookingId": 456,
    "orderCode": 1730811234567,
    "amount": 750000,
    "currency": "VND",
    "paymentUrl": "https://pay.payos.vn/web/abcxyz123456789",
    "qrCode": "https://api.payos.vn/qr/abcxyz123456789.png",
    "expiresAt": "2025-11-05T15:30:00",
    "status": "PENDING",
    
    // Promotion info (if applied)
    "promotionCode": "SUMMER2025",
    "originalAmount": 950000,
    "discountAmount": 200000,
    "finalAmount": 750000
  }
}
```

### **Error Response (400 Bad Request):**

```json
{
  "code": 400,
  "message": "Failed to initialize payment: Booking not found with id: 456",
  "data": null
}
```

**Common Error Messages:**
- `"Booking not found with id: {id}"`
- `"Booking must be in CONFIRMED status to initialize payment"`
- `"Payment already completed for this booking"`
- `"Payment deadline has expired"`
- `"Promotion code invalid or not available"`

---

## 🔄 Payment Flow

### **Step by Step:**

```
1. User creates booking
   POST /bookings/create
   → Status: PENDING

2. Host approves booking
   PUT /bookings/{id}/approve
   → Status: CONFIRMED
   → confirmedAt: current timestamp
   → paymentDeadline: confirmedAt + 24h

3. User initiates payment ✅ (endpoint này)
   POST /transactions/init
   {
     "bookingId": 456,
     "paymentMethod": "PAYOS",
     "promotionCode": "SUMMER2025"
   }
   → Creates Transaction record
   → Generates PayOS payment link
   → Returns payment URL

4. User completes payment
   → PayOS redirects to payment page
   → User pays via QR code or banking
   → PayOS sends webhook to backend

5. Backend receives webhook
   POST /payment/webhook
   → Updates booking status: PAID
   → Updates transaction status: SUCCESS

6. User redirected back to app
   → Shows payment success page
```

---

## 💻 Frontend Integration (Angular)

### **Service Method:**

```typescript
// transaction.service.ts
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

export interface PaymentInitRequest {
  bookingId: number;
  paymentMethod: string;
  promotionCode?: string | null;
}

export interface PaymentInitResponse {
  transactionId: string;
  bookingId: number;
  orderCode: number;
  amount: number;
  currency: string;
  paymentUrl: string;
  qrCode: string;
  expiresAt: string;
  status: string;
  promotionCode?: string;
  originalAmount?: number;
  discountAmount?: number;
  finalAmount?: number;
}

@Injectable({
  providedIn: 'root'
})
export class TransactionService {
  private apiUrl = 'http://localhost:8080/transactions';

  constructor(private http: HttpClient) {}

  /**
   * Initialize payment for a booking
   * @param bookingId - Booking ID
   * @param promotionCode - Optional promotion code
   * @returns Payment URL and transaction details
   */
  initPayment(
    bookingId: number,
    promotionCode?: string
  ): Observable<any> {
    const request: PaymentInitRequest = {
      bookingId: bookingId,
      paymentMethod: 'PAYOS',
      promotionCode: promotionCode || null
    };

    return this.http.post<any>(`${this.apiUrl}/init`, request);
  }
}
```

### **Component Usage:**

```typescript
// booking-payment.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { TransactionService } from '../../services/transaction.service';

@Component({
  selector: 'app-booking-payment',
  templateUrl: './booking-payment.component.html'
})
export class BookingPaymentComponent implements OnInit {
  bookingId!: number;
  promotionCode: string | null = null;
  loading = false;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private transactionService: TransactionService
  ) {}

  ngOnInit(): void {
    // Get booking ID from route
    this.bookingId = Number(this.route.snapshot.paramMap.get('id'));
  }

  /**
   * Initialize payment and redirect to PayOS
   */
  proceedToPayment(): void {
    this.loading = true;
    this.error = null;

    this.transactionService.initPayment(this.bookingId, this.promotionCode)
      .subscribe({
        next: (response) => {
          console.log('Payment initialized:', response);
          
          // Get payment URL from response
          const paymentUrl = response.data.paymentUrl;
          
          // Redirect to PayOS payment page
          window.location.href = paymentUrl;
        },
        error: (err) => {
          console.error('Error initializing payment:', err);
          this.error = err.error?.message || 'Failed to initialize payment';
          this.loading = false;
        }
      });
  }

  /**
   * Apply promotion code
   */
  applyPromotion(code: string): void {
    this.promotionCode = code;
  }
}
```

### **Template Example:**

```html
<!-- booking-payment.component.html -->
<div class="payment-container">
  <h2>Thanh toán đặt phòng</h2>

  <div class="booking-info">
    <p><strong>Booking ID:</strong> {{ bookingId }}</p>
    <!-- More booking details... -->
  </div>

  <!-- Promotion Code Input -->
  <div class="promotion-section">
    <label>Mã khuyến mãi (tùy chọn):</label>
    <input 
      type="text" 
      [(ngModel)]="promotionCode"
      placeholder="Nhập mã khuyến mãi"
    />
  </div>

  <!-- Error Message -->
  <div *ngIf="error" class="error-message">
    {{ error }}
  </div>

  <!-- Payment Button -->
  <button 
    (click)="proceedToPayment()"
    [disabled]="loading"
    class="btn-payment"
  >
    <span *ngIf="!loading">Thanh toán ngay</span>
    <span *ngIf="loading">Đang xử lý...</span>
  </button>
</div>
```

---

## 🎯 Use Cases

### **Case 1: Payment WITHOUT Promotion**

**Request:**
```json
POST /transactions/init
{
  "bookingId": 123,
  "paymentMethod": "PAYOS"
}
```

**Response:**
```json
{
  "code": 200,
  "data": {
    "amount": 950000,
    "paymentUrl": "https://pay.payos.vn/web/xyz",
    "promotionCode": null,
    "originalAmount": null,
    "discountAmount": null
  }
}
```

---

### **Case 2: Payment WITH Promotion**

**Request:**
```json
POST /transactions/init
{
  "bookingId": 123,
  "paymentMethod": "PAYOS",
  "promotionCode": "SUMMER50"
}
```

**Response:**
```json
{
  "code": 200,
  "data": {
    "promotionCode": "SUMMER50",
    "originalAmount": 950000,
    "discountAmount": 200000,
    "finalAmount": 750000,
    "amount": 750000,
    "paymentUrl": "https://pay.payos.vn/web/abc"
  }
}
```

**FE Display:**
```
Giá gốc: ₫950,000
Giảm giá (SUMMER50): -₫200,000
─────────────────────────
Tổng thanh toán: ₫750,000
```

---

## 🚨 Important Notes

### 1. **Booking Status Requirements:**
- Booking MUST be in **CONFIRMED** status
- Cannot init payment for PENDING, CANCELLED, PAID bookings

### 2. **Payment Deadline:**
- Payment link expires after **15 minutes**
- Booking payment deadline is **24 hours** after confirmation
- If deadline passed → cannot init payment

### 3. **Promotion Code:**
- Optional field
- If provided, system validates promotion availability
- If invalid → returns error (400)
- Discount applied to payment amount

### 4. **Multiple Payment Attempts:**
- Can call `/transactions/init` multiple times for same booking
- Each call creates NEW transaction and payment link
- Previous unpaid transactions remain PENDING

### 5. **Payment URL:**
- Must redirect user to `paymentUrl` in response
- URL contains PayOS payment page
- User completes payment on PayOS website
- PayOS sends webhook back to backend

---

## 🔗 Related Endpoints

### **Check Payment Status:**
```
GET /payment/status/{bookingId}
```

### **Webhook (Automatic - PayOS calls this):**
```
POST /payment/webhook
```

### **Get Booking Details:**
```
GET /bookings/user/{userId}
```

---

## 🧪 Testing with Postman/cURL

### **cURL Example:**

```bash
curl -X POST "http://localhost:8080/transactions/init" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -d '{
    "bookingId": 123,
    "paymentMethod": "PAYOS",
    "promotionCode": "SUMMER2025"
  }'
```

### **Expected Response:**

```json
{
  "code": 200,
  "message": "Payment initialized successfully. Redirect user to payment URL.",
  "data": {
    "transactionId": "TXN-20251105-123456",
    "paymentUrl": "https://pay.payos.vn/web/...",
    "amount": 750000,
    "expiresAt": "2025-11-05T15:30:00"
  }
}
```

---

## 📝 Migration Guide

### **From OLD endpoint:**
```
❌ POST /api/v1/bookings/init-payment
```

### **To NEW endpoint:**
```
✅ POST /transactions/init
```

### **Changes:**
1. URL path changed: `/bookings/init-payment` → `/transactions/init`
2. Request body structure might be different (check PaymentInitRequest)
3. Response structure wrapped in BaseResponse
4. Promotion code now optional in request body

---

## 📅 Date: 2025-11-05
## Status: ✅ ACTIVE

**Summary:** Endpoint `POST /bookings/init-payment` đã đổi thành `POST /transactions/init`. Sử dụng endpoint mới để khởi tạo payment link cho booking đã CONFIRMED.

