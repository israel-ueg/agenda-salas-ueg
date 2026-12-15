import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { signal } from '@angular/core';
import { describe, it, expect, beforeEach } from 'vitest';
import { App } from './app';
import { AuthService } from './core/auth/auth.service';

@Component({ selector: 'app-dummy', standalone: true, template: '' })
class DummyComponent {}

describe('App', () => {
  const mockAuthService = {
    isAuth: signal(false),
    currentUser: signal(null),
    hasRole: () => false,
    rolesLoaded: signal(false),
    logout: () => {},
  };

  beforeEach(async () => {
    localStorage.clear();
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1280,
    });

    await TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: 'login', component: DummyComponent },
          { path: 'register', component: DummyComponent },
          { path: 'forgot-password', component: DummyComponent },
          { path: 'reset-password', component: DummyComponent },
          { path: 'access-denied', component: DummyComponent },
        ]),
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should persist desktop sidebarCollapsed state in localStorage', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;

    expect(app.sidebarCollapsed()).toBe(false);
    app.toggleSidebar();
    expect(app.sidebarCollapsed()).toBe(true);
    expect(localStorage.getItem('ueg_sidebar_collapsed')).toBe('true');

    // Recreating App reads persisted state
    const fixture2 = TestBed.createComponent(App);
    expect(fixture2.componentInstance.sidebarCollapsed()).toBe(true);
  });

  it('should hide app-header on /login, /register, /forgot-password and /reset-password and show on other public routes', async () => {
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);

    for (const route of ['/login', '/register', '/forgot-password', '/reset-password']) {
      await router.navigateByUrl(route);
      fixture.detectChanges();
      expect(fixture.componentInstance.showPublicHeader()).toBe(false);
      expect(fixture.nativeElement.querySelector('app-header')).toBeNull();
    }

    await router.navigateByUrl('/access-denied');
    fixture.detectChanges();
    expect(fixture.componentInstance.showPublicHeader()).toBe(true);
    expect(fixture.nativeElement.querySelector('app-header')).not.toBeNull();
  });
});
