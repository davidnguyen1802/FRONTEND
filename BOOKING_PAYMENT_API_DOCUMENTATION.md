# 📚 BOOKING & PAYMENT API DOCUMENTATION

> **Tài liệu này được tạo từ CODE THỰC TẾ của dự án (không phải ước lượng)**
> 
> **Generated:** November 4, 2025
> 
> **Source:** Actual Java Controllers, Services, DTOs, and Entities

---

## 📋 TABLE OF CONTENTS

1. [Booking Flow Overview](#-booking-flow-overview)
2. [Payment Flow Overview](#-payment-flow-overview)
3. [Booking Status Lifecycle](#-booking-status-lifecycle)
4. [API Endpoints Documentation](#-api-endpoints-documentation)
   - [Booking APIs](#1-booking-apis)
   - [Payment/Transaction APIs](#2-paymenttransaction-apis)
5. [Request & Response DTOs](#-request--response-dtos)
6. [Complete Flow Examples](#-complete-flow-examples)

---

## 🔄 BOOKING FLOW OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────┐
│                        BOOKING LIFECYCLE FLOW                           │
└─────────────────────────────────────────────────────────────────────────┘

Step 1: Guest Creates Booking
    POST /bookings/create
    ↓
    Status: PENDING (waiting for host approval)
    ↓
┌───────────────────────────────┐
│   HOST DECISION (24h window)  │
├───────────────────────────────┤
│                               │
│   Option A: Host APPROVES     │         Option B: Host REJECTS
│   PUT /bookings/{id}/approve  │         PUT /bookings/{id}/reject
│           ↓                   │                 ↓
│   Status: CONFIRMED           │         Status: REJECTED
│           ↓                   │         (End of flow)
│   24h payment deadline starts │
│           ↓                   │
│                               │
└───────────────────────────────┘
            ↓
┌───────────────────────────────┐
│   GUEST PAYMENT (24h window)  │
├───────────────────────────────┤
│                               │
│   Step 2: Init Payment        │
│   POST /transactions/init     │
│           ↓                   │
│   Create Transaction (PENDING)│
│   Lock UserPromotion (if used)│
│   Redirect to PayOS           │
│           ↓                   │
│   Step 3: User pays at PayOS  │
│           ↓                   │
│   Step 4: PayOS Webhook       │
│   POST /payment/webhook       │
│           ↓                   │
│   Update Transaction: SUCCESS │
│   Update Booking: PAID        │
│   Consume Promotion           │
│           ↓                   │
│   Status: PAID                │
│           ↓                   │
│   (Check-in date arrives)     │
│           ↓                   │
│   Status: COMPLETED           │
│                               │
└───────────────────────────────┘

CANCELLATION FLOW:
    Guest can cancel at ANY stage (PENDING/CONFIRMED/PAID)
    PUT /bookings/{id}/cancel
    → Status: CANCELLED
    Note: No refund if already PAID
```

---

## 💳 PAYMENT FLOW OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────┐
│                          PAYMENT FLOW DETAIL                            │
└─────────────────────────────────────────────────────────────────────────┘

PREREQUISITE: Booking must be in CONFIRMED status

Step 1: Guest clicks "Pay Now" button
    ↓
Step 2: Frontend calls POST /transactions/init
    Request: {
      bookingId: 123,
      paymentMethod: "PAYOS",
      promotionCode: "SUMMER2025" // optional
    }
    ↓
Step 3: Backend validates:
    ✓ Booking exists & belongs to user
    ✓ Booking status = CONFIRMED
    ✓ Within 24h payment deadline
    ✓ No duplicate pending transaction
    ✓ Promotion validation (if provided):
        - UserPromotion exists for user
        - UserPromotion.status = ACTIVE
        - UserPromotion.isLocked = false
        - Not expired
        - Meets min purchase amount
        - Global promotion still valid
    ↓
Step 4: Backend calculates discount (if promotion used)
    originalAmount = booking.totalPrice
    discountAmount = calculateDiscount(promotion, originalAmount)
    finalAmount = originalAmount - discountAmount
    ↓
Step 5: Backend locks promotion (prevent concurrent use)
    UserPromotion.isLocked = true
    ↓
Step 6: Backend calls PayOS API
    Creates PayOS Payment Link
    ↓
Step 7: Backend creates/updates Transaction record
    Transaction.paymentStatus = "PENDING"
    Transaction.promotionCode = "SUMMER2025"
    Transaction.discountAmount = 100.00
    Transaction.extraData = { userPromotionId, promotionId, ... }
    ↓
Step 8: Backend returns payment URL
    Response: {
      transactionId: 789,
      payUrl: "https://payos.vn/payment/abc123",
      amount: 400.00,        // after discount
      originalAmount: 500.00,
      discountAmount: 100.00
    }
    ↓
Step 9: Frontend redirects user to PayOS
    window.location.href = payUrl
    ↓
Step 10: User completes payment at PayOS
    ↓
Step 11: PayOS sends webhook to backend
    POST /payment/webhook
    {
      code: "00",
      success: true,
      data: {
        orderCode: 123,
        amount: 400,
        reference: "...",
        ...
      },
      signature: "..."
    }
    ↓
Step 12: Backend processes webhook
    ✓ Verify signature (currently disabled for testing)
    ✓ Find Transaction by orderCode
    ✓ Check not already processed
    ✓ Update Transaction.paymentStatus = "SUCCESS"
    ✓ Update Booking.status = "PAID"
    ✓ Update Booking.totalPrice = finalAmount (discounted)
    ✓ Consume promotion:
        - UserPromotion.status = INACTIVE
        - UserPromotion.isLocked = false
        - Promotion.timesUsed++
        - Create PromotionUsage record
    ↓
Step 13: PayOS redirects user back to frontend
    https://frontend.com/payment/success?bookingId=123
    ↓
Step 14: Frontend shows success message
    "Payment successful! You saved $100"
```

---

## 🔄 BOOKING STATUS LIFECYCLE

### **Status Values (from Status Entity):**

| ID | Status Name | Description | Can Transition To |
|----|-------------|-------------|-------------------|
| 6 | **PENDING** | Booking created, waiting for host approval | CONFIRMED, REJECTED, CANCELLED |
| 7 | **CONFIRMED** | Host approved, waiting for payment (24h deadline) | PAID, CANCELLED |
| 8 | **PAID** | Payment successful | COMPLETED, CANCELLED |
| 9 | **COMPLETED** | Check-out date passed | (terminal state) |
| 10 | **CANCELLED** | Guest or system cancelled | (terminal state) |
| 11 | **REJECTED** | Host rejected | (terminal state) |

### **Status Transitions:**

```
CREATE → PENDING
    ↓
    ├─→ CONFIRMED (host approves)
    │       ↓
    │       ├─→ PAID (guest pays within 24h)
    │       │       ↓
    │       │       └─→ COMPLETED (check-out date passes)
    │       │
    │       └─→ CANCELLED (guest cancels OR payment timeout)
    │
    ├─→ REJECTED (host rejects)
    │
    └─→ CANCELLED (guest cancels)
```

---

## 📡 API ENDPOINTS DOCUMENTATION

### **Base URL:** `http://localhost:8080`

---

## 1. BOOKING APIs

### **1.1. Create Booking**

**Endpoint:** `POST /bookings/create`

**Purpose:** Guest creates a new booking request (PENDING status)

**Request:**
```json
{
  "userId": 123,
  "propertyId": 456,
  "checkIn": "2025-12-15T14:00:00",
  "checkOut": "2025-12-20T11:00:00",
  "numAdults": 2,
  "numChildren": 1,
  "num_infant": 0,
  "num_pet": 0,
  "notes": "Early check-in if possible"
}
```

**Validation Rules:**
- `userId`: Required, must exist
- `propertyId`: Required, must exist
- `checkIn`: Required, must be future date
- `checkOut`: Required, must be after checkIn
- `numAdults`: Required, minimum 1
- `numChildren`: Optional, default 0
- `num_infant`: Optional, default 0
- `num_pet`: Optional, default 0
- `notes`: Optional, max 1000 characters

**Response (201 Created):**
```json
{
  "code": 201,
  "message": "Booking request submitted successfully. Waiting for host approval.",
  "data": {
    "id": 789,
    "userId": 123,
    "propertyId": 456,
    "propertyName": "Luxury Beach Villa",
    "propertyPricePerNight": 150.00,
    "checkIn": "2025-12-15T14:00:00",
    "checkOut": "2025-12-20T11:00:00",
    "totalPrice": 750.00,
    "numAdults": 2,
    "numChildren": 1,
    "num_infant": 0,
    "numPet": 0,
    "notes": "Early check-in if possible",
    "status": "PENDING",
    "confirmedAt": null,
    "cancelledAt": null,
    "cancelledBy": null,
    "cancelReason": null,
    "paymentDeadline": null,
    "isPaymentExpired": false,
    "createdAt": "2025-11-04T10:30:00",
    "updatedAt": "2025-11-04T10:30:00"
  }
}
```

---

### **1.2. Get Booking by ID**

**Endpoint:** `GET /bookings/{id}`

**Auth Required:** `ADMIN` role only

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Booking retrieved successfully",
  "data": {
    "id": 789,
    "userId": 123,
    "propertyId": 456,
    "propertyName": "Luxury Beach Villa",
    "propertyPricePerNight": 150.00,
    "checkIn": "2025-12-15T14:00:00",
    "checkOut": "2025-12-20T11:00:00",
    "totalPrice": 750.00,
    "numAdults": 2,
    "numChildren": 1,
    "num_infant": 0,
    "numPet": 0,
    "notes": "Early check-in if possible",
    "status": "CONFIRMED",
    "confirmedAt": "2025-11-04T15:30:00",
    "cancelledAt": null,
    "cancelledBy": null,
    "cancelReason": null,
    "paymentDeadline": "2025-11-05T15:30:00",
    "isPaymentExpired": false,
    "createdAt": "2025-11-04T10:30:00",
    "updatedAt": "2025-11-04T15:30:00"
  }
}
```

---

### **1.3. Get User Bookings (Paginated)**

**Endpoint:** `GET /bookings/user/{userId}?page=0&size=10&sortBy=createdAt&sortDirection=DESC`

**Query Parameters:**
- `page`: Page number (0-based), default 0
- `size`: Page size, default 9
- `sortBy`: Sort field (createdAt, updatedAt, checkIn, checkOut, totalPrice), default "createdAt"
- `sortDirection`: ASC or DESC, default "DESC"

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "User bookings retrieved successfully",
  "data": {
    "content": [
      {
        "id": 789,
        "userId": 123,
        "propertyId": 456,
        "propertyName": "Luxury Beach Villa",
        "propertyPricePerNight": 150.00,
        "checkIn": "2025-12-15T14:00:00",
        "checkOut": "2025-12-20T11:00:00",
        "totalPrice": 750.00,
        "numAdults": 2,
        "numChildren": 1,
        "num_infant": 0,
        "numPet": 0,
        "status": "CONFIRMED",
        "confirmedAt": "2025-11-04T15:30:00",
        "paymentDeadline": "2025-11-05T15:30:00",
        "isPaymentExpired": false,
        "createdAt": "2025-11-04T10:30:00",
        "updatedAt": "2025-11-04T15:30:00"
      }
    ],
    "currentPage": 0,
    "pageSize": 10,
    "totalElements": 15,
    "totalPages": 2,
    "first": true,
    "last": false,
    "empty": false
  }
}
```

---

### **1.4. Get Property Bookings (Paginated)**

**Endpoint:** `GET /bookings/property/{propertyId}?page=0&size=10`

**Auth Required:** `HOST` or `ADMIN` role

**Response:** Same format as Get User Bookings

---

### **1.5. Get All Bookings (Admin)**

**Endpoint:** `GET /bookings/all?page=0&size=10&sortBy=createdAt&sortDirection=DESC`

**Auth Required:** `ADMIN` role only

**Response:** Same format as Get User Bookings

---

### **1.6. Check Availability**

**Endpoint:** `GET /bookings/check-availability?propertyId=456&checkIn=2025-12-15&checkOut=2025-12-20`

**Query Parameters:**
- `propertyId`: Required
- `checkIn`: Required (format: YYYY-MM-DD or ISO datetime)
- `checkOut`: Required

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Property is available",
  "data": true
}
```

**Response (if not available):**
```json
{
  "code": 200,
  "message": "Property is not available",
  "data": false
}
```

---

### **1.7. Approve Booking (Host)**

**Endpoint:** `PUT /bookings/{bookingId}/approve?hostId={hostId}`

**Purpose:** Host approves a PENDING booking → Changes status to CONFIRMED

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Booking approved successfully",
  "data": {
    "id": 789,
    "status": "CONFIRMED",
    "confirmedAt": "2025-11-04T15:30:00",
    "paymentDeadline": "2025-11-05T15:30:00",
    "isPaymentExpired": false,
    ...
  }
}
```

**Side Effects:**
- Auto-rejects all conflicting PENDING bookings for the same property/dates
- Sends notification to guest (TODO in code)
- Starts 24-hour payment countdown

**Errors:**
- **400**: "Only PENDING bookings can be approved"
- **400**: "You don't own this property"
- **404**: "Booking not found"

---

### **1.8. Reject Booking (Host)**

**Endpoint:** `PUT /bookings/{bookingId}/reject?hostId={hostId}&reason={reason}`

**Query Parameters:**
- `hostId`: Required
- `reason`: Optional

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Booking rejected successfully",
  "data": {
    "id": 789,
    "status": "REJECTED",
    "cancelledAt": "2025-11-04T16:00:00",
    "cancelledBy": "host",
    "cancelReason": "Property under maintenance",
    ...
  }
}
```

---

### **1.9. Cancel Booking (Guest)**

**Endpoint:** `PUT /bookings/{id}/cancel?reason={reason}`

**Purpose:** Guest cancels their own booking at any stage

**Query Parameters:**
- `reason`: Optional

**Can cancel at:**
- PENDING status → Just cancels the request
- CONFIRMED status → Cancels before payment
- PAID status → Cancels after payment (⚠️ NO REFUND)

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 789,
    "status": "CANCELLED",
    "cancelledAt": "2025-11-04T16:30:00",
    "cancelledBy": "guest",
    "cancelReason": "Change of plans",
    ...
  }
}
```

**Errors:**
- **400**: "Cannot cancel booking with status: COMPLETED"

---

### **1.10. Update Booking Status (Generic)**

**Endpoint:** `PUT /bookings/{id}/status?status={status}`

**Query Parameters:**
- `status`: Required (PENDING, CONFIRMED, PAID, COMPLETED, CANCELLED, REJECTED)

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Booking status updated successfully",
  "data": { /* BookingDTO */ }
}
```

---

### **1.11. Delete Booking (Admin)**

**Endpoint:** `DELETE /bookings/{id}`

**Auth Required:** `ADMIN` role only

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Booking deleted successfully",
  "data": null
}
```

---

### **1.12. Preview Approval Conflicts**

**Endpoint:** `GET /bookings/{bookingId}/approve/preview?hostId={hostId}`

**Purpose:** Check which other bookings will be auto-rejected if this booking is approved

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Preview approval conflicts",
  "data": {
    "bookingToApprove": { /* BookingDTO */ },
    "conflictingBookings": [
      { /* BookingDTO */ },
      { /* BookingDTO */ }
    ],
    "conflictCount": 2
  }
}
```

---

### **1.13. Filter Host Bookings**

**Endpoint:** `GET /bookings/host/{hostId}/filter?status=PENDING,CONFIRMED&page=0&size=10&sortBy=createdAt&sortDirection=DESC`

**Purpose:** Get bookings for properties owned by host with filtering

**Query Parameters:**
- `status`: Optional, comma-separated list (e.g., "PENDING,CONFIRMED")
- `page`, `size`, `sortBy`, `sortDirection`: Pagination options

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Filter host bookings successfully",
  "data": {
    "content": [ /* Array of BookingDTO */ ],
    "currentPage": 0,
    "pageSize": 10,
    "totalElements": 25,
    "totalPages": 3,
    "first": true,
    "last": false,
    "empty": false
  }
}
```

---

### **1.14. Get Property Bookings in Date Range**

**Endpoint:** `GET /bookings/property/{propertyId}/date-range?hostId={hostId}&startDate={startDate}&endDate={endDate}&page=0&size=10`

**Purpose:** Get all active bookings for a property within date range (for calendar/availability view)

**Query Parameters:**
- `hostId`: Required
- `startDate`: Required (format: YYYY-MM-DD)
- `endDate`: Required
- `page`, `size`, `sortBy`, `sortDirection`: Pagination options

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Property bookings in date range retrieved successfully",
  "data": {
    "content": [ /* Array of BookingDTO */ ],
    ...
  }
}
```

---

## 2. PAYMENT/TRANSACTION APIs

### **2.1. Initialize Payment**

**Endpoint:** `POST /transactions/init`

**Purpose:** Initialize payment for a CONFIRMED booking

**Prerequisites:**
- Booking must exist
- Booking.status = "CONFIRMED"
- Within 24h payment deadline
- No duplicate pending transaction

**Request:**
```json
{
  "bookingId": 789,
  "paymentMethod": "PAYOS",
  "promotionCode": "SUMMER2025"
}
```

**Request Fields:**
- `bookingId`: Required (Integer)
- `paymentMethod`: Required (String) - Only "PAYOS" supported currently
- `promotionCode`: Optional (String) - Promotion to apply

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Payment initialized successfully. Redirect user to payment URL.",
  "data": {
    "transactionId": 1001,
    "orderId": "789",
    "payUrl": "https://payos.vn/payment/abc123xyz",
    "amount": 400.00,
    "originalAmount": 500.00,
    "discountAmount": 100.00,
    "paymentMethod": "PAYOS",
    "expiresAt": "2025-11-04T16:45:00",
    "promotionCode": "SUMMER2025"
  }
}
```

**Response Fields:**
- `transactionId`: Transaction record ID in database
- `orderId`: PayOS order code (same as bookingId for now)
- `payUrl`: URL to redirect user to PayOS payment gateway
- `amount`: Final amount to pay (after discount)
- `originalAmount`: Original booking price (before discount)
- `discountAmount`: Discount applied (0 if no promotion)
- `paymentMethod`: "PAYOS"
- `expiresAt`: Payment link expiration time (15 minutes)
- `promotionCode`: Code applied (null if none)

**Errors (400 Bad Request):**

```json
{
  "code": 400,
  "message": "Only CONFIRMED bookings can proceed to payment. Current status: PENDING",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "Payment deadline has passed (24h after confirmation). Booking will be auto-cancelled.",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "You don't have this promotion assigned. Please claim it first using /promotions/claim",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "This promotion is currently locked for another pending payment. Please wait or cancel the other payment.",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "Booking amount (50.00) does not meet minimum purchase requirement (100.00)",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "This booking does not belong to the current user",
  "data": null
}
```

```json
{
  "code": 400,
  "message": "Unsupported payment method: VNPAY. Only PAYOS is currently supported.",
  "data": null
}
```

**Errors (401 Unauthorized):**
```json
{
  "code": 401,
  "message": "User not authenticated",
  "data": null
}
```

**Errors (404 Not Found):**
```json
{
  "code": 404,
  "message": "Booking not found with id: 789",
  "data": null
}
```

---

### **2.2. PayOS Webhook (Called by PayOS)**

**Endpoint:** `POST /payment/webhook`

**Purpose:** Receive payment status update from PayOS

**⚠️ This endpoint is called by PayOS servers, not by frontend**

**Request (from PayOS):**
```json
{
  "code": "00",
  "desc": "Thanh toán thành công",
  "success": true,
  "data": {
    "orderCode": 789,
    "amount": 400,
    "description": "Payment for booking #789",
    "accountNumber": "12345678",
    "reference": "FT123456789",
    "transactionDateTime": "2025-11-04 16:30:00",
    "currency": "VND",
    "paymentLinkId": "abc123xyz",
    "code": "00",
    "desc": "Thanh toán thành công",
    "counterAccountBankId": "970415",
    "counterAccountBankName": "Vietinbank",
    "counterAccountName": "NGUYEN VAN A",
    "counterAccountNumber": "987654321",
    "virtualAccountName": "CONG TY ABC",
    "virtualAccountNumber": "11122233344"
  },
  "signature": "a1b2c3d4e5f6..."
}
```

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Webhook processed successfully",
  "data": null
}
```

**Response (500 Internal Server Error) - if processing fails:**
```json
{
  "code": 500,
  "message": "Failed to process webhook: Transaction not found",
  "data": null
}
```

**What happens when webhook is processed:**

1. **Find Transaction** by orderCode
2. **Check if already processed** (prevent duplicate processing)
3. **Update Transaction:**
   - `paymentStatus` = "SUCCESS"
   - `accountNumber`, `reference`, `paymentLinkId`, etc. from webhook data
   - `transactionDateTime` from PayOS
   - `webhookSignature` for verification
4. **Update Booking:**
   - `status` = "PAID" (from CONFIRMED)
   - `totalPrice` = discounted amount (if promotion used)
5. **Consume Promotion** (if used):
   - `UserPromotion.status` = "INACTIVE"
   - `UserPromotion.isLocked` = false
   - `Promotion.timesUsed++`
   - Create `PromotionUsage` record
   - If `Promotion.timesUsed >= usageLimit` → `Promotion.status` = "INACTIVE"

**Test Webhook:**

PayOS may send test webhooks with `data: null`:
```json
{
  "code": "00",
  "desc": "Test webhook",
  "success": true,
  "data": null,
  "signature": "test"
}
```

Backend handles this gracefully and returns 200 OK.

---

### **2.3. Get Payment Status**

**Endpoint:** `GET /payment/status/{bookingId}`

**Purpose:** Check current payment status for a booking

**Response (200 OK):**
```json
{
  "code": 200,
  "message": "Payment status retrieved successfully",
  "data": {
    "bookingId": 789,
    "paymentStatus": "SUCCESS",
    "transactionId": 1001,
    "amount": 400.00,
    "paymentMethod": "PAYOS",
    "transactionDate": "2025-11-04T16:30:00",
    "reference": "FT123456789"
  }
}
```

**Response (404 Not Found):**
```json
{
  "code": 404,
  "message": "Payment status not found: No transaction found for booking 789",
  "data": null
}
```

---

## 📦 REQUEST & RESPONSE DTOs

### **1. BookingRequest DTO**

```java
{
  "userId": Integer,           // Required
  "propertyId": Integer,       // Required
  "checkIn": LocalDateTime,    // Required, must be future
  "checkOut": LocalDateTime,   // Required, must be after checkIn
  "numAdults": Integer,        // Required, min 1
  "numChildren": Integer,      // Optional, default 0, min 0
  "num_infant": Integer,       // Optional, default 0, min 0
  "num_pet": Integer,          // Optional, default 0, min 0
  "notes": String              // Optional, max 1000 chars
}
```

---

### **2. BookingDTO (Response)**

```java
{
  "id": Integer,
  "userId": Integer,
  "propertyId": Integer,
  "propertyName": String,
  "propertyPricePerNight": BigDecimal,
  "checkIn": LocalDateTime,
  "checkOut": LocalDateTime,
  "totalPrice": BigDecimal,
  "numAdults": Integer,
  "numChildren": Integer,
  "num_infant": Integer,
  "numPet": Integer,
  "notes": String,
  "status": String,              // PENDING, CONFIRMED, PAID, COMPLETED, CANCELLED, REJECTED
  
  // Booking flow fields
  "confirmedAt": LocalDateTime,   // When host approved
  "cancelledAt": LocalDateTime,   // When cancelled
  "cancelledBy": String,          // "guest" or "host" or "system"
  "cancelReason": String,
  
  // Computed fields
  "paymentDeadline": LocalDateTime, // confirmedAt + 24h
  "isPaymentExpired": Boolean,
  
  "createdAt": LocalDateTime,
  "updatedAt": LocalDateTime
}
```

---

### **3. PaymentInitRequest DTO**

```java
{
  "bookingId": Integer,        // Required
  "paymentMethod": String,     // Required, currently only "PAYOS"
  "promotionCode": String      // Optional, promotion to apply
}
```

---

### **4. PaymentInitResponse DTO**

```java
{
  "transactionId": Long,
  "orderId": String,           // PayOS orderCode
  "payUrl": String,            // URL to redirect user to
  "amount": BigDecimal,        // Final amount (after discount)
  "originalAmount": BigDecimal, // Before discount
  "discountAmount": BigDecimal, // Discount applied
  "paymentMethod": String,
  "expiresAt": LocalDateTime,  // Payment link expiration
  "promotionCode": String      // Applied promotion code
}
```

---

### **5. PayOSWebhookRequest DTO**

```java
{
  "code": String,              // "00" = success
  "desc": String,
  "success": Boolean,          // true/false/null
  "data": {
    "orderCode": Long,
    "amount": Long,
    "description": String,
    "accountNumber": String,
    "reference": String,
    "transactionDateTime": String, // "YYYY-MM-DD HH:MM:SS"
    "currency": String,
    "paymentLinkId": String,
    "code": String,
    "desc": String,
    "counterAccountBankId": String,
    "counterAccountBankName": String,
    "counterAccountName": String,
    "counterAccountNumber": String,
    "virtualAccountName": String,
    "virtualAccountNumber": String
  },
  "signature": String
}
```

---

### **6. Transaction Entity**

```java
{
  "id": Long,
  "requestId": String,         // Unique request ID
  "user": UserAccount,
  "booking": Booking,
  "transactionDate": LocalDateTime,
  "totalAmount": BigDecimal,
  
  // PayOS fields
  "orderId": String,           // PayOS orderCode
  "paymentMethod": String,     // "PAYOS"
  "paymentStatus": String,     // "PENDING", "SUCCESS", "FAILED", "CANCELLED"
  "payUrl": String,
  "message": String,
  
  // PayOS webhook fields
  "accountNumber": String,
  "reference": String,
  "transactionDateTime": LocalDateTime,
  "currency": String,          // "VND"
  "paymentLinkId": String,
  "counterAccountBankId": String,
  "counterAccountBankName": String,
  "counterAccountName": String,
  "counterAccountNumber": String,
  "virtualAccountName": String,
  "virtualAccountNumber": String,
  
  // Refund fields
  "refundStatus": String,      // null, "PENDING", "SUCCESS", "FAILED"
  "refundAmount": BigDecimal,
  "refundReason": String,
  "refundedAt": LocalDateTime,
  
  // Promotion tracking
  "promotionCode": String,
  "discountAmount": BigDecimal,
  
  // Metadata
  "extraData": String,         // JSON string with promotion metadata
  "webhookSignature": String,
  
  "updatedAt": LocalDateTime
}
```

---

### **7. BaseResponse (Generic Wrapper)**

```java
{
  "code": int,                 // HTTP status code
  "message": String,           // Success or error message
  "data": Object               // Response payload (can be DTO, Page, null)
}
```

---

### **8. PageResponse<T> (Paginated Response)**

```java
{
  "content": List<T>,          // Array of DTOs
  "currentPage": int,          // 0-based page index
  "pageSize": int,             // Items per page
  "totalElements": long,       // Total items across all pages
  "totalPages": int,           // Total number of pages
  "first": boolean,            // Is first page
  "last": boolean,             // Is last page
  "empty": boolean             // Is content empty
}
```

---

## 🎯 COMPLETE FLOW EXAMPLES

### **EXAMPLE 1: Simple Booking without Promotion**

```
Step 1: Guest creates booking
POST /bookings/create
{
  "userId": 123,
  "propertyId": 456,
  "checkIn": "2025-12-15T14:00:00",
  "checkOut": "2025-12-20T11:00:00",
  "numAdults": 2,
  "numChildren": 0,
  "num_infant": 0,
  "num_pet": 0
}
→ Response: Booking created with status PENDING

Step 2: Host approves
PUT /bookings/789/approve?hostId=999
→ Response: Status changed to CONFIRMED, paymentDeadline = now + 24h

Step 3: Guest initiates payment (within 24h)
POST /transactions/init
{
  "bookingId": 789,
  "paymentMethod": "PAYOS",
  "promotionCode": null
}
→ Response: {
  payUrl: "https://payos.vn/payment/abc123",
  amount: 750.00,
  originalAmount: 750.00,
  discountAmount: 0
}

Step 4: Frontend redirects to PayOS
window.location.href = payUrl

Step 5: User pays at PayOS

Step 6: PayOS sends webhook
POST /payment/webhook
{
  "code": "00",
  "success": true,
  "data": { orderCode: 789, amount: 750, ... }
}
→ Backend updates:
  - Transaction.paymentStatus = "SUCCESS"
  - Booking.status = "PAID"

Step 7: PayOS redirects user back
→ User sees success page
```

---

### **EXAMPLE 2: Booking with Promotion**

```
Prerequisite: User has claimed promotion "SUMMER2025" (20% off)

Step 1: Create booking (same as Example 1)
→ Booking total: $500

Step 2: Host approves
→ Status: CONFIRMED

Step 3: Guest initiates payment WITH promotion
POST /transactions/init
{
  "bookingId": 789,
  "paymentMethod": "PAYOS",
  "promotionCode": "SUMMER2025"
}

Backend validation:
✓ Find UserPromotion for user with code "SUMMER2025"
✓ Check UserPromotion.status = ACTIVE
✓ Check UserPromotion.isLocked = false
✓ Check not expired
✓ Check booking amount >= promotion.minPurchaseLimit
✓ Calculate discount: $500 * 20% = $100
✓ Final amount: $500 - $100 = $400
✓ Lock UserPromotion (isLocked = true)
✓ Store metadata in Transaction.extraData

→ Response: {
  payUrl: "https://payos.vn/payment/xyz",
  amount: 400.00,
  originalAmount: 500.00,
  discountAmount: 100.00,
  promotionCode: "SUMMER2025"
}

Step 4-5: User pays at PayOS

Step 6: PayOS webhook
→ Backend processes:
  - Transaction.paymentStatus = "SUCCESS"
  - Booking.status = "PAID"
  - Booking.totalPrice = $400 (updated to discounted amount)
  - UserPromotion.status = "INACTIVE"
  - UserPromotion.isLocked = false
  - Promotion.timesUsed++ (increment global counter)
  - Create PromotionUsage record
  - If Promotion.timesUsed >= usageLimit → Promotion.status = "INACTIVE"

Step 7: Success
→ User sees: "Payment successful! You saved $100"
```

---

### **EXAMPLE 3: Guest Cancels After Payment**

```
Current state:
- Booking #789, status: PAID
- User paid $400 (with promotion)

Guest cancels:
PUT /bookings/789/cancel?reason=Emergency

Response:
{
  "code": 200,
  "message": "Booking cancelled successfully",
  "data": {
    "id": 789,
    "status": "CANCELLED",
    "cancelledAt": "2025-11-05T10:00:00",
    "cancelledBy": "guest",
    "cancelReason": "Emergency"
  }
}

⚠️ NOTE: NO REFUND
- Booking status changes to CANCELLED
- Transaction remains SUCCESS
- Money is NOT refunded automatically
- Promotion is NOT restored (already consumed)
- Admin may manually issue refund if needed
```

---

### **EXAMPLE 4: Payment Timeout (24h expired)**

```
Scenario:
- Booking approved at 2025-11-04 10:00:00
- Payment deadline: 2025-11-05 10:00:00
- Guest tries to pay at 2025-11-05 11:00:00 (1h late)

POST /transactions/init
{
  "bookingId": 789,
  "paymentMethod": "PAYOS"
}

Response (400 Bad Request):
{
  "code": 400,
  "message": "Payment deadline has passed (24h after confirmation). Booking will be auto-cancelled.",
  "data": null
}

Background job (PaymentTimeoutJob):
- Runs every hour
- Finds all CONFIRMED bookings with paymentDeadline < now
- Auto-cancels them (status = CANCELLED, cancelledBy = "system")
```

---

### **EXAMPLE 5: Duplicate Payment Attempt**

```
Scenario:
- User clicks "Pay Now" button
- Payment is initiated (Transaction #1001 created, status PENDING)
- User gets PayOS URL
- User clicks browser back button
- User clicks "Pay Now" again

POST /transactions/init (2nd attempt)
{
  "bookingId": 789,
  "paymentMethod": "PAYOS",
  "promotionCode": "SUMMER2025"
}

Backend detects:
- Transaction #1001 already exists with paymentStatus = "PENDING"
- Returns existing transaction details (no new transaction created)

Response (200 OK):
{
  "code": 200,
  "message": "Payment initialized successfully...",
  "data": {
    "transactionId": 1001,      // Same transaction ID
    "payUrl": "...existing URL...",
    "amount": 400.00,
    ...
  }
}

This prevents:
- Duplicate charges
- Double-locking of promotions
- Multiple PayOS payment links
```

---

## 🔒 SECURITY & VALIDATION

### **Payment Init Validations:**

1. **User Authentication:**
   - User must be logged in
   - Booking must belong to logged-in user

2. **Booking Status:**
   - Must be CONFIRMED (not PENDING, PAID, CANCELLED, etc.)
   - Must be within 24h payment deadline

3. **Promotion Validation (if used):**
   - UserPromotion must exist for user
   - UserPromotion.status = ACTIVE
   - UserPromotion.isLocked = false
   - Not expired (expiresAt check)
   - Booking amount >= promotion.minPurchaseLimit
   - Global promotion still valid (dates, usage limit)

4. **Duplicate Prevention:**
   - Check for existing PENDING transaction
   - Return existing transaction if found

---

### **Webhook Security:**

1. **Signature Verification:**
   - ⚠️ Currently disabled for testing
   - TODO: Re-enable after fixing signature algorithm

2. **Idempotency:**
   - Check if Transaction.paymentStatus already "SUCCESS"
   - Skip processing if already processed

3. **Data Validation:**
   - Verify orderCode exists in database
   - Verify success status (code = "00")

---

## 📊 DATABASE SCHEMA NOTES

### **Booking Table:**
- `id_status` → Foreign key to Status table
- `confirmed_at` → Set when host approves
- `cancelled_at`, `cancelled_by`, `cancel_reason` → For tracking cancellations
- Computed field `paymentDeadline` = `confirmed_at + 24h`
- Computed field `isPaymentExpired` = now > paymentDeadline

### **Transaction Table:**
- `order_id` → Maps to Booking.id (for PayOS)
- `payment_status` → "PENDING", "SUCCESS", "FAILED", "CANCELLED"
- `promotion_code`, `discount_amount` → Track promotion usage
- `extra_data` → JSON string with `userPromotionId`, `promotionId`, etc.

### **Status Table (Booking Statuses):**
- ID 6: PENDING
- ID 7: CONFIRMED
- ID 8: PAID
- ID 9: COMPLETED
- ID 10: CANCELLED
- ID 11: REJECTED

---

## 🚨 ERROR HANDLING SUMMARY

### **Common HTTP Status Codes:**

| Code | Meaning | Example |
|------|---------|---------|
| 200 | OK | Booking retrieved successfully |
| 201 | Created | Booking created |
| 400 | Bad Request | Invalid status, payment timeout, promotion errors |
| 401 | Unauthorized | User not authenticated |
| 403 | Forbidden | Not authorized for this resource |
| 404 | Not Found | Booking not found, Transaction not found |
| 500 | Internal Server Error | Unexpected errors, webhook processing failures |

---

### **Payment-Specific Errors:**

```typescript
// Booking validation
"Only CONFIRMED bookings can proceed to payment. Current status: PENDING"
"Payment deadline has passed (24h after confirmation). Booking will be auto-cancelled."
"This booking does not belong to the current user"
"Booking not found with id: 789"

// Promotion validation
"You don't have this promotion assigned. Please claim it first using /promotions/claim"
"This promotion is no longer active. Status: INACTIVE"
"This promotion is currently locked for another pending payment. Please wait or cancel the other payment."
"Your promotion assignment has expired on: 2025-11-30T23:59:59"
"Promotion has reached its global usage limit"
"Promotion is not valid at this time. Valid from ... to ..."
"Booking amount (50.00) does not meet minimum purchase requirement (100.00)"

// Payment method
"Unsupported payment method: VNPAY. Only PAYOS is currently supported."

// Authentication
"User not authenticated"
```

---

## 📝 NOTES FROM CODE

1. **PaymentDeadline Logic:**
   - Set when booking is CONFIRMED
   - Calculated as `confirmedAt + 24h`
   - Enforced in `/transactions/init`
   - Background job auto-cancels expired bookings

2. **Promotion Locking:**
   - Prevents concurrent use of same UserPromotion
   - Locked during payment init
   - Unlocked when payment succeeds OR fails
   - If payment fails, user can retry with same promotion

3. **Auto-Rejection:**
   - When host approves a booking
   - All conflicting PENDING bookings are auto-rejected
   - Conflict = same property + overlapping dates

4. **Webhook Signature:**
   - Currently disabled (`⚠️ SIGNATURE VERIFICATION DISABLED - FOR TESTING ONLY!`)
   - TODO in code to re-enable

5. **Test Webhooks:**
   - PayOS sends test webhooks with `data: null`
   - Backend handles gracefully (returns 200 OK without processing)

6. **Refund:**
   - NOT implemented automatically
   - Fields exist in Transaction table for manual refunds
   - Guest cancellation after payment = NO automatic refund

7. **Transaction Creation:**
   - Created by PayOSService when calling PayOS API
   - Updated by TransactionService with promotion info
   - Final update by WebhookService when payment succeeds

---

## 🎓 FRONTEND INTEGRATION CHECKLIST

### **For Booking Flow:**
- [ ] Create booking form with validation
- [ ] Show booking status badges (PENDING, CONFIRMED, PAID, etc.)
- [ ] Host approval UI (approve/reject buttons)
- [ ] Payment deadline countdown timer (24h)
- [ ] Cancellation flow with confirmation dialog
- [ ] Booking list with filters (by status)
- [ ] Calendar view for property bookings

### **For Payment Flow:**
- [ ] "Pay Now" button (only for CONFIRMED bookings)
- [ ] Promotion selection UI
- [ ] Payment summary (original, discount, final)
- [ ] Redirect to PayOS after init
- [ ] Payment success/failure pages
- [ ] Payment status polling (optional)
- [ ] Error handling for all payment errors
- [ ] Show savings if promotion used

### **API Calls Required:**
1. `POST /bookings/create` → Create booking
2. `GET /bookings/user/{userId}` → List user's bookings
3. `PUT /bookings/{id}/approve` → Host approves (host role)
4. `PUT /bookings/{id}/cancel` → Guest cancels
5. `POST /transactions/init` → Initialize payment
6. `GET /payment/status/{bookingId}` → Check payment status (optional)

---

## 🔗 RELATED DOCUMENTATION

- See `FRONTEND_INTEGRATION_GUIDE.md` for Promotion System integration
- See PayOS documentation for payment gateway details
- See database schema docs for table relationships

---

**END OF DOCUMENTATION**

_Generated from actual source code on November 4, 2025_
_Controllers: BookingController.java, TransactionController.java, PaymentController.java_
_Services: BookingServiceImp.java, TransactionServiceImp.java, PaymentWebhookServiceImp.java_

