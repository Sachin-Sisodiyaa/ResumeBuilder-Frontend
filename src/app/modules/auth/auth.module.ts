import { NgModule } from '@angular/core';
import { LoginComponent } from './components/login.component';
import { RegisterComponent } from './components/register.component';
import { ForgotPasswordComponent } from './components/forgot-password.component';
import { OAuthCallbackComponent } from './components/oauth-callback.component';
import { ResetPasswordComponent } from './components/reset-password.component';
import { AuthRoutingModule } from './auth-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [LoginComponent, RegisterComponent, ForgotPasswordComponent, ResetPasswordComponent, OAuthCallbackComponent],
  imports: [SharedModule, AuthRoutingModule]
})
export class AuthModule {}
