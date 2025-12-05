import { Component, OnInit, ViewEncapsulation } from '@angular/core';
import { Router } from '@angular/router';
import { PromotionService } from '../../../services/promotion.service';
import { Promotion, PromotionRequest } from '../../../models/promotion';
import { ApiResponse, PageContent } from '../../../models/api-response';

@Component({
  selector: 'app-promotion-management',
  templateUrl: './promotion-management.component.html',
  styleUrls: ['./promotion-management.component.scss'],
  encapsulation: ViewEncapsulation.None
})
export class PromotionManagementComponent implements OnInit {
  promotions: Promotion[] = [];
  filteredPromotions: Promotion[] = [];
  
  // Pagination
  currentPage: number = 0;
  pageSize: number = 20;
  totalElements: number = 0;
  totalPages: number = 0;
  
  // Filters
  selectedFilter: 'All' | 'Active' | 'Expired' = 'All';
  selectedSortBy: 'Usage' | 'Start' | 'End' | 'Code' = 'Usage';
  sortDirection: 'asc' | 'desc' = 'desc'; // asc = small to large, desc = large to small
  
  // Loading state
  isLoading: boolean = false;
  
  // Modals
  showCreateModal: boolean = false;
  showEditModal: boolean = false;
  showAssignModal: boolean = false;
  showAssignUsersModal: boolean = false;
  selectedPromotion: Promotion | null = null;

  constructor(
    private promotionService: PromotionService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadPromotions();
  }

  loadPromotions(): void {
    this.isLoading = true;
    
    // Load all promotions first (no status filter at backend level)
    this.promotionService.getAllPromotionsAdmin(undefined, this.currentPage, this.pageSize)
      .subscribe({
        next: (response: ApiResponse<PageContent<Promotion>>) => {
          // Apply client-side filter based on 'active' field
          let allPromotions = response.data.content;
          
          if (this.selectedFilter === 'Active') {
            this.promotions = allPromotions.filter(p => (p as any).active === true);
          } else if (this.selectedFilter === 'Expired') {
            this.promotions = allPromotions.filter(p => (p as any).active === false);
          } else {
            this.promotions = allPromotions;
          }
          
          this.totalElements = this.promotions.length;
          this.totalPages = Math.ceil(this.totalElements / this.pageSize);
          this.currentPage = response.data.pageNumber;
          
          this.applyClientSideSort();
          this.isLoading = false;
        },
        error: (error) => {
          console.error('Error loading promotions:', error);
          this.isLoading = false;
        }
      });
  }

  applyClientSideSort(): void {
    this.filteredPromotions = [...this.promotions];
    
    const direction = this.sortDirection === 'asc' ? 1 : -1;
    
    switch (this.selectedSortBy) {
      case 'Usage':
        // Sort by totalAssignedUsers (not timesUsed)
        this.filteredPromotions.sort((a, b) => {
          const assignedA = a.totalAssignedUsers || 0;
          const assignedB = b.totalAssignedUsers || 0;
          return (assignedB - assignedA) * direction;
        });
        break;
      case 'Start':
        this.filteredPromotions.sort((a, b) => 
          (new Date(b.startDate).getTime() - new Date(a.startDate).getTime()) * direction
        );
        break;
      case 'End':
        this.filteredPromotions.sort((a, b) => 
          (new Date(b.endDate).getTime() - new Date(a.endDate).getTime()) * direction
        );
        break;
      case 'Code':
        this.filteredPromotions.sort((a, b) => 
          a.code.localeCompare(b.code) * direction
        );
        break;
    }
  }

  onFilterChange(filter: 'All' | 'Active' | 'Expired'): void {
    this.selectedFilter = filter;
    this.currentPage = 0;
    this.loadPromotions();
  }

  onSortChange(sortBy: 'Usage' | 'Start' | 'End' | 'Code'): void {
    if (this.selectedSortBy === sortBy) {
      // Toggle direction if clicking same sort button
      this.sortDirection = this.sortDirection === 'asc' ? 'desc' : 'asc';
    } else {
      // Reset to desc when changing sort field
      this.selectedSortBy = sortBy;
      this.sortDirection = 'desc';
    }
    this.applyClientSideSort();
  }

  getPromotionStatus(promotion: Promotion): 'active' | 'expired' {
    // Use 'active' field from backend (not isActive)
    return (promotion as any).active === true ? 'active' : 'expired';
  }

  getUsagePercentage(promotion: Promotion): number {
    if (promotion.usageLimit === -1 || promotion.usageLimit === 0) {
      return 0;
    }
    return (promotion.timesUsed / promotion.usageLimit) * 100;
  }

  getUsagePercentageFromAssignedUsers(promotion: Promotion): number {
    if (promotion.usageLimit === -1 || promotion.usageLimit === 0) {
      return 0;
    }
    const assignedUsers = promotion.totalAssignedUsers || 0;
    return (assignedUsers / promotion.usageLimit) * 100;
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', { 
      day: '2-digit', 
      month: '2-digit', 
      year: 'numeric' 
    });
  }

  formatCurrency(value: string | number): string {
    const numValue = typeof value === 'string' ? parseFloat(value) : value;
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(numValue);
  }

  openCreateModal(): void {
    this.showCreateModal = true;
  }

  openEditModal(promotion: Promotion): void {
    this.selectedPromotion = promotion;
    this.showEditModal = true;
  }

  openAssignModal(promotion: Promotion): void {
    this.selectedPromotion = promotion;
    this.showAssignModal = true;
  }

  closeModals(): void {
    this.showCreateModal = false;
    this.showEditModal = false;
    this.showAssignModal = false;
    this.selectedPromotion = null;
  }

  onPromotionCreated(): void {
    this.closeModals();
    this.loadPromotions();
  }

  onPromotionUpdated(): void {
    this.closeModals();
    this.loadPromotions();
  }

  onPromotionAssigned(): void {
    this.closeModals();
  }

  openAssignUsersModal(promotion: Promotion): void {
    this.selectedPromotion = promotion;
    this.showAssignUsersModal = true;
  }

  onAssignUsersCompleted(result: any): void {
    console.log('Assign users completed:', result);
    this.showAssignUsersModal = false;
    this.selectedPromotion = null;
    // Optionally reload promotions to update assigned user counts
    this.loadPromotions();
  }

  goBackToBookings(): void {
    this.router.navigate(['/admin']);
  }

  onPageChange(page: number): void {
    this.currentPage = page;
    this.loadPromotions();
  }
}
