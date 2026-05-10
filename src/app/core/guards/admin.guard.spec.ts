import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { BehaviorSubject } from 'rxjs';
import { User } from '../models';
import { AuthService } from '../services/auth.service';
import { AdminGuard } from './admin.guard';

describe('AdminGuard', () => {
  let currentUser: BehaviorSubject<User | null>;
  let guard: AdminGuard;
  let router: jasmine.SpyObj<Router>;

  beforeEach(() => {
    currentUser = new BehaviorSubject<User | null>(null);
    router = jasmine.createSpyObj<Router>('Router', ['createUrlTree']);
    router.createUrlTree.and.returnValue({ redirected: true } as any);

    TestBed.configureTestingModule({
      providers: [
        AdminGuard,
        { provide: AuthService, useValue: { currentUser$: currentUser.asObservable() } },
        { provide: Router, useValue: router }
      ]
    });

    guard = TestBed.inject(AdminGuard);
  });

  it('allows admins', (done) => {
    currentUser.next({
      userId: 1,
      fullName: 'Admin',
      email: 'admin@example.com',
      role: 'ADMIN',
      active: true,
      subscriptionPlan: 'PREMIUM'
    });

    guard.canActivate().subscribe((result) => {
      expect(result).toBeTrue();
      done();
    });
  });

  it('redirects non-admin users to dashboard', (done) => {
    currentUser.next({
      userId: 2,
      fullName: 'User',
      email: 'user@example.com',
      role: 'USER',
      active: true,
      subscriptionPlan: 'FREE'
    });

    guard.canActivate().subscribe((result) => {
      expect(result).toEqual({ redirected: true } as any);
      expect(router.createUrlTree).toHaveBeenCalledWith(['/dashboard']);
      done();
    });
  });
});
