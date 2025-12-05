# 🚀 FRONTEND API QUICK REFERENCE
## Booking with Promotion - API Cheat Sheet

> **TL;DR:** Discount applied **IMMEDIATELY** when creating booking, **NOT** during payment

---

## 📌 Complete Flow Overview

```
1. Claim Promotion (anytime)
   POST /promotions/claim

2. View My Promotions (on booking form)
   GET /user-promotions/user/{userId}

3. Preview Discount (when user selects promotion)
   GET /promotions/validate

4. Create Booking (discount applied HERE ⭐)
   POST /bookings/create

5. Host Approves
   PUT /bookings/{id}/approve

6. Guest Pays (use booking.totalPrice)
   POST /transactions/init
```

---

## 1️⃣ Claim Promotion

**When:** User clicks "Claim" on promotion listing  
**Endpoint:** `POST /promotions/claim`  
**Auth:** Required

### Request
```json
{
  "code": "SUMMER2025"
}
```

### Response
```json
{
  "code": 201,
  "message": "Promotion claimed successfully",
  "data": {
    "id": 123,
    "promotionCode": "SUMMER2025",
    "promotionName": "Summer Sale 2025",
    "isActive": true,
    "expiresDate": "2025-12-31T23:59:59"
  }
}
```

### UI Action
- Add to user's "My Promotions" list
- Show success toast
- Enable promotion in booking form

---

## 2️⃣ Get User's Claimed Promotions

**When:** Loading booking form  
**Endpoint:** `GET /promotions/{userId}`  
**Auth:** Required

### Request
```
GET /promotions/456?page=0&size=10
```

### Response
```json
{
  "code": 200,
  "data": {
    "content": [
      {
        "id": 123,
        "promotionCode": "SUMMER2025",
        "promotionName": "Summer Sale 2025",
        "isActive": true,
        "expiresDate": "2025-12-31T23:59:59"
      },
      {
        "id": 124,
        "promotionCode": "EARLYBIRD",
        "promotionName": "Early Bird Discount",
        "isActive": true,
        "expiresDate": "2025-11-30T23:59:59"
      }
    ]
  }
}
```

### UI Action
- Populate promotion dropdown/selector
- Filter `isActive: true` only
- Show promotion names + codes

---

## 3️⃣ Preview Discount (Optional but Recommended)

**When:** User selects promotion on booking form  
**Endpoint:** `GET /promotions/validate`  
**Auth:** Required

### Request
```
GET /promotions/validate?code=SUMMER2025&propertyId=5&checkIn=2025-12-01T15:00:00&checkOut=2025-12-05T11:00:00
```

### Response (Valid)
```json
{
  "code": 200,
  "message": "Promotion validated successfully",
  "data": {
    "promotionCode": "SUMMER2025",
    "promotionName": "Summer Sale 2025",
    "description": "20% off all bookings",
    "originalAmount": 2000000.00,
    "discountAmount": 400000.00,
    "finalAmount": 1600000.00,
    "discountType": "PERCENTAGE",
    "discountValue": 20.00,
    "isValid": true,
    "errorMessage": null
  }
}
```

### Response (Invalid)
```json
{
  "code": 400,
  "message": "Promotion validation failed",
  "data": {
    "isValid": false,
    "errorMessage": "Promotion has expired",
    "originalAmount": 2000000.00,
    "finalAmount": 2000000.00
  }
}
```

### UI Action
```jsx
// Show discount breakdown
<div className="price-summary">
  <div className="original-price">
    <span>Original Price:</span>
    <span>2,000,000 VND</span>
  </div>
  <div className="promotion">
    <span>Promotion (SUMMER2025):</span>
    <span>-20%</span>
  </div>
  <div className="discount">
    <span>Discount:</span>
    <span className="text-red">-400,000 VND</span>
  </div>
  <hr />
  <div className="final-price">
    <span className="font-bold">Total:</span>
    <span className="font-bold text-green">1,600,000 VND</span>
  </div>
</div>
```

### ⚠️ Important
- **SAVE `originalAmount`** from response → Use in booking request
- This is **PREVIEW only** - Promotion NOT consumed yet
- Promotion can still expire/change before booking submission

---

## 4️⃣ Create Booking ⭐ DISCOUNT APPLIED HERE

**When:** User clicks "Confirm Booking"  
**Endpoint:** `POST /bookings/create`  
**Auth:** Required

### Request (WITH Promotion)
```json
{
  "userId": 456,
  "propertyId": 5,
  "checkIn": "2025-12-01T15:00:00",
  "checkOut": "2025-12-05T11:00:00",
  "numAdults": 2,
  "numChildren": 0,
  "num_infant": 0,
  "num_pet": 0,
  "notes": "Early check-in preferred",
  "promotionCode": "SUMMER2025",
  "originalAmount": 2000000.00
}
```

### Request (WITHOUT Promotion)
```json
{
  "userId": 456,
  "propertyId": 5,
  "checkIn": "2025-12-01T15:00:00",
  "checkOut": "2025-12-05T11:00:00",
  "numAdults": 2,
  "numChildren": 0,
  "num_infant": 0,
  "num_pet": 0,
  "notes": "Early check-in preferred"
}
```

### Response
```json
{
  "code": 201,
  "message": "Booking request submitted successfully. Waiting for host approval.",
  "data": {
    "id": 789,
    "userId": 456,
    "propertyId": 5,
    "propertyName": "Luxury Beach Villa",
    "checkIn": "2025-12-01T15:00:00",
    "checkOut": "2025-12-05T11:00:00",
    "totalPrice": 1600000.00,
    "status": "PENDING",
    "confirmedAt": null,
    "paymentDeadline": null,
    "createdAt": "2025-11-04T14:30:00"
  }
}
```

### UI Action
```jsx
// Show success message
toast.success("Booking created! Waiting for host approval.");

// Navigate to booking detail page
navigate(`/bookings/${response.data.id}`);

// Show booking summary
<BookingSummary>
  <StatusBadge status="PENDING" />
  <PriceInfo>
    Total: {booking.totalPrice.toLocaleString()} VND
    {/* This is ALREADY DISCOUNTED price */}
  </PriceInfo>
  <Alert>
    Your booking is pending host approval.
    You'll receive a notification when the host responds.
  </Alert>
</BookingSummary>
```

### ⚠️ Critical Points
- ✅ `totalPrice` is **ALREADY DISCOUNTED** (1,600,000)
- ✅ Promotion is **CONSUMED** (can't use again)
- ✅ PromotionUsage record created in DB
- ✅ UserPromotion status → INACTIVE
- ✅ Promotion.timesUsed incremented

---

## 5️⃣ Host Approves Booking

**When:** Host clicks "Approve" on booking request  
**Endpoint:** `PUT /bookings/{bookingId}/approve?hostId={hostId}`  
**Auth:** Required (HOST role)

### Request
```
PUT /bookings/789/approve?hostId=101
```

### Response
```json
{
  "code": 200,
  "message": "Booking approved successfully",
  "data": {
    "id": 789,
    "status": "CONFIRMED",
    "confirmedAt": "2025-11-04T15:00:00",
    "paymentDeadline": "2025-11-05T15:00:00",
    "totalPrice": 1600000.00
  }
}
```

### Guest UI Action
```jsx
// Guest receives notification
<Notification type="success">
  Your booking #789 has been approved!
  Please complete payment within 24 hours.
</Notification>

// Show payment deadline countdown
<PaymentDeadline>
  <Timer endTime={booking.paymentDeadline} />
  <Button onClick={handlePayNow}>Pay Now</Button>
</PaymentDeadline>
```

---

## 6️⃣ Initialize Payment

**When:** Guest clicks "Pay Now" (within 24h of approval)  
**Endpoint:** `POST /transactions/init`  
**Auth:** Required

### Request
```json
{
  "bookingId": 789,
  "paymentMethod": "PAYOS"
}
```

### ⚠️ Important
- ❌ **NO `promotionCode` needed** (already applied)
- ✅ Payment amount = `booking.totalPrice` (discounted)

### Response
```json
{
  "code": 200,
  "message": "Payment initialized successfully. Redirect user to payment URL.",
  "data": {
    "transactionId": 9001,
    "orderId": "ORD-789-1730736000",
    "payUrl": "https://pay.payos.vn/web/9a8b7c6d5e4f3g2h1i0j",
    "amount": 1600000.00,
    "paymentMethod": "PAYOS",
    "expiresAt": "2025-11-04T16:30:00"
  }
}
```

### UI Action
```jsx
// Redirect to PayOS
const handlePayNow = async () => {
  const response = await api.post('/transactions/init', {
    bookingId: booking.id,
    paymentMethod: 'PAYOS'
  });
  
  // Redirect user to payment page
  window.location.href = response.data.payUrl;
};
```

### After Payment
PayOS redirects user back to your app:

**Success:**
```
https://yourapp.com/booking/success?bookingId=789&orderId=ORD-789-1730736000
```

**Cancel:**
```
https://yourapp.com/booking/cancel?bookingId=789&orderId=ORD-789-1730736000
```

---

## 🎨 UI/UX Recommendations

### Booking Form with Promotion

```jsx
<BookingForm>
  {/* Property & Date Selection */}
  <PropertySelector />
  <DateRangePicker />
  <GuestSelector />
  
  {/* Promotion Section */}
  <PromotionSelector>
    <label>Have a promotion code?</label>
    <select onChange={handlePromotionSelect}>
      <option value="">No promotion</option>
      {userPromotions.map(promo => (
        <option value={promo.promotionCode}>
          {promo.promotionName} ({promo.promotionCode})
        </option>
      ))}
    </select>
  </PromotionSelector>
  
  {/* Price Summary (shows after validation) */}
  {promotionPreview && (
    <PriceSummary>
      <PriceRow>
        <span>Original Price:</span>
        <span>{promotionPreview.originalAmount.toLocaleString()} VND</span>
      </PriceRow>
      <PriceRow className="discount">
        <span>Promotion ({promotionPreview.promotionCode}):</span>
        <span>-{promotionPreview.discountAmount.toLocaleString()} VND</span>
      </PriceRow>
      <Divider />
      <PriceRow className="total">
        <span>Total:</span>
        <span>{promotionPreview.finalAmount.toLocaleString()} VND</span>
      </PriceRow>
    </PriceSummary>
  )}
  
  <SubmitButton onClick={handleBookingSubmit}>
    Confirm Booking
  </SubmitButton>
</BookingForm>
```

### Booking Status Flow

```jsx
const BookingStatusBadge = ({ status }) => {
  const statusConfig = {
    PENDING: {
      color: 'yellow',
      icon: '⏳',
      text: 'Waiting for host approval'
    },
    CONFIRMED: {
      color: 'blue',
      icon: '✅',
      text: 'Approved - Payment required'
    },
    PAID: {
      color: 'green',
      icon: '💰',
      text: 'Paid - Booking confirmed'
    },
    CANCELLED: {
      color: 'red',
      icon: '❌',
      text: 'Cancelled'
    },
    REJECTED: {
      color: 'red',
      icon: '🚫',
      text: 'Rejected by host'
    }
  };
  
  const config = statusConfig[status];
  
  return (
    <Badge color={config.color}>
      {config.icon} {config.text}
    </Badge>
  );
};
```

---

## 🐛 Error Handling

### Common Errors

```jsx
const handleBookingError = (error) => {
  const errorMessages = {
    'Promotion has expired': 
      'This promotion has expired. Please select another one or proceed without a promotion.',
    
    'Price mismatch': 
      'Price has changed. Please refresh and try again.',
    
    'User does not have promotion': 
      'This promotion is no longer available in your account.',
    
    'Promotion is currently locked': 
      'This promotion is being used in another transaction. Please try again in a moment.',
    
    'Minimum purchase requirement not met': 
      'This booking does not meet the minimum purchase requirement for this promotion.',
    
    'Property is not available': 
      'This property is not available for the selected dates.'
  };
  
  const message = errorMessages[error.message] || error.message;
  toast.error(message);
};
```

---

## 📝 TypeScript Interfaces

```typescript
// Request Types
interface BookingRequest {
  userId: number;
  propertyId: number;
  checkIn: string;  // ISO 8601
  checkOut: string; // ISO 8601
  numAdults: number;
  numChildren?: number;
  num_infant?: number;
  num_pet?: number;
  notes?: string;
  promotionCode?: string;      // Optional
  originalAmount?: number;     // Required if promotionCode provided
}

interface PaymentInitRequest {
  bookingId: number;
  paymentMethod: 'PAYOS' | 'VNPAY' | 'STRIPE';
}

// Response Types
interface PromotionPreviewDTO {
  promotionCode: string;
  promotionName: string;
  description: string;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  discountType: 'PERCENTAGE' | 'FIXED';
  discountValue: number;
  isValid: boolean;
  errorMessage?: string;
}

interface BookingDTO {
  id: number;
  userId: number;
  propertyId: number;
  propertyName: string;
  propertyPricePerNight: number;
  checkIn: string;
  checkOut: string;
  totalPrice: number;          // Already discounted
  numAdults: number;
  numChildren?: number;
  num_infant?: number;
  numPet?: number;
  notes?: string;
  status: 'PENDING' | 'CONFIRMED' | 'PAID' | 'CANCELLED' | 'REJECTED';
  confirmedAt?: string;
  paymentDeadline?: string;
  createdAt: string;
  updatedAt: string;
}

interface PaymentInitResponse {
  transactionId: number;
  orderId: string;
  payUrl: string;              // Redirect here
  amount: number;              // Discounted amount
  paymentMethod: string;
  expiresAt: string;
}
```

---

## ✅ Frontend Checklist

### During Booking Form
- [ ] Fetch user's claimed promotions (`GET /promotions/{userId}`)
- [ ] Show promotion selector/dropdown
- [ ] Call `/promotions/validate` when promotion selected
- [ ] Display price breakdown (original + discount + final)
- [ ] Save `originalAmount` from validation response
- [ ] Disable submit if validation failed

### During Booking Submission
- [ ] Include `promotionCode` + `originalAmount` if promotion selected
- [ ] Handle success: Show booking ID + status
- [ ] Handle errors: Display user-friendly messages
- [ ] Navigate to booking detail page

### After Booking Created
- [ ] Show booking status badge (PENDING)
- [ ] Display `totalPrice` (already discounted)
- [ ] Show "Waiting for host approval" message
- [ ] Poll or use WebSocket for status updates

### After Host Approves
- [ ] Update status to CONFIRMED
- [ ] Show payment deadline countdown
- [ ] Enable "Pay Now" button
- [ ] Highlight urgency (24h deadline)

### During Payment
- [ ] Send only `bookingId` + `paymentMethod` (NO promotionCode)
- [ ] Redirect to `payUrl`
- [ ] Handle success/cancel redirects
- [ ] Update booking status to PAID on success

---

## 🚨 Common Mistakes to Avoid

### ❌ DON'T
```jsx
// ❌ Don't send promotionCode to payment
await api.post('/transactions/init', {
  bookingId: 789,
  paymentMethod: 'PAYOS',
  promotionCode: 'SUMMER2025'  // ❌ Wrong! Already applied
});

// ❌ Don't use originalAmount from booking response
const originalPrice = booking.originalAmount;  // ❌ Field doesn't exist!

// ❌ Don't trust booking.totalPrice is base price
const discountedPrice = booking.totalPrice * 0.8;  // ❌ Already discounted!
```

### ✅ DO
```jsx
// ✅ Send only bookingId and paymentMethod
await api.post('/transactions/init', {
  bookingId: 789,
  paymentMethod: 'PAYOS'
});

// ✅ Use originalAmount from /validate response
const validationResponse = await api.get('/promotions/validate', { params });
const originalAmount = validationResponse.data.originalAmount;

// ✅ booking.totalPrice is the FINAL price to pay
const amountToPay = booking.totalPrice;  // Already discounted
```

---

## 🔄 Cancel Booking (with Promotion Refund)

**When:** Guest cancels booking  
**Endpoint:** `PUT /bookings/{bookingId}/cancel`  
**Auth:** Required

### Request
```
PUT /bookings/789/cancel?reason=Change of plans
```

### Response
```json
{
  "code": 200,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 789,
    "status": "CANCELLED",
    "cancelledAt": "2025-11-04T16:00:00",
    "cancelledBy": "guest",
    "cancelReason": "Change of plans"
  }
}
```

### 🎁 Promotion Refund Policy

#### ✅ Promotion REFUNDED (Can reuse)
**When booking status is:**
- `PENDING` (not approved yet)
- `CONFIRMED` (approved but not paid)

**What happens:**
- UserPromotion → ACTIVE (can use again)
- Promotion.timesUsed decremented
- PromotionUsage record deleted

```jsx
// UI Message for PENDING/CONFIRMED
<Alert type="success">
  ✅ Your promotion "SUMMER2025" has been refunded.
  You can use it for another booking.
</Alert>
```

#### ❌ Promotion NOT REFUNDED (Lost forever)
**When booking status is:**
- `PAID` (payment completed)

**What happens:**
- UserPromotion stays INACTIVE
- Promotion remains consumed
- Cannot reuse

```jsx
// UI Warning for PAID bookings
<Alert type="warning">
  ⚠️ WARNING: If you cancel this PAID booking, your promotion 
  "SUMMER2025" will NOT be refunded. You will lose this promotion 
  permanently.
  
  Are you sure you want to continue?
</Alert>
```

### UI Implementation

```jsx
const CancelBookingDialog = ({ booking }) => {
  const canRefundPromotion = booking.status !== 'PAID';
  
  return (
    <Dialog>
      <DialogHeader>Cancel Booking?</DialogHeader>
      
      <DialogBody>
        <BookingInfo>
          <div>Booking: {booking.propertyName}</div>
          <div>Status: {booking.status}</div>
          <div>Amount: {booking.totalPrice.toLocaleString()} VND</div>
        </BookingInfo>
        
        {booking.promotionCode && (
          <PromotionInfo>
            {canRefundPromotion ? (
              <Alert type="success">
                ✅ Your promotion "{booking.promotionCode}" will be 
                REFUNDED and you can use it again.
              </Alert>
            ) : (
              <Alert type="warning">
                ⚠️ WARNING: Your promotion "{booking.promotionCode}" 
                will NOT be refunded (payment completed).
                You will lose this promotion permanently.
              </Alert>
            )}
          </PromotionInfo>
        )}
        
        <TextArea
          placeholder="Reason for cancellation (optional)"
          value={cancelReason}
          onChange={(e) => setCancelReason(e.target.value)}
        />
      </DialogBody>
      
      <DialogFooter>
        <Button variant="secondary" onClick={onClose}>
          Keep Booking
        </Button>
        <Button 
          variant={canRefundPromotion ? "primary" : "danger"}
          onClick={handleCancel}
        >
          {canRefundPromotion ? "Cancel Booking" : "Yes, Cancel (Lose Promotion)"}
        </Button>
      </DialogFooter>
    </Dialog>
  );
};

const handleCancel = async () => {
  try {
    await api.put(`/bookings/${booking.id}/cancel`, null, {
      params: { reason: cancelReason }
    });
    
    if (canRefundPromotion) {
      toast.success("Booking cancelled. Promotion refunded!");
    } else {
      toast.warning("Booking cancelled. Promotion lost.");
    }
    
    navigate('/bookings');
  } catch (error) {
    toast.error(error.message);
  }
};
```

---

## 💳 Payment Failure Handling

**When:** PayOS webhook returns payment failure  
**Backend:** Automatically sets transaction status to FAILED  
**Booking Status:** Remains CONFIRMED (guest can retry)

### What Happens on Payment Failure

1. Transaction marked as FAILED
2. Booking stays CONFIRMED
3. **Promotion stays INACTIVE** (still applied to booking)
4. Guest has 2 options:

#### Option 1: Retry Payment ✅
```jsx
// User can retry with the SAME discount
<Button onClick={handleRetryPayment}>
  🔄 Retry Payment
  <span>Amount: {booking.totalPrice.toLocaleString()} VND</span>
  <span>(Discount still applied)</span>
</Button>
```

#### Option 2: Cancel Booking 🔄
```jsx
// Cancelling CONFIRMED booking = Promotion REFUNDED
<Button onClick={handleCancelBooking}>
  ❌ Cancel Booking & Get Promotion Back
</Button>
```

### Payment Failure UI

```jsx
const PaymentFailedScreen = ({ booking, failureReason }) => {
  return (
    <Container>
      <Icon>💳</Icon>
      <Title>Payment Failed</Title>
      <Message>{failureReason || 'Payment could not be processed'}</Message>
      
      <BookingInfo>
        <div>Booking: {booking.propertyName}</div>
        <div>Amount: {booking.totalPrice.toLocaleString()} VND</div>
        {booking.promotionCode && (
          <div>Promotion: {booking.promotionCode} (still applied)</div>
        )}
      </BookingInfo>
      
      <ActionButtons>
        <Button variant="primary" onClick={handleRetryPayment}>
          🔄 Try Again
          <small>Your discount still applies</small>
        </Button>
        
        <Button variant="secondary" onClick={handleCancelBooking}>
          ❌ Cancel Booking
          <small>Get your promotion back</small>
        </Button>
      </ActionButtons>
    </Container>
  );
};

const handleRetryPayment = async () => {
  // Call payment init again with same booking
  const response = await api.post('/transactions/init', {
    bookingId: booking.id,
    paymentMethod: 'PAYOS'
  });
  
  window.location.href = response.data.payUrl;
};

const handleCancelBooking = async () => {
  // Cancel CONFIRMED booking → Promotion refunded
  await api.put(`/bookings/${booking.id}/cancel`, null, {
    params: { reason: 'Payment failed - user chose to cancel' }
  });
  
  toast.success('Booking cancelled. Promotion refunded!');
  navigate('/bookings');
};
```

---

## 🔔 Booking Status Notifications

### Notification Templates

```jsx
const NotificationTemplates = {
  BOOKING_CREATED: {
    title: 'Booking Request Submitted',
    message: (booking) => `
      Your booking for ${booking.propertyName} has been submitted!
      
      Status: Waiting for host approval
      Total: ${booking.totalPrice.toLocaleString()} VND
      ${booking.promotionCode ? `\n✅ Promotion applied: ${booking.promotionCode}` : ''}
      
      ℹ️ If cancelled before payment, your promotion will be refunded.
    `
  },
  
  BOOKING_APPROVED: {
    title: 'Booking Approved! 🎉',
    message: (booking) => `
      Your host has approved your booking!
      
      ⏰ Please complete payment within 24 hours.
      Payment deadline: ${formatDate(booking.paymentDeadline)}
      
      Amount to pay: ${booking.totalPrice.toLocaleString()} VND
    `,
    actions: [
      { label: 'Pay Now', action: 'navigate', to: '/payment' }
    ]
  },
  
  BOOKING_REJECTED: {
    title: 'Booking Declined',
    message: (booking) => `
      Unfortunately, your booking request was declined by the host.
      
      ${booking.promotionCode ? 
        `✅ Good news: Your promotion "${booking.promotionCode}" has been refunded and is available for use again!` 
        : ''
      }
    `
  },
  
  PAYMENT_SUCCESS: {
    title: 'Payment Successful! 💰',
    message: (booking) => `
      Your payment has been confirmed!
      
      Booking: ${booking.propertyName}
      Amount paid: ${booking.totalPrice.toLocaleString()} VND
      Check-in: ${formatDate(booking.checkIn)}
      
      See you soon!
    `
  },
  
  PAYMENT_FAILED: {
    title: 'Payment Failed',
    message: (booking) => `
      Your payment could not be processed.
      
      You can:
      1. Retry payment (discount still applies)
      2. Cancel booking and get your promotion back
    `,
    actions: [
      { label: 'Retry Payment', action: 'retry_payment' },
      { label: 'Cancel Booking', action: 'cancel_booking' }
    ]
  },
  
  BOOKING_CANCELLED_WITH_REFUND: {
    title: 'Booking Cancelled',
    message: (booking) => `
      Your booking has been cancelled.
      
      ${booking.promotionCode ? 
        `✅ Your promotion "${booking.promotionCode}" has been refunded and is available for use again!` 
        : ''
      }
    `
  },
  
  BOOKING_CANCELLED_NO_REFUND: {
    title: 'Booking Cancelled',
    message: (booking) => `
      Your booking has been cancelled.
      
      ${booking.promotionCode ? 
        `⚠️ Your promotion "${booking.promotionCode}" cannot be refunded as payment was already completed.` 
        : ''
      }
      
      For refund inquiries, please contact support.
    `
  }
};
```

---

## 📊 State Management (React Example)

```typescript
interface BookingState {
  booking: {
    id: number;
    status: 'PENDING' | 'CONFIRMED' | 'PAID' | 'CANCELLED' | 'REJECTED';
    totalPrice: number;
    promotionCode?: string;
    paymentDeadline?: string;
  };
  transaction: {
    id: number;
    status: 'PENDING' | 'SUCCESS' | 'FAILED';
  } | null;
}

// Computed properties
const canCancelBooking = computed(() => {
  return ['PENDING', 'CONFIRMED', 'PAID'].includes(booking.status);
});

const willRefundPromotion = computed(() => {
  return booking.promotionCode && booking.status !== 'PAID';
});

const canRetryPayment = computed(() => {
  return booking.status === 'CONFIRMED' && 
         transaction?.status === 'FAILED' &&
         !booking.isPaymentExpired;
});

// Actions
const actions = {
  async cancelBooking(reason: string) {
    const confirmed = await showCancelDialog({
      booking,
      willRefundPromotion: willRefundPromotion.value
    });
    
    if (!confirmed) return;
    
    await api.put(`/bookings/${booking.id}/cancel`, null, {
      params: { reason: reason }
    });
    
    if (willRefundPromotion.value) {
      showNotification('success', 'Booking cancelled. Promotion refunded!');
    } else {
      showNotification('warning', 'Booking cancelled. Promotion lost.');
    }
  },
  
  async retryPayment() {
    const response = await api.post('/transactions/init', {
      bookingId: booking.id,
      paymentMethod: 'PAYOS'
    });
    
    window.location.href = response.data.payUrl;
  }
};
```

---

## 🎯 Quick Summary

| Step | Promotion State | Price in Booking | What to Send |
|------|----------------|------------------|--------------|
| 1. Claim | ACTIVE | - | `{ code }` |
| 2. Validate | ACTIVE (preview) | - | Query params |
| 3. Booking | **INACTIVE** (consumed) | **Discounted** | `{ promotionCode, originalAmount }` |
| 4. Approve | INACTIVE | Discounted | `{ hostId }` |
| 5. Payment | INACTIVE | Discounted | `{ bookingId, paymentMethod }` |
| 6. Cancel (before payment) | **ACTIVE** ✅ | - | `{ reason }` |
| 7. Cancel (after payment) | INACTIVE ❌ | - | `{ reason }` |

### Key Points
- ⭐ Discount applied at **Step 3** (Booking creation)
- ⭐ `booking.totalPrice` = **Final discounted price**
- ⭐ Payment uses `booking.totalPrice` (no re-calculation)
- ⭐ Promotion **REFUNDED** if cancelled before payment
- ⭐ Promotion **LOST** if cancelled after payment
- ⭐ Payment failure → Can retry OR cancel (get refund)

---

## 📋 Complete Frontend Checklist

### Booking Creation Flow
- [ ] Fetch user's claimed promotions
- [ ] Validate promotion before booking
- [ ] Show price breakdown
- [ ] Handle booking creation
- [ ] Display correct totalPrice (discounted)

### Booking Management
- [ ] Show booking status badge
- [ ] Display payment deadline (if CONFIRMED)
- [ ] Enable/disable actions based on status
- [ ] Handle cancel with refund warning

### Payment Flow
- [ ] Initialize payment correctly
- [ ] Redirect to payment gateway
- [ ] Handle payment success
- [ ] Handle payment failure with retry/cancel options

### Notifications
- [ ] Show booking status changes
- [ ] Notify about promotion refunds
- [ ] Warn before cancelling PAID bookings
- [ ] Display payment deadline warnings

---

**Need help?** Check these docs:
- `COMPLETE_BOOKING_WITH_PROMOTION_FLOW.md` - Detailed flow
- `⚠️_PROMOTION_REFUND_POLICY.md` - Refund rules
- `FLOW_DIAGRAM_ASCII.md` - Visual diagrams

