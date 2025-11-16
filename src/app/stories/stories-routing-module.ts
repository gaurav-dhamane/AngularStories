import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { StoryViewer } from './story-viewer/story-viewer';
import { StoryMaker } from './story-maker/story-maker';

const routes: Routes = [
  {
    path: '',
    children: [
      {
        path: 'viewer',
        component: StoryViewer,
      },
      {
        path: 'maker',
        component: StoryMaker,
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class StoriesRoutingModule {}
