import { Component, OnInit, HostListener } from '@angular/core';
import { Router } from '@angular/router';
import { HostService } from '../../../services/host.service';
import { HostStatisticsDTO, HostStatisticsParams } from '../../../models/host-statistics.dto';

@Component({
  selector: 'app-hosts-management',
  templateUrl: './hosts-management.component.html',
  styleUrls: ['./hosts-management.component.scss']
})
export class HostsManagementComponent implements OnInit {
  hosts: HostStatisticsDTO[] = [];
  
  // Pagination
  currentPage: number = 0;
  pageSize: number = 20;
  totalElements: number = 0;
  totalPages: number = 0;
  
  // Filters and sorting
  selectedStatusFilter: 'All' | 'Active' | 'Inactive' = 'All';
  selectedSortBy: 'revenue' | 'properties' | 'name' = 'revenue';
  sortDirection: 'asc' | 'desc' = 'desc';
  
  // Search
  searchQuery: string = '';
  
  // Loading state
  isLoading: boolean = false;
  
  // Dropdown menu state
  openDropdownId: number | null = null;

  constructor(
    private hostService: HostService,
    private router: Router
  ) {}

  ngOnInit(): void {
    console.log('🚀 HostsManagementComponent initialized');
    this.loadHosts();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    // Close dropdown when clicking outside
    this.closeDropdown();
  }

  loadHosts(): void {
    this.isLoading = true;
    
    const params: HostStatisticsParams = {
      page: this.currentPage,
      size: this.pageSize
    };
    
    if (this.selectedStatusFilter !== 'All') {
      params.status = this.selectedStatusFilter.toUpperCase();
    }
    
    this.hostService.getHostsWithStatistics(params)
      .subscribe({
        next: (response) => {
          console.log('📊 API Response:', response);
          
          if (!response || !response.data) {
            console.error('❌ Invalid response structure:', response);
            this.isLoading = false;
            return;
          }
          
          // Apply client-side sorting
          let allHosts = response.data.content || [];
          this.hosts = this.sortHostsClientSide(allHosts);
          
          this.totalElements = response.data.totalElements || 0;
          this.totalPages = response.data.totalPages || 0;
          this.currentPage = response.data.number || 0;
          this.isLoading = false;
          
          console.log('✅ Loaded hosts:', this.hosts.length);
        },
        error: (error) => {
          console.error('❌ Error loading hosts:', error);
          this.isLoading = false;
          
          if (error.status === 401) {
            alert('Unauthorized: Please login as admin');
            this.router.navigate(['/login']);
          } else if (error.status === 403) {
            alert('Access denied: Admin role required');
          } else {
            alert('Error loading hosts. Please try again.');
          }
        }
      });
  }

  // Filter methods
  setStatusFilter(status: 'All' | 'Active' | 'Inactive'): void {
    this.selectedStatusFilter = status;
    this.currentPage = 0;
    this.loadHosts();
  }

  // Client-side sorting
  sortHostsClientSide(hosts: HostStatisticsDTO[]): HostStatisticsDTO[] {
    const sorted = [...hosts];
    const direction = this.sortDirection === 'desc' ? -1 : 1;
    
    sorted.sort((a, b) => {
      let valueA: any;
      let valueB: any;
      
      switch (this.selectedSortBy) {
        case 'revenue':
          valueA = a.totalRevenue;
          valueB = b.totalRevenue;
          break;
        case 'properties':
          valueA = a.propertiesCount;
          valueB = b.propertiesCount;
          break;
        case 'name':
          valueA = a.fullName.toLowerCase();
          valueB = b.fullName.toLowerCase();
          if (valueA < valueB) return -1 * direction;
          if (valueA > valueB) return 1 * direction;
          return 0;
        default:
          return 0;
      }
      
      return (valueA - valueB) * direction;
    });
    
    return sorted;
  }

  // Sort methods
  setSortBy(sortBy: 'revenue' | 'properties' | 'name'): void {
    if (this.selectedSortBy === sortBy) {
      // Toggle direction
      this.sortDirection = this.sortDirection === 'desc' ? 'asc' : 'desc';
    } else {
      this.selectedSortBy = sortBy;
      this.sortDirection = 'desc'; // Default to descending for new sort
    }
    
    // Re-sort without reloading from API
    this.hosts = this.sortHostsClientSide(this.hosts);
  }

  getSortArrowIcon(): string {
    return this.sortDirection === 'desc' ? '↓' : '↑';
  }

  // Search method
  onSearch(): void {
    // Filter hosts by search query (client-side for now)
    // Backend pagination doesn't support search yet
    this.currentPage = 0;
    this.loadHosts();
  }

  // Navigation
  goBackToBookings(): void {
    this.router.navigate(['/']);
  }

  // Dropdown menu methods
  toggleDropdown(hostId: number, event: Event): void {
    event.stopPropagation();
    if (this.openDropdownId === hostId) {
      this.openDropdownId = null;
    } else {
      this.openDropdownId = hostId;
    }
    console.log('Dropdown toggled for host', hostId, '- Open:', this.openDropdownId);
  }

  closeDropdown(): void {
    this.openDropdownId = null;
  }

  // Suspend/Unsuspend methods
  suspendHost(hostId: number, hostName: string, event: Event): void {
    event.stopPropagation();
    this.closeDropdown();
    
    if (!confirm(`Are you sure you want to suspend host "${hostName}"?\n\nThis will:\n- Set host account to INACTIVE\n- Block host from logging in\n- Set ALL properties to INACTIVE\n- Hide properties from public listings`)) {
      return;
    }
    
    this.isLoading = true;
    this.hostService.suspendHost(hostId).subscribe({
      next: (response) => {
        console.log('✅ Host suspended:', response);
        alert(`Host "${hostName}" has been suspended successfully.\n\nAll properties are now inactive and hidden from public listings.`);
        this.loadHosts(); // Reload to show updated status
      },
      error: (error) => {
        console.error('❌ Error suspending host:', error);
        this.isLoading = false;
        
        const errorMessage = error.error?.message || 'Failed to suspend host. Please try again.';
        alert(`Error: ${errorMessage}`);
      }
    });
  }

  unsuspendHost(hostId: number, hostName: string, event: Event): void {
    event.stopPropagation();
    this.closeDropdown();
    
    if (!confirm(`Are you sure you want to unsuspend host "${hostName}"?\n\nThis will:\n- Set host account to ACTIVE\n- Allow host to login\n- Set ALL properties to ACTIVE\n- Show properties on public listings`)) {
      return;
    }
    
    this.isLoading = true;
    this.hostService.unsuspendHost(hostId).subscribe({
      next: (response) => {
        console.log('✅ Host unsuspended:', response);
        alert(`Host "${hostName}" has been unsuspended successfully.\n\nAll properties are now active and visible on public listings.`);
        this.loadHosts(); // Reload to show updated status
      },
      error: (error) => {
        console.error('❌ Error unsuspending host:', error);
        this.isLoading = false;
        
        const errorMessage = error.error?.message || 'Failed to unsuspend host. Please try again.';
        alert(`Error: ${errorMessage}`);
      }
    });
  }

  // Pagination
  goToPage(page: number): void {
    if (page >= 0 && page < this.totalPages) {
      this.currentPage = page;
      this.loadHosts();
    }
  }

  // Utility methods
  formatCurrency(amount: number): string {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND'
    }).format(amount);
  }

  formatDate(dateString: string): string {
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  }

  getStatusClass(status: string): string {
    return status === 'ACTIVE' ? 'active' : 'inactive';
  }

  // Filtered hosts for display (client-side search filter)
  get filteredHosts(): HostStatisticsDTO[] {
    if (!this.searchQuery.trim()) {
      return this.hosts;
    }
    
    const query = this.searchQuery.toLowerCase();
    return this.hosts.filter(host => 
      host.fullName.toLowerCase().includes(query) ||
      host.email.toLowerCase().includes(query) ||
      host.phone.includes(query)
    );
  }
}
