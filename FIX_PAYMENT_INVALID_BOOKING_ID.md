# 🔧 Fix: Payment Issue - Invalid Booking ID

## ❌ Lỗi hiện tại

```
Payment Issue
Invalid booking ID. Please check your bookings.
```

---

## 🔍 Nguyên nhân

### **Vấn đề 1: PayOS redirect với `orderCode` thay vì `bookingId`**

Khi PayOS redirect về frontend sau khi thanh toán, URL sẽ có dạng:
```
http://localhost:4200/payment/success?orderCode=123&status=PAID
```

**KHÔNG PHẢI:**
```
http://localhost:4200/payment/success?bookingId=123
```

### **Vấn đề 2: Frontend gọi sai API**

Frontend đang cố gọi:
```typescript
GET /payment/status/{bookingId}
```

Nhưng PayOS chỉ trả về `orderCode` (không phải `bookingId`).

### **Vấn đề 3: orderCode = bookingId trong hệ thống**

Theo code backend (PayOSServiceImp.java line 150):
```java
long orderCode = booking.getId();  // orderCode CHÍNH LÀ bookingId
```

**Vậy orderCode và bookingId là GIỐNG NHAU!**

---

## ✅ Giải pháp

### **Option 1: Frontend sử dụng `orderCode` từ PayOS redirect**

Frontend cần lấy `orderCode` từ query params và dùng nó làm `bookingId`:

```typescript
// payment-success.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-payment-success',
  templateUrl: './payment-success.component.html'
})
export class PaymentSuccessComponent implements OnInit {
  orderCode: string | null = null;
  bookingId: number | null = null;
  paymentStatus: any = null;
  loading = true;
  error: string | null = null;

  constructor(
    private route: ActivatedRoute,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    // Get orderCode from PayOS redirect URL
    this.route.queryParams.subscribe(params => {
      this.orderCode = params['orderCode'];
      
      // ✅ orderCode = bookingId trong hệ thống
      if (this.orderCode) {
        this.bookingId = parseInt(this.orderCode);
        this.checkPaymentStatus();
      } else {
        this.error = 'Invalid booking ID. Please check your bookings.';
        this.loading = false;
      }
    });
  }

  checkPaymentStatus(): void {
    if (!this.bookingId) {
      this.error = 'Invalid booking ID';
      this.loading = false;
      return;
    }

    // Call API to verify payment
    this.paymentService.getPaymentStatus(this.bookingId)
      .subscribe({
        next: (response) => {
          console.log('Payment status:', response);
          this.paymentStatus = response.data;
          this.loading = false;
        },
        error: (err) => {
          console.error('Error checking payment status:', err);
          this.error = 'Failed to verify payment status';
          this.loading = false;
        }
      });
  }
}
```

### **Template (payment-success.component.html)**

```html
<div class="payment-container">
  <!-- Loading State -->
  <div *ngIf="loading" class="loading">
    <div class="spinner"></div>
    <p>Đang xác minh thanh toán...</p>
  </div>

  <!-- Error State (như ảnh bạn gửi) -->
  <div *ngIf="error && !loading" class="error-container">
    <div class="error-icon">❌</div>
    <h1>Payment Issue</h1>
    <p>{{ error }}</p>
    <button routerLink="/bookings" class="btn-primary">
      View My Bookings
    </button>
    <p class="help-text">Need help? Contact our support team</p>
  </div>

  <!-- Success State -->
  <div *ngIf="!loading && !error && paymentStatus" class="success-container">
    <div class="success-icon">✅</div>
    <h1>Thanh toán thành công!</h1>
    
    <div class="payment-details">
      <p><strong>Booking ID:</strong> {{ bookingId }}</p>
      <p><strong>Order Code:</strong> {{ orderCode }}</p>
      <p><strong>Số tiền:</strong> {{ paymentStatus.amount | currency:'VND' }}</p>
      <p><strong>Trạng thái:</strong> {{ paymentStatus.status }}</p>
    </div>

    <button routerLink="/bookings/{{ bookingId }}" class="btn-primary">
      Xem chi tiết booking
    </button>
  </div>
</div>
```

---

### **Option 2: Backend thêm endpoint check by orderCode**

Thêm endpoint mới nhận `orderCode` thay vì `bookingId`:

```java
// PaymentController.java

/**
 * Check payment status by orderCode (from PayOS redirect)
 * GET /payment/status/order/{orderCode}
 */
@GetMapping("/status/order/{orderCode}")
public ResponseEntity<?> getPaymentStatusByOrderCode(@PathVariable String orderCode) {
    log.info("📊 Checking payment status for orderCode: {}", orderCode);
    
    try {
        // orderCode = bookingId in our system
        Integer bookingId = Integer.parseInt(orderCode);
        
        Map<String, Object> paymentStatus = paymentWebhookService.getPaymentStatus(bookingId);
        
        BaseResponse response = new BaseResponse();
        response.setCode(HttpStatus.OK.value());
        response.setMessage("Payment status retrieved successfully");
        response.setData(paymentStatus);
        
        return ResponseEntity.ok(response);
        
    } catch (NumberFormatException e) {
        log.error("❌ Invalid orderCode format: {}", orderCode);
        
        BaseResponse response = new BaseResponse();
        response.setCode(HttpStatus.BAD_REQUEST.value());
        response.setMessage("Invalid order code format");
        response.setData(null);
        
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(response);
        
    } catch (Exception e) {
        log.error("❌ Error getting payment status: {}", e.getMessage());
        
        BaseResponse response = new BaseResponse();
        response.setCode(HttpStatus.NOT_FOUND.value());
        response.setMessage("Payment status not found: " + e.getMessage());
        response.setData(null);
        
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
    }
}
```

**Frontend sử dụng endpoint mới:**

```typescript
// payment.service.ts
getPaymentStatusByOrderCode(orderCode: string): Observable<any> {
  return this.http.get(`${this.apiUrl}/status/order/${orderCode}`);
}
```

```typescript
// payment-success.component.ts
checkPaymentStatus(): void {
  this.paymentService.getPaymentStatusByOrderCode(this.orderCode)
    .subscribe({
      next: (response) => {
        this.paymentStatus = response.data;
        this.loading = false;
      },
      error: (err) => {
        this.error = 'Invalid booking ID. Please check your bookings.';
        this.loading = false;
      }
    });
}
```

---

## 🎯 Recommended Solution (Nhanh nhất)

**Dùng Option 1** - Frontend xử lý:

1. ✅ Lấy `orderCode` từ PayOS redirect URL
2. ✅ Parse thành `bookingId` (vì chúng giống nhau)
3. ✅ Gọi API hiện tại: `GET /payment/status/{bookingId}`

**Code ngắn gọn:**

```typescript
ngOnInit(): void {
  this.route.queryParams.subscribe(params => {
    const orderCode = params['orderCode'];
    
    if (orderCode) {
      // orderCode = bookingId
      const bookingId = parseInt(orderCode);
      this.checkPayment(bookingId);
    } else {
      this.showError('Invalid booking ID');
    }
  });
}

checkPayment(bookingId: number): void {
  this.paymentService.getPaymentStatus(bookingId).subscribe({
    next: (res) => this.handleSuccess(res.data),
    error: (err) => this.showError('Invalid booking ID. Please check your bookings.')
  });
}
```

---

## 🚨 Common Errors & Solutions

### **Error 1: orderCode is null**
```typescript
// Check nếu không có orderCode
if (!params['orderCode']) {
  this.error = 'Missing order code from payment gateway';
  return;
}
```

### **Error 2: orderCode is string, not number**
```typescript
// Parse safely
try {
  this.bookingId = parseInt(this.orderCode);
} catch (e) {
  this.error = 'Invalid order code format';
  return;
}
```

### **Error 3: API returns 404**
```typescript
// Handle 404 gracefully
error: (err) => {
  if (err.status === 404) {
    this.error = 'Booking not found. It may have been deleted.';
  } else {
    this.error = 'Failed to verify payment. Please contact support.';
  }
}
```

---

## 🔍 Debug Checklist

### **Frontend:**
- [ ] Log query params khi component load
- [ ] Verify `orderCode` có giá trị
- [ ] Verify `orderCode` là số hợp lệ
- [ ] Check API call có đúng URL không
- [ ] Check response status code

### **Backend:**
- [ ] Check booking ID có tồn tại trong DB
- [ ] Check transaction có tồn tại cho booking đó
- [ ] Check logs của PaymentController
- [ ] Verify orderCode match với booking.id

### **Debug Code:**

```typescript
ngOnInit(): void {
  this.route.queryParams.subscribe(params => {
    console.log('🔍 All query params:', params);
    console.log('🔍 orderCode:', params['orderCode']);
    console.log('🔍 status:', params['status']);
    
    const orderCode = params['orderCode'];
    
    if (!orderCode) {
      console.error('❌ No orderCode in URL');
      this.error = 'Invalid booking ID. Please check your bookings.';
      return;
    }
    
    try {
      const bookingId = parseInt(orderCode);
      console.log('✅ Parsed bookingId:', bookingId);
      
      if (isNaN(bookingId)) {
        throw new Error('Invalid number');
      }
      
      this.checkPaymentStatus(bookingId);
      
    } catch (e) {
      console.error('❌ Failed to parse orderCode:', e);
      this.error = 'Invalid booking ID format';
    }
  });
}
```

---

## 📝 Complete Working Example

```typescript
// payment-success.component.ts
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { PaymentService } from '../../services/payment.service';

@Component({
  selector: 'app-payment-success',
  templateUrl: './payment-success.component.html',
  styleUrls: ['./payment-success.component.css']
})
export class PaymentSuccessComponent implements OnInit {
  loading = true;
  error: string | null = null;
  bookingId: number | null = null;
  orderCode: string | null = null;
  paymentStatus: any = null;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      this.orderCode = params['orderCode'];
      
      console.log('Payment Success Page - Query Params:', params);
      console.log('Order Code:', this.orderCode);
      
      if (!this.orderCode) {
        this.showError('Invalid booking ID. Please check your bookings.');
        return;
      }
      
      try {
        this.bookingId = parseInt(this.orderCode);
        
        if (isNaN(this.bookingId)) {
          this.showError('Invalid booking ID format.');
          return;
        }
        
        console.log('Checking payment status for booking:', this.bookingId);
        this.checkPaymentStatus();
        
      } catch (e) {
        console.error('Error parsing order code:', e);
        this.showError('Invalid booking ID. Please check your bookings.');
      }
    });
  }

  checkPaymentStatus(): void {
    if (!this.bookingId) return;
    
    this.paymentService.getPaymentStatus(this.bookingId).subscribe({
      next: (response) => {
        console.log('Payment status response:', response);
        this.paymentStatus = response.data;
        this.loading = false;
      },
      error: (err) => {
        console.error('Error getting payment status:', err);
        this.showError('Invalid booking ID. Please check your bookings.');
      }
    });
  }

  showError(message: string): void {
    this.error = message;
    this.loading = false;
  }

  viewBookings(): void {
    this.router.navigate(['/bookings']);
  }

  viewBookingDetail(): void {
    if (this.bookingId) {
      this.router.navigate(['/bookings', this.bookingId]);
    }
  }
}
```

---

## ✅ Quick Fix Summary

1. **Frontend cần lấy `orderCode` từ URL query params**
2. **Parse `orderCode` thành number** (vì orderCode = bookingId)
3. **Gọi API: `GET /payment/status/{bookingId}`**
4. **Handle errors gracefully** với message rõ ràng

Lỗi này xảy ra vì frontend KHÔNG LẤY `orderCode` từ URL hoặc parse sai!

---

## 📅 Date: 2025-11-05
## Status: ✅ SOLUTION PROVIDED

