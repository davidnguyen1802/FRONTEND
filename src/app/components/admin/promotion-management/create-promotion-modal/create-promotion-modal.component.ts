import { Component, EventEmitter, Output } from '@angular/core';
import { PromotionService } from '../../../../services/promotion.service';
import { PromotionRequest } from '../../../../models/promotion';

@Component({
  selector: 'app-create-promotion-modal',
  templateUrl: './create-promotion-modal.component.html',
  styleUrls: ['./create-promotion-modal.component.scss']
})
export class CreatePromotionModalComponent {
  @Output() close = new EventEmitter<void>();
  @Output() created = new EventEmitter<void>();

  // Form data
  promotionData: PromotionRequest = {
    code: '',
    name: '',
    description: '',
    discountValue: 0,
    discountType: 1, // 1=PERCENTAGE, 2=FIXED
    minPurchaseLimit: 0,
    maxDiscountAmount: 0,
    startDate: '',
    remainingDays: 30,
    usageLimit: 0,
    isActive: true
  };

  // UI states
  isSubmitting = false;
  errorMessage = '';
  validationErrors: { [key: string]: string } = {};

  constructor(private promotionService: PromotionService) {}

  onDiscountTypeChange(type: number): void {
    this.promotionData.discountType = type as 1 | 2;
    // Clear max discount if switching to FIXED
    if (type === 2) {
      this.promotionData.maxDiscountAmount = 0;
    }
  }

  validateForm(): boolean {
    this.validationErrors = {};
    let isValid = true;

    // Validation rules
    if (!this.promotionData.code || this.promotionData.code.trim().length < 3) {
      this.validationErrors['code'] = 'Promotion code must be at least 3 characters';
      isValid = false;
    }

    if (!this.promotionData.name || this.promotionData.name.trim().length === 0) {
      this.validationErrors['name'] = 'Promotion name is required';
      isValid = false;
    }

    if (!this.promotionData.discountValue || this.promotionData.discountValue <= 0) {
      this.validationErrors['discountValue'] = 'Discount value must be greater than 0';
      isValid = false;
    }

    if (this.promotionData.discountType === 1 && this.promotionData.discountValue > 100) {
      this.validationErrors['discountValue'] = 'Percentage discount cannot exceed 100%';
      isValid = false;
    }

    if (!this.promotionData.startDate) {
      this.validationErrors['startDate'] = 'Start date is required';
      isValid = false;
    }

    if (!this.promotionData.remainingDays || this.promotionData.remainingDays <= 0) {
      this.validationErrors['remainingDays'] = 'Remaining days must be greater than 0';
      isValid = false;
    }

    if (this.promotionData.usageLimit === undefined || this.promotionData.usageLimit < -1) {
      this.validationErrors['usageLimit'] = 'Usage limit must be -1 (unlimited) or greater than 0';
      isValid = false;
    }

    return isValid;
  }

  onSubmit(): void {
    this.errorMessage = '';
    
    if (!this.validateForm()) {
      this.errorMessage = 'Please fix validation errors';
      return;
    }

    this.isSubmitting = true;

    // Convert date to ISO format if needed
    const requestData = { ...this.promotionData };
    if (requestData.startDate && !requestData.startDate.includes('T')) {
      requestData.startDate = requestData.startDate + 'T00:00:00';
    }

    // Convert code to uppercase
    if (requestData.code) {
      requestData.code = requestData.code.toUpperCase();
    }

    console.log('Creating promotion with data:', requestData);

    this.promotionService.createPromotion(requestData).subscribe({
      next: (response) => {
        console.log('Promotion created successfully:', response);
        this.isSubmitting = false;
        this.created.emit();
        this.onClose();
      },
      error: (error) => {
        console.error('Error creating promotion:', error);
        this.isSubmitting = false;
        
        if (error.status === 400) {
          this.errorMessage = error.error?.message || 'Promotion code already exists';
        } else if (error.status === 500) {
          this.errorMessage = 'Server error. Please try again later.';
        } else {
          this.errorMessage = error.error?.message || 'Failed to create promotion';
        }
      }
    });
  }

  onClose(): void {
    this.close.emit();
  }

  onOverlayClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }
}
