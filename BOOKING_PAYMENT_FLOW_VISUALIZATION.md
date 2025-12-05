# 🎯 BOOKING & PAYMENT FLOW - Complete Visualization (NEW FLOW v2.0)

## 📊 Overview
This document visualizes the **COMPLETE** booking and payment flow with **2-STEP PROMOTION SELECTION** in the Airbnb Clone project, including all API calls, button clicks, page navigations, and state changes.

---

## 🔄 COMPLETE FLOW DIAGRAM

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                         BOOKING & PAYMENT FLOW v2.0                          │
│                (Request-to-Book with 2-Step Promotion Selection)             │
└─────────────────────────────────────────────────────────────────────────────┘

Step 1: User Views Property Details
┌─────────────────────────────────────┐
│   DETAIL-PROPERTY COMPONENT         │
│   /detail-property/:id              │
├─────────────────────────────────────┤
│ 1. User selects dates & guests      │
│ 2. Clicks "Book Now" button         │
│                                     │
│ API: GET /properties/{id}           │
│      GET /reviews/property/{id}     │
└──────────────┬──────────────────────┘
               │ [Navigate with params]
               ▼
               router.navigate(['/booking'], {
                 queryParams: {
                   propertyId: 123,
                   checkIn: '2025-11-15',
                   checkOut: '2025-11-20',
                   adults: 2,
                   children: 0,
                   infants: 0
                 }
               })

Step 2: Booking Form - Basic Info Only (NO Promotion Yet!)
┌─────────────────────────────────────────────────────────────────────┐
│   BOOKING COMPONENT                                                  │
│   /booking?propertyId=123&checkIn=...&checkOut=...&adults=2        │
├─────────────────────────────────────────────────────────────────────┤
│ AUTO-LOADED ON INIT:                                                │
│ ✅ Property details from query params                               │
│ ✅ Dates pre-filled (Nov 7-8, 2025)                                │
│ ✅ Guest counts pre-filled (1 adult, 0 children)                   │
│                                                                      │
│ API: GET /properties/{id}           (load property info)            │
│                                                                      │
│ USER ACTIONS:                                                        │
│ ✅ Review/adjust dates (using date picker)                          │
│ ✅ Review/adjust guest counts                                       │
│ ✅ Add special requests/notes (optional)                            │
│                                                                      │
│ ⭐ NO PROMOTION SELECTION HERE!                                     │
│                                                                      │
│ BOOKING INFO SHOWN:                                                 │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ 📋 Booking Process (Request to Book):                      │     │
│ │ 1. Fill in your booking details below                     │     │
│ │ 2. 🎁 Apply promo code (if any) - discount applied        │     │
│ │       immediately!                                         │     │
│ │ 3. Submit booking request (no payment required yet)       │     │
│ │ 4. Wait for host approval - you'll be notified           │     │
│ │ 5. After approval: Pay discounted price within 24 hours  │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ 🎯 NEW BUTTON (replaced "Submit Booking Request"):                 │
│ [🎁 Choose Your Promotion] ← Navigate to promotion page           │
│                                                                      │
│ onClick() → Save booking data to service/state →                   │
│             Navigate to /booking/select-promotion                   │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   │ User clicks "Choose Your Promotion"
                                   ▼

Step 3: Promotion Selection Page (NEW - Separate Page!)
┌─────────────────────────────────────────────────────────────────────┐
│   PROMOTION-SELECTION COMPONENT (NEW!)                               │
│   /booking/select-promotion                                         │
├─────────────────────────────────────────────────────────────────────┤
│ 🎁 Apply Promotion                                                  │
│ Chọn ưu đãi phù hợp với bạn                                        │
│                                                                      │
│ SECTION 1: CLAIM NEW PROMOTION CODE                                │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ 📝 Nhập mã khuyến mãi: *                                   │     │
│ │ [NHẬP MÃ CỦA BẠN...] [Kiểm tra]                           │     │
│ │                                                            │     │
│ │ onClick "Kiểm tra":                                        │     │
│ │ ↓                                                          │     │
│ │ API: POST /promotions/claim                               │     │
│ │      body: { code: "NEWCODE2025" }                        │     │
│ │      headers: Authorization (auto by interceptor)         │     │
│ │                                                            │     │
│ │ RESPONSE SUCCESS: {                                       │     │
│ │   code: 200,                                              │     │
│ │   message: "Promotion claimed successfully",             │     │
│ │   data: {                                                 │     │
│ │     id: 25,                                               │     │
│ │     assignedDate: "2025-11-05T10:30:00",                │     │
│ │     expiresDate: "2025-12-31T23:59:59",                 │     │
│ │     isActive: true,                                       │     │
│ │     promotionName: "New Year 2025",                      │     │
│ │     promotionCode: "NEWCODE2025",                        │     │
│ │     userId: 21,                                           │     │
│ │     userName: "Thành",                                    │     │
│ │     promotionUsages: []                                   │     │
│ │   }                                                       │     │
│ │ }                                                          │     │
│ │                                                            │     │
│ │ ❌ ERROR HANDLING:                                        │     │
│ │ • 400: "You have already claimed this promotion"         │     │
│ │ • 400: "Promotion has expired"                           │     │
│ │ • 400: "Promotion has not started yet"                   │     │
│ │ • 400: "Promotion usage limit reached"                   │     │
│ │ • 404: "Promotion not found or inactive"                 │     │
│ │ • 401: "User not authenticated"                          │     │
│ │                                                            │     │
│ │ ✅ On success: Add to promotion list + auto-select       │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ SECTION 2: SELECT FROM MY PROMOTIONS                               │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ hoặc chọn từ danh sách:                                   │     │
│ │                                                            │     │
│ │ API: GET /promotions/{userId}                             │     │
│ │      params: { page: 0, size: 5, sortBy: 'id',          │     │
│ │               sortDirection: 'DESC' }                     │     │
│ │                                                            │     │
│ │ Filter: Only ACTIVE promotions (active=true, not expired, │     │
│ │         not used)                                          │     │
│ │                                                            │     │
│ │ ┌──────────────────────────────────────────────┐         │     │
│ │ │ 🎁 Chào mừng khách hàng mới                  │ ← Card 1│     │
│ │ │    Giảm 20% cho đơn đặt phòng đầu tiên       │         │     │
│ │ │    WELCOME2025    Giảm 20%   HSD: 31/12/2025│ [Select]│     │
│ │ └──────────────────────────────────────────────┘         │     │
│ │ ┌──────────────────────────────────────────────┐         │     │
│ │ │ % Đặt sớm - Ưu đãi lớn                       │ ← Card 2│     │
│ │ │    Giảm 15% khi đặt trước 30 ngày            │         │     │
│ │ │    EARLYBIRD    Giảm 15%      HSD: 30/11/2025│ [Select]│     │
│ │ └──────────────────────────────────────────────┘         │     │
│ │ ┌──────────────────────────────────────────────┐         │     │
│ │ │ 🏷️ Ở lâu - Giá tốt                          │ ← Card 3│     │
│ │ │    Giảm 500,000đ cho đơn hàng từ 5 đêm trở lên│        │     │
│ │ │    LONGSTAY    Giảm 500,000đ  HSD: 15/12/2025│ [Select]│     │
│ │ └──────────────────────────────────────────────┘         │     │
│ │                                                            │     │
│ │ [< Prev]  Page 1 of 3  [Next >]  ← Pagination (5/page)  │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ USER CLICKS ON A PROMOTION CARD:                                   │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ 1. selectedPromotion = promotion                          │     │
│ │                                                            │     │
│ │ 2. ⭐ VALIDATE PROMOTION (Re-check eligibility):          │     │
│ │                                                            │     │
│ │ 3. API: GET /promotions/validate                          │     │
│ │         params: {                                          │     │
│ │           code: "WELCOME2025",                            │     │
│ │           propertyId: 123,                                │     │
│ │           checkIn: "2025-11-15T14:00:00",                │     │
│ │           checkOut: "2025-11-20T11:00:00"                │     │
│ │         }                                                  │     │
│ │                                                            │     │
│ │ 4. Response (if valid): {                                 │     │
│ │      code: 200,                                           │     │
│ │      message: "Promotion validated",                      │     │
│ │      data: {                                              │     │
│ │        isValid: true,                                     │     │
│ │        originalAmount: 5000000,  // pricePerNight*nights │     │
│ │        discountAmount: 1000000,   // 20% discount        │     │
│ │        finalAmount: 4000000,                             │     │
│ │        promotionCode: "WELCOME2025",                     │     │
│ │        promotionName: "Chào mừng khách hàng mới",       │     │
│ │        errorMessage: null                                 │     │
│ │      }                                                    │     │
│ │    }                                                      │     │
│ │                                                            │     │
│ │ 5. PREVIEW SHOWN (on card highlight or modal):           │     │
│ │    ✅ Original: 5,000,000 VND                             │     │
│ │    ✅ Discount: -1,000,000 VND (20%)                      │     │
│ │    ✅ Final: 4,000,000 VND                                │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ BOTTOM ACTIONS:                                                     │
│ [Bỏ qua và gửi request]  [Áp dụng và gửi request] ← NEW BUTTONS  │
│                                                                      │
│ • "Bỏ qua": Create booking WITHOUT promotion                       │
│ • "Áp dụng": Create booking WITH selected promotion                │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   │ User clicks "Áp dụng và gửi request"
                                   ▼

Step 4: Create Booking with Promotion
┌─────────────────────────────────────────────────────────────────────┐
│   PROMOTION-SELECTION COMPONENT                                      │
│   (Continues from Step 3)                                           │
├─────────────────────────────────────────────────────────────────────┤
│ onSubmitWithPromotion() triggered:                                  │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ 1. Validate user login                                    │     │
│ │                                                            │     │
│ │ 2. Calculate originalAmount:                              │     │
│ │    const nights = checkOut - checkIn (in days)           │     │
│ │    originalAmount = property.pricePerNight * nights      │     │
│ │    Example: 1,000,000 VND * 5 nights = 5,000,000 VND    │     │
│ │                                                            │     │
│ │ 3. Check availability (optional but recommended):        │     │
│ │                                                            │     │
│ │ 4. API: GET /bookings/check-availability                  │     │
│ │         params: {                                          │     │
│ │           propertyId: 123,                                │     │
│ │           checkIn: "2025-11-15T14:00:00",                │     │
│ │           checkOut: "2025-11-20T11:00:00"                │     │
│ │         }                                                  │     │
│ │                                                            │     │
│ │ 5. ⭐ CREATE BOOKING WITH PROMOTION:                      │     │
│ │                                                            │     │
│ │ 6. API: POST /bookings/create                             │     │
│ │         body: {                                            │     │
│ │           userId: 21,                                     │     │
│ │           propertyId: 123,                                │     │
│ │           checkIn: "2025-11-15T14:00:00",                │     │
│ │           checkOut: "2025-11-20T11:00:00",               │     │
│ │           numAdults: 2,                                   │     │
│ │           numChildren: 0,                                 │     │
│ │           num_infant: 0,                                  │     │
│ │           numPet: 0,                                      │     │
│ │           notes: "Early check-in requested",             │     │
│ │           promotionCode: "WELCOME2025", // ⭐ APPLIED!   │     │
│ │           originalAmount: 5000000    // ⭐ pricePerNight*nights│
│ │         }                                                  │     │
│ │                                                            │     │
│ │ 7. 🔧 BACKEND PROCESSING:                                 │     │
│ │    • Validates promotion ownership (user has this promo) │     │
│ │    • Validates originalAmount (matches calculation)       │     │
│ │    • Calculates discount (20% = 1,000,000 VND)           │     │
│ │    • CONSUMES promotion (marks as USED)                   │     │
│ │    • Saves booking with DISCOUNTED totalPrice            │     │
│ │                                                            │     │
│ │ 8. Response: {                                            │     │
│ │      code: 201,                                           │     │
│ │      message: "Booking created successfully",            │     │
│ │      data: {                                              │     │
│ │        booking: {                                         │     │
│ │          id: 456,                                         │     │
│ │          status: "PENDING",        // Waiting approval   │     │
│ │          totalPrice: 4000000,      // ⭐ DISCOUNTED!     │     │
│ │          promotionCode: "WELCOME2025",                   │     │
│ │          discountAmount: 1000000,                        │     │
│ │          originalAmount: 5000000                         │     │
│ │        }                                                  │     │
│ │      }                                                    │     │
│ │    }                                                      │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ ✅ Success message shown                                            │
│ ✅ "Booking created with promotion WELCOME2025!"                   │
│ ✅ "You saved 1,000,000 VND (20% off)"                             │
│ ✅ Navigate to /orders to view booking                             │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   │ Auto-redirect or manual navigation
                                   ▼

Step 5: View My Bookings & Wait for Approval
┌─────────────────────────────────────────────────────────────────────┐
│   MY-BOOKINGS COMPONENT (Order Component)                            │
│   /orders                                                            │
├─────────────────────────────────────────────────────────────────────┤
│ ON INIT:                                                             │
│ API: GET /bookings/user/{userId}    (get all bookings)              │
│                                                                      │
│ BOOKING LIST SHOWN:                                                 │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ Booking #456                              [PENDING]        │     │
│ │ Property: Luxury Villa                                     │     │
│ │ Dates: Nov 15 - Nov 20, 2025 (5 nights)                  │     │
│ │ Total: 4,000,000 VND (Original: 5,000,000 VND)           │     │
│ │ Promotion: WELCOME2025 (-1,000,000 VND / 20%) ✅         │     │
│ │ Status: Waiting for host approval...                      │     │
│ │                                                            │     │
│ │ [Cancel Booking]                                          │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ ⏳ WAITING FOR HOST TO APPROVE...                                   │
└─────────────────────────────────────────────────────────────────────┘

Step 6: Host Approves Booking (Backend)
┌─────────────────────────────────────────────────────────────────────┐
│   HOST DASHBOARD / ADMIN                                             │
│   (Host side - not shown in user flow)                              │
├─────────────────────────────────────────────────────────────────────┤
│ Host reviews booking request                                        │
│                                                                      │
│ API: PUT /bookings/{bookingId}/confirm                              │
│      (Host clicks Approve)                                          │
│                                                                      │
│ 🔧 BACKEND:                                                         │
│ • Changes status: PENDING → CONFIRMED                               │
│ • Sets payment deadline: Now + 24 hours                             │
│ • Sends notification to user                                        │
└─────────────────────────────────────────────────────────────────────┘

Step 7: User Receives Confirmation & Pays
┌─────────────────────────────────────────────────────────────────────┐
│   MY-BOOKINGS COMPONENT                                              │
│   /orders                                                            │
├─────────────────────────────────────────────────────────────────────┤
│ User refreshes or navigates back to /orders                         │
│                                                                      │
│ API: GET /bookings/user/{userId}    (reload bookings)               │
│                                                                      │
│ BOOKING STATUS CHANGED:                                             │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ Booking #456                            [CONFIRMED] ✅      │     │
│ │ Property: Luxury Villa                                     │     │
│ │ Dates: Nov 15 - Nov 20, 2025 (5 nights)                  │     │
│ │ Total: 4,000,000 VND (saved 1,000,000 VND)               │     │
│ │ Promotion: WELCOME2025 ✅                                  │     │
│ │                                                            │     │
│ │ ⏰ Payment Deadline: 23:45:12 remaining                   │     │
│ │                                                            │     │
│ │ [PAY NOW] 💳         [Cancel Booking]                     │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ User clicks "PAY NOW" button                                        │
│                                                                      │
│ handlePayment(456) triggered:                                       │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ 1. Check if payment expired (isPaymentExpired)            │     │
│ │                                                            │     │
│ │ 2. ⭐ NO PROMOTION NEEDED - Already applied at booking!   │     │
│ │                                                            │     │
│ │ 3. API: POST /bookings/init-payment                       │     │
│ │         body: {                                            │     │
│ │           bookingId: 456,                                 │     │
│ │           returnUrl: "http://localhost:4200/payment/success" │
│ │           cancelUrl: "http://localhost:4200/payment/cancel"  │
│ │         }                                                  │     │
│ │                                                            │     │
│ │ 4. 🔧 BACKEND:                                            │     │
│ │    • Gets booking (totalPrice = 4,000,000 - already discounted) │
│ │    • Creates PayOS payment link with 4,000,000 VND        │     │
│ │    • Returns payment URL                                  │     │
│ │                                                            │     │
│ │ 5. Response: {                                            │     │
│ │      code: 200,                                           │     │
│ │      message: "Payment initialized",                      │     │
│ │      data: {                                              │     │
│ │        paymentUrl: "https://pay.payos.vn/web/...",       │     │
│ │        orderCode: "456",                                  │     │
│ │        amount: 4000000,            // Discounted amount   │     │
│ │        promotionApplied: true,                           │     │
│ │        originalAmount: 5000000,                          │     │
│ │        discountAmount: 1000000                           │     │
│ │      }                                                    │     │
│ │    }                                                      │     │
│ │                                                            │     │
│ │ 6. Redirect to PayOS:                                     │     │
│ │    window.location.href = paymentUrl                      │     │
│ └────────────────────────────────────────────────────────────┘     │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   │ [External Redirect]
                                   ▼

Step 8: PayOS Payment Gateway (External)
┌─────────────────────────────────────────────────────────────────────┐
│   PAYOS PAYMENT PAGE                                                 │
│   https://pay.payos.vn/web/...                                      │
├─────────────────────────────────────────────────────────────────────┤
│ User sees payment details:                                          │
│ • Merchant: Airbnb Clone                                            │
│ • Amount: 4,000,000 VND (discounted price)                          │
│ • Order: #456                                                       │
│                                                                      │
│ User can:                                                           │
│ ✅ [Pay with Bank] → Complete payment                               │
│ ❌ [Cancel] → Return to cancel page                                 │
└─────────────────────────────────────────────────────────────────────┘

Step 9A: Payment Success Flow
┌─────────────────────────────────────────────────────────────────────┐
│ User pays successfully                                               │
│                                                                      │
│ PayOS redirects to:                                                 │
│ http://localhost:4200/payment/success?bookingId=456&status=success │
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│   PAYMENT-SUCCESS COMPONENT                                          │
│   /payment/success?bookingId=456&status=success                     │
├─────────────────────────────────────────────────────────────────────┤
│ ON INIT:                                                             │
│ 1. Get bookingId from URL params                                    │
│ 2. Start polling payment status                                     │
│                                                                      │
│ POLLING (every 2 seconds, max 10 attempts):                        │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ API: GET /bookings/{bookingId}/payment-status              │     │
│ │                                                            │     │
│ │ ⏳ Attempt 1/10: Checking... (Backend may not have webhook yet) │
│ │ ⏳ Attempt 2/10: Checking...                               │     │
│ │ ⏳ Attempt 3/10: Checking...                               │     │
│ │ ✅ Attempt 4/10: PAID!                                     │     │
│ │                                                            │     │
│ │ Response: {                                                │     │
│ │   code: 200,                                               │     │
│ │   data: {                                                  │     │
│ │     bookingId: 456,                                       │     │
│ │     bookingStatus: "PAID",        // ✅ Confirmed!        │     │
│ │     amount: 4000000,                                      │     │
│ │     originalAmount: 5000000,                              │     │
│ │     promotionApplied: true,                              │     │
│ │     transactionId: "TXN789",                             │     │
│ │     paidAt: "2025-11-05T15:30:00"                        │     │
│ │   }                                                        │     │
│ │ }                                                          │     │
│ │                                                            │     │
│ │ STOP POLLING - Payment confirmed!                         │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ SUCCESS MESSAGE SHOWN:                                              │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ ✅ PAYMENT SUCCESSFUL!                                     │     │
│ │                                                            │     │
│ │ 🎉 Your booking has been confirmed and paid!              │     │
│ │                                                            │     │
│ │ Order: #456                                               │     │
│ │ Amount Paid: 4,000,000 VND                                │     │
│ │ Original Price: 5,000,000 VND                             │     │
│ │ You Saved: 1,000,000 VND with WELCOME2025! 🎁            │     │
│ │ Transaction ID: TXN789                                    │     │
│ │ Date: Nov 5, 2025 at 3:30 PM                             │     │
│ │                                                            │     │
│ │ [View My Bookings]    [Back to Home]                      │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ User clicks "View My Bookings":                                     │
│ → Navigate to /orders                                               │
└─────────────────────────────────────────────────────────────────────┘

Step 9B: Payment Cancel Flow
┌─────────────────────────────────────────────────────────────────────┐
│ User clicks "Cancel" on PayOS page                                  │
│                                                                      │
│ PayOS redirects to:                                                 │
│ http://localhost:4200/payment/cancel?bookingId=456&status=cancelled│
└──────────────────────────────────┬───────────────────────────────────┘
                                   │
                                   ▼
┌─────────────────────────────────────────────────────────────────────┐
│   PAYMENT-CANCEL COMPONENT                                           │
│   /payment/cancel?bookingId=456&status=cancelled                    │
├─────────────────────────────────────────────────────────────────────┤
│ CANCEL MESSAGE SHOWN:                                               │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ ❌ PAYMENT CANCELLED                                       │     │
│ │                                                            │     │
│ │ You cancelled the payment process.                        │     │
│ │ Booking #456 is still CONFIRMED.                          │     │
│ │                                                            │     │
│ │ ⚠️ Note: Promotion already consumed (used in booking)     │     │
│ │                                                            │     │
│ │ Redirecting to My Bookings in 3 seconds...               │     │
│ │                                                            │     │
│ │ [Go to Bookings Now]    [Back to Home]                    │     │
│ └────────────────────────────────────────────────────────────┘     │
│                                                                      │
│ 🔧 BACKEND (via webhook):                                           │
│ • Booking status remains CONFIRMED                                  │
│ • Promotion stays USED (consumed at booking creation)               │
│ • Payment deadline still counting down                              │
│                                                                      │
│ Auto-redirect after 3 seconds:                                      │
│ → Navigate to /orders                                               │
└─────────────────────────────────────────────────────────────────────┘

Step 10: Final Booking Status
┌─────────────────────────────────────────────────────────────────────┐
│   MY-BOOKINGS COMPONENT                                              │
│   /orders                                                            │
├─────────────────────────────────────────────────────────────────────┤
│ API: GET /bookings/user/{userId}                                    │
│                                                                      │
│ BOOKING NOW SHOWS AS PAID:                                          │
│ ┌────────────────────────────────────────────────────────────┐     │
│ │ Booking #456                                [PAID] ✅       │     │
│ │ Property: Luxury Villa                                     │     │
│ │ Dates: Nov 15 - Nov 20, 2025 (5 nights)                  │     │
│ │ Amount Paid: 4,000,000 VND                                │     │
│ │ Original: 5,000,000 VND                                   │     │
│ │ Saved: 1,000,000 VND with WELCOME2025 🎉                  │     │
│ │ Paid At: Nov 5, 2025 at 3:30 PM                          │     │
│ │ Transaction ID: TXN789                                    │     │
│ │                                                            │     │
│ │ Status: Ready for your stay! 🏠                           │     │
│ │                                                            │     │
│ │ [View Details]    [Contact Host]    [Write Review]        │     │
│ └────────────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────────┘

═══════════════════════════════════════════════════════════════════════
                        🎉 FLOW COMPLETE!
═══════════════════════════════════════════════════════════════════════
```

---

## 📋 API ENDPOINTS SUMMARY

### Used in NEW Booking Flow v2.0:

| Step | API Endpoint | Method | Component | Purpose |
|------|-------------|--------|-----------|---------|
| 1 | `/properties/{id}` | GET | DetailPropertyComponent | Load property details |
| 1 | `/reviews/property/{id}` | GET | DetailPropertyComponent | Load reviews |
| 2 | `/properties/{id}` | GET | BookingComponent | Load property info for booking |
| 3 | **`/promotions/claim`** | **POST** | PromotionSelectionComponent | **⭐ Claim new promotion code** |
| 3 | `/promotions/{userId}` | GET | PromotionSelectionComponent | Load user's promotions (page=0, size=5) |
| 3 | `/promotions/validate` | GET | PromotionSelectionComponent | Validate selected promotion |
| 4 | `/bookings/check-availability` | GET | PromotionSelectionComponent | Check date availability |
| 4 | **`/bookings/create`** | **POST** | PromotionSelectionComponent | **⭐ Create booking + apply promotion** |
| 5 | `/bookings/user/{userId}` | GET | MyBookingsComponent | Get all bookings |
| 6 | `/bookings/{id}/confirm` | PUT | Host Dashboard | Host approves booking |
| 7 | **`/bookings/init-payment`** | **POST** | MyBookingsComponent | **⭐ Initialize PayOS payment** |
| 9 | `/bookings/{id}/payment-status` | GET | PaymentSuccessComponent | Check payment status (polling) |

---

## 🎯 KEY POINTS (NEW FLOW v2.0)

### ⭐ 2-Step Promotion Flow:
1. **Step 1: Booking Form** - Only basic info (dates, guests, notes)
2. **Step 2: Promotion Selection Page** - Claim/Select promotion + Create booking
3. **Promotion applied during BOOKING CREATION** (not during payment!)
4. Backend validates & consumes promotion immediately
5. Booking saved with **discounted totalPrice**
6. Payment uses the **already-discounted price**

### 🆕 What's NEW in v2.0:
- ✅ **Separate promotion page** with better UX
- ✅ **Claim new promotions** via `/promotions/claim` API
- ✅ **Pagination** for promotion list (5 per page)
- ✅ **Re-validation** before applying promotion
- ✅ **originalAmount** calculated as `pricePerNight * numberOfNights`
- ✅ Better error handling for claim API
- ✅ Option to skip promotion ("Bỏ qua và gửi request")

### � Price Calculation Formula:
```typescript
// Frontend calculates:
const nights = Math.ceil((checkOut - checkIn) / (1000 * 60 * 60 * 24));
const originalAmount = property.pricePerNight * nights;

// Example:
// Property: 1,000,000 VND/night
// Stay: Nov 15-20 (5 nights)
// originalAmount = 1,000,000 * 5 = 5,000,000 VND
```

### �🔄 State Transitions:
```
BOOKING STATUS:
└─ (Create with promo) → PENDING
   └─ (Host Approve) → CONFIRMED
      └─ (User Pay) → PAID
         └─ (Stay Complete) → COMPLETED

PROMOTION STATUS:
└─ ACTIVE (available, not used)
   └─ (User claims) → ACTIVE (added to user's list)
   └─ (Applied in booking) → USED/INACTIVE (consumed)
   └─ (Booking cancelled before payment) → ACTIVE (unlocked)
```

### 🔴 Important Notes:
- **Promotion consumed at BOOKING CREATION**, not payment!
- If user cancels payment, promotion stays USED
- If host rejects booking, promotion gets UNLOCKED (reverted to ACTIVE)
- `originalAmount` must match backend calculation (validation check)
- Re-validation required to ensure promotion still valid

### ⏰ Countdown Timer:
- Starts when booking status changes to **CONFIRMED**
- User has **24 hours** to complete payment
- Timer visible in `/orders` page
- If expired: Booking auto-cancelled, promotion unlocked

### 🔄 Polling Mechanism:
- Used in `payment-success` component
- Polls every **2 seconds**
- Max **10 attempts** (20 seconds total)
- Checks if PayOS webhook updated booking status
- Prevents race condition between user return and webhook

---

## 📱 ROUTE MAPPINGS (UPDATED)

```typescript
// app-routing.module.ts

/                           → HomeComponent
/detail-property/:id        → DetailPropertyComponent
/booking                    → BookingComponent (Step 1: Basic info)
/booking/select-promotion   → PromotionSelectionComponent (Step 2: NEW!)
/orders                     → MyBookingsComponent (alias for bookings)
/my-bookings                → MyBookingsComponent
/payment/success            → PaymentSuccessComponent
/payment/cancel             → PaymentCancelComponent
/my-promotions              → MyPromotionsComponent
/profile                    → UserProfileComponent
```

---

## 🔐 AUTH REQUIREMENTS

| Page | Auth Required | Guard |
|------|---------------|-------|
| Detail Property | ❌ No | - |
| Booking (Step 1) | ✅ Yes | AuthGuard |
| Promotion Selection (Step 2) | ✅ Yes | AuthGuard |
| My Bookings | ✅ Yes | AuthGuard |
| Payment Success | ✅ Yes | AuthGuard |
| Payment Cancel | ✅ Yes | AuthGuard |
| My Promotions | ✅ Yes | AuthGuard |

---

## 🎨 UI COMPONENTS INVOLVED

### 1. Booking Component (Step 1):
- Date Range Picker (check-in/out)
- Guest Counter (adults/children/infants/pets)
- Special Requests textarea
- **"Choose Your Promotion" Button** (NEW!)
- Price Summary (base price only, no discount yet)

### 2. Promotion Selection Component (Step 2 - NEW!):
- **Claim Section:**
  - Input field for promotion code
  - "Kiểm tra" button
  - Error messages display
- **List Section:**
  - Promotion cards (5 per page)
  - Pagination controls
  - Select button on each card
- **Preview Section:**
  - Original amount
  - Discount amount
  - Final amount
- **Action Buttons:**
  - "Bỏ qua và gửi request" (skip promotion)
  - "Áp dụng và gửi request" (apply & create booking)

### 3. My Bookings Component:
- Booking Cards (grid layout)
- Status Badges (PENDING/CONFIRMED/PAID/etc)
- Countdown Timer (for CONFIRMED bookings)
- "Pay Now" Button (for CONFIRMED)
- "Cancel Booking" Button
- Promotion info display

### 4. Payment Success Component:
- Loading Spinner (while polling)
- Success Message (when PAID)
- Payment Details Card
- Promotion Savings Highlight
- "View My Bookings" Button

### 5. Payment Cancel Component:
- Cancel Message
- Auto-redirect Countdown
- "Go to Bookings" Button

---

## 🔧 SERVICES USED

| Service | Purpose |
|---------|---------|
| `BookingService` | Create booking, init payment, get bookings, check availability |
| `PromotionService` | **Claim promotion**, get promotions, validate promotions |
| `PropertyService` | Get property details (for price calculation) |
| `PaymentService` | Check payment status (polling) |
| `TokenService` | Get user ID, manage JWT |
| `UserService` | Get user info |
| `SimpleModalService` | Show success/error alerts |

---

## 🎯 CRITICAL SUCCESS PATHS

### ✅ Happy Path (With Promotion):
```
View Property → Fill Booking Info → Choose Promotion → 
Claim/Select Promo → Validate → Create Booking → Wait Approval → 
Pay (discounted) → Success → Booking Confirmed & Paid
```

### ✅ Happy Path (Without Promotion):
```
View Property → Fill Booking Info → Choose Promotion (Skip) → 
Create Booking (no promo) → Wait Approval → Pay (full price) → 
Success → Booking Confirmed & Paid
```

### ⚠️ Alternative Paths:
```
1. Claim fails → Show error → Try again or select from list
2. Validation fails → Show error → Select different promotion
3. Payment cancelled → Return to orders, try again (promo already used)
4. Payment expired → Booking auto-cancelled (promo unlocked)
5. Booking rejected by host → Promotion unlocked (if was used)
```

---

## 📊 Data Flow Summary

```
┌─────────────────────────────────────────────────────────────────┐
│               PROMOTION APPLICATION (v2.0 - NEW)                 │
└─────────────────────────────────────────────────────────────────┘

OLD FLOW (v1.0):
User → Fills Booking Form (with promo dropdown) → 
Selects Promo → Creates Booking → Promo Consumed

NEW FLOW (v2.0 - CURRENT):
User → Fills Booking Form (basic info only) → 
Clicks "Choose Promotion" → Separate Promotion Page → 
Claims New OR Selects Existing → Validates → 
Creates Booking WITH Promo → Promo Consumed

🎯 Benefits: 
• Better UX - dedicated promotion page
• Can claim new promotions during booking
• Clearer step-by-step process
• Better error handling
• Pagination for large promotion lists
• Re-validation before applying
• Option to skip promotion easily
```

---

## 🚨 ERROR HANDLING

### `/promotions/claim` API Errors:
| Status | Error Message | User Action |
|--------|--------------|-------------|
| 400 | "You have already claimed this promotion" | Select from list instead |
| 400 | "Promotion has expired" | Try different code |
| 400 | "Promotion has not started yet" | Try different code |
| 400 | "Promotion usage limit reached" | Try different code |
| 404 | "Promotion not found or inactive" | Check code spelling |
| 401 | "User not authenticated" | Redirect to login |

### `/promotions/validate` API Errors:
| Status | Error Message | User Action |
|--------|--------------|-------------|
| 400 | "Promotion not valid for this property" | Select different promo |
| 400 | "Minimum booking amount not met" | Book longer stay |
| 400 | "Promotion expired" | Select different promo |
| 404 | "Promotion not found" | Try again |

### `/bookings/create` API Errors:
| Status | Error Message | User Action |
|--------|--------------|-------------|
| 400 | "originalAmount mismatch" | Recalculate or refresh |
| 400 | "Promotion already used" | Select different promo |
| 400 | "Property not available" | Change dates |
| 404 | "Property not found" | Go back |

---

**Generated:** 2025-11-05  
**Version:** 2.0 (NEW FLOW - 2-Step Promotion)  
**Status:** ✅ Ready for Implementation  
**Changes:** Added separate promotion selection page with claim/select/validate flow
