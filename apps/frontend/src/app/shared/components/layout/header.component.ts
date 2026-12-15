import { Component, input, output } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ui-header',
  standalone: true,
  imports: [CommonModule],
  template: `
    <header class="h-14 bg-white border-b border-[#E2E8F0] px-6 flex items-center justify-end sticky top-0 z-10 shrink-0">
      <!-- Sidebar Toggle (rendered when showMenuToggle is true) -->
      @if (showMenuToggle()) {
        <button
          type="button"
          data-testid="header-sidebar-toggle"
          (click)="menuToggle.emit()"
          [attr.title]="toggleTitle()"
          [attr.aria-label]="toggleTitle()"
          [attr.aria-expanded]="!sidebarCollapsed()"
          class="mr-3 inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="h-4 w-4" aria-hidden="true">
            <rect width="18" height="18" x="3" y="3" rx="2" />
            <path d="M9 3v18" />
          </svg>
        </button>
      } @else if (showMobileMenu()) {
        <button
          type="button"
          (click)="menuToggle.emit()"
          title="Abrir menu"
          aria-label="Abrir menu"
          class="mr-auto inline-flex md:hidden h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white hover:bg-[#F8FAFC] text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
        >
          <svg class="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      }

      <!-- Logo Area -->
      <div class="flex items-center gap-2">
        <ng-content select="[logo]"></ng-content>
      </div>

      <!-- Spacer -->
      <div class="flex-1">
        <ng-content select="[center]"></ng-content>
      </div>

      <!-- Actions -->
      <div class="flex items-center gap-4">
        <ng-content select="[actions]"></ng-content>
      </div>
    </header>
  `
})
export class HeaderComponent {
  showMenuToggle = input<boolean>(true);
  showMobileMenu = input<boolean>(false);
  sidebarCollapsed = input<boolean>(false);
  toggleTitle = input<string>('Alternar menu lateral');
  menuToggle = output<void>();
}
