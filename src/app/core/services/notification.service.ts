import { Injectable, inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private snackBar = inject(MatSnackBar);

  success(message: string) {
    this.snackBar.open(message, 'Fechar', {
      duration: 6000,
      verticalPosition: 'top',
      panelClass: 'notification-success',
    });
  }

  error(message: string) {
    this.snackBar.open(message, 'Fechar', {
      duration: 10000,
      verticalPosition: 'top',
      politeness: 'assertive',
      panelClass: 'notification-error',
    });
  }
}
