import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { DashboardResumoDto } from '@repo/utils';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Operation } from '../auth/permissions/operation.decorator';
import { DashboardService } from './dashboard.service';

@ApiBearerAuth('JWT-auth')
@ApiTags('dashboard')
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboardService: DashboardService) {}

  @Get('resumo')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @Operation('reservas:read')
  @ApiOperation({
    summary: 'Resumo do painel inicial',
    description:
      'Retorna indicadores de salas ativas, salas livres no momento, agenda confirmada do dia e top 5 salas mais reservadas no mês corrente.',
  })
  @ApiResponse({
    status: HttpStatus.OK,
    description: 'Resumo do painel obtido com sucesso.',
  })
  async obterResumo(): Promise<DashboardResumoDto> {
    return this.dashboardService.obterResumo();
  }
}
