# 👥 User Promotion Management API Documentation

## Admin - User Promotion Statistics Endpoint

### Get Users with Promotion Statistics

**Endpoint:** `GET /admin/promotions/users`

**Authentication:** Required (ROLE_ADMIN)

**Description:** Get paginated list of users with their promotion statistics, bookings count, and spending information. This endpoint is designed for admin promotion management interface.

**⚠️ Important:** Sorting is handled on frontend for better UX (no page reload needed). Backend returns unsorted data.

**Query Parameters:**
| Parameter | Type | Required | Default | Description |
|-----------|------|----------|---------|-------------|
| page | Integer | No | 0 | Page number (0-indexed) |
| size | Integer | No | 20 | Items per page |

**Request Example:**
```http
GET /admin/promotions/users?page=0&size=20
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Success Response (200 OK):**
```json
{
  "code": 200,
  "message": "Users with promotion statistics retrieved successfully",
  "data": {
    "content": [
      {
        "userId": 5,
        "fullName": "Nguyễn Văn An",
        "email": "nvanan@email.com",
        "promotionsCount": 2,
        "bookingsCount": 12,
        "totalSpent": 48000000.00,
        "status": "ACTIVE",
        "currentPromotions": ["SUMMER2025", "FIRSTBOOKING"]
      },
      {
        "userId": 4,
        "fullName": "Hoàng Văn Em",
        "email": "hvem@email.com",
        "promotionsCount": 3,
        "bookingsCount": 20,
        "totalSpent": 95000000.00,
        "status": "ACTIVE",
        "currentPromotions": ["SUMMER2025", "WEEKEND50", "FIRSTBOOKING"]
      },
      {
        "userId": 3,
        "fullName": "Lê Minh Cường",
        "email": "lmcuong@email.com",
        "promotionsCount": 2,
        "bookingsCount": 15,
        "totalSpent": 67500000.00,
        "status": "ACTIVE",
        "currentPromotions": ["SUMMER2025", "WEEKEND50"]
      },
      {
        "userId": 2,
        "fullName": "Phạm Thu Dung",
        "email": "ptdung@email.com",
        "promotionsCount": 1,
        "bookingsCount": 5,
        "totalSpent": 28000000.00,
        "status": "ACTIVE",
        "currentPromotions": ["SUMMER2025"]
      },
      {
        "userId": 1,
        "fullName": "Trần Thị Bình",
        "email": "ttbinh@email.com",
        "promotionsCount": 1,
        "bookingsCount": 8,
        "totalSpent": 32000000.00,
        "status": "ACTIVE",
        "currentPromotions": ["FIRSTBOOKING"]
      }
    ],
    "pageable": {
      "pageNumber": 0,
      "pageSize": 20,
      "sort": {
        "sorted": true,
        "unsorted": false,
        "empty": false
      },
      "offset": 0,
      "paged": true,
      "unpaged": false
    },
    "totalElements": 5,
    "totalPages": 1,
    "last": true,
    "size": 20,
    "number": 0,
    "sort": {
      "sorted": true,
      "unsorted": false,
      "empty": false
    },
    "numberOfElements": 5,
    "first": true,
    "empty": false
  }
}
```

**Response Fields:**
| Field | Type | Description |
|-------|------|-------------|
| userId | Integer | User's unique identifier |
| fullName | String | User's full name |
| email | String | User's email address |
| promotionsCount | Integer | Total number of promotions assigned to user |
| bookingsCount | Integer | Total number of bookings made by user |
| totalSpent | BigDecimal | Total amount spent by user (from successful transactions) in VND |
| status | String | Current user status (ACTIVE, INACTIVE, etc.) |
| currentPromotions | Array[String] | List of promotion codes currently assigned to user (ACTIVE status only) |

**Error Responses:**

**401 Unauthorized:**
```json
{
  "code": 401,
  "message": "Authentication required",
  "data": null
}
```

**403 Forbidden:**
```json
{
  "code": 403,
  "message": "Access denied. Admin role required.",
  "data": null
}
```

**500 Internal Server Error:**
```json
{
  "code": 500,
  "message": "An error occurred while retrieving user statistics",
  "data": null
}
```

---

## Usage Examples

### Example 1: Get First Page with Default Settings
```bash
curl -X GET "http://localhost:8080/admin/promotions/users" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Example 2: Get Second Page with Custom Size
```bash
curl -X GET "http://localhost:8080/admin/promotions/users?page=1&size=10" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Example 3: Get Large Page Size
```bash
curl -X GET "http://localhost:8080/admin/promotions/users?page=0&size=50" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

## Business Logic

1. **User Filtering:**
   - Only includes users with status ACTIVE or INACTIVE
   - Excludes DELETED users

2. **Promotions Count:**
   - Counts all promotions assigned to user (any status)
   - Includes expired and used promotions

3. **Current Promotions List:**
   - Only includes ACTIVE promotions
   - Shows promotion codes the user can currently use

4. **Bookings Count:**
   - Total number of bookings (all statuses)
   - Includes cancelled and completed bookings

5. **Total Spent:**
   - Sum of all SUCCESS transactions only
   - Excludes PENDING, FAILED, and CANCELLED payments
   - Amount in VND (Vietnamese Dong)

---

## Frontend Integration Example

```typescript
interface UserPromotionManagementDTO {
  userId: number;
  fullName: string;
  email: string;
  promotionsCount: number;
  bookingsCount: number;
  totalSpent: number;
  status: string;
  currentPromotions: string[];
}

interface PageResponse {
  content: UserPromotionManagementDTO[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}

async function getUsersWithPromotionStats(
  page: number = 0,
  size: number = 20
): Promise<PageResponse> {
  const response = await fetch(
    `http://localhost:8080/admin/promotions/users?page=${page}&size=${size}`,
    {
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      }
    }
  );
  
  const result = await response.json();
  return result.data;
}

// Frontend sorting example
function sortUsers(
  users: UserPromotionManagementDTO[], 
  sortBy: 'promotionsCount' | 'bookingsCount' | 'totalSpent',
  direction: 'asc' | 'desc'
): UserPromotionManagementDTO[] {
  return [...users].sort((a, b) => {
    const aVal = a[sortBy];
    const bVal = b[sortBy];
    return direction === 'asc' ? aVal - bVal : bVal - aVal;
  });
}
```

---

## Database Queries

This endpoint performs the following database operations:

1. **Main Query:** Fetch paginated users (ACTIVE/INACTIVE)
2. **For Each User:**
   - Count promotions from `user_promotion` table
   - Count bookings from `booking` table  
   - Sum total amount from `transaction` table (SUCCESS status only)
   - Get promotion codes from `user_promotion` JOIN `promotion` (ACTIVE status only)

**Performance Considerations:**
- Uses native SQL query for transaction sum (faster than JPQL)
- Uses efficient COUNT and SUM aggregations
- Indexed on user_id for fast lookups
- Pagination reduces memory footprint
- No backend sorting = faster response time
- Frontend handles sorting = no API reload needed
- Consider adding caching for frequently accessed pages

---

## Notes

- This endpoint is specifically designed for the admin promotion management dashboard
- Data is fetched in real-time (no caching by default)
- **Backend does NOT sort data** - Frontend handles all sorting for instant UX
- **Uses native SQL query** for transaction sum to ensure correct data from `transaction` table
- Total spent amount is calculated from `payment_status = 'SUCCESS'` transactions only
- Current promotions list shows only usable (ACTIVE) promotions
- Query directly uses `user_id` column from database tables
