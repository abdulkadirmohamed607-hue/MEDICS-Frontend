
import { inject } from '@angular/core';
import {
  ActivatedRouteSnapshot,
  CanActivateFn,
  Router
} from '@angular/router';

import { PermissionService } from '../services/permission.service';

export const permissionGuard: CanActivateFn = (
  route: ActivatedRouteSnapshot
) => {

  const permissionService = inject(PermissionService);
  const router = inject(Router);

  const requiredPermission =
    route.data['permission'] as string | undefined;

  if (!requiredPermission) {
    return true;
  }

  if (permissionService.hasPermission(requiredPermission)) {
    return true;
  }

  console.warn(
    `Access denied. Required permission: ${requiredPermission}`
  );

  // Prevent redirect loop when dashboard permission is missing.
  if (route.routeConfig?.path === 'dashboard') {
    return router.createUrlTree(['/login']);
  }

  return router.createUrlTree(['/dashboard']);
};
