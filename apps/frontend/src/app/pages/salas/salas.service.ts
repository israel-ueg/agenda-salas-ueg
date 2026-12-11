import { Injectable } from '@angular/core';
import { SalaDto } from '@repo/utils';
import { GenericCrudService } from '../../core/crud/generic-crud.service';

@Injectable({
  providedIn: 'root',
})
export class SalasService extends GenericCrudService<SalaDto> {
  constructor() {
    super('salas');
  }
}
