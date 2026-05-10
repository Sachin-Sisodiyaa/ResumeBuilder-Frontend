import { NgModule } from '@angular/core';
import { AdminDashboardComponent } from './components/admin-dashboard.component';
import { AnalyticsComponent } from './components/analytics.component';
import { ResumesAdminComponent } from './components/resumes-admin.component';
import { PaymentsAdminComponent } from './components/payments-admin.component';
import { TemplatesAdminComponent } from './components/templates-admin.component';
import { UsersComponent } from './components/users.component';
import { AdminRoutingModule } from './admin-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [AdminDashboardComponent, UsersComponent, TemplatesAdminComponent, ResumesAdminComponent, AnalyticsComponent, PaymentsAdminComponent],
  imports: [SharedModule, AdminRoutingModule]
})
export class AdminModule {}
