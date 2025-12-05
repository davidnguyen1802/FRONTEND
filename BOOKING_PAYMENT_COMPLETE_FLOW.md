# 🏨 BOOKING & PAYMENT COMPLETE FLOW DOCUMENTATION

> **Comprehensive guide of the complete booking and payment flow**  
> **Last Updated:** November 4, 2025  
> **Flow Type:** Request-to-Book with Promotion Support

---

## 📑 TABLE OF CONTENTS

1. [Overview](#overview)
2. [Flow Diagram](#flow-diagram)
3. [Step-by-Step User Journey](#step-by-step-user-journey)
4. [API Calls Reference](#api-calls-reference)
5. [Component Actions & Buttons](#component-actions--buttons)
6. [Console Log Monitoring](#console-log-monitoring)
7. [Error Handling](#error-handling)

---

## 🎯 OVERVIEW

### **Booking Model:**
- **Type:** Request-to-Book (Instant Book không được dùng)
- **Flow:** Guest Request → Host Approval → Guest Payment
- **Payment Deadline:** 24 hours after host approval
- **Promotion Support:** Yes (applied during payment initialization)

### **Key Features:**
- ✅ Date range picker with blocked dates
- ✅ Guest count validation (adults, children, infants, pets)
- ✅ Host approval required before payment
- ✅ 24-hour payment countdown timer
- ✅ Promotion code selection & validation
- ✅ Real-time discount preview
- ✅ PayOS integration for payment
- ✅ Webhook-based payment confirmation
- ✅ Status polling after payment return

---

## 📊 FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────────────┐
│                     BOOKING & PAYMENT FLOW                      │
└─────────────────────────────────────────────────────────────────┘

PHASE 1: BROWSE & SELECT
┌─────────────────┐
│  Browse Homes   │ → User browses property list
│  /properties    │    API: GET /properties/type/{type}?page=0&size=9
└────────┬────────┘
         │
         v
┌─────────────────┐
│ View Property   │ → User clicks on property card
│  /properties/:id│    API: GET /properties/{id}
└────────┬────────┘
         │
         │ User fills:
         │  - Date range (check-in, check-out)
         │  - Guest counts (adults, children, infants, pets)
         │  - Views amenities, reviews, photos
         │
         v
    [Book Now]     → Navigates to /booking with query params


PHASE 2: CREATE BOOKING REQUEST
┌─────────────────┐
│ Booking Page    │ → Auto-filled from query params
│    /booking     │    - Property ID
└────────┬────────┘    - Check-in/out dates
         │             - Guest counts
         │
         │ User can adjust:
         │  - Dates (via date range picker)
         │  - Guest counts
         │  - Special requests (notes)
         │
         v
[Submit Booking Request]
         │
         │ API: GET /bookings/check-availability
         │      Params: propertyId, checkIn, checkOut
         │
         v
    Availability OK?
         │
         ├─ NO → Show error message
         │       "Property not available for selected dates"
         │
         └─ YES → Proceed to create booking
                  │
                  v
              API: POST /bookings/create
                   Body: {
                     userId, propertyId, checkIn, checkOut,
                     numAdults, numChildren, num_infant,
                     numPet, notes
                   }
                  │
                  v
              Booking Created
              Status: PENDING
              │
              │ Success message shown:
              │ "Booking request submitted! Wait for host approval.
              │  You'll have 24 hours to pay after approval."
              │
              v
         Redirect to /orders (My Bookings)
         after 3 seconds


PHASE 3: HOST APPROVAL (Backend/Host Dashboard)
┌─────────────────┐
│  Host Dashboard │ → Host sees PENDING bookings
│  /host/bookings │    API: GET /bookings/host/{hostId}/filter
└────────┬────────┘         ?status=PENDING&page=0&size=20
         │
         │ Host reviews booking:
         │  - Guest info, dates, price
         │  - Checks calendar conflicts
         │
         v
    Host Decision?
         │
         ├─ REJECT
         │  │
         │  v
         │  API: PUT /bookings/{id}/reject
         │       Params: hostId, reason
         │  │
         │  v
         │  Booking Status: REJECTED
         │  Guest notified (email/notification)
         │
         └─ APPROVE
            │
            v
            API: PUT /bookings/{id}/approve
                 Params: hostId
            │
            v
            Booking Status: CONFIRMED
            paymentDeadline = now + 24 hours
            │
            │ Guest notified: "Your booking is approved!
            │                  Pay within 24 hours."
            v
       Guest sees CONFIRMED status in /orders


PHASE 4: GUEST PAYMENT (with Promotion)
┌─────────────────┐
│  My Bookings    │ → Guest navigates to /orders
│    /orders      │    API: GET /bookings/user/{userId}
└────────┬────────┘
         │
         │ Page shows:
         │  - All bookings with status badges
         │  - CONFIRMED bookings show countdown timer
         │  - "Pay Now" button enabled
         │
         v
    OPTIONAL: Apply Promotion
         │
         │ Guest clicks [Apply Promotion Code]
         │    ↓
         │ API: GET /promotions/user-promotions
         │      Params: pageIndex=0, pageSize=100
         │    ↓
         │ Shows list of user's ACTIVE promotions
         │    ↓
         │ Guest clicks promotion to select
         │    ↓
         │ API: GET /promotions/validate
         │      Params: code={code}, bookingId={id}
         │    ↓
         │ Response: PromotionPreviewDTO {
         │   isValid: true/false,
         │   originalAmount: 1000000,
         │   discountAmount: 100000,
         │   finalAmount: 900000,
         │   errorMessage: "..." (if invalid)
         │ }
         │    ↓
         │ Shows discount preview:
         │   Original Price:  1,000,000 VND
         │   Discount:        -100,000 VND
         │   ─────────────────────────────
         │   Final Price:      900,000 VND
         │   💰 You save 100,000 VND!
         │
         v
    Guest clicks [Pay Now]
         │
         │ Validation:
         │  - Check if payment deadline expired
         │  - Check if selected promotion is valid
         │
         v
    Valid? → YES
         │
         v
    API: POST /bookings/init-payment
         Body: {
           bookingId: 123,
           promotionCode: "SUMMER2025" (optional),
           returnUrl: "http://localhost:4200/payment/success",
           cancelUrl: "http://localhost:4200/payment/cancel"
         }
         │
         │ Backend:
         │  1. Validates promotion (if provided)
         │  2. Locks promotion (isLocked = true)
         │  3. Calculates discounted amount
         │  4. Creates PayOS payment link
         │  5. Returns InitPaymentResponse
         │
         v
    Response: {
      code: 200,
      data: {
        paymentUrl: "https://pay.payos.vn/...",
        orderCode: "ORD20251104123456",
        amount: 900000,
        originalAmount: 1000000,
        discountAmount: 100000,
        promotionApplied: true
      }
    }
         │
         │ Show success message:
         │ "Promotion applied! You saved 100,000 VND"
         │
         v
    Redirect to PayOS Payment Page
    window.location.href = paymentUrl


PHASE 5: PAYOS PAYMENT
┌─────────────────┐
│  PayOS Page     │ → User enters payment details
│ (External Site) │    - Card number, CVV, etc.
└────────┬────────┘    - Or bank transfer
         │
         v
    User Pays?
         │
         ├─ CANCEL
         │  │
         │  v
         │  PayOS redirects to cancelUrl
         │  /payment/cancel?bookingId=123&status=cancelled
         │  │
         │  │ Backend unlocks promotion (isLocked = false)
         │  │ Booking status remains CONFIRMED
         │  │
         │  v
         │  Show error: "Payment cancelled. Try again."
         │  Redirect to /orders after 3 seconds
         │
         └─ SUCCESS
            │
            │ PayOS processes payment
            │    ↓
            │ PayOS calls backend webhook (in background)
            │ POST /api/payment/payos-webhook
            │ Headers: webhook signature verification
            │ Body: {
            │   orderCode, amount, transactionDateTime,
            │   accountNumber, reference, ...
            │ }
            │    ↓
            │ Backend webhook handler:
            │  1. Verify webhook signature
            │  2. Find booking by orderCode
            │  3. Update Booking.status = PAID
            │  4. Create Transaction record
            │  5. If promotion used:
            │     - Set UserPromotion.status = INACTIVE
            │     - Set UserPromotion.isLocked = false
            │     - Increment Promotion.timesUsed
            │     - Create PromotionUsage record
            │  6. Send confirmation email to guest
            │    ↓
            │ PayOS redirects user to returnUrl
            │ /payment/success?bookingId=123
            v


PHASE 6: PAYMENT SUCCESS POLLING
┌─────────────────┐
│ Payment Success │ → Page loads with bookingId from URL
│ /payment/success│    Shows: "Processing your payment..."
└────────┬────────┘
         │
         │ Start polling payment status
         │ (every 2 seconds, max 10 attempts)
         │
         v
    Polling Loop:
         │
         v
    API: GET /api/payment/status/{bookingId}
         │
         v
    Response: {
      code: 200,
      data: {
        bookingStatus: "PAID" / "CONFIRMED",
        transactionStatus: "SUCCESS" / "PENDING",
        amount: 900000,
        paidAt: "2025-11-04T15:30:00"
      }
    }
         │
         v
    Status Check:
         │
         ├─ bookingStatus === "PAID"
         │  │
         │  v
         │  Stop polling
         │  Show success UI:
         │   ✓ Payment Successful!
         │   Booking #123 confirmed
         │   Promotion applied: Saved 100,000 VND
         │   [View My Bookings] [Back to Home]
         │
         └─ bookingStatus === "CONFIRMED"
            │
            v
            Continue polling (webhook not processed yet)
            Attempt count < 10?
            │
            ├─ YES → Wait 2 seconds, retry
            │
            └─ NO → Timeout
                    Show warning:
                    "Payment processing. Check My Bookings later."
                    Redirect to /orders


PHASE 7: BOOKING CONFIRMED
┌─────────────────┐
│  My Bookings    │ → User navigates to /orders
│    /orders      │    API: GET /bookings/user/{userId}
└────────┬────────┘
         │
         │ Shows booking with:
         │  - Status: PAID ✅
         │  - Total Price: 900,000 VND
         │  - Promotion Applied: SUMMER2025
         │  - Payment Date: 04/11/2025
         │
         v
    Booking Complete! 🎉
         │
         │ On check-in date:
         │ Backend automatically updates status → COMPLETED
         │
         v
    Future: Guest can leave review
```

---

## 🚶 STEP-BY-STEP USER JOURNEY

### **👤 USER PERSPECTIVE**

#### **Step 1: Browse Properties**
**Page:** `/properties/type/:type`  
**Actions:**
- View property cards with photos, price, rating
- Apply filters (location, price range, amenities)
- Sort results

**Button Clicks:**
- None initially
- Click on property card → Navigate to detail page

**API Calls:**
```
🔵 GET /properties/type/{type}
   Params: page=0, size=9, sortBy=pricePerNight, sortDirection=ASC
   Response: List of properties
```

---

#### **Step 2: View Property Details**
**Page:** `/properties/:id`  
**Actions:**
- View photo gallery (carousel)
- Read description, amenities, reviews
- Check availability calendar
- Select dates using date range picker
- Set guest counts (adults, children, infants, pets)

**Button Clicks:**
- `[Book Now]` → Navigate to `/booking` with query params

**API Calls:**
```
🔵 GET /properties/{id}
   Response: Property details, images, reviews, amenities
```

**Navigation:**
```javascript
router.navigate(['/booking'], { 
  queryParams: { 
    propertyId: 123,
    checkIn: '2025-11-10',
    checkOut: '2025-11-15',
    adults: 2,
    children: 0,
    infants: 0,
    pets: 0
  }
});
```

---

#### **Step 3: Create Booking Request**
**Page:** `/booking`  
**Actions:**
- Review auto-filled information
- Adjust dates if needed (date range picker)
- Adjust guest counts
- Add special requests (notes)
- Submit booking request

**Button Clicks:**
- `[📝 Submit Booking Request]` → Trigger form submission

**API Calls:**
```
1️⃣ Check Availability (optional, done before create):
   🔵 GET /bookings/check-availability
      Params: {
        propertyId: 123,
        checkIn: "2025-11-10T14:00:00",
        checkOut: "2025-11-15T11:00:00"
      }
      Response: { code: 200, data: true } (available)

2️⃣ Create Booking:
   🔵 POST /bookings/create
      Body: {
        userId: 456,
        propertyId: 123,
        checkIn: "2025-11-10T14:00:00",
        checkOut: "2025-11-15T11:00:00",
        numAdults: 2,
        numChildren: 0,
        num_infant: 0,
        numPet: 0,
        notes: "Early check-in if possible"
      }
      Response: {
        code: 201,
        message: "Booking created successfully",
        data: {
          booking: {
            id: 789,
            status: "PENDING",
            totalPrice: 1000000,
            ...
          }
        }
      }
```

**Result:**
- Success message displayed
- Auto-redirect to `/orders` after 3 seconds

---

#### **Step 4: Wait for Host Approval**
**Page:** `/orders` (My Bookings)  
**Actions:**
- View booking with status `PENDING`
- Wait for notification (email/in-app)

**Button Clicks:**
- `[View Property]` → Navigate to property detail
- `[Cancel Booking]` → Cancel request (optional)

**API Calls:**
```
🔵 GET /bookings/user/{userId}
   Response: Array of bookings with status
   
   Example booking:
   {
     id: 789,
     status: "PENDING", // or "Pending"
     propertyId: 123,
     propertyName: "Cozy Beach House",
     checkIn: "2025-11-10T14:00:00",
     checkOut: "2025-11-15T11:00:00",
     totalPrice: 1000000,
     ...
   }
```

**Display:**
- Status badge: `⏳ Pending Approval` (yellow)
- No payment button yet

---

#### **Step 5: Host Approves Booking**
> *This happens on host side - backend updates booking*

**Host Actions (Host Dashboard):**
1. Navigate to `/host/bookings`
2. See PENDING bookings
3. Click `[Preview]` to check conflicts
4. Click `[Approve]` or `[Reject]`

**API Calls (Host Side):**
```
1️⃣ Preview Approval:
   🔵 GET /bookings/{bookingId}/approve/preview?hostId={hostId}
      Response: {
        canApprove: true,
        conflicts: [],
        paymentDeadline: "2025-11-05T15:00:00"
      }

2️⃣ Approve Booking:
   🔵 PUT /bookings/{bookingId}/approve?hostId={hostId}
      Response: {
        code: 200,
        data: {
          id: 789,
          status: "CONFIRMED",
          paymentDeadline: "2025-11-05T15:00:00",
          ...
        }
      }
```

**Result:**
- Booking status changes: `PENDING` → `CONFIRMED`
- `paymentDeadline` set to 24 hours from now
- Guest receives notification

---

#### **Step 6: Apply Promotion (Optional)**
**Page:** `/orders` (My Bookings)  
**Actions:**
- See booking status changed to `CONFIRMED`
- See countdown timer: "23h 59m 30s"
- Click `[🎫 Apply Promotion Code]`

**Button Clicks:**
- `[🎫 Apply Promotion Code]` → Toggle promotion selector

**API Calls:**
```
1️⃣ Load User's Promotions:
   🔵 GET /promotions/user-promotions
      Params: pageIndex=0, pageSize=100
      Response: {
        code: 200,
        data: {
          content: [
            {
              id: 1,
              userId: 456,
              promotion: {
                code: "SUMMER2025",
                name: "Summer Sale 2025",
                discountType: "PERCENTAGE",
                discountValue: 10,
                minPurchaseLimit: 500000
              },
              status: "ACTIVE",
              isLocked: false,
              expiresAt: "2025-12-31T23:59:59"
            },
            {
              id: 2,
              userId: 456,
              promotion: {
                code: "FLASH100K",
                name: "Flash Sale",
                discountType: "FIXED_AMOUNT",
                discountValue: 100000,
                minPurchaseLimit: 0
              },
              status: "ACTIVE",
              isLocked: false,
              expiresAt: null
            }
          ],
          totalElements: 2,
          ...
        }
      }
```

**Display:**
- Promotion selector expands
- Shows list of available promotions with:
  - Code, name, expiry date
  - Discount value (10% OFF / 100,000 VND OFF)
  - Visual selection state

**Next Action:**
- User clicks on a promotion card to select

---

#### **Step 7: Validate Promotion**
**Page:** `/orders` (My Bookings)  
**Actions:**
- Click on promotion card
- System validates promotion

**Button Clicks:**
- Click promotion card → Auto-trigger validation

**API Calls:**
```
🔵 GET /promotions/validate
   Params: {
     code: "SUMMER2025",
     bookingId: 789
   }
   Response: {
     code: 200,
     data: {
       isValid: true,
       originalAmount: 1000000,
       discountAmount: 100000,
       finalAmount: 900000,
       errorMessage: null
     }
   }
   
   OR (if invalid):
   
   Response: {
     code: 200,
     data: {
       isValid: false,
       originalAmount: 1000000,
       discountAmount: 0,
       finalAmount: 1000000,
       errorMessage: "Promotion expired"
     }
   }
```

**Display (Valid Promotion):**
```
✅ Promotion Applied!                           [✕]

Original Price:     1,000,000 VND
Discount:            -100,000 VND
─────────────────────────────────────────
Final Price:          900,000 VND

💰 You save 100,000 VND!
```

**Display (Invalid Promotion):**
```
❌ Invalid Promotion                             [✕]

Promotion has expired

[Try Another Promotion]
```

**Actions:**
- Valid: Proceed to payment
- Invalid: Clear selection, try another

---

#### **Step 8: Initialize Payment**
**Page:** `/orders` (My Bookings)  
**Actions:**
- Review final price
- Click Pay Now button

**Button Clicks:**
- `[💳 Pay Now (Save 100,000 VND)]` → Initialize payment

**API Calls:**
```
🔵 POST /bookings/init-payment
   Body: {
     bookingId: 789,
     promotionCode: "SUMMER2025",
     returnUrl: "http://localhost:4200/payment/success",
     cancelUrl: "http://localhost:4200/payment/cancel"
   }
   Response: {
     code: 200,
     message: "Payment initialized successfully",
     data: {
       paymentUrl: "https://pay.payos.vn/web/9e3f23a7...",
       orderCode: "ORD20251104153000",
       amount: 900000,
       originalAmount: 1000000,
       discountAmount: 100000,
       promotionApplied: true,
       bookingId: 789
     }
   }
```

**Backend Actions (during init-payment):**
1. Validate promotion (again, server-side)
2. **Lock promotion:** `UserPromotion.isLocked = true`
3. Calculate final amount
4. Create PayOS payment order
5. Return payment URL

**Result:**
- Success message: "Promotion applied! You saved 100,000 VND"
- Redirect to PayOS after 1.5 seconds
- `window.location.href = paymentUrl`

---

#### **Step 9: Complete Payment on PayOS**
**Page:** `https://pay.payos.vn/...` (External)  
**Actions:**
- Enter payment details (card/bank)
- Confirm payment

**User Actions:**
- Option 1: Complete payment → Success
- Option 2: Cancel → Back to booking

**No Frontend API Calls (External site)**

**What Happens (Backend):**
```
SCENARIO A: User Completes Payment
─────────────────────────────────────
1. PayOS processes payment
2. PayOS sends webhook to backend:
   
   🔵 POST /api/payment/payos-webhook
      Headers: {
        "X-PayOS-Signature": "signature...",
        "Content-Type": "application/json"
      }
      Body: {
        orderCode: "ORD20251104153000",
        amount: 900000,
        description: "Payment for booking 789",
        accountNumber: "12345678",
        reference: "FT2025110415300001",
        transactionDateTime: "2025-11-04T15:30:45",
        currency: "VND",
        paymentLinkId: "abc123",
        code: "00",
        desc: "Thành công",
        counterAccountBankId: "",
        counterAccountBankName: "",
        counterAccountName: "",
        counterAccountNumber: "",
        virtualAccountName: "",
        virtualAccountNumber: ""
      }

3. Backend webhook handler:
   a. Verify signature
   b. Find booking by orderCode
   c. Update Booking.status = PAID
   d. Create Transaction record
   e. Process promotion:
      - Set UserPromotion.status = INACTIVE
      - Set UserPromotion.isLocked = false
      - Increment Promotion.timesUsed
      - Create PromotionUsage record
   f. Send email confirmation
   
4. PayOS redirects user:
   window.location.href = returnUrl + "?bookingId=789"


SCENARIO B: User Cancels Payment
─────────────────────────────────────
1. User clicks "Cancel" on PayOS
2. PayOS redirects user:
   window.location.href = cancelUrl + "?bookingId=789&status=cancelled"
   
3. Backend unlocks promotion (via API or scheduled job):
   - UserPromotion.isLocked = false
   - Booking.status remains CONFIRMED
```

---

#### **Step 10: Payment Success Page**
**Page:** `/payment/success?bookingId=789`  
**Actions:**
- Page loads
- Shows loading state
- Polls payment status

**Button Clicks:**
- None initially
- After success: `[View My Bookings]` or `[Back to Home]`

**API Calls (Polling):**
```
Polling loop (every 2 seconds, max 10 attempts):

🔵 GET /api/payment/status/{bookingId}
   Response (Attempt 1-3, webhook not processed yet):
   {
     code: 200,
     data: {
       bookingId: 789,
       bookingStatus: "CONFIRMED",
       transactionStatus: "PENDING",
       amount: 900000,
       paidAt: null
     }
   }
   → Continue polling...
   
   Response (Attempt 4+, webhook processed):
   {
     code: 200,
     data: {
       bookingId: 789,
       bookingStatus: "PAID",
       transactionStatus: "SUCCESS",
       amount: 900000,
       paidAt: "2025-11-04T15:30:45"
     }
   }
   → Stop polling, show success!
```

**Display Timeline:**
```
[0-8 seconds]
🔄 Processing your payment...
Please wait while we confirm your booking.

[8+ seconds, webhook processed]
✓ Payment Successful!

Your booking has been confirmed.
Booking #789 is now PAID.

Promotion applied: You saved 100,000 VND!

Payment Date: November 4, 2025 3:30 PM
Transaction ID: FT2025110415300001

[View My Bookings]  [Back to Home]
```

**Auto-redirect:**
- If timeout (10 attempts): Redirect to `/orders`
- Show message: "Payment processing. Check your bookings."

---

#### **Step 11: View Confirmed Booking**
**Page:** `/orders` (My Bookings)  
**Actions:**
- Navigate back to orders
- See updated booking status

**Button Clicks:**
- `[View My Bookings]` → Navigate to `/orders`

**API Calls:**
```
🔵 GET /bookings/user/{userId}
   Response: {
     code: 200,
     data: [
       {
         id: 789,
         status: "PAID", // Updated!
         propertyId: 123,
         propertyName: "Cozy Beach House",
         checkIn: "2025-11-10T14:00:00",
         checkOut: "2025-11-15T11:00:00",
         totalPrice: 1000000,
         finalPrice: 900000,
         promotionApplied: true,
         promotionCode: "SUMMER2025",
         discountAmount: 100000,
         paidAt: "2025-11-04T15:30:45",
         ...
       }
     ]
   }
```

**Display:**
- Status badge: `💳 Paid` (green)
- Shows promotion info
- No payment button
- Can cancel (with refund rules)

---

## 🔌 API CALLS REFERENCE

### **Property APIs**

| Endpoint | Method | When Called | Component | Purpose |
|----------|--------|-------------|-----------|---------|
| `/properties/type/{type}` | GET | On page load | `PropertyListComponent` | Get properties by type |
| `/properties/{id}` | GET | On property view | `DetailPropertyComponent` | Get property details |

**Example:**
```typescript
// PropertyListComponent
ngOnInit() {
  this.loadProperties();
}

loadProperties() {
  this.propertyService.getPropertiesByType(
    this.propertyType,
    this.currentPage,
    this.pageSize
  ).subscribe({
    next: (response) => {
      this.properties = response.data.content;
    }
  });
}
```

---

### **Booking APIs**

| Endpoint | Method | When Called | Component | Purpose |
|----------|--------|-------------|-----------|---------|
| `/bookings/check-availability` | GET | Before create | `BookingComponent` | Check property availability |
| `/bookings/create` | POST | Submit booking | `BookingComponent` | Create booking request |
| `/bookings/user/{userId}` | GET | My Bookings load | `MyBookingsComponent` | Get user's bookings |
| `/bookings/{id}` | GET | View booking | Various | Get booking details |
| `/bookings/{id}/cancel` | PUT | Cancel booking | `MyBookingsComponent` | Cancel booking |

**Example:**
```typescript
// BookingComponent
onSubmit() {
  // 1. Check availability
  this.bookingService.checkAvailability(
    this.bookingData.propertyId,
    checkInISO,
    checkOutISO
  ).subscribe({
    next: (response) => {
      if (response.data) {
        // Available, create booking
        this.createBooking(checkInISO, checkOutISO);
      } else {
        // Not available
        this.errorMessage = 'Property not available';
      }
    }
  });
}

createBooking(checkInISO: string, checkOutISO: string) {
  const request = {
    userId: this.tokenService.getUserId(),
    propertyId: this.bookingData.propertyId,
    checkIn: checkInISO,
    checkOut: checkOutISO,
    numAdults: this.bookingData.numAdults,
    numChildren: this.bookingData.numChildren,
    num_infant: this.bookingData.num_infant,
    numPet: this.bookingData.numPet,
    notes: this.bookingData.notes
  };

  this.bookingService.createBooking(request).subscribe({
    next: (response) => {
      if (response.code === 201) {
        this.successMessage = 'Booking created!';
        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 3000);
      }
    }
  });
}
```

---

### **Promotion APIs**

| Endpoint | Method | When Called | Component | Purpose |
|----------|--------|-------------|-----------|---------|
| `/promotions` | GET | Browse promotions | `PromotionsComponent` | Get public promotions |
| `/promotions/claim` | POST | Claim promotion | `PromotionsComponent` | Claim to wallet |
| `/promotions/user-promotions` | GET | My Promotions load | `MyPromotionsComponent`, `MyBookingsComponent` | Get user's promotions |
| `/promotions/validate` | GET | Select promotion | `MyBookingsComponent` | Validate & preview |

**Example:**
```typescript
// MyBookingsComponent
loadMyActivePromotions() {
  this.promotionService.getMyPromotions(0, 100).subscribe({
    next: (response) => {
      // Filter only ACTIVE and not locked
      this.myActivePromotions = response.data.content.filter(
        p => p.status === 'ACTIVE' && !p.isLocked
      );
    }
  });
}

selectPromotion(code: string, bookingId: number) {
  this.selectedPromotionCode[bookingId] = code;
  this.validatePromotion(code, bookingId);
}

validatePromotion(code: string, bookingId: number) {
  this.promotionService.validatePromotion(code, bookingId).subscribe({
    next: (response) => {
      if (response.data.isValid) {
        // Show discount preview
        this.promotionPreviews[bookingId] = response.data;
      } else {
        // Show error
        this.modalService.showError(response.data.errorMessage);
      }
    }
  });
}
```

---

### **Payment APIs**

| Endpoint | Method | When Called | Component | Purpose |
|----------|--------|-------------|-----------|---------|
| `/bookings/init-payment` | POST | Pay Now click | `MyBookingsComponent` | Initialize payment |
| `/api/payment/status/{bookingId}` | GET | Return from PayOS | `PaymentSuccessComponent` | Poll payment status |
| `/api/payment/payos-webhook` | POST | PayOS callback | Backend Only | Process payment |

**Example:**
```typescript
// MyBookingsComponent
handlePayment(bookingId: number) {
  const request: InitPaymentRequest = {
    bookingId: bookingId,
    promotionCode: this.selectedPromotionCode[bookingId] || undefined,
    returnUrl: `${window.location.origin}/payment/success`,
    cancelUrl: `${window.location.origin}/payment/cancel`
  };

  this.bookingService.initPayment(request).subscribe({
    next: (response) => {
      if (response.data?.paymentUrl) {
        // Show savings message
        if (response.data.promotionApplied) {
          this.modalService.showSuccess(
            `You saved ${response.data.discountAmount} VND!`
          );
        }
        
        // Redirect to PayOS
        setTimeout(() => {
          window.location.href = response.data.paymentUrl;
        }, 1500);
      }
    }
  });
}
```

```typescript
// PaymentSuccessComponent
startPolling() {
  this.pollingInterval = setInterval(() => {
    if (this.pollingAttempts >= this.maxPollingAttempts) {
      clearInterval(this.pollingInterval);
      this.showTimeout();
      return;
    }
    
    this.pollingAttempts++;
    this.checkPaymentStatus();
  }, 2000); // Poll every 2 seconds
}

checkPaymentStatus() {
  this.paymentService.checkPaymentStatus(this.bookingId).subscribe({
    next: (response) => {
      if (response.data.bookingStatus === 'PAID') {
        // Success!
        clearInterval(this.pollingInterval);
        this.showSuccess = true;
      }
      // Else: continue polling
    }
  });
}
```

---

### **Host APIs (for reference)**

| Endpoint | Method | When Called | Component | Purpose |
|----------|--------|-------------|-----------|---------|
| `/bookings/host/{hostId}/filter` | GET | Host dashboard load | `HostDashboardComponent` | Get host bookings |
| `/bookings/{id}/approve/preview` | GET | Before approve | `HostDashboardComponent` | Check conflicts |
| `/bookings/{id}/approve` | PUT | Approve click | `HostDashboardComponent` | Approve booking |
| `/bookings/{id}/reject` | PUT | Reject click | `HostDashboardComponent` | Reject booking |

---

## 🎬 COMPONENT ACTIONS & BUTTONS

### **DetailPropertyComponent (`/properties/:id`)**

#### **Interactive Elements:**

| Element | Type | Action | Result |
|---------|------|--------|--------|
| Date Range Picker | Component | Select check-in/out | Updates `selectedDateRange` |
| Adults `[+]` | Button | Click | Increment `guestCounts.adults` |
| Adults `[-]` | Button | Click | Decrement `guestCounts.adults` |
| Children `[+]` | Button | Click | Increment `guestCounts.children` |
| Children `[-]` | Button | Click | Decrement `guestCounts.children` |
| Infants `[+]` | Button | Click | Increment `guestCounts.infants` |
| Infants `[-]` | Button | Click | Decrement `guestCounts.infants` |
| Pet Checkbox | Checkbox | Toggle | Enable pet count input |
| Pets `[+]` | Button | Click | Increment `guestCounts.pets` |
| Pets `[-]` | Button | Click | Decrement `guestCounts.pets` |
| `[Book Now]` | Button | Click | Navigate to `/booking` with params |
| Heart Icon | Button | Click | Add/remove from wishlist |
| Image Thumbnail | Button | Click | Change main image |
| `[Previous]` Image | Button | Click | Show previous image |
| `[Next]` Image | Button | Click | Show next image |

#### **Code:**
```typescript
bookNow() {
  // Validate login
  if (!this.isLoggedIn) {
    this.modalService.showError('Please login to book!');
    this.router.navigate(['/login']);
    return;
  }

  // Validate dates
  if (!this.selectedDateRange) {
    this.modalService.showError('Please select dates');
    return;
  }

  // Navigate with query params
  this.router.navigate(['/booking'], { 
    queryParams: { 
      propertyId: this.propertyId,
      checkIn: this.formatDateToYYYYMMDD(this.selectedDateRange.checkIn),
      checkOut: this.formatDateToYYYYMMDD(this.selectedDateRange.checkOut),
      adults: this.guestCounts.adults,
      children: this.guestCounts.children,
      infants: this.guestCounts.infants,
      pets: this.guestCounts.pets
    }
  });
}
```

---

### **BookingComponent (`/booking`)**

#### **Interactive Elements:**

| Element | Type | Action | Result |
|---------|------|--------|--------|
| Date Range Picker | Component | Select dates | Updates `bookingData.checkIn/checkOut` |
| Adults Input | Number Input | Change value | Updates `bookingData.numAdults` |
| Children Input | Number Input | Change value | Updates `bookingData.numChildren` |
| Infants Input | Number Input | Change value | Updates `bookingData.num_infant` |
| Pet Checkbox | Checkbox | Toggle | Enable/disable `bookingData.numPet` |
| Pets Input | Number Input | Change value | Updates `bookingData.numPet` |
| Notes Textarea | Textarea | Type text | Updates `bookingData.notes` |
| `[📝 Submit Booking Request]` | Button | Click | Submit form, create booking |

#### **Code:**
```typescript
onSubmit() {
  // Validate
  if (!this.token) {
    this.errorMessage = 'Please login';
    this.router.navigate(['/login']);
    return;
  }

  if (!this.bookingData.checkIn || !this.bookingData.checkOut) {
    this.errorMessage = 'Dates required';
    return;
  }

  // Check availability first
  this.bookingService.checkAvailability(
    this.bookingData.propertyId,
    checkInISO,
    checkOutISO
  ).subscribe({
    next: (response) => {
      if (response.data) {
        this.createBooking(checkInISO, checkOutISO);
      } else {
        this.errorMessage = 'Property not available';
      }
    },
    error: () => {
      // Continue anyway
      this.createBooking(checkInISO, checkOutISO);
    }
  });
}

createBooking(checkInISO: string, checkOutISO: string) {
  const request = { ...this.bookingData, checkIn: checkInISO, checkOut: checkOutISO };
  
  this.bookingService.createBooking(request).subscribe({
    next: (response) => {
      if (response.code === 201) {
        this.successMessage = 'Booking request submitted successfully!';
        setTimeout(() => {
          this.router.navigate(['/orders']);
        }, 3000);
      }
    },
    error: (error) => {
      this.errorMessage = error.error?.message || 'Error creating booking';
    }
  });
}
```

---

### **MyBookingsComponent (`/orders`)**

#### **Interactive Elements:**

| Element | Type | Action | Result |
|---------|------|--------|--------|
| `[+ New Booking]` | Button | Click | Navigate to `/booking` |
| `[🎫 Apply Promotion Code]` | Button | Click | Toggle promotion selector |
| Promotion Card | Clickable Div | Click | Select & validate promotion |
| `[✕]` Clear | Button | Click | Clear selected promotion |
| `[💳 Pay Now]` | Button | Click | Initialize payment |
| `[View Property]` | Button | Click | Navigate to property detail |
| `[Cancel Booking]` | Button | Click | Cancel booking (prompt for reason) |

#### **Conditional Display:**

| Button | Shown When | Enabled When |
|--------|------------|--------------|
| `[Apply Promotion]` | `status === CONFIRMED` | Always |
| `[Pay Now]` | `status === CONFIRMED && !isPaymentExpired` | No invalid promotion selected |
| `[Cancel Booking]` | `status === PENDING/CONFIRMED/PAID` | Always |

#### **Code:**
```typescript
// Toggle promotion selector
togglePromotionSelector(bookingId: number) {
  this.showPromotionSelector[bookingId] = !this.showPromotionSelector[bookingId];
  
  if (!this.showPromotionSelector[bookingId]) {
    // Reset selection when closing
    this.selectedPromotionCode[bookingId] = '';
    this.promotionPreviews[bookingId] = null;
  }
}

// Select promotion
selectPromotion(code: string, bookingId: number) {
  this.selectedPromotionCode[bookingId] = code;
  this.validatePromotion(code, bookingId);
}

// Validate promotion
validatePromotion(code: string, bookingId: number) {
  this.validatingPromotion[bookingId] = true;
  
  this.promotionService.validatePromotion(code, bookingId).subscribe({
    next: (response) => {
      this.validatingPromotion[bookingId] = false;
      this.promotionPreviews[bookingId] = response.data;
      
      if (!response.data.isValid) {
        this.modalService.showError(response.data.errorMessage);
      }
    }
  });
}

// Handle payment
handlePayment(bookingId: number) {
  const booking = this.bookings.find(b => b.id === bookingId);
  
  // Validate
  if (booking.isPaymentExpired) {
    this.modalService.showError('Payment deadline expired');
    return;
  }
  
  const selectedCode = this.selectedPromotionCode[bookingId];
  const preview = this.promotionPreviews[bookingId];
  
  if (selectedCode && preview && !preview.isValid) {
    this.modalService.showError('Invalid promotion');
    return;
  }
  
  // Initialize payment
  const request: InitPaymentRequest = {
    bookingId: bookingId,
    promotionCode: selectedCode || undefined,
    returnUrl: `${window.location.origin}/payment/success`,
    cancelUrl: `${window.location.origin}/payment/cancel`
  };
  
  this.bookingService.initPayment(request).subscribe({
    next: (response) => {
      if (response.data?.paymentUrl) {
        if (response.data.promotionApplied) {
          this.modalService.showSuccess(
            `You saved ${response.data.discountAmount} VND!`
          );
        }
        
        setTimeout(() => {
          window.location.href = response.data.paymentUrl;
        }, 1500);
      }
    }
  });
}

// Cancel booking
cancelBooking(bookingId: number) {
  const reason = prompt('Reason for cancellation:');
  if (reason === null) return;
  
  if (!confirm('Are you sure?')) return;
  
  this.bookingService.cancelBooking(bookingId, reason || undefined).subscribe({
    next: (response) => {
      if (response.code === 200) {
        this.modalService.showSuccess('Booking cancelled');
        this.loadBookings();
      }
    }
  });
}
```

---

### **PaymentSuccessComponent (`/payment/success`)**

#### **Interactive Elements:**

| Element | Type | Action | Result |
|---------|------|--------|--------|
| `[View My Bookings]` | Button | Click | Navigate to `/orders` |
| `[Back to Home]` | Button | Click | Navigate to `/` |

#### **Auto Actions:**
- **On Load:** Extract `bookingId` from URL
- **Auto Start:** Polling loop (2s interval, max 10 attempts)
- **Auto Stop:** When status = PAID or timeout
- **Auto Redirect:** To `/orders` on timeout

#### **Code:**
```typescript
ngOnInit() {
  this.route.queryParams.subscribe(params => {
    this.bookingId = params['bookingId'] ? +params['bookingId'] : 0;
    const status = params['status'];
    
    if (status === 'cancelled') {
      this.showError = true;
      this.errorMessage = 'Payment cancelled';
      setTimeout(() => this.router.navigate(['/orders']), 3000);
      return;
    }
    
    if (this.bookingId > 0) {
      this.startPolling();
    }
  });
}

startPolling() {
  this.pollingInterval = setInterval(() => {
    if (this.pollingAttempts >= this.maxPollingAttempts) {
      clearInterval(this.pollingInterval);
      this.isPolling = false;
      this.showError = true;
      this.errorMessage = 'Payment processing. Check bookings later.';
      setTimeout(() => this.router.navigate(['/orders']), 3000);
      return;
    }
    
    this.pollingAttempts++;
    this.checkPaymentStatus();
  }, 2000);
}

checkPaymentStatus() {
  this.paymentService.checkPaymentStatus(this.bookingId).subscribe({
    next: (response) => {
      if (response.data.bookingStatus === 'PAID') {
        clearInterval(this.pollingInterval);
        this.isPolling = false;
        this.showSuccess = true;
      }
    },
    error: () => {
      // Continue polling on error
    }
  });
}
```

---

## 📊 CONSOLE LOG MONITORING

### **How to Monitor:**
1. Open browser DevTools: `F12`
2. Go to `Console` tab
3. Perform actions (book, pay, etc.)
4. Watch for colored logs

### **Log Format:**

All API calls are logged with this format:

```
=======================================
🎯 [SERVICE NAME] - [Action Description]
   Key Info: value
   URL: http://...
   Timestamp: 2025-11-04T15:30:00.000Z
=======================================
```

**Success:**
```
✅ [SERVICE NAME] - Success
   Response code: 200
   Data summary...
=======================================
```

**Error:**
```
❌ [SERVICE NAME] - Error
   Status: 400
   Message: ...
   Error: ...
=======================================
```

---

### **Example Console Output (Complete Flow):**

```javascript
// 1. View property detail
=======================================
🔵 [DETAIL-PROPERTY] Loading property detail, ID: 123
=======================================
✅ [DETAIL-PROPERTY] Property loaded successfully
   Images: 5
   First image URL: http://localhost:8080/uploads/...
=======================================

// 2. Book Now clicked
// (Navigation, no API call)

// 3. Submit booking
=======================================
🏨 BOOKING SERVICE - Creating booking
   Property ID: 123
   Check-in: 2025-11-10T14:00:00
   Check-out: 2025-11-15T11:00:00
   Guests: 2 adults, 0 children
   URL: http://localhost:8080/bookings/create
   Timestamp: 2025-11-04T10:00:00.000Z
=======================================
📤 Sending booking request: { userId: 456, propertyId: 123, ... }
=======================================
✅ BOOKING SERVICE - Success
   Response code: 201
   Booking created
   Booking ID: 789
   Status: PENDING
=======================================

// 4. Load my bookings
=======================================
🏨 BOOKING SERVICE - Getting user bookings
   User ID: 456
   URL: http://localhost:8080/bookings/user/456
   Timestamp: 2025-11-04T10:00:05.000Z
=======================================
✅ BOOKING SERVICE - Success
   Total bookings: 5
   - Pending: 1
   - Confirmed: 2
   - Completed: 2
=======================================

// 5. Load my promotions
=======================================
🎫 PROMOTION SERVICE - Getting my promotions
   URL: http://localhost:8080/promotions/user-promotions
   Params: { pageIndex: 0, pageSize: 100 }
   Timestamp: 2025-11-04T15:00:00.000Z
=======================================
✅ PROMOTION SERVICE - My promotions loaded
   Response code: 200
   Total promotions: 3
   - Active: 2
   - Used: 1
=======================================

// 6. Select promotion
🎟️ Selecting promotion: SUMMER2025 for booking: 789
=======================================
🎟️ PROMOTION SERVICE - Validating promotion
   Code: SUMMER2025
   Booking ID: 789
   URL: http://localhost:8080/promotions/validate
   Timestamp: 2025-11-04T15:00:05.000Z
=======================================
🔍 Validating promotion: SUMMER2025 for booking: 789
=======================================
✅ PROMOTION SERVICE - Validation response
   Response code: 200
   Valid: true
   Original Amount: 1000000
   Discount: 100000
   Final Amount: 900000
=======================================

// 7. Initialize payment
=======================================
💳 BOOKING SERVICE - Initializing payment
   Booking ID: 789
   Promotion Code: SUMMER2025
   Return URL: http://localhost:4200/payment/success
   Cancel URL: http://localhost:4200/payment/cancel
   URL: http://localhost:8080/bookings/init-payment
   Timestamp: 2025-11-04T15:00:10.000Z
=======================================
💳 Initializing payment with request: { bookingId: 789, promotionCode: "SUMMER2025", ... }
=======================================
✅ BOOKING SERVICE - Payment initialized
   Response code: 200
   Payment URL: https://pay.payos.vn/web/...
   Order Code: ORD20251104150010
   Amount: 900000
   Original Amount: 1000000
   Discount Amount: 100000
   💰 Saved: 100000
=======================================

// 8. User pays on PayOS (external site, no logs)

// 9. Return from PayOS
=======================================
🔙 PAYMENT RETURN - User returned from PayOS
   Booking ID: 789
   Status from URL: undefined
=======================================

// 10. Polling payment status
=======================================
🔍 PAYMENT SERVICE - Checking payment status
   Booking ID: 789
   Timestamp: 2025-11-04T15:30:20.000Z
=======================================
✅ PAYMENT SERVICE - Status check response
   Response code: 200
   Booking Status: CONFIRMED
   Transaction Status: PENDING
   Amount: 900000
   Paid At: Not paid yet
=======================================
// ... (continues polling every 2 seconds)

=======================================
🔍 PAYMENT SERVICE - Checking payment status
   Booking ID: 789
   Timestamp: 2025-11-04T15:30:28.000Z
=======================================
✅ PAYMENT SERVICE - Status check response
   Response code: 200
   Booking Status: PAID
   Transaction Status: SUCCESS
   Amount: 900000
   Paid At: 2025-11-04T15:30:25
=======================================
// Polling stopped, success shown!
```

---

### **Key Log Markers:**

| Marker | Meaning |
|--------|---------|
| 🔵 | API call initiated |
| ✅ | Success response |
| ❌ | Error response |
| 📤 | Sending request data |
| 🔙 | User returned from external site |
| 🔍 | Checking/polling status |
| 💳 | Payment-related action |
| 🎫 / 🎟️ | Promotion-related action |
| 🏨 | Booking-related action |
| 💰 | Savings/discount info |

---

## ⚠️ ERROR HANDLING

### **Common Errors & Solutions:**

#### **1. Property Not Available**
**When:** Submit booking  
**Error:** `"Property is not available for the selected dates"`  
**Cause:** Someone else booked same dates  
**Solution:** Choose different dates

**Code:**
```typescript
this.bookingService.checkAvailability(...).subscribe({
  next: (response) => {
    if (!response.data) {
      this.errorMessage = 'Property not available for selected dates';
      return;
    }
  }
});
```

---

#### **2. Payment Deadline Expired**
**When:** Click Pay Now  
**Error:** `"Payment deadline has expired"`  
**Cause:** 24 hours passed since approval  
**Solution:** Booking auto-cancelled, create new booking

**Code:**
```typescript
handlePayment(bookingId: number) {
  if (booking.isPaymentExpired) {
    this.modalService.showError('Payment deadline expired');
    return;
  }
}
```

---

#### **3. Invalid Promotion**
**When:** Select promotion  
**Error:** `"Promotion has expired"` / `"Minimum purchase not met"`  
**Cause:** Promotion expired or booking amount too low  
**Solution:** Try another promotion or proceed without

**Code:**
```typescript
validatePromotion(code, bookingId).subscribe({
  next: (response) => {
    if (!response.data.isValid) {
      this.modalService.showError(response.data.errorMessage);
    }
  }
});
```

---

#### **4. Promotion Already Locked**
**When:** Try to use promotion  
**Error:** `"Promotion is currently locked"`  
**Cause:** Another payment in progress  
**Solution:** Wait or use different promotion

**Backend Prevention:**
```java
if (userPromotion.isLocked()) {
    throw new DataNotFoundException("Promotion is currently locked");
}
```

---

#### **5. Payment Processing Timeout**
**When:** Polling payment status  
**Error:** `"Payment processing. Check your bookings later."`  
**Cause:** Webhook delayed or failed  
**Solution:** Check My Bookings page, status will update

**Code:**
```typescript
if (this.pollingAttempts >= this.maxPollingAttempts) {
  this.showError = true;
  this.errorMessage = 'Payment processing. Check bookings later.';
  setTimeout(() => this.router.navigate(['/orders']), 3000);
}
```

---

#### **6. Duplicate Booking**
**When:** Submit booking  
**Error:** `"You already have a booking for these dates"`  
**Cause:** User already booked same property & dates  
**Solution:** Check My Bookings, cancel old one if needed

**Backend Check:**
```java
if (hasOverlappingBooking(userId, propertyId, checkIn, checkOut)) {
    throw new IllegalStateException("Overlapping booking exists");
}
```

---

#### **7. Not Logged In**
**When:** Any protected action  
**Error:** `"Please login to continue"`  
**Cause:** Token expired or missing  
**Solution:** Redirect to `/login`

**Code:**
```typescript
if (!this.tokenService.getToken()) {
  this.router.navigate(['/login']);
  return;
}
```

---

### **Error Display Patterns:**

#### **Inline Error (Form Validation):**
```html
<div class="error-message" *ngIf="errorMessage">
  <p>{{ errorMessage }}</p>
</div>
```

#### **Modal Error (Critical Actions):**
```typescript
this.modalService.showError('Payment deadline expired');
```

#### **Toast Notification (Success/Info):**
```typescript
this.modalService.showSuccess('Booking created successfully!');
```

---

## 🎯 TESTING CHECKLIST

Use this checklist to verify the complete flow:

### **Phase 1: Browse & Book**
- [ ] Browse properties by type
- [ ] View property details
- [ ] Select dates using date picker
- [ ] Set guest counts
- [ ] Click "Book Now"
- [ ] Verify navigation to `/booking` with correct params
- [ ] Verify form auto-filled correctly

### **Phase 2: Create Booking**
- [ ] Adjust dates/guests if needed
- [ ] Add special requests
- [ ] Submit booking request
- [ ] Verify API: `POST /bookings/create`
- [ ] Verify success message shown
- [ ] Verify redirect to `/orders` after 3s
- [ ] Verify booking appears with status `PENDING`

### **Phase 3: Host Approval (Backend Test)**
- [ ] Login as host
- [ ] See PENDING booking in dashboard
- [ ] Preview approval (check conflicts)
- [ ] Approve booking
- [ ] Verify API: `PUT /bookings/{id}/approve`
- [ ] Verify status changed to `CONFIRMED`
- [ ] Verify `paymentDeadline` set

### **Phase 4: Guest Payment**
- [ ] Login as guest
- [ ] Navigate to `/orders`
- [ ] Verify CONFIRMED booking shows countdown timer
- [ ] Click "Apply Promotion Code"
- [ ] Verify API: `GET /promotions/user-promotions`
- [ ] Verify promotion list displayed
- [ ] Click on a promotion
- [ ] Verify API: `GET /promotions/validate`
- [ ] Verify discount preview displayed correctly
- [ ] Click "Pay Now"
- [ ] Verify API: `POST /bookings/init-payment`
- [ ] Verify savings message shown
- [ ] Verify redirect to PayOS

### **Phase 5: PayOS Payment**
- [ ] Complete payment on PayOS
- [ ] Verify redirect to `/payment/success`
- [ ] Verify polling started
- [ ] Verify API: `GET /api/payment/status/{bookingId}`
- [ ] Verify success shown after status = PAID
- [ ] Verify promotion savings displayed

### **Phase 6: Verify Completion**
- [ ] Click "View My Bookings"
- [ ] Verify booking status = `PAID`
- [ ] Verify promotion info displayed
- [ ] Verify final price = original - discount
- [ ] Check console logs for complete flow

### **Error Scenarios**
- [ ] Try booking unavailable dates
- [ ] Try paying after deadline expires
- [ ] Try using expired promotion
- [ ] Try using locked promotion
- [ ] Cancel payment on PayOS
- [ ] Test polling timeout

---

## 📝 SUMMARY

### **Total API Calls (Happy Path):**
1. `GET /properties/type/{type}` - Browse properties
2. `GET /properties/{id}` - View property
3. `GET /bookings/check-availability` - Check dates
4. `POST /bookings/create` - Create booking
5. `GET /bookings/user/{userId}` - Load bookings
6. `GET /promotions/user-promotions` - Load promotions
7. `GET /promotions/validate` - Validate promotion
8. `POST /bookings/init-payment` - Initialize payment
9. `POST /api/payment/payos-webhook` - PayOS webhook (backend)
10. `GET /api/payment/status/{bookingId}` - Poll status (multiple times)
11. `GET /bookings/user/{userId}` - Reload bookings

**Total: 11 unique endpoints, ~15 total calls**

### **Total User Actions:**
1. Browse → Click property
2. Select dates → Set guests → Click "Book Now"
3. Review → Click "Submit Booking Request"
4. Wait for approval (passive)
5. Click "Apply Promotion Code"
6. Select promotion (auto-validates)
7. Click "Pay Now"
8. Complete payment on PayOS
9. Return → See success
10. Click "View My Bookings"

**Total: 10 user actions (excluding host approval)**

---

**🎉 Documentation Complete!**

This document covers the entire booking and payment flow from start to finish, including all API calls, component actions, button clicks, and error handling scenarios.

For questions or updates, refer to the source code or backend API documentation.

---

*Last Updated: November 4, 2025*  
*Version: 1.0*  
*Author: AI Assistant*







