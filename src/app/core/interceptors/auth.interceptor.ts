import {
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpContextToken
} from '@angular/common/http';

import { inject } from '@angular/core';

import {
  Observable,
  catchError,
  finalize,
  shareReplay,
  switchMap,
  throwError
} from 'rxjs';

import { AuthService } from '../services/auth.service';

const RETRIED = new HttpContextToken<boolean>(() => false);

let refreshInProgress$: Observable<string> | null = null;

export const authInterceptor: HttpInterceptorFn = (req, next) => {

  const authService = inject(AuthService);

  const isAuthEndpoint =
    req.url.includes('/accounts/login/') ||
    req.url.includes('/accounts/logout/') ||
    req.url.includes('/accounts/token/refresh/');

  if (isAuthEndpoint) {
    return next(req);
  }

  const accessToken = authService.getAccessToken();

  const authRequest = accessToken
    ? req.clone({
        setHeaders: {
          Authorization: `Bearer ${accessToken}`
        }
      })
    : req;

  return next(authRequest).pipe(

    catchError((error: HttpErrorResponse) => {

      if (error.status !== 401) {
        return throwError(() => error);
      }

      if (req.context.get(RETRIED)) {
        return throwError(() => error);
      }

      if (!authService.getRefreshToken()) {
        authService.clearSession();
        return throwError(() => error);
      }

      if (!refreshInProgress$) {

        refreshInProgress$ = authService.refreshAccessToken().pipe(

          finalize(() => {
            refreshInProgress$ = null;
          }),

          shareReplay(1)
        );
      }

      return refreshInProgress$.pipe(

        switchMap(newAccessToken => {

          const retryRequest = req.clone({

            setHeaders: {
              Authorization: `Bearer ${newAccessToken}`
            },

            context: req.context.set(RETRIED, true)
          });

          return next(retryRequest);
        }),

        catchError(refreshError => {

          if (
            refreshError instanceof HttpErrorResponse &&
            (
              refreshError.status === 401 ||
              refreshError.status === 403
            )
          ) {
            authService.clearSession();
          }

          return throwError(() => refreshError);
        })
      );
    })
  );
};