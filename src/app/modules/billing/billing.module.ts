import { NgModule } from '@angular/core';
import { BillingRoutingModule } from './billing-routing.module';
import { PricingComponent } from './components/pricing.component';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [PricingComponent],
  imports: [SharedModule, BillingRoutingModule]
})
export class BillingModule {}
