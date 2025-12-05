import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { PromotionService } from '../../../../services/promotion.service';
import { UserPromotionManagementDTO } from '../../../../models/user-promotion-management.dto';
import { Promotion } from '../../../../models/promotion';
import { BulkAssignResult } from '../../../../models/assign-promotion.dto';

@Component({
  selector: 'app-assign-users-modal',
  templateUrl: './assign-users-modal.component.html',
  styleUrls: ['./assign-users-modal.component.scss']
})
export class AssignUsersModalComponent implements OnInit {
  @Input() promotion!: Promotion;
  @Output() closeModal = new EventEmitter<void>();
  @Output() assignCompleted = new EventEmitter<BulkAssignResult>();

  users: UserPromotionManagementDTO[] = [];
  filteredUsers: UserPromotionManagementDTO[] = [];
  selectedUserIds: Set<number> = new Set();
  
  isLoading: boolean = false;
  isAssigning: boolean = false;
  searchTerm: string = '';

  constructor(private promotionService: PromotionService) {}

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    
    // Load all users (fetch multiple pages if needed)
    this.promotionService.getUsersWithPromotionStats({ page: 0, size: 100 })
      .subscribe({
        next: (response) => {
          if (response && response.data) {
            this.users = response.data.content.filter(u => u.status === 'ACTIVE');
            this.filteredUsers = [...this.users];
            this.isLoading = false;
          }
        },
        error: (error) => {
          console.error('Error loading users:', error);
          this.isLoading = false;
          alert('Failed to load users');
        }
      });
  }

  filterUsers(): void {
    if (!this.searchTerm.trim()) {
      this.filteredUsers = [...this.users];
    } else {
      const term = this.searchTerm.toLowerCase();
      this.filteredUsers = this.users.filter(user => 
        user.fullName.toLowerCase().includes(term) ||
        user.email.toLowerCase().includes(term)
      );
    }
  }

  toggleUserSelection(userId: number): void {
    if (this.selectedUserIds.has(userId)) {
      this.selectedUserIds.delete(userId);
    } else {
      this.selectedUserIds.add(userId);
    }
  }

  selectAll(): void {
    this.filteredUsers.forEach(user => this.selectedUserIds.add(user.userId));
  }

  clearSelection(): void {
    this.selectedUserIds.clear();
  }

  isUserSelected(userId: number): boolean {
    return this.selectedUserIds.has(userId);
  }

  // Check if user already has this promotion
  userHasPromotion(user: UserPromotionManagementDTO): boolean {
    return user.currentPromotions.includes(this.promotion.code);
  }

  close(): void {
    this.closeModal.emit();
  }

  assignPromotion(): void {
    if (this.selectedUserIds.size === 0) {
      alert('Please select at least one user');
      return;
    }

    const userIds = Array.from(this.selectedUserIds);
    this.isAssigning = true;

    console.log('Assigning promotion:', this.promotion.code, 'to users:', userIds);

    this.promotionService.assignPromotionToMultipleUsers(userIds, this.promotion.code)
      .subscribe({
        next: (result) => {
          this.isAssigning = false;
          
          // Show summary
          const message = `Assign completed!\n\n` +
            `✅ Success: ${result.successCount} users\n` +
            `❌ Failed: ${result.failedCount} users\n\n` +
            (result.failed.length > 0 ? 
              `Failed users:\n${result.failed.map(f => `- ${f.userFullName}: ${f.error}`).join('\n')}` 
              : '');
          
          alert(message);
          
          this.assignCompleted.emit(result);
          
          if (result.failedCount === 0) {
            this.close();
          } else {
            // Reload users to update their promotion lists
            this.loadUsers();
            this.clearSelection();
          }
        },
        error: (error) => {
          this.isAssigning = false;
          console.error('Error assigning promotion:', error);
          alert('An error occurred while assigning promotion');
        }
      });
  }
}
