import { Controller } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createCrudController } from '../common/crud/create-crud-controller';
import { ReservasService } from './reservas.service';
import { reservaCrudConfig } from './reserva.config';

const BaseCrudController = createCrudController(reservaCrudConfig);

@ApiBearerAuth('JWT-auth')
@ApiTags('reservas')
@Controller('reservas')
export class ReservasController extends BaseCrudController {
  constructor(service: ReservasService) {
    super(service);
  }
}
