import { NgModule } from '@angular/core';
import { JobMatchDetailComponent } from './components/job-match-detail.component';
import { JobMatchesComponent } from './components/job-matches.component';
import { JobMatchesRoutingModule } from './job-matches-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [JobMatchesComponent, JobMatchDetailComponent],
  imports: [SharedModule, JobMatchesRoutingModule]
})
export class JobMatchesModule {}
