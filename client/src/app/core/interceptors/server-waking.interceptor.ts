import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { finalize } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ToastService } from '../services/toast.service';

// The free API host sleeps when idle, so the first request after a quiet
// period can take up to a minute. Let the visitor know what is happening
// instead of leaving them staring at a loading spinner.
let noticeShown = false;

export const serverWakingInterceptor: HttpInterceptorFn = (req, next) => {
  if (!environment.production || noticeShown || !req.url.startsWith(environment.apiUrl)) {
    return next(req);
  }

  const toast = inject(ToastService);
  const timer = setTimeout(() => {
    noticeShown = true;
    toast.success('Waking up the demo server, this can take up to a minute...');
  }, 4000);

  return next(req).pipe(finalize(() => clearTimeout(timer)));
};
