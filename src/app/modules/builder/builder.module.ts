import { NgModule } from '@angular/core';
import { ResumeBuilderComponent } from './components/resume-builder.component';
import { BuilderRoutingModule } from './builder-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [ResumeBuilderComponent],
  imports: [SharedModule, BuilderRoutingModule]
})
export class BuilderModule {}
