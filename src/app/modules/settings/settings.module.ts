import { NgModule } from '@angular/core';
import { ProfileSettingsComponent } from './components/profile-settings.component';
import { SettingsComponent } from './components/settings.component';
import { SettingsRoutingModule } from './settings-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [SettingsComponent, ProfileSettingsComponent],
  imports: [SharedModule, SettingsRoutingModule]
})
export class SettingsModule {}
