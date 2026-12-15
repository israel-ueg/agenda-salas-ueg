import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'ui-shell',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="min-h-screen h-screen w-full bg-[#F8FAFC] text-[#0F172A] flex font-sans overflow-hidden">
      <!-- Sidebar Navigation -->
      <ng-content select="ui-sidebar, app-sidebar, [shell-sidebar]"></ng-content>

      <!-- Main Column: Topbar + Content -->
      <div class="flex flex-1 flex-col min-w-0 min-h-0 overflow-hidden">
        <ng-content select="ui-header, app-header, [shell-header]"></ng-content>

        <main class="flex-1 overflow-y-auto focus:outline-none">
          <ng-content></ng-content>
        </main>
      </div>
    </div>
  `
})
export class ShellComponent {}
