import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminGuard } from './core/guards/admin.guard';
import { AuthGuard } from './core/guards/auth.guard';

const routes: Routes = [
  {
    path: '',
    loadChildren: () => import('./modules/public/public.module').then((m) => m.PublicModule)
  },
  {
    path: 'auth',
    loadChildren: () => import('./modules/auth/auth.module').then((m) => m.AuthModule)
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/dashboard/dashboard.module').then((m) => m.DashboardModule)
  },
  {
    path: 'builder',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/builder/builder.module').then((m) => m.BuilderModule)
  },
  {
    path: 'resumes',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/resumes/resumes.module').then((m) => m.ResumesModule)
  },
  {
    path: 'jobs',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/job-matches/job-matches.module').then((m) => m.JobMatchesModule)
  },
  {
    path: 'ai',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/ai-assistant/ai-assistant.module').then((m) => m.AiAssistantModule)
  },
  {
    path: 'templates',
    loadChildren: () => import('./modules/templates/templates.module').then((m) => m.TemplatesModule)
  },
  {
    path: 'settings',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/settings/settings.module').then((m) => m.SettingsModule)
  },
  {
    path: 'pricing',
    canActivate: [AuthGuard],
    loadChildren: () => import('./modules/billing/billing.module').then((m) => m.BillingModule)
  },
  {
    path: 'admin',
    canActivate: [AuthGuard, AdminGuard],
    loadChildren: () => import('./modules/admin/admin.module').then((m) => m.AdminModule)
  },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes, { scrollPositionRestoration: 'enabled' })],
  exports: [RouterModule]
})
export class AppRoutingModule {}
