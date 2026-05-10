import { NgModule } from '@angular/core';
import { TemplatePreviewComponent } from './components/template-preview.component';
import { TemplatesComponent } from './components/templates.component';
import { TemplatesRoutingModule } from './templates-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [TemplatesComponent, TemplatePreviewComponent],
  imports: [SharedModule, TemplatesRoutingModule]
})
export class TemplatesModule {}
