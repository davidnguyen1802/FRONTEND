# 🔄 KẾ HOẠCH MIGRATION: Discount at Booking Creation

> **Mục tiêu:** Chuyển từ flow hiện tại (discount during payment) sang flow mới (discount during booking creation)

---

## 📊 PHÂN TÍCH HIỆN TRẠNG

### ❌ **FLOW HIỆN TẠI (Code đang chạy):**

```
1. User creates booking → POST /bookings/create (NO promotionCode)
   └─ Status: PENDING
   └─ totalPrice = ORIGINAL PRICE

2. Host approves → Status: CONFIRMED

3. User selects promotion in My Bookings → Validate promotion
   └─ GET /promotions/validate?code=X&bookingId=Y

4. User pays → POST /bookings/init-payment (WITH promotionCode)
   └─ Backend calculates discount HERE
   └─ Create PayOS link with discounted amount

5. Payment success → Status: PAID
```

### ✅ **FLOW MỚI (Documentation yêu cầu):**

```
1. User selects promotion on booking form → Validate
   └─ GET /promotions/validate?code=X&propertyId=Y&checkIn=...&checkOut=...

2. User creates booking → POST /bookings/create (WITH promotionCode + originalAmount)
   └─ Backend calculates discount IMMEDIATELY
   └─ Promotion consumed HERE
   └─ Status: PENDING
   └─ totalPrice = DISCOUNTED PRICE ⭐

3. Host approves → Status: CONFIRMED
   └─ totalPrice stays DISCOUNTED

4. User pays → POST /transactions/init (NO promotionCode)
   └─ Amount = booking.totalPrice (already discounted)

5. Payment success → Status: PAID
```

---

## 🎯 KEY DIFFERENCES

| Aspect | Current Flow | New Flow |
|--------|-------------|----------|
| **Promotion Selection** | My Bookings page | Booking form |
| **Discount Applied** | During payment init | During booking creation |
| **Booking.totalPrice** | Original price | Discounted price ⭐ |
| **Promotion Consumed** | After payment success | At booking creation ⭐ |
| **Payment Endpoint** | WITH promotionCode | NO promotionCode ⭐ |
| **Validation Endpoint** | `/validate?bookingId=X` | `/validate?propertyId=X&checkIn=...` ⭐ |

---

## 📋 CHI TIẾT CÁC THAY ĐỔI CẦN THIẾT

### **PHASE 1: MODELS & INTERFACES** ✏️

#### 1.1. Keep `BookingRequest.promotionCode` (đã có sẵn)

**File:** `src/app/models/booking.ts` (line 52)

```typescript
export interface BookingRequest {
  userId?: number;
  propertyId: number;
  checkIn: string;
  checkOut: string;
  numAdults: number;
  numChildren?: number;
  num_teenager?: number;
  num_infant?: number;
  numPet?: number;
  notes?: string;
  promotionCode?: string; // ✅ GIỮ LẠI - Flow mới sẽ dùng
  originalAmount?: number; // ⭐ THÊM MỚI
}
```

**Action:** 
- ✅ Keep `promotionCode?: string;`
- ⭐ **THÊM:** `originalAmount?: number;`

---

#### 1.2. Update PromotionService validation method

**File:** `src/app/services/promotion.service.ts` (line 158)

**Current:**
```typescript
validatePromotion(code: string, bookingId: number): Observable<ApiResponse<PromotionPreviewDTO>> {
  const params = new HttpParams()
    .set('code', code)
    .set('bookingId', bookingId.toString()); // ❌ Sai - dùng bookingId
  
  return this.http.get<ApiResponse<PromotionPreviewDTO>>(`${this.apiUrl}/validate`, { params });
}
```

**New:**
```typescript
// ⭐ THÊM method mới cho booking form
validatePromotionForBooking(
  code: string, 
  propertyId: number,
  checkIn: string,
  checkOut: string
): Observable<ApiResponse<PromotionPreviewDTO>> {
  const params = new HttpParams()
    .set('code', code)
    .set('propertyId', propertyId.toString())
    .set('checkIn', checkIn)
    .set('checkOut', checkOut);
  
  return this.http.get<ApiResponse<PromotionPreviewDTO>>(`${this.apiUrl}/validate`, { params });
}

// ✅ GIỮ LẠI method cũ cho My Bookings (nếu cần)
validatePromotion(code: string, bookingId: number): Observable<ApiResponse<PromotionPreviewDTO>> {
  // ... existing code
}
```

---

### **PHASE 2: BOOKING COMPONENT** 🎨

#### 2.1. Add promotion selector UI

**File:** `src/app/components/booking/booking.component.ts`

**Changes needed:**

```typescript
export class BookingComponent implements OnInit {
  // ⭐ THÊM properties
  myPromotions: UserPromotionDTO[] = [];
  selectedPromotionCode: string = '';
  promotionPreview: PromotionPreviewDTO | null = null;
  loadingPromotions: boolean = false;
  validatingPromotion: boolean = false;

  bookingData: BookingRequest = {
    propertyId: 1,
    checkIn: '',
    checkOut: '',
    numAdults: 2,
    numChildren: 0,
    num_teenager: 0,
    num_infant: 0,
    numPet: 0,
    notes: '',
    promotionCode: '', // ⭐ THÊM
    originalAmount: 0  // ⭐ THÊM
  };

  constructor(
    private bookingService: BookingService,
    private promotionService: PromotionService, // ⭐ INJECT
    private tokenService: TokenService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    // ... existing code ...
    this.loadMyPromotions(); // ⭐ THÊM
  }

  // ⭐ THÊM method mới
  loadMyPromotions(): void {
    this.loadingPromotions = true;
    this.promotionService.getMyPromotions(0, 100).subscribe({
      next: (response) => {
        if (response.code === 200) {
          // Only show ACTIVE promotions
          this.myPromotions = response.data.content.filter(p => p.status === 'ACTIVE');
          console.log('✅ Loaded', this.myPromotions.length, 'active promotions');
        }
        this.loadingPromotions = false;
      },
      error: (error) => {
        console.error('❌ Error loading promotions:', error);
        this.loadingPromotions = false;
      }
    });
  }

  // ⭐ THÊM method mới
  selectPromotion(code: string): void {
    this.selectedPromotionCode = code;
    
    if (!code) {
      this.promotionPreview = null;
      this.bookingData.promotionCode = undefined;
      this.bookingData.originalAmount = undefined;
      return;
    }

    if (!this.bookingData.checkIn || !this.bookingData.checkOut) {
      alert('Please select check-in and check-out dates first');
      return;
    }

    this.validatePromotionPreview();
  }

  // ⭐ THÊM method mới
  validatePromotionPreview(): void {
    if (!this.selectedPromotionCode) return;

    this.validatingPromotion = true;
    
    this.promotionService.validatePromotionForBooking(
      this.selectedPromotionCode,
      this.property.id,
      this.bookingData.checkIn,
      this.bookingData.checkOut
    ).subscribe({
      next: (response) => {
        this.validatingPromotion = false;
        if (response.code === 200 && response.data.isValid) {
          this.promotionPreview = response.data;
          
          // ⭐ SAVE for booking creation
          this.bookingData.promotionCode = this.selectedPromotionCode;
          this.bookingData.originalAmount = response.data.originalAmount;
          
          console.log('✅ Promotion validated:', response.data);
          console.log('   Original:', response.data.originalAmount);
          console.log('   Discount:', response.data.discountAmount);
          console.log('   Final:', response.data.finalAmount);
        } else {
          alert(response.data?.errorMessage || 'Promotion is invalid');
          this.promotionPreview = null;
          this.selectedPromotionCode = '';
        }
      },
      error: (error) => {
        this.validatingPromotion = false;
        console.error('❌ Validation error:', error);
        alert('Failed to validate promotion');
      }
    });
  }

  // ⭐ UPDATE existing method
  private createBooking(checkInISO: string, checkOutISO: string): void {
    const userId = this.tokenService.getUserId();
    if (!userId) {
      this.loading = false;
      this.errorMessage = 'Please login to create a booking';
      this.router.navigate(['/login']);
      return;
    }

    const bookingRequest: BookingRequest = {
      userId: userId,
      ...this.bookingData,
      numPet: this.isPetChecked ? (this.bookingData.numPet || 1) : 0,
      checkIn: checkInISO,
      checkOut: checkOutISO,
      promotionCode: this.bookingData.promotionCode, // ⭐ THÊM
      originalAmount: this.bookingData.originalAmount // ⭐ THÊM
    };

    console.log('📤 Sending booking request:', bookingRequest);
    console.log('   With promotion:', bookingRequest.promotionCode || 'None');

    // ⭐ UPDATE comment
    // NOTE: Promotion is applied HERE (during booking creation)
    // Backend will calculate discount and return discounted totalPrice
    this.bookingService.createBooking(bookingRequest).subscribe({
      next: (response) => {
        this.loading = false;
        if (response.code === 201 && response.data) {
          // ⭐ UPDATE success message
          if (bookingRequest.promotionCode) {
            this.successMessage = `Booking created with promotion ${bookingRequest.promotionCode}! ` +
              `You saved ${this.promotionPreview?.discountAmount || 0} VND. ` +
              `Waiting for host approval. You have 24 hours to pay after approval.`;
          } else {
            this.successMessage = 'Booking request submitted successfully! ' +
              'Please wait for host approval. You will be notified and have 24 hours to complete payment after approval.';
          }
          
          console.log('✅ Booking created:', response.data);
          console.log('   Total Price:', response.data.booking?.totalPrice, '(discounted)');

          setTimeout(() => {
            this.router.navigate(['/orders']);
          }, 3000);
        } else {
          this.errorMessage = response.message || 'Failed to create booking request';
        }
      },
      error: (error) => {
        this.loading = false;
        console.error('❌ Booking request error:', error);
        this.errorMessage = error.error?.message || 'An error occurred while creating booking request';
      }
    });
  }
}
```

---

#### 2.2. Update booking.component.html

**File:** `src/app/components/booking/booking.component.html`

**Add promotion selector section (before "Booking Summary"):**

```html
<!-- ⭐ THÊM: Promotion Section -->
<div class="promotion-section" *ngIf="myPromotions.length > 0">
  <h3>🎫 Apply Promotion Code</h3>
  
  <div class="promotion-selector">
    <label for="promotionCode">Select a promotion:</label>
    <select 
      id="promotionCode" 
      [(ngModel)]="selectedPromotionCode"
      (change)="selectPromotion(selectedPromotionCode)"
      [disabled]="validatingPromotion || !bookingData.checkIn || !bookingData.checkOut"
    >
      <option value="">No promotion</option>
      <option *ngFor="let promo of myPromotions" [value]="promo.promotion.code">
        {{ promo.promotion.name }} ({{ promo.promotion.code }}) - 
        {{ promo.promotion.discountType === 'PERCENTAGE' 
           ? promo.promotion.discountValue + '%' 
           : promo.promotion.discountValue + ' VND' }}
      </option>
    </select>

    <small *ngIf="!bookingData.checkIn || !bookingData.checkOut" class="hint">
      ℹ️ Select dates first to see available promotions
    </small>

    <div *ngIf="validatingPromotion" class="loading">
      🔄 Validating promotion...
    </div>
  </div>

  <!-- Discount Preview -->
  <div *ngIf="promotionPreview && promotionPreview.isValid" class="discount-preview">
    <h4>💰 Price Breakdown</h4>
    <div class="price-row">
      <span>Original Price:</span>
      <span>{{ promotionPreview.originalAmount | currency:'VND' }}</span>
    </div>
    <div class="price-row discount">
      <span>Promotion Discount:</span>
      <span class="discount-amount">-{{ promotionPreview.discountAmount | currency:'VND' }}</span>
    </div>
    <hr>
    <div class="price-row total">
      <span><strong>Final Price:</strong></span>
      <span class="final-amount"><strong>{{ promotionPreview.finalAmount | currency:'VND' }}</strong></span>
    </div>
    <small class="savings">
      ✅ You save {{ promotionPreview.discountAmount | currency:'VND' }}!
    </small>
  </div>
</div>
```

---

### **PHASE 3: MY BOOKINGS COMPONENT** 🗑️

#### 3.1. Remove promotion selection logic

**File:** `src/app/components/my-bookings/my-bookings.component.ts`

**REMOVE these:**

```typescript
// ❌ XÓA properties (lines 29-34)
myActivePromotions: UserPromotionDTO[] = [];
loadingPromotions: boolean = false;
showPromotionSelector: { [bookingId: number]: boolean } = {};
selectedPromotionCode: { [bookingId: number]: string } = {};
promotionPreviews: { [bookingId: number]: PromotionPreviewDTO | null } = {};
validatingPromotion: { [bookingId: number]: boolean } = {};

// ❌ XÓA methods
loadMyPromotions(): void { ... }
togglePromotionSelector(bookingId: number): void { ... }
selectPromotion(code: string, bookingId: number): void { ... }
validatePromotion(code: string, bookingId: number): void { ... }
clearPromotion(bookingId: number): void { ... }
```

**UPDATE `handlePayment` method:**

```typescript
// ⭐ SIMPLIFY - No promotion selection needed
handlePayment(bookingId: number): void {
  if (!bookingId) return;
  
  const booking = this.bookings.find(b => b.id === bookingId);
  if (!booking) return;
  
  // Validate payment deadline
  if (booking.isPaymentExpired) {
    this.modalService.showError('Payment deadline has expired');
    return;
  }
  
  this.loading = true;
  
  // ⭐ NO promotionCode - discount already applied during booking creation
  const request: InitPaymentRequest = {
    bookingId: bookingId,
    returnUrl: `${window.location.origin}/payment/success`,
    cancelUrl: `${window.location.origin}/payment/cancel`
  };
  
  console.log('💳 Initializing payment (no promotion - already applied):', request);
  
  this.bookingService.initPayment(request).subscribe({
    next: (response) => {
      if (response.code === 200 && response.data?.paymentUrl) {
        console.log('✅ Payment URL received:', response.data.paymentUrl);
        
        // Redirect to PayOS
        setTimeout(() => {
          window.location.href = response.data.paymentUrl;
        }, 500);
      } else {
        this.loading = false;
        this.modalService.showError(response.message || 'Failed to initialize payment');
      }
    },
    error: (error) => {
      this.loading = false;
      console.error('❌ Payment init error:', error);
      this.modalService.showError(
        error.error?.message || 'Failed to initialize payment. Please try again.'
      );
    }
  });
}
```

---

#### 3.2. Update my-bookings.component.html

**File:** `src/app/components/my-bookings/my-bookings.component.html`

**REMOVE promotion selector UI:**

```html
<!-- ❌ XÓA toàn bộ section này -->
<div class="promotion-section" *ngIf="booking.status === 'CONFIRMED'">
  <!-- ... promotion selector ... -->
</div>
```

**UPDATE booking card to show discount info:**

```html
<!-- ⭐ THÊM: Show if promotion was applied -->
<div class="booking-info">
  <p><strong>Total Price:</strong> {{ booking.totalPrice | currency:'VND' }}</p>
  
  <!-- ⭐ Show promotion info if applied -->
  <p *ngIf="booking.promotionCode" class="promotion-applied">
    🎉 Promotion applied: <strong>{{ booking.promotionCode }}</strong>
  </p>
  
  <p><strong>Status:</strong> {{ booking.status }}</p>
  <!-- ... rest of info ... -->
</div>
```

---

### **PHASE 4: INIT PAYMENT** 🔧

#### 4.1. Update InitPaymentRequest interface

**File:** `src/app/models/init-payment.request.ts`

```typescript
export interface InitPaymentRequest {
  bookingId: number;
  promotionCode?: string; // ❌ XÓA dòng này
  returnUrl: string;
  cancelUrl: string;
}
```

**After:**

```typescript
export interface InitPaymentRequest {
  bookingId: number;
  returnUrl: string;
  cancelUrl: string;
  // ⭐ NO promotionCode - discount already applied during booking
}
```

---

#### 4.2. Update BookingService.initPayment

**File:** `src/app/services/booking.service.ts` (line 140)

```typescript
/**
 * Initialize payment for a booking
 * POST /bookings/init-payment
 * Body: { bookingId, returnUrl, cancelUrl }
 * 
 * ⭐ NOTE: NO promotion code needed - discount already applied during booking creation
 * Backend will use booking.totalPrice (which is already discounted)
 * 
 * @param request - Payment initialization request (no promotionCode)
 * @returns Observable<ApiResponse<InitPaymentResponse>>
 */
initPayment(request: InitPaymentRequest): Observable<ApiResponse<InitPaymentResponse>> {
  const url = `${this.baseUrl}/bookings/init-payment`;
  
  console.log('=======================================');
  console.log('💳 BOOKING SERVICE - Initializing payment');
  console.log('   Booking ID:', request.bookingId);
  console.log('   Return URL:', request.returnUrl);
  console.log('   Cancel URL:', request.cancelUrl);
  console.log('   ⚠️ NO PROMOTION CODE (already applied during booking)');
  console.log('   URL:', url);
  console.log('   Timestamp:', new Date().toISOString());
  console.log('=======================================');
  
  return this.http.post<ApiResponse<InitPaymentResponse>>(url, request).pipe(
    tap((response) => {
      console.log('✅ BOOKING SERVICE - Payment initialized');
      console.log('   Response code:', response.code);
      console.log('   Message:', response.message);
      
      if (response.data) {
        console.log('   Payment URL:', response.data.paymentUrl);
        console.log('   Order Code:', response.data.orderCode);
        console.log('   Amount:', response.data.amount, '(already discounted)');
      }
      console.log('=======================================');
    }),
    catchError((error) => {
      console.error('❌ BOOKING SERVICE - Payment init error');
      console.error('   Status:', error.status);
      console.error('   Message:', error.error?.message || error.message);
      console.error('   Error:', error);
      console.error('=======================================');
      return throwError(() => error);
    })
  );
}
```

---

### **PHASE 5: CLEAN UP** 🧹

#### 5.1. Update Booking model

**File:** `src/app/models/booking.ts`

```typescript
export interface Booking {
  id?: number;
  userId?: number;
  userName?: string;
  propertyId: number;
  propertyName?: string;
  propertyPricePerNight?: number;
  checkIn: string;
  checkOut: string;
  totalPrice?: number; // ⭐ This is DISCOUNTED price if promotion was applied
  numAdults: number;
  numChildren: number;
  num_teenager: number;
  num_infant: number;
  numPet?: number;
  notes?: string;
  status?: BookingStatus;
  
  // ⭐ THÊM promotion-related fields
  promotionCode?: string;      // NEW: Code of applied promotion
  originalAmount?: number;      // NEW: Original price before discount
  discountApplied?: number;     // NEW: Discount amount
  
  confirmedAt?: string;
  cancelledAt?: string;
  cancelledBy?: 'guest' | 'host' | 'system';
  cancelReason?: string;
  paymentDeadline?: string;
  isPaymentExpired?: boolean;
  
  createdAt?: string;
  updatedAt?: string;
}
```

---

#### 5.2. Update comments throughout codebase

Search and replace:

```typescript
// OLD comments to FIND:
"Promotions are applied during payment init"
"User will select promotion in My Bookings page"
"NO promotion code needed"

// REPLACE with:
"Promotions are applied during booking creation"
"User selects promotion on booking form"
"Promotion already applied to totalPrice"
```

---

## 🎯 MIGRATION CHECKLIST

### **Step 1: Update Models & Services** ✏️

- [ ] `src/app/models/booking.ts`
  - [ ] Add `originalAmount?: number;` to `BookingRequest`
  - [ ] Add `promotionCode?: string;` to `Booking`
  - [ ] Add `originalAmount?: number;` to `Booking`
  - [ ] Add `discountApplied?: number;` to `Booking`

- [ ] `src/app/services/promotion.service.ts`
  - [ ] Add `validatePromotionForBooking()` method

- [ ] `src/app/models/init-payment.request.ts`
  - [ ] Remove `promotionCode?: string;`

---

### **Step 2: Update Booking Component** 🎨

- [ ] `src/app/components/booking/booking.component.ts`
  - [ ] Add promotion properties
  - [ ] Inject `PromotionService`
  - [ ] Add `loadMyPromotions()` method
  - [ ] Add `selectPromotion()` method
  - [ ] Add `validatePromotionPreview()` method
  - [ ] Update `createBooking()` to include promotionCode

- [ ] `src/app/components/booking/booking.component.html`
  - [ ] Add promotion selector UI
  - [ ] Add discount preview UI

- [ ] `src/app/components/booking/booking.component.scss`
  - [ ] Add styles for promotion selector
  - [ ] Add styles for discount preview

---

### **Step 3: Update My Bookings Component** 🗑️

- [ ] `src/app/components/my-bookings/my-bookings.component.ts`
  - [ ] Remove promotion-related properties
  - [ ] Remove `loadMyPromotions()` method
  - [ ] Remove `togglePromotionSelector()` method
  - [ ] Remove `selectPromotion()` method
  - [ ] Remove `validatePromotion()` method
  - [ ] Remove `clearPromotion()` method
  - [ ] Simplify `handlePayment()` - remove promotion logic

- [ ] `src/app/components/my-bookings/my-bookings.component.html`
  - [ ] Remove promotion selector UI
  - [ ] Add promotion info display (if already applied)

---

### **Step 4: Update Services** 🔧

- [ ] `src/app/services/booking.service.ts`
  - [ ] Update `initPayment()` comments
  - [ ] Remove promotion-related logging

---

### **Step 5: Testing** 🧪

- [ ] Test booking WITHOUT promotion
- [ ] Test booking WITH promotion
  - [ ] Validate promotion preview shows correct amounts
  - [ ] Verify promotion is consumed after booking creation
  - [ ] Check booking.totalPrice is discounted
- [ ] Test payment flow
  - [ ] Verify payment amount = booking.totalPrice
  - [ ] No promotion code sent to payment endpoint
- [ ] Test promotion refund on cancellation
  - [ ] Cancel PENDING booking → Promotion refunded
  - [ ] Cancel CONFIRMED booking → Promotion refunded
  - [ ] Cancel PAID booking → Promotion NOT refunded

---

## 🚨 CRITICAL NOTES

### **Backend Requirements**

Đảm bảo backend đã implement:

1. **POST /bookings/create** accepts `promotionCode` + `originalAmount`
2. **POST /bookings/create** validates promotion và applies discount
3. **POST /bookings/create** returns `totalPrice` = discounted price
4. **PUT /bookings/{id}/cancel** refunds promotion if not PAID
5. **GET /promotions/validate** accepts `propertyId`, `checkIn`, `checkOut` (not `bookingId`)

### **Data Migration**

Nếu có bookings cũ trong DB:
- Bookings cũ có `totalPrice` = original price
- Bookings mới sẽ có `totalPrice` = discounted price
- Cần add `originalAmount` field để phân biệt

---

## 📊 EFFORT ESTIMATION

| Phase | Files to Change | Estimated Time |
|-------|----------------|----------------|
| Phase 1: Models & Interfaces | 3 files | 30 minutes |
| Phase 2: Booking Component | 3 files | 2 hours |
| Phase 3: My Bookings Component | 2 files | 1 hour |
| Phase 4: Init Payment | 2 files | 30 minutes |
| Phase 5: Clean Up | Multiple files | 1 hour |
| Testing | - | 2 hours |
| **TOTAL** | **~12 files** | **~7 hours** |

---

## ✅ BENEFITS OF NEW FLOW

1. ✅ **Better UX:** User sees final price BEFORE submitting booking
2. ✅ **Simpler Payment:** No promotion logic in payment flow
3. ✅ **Consistent Price:** `booking.totalPrice` = actual amount to pay
4. ✅ **Early Validation:** Invalid promotions caught before booking creation
5. ✅ **Clear Intent:** User commits to promotion when creating booking

---

## 🔄 ROLLBACK PLAN

If migration fails:

1. Keep both `validatePromotion()` and `validatePromotionForBooking()` methods
2. Add feature flag: `USE_NEW_PROMOTION_FLOW = false`
3. Conditionally render old/new UI based on flag
4. Backend can support both flows simultaneously

---

**End of Migration Plan**


