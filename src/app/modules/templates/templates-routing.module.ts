import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { TemplatePreviewComponent } from './components/template-preview.component';
import { TemplatesComponent } from './components/templates.component';

const routes: Routes = [
  { path: '', component: TemplatesComponent },
  { path: ':templateId', component: TemplatePreviewComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class TemplatesRoutingModule {}
