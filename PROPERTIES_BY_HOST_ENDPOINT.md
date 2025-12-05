# 📖 ENDPOINT LẤY PROPERTIES CỦA HOST

**Endpoint:** `GET /properties/host/{hostId}`

**Mô tả:** Lấy tất cả properties của một host cụ thể (có phân trang)

---

## 🎯 REQUEST

### 1. Lấy tất cả properties của host (default)

```http
GET /properties/host/10
Authorization: Bearer {token}
```

**Default params:**
- `page`: 0
- `size`: 9
- `sortBy`: id
- `sortDirection`: DESC

---

### 2. Với pagination và sorting

```http
GET /properties/host/10?page=0&size=5&sortBy=propertyName&sortDirection=ASC
Authorization: Bearer {token}
```

**Query params:**
- `page` (optional): Page number, default = 0
- `size` (optional): Page size, default = 9
- `sortBy` (optional): Field to sort by, default = "id"
  - Có thể sort: `id`, `propertyName`, `pricePerNight`, `createdAt`, etc.
- `sortDirection` (optional): ASC hoặc DESC, default = "DESC"

---

## ✅ RESPONSE MẪU (200 OK)

### Host có 12 properties:

```json
{
  "code": 200,
  "message": "Get properties by host successfully",
  "data": {
    "content": [
      {
        "id": 45,
        "propertyName": "Luxury Villa Da Lat",
        "propertyType": "Villa",
        "description": "Beautiful villa with mountain view, private pool, and modern amenities",
        "address": "123 Tran Hung Dao Street",
        "wardCommune": "Ward 1",
        "district": "Da Lat City",
        "cityProvince": "Lam Dong",
        "pricePerNight": 2000000,
        "cleaningFee": 200000,
        "maxGuests": 8,
        "numBedrooms": 4,
        "numBeds": 5,
        "numBathrooms": 3,
        "propertyAmenities": [
          {
            "id": 1,
            "name": "WiFi"
          },
          {
            "id": 2,
            "name": "Pool"
          },
          {
            "id": 5,
            "name": "Kitchen"
          },
          {
            "id": 8,
            "name": "Parking"
          }
        ],
        "propertyImages": [
          {
            "id": 101,
            "imageUrl": "https://example.com/images/villa-1.jpg",
            "isPrimary": true
          },
          {
            "id": 102,
            "imageUrl": "https://example.com/images/villa-2.jpg",
            "isPrimary": false
          },
          {
            "id": 103,
            "imageUrl": "https://example.com/images/villa-3.jpg",
            "isPrimary": false
          }
        ],
        "averageRating": 4.8,
        "totalReviews": 24,
        "hostId": 10,
        "hostName": "Nguyen Van A",
        "isAvailable": true,
        "createdAt": "2024-01-15T10:30:00",
        "updatedAt": "2025-11-05T14:20:00"
      },
      {
        "id": 52,
        "propertyName": "Beach House Nha Trang",
        "propertyType": "House",
        "description": "Cozy beach house with ocean view, perfect for family vacation",
        "address": "456 Tran Phu Boulevard",
        "wardCommune": "Loc Tho",
        "district": "Nha Trang City",
        "cityProvince": "Khanh Hoa",
        "pricePerNight": 1500000,
        "cleaningFee": 150000,
        "maxGuests": 6,
        "numBedrooms": 3,
        "numBeds": 4,
        "numBathrooms": 2,
        "propertyAmenities": [
          {
            "id": 1,
            "name": "WiFi"
          },
          {
            "id": 3,
            "name": "Air Conditioning"
          },
          {
            "id": 5,
            "name": "Kitchen"
          },
          {
            "id": 10,
            "name": "Beach Access"
          }
        ],
        "propertyImages": [
          {
            "id": 201,
            "imageUrl": "https://example.com/images/beach-1.jpg",
            "isPrimary": true
          },
          {
            "id": 202,
            "imageUrl": "https://example.com/images/beach-2.jpg",
            "isPrimary": false
          }
        ],
        "averageRating": 4.6,
        "totalReviews": 18,
        "hostId": 10,
        "hostName": "Nguyen Van A",
        "isAvailable": true,
        "createdAt": "2024-03-20T09:15:00",
        "updatedAt": "2025-10-28T11:45:00"
      },
      {
        "id": 67,
        "propertyName": "City Center Apartment HCMC",
        "propertyType": "Apartment",
        "description": "Modern apartment in the heart of Ho Chi Minh City, walking distance to attractions",
        "address": "789 Nguyen Hue Street",
        "wardCommune": "Ben Nghe Ward",
        "district": "District 1",
        "cityProvince": "Ho Chi Minh City",
        "pricePerNight": 800000,
        "cleaningFee": 100000,
        "maxGuests": 2,
        "numBedrooms": 1,
        "numBeds": 1,
        "numBathrooms": 1,
        "propertyAmenities": [
          {
            "id": 1,
            "name": "WiFi"
          },
          {
            "id": 3,
            "name": "Air Conditioning"
          },
          {
            "id": 7,
            "name": "TV"
          },
          {
            "id": 15,
            "name": "Elevator"
          }
        ],
        "propertyImages": [
          {
            "id": 301,
            "imageUrl": "https://example.com/images/apt-1.jpg",
            "isPrimary": true
          }
        ],
        "averageRating": 4.9,
        "totalReviews": 45,
        "hostId": 10,
        "hostName": "Nguyen Van A",
        "isAvailable": false,
        "createdAt": "2024-02-10T14:00:00",
        "updatedAt": "2025-11-06T16:30:00"
      },
      {
        "id": 78,
        "propertyName": "Mountain Resort Sapa",
        "propertyType": "Resort",
        "description": "Peaceful mountain resort with stunning valley views and local culture experience",
        "address": "321 Fansipan Road",
        "wardCommune": "Sa Pa Town",
        "district": "Sa Pa",
        "cityProvince": "Lao Cai",
        "pricePerNight": 1200000,
        "cleaningFee": 180000,
        "maxGuests": 10,
        "numBedrooms": 5,
        "numBeds": 6,
        "numBathrooms": 4,
        "propertyAmenities": [
          {
            "id": 1,
            "name": "WiFi"
          },
          {
            "id": 4,
            "name": "Heating"
          },
          {
            "id": 5,
            "name": "Kitchen"
          },
          {
            "id": 12,
            "name": "Garden"
          },
          {
            "id": 20,
            "name": "Mountain View"
          }
        ],
        "propertyImages": [
          {
            "id": 401,
            "imageUrl": "https://example.com/images/sapa-1.jpg",
            "isPrimary": true
          },
          {
            "id": 402,
            "imageUrl": "https://example.com/images/sapa-2.jpg",
            "isPrimary": false
          },
          {
            "id": 403,
            "imageUrl": "https://example.com/images/sapa-3.jpg",
            "isPrimary": false
          },
          {
            "id": 404,
            "imageUrl": "https://example.com/images/sapa-4.jpg",
            "isPrimary": false
          }
        ],
        "averageRating": 4.7,
        "totalReviews": 32,
        "hostId": 10,
        "hostName": "Nguyen Van A",
        "isAvailable": true,
        "createdAt": "2024-05-08T11:20:00",
        "updatedAt": "2025-11-01T09:10:00"
      },
      {
        "id": 89,
        "propertyName": "Riverside Homestay Hoi An",
        "propertyType": "Homestay",
        "description": "Traditional homestay by the river, authentic Vietnamese experience",
        "address": "555 Bach Dang Street",
        "wardCommune": "Cam Pho Ward",
        "district": "Hoi An City",
        "cityProvince": "Quang Nam",
        "pricePerNight": 600000,
        "cleaningFee": 80000,
        "maxGuests": 4,
        "numBedrooms": 2,
        "numBeds": 2,
        "numBathrooms": 1,
        "propertyAmenities": [
          {
            "id": 1,
            "name": "WiFi"
          },
          {
            "id": 3,
            "name": "Air Conditioning"
          },
          {
            "id": 5,
            "name": "Kitchen"
          },
          {
            "id": 18,
            "name": "River View"
          }
        ],
        "propertyImages": [
          {
            "id": 501,
            "imageUrl": "https://example.com/images/hoian-1.jpg",
            "isPrimary": true
          },
          {
            "id": 502,
            "imageUrl": "https://example.com/images/hoian-2.jpg",
            "isPrimary": false
          }
        ],
        "averageRating": 4.5,
        "totalReviews": 15,
        "hostId": 10,
        "hostName": "Nguyen Van A",
        "isAvailable": true,
        "createdAt": "2024-04-12T08:30:00",
        "updatedAt": "2025-10-22T13:40:00"
      }
    ],
    "pageNumber": 0,
    "pageSize": 5,
    "totalElements": 12,
    "totalPages": 3,
    "last": false
  }
}
```

---

## 📊 RESPONSE STRUCTURE

### Pagination info:
- `pageNumber`: Current page (0-based)
- `pageSize`: Items per page
- `totalElements`: Total properties của host này
- `totalPages`: Total pages
- `last`: true nếu là page cuối

### Property fields:
- `id`: Property ID
- `propertyName`: Tên property
- `propertyType`: Loại (Villa, House, Apartment, Resort, Homestay, etc.)
- `description`: Mô tả
- `address`, `wardCommune`, `district`, `cityProvince`: Địa chỉ đầy đủ
- `pricePerNight`: Giá mỗi đêm
- `cleaningFee`: Phí vệ sinh
- `maxGuests`: Số khách tối đa
- `numBedrooms`, `numBeds`, `numBathrooms`: Số phòng
- `propertyAmenities`: Danh sách tiện nghi
- `propertyImages`: Danh sách hình ảnh
- `averageRating`: Điểm rating trung bình
- `totalReviews`: Tổng số reviews
- `hostId`, `hostName`: Thông tin host
- `isAvailable`: Property có available không
- `createdAt`, `updatedAt`: Timestamp

---

## 🎯 USE CASES

### 1. Host xem danh sách properties của mình

```http
GET /properties/host/10
Authorization: Bearer {host_token}
```

**Frontend display:**
- Grid/List view của tất cả properties
- Mỗi card hiển thị: hình ảnh, tên, giá, rating, status

---

### 2. Admin xem properties của một host

```http
GET /properties/host/10
Authorization: Bearer {admin_token}
```

**Admin có thể:**
- Xem tất cả properties của bất kỳ host nào
- Monitor performance
- Moderate content

---

### 3. Pagination - Next page

```http
GET /properties/host/10?page=1&size=5
```

**Get page 2 (items 6-10)**

---

### 4. Sort by price (ascending)

```http
GET /properties/host/10?sortBy=pricePerNight&sortDirection=ASC
```

**Properties sorted từ rẻ → đắt**

---

### 5. Sort by rating (descending)

```http
GET /properties/host/10?sortBy=averageRating&sortDirection=DESC
```

**Properties sorted từ rating cao → thấp**

---

### 6. Show all (large page size)

```http
GET /properties/host/10?size=100
```

**Lấy tối đa 100 properties trong 1 page**

---

## 🎨 FRONTEND EXAMPLES

### React/Vue/Angular:

```jsx
// Fetch host properties
async function fetchHostProperties(hostId, page = 0, size = 9) {
  try {
    const response = await fetch(
      `/properties/host/${hostId}?page=${page}&size=${size}&sortBy=createdAt&sortDirection=DESC`,
      {
        headers: {
          'Authorization': `Bearer ${getToken()}`
        }
      }
    );
    
    const result = await response.json();
    
    if (result.code === 200) {
      const properties = result.data.content;
      const totalPages = result.data.totalPages;
      const totalProperties = result.data.totalElements;
      
      console.log(`Found ${totalProperties} properties, showing page ${page + 1} of ${totalPages}`);
      
      return {
        properties,
        totalPages,
        totalProperties,
        currentPage: page
      };
    }
  } catch (error) {
    console.error('Error fetching properties:', error);
  }
}

// Usage
const data = await fetchHostProperties(10, 0, 5);
```

### Display property card:

```jsx
function PropertyCard({ property }) {
  return (
    <div className="property-card">
      <img 
        src={property.propertyImages.find(img => img.isPrimary)?.imageUrl} 
        alt={property.propertyName} 
      />
      <h3>{property.propertyName}</h3>
      <p className="location">{property.district}, {property.cityProvince}</p>
      <p className="price">₫{property.pricePerNight.toLocaleString()} / night</p>
      <div className="rating">
        ⭐ {property.averageRating} ({property.totalReviews} reviews)
      </div>
      <div className={`status ${property.isAvailable ? 'available' : 'unavailable'}`}>
        {property.isAvailable ? '✅ Available' : '❌ Unavailable'}
      </div>
    </div>
  );
}
```

---

## 🔑 SORT OPTIONS

| sortBy | Description | Example |
|--------|-------------|---------|
| `id` | Property ID | Default |
| `propertyName` | Tên property | A-Z hoặc Z-A |
| `pricePerNight` | Giá mỗi đêm | Rẻ → đắt hoặc ngược lại |
| `averageRating` | Rating trung bình | Cao → thấp hoặc ngược lại |
| `totalReviews` | Số reviews | Nhiều → ít hoặc ngược lại |
| `createdAt` | Ngày tạo | Mới → cũ hoặc ngược lại |
| `maxGuests` | Số khách tối đa | Ít → nhiều hoặc ngược lại |

---

## ❌ ERROR RESPONSES

### Host không tồn tại:

```json
{
  "code": 404,
  "message": "Host not found with id: 999",
  "data": null
}
```

### Không có properties:

```json
{
  "code": 200,
  "message": "Get properties by host successfully",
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

### Invalid page:

```json
{
  "code": 200,
  "message": "Get properties by host successfully",
  "data": {
    "content": [],
    "pageNumber": 10,
    "pageSize": 5,
    "totalElements": 12,
    "totalPages": 3,
    "last": true
  }
}
```

**→ Page 10 vượt quá totalPages (3) → trả empty content**

---

## ✅ SUMMARY

**Endpoint:** `GET /properties/host/{hostId}`

**Features:**
- ✅ Pagination
- ✅ Sorting (multiple fields)
- ✅ Full property details
- ✅ Images và amenities
- ✅ Rating và reviews count
- ✅ Availability status

**Use for:**
- Host dashboard (xem properties của mình)
- Admin panel (xem properties của bất kỳ host nào)
- Property management page

**Query params:**
- `page` (optional, default: 0)
- `size` (optional, default: 9)
- `sortBy` (optional, default: "id")
- `sortDirection` (optional, default: "DESC")

