import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { ResumeDetailComponent } from './components/resume-detail.component';
import { ResumeListComponent } from './components/resume-list.component';

const routes: Routes = [
  { path: '', component: ResumeListComponent },
  { path: ':resumeId', component: ResumeDetailComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ResumesRoutingModule {}
