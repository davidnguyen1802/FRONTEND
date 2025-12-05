/**
 * Promotion Entity Model
 * Represents a promotion available in the system
 * Matches backend PromotionDTO response structure
 */
export interface Promotion {
  id: number;
  code: string;
  name: string;
  description?: string;
  discountType: 'PERCENTAGE' | 'AMOUNT';  // Updated from FIXED to AMOUNT
  discountValue: string;  // Decimal as string from backend
  minPurchaseLimit?: number;
  maxDiscountAmount?: number;
  usageLimit: number;  // -1 = unlimited
  timesUsed: number;
  startDate: string;   // ISO DateTime
  endDate: string;     // ISO DateTime
  isActive: boolean;   // Legacy field
  active?: boolean;    // NEW: Backend returns 'active' field for status
  createdAt: string;   // ISO DateTime
  updatedAt: string;   // ISO DateTime
  totalAssignedUsers?: number; // Number of users who have this promotion assigned
  userPromotions?: any[];  // Array of user promotions (for detailed view)
}

/**
 * PromotionRequest - For creating/updating promotions
 * Matches backend PromotionRequest structure
 */
export interface PromotionRequest {
  code?: string;                 // Required for create, optional for update
  name: string;
  description?: string;
  discountValue: number;         // Decimal
  discountType: 1 | 2;           // 1=PERCENTAGE, 2=FIXED
  minPurchaseLimit?: number;     // Decimal
  maxDiscountAmount?: number;    // Decimal
  startDate: string;             // ISO-8601 DateTime
  remainingDays: number;         // Days until expiration from start date
  endDate?: string;              // ISO-8601 DateTime (optional, calculated from remainingDays)
  usageLimit: number;            // -1 = unlimited
  isActive: boolean;
}

/**
 * AdminAssignPromotionRequest - For admin assigning promotions to users
 */
export interface AdminAssignPromotionRequest {
  userId: number;        // Required, positive
  promotionCode: string; // Required, 3-50 chars
}

/**
 * PromotionUsage - Individual usage record
 */
export interface PromotionUsage {
  bookingId: number;
  usedAt: string;        // ISO-8601 DateTime
  discountApplied: number; // Decimal
}
