import { NgModule } from '@angular/core';
import { GalleryComponent } from './components/gallery.component';
import { HomeComponent } from './components/home.component';
import { PublicRoutingModule } from './public-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [HomeComponent, GalleryComponent],
  imports: [SharedModule, PublicRoutingModule]
})
export class PublicModule {}
