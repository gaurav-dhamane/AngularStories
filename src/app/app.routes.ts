import { Routes } from '@angular/router';

export const routes: Routes = [
    {
        path: '',
        loadComponent: () => import('./home/home').then(m => m.home)
    },
    {
        path: 'stories/maker-cdk',
        loadComponent: () => import('./stories/story-maker-cdk/story-maker-cdk').then(m => m.StoryMakerCdk)
    },
    {
        path: 'stories',
        loadChildren: () => import('./stories/stories-module').then(m => m.StoriesModule)
    }
];
