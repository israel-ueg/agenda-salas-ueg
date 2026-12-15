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
        <a logo routerLink="/" class="flex items-center gap-2 font-bold text-sm tracking-tight text-[#0F172A] hover:text-[#4F46E5] transition-colors">
          <div class="w-8 h-8 rounded-[10px] bg-[#4F46E5] flex items-center justify-center text-white shrink-0">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="20" height="14" x="2" y="3" rx="2" />
              <line x1="8" x2="16" y1="21" y2="21" />
              <line x1="12" x2="12" y1="17" y2="21" />
            </svg>
          </div>
          <span class="truncate">UEG LABS</span>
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
              class="h-8 px-3 rounded-lg bg-white hover:bg-[#F8FAFC] hover:text-[#E11D48] text-xs font-medium text-[#475569] flex items-center gap-1.5 transition-colors cursor-pointer"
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
