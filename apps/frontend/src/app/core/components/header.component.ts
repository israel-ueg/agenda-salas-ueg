import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../auth/auth.service';
import { HeaderComponent as UiHeaderComponent } from '../../shared/components/layout/header.component';
import { ButtonComponent } from '../../shared/components/ui/button.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule, RouterLink, UiHeaderComponent, ButtonComponent],
  template: `
    <ui-header
      [showMenuToggle]="showSidebarToggle()"
      [showMobileMenu]="authService.isAuth()"
      [sidebarCollapsed]="sidebarCollapsed()"
      [toggleTitle]="sidebarCollapsed() ? 'Expandir menu lateral' : 'Recolher menu lateral'"
      (menuToggle)="menuToggle.emit()"
    >
      @if (!authService.isAuth()) {
        <a logo routerLink="/" class="flex items-center gap-2 font-bold text-lg text-primary hover:text-primary-hover transition-colors">
          <svg class="w-6 h-6 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
          </svg>
          <span class="truncate">UEG Secure Portal</span>
        </a>
      }

      <nav actions class="flex items-center gap-4">
        @if (authService.isAuth()) {
          <div class="flex items-center gap-4">
            <div class="text-right">
              <div class="text-xs font-semibold text-[#0F172A] leading-tight">
                {{ authService.currentUser()?.nome }}
              </div>
              <span class="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded-full bg-[#4F46E5] text-white">
                {{ authService.hasRole('users:read') ? 'ADMIN' : 'USUÁRIO' }}
              </span>
            </div>

            <button
              type="button"
              (click)="logout()"
              class="h-8 px-3 rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] hover:text-[#E11D48] hover:border-[#FECDD3] text-xs font-medium text-[#475569] flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"></path>
              </svg>
              <span>Sair</span>
            </button>
          </div>
        } @else {
          <div class="flex items-center gap-2">
            <a routerLink="/login" ui-button variant="ghost">Entrar</a>
            <a routerLink="/register" ui-button variant="default">Cadastrar</a>
          </div>
        }
      </nav>
    </ui-header>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HeaderComponent {
  readonly authService = inject(AuthService);
  readonly showSidebarToggle = input<boolean>(false);
  readonly sidebarCollapsed = input<boolean>(false);
  readonly menuToggle = output<void>();

  logout(): void {
    this.authService.logout();
  }
}
