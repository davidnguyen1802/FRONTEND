# 🅰️ Angular Guide: User Bookings API - Đơn giản & Dễ hiểu

## 📌 API Endpoint
```
GET /bookings/user/{userId}
```

**Chức năng:** Lấy danh sách booking của user, có thể lọc theo status.  
**Sort:** Tự động sort theo ngày tạo (mới nhất → cũ nhất) ✅

---

## 🎯 Parameters

| Tên | Bắt buộc? | Mặc định | Giải thích |
|-----|-----------|----------|------------|
| `userId` | ✅ Bắt buộc | - | ID của user (trong URL) |
| `status` | ❌ Không | null | Lọc theo status (có thể gửi nhiều) |
| `page` | ❌ Không | 0 | Trang thứ mấy (bắt đầu từ 0) |
| `size` | ❌ Không | 9 | Số booking mỗi trang |

---

## 📋 Các Status Hợp Lệ

| Status | Ý nghĩa |
|--------|---------|
| `PENDING` | Đang chờ host duyệt |
| `CONFIRMED` | Host đã duyệt, chờ thanh toán |
| `PAID` | Đã thanh toán |
| `COMPLETED` | Đã hoàn thành ✅ |
| `CANCELLED` | Guest đã hủy |
| `REJECTED` | Host đã từ chối |

---

## 🛠️ Hướng Dẫn Code Angular

### **Bước 1: Tạo Model (booking.model.ts)**

```typescript
// src/app/models/booking.model.ts

export interface Booking {
  id: number;
  userId: number;
  propertyId: number;
  propertyName: string;
  checkIn: string;          // ISO datetime
  checkOut: string;         // ISO datetime
  numAdults: number;
  numChildren: number;
  num_infant: number;
  numPet: number;
  totalPrice: number;
  status: string;           // PENDING, CONFIRMED, PAID, COMPLETED, etc.
  notes?: string;
  createdAt: string;        // Đã sort theo field này (DESC)
  updatedAt: string;
}

export interface BookingResponse {
  code: number;
  message: string;
  data: {
    content: Booking[];         // Danh sách bookings
    currentPage: number;        // Trang hiện tại (0, 1, 2...)
    pageSize: number;           // Số items mỗi trang
    totalElements: number;      // Tổng số bookings
    totalPages: number;         // Tổng số trang
    first: boolean;             // Có phải trang đầu?
    last: boolean;              // Có phải trang cuối?
    empty: boolean;             // Có rỗng không?
  };
}
```

**Giải thích:**
- `Booking`: Thông tin 1 booking
- `BookingResponse`: Cấu trúc response từ API (bao gồm data + pagination)

---

### **Bước 2: Tạo Service (booking.service.ts)**

```typescript
// src/app/services/booking.service.ts

import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { BookingResponse } from '../models/booking.model';

@Injectable({
  providedIn: 'root'
})
export class BookingService {
  private apiUrl = 'http://localhost:8080/bookings'; // Thay URL thực tế của bạn

  constructor(private http: HttpClient) {}

  /**
   * Lấy danh sách booking của user
   * 
   * @param userId - ID của user
   * @param statusList - Danh sách status cần filter (optional)
   * @param page - Số trang (bắt đầu từ 0)
   * @param size - Số items mỗi trang
   * @returns Observable<BookingResponse>
   */
  getUserBookings(
    userId: number,
    statusList?: string[],
    page: number = 0,
    size: number = 9
  ): Observable<BookingResponse> {
    // Bước 1: Tạo HttpParams (query string)
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    // Bước 2: Thêm status filter (nếu có)
    if (statusList && statusList.length > 0) {
      statusList.forEach(status => {
        params = params.append('status', status);
      });
    }

    // Bước 3: Gọi API
    return this.http.get<BookingResponse>(
      `${this.apiUrl}/user/${userId}`,
      { params }
    );
  }
}
```

**Giải thích:**
1. `HttpParams`: Dùng để build query string (VD: `?page=0&size=10&status=COMPLETED`)
2. `params.append('status', status)`: Thêm nhiều status vào URL
3. Kết quả URL: `/bookings/user/123?page=0&size=9&status=COMPLETED&status=PAID`

---

### **Bước 3: Tạo Component (user-bookings.component.ts)**

```typescript
// src/app/components/user-bookings/user-bookings.component.ts

import { Component, OnInit } from '@angular/core';
import { BookingService } from '../../services/booking.service';
import { Booking } from '../../models/booking.model';

@Component({
  selector: 'app-user-bookings',
  templateUrl: './user-bookings.component.html',
  styleUrls: ['./user-bookings.component.css']
})
export class UserBookingsComponent implements OnInit {
  // Dữ liệu hiển thị
  bookings: Booking[] = [];
  loading: boolean = false;
  error: string | null = null;

  // Pagination
  currentPage: number = 0;
  pageSize: number = 10;
  totalPages: number = 0;
  totalElements: number = 0;

  // Filter
  selectedStatuses: string[] = [];
  userId: number = 123; // TODO: Lấy từ AuthService

  constructor(private bookingService: BookingService) {}

  ngOnInit(): void {
    this.loadBookings();
  }

  /**
   * Load bookings từ API
   */
  loadBookings(): void {
    this.loading = true;
    this.error = null;

    this.bookingService.getUserBookings(
      this.userId,
      this.selectedStatuses.length > 0 ? this.selectedStatuses : undefined,
      this.currentPage,
      this.pageSize
    ).subscribe({
      next: (response) => {
        // Success: Lấy dữ liệu từ response
        this.bookings = response.data.content;
        this.currentPage = response.data.currentPage;
        this.totalPages = response.data.totalPages;
        this.totalElements = response.data.totalElements;
        this.loading = false;
      },
      error: (err) => {
        // Error: Hiển thị lỗi
        console.error('Error loading bookings:', err);
        this.error = 'Không thể tải danh sách booking. Vui lòng thử lại.';
        this.loading = false;
      }
    });
  }

  /**
   * Filter theo status
   * @param statuses - Danh sách status cần filter
   */
  filterByStatus(statuses: string[]): void {
    this.selectedStatuses = statuses;
    this.currentPage = 0; // Reset về trang đầu
    this.loadBookings();
  }

  /**
   * Chuyển trang
   * @param page - Số trang mới
   */
  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadBookings();
    }
  }

  /**
   * Trang trước
   */
  previousPage(): void {
    if (this.currentPage > 0) {
      this.goToPage(this.currentPage - 1);
    }
  }

  /**
   * Trang sau
   */
  nextPage(): void {
    if (this.currentPage < this.totalPages - 1) {
      this.goToPage(this.currentPage + 1);
    }
  }
}
```

**Giải thích:**
- `loadBookings()`: Gọi API và cập nhật dữ liệu
- `filterByStatus()`: Lọc theo status và reset về trang 1
- `goToPage()`, `previousPage()`, `nextPage()`: Điều khiển phân trang

---

### **Bước 4: Tạo Template (user-bookings.component.html)**

```html
<!-- src/app/components/user-bookings/user-bookings.component.html -->

<div class="booking-container">
  <h2>Danh sách Booking của tôi</h2>

  <!-- Filter Buttons -->
  <div class="filter-section">
    <h3>Lọc theo trạng thái:</h3>
    <button (click)="filterByStatus([])">
      Tất cả
    </button>
    <button (click)="filterByStatus(['PENDING'])">
      Chờ duyệt
    </button>
    <button (click)="filterByStatus(['CONFIRMED', 'PAID'])">
      Đang hoạt động
    </button>
    <button (click)="filterByStatus(['COMPLETED'])">
      Đã hoàn thành ✅
    </button>
    <button (click)="filterByStatus(['CANCELLED', 'REJECTED'])">
      Đã hủy
    </button>
  </div>

  <!-- Loading -->
  <div *ngIf="loading" class="loading">
    Đang tải...
  </div>

  <!-- Error -->
  <div *ngIf="error" class="error">
    {{ error }}
  </div>

  <!-- Bookings List -->
  <div *ngIf="!loading && !error" class="bookings-list">
    <!-- Empty State -->
    <div *ngIf="bookings.length === 0" class="empty-state">
      Không có booking nào
    </div>

    <!-- Booking Cards -->
    <div *ngFor="let booking of bookings" class="booking-card">
      <h4>{{ booking.propertyName }}</h4>
      <p><strong>Check-in:</strong> {{ booking.checkIn | date:'dd/MM/yyyy HH:mm' }}</p>
      <p><strong>Check-out:</strong> {{ booking.checkOut | date:'dd/MM/yyyy HH:mm' }}</p>
      <p><strong>Số người:</strong> {{ booking.numAdults }} người lớn, {{ booking.numChildren }} trẻ em</p>
      <p><strong>Tổng tiền:</strong> {{ booking.totalPrice | currency:'VND' }}</p>
      <p><strong>Trạng thái:</strong> 
        <span [class]="'status-' + booking.status.toLowerCase()">
          {{ booking.status }}
        </span>
      </p>
      <p><strong>Ngày tạo:</strong> {{ booking.createdAt | date:'dd/MM/yyyy HH:mm' }}</p>
      <p *ngIf="booking.notes"><strong>Ghi chú:</strong> {{ booking.notes }}</p>
    </div>
  </div>

  <!-- Pagination -->
  <div *ngIf="totalPages > 1" class="pagination">
    <button 
      (click)="previousPage()" 
      [disabled]="currentPage === 0"
    >
      ← Trước
    </button>

    <span class="page-info">
      Trang {{ currentPage + 1 }} / {{ totalPages }}
      (Tổng: {{ totalElements }} booking)
    </span>

    <button 
      (click)="nextPage()" 
      [disabled]="currentPage === totalPages - 1"
    >
      Sau →
    </button>
  </div>
</div>
```

**Giải thích:**
- `*ngIf="loading"`: Hiển thị khi đang load
- `*ngFor="let booking of bookings"`: Lặp qua danh sách bookings
- `| date:'dd/MM/yyyy HH:mm'`: Format ngày tháng
- `| currency:'VND'`: Format tiền tệ
- Pagination: Disable nút Previous/Next khi ở đầu/cuối

---

### **Bước 5: CSS (user-bookings.component.css)**

```css
/* src/app/components/user-bookings/user-bookings.component.css */

.booking-container {
  max-width: 1200px;
  margin: 20px auto;
  padding: 20px;
}

/* Filter Section */
.filter-section {
  margin-bottom: 30px;
}

.filter-section h3 {
  margin-bottom: 10px;
}

.filter-section button {
  margin-right: 10px;
  padding: 10px 20px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 5px;
}

.filter-section button:hover {
  background: #f0f0f0;
}

/* Loading & Error */
.loading, .error {
  text-align: center;
  padding: 20px;
  font-size: 18px;
}

.error {
  color: red;
}

/* Empty State */
.empty-state {
  text-align: center;
  padding: 40px;
  color: #999;
}

/* Booking Cards */
.bookings-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 20px;
}

.booking-card {
  border: 1px solid #ddd;
  border-radius: 8px;
  padding: 20px;
  background: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.booking-card h4 {
  margin-top: 0;
  color: #333;
}

.booking-card p {
  margin: 8px 0;
}

/* Status Badges */
.status-pending {
  background: #ffc107;
  padding: 4px 8px;
  border-radius: 4px;
  color: white;
}

.status-confirmed {
  background: #17a2b8;
  padding: 4px 8px;
  border-radius: 4px;
  color: white;
}

.status-paid {
  background: #28a745;
  padding: 4px 8px;
  border-radius: 4px;
  color: white;
}

.status-completed {
  background: #6c757d;
  padding: 4px 8px;
  border-radius: 4px;
  color: white;
}

.status-cancelled, .status-rejected {
  background: #dc3545;
  padding: 4px 8px;
  border-radius: 4px;
  color: white;
}

/* Pagination */
.pagination {
  display: flex;
  justify-content: center;
  align-items: center;
  margin-top: 30px;
  gap: 20px;
}

.pagination button {
  padding: 10px 20px;
  border: 1px solid #ddd;
  background: white;
  cursor: pointer;
  border-radius: 5px;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.pagination button:hover:not(:disabled) {
  background: #f0f0f0;
}

.page-info {
  font-weight: bold;
}
```

---

## 🎯 Ví Dụ Sử Dụng

### 1️⃣ Lấy tất cả bookings
```typescript
this.filterByStatus([]); // Truyền array rỗng = không filter
```

### 2️⃣ Lấy booking đang chờ duyệt
```typescript
this.filterByStatus(['PENDING']);
```

### 3️⃣ Lấy booking đã hoàn thành ✅
```typescript
this.filterByStatus(['COMPLETED']);
```

### 4️⃣ Lấy booking đang hoạt động (Confirmed + Paid)
```typescript
this.filterByStatus(['CONFIRMED', 'PAID']);
```

### 5️⃣ Lấy booking đã hủy hoặc bị từ chối
```typescript
this.filterByStatus(['CANCELLED', 'REJECTED']);
```

---

## 📊 Response Example (để hiểu rõ hơn)

```json
{
  "code": 200,
  "message": "User bookings retrieved successfully",
  "data": {
    "content": [
      {
        "id": 101,
        "userId": 123,
        "propertyId": 456,
        "propertyName": "Villa Biển Đà Nẵng",
        "checkIn": "2025-12-01T15:00:00",
        "checkOut": "2025-12-05T11:00:00",
        "numAdults": 4,
        "numChildren": 2,
        "num_infant": 0,
        "numPet": 0,
        "totalPrice": 5000000,
        "status": "COMPLETED",
        "notes": "Đã check-out đúng giờ",
        "createdAt": "2025-11-20T10:30:00",
        "updatedAt": "2025-12-05T11:05:00"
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

## ⚙️ Import Module (app.module.ts)

Đừng quên import `HttpClientModule`:

```typescript
// src/app/app.module.ts

import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http'; // ← Import này

import { AppComponent } from './app.component';
import { UserBookingsComponent } from './components/user-bookings/user-bookings.component';

@NgModule({
  declarations: [
    AppComponent,
    UserBookingsComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule  // ← Thêm vào đây
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
```

---

## 🚀 Chạy Thử

1. Start backend API (port 8080)
2. Sửa `apiUrl` trong `booking.service.ts` nếu cần
3. Chạy Angular: `ng serve`
4. Mở browser: `http://localhost:4200`

---

## ✅ Tổng Kết

### API này đã có sẵn:
- ✅ **Filter theo status** (bao gồm COMPLETED)
- ✅ **Sort theo createdAt DESC** (booking mới nhất lên trước)
- ✅ **Pagination** (page, size)

### Code Angular gồm:
1. **Model** (`booking.model.ts`) - Định nghĩa data structure
2. **Service** (`booking.service.ts`) - Gọi API
3. **Component** (`.ts`) - Logic xử lý
4. **Template** (`.html`) - Giao diện
5. **CSS** (`.css`) - Styling

### Các chức năng:
- Hiển thị danh sách bookings (đã sort theo ngày tạo mới → cũ)
- Filter theo status (PENDING, COMPLETED, CANCELLED, v.v.)
- Phân trang (Previous/Next)
- Loading state
- Error handling
- Empty state

---

## 📝 Lưu Ý Quan Trọng

1. **Sort tự động**: API đã sort theo `createdAt DESC`, bạn không cần làm gì thêm
2. **COMPLETED status**: Đã được support, dùng filter `['COMPLETED']`
3. **Pagination**: Bắt đầu từ page 0 (không phải 1)
4. **Multiple status**: Có thể gửi nhiều status cùng lúc, logic là **OR** (match bất kỳ status nào)

---

**Chúc code vui! 🎉**

