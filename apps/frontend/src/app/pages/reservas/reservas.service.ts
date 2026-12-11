import { Injectable } from '@angular/core';
import { ReservaDto } from '@repo/utils';
import { GenericCrudService } from '../../core/crud/generic-crud.service';

@Injectable({
  providedIn: 'root',
})
export class ReservasService extends GenericCrudService<ReservaDto> {
  constructor() {
    super('reservas');
  }
}
