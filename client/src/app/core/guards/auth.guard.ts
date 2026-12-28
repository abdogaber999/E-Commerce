import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AccountService } from '../services/account.service';

export const authGuard: CanActivateFn = (_route, state) => {
  const account = inject(AccountService);
  if (account.currentUser()) return true;
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

export const adminGuard: CanActivateFn = () => {
  const account = inject(AccountService);
  if (account.canOpenAdmin()) return true;
  return inject(Router).createUrlTree(['/login']);
};
