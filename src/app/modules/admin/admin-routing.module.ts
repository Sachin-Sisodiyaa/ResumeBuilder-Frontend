import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminDashboardComponent } from './components/admin-dashboard.component';
import { AnalyticsComponent } from './components/analytics.component';
import { ResumesAdminComponent } from './components/resumes-admin.component';
import { PaymentsAdminComponent } from './components/payments-admin.component';
import { TemplatesAdminComponent } from './components/templates-admin.component';
import { UsersComponent } from './components/users.component';

const routes: Routes = [
  { path: '', component: AdminDashboardComponent },
  { path: 'users', component: UsersComponent },
  { path: 'templates', component: TemplatesAdminComponent },
  { path: 'resumes', component: ResumesAdminComponent },
  { path: 'payments', component: PaymentsAdminComponent },
  { path: 'analytics', component: AnalyticsComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class AdminRoutingModule {}
