import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { PromotionService } from '../../../services/promotion.service';
import { UserPromotionManagementDTO, UserPromotionManagementParams } from '../../../models/user-promotion-management.dto';
import { Promotion } from '../../../models/promotion';
import { ApiResponse } from '../../../models/api-response';

@Component({
  selector: 'app-assign-promotions',
  templateUrl: './assign-promotions.component.html',
  styleUrls: ['./assign-promotions.component.scss']
})
export class AssignPromotionsComponent implements OnInit {
  users: UserPromotionManagementDTO[] = [];
  
  // Pagination
  currentPage: number = 0;
  pageSize: number = 20;
  totalElements: number = 0;
  totalPages: number = 0;
  
  // Filters
  selectedStatusFilter: 'All' | 'Active' | 'Inactive' = 'All';
  selectedSortBy: 'promotions' | 'bookings' | 'totalSpent' = 'promotions';
  sortDirection: 'asc' | 'desc' = 'asc'; // asc = low to high (up arrow), desc = high to low (down arrow)
  
  // Loading state
  isLoading: boolean = false;
  
  // Promotions selection
  availablePromotions: Promotion[] = [];
  selectedPromotionCode: string = '';
  selectedUserIds: Set<number> = new Set();
  
  // Random selection
  isRandomSelecting: boolean = false;

  constructor(
    private promotionService: PromotionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('🚀 AssignPromotionsComponent initialized');
    console.log('   Initial sort:', this.selectedSortBy, this.sortDirection);
    this.loadUsers();
    this.loadAvailablePromotions();
  }

  loadUsers(): void {
    this.isLoading = true;
    
    // ✅ Backend returns unsorted data, frontend handles all sorting
    const params: UserPromotionManagementParams = {
      page: this.currentPage,
      size: this.pageSize
    };
    
    this.promotionService.getUsersWithPromotionStats(params)
      .subscribe({
        next: (response) => {
          console.log('📊 Full API Response:', response);
          console.log('📊 Response data:', response.data);
          
          // Null check
          if (!response || !response.data) {
            console.error('❌ Invalid response structure:', response);
            this.isLoading = false;
            return;
          }
          
          // Apply status filter on frontend
          let allUsers = response.data.content || [];
          
          if (this.selectedStatusFilter === 'Active') {
            allUsers = allUsers.filter(u => u.status === 'ACTIVE');
          } else if (this.selectedStatusFilter === 'Inactive') {
            allUsers = allUsers.filter(u => u.status === 'INACTIVE');
          }
          
          // ✅ CLIENT-SIDE SORTING (since backend can't sort by calculated fields)
          this.users = this.sortUsersClientSide(allUsers);
          
          this.totalElements = response.data.totalElements || 0;
          this.totalPages = response.data.totalPages || 0;
          this.currentPage = response.data.number || 0;
          this.isLoading = false;
          
          console.log('✅ Loaded users:', this.users.length);
          console.log('✅ Sorted by:', this.selectedSortBy, this.sortDirection);
        },
        error: (error) => {
          console.error('❌ Error loading users:', error);
          console.error('Error status:', error.status);
          console.error('Error details:', error.error);
          this.isLoading = false;
          
          // Show user-friendly error
          if (error.status === 401) {
            alert('Unauthorized: Please login as admin');
            this.router.navigate(['/login']);
          } else if (error.status === 403) {
            alert('Access denied: Admin role required');
            this.router.navigate(['/']);
          } else {
            alert('Error loading users. Please check console for details.');
          }
        }
      });
  }

  loadAvailablePromotions(): void {
    // Load active promotions for dropdown
    this.promotionService.getAllPromotionsAdmin('ACTIVE', 0, 100)
      .subscribe({
        next: (response) => {
          this.availablePromotions = response.data.content.filter(p => (p as any).active === true);
        },
        error: (error) => {
          console.error('Error loading promotions:', error);
        }
      });
  }

  // Filter methods
  setStatusFilter(filter: 'All' | 'Active' | 'Inactive'): void {
    this.selectedStatusFilter = filter;
    this.currentPage = 0;
    this.loadUsers();
  }

  // Sort methods
  setSortBy(sortBy: 'promotions' | 'bookings' | 'totalSpent'): void {
    if (this.selectedSortBy === sortBy) {
      // Toggle direction
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // New sort field, default to asc (low to high)
      this.selectedSortBy = sortBy;
      this.sortDirection = 'asc';
    }
    // Re-sort current users without reloading from API
    this.users = this.sortUsersClientSide(this.users);
  }

  // Client-side sorting helper
  private sortUsersClientSide(users: UserPromotionManagementDTO[]): UserPromotionManagementDTO[] {
    const sorted = [...users];
    const direction = this.sortDirection === 'asc' ? 1 : -1;
    
    sorted.sort((a, b) => {
      let valueA: number;
      let valueB: number;
      
      switch (this.selectedSortBy) {
        case 'promotions':
          valueA = a.promotionsCount;
          valueB = b.promotionsCount;
          break;
        case 'bookings':
          valueA = a.bookingsCount;
          valueB = b.bookingsCount;
          break;
        case 'totalSpent':
          valueA = a.totalSpent;
          valueB = b.totalSpent;
          break;
        default:
          return 0;
      }
      
      return (valueA - valueB) * direction;
    });
    
    return sorted;
  }

  // Selection methods
  toggleUserSelection(userId: number): void {
    if (this.selectedUserIds.has(userId)) {
      this.selectedUserIds.delete(userId);
    } else {
      this.selectedUserIds.add(userId);
    }
  }

  selectAllUsers(): void {
    this.users.forEach(user => this.selectedUserIds.add(user.userId));
  }

  clearSelection(): void {
    this.selectedUserIds.clear();
  }

  isUserSelected(userId: number): boolean {
    return this.selectedUserIds.has(userId);
  }

  // Random selection
  selectRandomUsers(): void {
    this.isRandomSelecting = true;
    this.clearSelection();
    
    // Select 10 random lucky users
    const shuffled = [...this.users].sort(() => 0.5 - Math.random());
    const selected = shuffled.slice(0, Math.min(10, this.users.length));
    
    selected.forEach(user => this.selectedUserIds.add(user.userId));
    
    setTimeout(() => {
      this.isRandomSelecting = false;
    }, 1000);
  }

  // Assign promotion
  assignPromotion(): void {
    if (!this.selectedPromotionCode || this.selectedUserIds.size === 0) {
      alert('Vui lòng chọn promotion và ít nhất 1 người dùng');
      return;
    }

    const userIds = Array.from(this.selectedUserIds);
    const userCount = userIds.length;
    
    // Confirm before proceeding
    if (!confirm(`Bạn có chắc muốn assign promotion "${this.selectedPromotionCode}" cho ${userCount} người dùng?`)) {
      return;
    }

    console.log('Assigning promotion:', this.selectedPromotionCode, 'to users:', userIds);
    this.isLoading = true;
    
    this.promotionService.assignPromotionToMultipleUsers(userIds, this.selectedPromotionCode)
      .subscribe({
        next: (result) => {
          this.isLoading = false;
          
          // Show detailed results
          const successNames = result.success.map(s => s.userFullName).join(', ');
          const failedDetails = result.failed.map(f => `  • ${f.userFullName}: ${f.error}`).join('\n');
          
          const message = `✅ Assign Completed!\n\n` +
            `Success: ${result.successCount}/${result.totalRequested}\n` +
            `Failed: ${result.failedCount}\n\n` +
            (result.successCount > 0 ? `Assigned to:\n${successNames}\n\n` : '') +
            (result.failedCount > 0 ? `Failed:\n${failedDetails}` : '');
          
          alert(message);
          
          // Clear selection and reload users to see updated promotion lists
          this.clearSelection();
          this.loadUsers();
        },
        error: (error) => {
          this.isLoading = false;
          console.error('Error assigning promotion:', error);
          alert('Có lỗi xảy ra khi assign promotion. Vui lòng thử lại.');
        }
      });
  }

  // Pagination
  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadUsers();
    }
  }

  // Utility methods
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }

  getStatusClass(status: string): string {
    return status === 'ACTIVE' ? 'active' : 'inactive';
  }

  getSortArrowIcon(): string {
    return this.sortDirection === 'asc' ? '↑' : '↓';
  }

  goBackToBookings(): void {
    this.router.navigate(['/']);
  }
}
