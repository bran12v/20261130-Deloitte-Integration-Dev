import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TimeEntry } from '../models';
import { EngagementService } from '../engagement.service';
import { errorMessage } from '../api.error';
import { MatButton } from '@angular/material/button';

type FieldName = 'consultantId' | 'engagementId' | 'date' | 'hours' | 'billable' | 'description';

const MESSAGES: Record<string, string> = {
  required: 'This field is required.',
  pattern: 'Use the format shown in the example.',
  min: 'Hours must be at least 0.25.',
  max: 'Hours cannot be more than 24 in one day.',
  maxlength: 'Keep the description to 500 characters or fewer.'
}

@Component({
  imports: [ReactiveFormsModule, MatButton],
  selector: 'app-log-time',
  styleUrl: './log-time.css',
  templateUrl: './log-time.html',
})
export class LogTime {
  private readonly engagementService = inject(EngagementService);
  
  private readonly saving = signal(false);
  private readonly saved = signal<TimeEntry | null>(null);
  private readonly formError = signal<string | null>(null);

  // each key that we add to the form builder represents a controls validation
  // nonNullable: reset() goes back to the first value, never to null.
  protected readonly form = inject(FormBuilder).nonNullable.group({
    consultantId: ['', [Validators.required, Validators.pattern(/^C-\d{4}$/)]],
    engagementId: ['', [Validators.required, Validators.pattern(/^ENG-\d{4}$/)]],
    date: ['', Validators.required],
    hours: [0, [Validators.required, Validators.min(0.25), Validators.max(24)]],
    billable: [true],
    description: ['', Validators.maxLength(500)],
  });

  protected errorFor(name: FieldName): string | null {
    const control = this.form.controls[name];
    if(!control.touched || control.errors === null) return null
    const [first] = Object.keys(control.errors); // field name of the error
    return MESSAGES[first] ?? 'This value is not valid.'
  }

  protected submit(): void {
    this.saved.set(null);
    this.formError.set(null);
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.engagementService.logTime(this.form.getRawValue()).subscribe({
      next: (entry) => {
        this.saving.set(false);
        this.saved.set(entry);
        this.form.reset();
      },
      error: (err: unknown) => {
        this.saving.set(false);
        this.formError.set(errorMessage(err))
      }
    })
  }
}
