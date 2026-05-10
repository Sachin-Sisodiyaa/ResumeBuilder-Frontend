import { NgModule } from '@angular/core';
import { ResumeDetailComponent } from './components/resume-detail.component';
import { ResumeListComponent } from './components/resume-list.component';
import { ResumesRoutingModule } from './resumes-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [ResumeListComponent, ResumeDetailComponent],
  imports: [SharedModule, ResumesRoutingModule]
})
export class ResumesModule {}
