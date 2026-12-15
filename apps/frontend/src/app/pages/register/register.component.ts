import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 font-sans">
      <div class="w-full max-w-[384px] bg-white border border-[#E2E8F0] rounded-2xl p-7 shadow-xs">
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

        <h1 class="text-xl font-bold text-[#0F172A] text-center tracking-tight">
          Criar Conta
        </h1>
        <p class="text-xs text-[#64748B] text-center mt-1 mb-6">
          Preencha os dados para se cadastrar
        </p>

        <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
          <div class="space-y-4">
            <div>
              <label for="nome" class="block text-xs font-semibold text-[#334155] mb-1.5">
                Nome Completo
              </label>
              <input
                id="nome"
                type="text"
                formControlName="nome"
                placeholder="João da Silva"
                class="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
              />
            </div>

            <div>
              <label for="email" class="block text-xs font-semibold text-[#334155] mb-1.5">
                E-mail institucional
              </label>
              <input
                id="email"
                type="email"
                formControlName="email"
                placeholder="nome@ueg.br"
                class="w-full h-10 px-3 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
              />
            </div>

            <div>
              <label for="password" class="block text-xs font-semibold text-[#334155] mb-1.5">
                Senha
              </label>
              <div class="relative">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  placeholder="••••••••"
                  class="w-full h-10 pl-3 pr-10 text-sm bg-white border border-[#CBD5E1] rounded-lg text-[#0F172A] placeholder-[#94A3B8] focus:outline-none focus:border-[#4F46E5] focus:ring-2 focus:ring-[#4F46E5]/15 transition-all"
                />
                <button
                  type="button"
                  (click)="togglePasswordVisibility()"
                  [attr.aria-label]="showPassword() ? 'Ocultar senha' : 'Mostrar senha'"
                  [attr.aria-pressed]="showPassword()"
                  data-testid="toggle-password-visibility"
                  class="absolute inset-y-0 right-0 flex items-center pr-3 text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer"
                >
                  @if (showPassword()) {
                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
                      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
                      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
                      <path d="m2 2 20 20" />
                    </svg>
                  } @else {
                    <svg class="w-4 h-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  }
                </button>
              </div>
              @if (errorMsg()) {
                <p class="mt-1.5 text-[11px] font-medium text-[#E11D48]">{{ errorMsg() }}</p>
              }
              @if (successMsg()) {
                <p class="mt-1.5 text-[11px] font-medium text-[#10B981]">
                  {{ successMsg() }} Aguarde o administrador ativar sua conta para realizar o login.
                </p>
              }
            </div>
          </div>

          <button
            type="submit"
            [disabled]="registerForm.invalid || isLoading()"
            class="w-full h-10 mt-5 bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg shadow-xs transition-colors flex items-center justify-center cursor-pointer"
          >
            @if (isLoading()) {
              <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Criando conta...
            } @else {
              Cadastrar
            }
          </button>
        </form>

        <p class="text-center text-xs text-[#64748B] mt-6">
          Já tem uma conta?<a routerLink="/login" class="font-semibold text-[#4F46E5] hover:text-[#4338CA] ml-1">Faça login</a>
        </p>
      </div>

      <p class="mt-6 text-[11px] text-[#94A3B8] text-center">
        Universidade Estadual de Goiás • Gestão de Laboratórios
      </p>
    </div>
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  registerForm = this.fb.group({
    nome: ['', Validators.required],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  isLoading = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  showPassword = signal(false);

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  onSubmit() {
    if (this.registerForm.valid) {
      this.isLoading.set(true);
      this.errorMsg.set('');
      
      const { nome, email, password } = this.registerForm.value;
      
      this.authService.register({ nome, email, senha: password }).subscribe({
        next: () => {
          this.successMsg.set('Cadastro realizado com sucesso!');
          this.isLoading.set(false);
        },
        error: (err) => {
          this.errorMsg.set(parseAuthError(err));
          this.isLoading.set(false);
        }
      });
    }
  }
}
