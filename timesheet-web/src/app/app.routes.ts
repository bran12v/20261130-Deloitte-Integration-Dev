import { Routes } from '@angular/router';
import { EngagementsPage } from './engagements-page/engagements-page';
import { LogTime } from './log-time/log-time';
import { NotFound } from './not-found/not-found';
import { EngagementDetail } from './engagement-detail/engagement-detail';

export const routes: Routes = [
    { path: '', redirectTo: 'engagements', pathMatch: 'full' },
    { path: 'engagements', component: EngagementsPage, title: 'Engagements' },
    { path: 'engagements/:id', component: EngagementDetail, title: 'Engagement detail'},
    { path: 'log-time', component: LogTime, title: 'Log time' },
    { path: '**', component: NotFound, title: 'Page not found' }
];
