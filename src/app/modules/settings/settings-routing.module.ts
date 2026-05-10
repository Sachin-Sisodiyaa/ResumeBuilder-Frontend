import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ProfileSettingsComponent } from './components/profile-settings.component';
import { SettingsComponent } from './components/settings.component';

const routes: Routes = [
  { path: '', component: SettingsComponent },
  { path: 'profile', component: ProfileSettingsComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class SettingsRoutingModule {}
