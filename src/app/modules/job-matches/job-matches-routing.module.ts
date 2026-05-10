import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { JobMatchDetailComponent } from './components/job-match-detail.component';
import { JobMatchesComponent } from './components/job-matches.component';

const routes: Routes = [
  { path: '', component: JobMatchesComponent },
  { path: ':matchId', component: JobMatchDetailComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class JobMatchesRoutingModule {}
