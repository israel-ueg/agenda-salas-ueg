import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { DashboardResumoDto } from '@repo/utils';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class DashboardService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = environment.apiUrl;

  getResumo(): Observable<DashboardResumoDto> {
    return this.http.get<DashboardResumoDto>(`${this.apiUrl}/dashboard/resumo`);
  }
}
