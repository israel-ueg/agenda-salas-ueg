import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { SalasService } from './salas.service';
import { salaCrudConfig } from './sala.config';

const BaseCrudController = createCrudController(salaCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('salas')
@Controller('salas')
export class SalasController extends BaseCrudController {
  constructor(service: SalasService) {
    super(service);
  }
}
