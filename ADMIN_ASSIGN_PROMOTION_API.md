# 🎫 Admin Assign Promotion API Documentation

## Overview

Admin có thể assign promotion cho user với đầy đủ validations để đảm bảo tính toàn vẹn dữ liệu.

---

## Assign Promotion to User

### Endpoint: POST /admin/promotions/assign

**Authentication:** Required (ROLE_ADMIN)

**Description:** Assign một promotion code cho user. API sẽ kiểm tra:
- User chưa có promotion này
- User không bị DELETED
- Promotion đang ACTIVE
- Promotion chưa hết hạn

**Request Body:**
```json
{
  "userId": 5,
  "promotionCode": "SUMMER2025"
}
```

**Request Fields:**
| Field | Type | Required | Validation | Description |
|-------|------|----------|------------|-------------|
| userId | Integer | Yes | @NotNull, @Positive | User's unique identifier |
| promotionCode | String | Yes | @NotBlank, 3-50 chars | Promotion code to assign |

**Success Response (201 Created):**
```json
{
  "code": 201,
  "message": "Promotion assigned to user successfully",
  "data": {
    "userPromotionId": 45,
    "userId": 5,
    "userFullName": "Nguyễn Văn An",
    "userEmail": "nvanan@email.com",
    "promotionId": 3,
    "promotionCode": "SUMMER2025",
    "promotionName": "Summer Sale 2025",
    "assignedAt": "2025-12-05T14:30:00",
    "expiresAt": "2025-12-31T23:59:59",
    "status": "ACTIVE"
  }
}
```

**Response Fields:**
| Field | Type | Description |
|-------|------|-------------|
| userPromotionId | Integer | ID of the user_promotion record |
| userId | Integer | User's ID |
| userFullName | String | User's full name |
| userEmail | String | User's email |
| promotionId | Integer | Promotion's ID |
| promotionCode | String | Promotion code |
| promotionName | String | Promotion name |
| assignedAt | DateTime | When promotion was assigned |
| expiresAt | DateTime | When promotion expires (null if no expiration) |
| status | String | Status (ACTIVE) |

---

### Error Responses

**400 Bad Request - User Already Has Promotion:**
```json
{
  "code": 400,
  "message": "User already has this promotion code assigned: SUMMER2025",
  "data": null
}
```

**400 Bad Request - User Not Found:**
```json
{
  "code": 400,
  "message": "User not found with ID: 5",
  "data": null
}
```

**400 Bad Request - Promotion Not Found:**
```json
{
  "code": 400,
  "message": "Promotion not found with code: SUMMER2025",
  "data": null
}
```

**400 Bad Request - Deleted User:**
```json
{
  "code": 400,
  "message": "Cannot assign promotion to deleted user",
  "data": null
}
```

**400 Bad Request - Inactive Promotion:**
```json
{
  "code": 400,
  "message": "Cannot assign inactive promotion. Promotion status: EXPIRED",
  "data": null
}
```

**400 Bad Request - Expired Promotion:**
```json
{
  "code": 400,
  "message": "Cannot assign expired promotion. End date: 2025-11-30T23:59:59",
  "data": null
}
```

**400 Bad Request - Validation Error:**
```json
{
  "code": 400,
  "message": "User ID is required",
  "data": null
}
```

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
  "message": "An error occurred while assigning promotion: ...",
  "data": null
}
```

---

## Remove Promotion from User

### Endpoint: DELETE /admin/promotions/remove

**Authentication:** Required (ROLE_ADMIN)

**Description:** Remove một promotion từ user. Chỉ có thể remove nếu promotion chưa được sử dụng.

**Query Parameters:**
| Parameter | Type | Required | Description |
|-----------|------|----------|-------------|
| userId | Integer | Yes | User's unique identifier |
| promotionCode | String | Yes | Promotion code to remove |

**Request Example:**
```http
DELETE /admin/promotions/remove?userId=5&promotionCode=SUMMER2025
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Success Response (200 OK):**
```json
{
  "code": 200,
  "message": "Promotion removed from user successfully",
  "data": null
}
```

---

### Error Responses

**400 Bad Request - User Doesn't Have Promotion:**
```json
{
  "code": 400,
  "message": "User does not have this promotion assigned. UserId: 5, PromotionCode: SUMMER2025",
  "data": null
}
```

**400 Bad Request - Promotion Already Used:**
```json
{
  "code": 400,
  "message": "Cannot remove promotion that has already been used by the user",
  "data": null
}
```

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

---

## Business Logic & Validations

### Assign Promotion Flow:

```
1. Check if user already has promotion
   ├─ Yes → Return error 400
   └─ No → Continue

2. Validate user exists
   ├─ Not found → Return error 400
   └─ Exists → Continue

3. Check user status
   ├─ DELETED → Return error 400
   └─ ACTIVE/INACTIVE → Continue

4. Validate promotion exists
   ├─ Not found → Return error 400
   └─ Exists → Continue

5. Check promotion status
   ├─ Not ACTIVE → Return error 400
   └─ ACTIVE → Continue

6. Check promotion expiration
   ├─ Expired → Return error 400
   └─ Valid → Continue

7. Create UserPromotion record
   ├─ Set assignedAt = now
   ├─ Set expiresAt based on remainingDays or endDate
   ├─ Set status = ACTIVE
   ├─ Set isLocked = false
   └─ Save to database

8. Return success response with details
```

### Remove Promotion Flow:

```
1. Find UserPromotion by userId and promotionCode
   ├─ Not found → Return error 400
   └─ Found → Continue

2. Check if promotion has been used
   ├─ Has usage records → Return error 400
   └─ No usage → Continue

3. Delete UserPromotion record

4. Return success response
```

---

## Usage Examples

### Example 1: Assign Promotion (Success)
```bash
curl -X POST "http://localhost:8080/admin/promotions/assign" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 5,
    "promotionCode": "SUMMER2025"
  }'
```

**Response:**
```json
{
  "code": 201,
  "message": "Promotion assigned to user successfully",
  "data": {
    "userPromotionId": 45,
    "userId": 5,
    "userFullName": "Nguyễn Văn An",
    "userEmail": "nvanan@email.com",
    "promotionId": 3,
    "promotionCode": "SUMMER2025",
    "promotionName": "Summer Sale 2025",
    "assignedAt": "2025-12-05T14:30:00",
    "expiresAt": "2025-12-31T23:59:59",
    "status": "ACTIVE"
  }
}
```

### Example 2: Assign Duplicate (Error)
```bash
curl -X POST "http://localhost:8080/admin/promotions/assign" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": 5,
    "promotionCode": "SUMMER2025"
  }'
```

**Response:**
```json
{
  "code": 400,
  "message": "User already has this promotion code assigned: SUMMER2025",
  "data": null
}
```

### Example 3: Remove Promotion (Success)
```bash
curl -X DELETE "http://localhost:8080/admin/promotions/remove?userId=5&promotionCode=SUMMER2025" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

**Response:**
```json
{
  "code": 200,
  "message": "Promotion removed from user successfully",
  "data": null
}
```

### Example 4: Assign Multiple Promotions to One User
```bash
# Assign SUMMER2025
curl -X POST "http://localhost:8080/admin/promotions/assign" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId": 5, "promotionCode": "SUMMER2025"}'

# Assign FIRSTBOOKING
curl -X POST "http://localhost:8080/admin/promotions/assign" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId": 5, "promotionCode": "FIRSTBOOKING"}'

# Assign WEEKEND50
curl -X POST "http://localhost:8080/admin/promotions/assign" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"userId": 5, "promotionCode": "WEEKEND50"}'
```

---

## Frontend Integration Example

```typescript
interface AssignPromotionRequest {
  userId: number;
  promotionCode: string;
}

interface AssignPromotionResponse {
  userPromotionId: number;
  userId: number;
  userFullName: string;
  userEmail: string;
  promotionId: number;
  promotionCode: string;
  promotionName: string;
  assignedAt: string;
  expiresAt: string | null;
  status: string;
}

// Assign promotion to user
async function assignPromotionToUser(
  request: AssignPromotionRequest
): Promise<AssignPromotionResponse> {
  const response = await fetch(
    'http://localhost:8080/admin/promotions/assign',
    {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${adminToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(request)
    }
  );
  
  const result = await response.json();
  
  if (result.code !== 201) {
    throw new Error(result.message);
  }
  
  return result.data;
}

// Remove promotion from user
async function removePromotionFromUser(
  userId: number,
  promotionCode: string
): Promise<void> {
  const response = await fetch(
    `http://localhost:8080/admin/promotions/remove?userId=${userId}&promotionCode=${encodeURIComponent(promotionCode)}`,
    {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${adminToken}`
      }
    }
  );
  
  const result = await response.json();
  
  if (result.code !== 200) {
    throw new Error(result.message);
  }
}

// Usage example with React component
function AssignPromotionForm() {
  const [userId, setUserId] = useState<number>();
  const [promotionCode, setPromotionCode] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<AssignPromotionResponse | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const result = await assignPromotionToUser({
        userId: userId!,
        promotionCode
      });
      
      setSuccess(result);
      alert(`Promotion ${result.promotionCode} assigned to ${result.userFullName}`);
      
      // Refresh user list
      refreshUserList();
    } catch (err: any) {
      setError(err.message);
      alert(`Error: ${err.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="number"
        placeholder="User ID"
        value={userId || ''}
        onChange={(e) => setUserId(parseInt(e.target.value))}
        required
      />
      <input
        type="text"
        placeholder="Promotion Code"
        value={promotionCode}
        onChange={(e) => setPromotionCode(e.target.value)}
        required
      />
      <button type="submit" disabled={loading}>
        {loading ? 'Assigning...' : 'Assign Promotion'}
      </button>
      
      {error && <div className="error">{error}</div>}
      {success && (
        <div className="success">
          Assigned {success.promotionCode} to {success.userFullName}
        </div>
      )}
    </form>
  );
}
```

---

## Database Operations

### Assign Promotion:
1. **Check duplicate:** `SELECT COUNT(*) FROM user_promotion WHERE user_account_id=? AND promotion_id=(SELECT id FROM promotion WHERE code=?)`
2. **Get user:** `SELECT * FROM user_account WHERE id=?`
3. **Get promotion:** `SELECT * FROM promotion WHERE code=?`
4. **Get status:** `SELECT * FROM status WHERE name='ACTIVE'`
5. **Insert:** `INSERT INTO user_promotion (user_account_id, promotion_id, assigned_at, expires_at, status_id, is_locked, created_at, updated_at)`

### Remove Promotion:
1. **Find user_promotion:** `SELECT * FROM user_promotion WHERE user_account_id=? AND promotion_id=(SELECT id FROM promotion WHERE code=?)`
2. **Check usage:** `SELECT COUNT(*) FROM promotion_usage WHERE user_promotion_id=?`
3. **Delete:** `DELETE FROM user_promotion WHERE id=?`

---

## Testing Checklist

### Assign Promotion Tests:
- [x] ✅ Assign new promotion successfully
- [x] ❌ Fail when user already has promotion
- [x] ❌ Fail when user not found
- [x] ❌ Fail when promotion not found
- [x] ❌ Fail when user is DELETED
- [x] ❌ Fail when promotion is INACTIVE
- [x] ❌ Fail when promotion is expired
- [x] ❌ Fail with invalid userId (null, negative)
- [x] ❌ Fail with invalid promotionCode (blank, too long)
- [x] ❌ Fail without authentication
- [x] ❌ Fail without admin role
- [x] ✅ Set correct expiresAt based on remainingDays
- [x] ✅ Set correct expiresAt based on endDate

### Remove Promotion Tests:
- [x] ✅ Remove unused promotion successfully
- [x] ❌ Fail when user doesn't have promotion
- [x] ❌ Fail when promotion already used
- [x] ❌ Fail without authentication
- [x] ❌ Fail without admin role

---

## Notes

⚠️ **Important Validations:**
- Cannot assign same promotion twice to one user
- Cannot assign expired or inactive promotions
- Cannot assign to deleted users
- Cannot remove promotions that have been used

✅ **Transaction Support:**
- All operations use @Transactional
- Ensures data consistency
- Rollback on errors

🔒 **Security:**
- Admin role required for all operations
- Input validation with @Valid
- Proper error messages without exposing sensitive data

📊 **Performance:**
- Single query to check duplicates
- Optimized with proper indexes on user_promotion table
- No N+1 query problems
