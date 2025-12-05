# API Documentation: Get User Promotions

## Endpoint
```
GET /promotions/{userId}
```

## Description
Lấy danh sách tất cả promotions của một user cụ thể với phân trang và sắp xếp.

## Authentication
- **Required**: Yes
- **Type**: Bearer Token

---

## REQUEST

### Path Parameters
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| `userId` | `int` | ✅ Yes | ID của user cần lấy danh sách promotions |

### Query Parameters (Optional)
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| `page` | `Integer` | ❌ No | `0` | Số trang (bắt đầu từ 0) |
| `size` | `Integer` | ❌ No | `9` | Số lượng items per page |
| `sortBy` | `String` | ❌ No | `"id"` | Field dùng để sort (ví dụ: `id`, `createdAt`, `status`) |
| `sortDirection` | `String` | ❌ No | `"DESC"` | Hướng sort: `ASC` hoặc `DESC` |

### Request Examples

#### Example 1: Basic request (dùng default values)
```http
GET /promotions/123
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### Example 2: With pagination
```http
GET /promotions/123?page=0&size=10
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### Example 3: With sorting by createdAt
```http
GET /promotions/123?page=0&size=10&sortBy=createdAt&sortDirection=ASC
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### Example 4: Full parameters
```http
GET /promotions/123?page=1&size=20&sortBy=status&sortDirection=DESC
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

#### cURL Example
```bash
curl -X GET "http://localhost:8080/promotions/123?page=0&size=10" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

#### JavaScript/Fetch Example
```javascript
const userId = 123;
const response = await fetch(`http://localhost:8080/promotions/${userId}?page=0&size=10`, {
  method: 'GET',
  headers: {
    'Authorization': 'Bearer YOUR_TOKEN_HERE',
    'Content-Type': 'application/json'
  }
});
const data = await response.json();
console.log(data);
```

---

## RESPONSE

### Success Response (200 OK)

```json
{
  "code": 200,
  "message": "Promotions retrieved successfully",
  "data": {
    "content": [
      {
        "id": 1,
        "userId": 123,
        "promotionId": 5,
        "promotionCode": "SUMMER2024",
        "promotionName": "Summer Sale 2024",
        "discountPercentage": 20.0,
        "maxDiscountAmount": 100.0,
        "minBookingAmount": 500.0,
        "description": "Get 20% off on summer bookings",
        "status": "AVAILABLE",
        "claimedAt": "2024-06-01T10:30:00",
        "usedAt": null,
        "expiredAt": "2024-08-31T23:59:59",
        "bookingId": null
      },
      {
        "id": 2,
        "userId": 123,
        "promotionId": 8,
        "promotionCode": "WELCOME10",
        "promotionName": "Welcome Discount",
        "discountPercentage": 10.0,
        "maxDiscountAmount": 50.0,
        "minBookingAmount": 200.0,
        "description": "Welcome bonus for new users",
        "status": "USED",
        "claimedAt": "2024-05-15T14:20:00",
        "usedAt": "2024-05-20T09:15:00",
        "expiredAt": "2024-12-31T23:59:59",
        "bookingId": 456
      },
      {
        "id": 3,
        "userId": 123,
        "promotionId": 12,
        "promotionCode": "FLASH50",
        "promotionName": "Flash Sale",
        "discountPercentage": 50.0,
        "maxDiscountAmount": 200.0,
        "minBookingAmount": 1000.0,
        "description": "Limited time 50% off",
        "status": "EXPIRED",
        "claimedAt": "2024-04-01T08:00:00",
        "usedAt": null,
        "expiredAt": "2024-04-30T23:59:59",
        "bookingId": null
      }
    ],
    "pageNumber": 0,
    "pageSize": 9,
    "totalElements": 3,
    "totalPages": 1,
    "last": true
  }
}
```

### Response Structure

#### BaseResponse
| Field | Type | Description |
|-------|------|-------------|
| `code` | `int` | HTTP status code (200) |
| `message` | `String` | Message mô tả kết quả |
| `data` | `PageResponse<UserPromotionDTO>` | Object chứa dữ liệu pagination |

#### PageResponse
| Field | Type | Description |
|-------|------|-------------|
| `content` | `List<UserPromotionDTO>` | Danh sách promotions của user |
| `pageNumber` | `int` | Số trang hiện tại (bắt đầu từ 0) |
| `pageSize` | `int` | Số items per page |
| `totalElements` | `long` | Tổng số items trong database |
| `totalPages` | `int` | Tổng số trang |
| `last` | `boolean` | `true` nếu là trang cuối cùng |

#### UserPromotionDTO
| Field | Type | Description | Example |
|-------|------|-------------|---------|
| `id` | `Integer` | ID của user_promotion | `1` |
| `userId` | `Integer` | ID của user | `123` |
| `promotionId` | `Integer` | ID của promotion | `5` |
| `promotionCode` | `String` | Mã promotion | `"SUMMER2024"` |
| `promotionName` | `String` | Tên promotion | `"Summer Sale 2024"` |
| `discountPercentage` | `Double` | % giảm giá | `20.0` |
| `maxDiscountAmount` | `Double` | Số tiền giảm tối đa | `100.0` |
| `minBookingAmount` | `Double` | Giá trị booking tối thiểu để áp dụng | `500.0` |
| `description` | `String` | Mô tả chi tiết promotion | `"Get 20% off..."` |
| `status` | `String` | Trạng thái: `AVAILABLE`, `USED`, `EXPIRED` | `"AVAILABLE"` |
| `claimedAt` | `LocalDateTime` | Thời điểm user claim promotion | `"2024-06-01T10:30:00"` |
| `usedAt` | `LocalDateTime` | Thời điểm sử dụng (null nếu chưa dùng) | `null` hoặc `"2024-05-20T09:15:00"` |
| `expiredAt` | `LocalDateTime` | Thời điểm hết hạn | `"2024-08-31T23:59:59"` |
| `bookingId` | `Integer` | ID của booking đã dùng promotion (null nếu chưa dùng) | `null` hoặc `456` |

### Promotion Status Values
| Status | Description |
|--------|-------------|
| `AVAILABLE` | Promotion có thể sử dụng, chưa hết hạn |
| `USED` | Promotion đã được sử dụng cho một booking |
| `EXPIRED` | Promotion đã hết hạn |

---

## ERROR RESPONSES

### 401 Unauthorized
**Khi**: Token không hợp lệ hoặc không có token
```json
{
  "code": 401,
  "message": "Unauthorized",
  "data": null
}
```

### 403 Forbidden
**Khi**: User không có quyền xem promotions của user khác
```json
{
  "code": 403,
  "message": "Access denied",
  "data": null
}
```

### 404 Not Found
**Khi**: User không tồn tại
```json
{
  "code": 404,
  "message": "User not found with id: 123",
  "data": null
}
```

### Empty Result (200 OK)
**Khi**: User không có promotion nào
```json
{
  "code": 200,
  "message": "Promotions retrieved successfully",
  "data": {
    "content": [],
    "pageNumber": 0,
    "pageSize": 9,
    "totalElements": 0,
    "totalPages": 0,
    "last": true
  }
}
```

---

## USE CASES

### 1. Frontend hiển thị danh sách promotions của user

#### React Example
```javascript
import { useState, useEffect } from 'react';

function UserPromotions({ userId }) {
  const [promotions, setPromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);

  useEffect(() => {
    fetchPromotions();
  }, [userId, page]);

  const fetchPromotions = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(
        `http://localhost:8080/promotions/${userId}?page=${page}&size=10`,
        {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        }
      );
      const data = await response.json();
      
      if (data.code === 200) {
        setPromotions(data.data.content);
        setTotalPages(data.data.totalPages);
      }
    } catch (error) {
      console.error('Error fetching promotions:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      {loading ? (
        <p>Loading...</p>
      ) : (
        <>
          {promotions.map(promo => (
            <div key={promo.id} className="promotion-card">
              <h3>{promo.promotionName}</h3>
              <p>{promo.description}</p>
              <p>Code: {promo.promotionCode}</p>
              <p>Discount: {promo.discountPercentage}%</p>
              <p>Status: {promo.status}</p>
            </div>
          ))}
          
          {/* Pagination */}
          <button 
            onClick={() => setPage(p => Math.max(0, p - 1))}
            disabled={page === 0}
          >
            Previous
          </button>
          <span>Page {page + 1} of {totalPages}</span>
          <button 
            onClick={() => setPage(p => p + 1)}
            disabled={page >= totalPages - 1}
          >
            Next
          </button>
        </>
      )}
    </div>
  );
}
```

### 2. Filter promotions theo status (Client-side)

```javascript
const availablePromotions = promotions.filter(p => p.status === 'AVAILABLE');
const usedPromotions = promotions.filter(p => p.status === 'USED');
const expiredPromotions = promotions.filter(p => p.status === 'EXPIRED');

console.log('Available:', availablePromotions.length);
console.log('Used:', usedPromotions.length);
console.log('Expired:', expiredPromotions.length);
```

### 3. Sort promotions by expiry date

```javascript
// Request với sort by expiredAt
const response = await fetch(
  `/promotions/${userId}?page=0&size=10&sortBy=expiredAt&sortDirection=ASC`
);
```

### 4. Get all available promotions cho booking

```javascript
async function getAvailablePromotionsForBooking(userId, bookingAmount) {
  const response = await fetch(`/promotions/${userId}?size=100`, {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const data = await response.json();
  
  // Filter: chỉ lấy AVAILABLE và đủ điều kiện min booking amount
  const eligible = data.data.content.filter(promo => 
    promo.status === 'AVAILABLE' && 
    bookingAmount >= promo.minBookingAmount
  );
  
  return eligible;
}
```

---

## BUSINESS RULES

1. **Pagination Defaults:**
   - Nếu không truyền `page`: mặc định `page = 0`
   - Nếu không truyền `size`: mặc định `size = 9`
   - Nếu không truyền `sortBy`: mặc định sort theo `id`
   - Nếu không truyền `sortDirection`: mặc định `DESC`

2. **Sorting:**
   - Có thể sort theo bất kỳ field nào của `UserPromotionDTO`
   - Phổ biến: `id`, `claimedAt`, `expiredAt`, `status`

3. **Security:**
   - Cần authentication (Bearer token)
   - User chỉ có thể xem promotions của chính mình (thường được validate trong service layer)

4. **Status Logic:**
   - `AVAILABLE`: Promotion chưa dùng và chưa hết hạn
   - `USED`: Promotion đã được áp dụng cho một booking
   - `EXPIRED`: Promotion đã quá `expiredAt`

---

## NOTES FOR FRONTEND DEVELOPERS

1. **Always check `totalPages` before implementing pagination**
   - Nếu `totalPages = 0`: không có data
   - Nếu `last = true`: đang ở trang cuối

2. **Display promotions based on status:**
   - `AVAILABLE`: Show "Use Now" button
   - `USED`: Show "Used on booking #X"
   - `EXPIRED`: Show "Expired" badge (disabled)

3. **Calculate actual discount amount:**
   ```javascript
   function calculateDiscount(promotion, bookingAmount) {
     const discountAmount = bookingAmount * (promotion.discountPercentage / 100);
     return Math.min(discountAmount, promotion.maxDiscountAmount);
   }
   ```

4. **Validate before using promotion:**
   ```javascript
   function canUsePromotion(promotion, bookingAmount) {
     return promotion.status === 'AVAILABLE' && 
            bookingAmount >= promotion.minBookingAmount &&
            new Date(promotion.expiredAt) > new Date();
   }
   ```

---

## TESTING

### Test Case 1: Get first page with default settings
```bash
curl -X GET "http://localhost:8080/promotions/1" \
  -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected**: Returns page 0, size 9, sorted by id DESC

### Test Case 2: Get specific page
```bash
curl -X GET "http://localhost:8080/promotions/1?page=2&size=5" \
  -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected**: Returns page 2 with 5 items

### Test Case 3: Sort by expiredAt ascending
```bash
curl -X GET "http://localhost:8080/promotions/1?sortBy=expiredAt&sortDirection=ASC" \
  -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected**: Promotions sorted by expiry date (soonest first)

### Test Case 4: User not found
```bash
curl -X GET "http://localhost:8080/promotions/99999" \
  -H "Authorization: Bearer YOUR_TOKEN"
```
**Expected**: 404 error

---

## RELATED ENDPOINTS

- `GET /promotions/count/{userId}` - Đếm số lượng promotions của user
- `POST /promotions/claim` - User claim một promotion mới
- `GET /promotions/available` - Lấy danh sách promotions public có thể claim

---

**Last Updated**: November 5, 2025  
**API Version**: 1.0  
**Base URL**: `http://localhost:8080`

