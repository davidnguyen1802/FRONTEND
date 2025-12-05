# 📊 BOOKING WITH PROMOTION - VISUAL FLOW DIAGRAMS

> **ASCII diagrams for quick understanding**

---

## 🎯 COMPLETE FLOW OVERVIEW

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BOOKING WITH PROMOTION FLOW                          │
│                    (Discount Applied at Booking Creation)                    │
└─────────────────────────────────────────────────────────────────────────────┘

STEP 0: CLAIM PROMOTION (Anytime, Independent)
┌────────────┐
│   USER     │  "I want SUMMER2025 promotion"
└─────┬──────┘
      │ POST /promotions/claim { "code": "SUMMER2025" }
      ▼
┌─────────────────────────────────────────────────────┐
│  BACKEND: Create UserPromotion                      │
│  - status: ACTIVE                                   │
│  - isLocked: false                                  │
│  - assignedAt: now                                  │
│  - expiresAt: now + remainingDays                   │
│                                                     │
│  DB: user_promotion                                 │
│    ├─ id: 123                                       │
│    ├─ promotion_id: 10 (SUMMER2025)                 │
│    ├─ user_account_id: 456                          │
│    ├─ id_status: 1 (ACTIVE) ⭐                      │
│    └─ is_locked: false                              │
└─────────────────────────────────────────────────────┘
      │
      ▼
   ✅ UserPromotion created (ready to use)


STEP 1-2: SELECT & PREVIEW (On Booking Form)
┌────────────┐
│   USER     │  Fills booking form + selects promotion
└─────┬──────┘
      │ GET /promotions/validate?code=SUMMER2025&propertyId=5&...
      ▼
┌─────────────────────────────────────────────────────┐
│  BACKEND: Calculate Discount (Preview Only)         │
│  1. Calculate base price: 500k × 4 nights = 2M      │
│  2. Find promotion: SUMMER2025 (20% off)            │
│  3. Calculate discount: 2M × 20% = 400k             │
│  4. Final price: 2M - 400k = 1.6M                   │
│                                                     │
│  ⚠️ DOES NOT CONSUME PROMOTION                      │
└─────────────────────────────────────────────────────┘
      │
      ▼
┌───────────────────────────────────────┐
│  FRONTEND: Show Preview               │
│  ┌─────────────────────────────────┐  │
│  │ Original Price:   2,000,000 VND │  │
│  │ Promotion:        -20%          │  │
│  │ Discount:         -400,000 VND  │  │
│  │ ─────────────────────────────── │  │
│  │ Total:          1,600,000 VND   │  │
│  └─────────────────────────────────┘  │
│                                       │
│  💾 SAVE originalAmount = 2,000,000   │
└───────────────────────────────────────┘


STEP 3: CREATE BOOKING ⭐ PROMOTION CONSUMED HERE
┌────────────┐
│   USER     │  Clicks "Confirm Booking"
└─────┬──────┘
      │ POST /bookings/create
      │ {
      │   "propertyId": 5,
      │   "checkIn": "2025-12-01T15:00:00",
      │   "checkOut": "2025-12-05T11:00:00",
      │   "promotionCode": "SUMMER2025",
      │   "originalAmount": 2000000  ← From /validate
      │ }
      ▼
┌─────────────────────────────────────────────────────┐
│  BACKEND: BookingServiceImp.createBooking()         │
│                                                     │
│  1️⃣ Verify Price                                    │
│     ├─ Calculate: 500k × 4 = 2M                     │
│     ├─ Compare: 2M == originalAmount (2M) ✅        │
│     └─ If mismatch → Reject (price manipulation)    │
│                                                     │
│  2️⃣ Validate & Lock Promotion                       │
│     ├─ Find UserPromotion (code + userId)           │
│     ├─ Check: status = ACTIVE ✅                    │
│     ├─ Check: isLocked = false ✅                   │
│     ├─ Check: not expired ✅                        │
│     └─ LOCK: userPromotion.isLocked = true          │
│                                                     │
│  3️⃣ Calculate Discount                              │
│     ├─ Type: PERCENTAGE                             │
│     ├─ Value: 20%                                   │
│     ├─ Discount: 2M × 20% = 400k                    │
│     └─ Final: 2M - 400k = 1.6M                      │
│                                                     │
│  4️⃣ Save Booking                                    │
│     DB: booking                                     │
│       ├─ id: 789 (new)                              │
│       ├─ user_account_id: 456                       │
│       ├─ property_id: 5                             │
│       ├─ total_price: 1,600,000 ⭐ DISCOUNTED       │
│       ├─ id_status: 3 (PENDING)                     │
│       └─ created_at: now                            │
│                                                     │
│  5️⃣ Create PromotionUsage (Link Booking ↔ Promo)    │
│     DB: promotion_usage                             │
│       ├─ user_promotion_id: 123                     │
│       ├─ booking_id: 789                            │
│       ├─ discount_amount: 400,000                   │
│       └─ used_at: now                               │
│                                                     │
│  6️⃣ Consume UserPromotion                           │
│     DB: user_promotion (UPDATE)                     │
│       ├─ id: 123                                    │
│       ├─ id_status: 2 (INACTIVE) ⭐ CONSUMED        │
│       └─ is_locked: false (unlock)                  │
│                                                     │
│  7️⃣ Increment Global Usage                          │
│     DB: promotion (UPDATE)                          │
│       └─ times_used: 5 → 6                          │
└─────────────────────────────────────────────────────┘
      │
      ▼
   ✅ Booking created with DISCOUNTED price
   ✅ Promotion CONSUMED (cannot use again)


STEP 4: HOST APPROVES (or REJECTS/GUEST CANCELS - PENDING status)
┌────────────┐
│   HOST     │  Reviews booking
└─────┬──────┘
      │ PUT /bookings/789/approve?hostId=101
      │
      ├────[APPROVE]─────────────┬────[REJECT]────────┬────[GUEST CANCELS]────┐
      │                          │                    │                       │
      ▼                          ▼                    ▼                       ▼
┌─────────────────────────┐  ┌───────────────────┐ ┌───────────────────┐ ┌───────────────────┐
│  Booking CONFIRMED      │  │ Booking REJECTED  │ │ Booking CANCELLED │ │ (before host acts)│
│  - confirmed_at: now    │  │ ⚠️ REFUND PROMO   │ │ ⚠️ REFUND PROMO   │ │ ⚠️ REFUND PROMO   │
│  - payment_deadline:    │  │ ✅ UserPromotion  │ │ ✅ UserPromotion  │ │ ✅ UserPromotion  │
│    now + 24h            │  │    → ACTIVE       │ │    → ACTIVE       │ │    → ACTIVE       │
│                         │  │ ✅ times_used--   │ │ ✅ times_used--   │ │ ✅ times_used--   │
│  Promotion NOT refunded │  │ ✅ Delete usage   │ │ ✅ Delete usage   │ │ ✅ Delete usage   │
│  (booking still active) │  │ ✅ Can reuse      │ │ ✅ Can reuse      │ │ ✅ Can reuse      │
└─────────────────────────┘  └───────────────────┘ └───────────────────┘ └───────────────────┘
      │
      │
      ├───────[GUEST CANCELS CONFIRMED BOOKING]────────┐
      │                                                 │
      ▼                                                 ▼
┌────────────┐                                   ┌───────────────────┐
│   GUEST    │  Receives notification            │ Booking CANCELLED │
└─────┬──────┘                                   │ (CONFIRMED → CANCELLED)
      │ "Your booking approved! Pay within 24h"  │                   │
      │                                           │ ⚠️ REFUND PROMO   │
      │                                           │ ✅ UserPromotion  │
      │                                           │    → ACTIVE       │
      │                                           │ ✅ times_used--   │
      │                                           │ ✅ Delete usage   │
      │                                           │ ✅ Can reuse      │
      │                                           │ (Not paid yet!)   │
      │                                           └───────────────────┘
      ▼


STEP 5: PAYMENT (Simplified - No Promotion Logic)
┌────────────┐
│   GUEST    │  Clicks "Pay Now"
└─────┬──────┘
      │ POST /transactions/init
      │ {
      │   "bookingId": 789,
      │   "paymentMethod": "PAYOS"
      │   // ❌ NO promotionCode (already applied)
      │ }
      ▼
┌─────────────────────────────────────────────────────┐
│  BACKEND: TransactionServiceImp.initPayment()      │
│                                                     │
│  1. Fetch booking (id: 789)                         │
│  2. Get amount: booking.totalPrice (1,600,000)      │
│     ⚠️ ALREADY DISCOUNTED!                          │
│  3. Create transaction record                       │
│  4. Call PayOS API                                  │
│  5. Return payment URL                              │
│                                                     │
│  DB: transaction                                    │
│    ├─ id: 9001                                      │
│    ├─ booking_id: 789                               │
│    ├─ amount: 1,600,000 ⭐ Discounted               │
│    ├─ payment_method: PAYOS                         │
│    └─ id_status: 7 (PENDING)                        │
└─────────────────────────────────────────────────────┘
      │
      ▼
┌────────────┐
│   GUEST    │  Redirected to PayOS
└─────┬──────┘
      │
      ├────────[SUCCESS]─────────┬───────[FAILURE]──────────┐
      │                          │                          │
      ▼                          ▼                          ▼
┌─────────────────────────┐  ┌──────────────────────────┐ ┌──────────────────────────┐
│  PayOS Success          │  │  PayOS Failure           │ │  Guest Cancels Payment   │
│  Webhook: code = "00"   │  │  Webhook: code != "00"   │ │  (closes payment window) │
└─────────────────────────┘  └──────────────────────────┘ └──────────────────────────┘
      │                          │                          │
      ▼                          ▼                          ▼
┌─────────────────────────────────────────────────────┐ ┌──────────────────────────────────┐
│  BACKEND: Update Status                             │ │  BACKEND: Transaction FAILED     │
│  DB: transaction (UPDATE)                           │ │  DB: transaction (UPDATE)        │
│    └─ id_status: 8 (SUCCESS)                        │ │    └─ id_status: FAILED          │
│  DB: booking (UPDATE)                               │ │                                  │
│    └─ id_status: 5 (PAID) ⭐                        │ │  Booking remains CONFIRMED       │
│                                                     │ │  Guest has 2 options:            │
│  ⚠️ Promotion NOT refunded (payment completed)      │ │                                  │
│  ⚠️ If guest cancels NOW → NO REFUND ❌            │ │  Option 1: RETRY PAYMENT         │
└─────────────────────────────────────────────────────┘ │  → Same discounted price         │
      │                                                  │  → Promotion still applied       │
      │                                                  │                                  │
      ├─────[GUEST CANCELS PAID BOOKING]────────┐       │  Option 2: CANCEL BOOKING        │
      │                                          │       │  → DELETE /bookings/789/cancel   │
      ▼                                          ▼       │  → ⚠️ REFUND PROMOTION ✅        │
   ✅ BOOKING COMPLETE!                  ┌───────────────┤  → UserPromotion → ACTIVE        │
                                         │ Booking       │  → times_used--                  │
                                         │ CANCELLED     │  → Delete PromotionUsage         │
                                         │ (PAID status) │  → Can reuse promotion! ✅       │
                                         │               └──────────────────────────────────┘
                                         │ ❌ NO REFUND  │
                                         │ (Payment done)│
                                         │               │
                                         │ UserPromotion │
                                         │ stays INACTIVE│
                                         │               │
                                         │ Promotion     │
                                         │ LOST forever  │
                                         └───────────────┘
```

---

## 🔄 PROMOTION STATE TRANSITIONS

```
┌─────────────────────────────────────────────────────────────────┐
│                   UserPromotion Lifecycle                        │
└─────────────────────────────────────────────────────────────────┘

[INITIAL STATE]
     │
     │ User claims promotion
     │ POST /promotions/claim
     ▼
┌──────────────────────┐
│  UserPromotion       │
│  ├─ status: ACTIVE   │ ← Can be used for booking
│  ├─ isLocked: false  │ ← Not in use
│  └─ usages: []       │ ← No bookings yet
└──────────────────────┘
     │
     │ User calls /validate (preview)
     │ ⚠️ NO STATE CHANGE
     │
     │ User creates booking with this promotion
     │ POST /bookings/create
     │
     │ During booking creation:
     │ 1. Lock temporarily
     ├─────────────────────────────┐
     │                              │
     ▼                              │
┌──────────────────────┐           │
│  UserPromotion       │           │
│  ├─ status: ACTIVE   │           │
│  ├─ isLocked: true   │ ← Locked  │ Booking creation
│  └─ usages: []       │           │ transaction in progress
└──────────────────────┘           │
     │                              │
     │ 2. Save booking              │
     │ 3. Create PromotionUsage     │
     │ 4. Mark as INACTIVE & unlock │
     ▼                              │
┌──────────────────────┐           │
│  UserPromotion       │           │
│  ├─ status: INACTIVE │ ← CONSUMED│
│  ├─ isLocked: false  │ ← Unlocked│
│  └─ usages: [       │           │
│       {              │           │
│         bookingId: 789           │
│         discountAmount: 400k     │
│       }              │           │
│     ]                │           │
└──────────────────────┘───────────┘

[FINAL STATE]
Promotion consumed, cannot be used again
```

---

## 💰 PRICE FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────────────┐
│                        Price Calculation                         │
└─────────────────────────────────────────────────────────────────┘

[PROPERTY INFO]
  Property: Luxury Beach Villa
  Price per night: 500,000 VND
  Dates: Dec 1-5 (4 nights)

     │
     ▼
[CALCULATE BASE PRICE]
  500,000 × 4 = 2,000,000 VND
     │
     ├────────────────────┬────────────────────┐
     │                    │                    │
     ▼                    ▼                    ▼
[NO PROMOTION]     [WITH PROMOTION]    [PRICE VERIFICATION]
booking.totalPrice  Promotion: SUMMER2025    FE sends:
= 2,000,000 VND     Type: PERCENTAGE         originalAmount: 2,000,000
                    Value: 20%               
                         │                   BE calculates:
                         ▼                   basePrice: 2,000,000
                    Discount calculation:    
                    2,000,000 × 20%          Compare:
                    = 400,000 VND            2,000,000 == 2,000,000 ✅
                         │                   
                         ▼                   If mismatch → REJECT ❌
                    Final price:
                    2,000,000 - 400,000
                    = 1,600,000 VND
                         │
                         ▼
                    booking.totalPrice
                    = 1,600,000 VND ⭐
                         │
                         ▼
                    [PAYMENT]
                    Amount: 1,600,000 VND
                    (Already discounted)
```

---

## 🗄️ DATABASE RELATIONSHIPS

```
┌─────────────────────────────────────────────────────────────────┐
│                     Entity Relationships                         │
└─────────────────────────────────────────────────────────────────┘

┌──────────────┐
│  Promotion   │
│──────────────│
│ id           │───┐
│ code         │   │
│ name         │   │
│ discount_*   │   │ One Promotion
│ usage_limit  │   │ has many UserPromotions
│ times_used   │   │
│ start_date   │   │
│ end_date     │   │
└──────────────┘   │
                   │
                   │
                   ▼
            ┌──────────────────┐
            │  UserPromotion   │
            │──────────────────│
     ┌──────│ id               │
     │      │ promotion_id     │──┐
     │      │ user_account_id  │  │
     │      │ status           │  │ One UserPromotion
     │      │ isLocked         │  │ has many PromotionUsages
     │      │ assigned_at      │  │
     │      │ expires_at       │  │
     │      └──────────────────┘  │
     │                            │
     │                            │
     │                            ▼
     │                     ┌────────────────────┐
     │                     │  PromotionUsage    │
     │                     │────────────────────│
     │                     │ user_promotion_id  │───┐ (Composite Key)
     │                     │ booking_id         │───┤
     │                     │ discount_amount    │   │
     │                     │ used_at            │   │
     │                     └────────────────────┘   │
     │                            │                 │
     │                            │                 │
     │                            ▼                 │
     │                     ┌──────────────┐         │
     │                     │   Booking    │◄────────┘
     │                     │──────────────│
     │                     │ id           │
     └────────────────────►│ user_id      │
                           │ property_id  │
                           │ total_price  │ ⭐ DISCOUNTED
                           │ status       │
                           │ confirmed_at │
                           │ paid_at      │
                           └──────────────┘
                                  │
                                  │ One Booking
                                  │ has many Transactions
                                  ▼
                           ┌──────────────────┐
                           │   Transaction    │
                           │──────────────────│
                           │ id               │
                           │ booking_id       │
                           │ amount           │ ⭐ = booking.totalPrice
                           │ payment_method   │
                           │ order_id         │
                           │ status           │
                           └──────────────────┘
```

---

## 🔀 BOOKING STATUS FLOW

```
┌─────────────────────────────────────────────────────────────────┐
│                     Booking Status Lifecycle                     │
│                    (With Promotion Refund Logic)                 │
└─────────────────────────────────────────────────────────────────┘

[CREATE BOOKING]
     │ POST /bookings/create { promotionCode }
     ▼
┌────────────────────────────────────────────────────────┐
│  PENDING                                               │
│  - Waiting for host approval                           │
│  - Discount already applied ⭐                         │
│  - booking.totalPrice = DISCOUNTED                     │
│  - UserPromotion.status = INACTIVE ⭐ (consumed)       │
│  - PromotionUsage record created                       │
│  - Promotion.timesUsed++ ⭐                            │
└────────────────────────────────────────────────────────┘
     │
     │
     ├─────[Guest Cancels]────┬─────[Host Action]──────┐
     │                         │                        │
     ▼                         ▼                        ▼
┌──────────────┐        ┌────────────┐         ┌─────────────┐
│  CANCELLED   │        │ CONFIRMED  │         │  REJECTED   │
│ (by guest)   │        │            │         │ (by host)   │
└──────────────┘        └────────────┘         └─────────────┘
     │                         │                       │
     │ 🔄 REFUND PROMO ✅      │ Payment deadline      │ 🔄 REFUND PROMO ✅
     │ - UserPromotion         │ set (+24h)            │ - UserPromotion
     │   → ACTIVE              │                       │   → ACTIVE
     │ - times_used--          │                       │ - times_used--
     │ - Delete usage          │                       │ - Delete usage
     │                         │                       │
     ▼                         │                       ▼
   END                         │                     END
   (Can reuse promo)           │                     (Can reuse promo)
                               │
                               ├─────[Guest Cancels]─────┐
                               │                          │
                               ▼                          ▼
                        ┌────────────┐           ┌──────────────┐
                        │ Guest Pays │           │  CANCELLED   │
                        │            │           │ (CONFIRMED)  │
                        ▼            │           └──────────────┘
                  ┌──────────┐       │                  │
                  │ Payment  │       │                  │ 🔄 REFUND PROMO ✅
                  │ Success? │       │                  │ (Not paid yet)
                  └──────────┘       │                  │ - UserPromotion
                        │            │                  │   → ACTIVE
                        ├──[YES]─────┼──[NO/FAIL]───┐   │ - times_used--
                        │            │              │   │ - Delete usage
                        ▼            ▼              ▼   │
                  ┌──────────┐  ┌──────────┐  ┌─────────────┐
                  │   PAID   │  │CONFIRMED │  │  CANCELLED  │
                  │          │  │ (retry?)  │  │ (after fail)│
                  └──────────┘  └──────────┘  └─────────────┘
                        │            │              │
                        │            │              │ 🔄 REFUND PROMO ✅
                        │            │              │
                        ├───[Guest   │              ▼
                        │   Cancels  │            END
                        │   PAID]────┤            (Can reuse)
                        │            │
                        ▼            ▼
                  ┌──────────┐  ┌──────────┐
                  │CANCELLED │  │ Options: │
                  │ (PAID)   │  │ 1. Retry │
                  └──────────┘  │ 2. Cancel│
                        │       └──────────┘
                        │
                        │ ❌ NO REFUND
                        │ (Payment completed)
                        │ - UserPromotion
                        │   stays INACTIVE
                        │ - Promotion LOST
                        │
                        ▼
                      END
                      (Cannot reuse)
```

---

## ⚠️ ERROR SCENARIOS

```
┌─────────────────────────────────────────────────────────────────┐
│                      Common Error Flows                          │
└─────────────────────────────────────────────────────────────────┘

SCENARIO 1: Price Manipulation
────────────────────────────────
[User]
  │ GET /validate → originalAmount: 2,000,000
  │ 
  │ Modifies request (tries to cheat)
  │ POST /bookings/create
  │   originalAmount: 1,500,000 ❌
  ▼
[Backend]
  │ Calculate: 2,000,000
  │ Compare: 2,000,000 != 1,500,000 ❌
  ▼
[Response]
  400 Bad Request
  "Price mismatch. Expected: 2000000, got: 1500000"


SCENARIO 2: Promotion Expired
──────────────────────────────
[User]
  │ Calls /validate at 23:58 → Success ✅
  │ 
  │ Submits booking at 00:01 (next day)
  │ POST /bookings/create
  ▼
[Backend]
  │ Check promotion.endDate: 2025-10-31 23:59:59
  │ Now: 2025-11-01 00:01:00 ❌
  ▼
[Response]
  400 Bad Request
  "Promotion has expired. End date: 2025-10-31T23:59:59"


SCENARIO 3: Concurrent Booking
───────────────────────────────
[User A]                    [User B]
  │ 14:30:00                  │ 14:30:00
  │ POST /bookings/create     │ Waiting...
  ▼                           │
[Lock UserPromotion]          │
  isLocked = true             │
  ↓                           │
[Save Booking]                │
  ↓                           │
[Consume Promotion]           │
  status = INACTIVE           │
  isLocked = false            │
  ↓                           │
  ✅ Success                   │ 14:30:01
                              │ POST /bookings/create
                              ▼
                         [Find UserPromotion]
                              status = INACTIVE ❌
                              ▼
                         [Response]
                              400 Bad Request
                              "User does not have promotion"
```

---

## 📊 TIMELINE EXAMPLE

```
┌─────────────────────────────────────────────────────────────────┐
│                    Real-World Timeline                           │
└─────────────────────────────────────────────────────────────────┘

Nov 1, 10:00 AM
│ User claims promotion SUMMER2025
│ UserPromotion.status = ACTIVE
│
Nov 4, 2:00 PM
│ User browsing properties
│
Nov 4, 2:25 PM
│ User fills booking form
│ Property: Luxury Beach Villa
│ Dates: Dec 1-5, 2025
│
Nov 4, 2:28 PM
│ User selects SUMMER2025 promotion
│ FE calls GET /promotions/validate
│ Response: originalAmount: 2,000,000, finalAmount: 1,600,000
│ FE shows discount preview
│
Nov 4, 2:30 PM ⭐ CRITICAL MOMENT
│ User clicks "Confirm Booking"
│ FE sends POST /bookings/create
│   { promotionCode: "SUMMER2025", originalAmount: 2000000 }
│ 
│ Backend processing:
│ [2:30:00.100] Verify price ✅
│ [2:30:00.200] Lock UserPromotion (isLocked = true)
│ [2:30:00.300] Calculate discount (400,000)
│ [2:30:00.400] Save Booking (totalPrice: 1,600,000)
│ [2:30:00.500] Create PromotionUsage
│ [2:30:00.600] UserPromotion.status = INACTIVE ⭐
│ [2:30:00.700] Promotion.timesUsed++ 
│ [2:30:00.800] Return response
│ 
│ FE shows: "Booking created! Waiting for host approval."
│
Nov 4, 3:00 PM
│ Host logs in
│ Host sees booking request (Amount: 1,600,000 VND)
│ Host clicks "Approve"
│ Booking.status = CONFIRMED
│ Booking.paymentDeadline = Nov 5, 3:00 PM (+24h)
│
Nov 4, 3:15 PM
│ Guest receives notification
│ Guest clicks "Pay Now"
│ FE sends POST /transactions/init
│   { bookingId: 789, paymentMethod: "PAYOS" }
│ 
│ Backend: Creates payment link for 1,600,000 VND
│ FE redirects to PayOS
│
Nov 4, 3:18 PM
│ Guest completes payment on PayOS
│ PayOS sends webhook
│ Backend updates:
│   Transaction.status = SUCCESS
│   Booking.status = PAID
│
✅ FLOW COMPLETE
```

---

## 🎯 KEY DIFFERENCES: OLD vs NEW

```
┌─────────────────────────────────────────────────────────────────┐
│                    OLD FLOW (Deprecated)                         │
└─────────────────────────────────────────────────────────────────┘

Create Booking
  └─ booking.totalPrice = 2,000,000 (BASE price)
       │
       ▼
Host Approves
  └─ booking still has base price
       │
       ▼
Payment Init
  └─ Pass promotionCode here
       │
       ▼
Backend validates promotion
  └─ Calculate discount
  └─ Create PayOS link for 1,600,000
       │
       ▼
Payment Success
  └─ Consume promotion
  └─ booking.totalPrice stays 2,000,000 ❌
  └─ Actual paid: 1,600,000 ❌
       │
       ▼
Mismatch! booking.totalPrice != actualPaid


┌─────────────────────────────────────────────────────────────────┐
│                    NEW FLOW (Current) ⭐                         │
└─────────────────────────────────────────────────────────────────┘

Create Booking
  └─ Validate promotion ⭐
  └─ Apply discount ⭐
  └─ booking.totalPrice = 1,600,000 (DISCOUNTED) ⭐
  └─ Consume promotion ⭐
       │
       ▼
Host Approves
  └─ booking.totalPrice = 1,600,000 (no change)
       │
       ▼
Payment Init
  └─ NO promotionCode needed ✅
  └─ amount = booking.totalPrice = 1,600,000
       │
       ▼
Payment Success
  └─ booking.totalPrice = actualPaid = 1,600,000 ✅
       │
       ▼
Consistent! booking.totalPrice == actualPaid ✅
```

---

## 🔄 PROMOTION REFUND POLICY

```
┌─────────────────────────────────────────────────────────────────┐
│                   When is Promotion Refunded?                    │
└─────────────────────────────────────────────────────────────────┘

SCENARIO 1: Booking CANCELLED (PENDING/CONFIRMED status)
────────────────────────────────────────────────────────
[User creates booking with promotion]
  Booking.status = PENDING
  Booking.totalPrice = 1,600,000 (discounted)
  UserPromotion.status = INACTIVE (consumed)
  PromotionUsage record created
  Promotion.timesUsed = 6

[User cancels booking BEFORE payment]
  DELETE /bookings/789/cancel

[Backend: BookingServiceImp.cancelBooking()]
  ✅ Set UserPromotion.status = ACTIVE (refund)
  ✅ Set UserPromotion.isLocked = false
  ✅ Decrement Promotion.timesUsed (6 → 5)
  ✅ Delete PromotionUsage record
  ✅ Set Booking.status = CANCELLED

[Result]
  ✅ Promotion REFUNDED - User can use it again


SCENARIO 2: Booking REJECTED by Host
──────────────────────────────────
[Host rejects booking]
  PUT /bookings/789/reject

[Backend: Same logic as cancel]
  ✅ Promotion REFUNDED


SCENARIO 3: Payment FAILURE (Transaction failed)
─────────────────────────────────────────────────
[Payment fails at PayOS]
  Webhook: code != "00"

[Backend: PaymentWebhookServiceImp]
  ✅ Transaction.status = FAILED
  ✅ Booking remains CONFIRMED
  ❌ Promotion NOT refunded

[Guest Options]
  1. Retry payment (promotion already applied to booking)
  2. Cancel booking → Promotion refunded ✅


SCENARIO 4: Booking PAID
────────────────────────
[Payment successful]
  Booking.status = PAID

[User tries to cancel]
  DELETE /bookings/789/cancel

[Backend]
  ⚠️ Warning: "Cancelling PAID booking. No refund."
  ❌ Promotion NOT refunded
  ✅ Booking.status = CANCELLED

[Result]
  ❌ Promotion LOST (payment completed, no refund)


SCENARIO 5: Payment Deadline Expired
─────────────────────────────────────
[Booking confirmed but not paid within 24h]
  Booking.status = CONFIRMED
  Now > Booking.paymentDeadline

[System auto-cancels] (if implemented)
  ✅ Same as SCENARIO 1
  ✅ Promotion REFUNDED
```

---

## 🎯 REFUND SUMMARY TABLE

```
┌─────────────────────────────────────────────────────────────────┐
│              Promotion Refund Decision Table                     │
└─────────────────────────────────────────────────────────────────┘

Booking Status      | Action           | Refund? | Reason
─────────────────────┼──────────────────┼─────────┼────────────────────
PENDING             | Guest cancels    | ✅ YES  | Not paid yet
PENDING             | Host rejects     | ✅ YES  | Not paid yet
CONFIRMED           | Guest cancels    | ✅ YES  | Not paid yet
CONFIRMED           | Payment fails    | ❌ NO*  | Can retry payment
PAID                | Guest cancels    | ❌ NO   | Payment completed
CANCELLED           | N/A              | N/A     | Already cancelled
REJECTED            | N/A              | N/A     | Already rejected

* Guest can cancel booking → then promotion is refunded
```

---

## 💡 REFUND LOGIC DIAGRAM

```
┌─────────────────────────────────────────────────────────────────┐
│              refundPromotionIfUsed() Flow                        │
│           (Called from BookingServiceImp.cancelBooking)          │
└─────────────────────────────────────────────────────────────────┘

[Input: Booking to cancel]
      │
      ▼
[Check: Booking.status]
      │
      ├─ PAID? ────────► ❌ SKIP refund (payment completed)
      │
      ▼
[Find PromotionUsage by bookingId]
      │
      ├─ Not found? ────► ℹ️ No promotion used, nothing to refund
      │
      ▼
[Found PromotionUsage]
      │
      ▼
┌─────────────────────────────────────────┐
│  REFUND PROCESS (3 steps)               │
│                                         │
│  1️⃣ REACTIVATE UserPromotion            │
│     - status: INACTIVE → ACTIVE         │
│     - isLocked: any → false             │
│     - SAVE to database                  │
│                                         │
│  2️⃣ DECREMENT Promotion.timesUsed       │
│     - timesUsed: 6 → 5                  │
│     - SAVE to database                  │
│                                         │
│  3️⃣ DELETE PromotionUsage record        │
│     - Remove link between booking       │
│       and promotion                     │
│                                         │
└─────────────────────────────────────────┘
      │
      ▼
✅ REFUND COMPLETE
User can now use the same promotion again
```

---

## 🔁 COMPLETE LIFECYCLE WITH REFUND

```
┌─────────────────────────────────────────────────────────────────┐
│           Promotion Lifecycle (Happy + Refund Paths)             │
└─────────────────────────────────────────────────────────────────┘

[CLAIM]
  POST /promotions/claim
  → UserPromotion (ACTIVE)
  → Promotion.timesUsed unchanged
      │
      ▼
[CREATE BOOKING]
  POST /bookings/create
  → Booking (PENDING, discounted price)
  → UserPromotion (INACTIVE) ⭐
  → PromotionUsage created
  → Promotion.timesUsed++ ⭐
      │
      ├─────────[HAPPY PATH]─────────┬──────[REFUND PATH]──────┐
      │                              │                         │
      ▼                              ▼                         ▼
[HOST APPROVE]                 [HOST REJECT]            [GUEST CANCEL]
Booking CONFIRMED              Booking REJECTED         Booking CANCELLED
      │                              │                         │
      ▼                              ▼                         ▼
[GUEST PAY]                    🔄 REFUND PROMOTION      🔄 REFUND PROMOTION
Booking PAID                   - UserPromotion ACTIVE   - UserPromotion ACTIVE
      │                        - timesUsed--            - timesUsed--
      ▼                        - Delete usage record    - Delete usage record
✅ COMPLETE                           │                         │
Promotion consumed forever            ▼                         ▼
                                 User can reuse           User can reuse
```

---

## 🎨 FRONTEND UI IMPLICATIONS

```
┌─────────────────────────────────────────────────────────────────┐
│              Cancel Booking Dialog (Smart Warnings)              │
└─────────────────────────────────────────────────────────────────┘

CASE 1: PENDING/CONFIRMED Booking (Before Payment)
────────────────────────────────────────────────────
┌──────────────────────────────────────────────────┐
│  ⚠️ Cancel Booking?                              │
├──────────────────────────────────────────────────┤
│                                                  │
│  Booking: Luxury Beach Villa                     │
│  Status: PENDING (waiting for host)              │
│  Amount: 1,600,000 VND (with 20% discount)       │
│                                                  │
│  ✅ Good News:                                   │
│  Your promotion "SUMMER2025" will be             │
│  REFUNDED and you can use it again.              │
│                                                  │
│  [ Cancel Booking ]  [ Keep Booking ]           │
└──────────────────────────────────────────────────┘


CASE 2: PAID Booking (After Payment)
─────────────────────────────────────
┌──────────────────────────────────────────────────┐
│  ⛔ Cancel Booking?                              │
├──────────────────────────────────────────────────┤
│                                                  │
│  Booking: Luxury Beach Villa                     │
│  Status: PAID                                    │
│  Amount Paid: 1,600,000 VND                      │
│                                                  │
│  ⚠️ WARNING:                                     │
│  Your promotion "SUMMER2025" will NOT be         │
│  refunded (payment completed). You will          │
│  lose this promotion permanently.                │
│                                                  │
│  Are you sure you want to continue?              │
│                                                  │
│  [ Yes, Cancel ]  [ No, Keep Booking ]          │
└──────────────────────────────────────────────────┘


CASE 3: Payment Failure (Two Options)
──────────────────────────────────────
┌──────────────────────────────────────────────────┐
│  💳 Payment Failed                               │
├──────────────────────────────────────────────────┤
│                                                  │
│  Your payment could not be processed.            │
│                                                  │
│  Booking: Luxury Beach Villa                     │
│  Amount: 1,600,000 VND (with discount)           │
│  Promotion: SUMMER2025 (20% off)                 │
│                                                  │
│  What would you like to do?                      │
│                                                  │
│  ┌────────────────────────────────────────────┐ │
│  │  🔄 Try Again                              │ │
│  │  Your discount still applies               │ │
│  │  Amount: 1,600,000 VND                     │ │
│  └────────────────────────────────────────────┘ │
│                                                  │
│  ┌────────────────────────────────────────────┐ │
│  │  ❌ Cancel Booking                         │ │
│  │  Get your promotion back                   │ │
│  │  You can use it for another booking        │ │
│  └────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────┘
```

---

## 🧪 FRONTEND STATE MANAGEMENT

```
┌─────────────────────────────────────────────────────────────────┐
│            Booking Component State (React/Angular)               │
└─────────────────────────────────────────────────────────────────┘

interface BookingState {
  booking: {
    id: number;
    status: BookingStatus;  // PENDING | CONFIRMED | PAID | CANCELLED
    totalPrice: number;
    isPaid: boolean;
  };
  
  promotion: {
    code: string;
    discountAmount: number;
    canRefund: boolean;  // ⭐ Computed based on booking.status
  } | null;
}

// ⭐ Key computed property
const canRefundPromotion = computed(() => {
  if (!state.promotion) return false;
  
  // Refund if booking NOT paid yet
  return state.booking.status !== 'PAID';
});

// Cancel button handler
async function cancelBooking() {
  const message = canRefundPromotion.value
    ? 'Your promotion will be refunded.'
    : '⚠️ WARNING: Promotion will NOT be refunded!';
  
  if (await confirm(message)) {
    await api.delete(`/bookings/${booking.id}/cancel`);
    
    if (canRefundPromotion.value) {
      showSuccess('Booking cancelled. Promotion refunded!');
    } else {
      showWarning('Booking cancelled. Promotion lost.');
    }
  }
}
```

---

## 📱 MOBILE APP FLOW

```
┌─────────────────────────────────────────────────────────────────┐
│                    Mobile Booking Flow (iOS/Android)             │
└─────────────────────────────────────────────────────────────────┘

[Screen 1: Booking Form]
┌─────────────────────────┐
│ ← Back                  │
│                         │
│ Create Booking          │
│ ━━━━━━━━━━━━━━━━━━━━━ │
│                         │
│ Property: Villa         │
│ Dates: Dec 1-5          │
│ Guests: 2 adults        │
│                         │
│ ┌─────────────────────┐ │
│ │ 🎫 Apply Promotion  │ │
│ └─────────────────────┘ │
│                         │
│ Original: 2,000,000 VND │
│ Discount: -400,000 VND  │
│ ━━━━━━━━━━━━━━━━━━━━━ │
│ Total:  1,600,000 VND   │
│                         │
│ [ Confirm Booking ]     │
└─────────────────────────┘


[Screen 2: Booking Details - PENDING]
┌─────────────────────────┐
│ ← Back                  │
│                         │
│ Booking #789            │
│ ━━━━━━━━━━━━━━━━━━━━━ │
│                         │
│ Status: ⏳ PENDING     │
│ Waiting for host...     │
│                         │
│ Villa Name              │
│ Dec 1-5, 2025           │
│                         │
│ Amount: 1,600,000 VND   │
│ (20% discount applied)  │
│                         │
│ ┌─────────────────────┐ │
│ │ ❌ Cancel Booking   │ │
│ │ ✅ Promotion refund │ │
│ └─────────────────────┘ │
└─────────────────────────┘


[Screen 3: Booking Details - PAID]
┌─────────────────────────┐
│ ← Back                  │
│                         │
│ Booking #789            │
│ ━━━━━━━━━━━━━━━━━━━━━ │
│                         │
│ Status: ✅ PAID        │
│ Confirmed!              │
│                         │
│ Villa Name              │
│ Dec 1-5, 2025           │
│                         │
│ Paid: 1,600,000 VND     │
│ (20% discount applied)  │
│                         │
│ ┌─────────────────────┐ │
│ │ ❌ Cancel Booking   │ │
│ │ ⚠️ No refund        │ │
│ └─────────────────────┘ │
└─────────────────────────┘


[Screen 4: Payment Failed]
┌─────────────────────────┐
│      Payment Failed     │
│ ━━━━━━━━━━━━━━━━━━━━━ │
│                         │
│ 😔 Oops!                │
│ Payment unsuccessful    │
│                         │
│ Booking: Villa          │
│ Amount: 1,600,000 VND   │
│                         │
│ ┌─────────────────────┐ │
│ │ 🔄 Retry Payment    │ │
│ │ (discount still on) │ │
│ └─────────────────────┘ │
│                         │
│ ┌─────────────────────┐ │
│ │ Cancel & Get        │ │
│ │ Promotion Back      │ │
│ └─────────────────────┘ │
└─────────────────────────┘
```

---

## 🔔 NOTIFICATION MESSAGES

```
┌─────────────────────────────────────────────────────────────────┐
│               Backend Notification Templates                     │
└─────────────────────────────────────────────────────────────────┘

EVENT: Booking Created (with promotion)
───────────────────────────────────────
To: Guest
Subject: Booking Request Submitted
Message:
  Your booking for {propertyName} has been submitted!
  
  Check-in: {checkIn}
  Check-out: {checkOut}
  
  Original Price: {originalAmount} VND
  Discount (20%): -{discountAmount} VND
  Total: {totalPrice} VND
  
  Status: Waiting for host approval
  
  ℹ️ If cancelled before payment, your promotion will be refunded.


EVENT: Booking Cancelled (before payment, with promotion)
──────────────────────────────────────────────────────────
To: Guest
Subject: Booking Cancelled - Promotion Refunded
Message:
  Your booking for {propertyName} has been cancelled.
  
  ✅ Good news: Your promotion "{promotionCode}" has been
  refunded and is available for use again!
  
  You can apply it to another booking.


EVENT: Booking Cancelled (PAID, with promotion)
────────────────────────────────────────────────
To: Guest
Subject: Booking Cancelled
Message:
  Your booking for {propertyName} has been cancelled.
  
  ⚠️ Please note: Your promotion "{promotionCode}" cannot
  be refunded as payment was already completed.
  
  For refund inquiries, please contact support.


EVENT: Payment Failed
─────────────────────
To: Guest
Subject: Payment Failed - Action Required
Message:
  Payment for booking #{bookingId} could not be processed.
  
  Your booking is still active with the discount applied.
  
  You can:
  1. Retry payment (discount still applies)
  2. Cancel booking and get your promotion back
  
  [Retry Payment] [Cancel Booking]
```

---

**End of Diagrams**

