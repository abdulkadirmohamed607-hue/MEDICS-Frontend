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

  // No permission required
  if (!requiredPermission) {
    return true;
  }

  // Check permission
  if (permissionService.hasPermission(requiredPermission)) {
    return true;
  }

  // Access denied
  console.warn(
    `Access denied. Required permission: ${requiredPermission}`
  );

  // Redirect user to dashboard
  return router.createUrlTree(['/dashboard']);
};