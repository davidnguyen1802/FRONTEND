/**
 * UserPromotionManagementDTO - For Admin Promotion Management Interface
 * 
 * Represents a user with their promotion statistics, bookings, and spending information.
 * Used in admin panel to manage and assign promotions to users.
 * 
 * API Endpoint: GET /admin/promotions/users
 */
export interface UserPromotionManagementDTO {
  userId: number;                   // User's unique identifier
  fullName: string;                 // User's full name
  email: string;                    // User's email address
  promotionsCount: number;          // Total number of promotions assigned to user
  bookingsCount: number;            // Total number of bookings made by user
  totalSpent: number;               // Total amount spent by user (from successful transactions) in VND
  status: string;                   // Current user status (ACTIVE, INACTIVE, etc.)
  currentPromotions: string[];      // List of promotion codes currently assigned to user (ACTIVE status only)
}

/**
 * PageResponse wrapper for UserPromotionManagementDTO
 */
export interface UserPromotionManagementPageResponse {
  content: UserPromotionManagementDTO[];
  pageable: {
    pageNumber: number;
    pageSize: number;
    sort: {
      sorted: boolean;
      unsorted: boolean;
      empty: boolean;
    };
    offset: number;
    paged: boolean;
    unpaged: boolean;
  };
  totalElements: number;
  totalPages: number;
  last: boolean;
  size: number;
  number: number;
  sort: {
    sorted: boolean;
    unsorted: boolean;
    empty: boolean;
  };
  numberOfElements: number;
  first: boolean;
  empty: boolean;
}

/**
 * Query parameters for fetching users with promotion statistics
 * Note: Sorting is handled on frontend, not backend
 */
export interface UserPromotionManagementParams {
  page?: number;      // Page number (0-indexed), default: 0
  size?: number;      // Items per page, default: 20
}
