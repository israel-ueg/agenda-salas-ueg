import { Component, inject, signal, OnInit } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';

@Component({
  selector: 'app-reset-password',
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
          Nova Senha
        </h1>
        @if (invalidToken()) {
          <p class="mt-1 mb-6 text-center text-xs font-medium text-[#E11D48]">
            Link inválido ou expirado.
          </p>
        } @else if (successMsg()) {
          <p class="mt-1 mb-6 text-center text-xs font-medium text-[#10B981]">
            {{ successMsg() }}
          </p>
        } @else {
          <p class="mt-1 mb-6 text-center text-xs text-[#64748B]">
            Defina sua nova senha de acesso
          </p>
        }

        @if (invalidToken()) {
          <a
            routerLink="/forgot-password"
            class="w-full h-10 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg shadow-xs transition-colors flex items-center justify-center cursor-pointer"
          >
            Solicitar novo link
          </a>
        } @else if (successMsg()) {
          <a
            routerLink="/login"
            class="w-full h-10 bg-[#4F46E5] hover:bg-[#4338CA] text-white text-sm font-medium rounded-lg shadow-xs transition-colors flex items-center justify-center cursor-pointer"
          >
            Fazer Login
          </a>
        } @else {
          <form [formGroup]="resetForm" (ngSubmit)="onSubmit()">
            <div>
              <label for="newPassword" class="block text-xs font-semibold text-[#334155] mb-1.5">
                Nova Senha
              </label>
              <div class="relative">
                <input
                  id="newPassword"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="newPassword"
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
                <p class="mt-1.5 text-xs font-medium text-[#E11D48]">{{ errorMsg() }}</p>
              } @else if (resetForm.controls.newPassword.touched && resetForm.controls.newPassword.invalid) {
                <p class="mt-1.5 text-xs font-medium text-[#E11D48]">
                  A senha deve ter no mínimo 6 caracteres.
                </p>
              }
            </div>

            <button
              type="submit"
              [disabled]="resetForm.invalid || isLoading()"
              class="w-full h-10 mt-5 bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg shadow-xs transition-colors flex items-center justify-center cursor-pointer"
            >
              @if (isLoading()) {
                <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                  <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                  <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Salvando...
              } @else {
                Salvar Nova Senha
              }
            </button>
          </form>
        }

        <p class="text-center text-xs text-[#64748B] mt-6">
          Lembrou a senha?<a routerLink="/login" class="font-semibold text-[#4F46E5] hover:text-[#4338CA] ml-1">Voltar</a>
        </p>
      </div>

      <p class="mt-6 text-[11px] text-[#94A3B8] text-center">
        Universidade Estadual de Goiás • Gestão de Laboratórios
      </p>
    </div>
  `
})
export class ResetPasswordComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  resetForm = this.fb.group({
    newPassword: ['', [Validators.required, Validators.minLength(6)]]
  });

  token = '';
  isLoading = signal(false);
  errorMsg = signal('');
  successMsg = signal('');
  invalidToken = signal(false);
  showPassword = signal(false);

  togglePasswordVisibility(): void {
    this.showPassword.update((v) => !v);
  }

  ngOnInit() {
    this.token = this.route.snapshot.queryParamMap.get('token') || '';
    if (!this.token) {
      this.invalidToken.set(true);
    }
  }

  onSubmit() {
    if (this.resetForm.valid && this.token) {
      this.isLoading.set(true);
      this.errorMsg.set('');
      
      const { newPassword } = this.resetForm.value;
      
      this.authService.resetPassword({ token: this.token, newPassword }).subscribe({
        next: (res) => {
          this.successMsg.set(res.message);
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
