import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { EngagementsPage } from './engagements-page/engagements-page';

@Component({
  imports: [RouterOutlet, EngagementsPage],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {}
