import { Component, inject, signal } from '@angular/core';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { parseAuthError } from '../../core/utils/error-handler.util';

@Component({
  selector: 'app-forgot-password',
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
          Recuperar Senha
        </h1>
        @if (successMsg()) {
          <p class="mt-1 mb-6 text-center text-xs text-[#10B981] font-medium">
            Link de recuperação enviado para o e-mail cadastrado
          </p>
        } @else {
          <p class="mt-1 mb-6 text-center text-xs text-[#64748B]">
            Enviaremos um link para o seu e-mail
          </p>
        }

        <form [formGroup]="forgotForm" (ngSubmit)="onSubmit()">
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
            @if (errorMsg()) {
              <p class="mt-1.5 text-[11px] font-medium text-[#E11D48]">{{ errorMsg() }}</p>
            } @else if (forgotForm.controls.email.touched && forgotForm.controls.email.invalid) {
              <p class="mt-1.5 text-[11px] font-medium text-[#E11D48]">
                @if (forgotForm.controls.email.hasError('required')) {
                  Informe seu e-mail institucional.
                } @else {
                  Informe um e-mail válido.
                }
              </p>
            }
          </div>

          <button
            type="submit"
            [disabled]="forgotForm.invalid || isLoading()"
            class="w-full h-10 mt-5 bg-[#4F46E5] hover:bg-[#4338CA] active:bg-[#3730A3] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-medium rounded-lg shadow-xs transition-colors flex items-center justify-center cursor-pointer"
          >
            @if (isLoading()) {
              <svg class="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
              </svg>
              Enviando...
            } @else {
              Enviar Link
            }
          </button>
        </form>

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
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);

  forgotForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  isLoading = signal(false);
  errorMsg = signal('');
  successMsg = signal('');

  onSubmit() {
    if (this.forgotForm.valid) {
      this.isLoading.set(true);
      this.errorMsg.set('');
      
      const { email } = this.forgotForm.value;
      
      this.authService.forgotPassword(email as string).subscribe({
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
