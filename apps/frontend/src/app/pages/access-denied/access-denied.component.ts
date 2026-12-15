import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-access-denied',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 font-sans">
      <div class="w-full max-w-[384px] bg-white border border-[#E2E8F0] rounded-2xl p-7 shadow-xs text-center">
        <div class="flex items-center justify-center gap-2.5 mb-5">
          <div class="w-9 h-9 rounded-[10px] bg-[#4F46E5] flex items-center justify-center text-white shrink-0">
            <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <rect width="20" height="14" x="2" y="3" rx="2" />
              <line x1="8" x2="16" y1="21" y2="21" />
              <line x1="12" x2="12" y1="17" y2="21" />
            </svg>
          </div>
          <span class="text-sm font-bold tracking-tight text-[#0F172A]">UEG LABS</span>
        </div>

        <div class="w-12 h-12 bg-[#FFF1F2] text-[#E11D48] rounded-xl flex items-center justify-center mx-auto mb-4">
          <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"></path>
          </svg>
        </div>

        <h1 class="text-xl font-bold text-[#0F172A] tracking-tight">
          Acesso Negado
        </h1>
        <p class="text-xs text-[#64748B] mt-1.5 mb-6 leading-relaxed">
          Você precisa estar logado e possuir as permissões adequadas para acessar esta página.
        </p>

        <a
          routerLink="/login"
          class="w-full h-10 bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] text-white text-sm font-medium rounded-lg shadow-xs transition-colors flex items-center justify-center cursor-pointer"
        >
          Ir para o Login
        </a>
      </div>

      <p class="mt-6 text-[11px] text-[#94A3B8] text-center">
        Universidade Estadual de Goiás • Gestão de Laboratórios
      </p>
    </div>
  `
})
export class AccessDeniedComponent {}
