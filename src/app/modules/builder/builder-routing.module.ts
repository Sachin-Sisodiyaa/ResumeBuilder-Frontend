import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResumeBuilderComponent } from './components/resume-builder.component';

const routes: Routes = [
  { path: '', component: ResumeBuilderComponent },
  { path: ':resumeId', component: ResumeBuilderComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class BuilderRoutingModule {}
