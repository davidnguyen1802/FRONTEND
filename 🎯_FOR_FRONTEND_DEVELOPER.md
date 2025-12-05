# 🎯 Booking + Promotion API - Complete Frontend Guide

> **📌 File duy nhất bạn cần đọc để implement Frontend**  
> ✅ Đã kiểm tra và verified với source code (Nov 4, 2025)  
> ✅ 100% chính xác với backend hiện tại

---

## 📚 MỤC LỤC

1. [🚀 QUICK START](#-quick-start)
2. [⚠️ CRITICAL RULES](#️-critical-rules-đọc-kỹ)
3. [📋 API ENDPOINTS CHEAT SHEET](#-api-endpoints-cheat-sheet)
4. [📖 DETAILED API REFERENCE](#-detailed-api-reference)
5. [🎨 UI COMPONENTS GUIDE](#-ui-components-guide)
6. [📝 TYPESCRIPT INTERFACES](#-typescript-interfaces)
7. [🐛 ERROR HANDLING](#-error-handling)
8. [🧪 TESTING SCENARIOS](#-testing-scenarios)
9. [✅ FRONTEND CHECKLIST](#-frontend-checklist)

---

## 🚀 QUICK START

### Complete Flow Overview

```
1. User claims promotion → POST /promotions/claim
2. User books property → GET /promotions/{userId} (load available promotions)
3. User selects promotion → GET /promotions/validate (preview discount)
4. User creates booking → POST /bookings/create (discount applied here!)
5. Host approves → PUT /bookings/{id}/approve (status: CONFIRMED)
6. User pays → POST /transactions/init (no promotion code needed!)
7. Payment success → Status: PAID

Alternative flows:
- Cancel before payment → Promotion refunded ✅
- Cancel after payment → Promotion lost ❌
- Payment fails → Can retry or cancel (discount still applies)
```

---

## ⚠️ CRITICAL RULES (ĐỌC KỸ!)

### Rule #1: Discount Applied At Booking Creation
```javascript
// ❌ WRONG THINKING: "Tôi sẽ apply discount khi payment"
// ✅ CORRECT: Discount ĐÃ được apply khi tạo booking

POST /bookings/create {
  "promotionCode": "SUMMER2025",
  "originalAmount": 2000000,
  // ... other fields
}

Response: {
  "totalPrice": 1600000,  // ← ĐÃ GIẢM GIÁ RỒI!
  "discountApplied": 400000
}
```

### Rule #2: Payment Endpoint KHÔNG CẦN Promotion Code
```javascript
// ❌ WRONG
POST /transactions/init {
  "bookingId": 789,
  "paymentMethod": "PAYOS",
  "promotionCode": "SUMMER2025"  // ❌ KHÔNG GỬI
}

// ✅ CORRECT
POST /transactions/init {
  "bookingId": 789,
  "paymentMethod": "PAYOS"  // ← CHỈ 2 FIELDS!
}
```

### Rule #3: Cancel Booking = PUT Method
```javascript
// ❌ WRONG
await api.delete(`/bookings/${id}/cancel`);

// ✅ CORRECT
await api.put(`/bookings/${id}/cancel`, null, {
  params: { reason: 'User changed mind' }  // ← 'reason', NOT 'cancelReason'
});
```

### Rule #4: PAID Booking KHÔNG Hoàn Promotion
```jsx
// UI PHẢI show warning
{booking.status === 'PAID' && (
  <Alert type="error">
    ⚠️ WARNING: Cancelling a PAID booking will NOT refund your promotion.
    You will lose the promotion permanently.
  </Alert>
)}
```

### Rule #5: Get User Promotions Endpoint
```javascript
// ❌ WRONG
const res = await api.get(`/user-promotions/user/${userId}`);

// ✅ CORRECT
const res = await api.get(`/promotions/${userId}`);
```

---

## 📋 API ENDPOINTS CHEAT SHEET

```
# 1. Claim Promotion
POST   /promotions/claim
Body:  { "code": "SUMMER2025" }

# 2. Get User's Promotions (for booking form dropdown)
GET    /promotions/{userId}?page=0&size=10&sortBy=expiryDate&sortDir=asc

# 3. Preview Discount (before creating booking)
GET    /promotions/validate?code=SUMMER2025&propertyId=5&checkIn=2025-06-01&checkOut=2025-06-05

# 4. Create Booking (discount applied here!)
POST   /bookings/create
Body:  { userId, propertyId, checkIn, checkOut, promotionCode, originalAmount, ... }

# 5. Host Approves Booking
PUT    /bookings/{bookingId}/approve?hostId={hostId}

# 6. Host Rejects Booking
PUT    /bookings/{bookingId}/reject?hostId={hostId}&reason=Not available

# 7. Initialize Payment (NO promotion code!)
POST   /transactions/init
Body:  { "bookingId": 789, "paymentMethod": "PAYOS" }

# 8. Cancel Booking (PUT method, 'reason' param)
PUT    /bookings/{bookingId}/cancel?reason=Change of plans

# 9. Get Booking By ID
GET    /bookings/{bookingId}
```

---

## 📖 DETAILED API REFERENCE

### 1️⃣ Claim Promotion

**When:** User enters a promotion code to claim it

**Endpoint:**
```
POST /promotions/claim
```

**Request:**
```json
{
  "code": "SUMMER2025"
}
```

**Response (200 OK):**
```json
{
  "id": 42,
  "userId": 10,
  "promotionId": 5,
  "code": "SUMMER2025",
  "discountType": "PERCENTAGE",
  "discountValue": 20.0,
  "expiryDate": "2025-12-31T23:59:59",
  "used": false,
  "status": "ACTIVE"
}
```

**Errors:**
```json
// 404 Not Found
{ "message": "Promotion not found" }

// 400 Bad Request
{ "message": "Promotion has expired" }
{ "message": "Promotion is no longer active" }
{ "message": "You have already claimed this promotion" }
```

---

### 2️⃣ Get User's Promotions

**When:** Loading promotion dropdown in booking form

**Endpoint:**
```
GET /promotions/{userId}?page=0&size=10&sortBy=expiryDate&sortDir=asc
```

**Query Parameters:**
- `page` (optional): Page number (default: 0)
- `size` (optional): Page size (default: 10)
- `sortBy` (optional): Sort field (default: "expiryDate")
- `sortDir` (optional): "asc" or "desc" (default: "asc")

**Response (200 OK):**
```json
{
  "content": [
    {
      "id": 42,
      "code": "SUMMER2025",
      "discountType": "PERCENTAGE",
      "discountValue": 20.0,
      "expiryDate": "2025-12-31T23:59:59",
      "used": false,
      "status": "ACTIVE"
    },
    {
      "id": 43,
      "code": "FIXED500K",
      "discountType": "FIXED_AMOUNT",
      "discountValue": 500000.0,
      "expiryDate": "2025-11-30T23:59:59",
      "used": false,
      "status": "ACTIVE"
    }
  ],
  "totalElements": 2,
  "totalPages": 1,
  "number": 0,
  "size": 10
}
```

---

### 3️⃣ Preview Discount

**When:** User selects a promotion → show real-time price preview

**Endpoint:**
```
GET /promotions/validate?code=SUMMER2025&propertyId=5&checkIn=2025-06-01&checkOut=2025-06-05
```

**Query Parameters:**
- `code` (required): Promotion code
- `propertyId` (required): Property ID
- `checkIn` (required): Check-in date (ISO 8601)
- `checkOut` (required): Check-out date (ISO 8601)

**Response (200 OK):**
```json
{
  "valid": true,
  "code": "SUMMER2025",
  "discountType": "PERCENTAGE",
  "discountValue": 20.0,
  "originalAmount": 2000000.0,
  "discountAmount": 400000.0,
  "finalAmount": 1600000.0,
  "message": "Promotion is valid and can be applied"
}
```

**UI Display:**
```
Original Price:    2,000,000 VND
Discount (20%):    - 400,000 VND
────────────────────────────────
Final Price:       1,600,000 VND  ← Bold, green color
```

**Errors:**
```json
// 404 Not Found
{ "message": "Promotion not found or not owned by user" }

// 400 Bad Request
{ "message": "Promotion has expired" }
{ "message": "Promotion has already been used" }
{ "message": "Property does not exist" }
```

---

### 4️⃣ Create Booking

**When:** User submits booking form

**⚠️ IMPORTANT:** Discount is applied HERE, NOT at payment!

**Endpoint:**
```
POST /bookings/create
```

**Request:**
```json
{
  "userId": 10,
  "propertyId": 5,
  "checkIn": "2025-06-01",
  "checkOut": "2025-06-05",
  "numGuests": 2,
  "numPets": 0,
  "promotionCode": "SUMMER2025",
  "originalAmount": 2000000.0
}
```

**Response (201 Created):**
```json
{
  "id": 789,
  "userId": 10,
  "propertyId": 5,
  "checkIn": "2025-06-01",
  "checkOut": "2025-06-05",
  "numGuests": 2,
  "numPets": 0,
  "totalPrice": 1600000.0,       // ← ĐÃ GIẢM GIÁ!
  "originalAmount": 2000000.0,
  "discountApplied": 400000.0,
  "promotionCode": "SUMMER2025",
  "status": "PENDING",
  "createdAt": "2025-11-04T10:30:00",
  "paymentDeadline": null         // ← Chưa có deadline (chờ host approve)
}
```

**Errors:**
```json
// 404 Not Found
{ "message": "User not found" }
{ "message": "Property not found" }
{ "message": "Promotion not found or not available for user" }

// 400 Bad Request
{ "message": "Check-out date must be after check-in date" }
{ "message": "Promotion has expired" }
{ "message": "Promotion has already been used" }
{ "message": "Price mismatch detected" }
```

---

### 5️⃣ Host Approves Booking

**When:** Host reviews and approves the booking

**Endpoint:**
```
PUT /bookings/{bookingId}/approve?hostId={hostId}
```

**Response (200 OK):**
```json
{
  "id": 789,
  "status": "CONFIRMED",          // ← Changed to CONFIRMED
  "paymentDeadline": "2025-11-05T10:30:00",  // ← 24h from now
  "totalPrice": 1600000.0,        // ← Still discounted
  // ... other fields
}
```

**After Approval:**
- Status: `PENDING` → `CONFIRMED`
- Payment deadline: Set to 24 hours from approval time
- User must pay within 24 hours or booking auto-cancelled

---

### 6️⃣ Host Rejects Booking

**When:** Host cannot accept the booking

**Endpoint:**
```
PUT /bookings/{bookingId}/reject?hostId={hostId}&reason=Not available on those dates
```

**Response (200 OK):**
```json
{
  "id": 789,
  "status": "REJECTED",
  // Promotion automatically refunded (user can use again)
}
```

**After Rejection:**
- Status: `PENDING` → `REJECTED`
- Promotion refunded to user (can use for another booking)

---

### 7️⃣ Initialize Payment

**When:** User clicks "Pay Now" button

**⚠️ IMPORTANT:** Do NOT send promotionCode here!

**Endpoint:**
```
POST /transactions/init
```

**Request:**
```json
{
  "bookingId": 789,
  "paymentMethod": "PAYOS"
}
```

**Response (200 OK):**
```json
{
  "transactionId": 456,
  "bookingId": 789,
  "amount": 1600000.0,           // ← Already discounted
  "paymentMethod": "PAYOS",
  "status": "PENDING",
  "paymentUrl": "https://payos.vn/payment/abc123xyz",
  "createdAt": "2025-11-04T11:00:00"
}
```

**Frontend Action:**
```javascript
// Redirect user to payment URL
window.location.href = response.paymentUrl;

// Or open in new tab
window.open(response.paymentUrl, '_blank');
```

---

### 8️⃣ Cancel Booking

**When:** User wants to cancel the booking

**⚠️ CRITICAL:** Promotion refund policy depends on booking status!

**Endpoint:**
```
PUT /bookings/{bookingId}/cancel?reason=Change of plans
```

**Query Parameters:**
- `reason` (required): Cancellation reason

**Response (200 OK):**
```json
{
  "id": 789,
  "status": "CANCELLED",
  "cancelledAt": "2025-11-04T12:00:00",
  "cancellationReason": "Change of plans"
}
```

**🎁 Promotion Refund Policy:**

| Booking Status | Promotion Refunded? | Explanation |
|---------------|---------------------|-------------|
| `PENDING` | ✅ YES | Host hasn't approved yet |
| `CONFIRMED` | ✅ YES | User hasn't paid yet |
| `PAID` | ❌ NO | User already paid, promotion consumed |
| `REJECTED` | ✅ YES | Host rejected, not user's fault |

**UI Implementation:**

```jsx
function CancelBookingDialog({ booking }) {
  const isPaid = booking.status === 'PAID';
  
  return (
    <Dialog>
      <h2>Cancel Booking</h2>
      
      {isPaid ? (
        <Alert type="error">
          <strong>⚠️ WARNING:</strong> This booking has been PAID.
          Cancelling will NOT refund your promotion.
          You will lose the promotion permanently.
        </Alert>
      ) : (
        <Alert type="info">
          <strong>✅ Good news:</strong> Your promotion will be refunded
          and can be used for another booking.
        </Alert>
      )}
      
      <textarea 
        placeholder="Reason for cancellation (required)"
        value={reason}
        onChange={e => setReason(e.target.value)}
      />
      
      <button onClick={handleCancel}>
        {isPaid ? 'Cancel Anyway (Lose Promotion)' : 'Cancel Booking'}
      </button>
    </Dialog>
  );
}
```

---

### 9️⃣ Get Booking By ID

**Endpoint:**
```
GET /bookings/{bookingId}
```

**Response (200 OK):**
```json
{
  "id": 789,
  "userId": 10,
  "propertyId": 5,
  "checkIn": "2025-06-01",
  "checkOut": "2025-06-05",
  "numGuests": 2,
  "numPets": 0,
  "totalPrice": 1600000.0,
  "originalAmount": 2000000.0,
  "discountApplied": 400000.0,
  "promotionCode": "SUMMER2025",
  "status": "CONFIRMED",
  "paymentDeadline": "2025-11-05T10:30:00",
  "createdAt": "2025-11-04T10:30:00"
}
```

---

## 💳 Payment Failure Handling

### Scenario: Payment Fails

**What Happens:**
1. User initiates payment → `POST /transactions/init`
2. Payment gateway returns error (card declined, timeout, etc.)
3. Booking status remains `CONFIRMED`
4. **Discount still applies** (not lost!)

**User Has 2 Options:**

#### Option A: Retry Payment ✅
```javascript
// Discount still applies, just retry
await api.post('/transactions/init', {
  bookingId: 789,
  paymentMethod: 'PAYOS'  // Try again
});
```

#### Option B: Cancel & Get Promotion Back ✅
```javascript
await api.put(`/bookings/789/cancel`, null, {
  params: { reason: 'Payment failed, cannot retry' }
});
// Promotion refunded (booking was CONFIRMED, not PAID)
```

**UI Example:**

```jsx
function PaymentFailedScreen({ booking }) {
  return (
    <div>
      <h1>❌ Payment Failed</h1>
      <p>Your payment could not be processed.</p>
      
      <Alert type="info">
        <strong>✅ Good news:</strong> Your discount is still applied!
        You can retry payment or cancel to get your promotion back.
      </Alert>
      
      <BookingSummary booking={booking} />
      
      <div className="actions">
        <button onClick={retryPayment}>
          🔄 Retry Payment
        </button>
        <button onClick={cancelAndRefund} variant="secondary">
          ❌ Cancel Booking & Get Promotion Back
        </button>
      </div>
      
      <p className="note">
        If you cancel now, your promotion will be refunded
        and you can use it for another booking.
      </p>
    </div>
  );
}
```

---

## 🎨 UI COMPONENTS GUIDE

### Component 1: BookingForm

**Features:**
- Property selector
- Date range picker
- Guest count
- Promotion dropdown (load from `GET /promotions/{userId}`)
- Real-time price preview (call `GET /promotions/validate` on change)
- Submit button

**Code Example:**

```tsx
import { useState, useEffect } from 'react';
import api from '@/services/api';

function BookingForm({ userId, propertyId }) {
  const [promotions, setPromotions] = useState([]);
  const [selectedPromo, setSelectedPromo] = useState('');
  const [pricePreview, setPricePreview] = useState(null);
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [numGuests, setNumGuests] = useState(1);
  
  // Load user's promotions
  useEffect(() => {
    api.get(`/promotions/${userId}`).then(res => {
      setPromotions(res.data.content);
    });
  }, [userId]);
  
  // Preview discount when selection changes
  useEffect(() => {
    if (selectedPromo && checkIn && checkOut) {
      api.get('/promotions/validate', {
        params: {
          code: selectedPromo,
          propertyId,
          checkIn,
          checkOut
        }
      }).then(res => {
        setPricePreview(res.data);
      }).catch(err => {
        console.error('Validation failed:', err);
        setPricePreview(null);
      });
    }
  }, [selectedPromo, checkIn, checkOut]);
  
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      const response = await api.post('/bookings/create', {
        userId,
        propertyId,
        checkIn,
        checkOut,
        numGuests,
        numPets: 0,
        promotionCode: selectedPromo || null,
        originalAmount: pricePreview?.originalAmount || calculatePrice()
      });
      
      console.log('Booking created:', response.data);
      // Redirect to booking detail page
    } catch (error) {
      console.error('Booking failed:', error);
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {/* Date pickers */}
      <input type="date" value={checkIn} onChange={e => setCheckIn(e.target.value)} />
      <input type="date" value={checkOut} onChange={e => setCheckOut(e.target.value)} />
      
      {/* Guest count */}
      <input type="number" value={numGuests} onChange={e => setNumGuests(e.target.value)} />
      
      {/* Promotion selector */}
      <select value={selectedPromo} onChange={e => setSelectedPromo(e.target.value)}>
        <option value="">No promotion</option>
        {promotions.map(promo => (
          <option key={promo.id} value={promo.code}>
            {promo.code} - {promo.discountType === 'PERCENTAGE' 
              ? `${promo.discountValue}%` 
              : `${promo.discountValue.toLocaleString()} VND`
            }
          </option>
        ))}
      </select>
      
      {/* Price preview */}
      {pricePreview && pricePreview.valid && (
        <div className="price-breakdown">
          <div>Original Price: {pricePreview.originalAmount.toLocaleString()} VND</div>
          <div>Discount: - {pricePreview.discountAmount.toLocaleString()} VND</div>
          <div className="final-price">
            Final Price: {pricePreview.finalAmount.toLocaleString()} VND
          </div>
        </div>
      )}
      
      <button type="submit">Book Now</button>
    </form>
  );
}
```

---

### Component 2: CancelBookingDialog

```tsx
function CancelBookingDialog({ booking, onClose, onConfirm }) {
  const [reason, setReason] = useState('');
  const isPaid = booking.status === 'PAID';
  
  const handleCancel = async () => {
    try {
      await api.put(`/bookings/${booking.id}/cancel`, null, {
        params: { reason }
      });
      onConfirm();
    } catch (error) {
      console.error('Cancel failed:', error);
    }
  };
  
  return (
    <div className="dialog">
      <h2>Cancel Booking</h2>
      
      <div className="booking-info">
        <p>Booking ID: {booking.id}</p>
        <p>Property: {booking.propertyId}</p>
        <p>Status: {booking.status}</p>
        <p>Total: {booking.totalPrice.toLocaleString()} VND</p>
      </div>
      
      {isPaid ? (
        <div className="alert alert-error">
          <strong>⚠️ WARNING:</strong> This booking has been PAID.
          Cancelling will NOT refund your promotion "{booking.promotionCode}".
          You will lose the promotion permanently.
        </div>
      ) : (
        <div className="alert alert-info">
          <strong>✅ Good news:</strong> Your promotion "{booking.promotionCode}" 
          will be refunded and can be used for another booking.
        </div>
      )}
      
      <textarea
        placeholder="Reason for cancellation (required)"
        value={reason}
        onChange={e => setReason(e.target.value)}
        required
      />
      
      <div className="actions">
        <button onClick={onClose}>Keep Booking</button>
        <button 
          onClick={handleCancel} 
          disabled={!reason}
          className={isPaid ? 'btn-danger' : 'btn-secondary'}
        >
          {isPaid ? 'Cancel Anyway (Lose Promotion)' : 'Cancel Booking'}
        </button>
      </div>
    </div>
  );
}
```

---

### Component 3: BookingStatusBadge

```tsx
function BookingStatusBadge({ status }) {
  const statusConfig = {
    PENDING: { color: 'yellow', icon: '⏳', text: 'Waiting for host approval' },
    CONFIRMED: { color: 'blue', icon: '✅', text: 'Approved - Payment required' },
    PAID: { color: 'green', icon: '💰', text: 'Paid - Booking confirmed' },
    CANCELLED: { color: 'red', icon: '❌', text: 'Cancelled' },
    REJECTED: { color: 'red', icon: '🚫', text: 'Rejected by host' }
  };
  
  const config = statusConfig[status] || statusConfig.PENDING;
  
  return (
    <span className={`badge badge-${config.color}`}>
      {config.icon} {config.text}
    </span>
  );
}
```

---

### Component 4: PaymentDeadlineTimer

```tsx
import { useState, useEffect } from 'react';

function PaymentDeadlineTimer({ paymentDeadline, onExpired }) {
  const [timeLeft, setTimeLeft] = useState('');
  
  useEffect(() => {
    const deadline = new Date(paymentDeadline);
    
    const timer = setInterval(() => {
      const now = new Date();
      const diff = deadline - now;
      
      if (diff <= 0) {
        setTimeLeft('Expired');
        onExpired?.();
        clearInterval(timer);
        return;
      }
      
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      
      setTimeLeft(`${hours}h ${minutes}m ${seconds}s`);
    }, 1000);
    
    return () => clearInterval(timer);
  }, [paymentDeadline]);
  
  const isUrgent = timeLeft !== 'Expired' && 
    new Date(paymentDeadline) - new Date() < 3600000; // < 1 hour
  
  return (
    <div className={`timer ${isUrgent ? 'urgent' : ''}`}>
      {timeLeft === 'Expired' ? (
        <span className="expired">⏰ Payment deadline expired</span>
      ) : (
        <span>⏰ Pay within: {timeLeft}</span>
      )}
    </div>
  );
}
```

---

### Component 5: PaymentFailedScreen

```tsx
function PaymentFailedScreen({ booking }) {
  const retryPayment = async () => {
    try {
      const response = await api.post('/transactions/init', {
        bookingId: booking.id,
        paymentMethod: 'PAYOS'
      });
      window.location.href = response.data.paymentUrl;
    } catch (error) {
      console.error('Retry failed:', error);
    }
  };
  
  const cancelBooking = async () => {
    try {
      await api.put(`/bookings/${booking.id}/cancel`, null, {
        params: { reason: 'Payment failed, cannot retry' }
      });
      // Redirect to bookings list
    } catch (error) {
      console.error('Cancel failed:', error);
    }
  };
  
  return (
    <div className="payment-failed">
      <h1>❌ Payment Failed</h1>
      <p>Your payment could not be processed.</p>
      
      <div className="alert alert-info">
        <strong>✅ Good news:</strong> Your discount is still applied!
        You can retry payment or cancel to get your promotion back.
      </div>
      
      <div className="booking-summary">
        <p>Booking ID: {booking.id}</p>
        <p>Amount: {booking.totalPrice.toLocaleString()} VND</p>
        {booking.promotionCode && (
          <p>Promotion: {booking.promotionCode} (still active)</p>
        )}
      </div>
      
      <div className="actions">
        <button onClick={retryPayment} className="btn-primary">
          🔄 Retry Payment
        </button>
        <button onClick={cancelBooking} className="btn-secondary">
          ❌ Cancel & Get Promotion Back
        </button>
      </div>
      
      <p className="note">
        If you cancel now, your promotion will be refunded
        and you can use it for another booking.
      </p>
    </div>
  );
}
```

---

## 📝 TYPESCRIPT INTERFACES

```typescript
// ============ PROMOTION INTERFACES ============

interface ClaimPromotionRequest {
  code: string;
}

interface UserPromotionDTO {
  id: number;
  userId: number;
  promotionId: number;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  expiryDate: string;  // ISO 8601
  used: boolean;
  status: 'ACTIVE' | 'EXPIRED' | 'USED';
}

interface PromotionPreviewDTO {
  valid: boolean;
  code: string;
  discountType: 'PERCENTAGE' | 'FIXED_AMOUNT';
  discountValue: number;
  originalAmount: number;
  discountAmount: number;
  finalAmount: number;
  message: string;
}

// ============ BOOKING INTERFACES ============

interface BookingRequest {
  userId: number;
  propertyId: number;
  checkIn: string;      // YYYY-MM-DD
  checkOut: string;     // YYYY-MM-DD
  numGuests: number;
  numPets: number;
  promotionCode?: string;  // Optional
  originalAmount: number;
}

interface BookingDTO {
  id: number;
  userId: number;
  propertyId: number;
  checkIn: string;
  checkOut: string;
  numGuests: number;
  numPets: number;
  totalPrice: number;
  originalAmount: number;
  discountApplied: number;
  promotionCode: string | null;
  status: 'PENDING' | 'CONFIRMED' | 'PAID' | 'CANCELLED' | 'REJECTED';
  paymentDeadline: string | null;  // ISO 8601
  createdAt: string;
  cancelledAt?: string;
  cancellationReason?: string;
}

// ============ PAYMENT INTERFACES ============

interface PaymentInitRequest {
  bookingId: number;
  paymentMethod: 'PAYOS';
}

interface PaymentInitResponse {
  transactionId: number;
  bookingId: number;
  amount: number;
  paymentMethod: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  paymentUrl: string;
  createdAt: string;
}

// ============ API RESPONSE INTERFACES ============

interface PageResponse<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
}

interface ErrorResponse {
  message: string;
  status?: number;
  timestamp?: string;
}
```

---

## 🐛 ERROR HANDLING

### Common Errors and Solutions

```typescript
// Setup axios interceptor for error handling
api.interceptors.response.use(
  response => response,
  error => {
    const message = error.response?.data?.message || 'An error occurred';
    
    switch (error.response?.status) {
      case 404:
        // Resource not found
        showError('Resource not found: ' + message);
        break;
      case 400:
        // Bad request (validation error)
        showError('Invalid request: ' + message);
        break;
      case 500:
        // Server error
        showError('Server error. Please try again later.');
        break;
      default:
        showError(message);
    }
    
    return Promise.reject(error);
  }
);
```

### Error Messages by Endpoint

**Claim Promotion:**
- `404`: "Promotion not found"
- `400`: "Promotion has expired" / "Already claimed"

**Validate Promotion:**
- `404`: "Promotion not found or not owned by user"
- `400`: "Promotion has expired" / "Already used"

**Create Booking:**
- `404`: "User/Property/Promotion not found"
- `400`: "Invalid dates" / "Price mismatch" / "Promotion expired"

**Cancel Booking:**
- `404`: "Booking not found"
- `400`: "Cannot cancel booking in current status"

---

## 🧪 TESTING SCENARIOS

### Test 1: Happy Path (Complete Flow)
```javascript
test('User books with promotion and pays successfully', async () => {
  // 1. Claim promotion
  const claimRes = await api.post('/promotions/claim', { 
    code: 'SUMMER2025' 
  });
  expect(claimRes.status).toBe(200);
  
  // 2. Get user's promotions
  const promosRes = await api.get('/promotions/10');
  expect(promosRes.data.content).toContainEqual(
    expect.objectContaining({ code: 'SUMMER2025' })
  );
  
  // 3. Preview discount
  const previewRes = await api.get('/promotions/validate', {
    params: {
      code: 'SUMMER2025',
      propertyId: 5,
      checkIn: '2025-06-01',
      checkOut: '2025-06-05'
    }
  });
  expect(previewRes.data.valid).toBe(true);
  expect(previewRes.data.finalAmount).toBeLessThan(previewRes.data.originalAmount);
  
  // 4. Create booking
  const bookingRes = await api.post('/bookings/create', {
    userId: 10,
    propertyId: 5,
    checkIn: '2025-06-01',
    checkOut: '2025-06-05',
    numGuests: 2,
    numPets: 0,
    promotionCode: 'SUMMER2025',
    originalAmount: previewRes.data.originalAmount
  });
  expect(bookingRes.status).toBe(201);
  expect(bookingRes.data.status).toBe('PENDING');
  expect(bookingRes.data.totalPrice).toBe(previewRes.data.finalAmount);
  
  // 5. Host approves
  const approveRes = await api.put(
    `/bookings/${bookingRes.data.id}/approve?hostId=1`
  );
  expect(approveRes.data.status).toBe('CONFIRMED');
  expect(approveRes.data.paymentDeadline).toBeTruthy();
  
  // 6. User pays
  const paymentRes = await api.post('/transactions/init', {
    bookingId: bookingRes.data.id,
    paymentMethod: 'PAYOS'
  });
  expect(paymentRes.data.paymentUrl).toBeTruthy();
  
  // ✅ Success!
});
```

### Test 2: Cancel Before Payment (Refund)
```javascript
test('Cancel CONFIRMED booking refunds promotion', async () => {
  // 1. Create booking with promotion
  const bookingRes = await api.post('/bookings/create', {
    // ... with promotionCode
  });
  
  // 2. Host approves
  await api.put(`/bookings/${bookingRes.data.id}/approve?hostId=1`);
  
  // 3. User cancels (status: CONFIRMED, not paid yet)
  const cancelRes = await api.put(
    `/bookings/${bookingRes.data.id}/cancel`,
    null,
    { params: { reason: 'Changed my mind' } }
  );
  expect(cancelRes.data.status).toBe('CANCELLED');
  
  // 4. Check promotion is refunded
  const promosRes = await api.get('/promotions/10');
  const promo = promosRes.data.content.find(p => p.code === 'SUMMER2025');
  expect(promo.used).toBe(false);  // ✅ Can use again
});
```

### Test 3: Cancel After Payment (No Refund)
```javascript
test('Cancel PAID booking does NOT refund promotion', async () => {
  // 1. Create booking, host approves, user pays
  const bookingRes = await api.post('/bookings/create', { /* ... */ });
  await api.put(`/bookings/${bookingRes.data.id}/approve?hostId=1`);
  await api.post('/transactions/init', { /* ... */ });
  // (Assume payment succeeds, status becomes PAID)
  
  // 2. User cancels PAID booking
  const cancelRes = await api.put(
    `/bookings/${bookingRes.data.id}/cancel`,
    null,
    { params: { reason: 'Emergency' } }
  );
  expect(cancelRes.data.status).toBe('CANCELLED');
  
  // 3. Check promotion is NOT refunded
  const promosRes = await api.get('/promotions/10');
  const promo = promosRes.data.content.find(p => p.code === 'SUMMER2025');
  expect(promo.used).toBe(true);  // ❌ Still used, cannot use again
});
```

### Test 4: Payment Failure (Can Retry)
```javascript
test('Payment failure allows retry with same discount', async () => {
  // 1. Create booking with promotion
  const bookingRes = await api.post('/bookings/create', { /* ... */ });
  await api.put(`/bookings/${bookingRes.data.id}/approve?hostId=1`);
  
  // 2. First payment attempt fails
  try {
    await api.post('/transactions/init', {
      bookingId: bookingRes.data.id,
      paymentMethod: 'PAYOS'
    });
  } catch (error) {
    // Payment failed
  }
  
  // 3. Check booking status is still CONFIRMED
  const bookingCheck = await api.get(`/bookings/${bookingRes.data.id}`);
  expect(bookingCheck.data.status).toBe('CONFIRMED');
  expect(bookingCheck.data.totalPrice).toBe(bookingRes.data.totalPrice);  // Discount still applied
  
  // 4. User can retry payment
  const retryRes = await api.post('/transactions/init', {
    bookingId: bookingRes.data.id,
    paymentMethod: 'PAYOS'
  });
  expect(retryRes.data.amount).toBe(bookingRes.data.totalPrice);  // ✅ Same discounted price
});
```

---

## ✅ FRONTEND CHECKLIST

### Phase 1: Promotion System
- [ ] Claim promotion form (input + submit)
- [ ] Get user promotions API integration
- [ ] Promotion list display (table/cards)
- [ ] Show promotion status (active/used/expired)
- [ ] Expiry date formatting

### Phase 2: Booking Form
- [ ] Property selector
- [ ] Date range picker (check-in, check-out)
- [ ] Guest count input
- [ ] Pets count input
- [ ] Promotion dropdown (from user's promotions)
- [ ] Real-time price preview on promotion select
- [ ] Price breakdown display (original → discount → final)
- [ ] Form validation (dates, required fields)
- [ ] Submit booking with promotion code

### Phase 3: Booking Management
- [ ] Booking list page (user's bookings)
- [ ] Booking detail page
- [ ] Status badge component
- [ ] Payment deadline timer (if CONFIRMED)
- [ ] "Pay Now" button (if CONFIRMED)
- [ ] Cancel booking button (with conditions)

### Phase 4: Cancel Booking Dialog
- [ ] Show booking summary
- [ ] Conditional warning (PAID vs not PAID)
- [ ] Cancel reason textarea (required)
- [ ] Confirm/Cancel buttons
- [ ] API call with reason parameter

### Phase 5: Payment Flow
- [ ] Initialize payment button
- [ ] Redirect to payment gateway
- [ ] Handle payment success callback
- [ ] Handle payment failure callback
- [ ] Payment failed screen with retry/cancel options

### Phase 6: Error Handling
- [ ] Global error handler (axios interceptor)
- [ ] Show error messages to user
- [ ] Handle 404 errors (resource not found)
- [ ] Handle 400 errors (validation)
- [ ] Handle 500 errors (server error)

### Phase 7: UI/UX Polish
- [ ] Loading states (spinners)
- [ ] Success messages (toasts/alerts)
- [ ] Confirm dialogs (cancel, payment)
- [ ] Responsive design (mobile/tablet/desktop)
- [ ] Accessibility (ARIA labels, keyboard navigation)

### Phase 8: Testing
- [ ] Test claim promotion
- [ ] Test booking with promotion
- [ ] Test price preview
- [ ] Test cancel PENDING booking (refund)
- [ ] Test cancel CONFIRMED booking (refund)
- [ ] Test cancel PAID booking (no refund + warning)
- [ ] Test payment failure → retry
- [ ] Test payment failure → cancel
- [ ] Test expiry date countdown

---

## 🎯 QUICK SUMMARY TABLE

| Step | Endpoint | Method | Key Points |
|------|----------|--------|------------|
| Claim | `/promotions/claim` | POST | User claims promotion |
| Load Promos | `/promotions/{userId}` | GET | For booking form dropdown |
| Preview | `/promotions/validate` | GET | Show discount before booking |
| Book | `/bookings/create` | POST | **Discount applied here!** |
| Approve | `/bookings/{id}/approve` | PUT | Status → CONFIRMED, 24h deadline |
| Pay | `/transactions/init` | POST | **No promotion code needed!** |
| Cancel | `/bookings/{id}/cancel?reason=...` | PUT | **PUT method, 'reason' param** |

**Refund Policy:**
- PENDING/CONFIRMED cancel → ✅ Promotion refunded
- PAID cancel → ❌ Promotion lost forever
- Payment failure → ✅ Can retry or cancel (refund)

---

## 🚀 READY TO START!

**Bước 1:** Setup Axios
```typescript
// services/api.ts
import axios from 'axios';

const api = axios.create({
  baseURL: 'https://your-api-domain.com/api',
  headers: { 'Content-Type': 'application/json' }
});

export default api;
```

**Bước 2:** Copy TypeScript interfaces vào project

**Bước 3:** Tạo components theo thứ tự:
1. BookingForm (có promotion selector)
2. CancelBookingDialog (có warning)
3. PaymentFailedScreen (có retry/cancel)
4. BookingStatusBadge
5. PaymentDeadlineTimer

**Bước 4:** Test từng component với API thật

---

## 📞 SUPPORT

Nếu có câu hỏi:
1. Ctrl+F trong file này để tìm
2. Kiểm tra section "⚠️ CRITICAL RULES"
3. Xem code examples ở section "🎨 UI COMPONENTS"
4. Check error handling ở section "🐛 ERROR HANDLING"

---

**✅ Documentation hoàn chỉnh và sẵn sàng sử dụng!**

**Version:** 1.0  
**Last Updated:** November 4, 2025  
**Status:** Production Ready 🚀

