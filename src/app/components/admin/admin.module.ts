import { NgModule } from '@angular/core';

import { AdminRoutingModule } from './admin-routing.module';

import { AdminComponent } from './admin.component';
import { OrderAdminComponent } from './order/order.admin.component';
import { DetailOrderAdminComponent } from './detail-order/detail.order.admin.component';
import { ProductAdminComponent } from './product/product.admin.component';
import { UpdateProductAdminComponent } from './product/update/update.product.admin.component';
import { InsertProductAdminComponent } from './product/insert/insert.product.admin.component';

import { CategoryAdminComponent } from './category/category.admin.component';
import { InsertCategoryAdminComponent } from './category/insert/insert.category.admin.component';
import { UpdateCategoryAdminComponent } from './category/update/update.category.admin.component';
import { PromotionManagementComponent } from './promotion-management/promotion-management.component';
import { CreatePromotionModalComponent } from './promotion-management/create-promotion-modal/create-promotion-modal.component';
import { AssignUsersModalComponent } from './promotion-management/assign-users-modal/assign-users-modal.component';
import { AssignPromotionsComponent } from './assign-promotions/assign-promotions.component';
import { HostsManagementComponent } from './hosts-management/hosts-management.component';

import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@NgModule({
  declarations: [
    AdminComponent,
    OrderAdminComponent,    
    ProductAdminComponent,
    CategoryAdminComponent,
    //sub-components
    DetailOrderAdminComponent,
    UpdateProductAdminComponent,
    InsertProductAdminComponent,

    InsertCategoryAdminComponent,
    UpdateCategoryAdminComponent,
    
    // Promotion Management
    PromotionManagementComponent,
    CreatePromotionModalComponent,
    AssignUsersModalComponent,
    AssignPromotionsComponent,
    
    // Hosts Management
    HostsManagementComponent
  ],
  imports: [
    AdminRoutingModule, // import routes,
    CommonModule,
    FormsModule
  ]
})
export class AdminModule {}