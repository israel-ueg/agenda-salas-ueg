import { Module, OnModuleInit } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RESERVAS_GERENCIAR_TODAS_ROLE } from '@repo/utils';
import { RolesCatalog } from '../auth/permissions/roles-catalog';
import { Reserva } from './entities/reserva.entity';
import { ReservasService } from './reservas.service';
import { ReservasController } from './reservas.controller';

@Module({
  imports: [TypeOrmModule.forFeature([Reserva])],
  controllers: [ReservasController],
  providers: [ReservasService],
  exports: [ReservasService],
})
export class ReservasModule implements OnModuleInit {
  onModuleInit(): void {
    RolesCatalog.register(RESERVAS_GERENCIAR_TODAS_ROLE);
  }
}
