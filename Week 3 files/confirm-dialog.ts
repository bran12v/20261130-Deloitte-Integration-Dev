import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialogModule } from '@angular/material/dialog';

export interface ConfirmData {
  title: string;
  message: string;
  confirmLabel: string;
}

@Component({
  imports: [MatDialogModule, MatButton],
  selector: 'app-confirm-dialog',
  styleUrl: './confirm-dialog.css',
  templateUrl: './confirm-dialog.html',
})
export class ConfirmDialog {
  // What the caller passed to open(); a dialog has no parent template to bind inputs.
  protected readonly data = inject<ConfirmData>(MAT_DIALOG_DATA);
}
