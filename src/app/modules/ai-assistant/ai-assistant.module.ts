import { NgModule } from '@angular/core';
import { AiAssistantComponent } from './components/ai-assistant.component';
import { AiDialogComponent } from './components/ai-dialog.component';
import { AiAssistantRoutingModule } from './ai-assistant-routing.module';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [AiAssistantComponent, AiDialogComponent],
  imports: [SharedModule, AiAssistantRoutingModule]
})
export class AiAssistantModule {}
