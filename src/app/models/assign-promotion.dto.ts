/**
 * AssignPromotionRequest - Request body for assigning promotion to user
 * API: POST /admin/promotions/assign
 */
export interface AssignPromotionRequest {
  userId: number;           // @NotNull, @Positive
  promotionCode: string;    // @NotBlank, 3-50 chars
}

/**
 * AssignPromotionResponse - Response after successfully assigning promotion
 */
export interface AssignPromotionResponse {
  userPromotionId: number;
  userId: number;
  userFullName: string;
  userEmail: string;
  promotionId: number;
  promotionCode: string;
  promotionName: string;
  assignedAt: string;       // ISO DateTime
  expiresAt: string | null; // ISO DateTime or null
  status: string;           // "ACTIVE"
}

/**
 * BulkAssignResult - Result of bulk assign operation
 */
export interface BulkAssignResult {
  success: AssignPromotionResponse[];
  failed: {
    userId: number;
    userFullName: string;
    error: string;
  }[];
  totalRequested: number;
  successCount: number;
  failedCount: number;
}
