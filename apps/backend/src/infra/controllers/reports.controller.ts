import { CreateReportResponse } from '@animavita/types';
import {
  Body,
  Controller,
  Post,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import FileReport from '../../core/application/usecases/common/file-report/file-report';
import { CreateReportDto } from './dtos/create-report.dto';

@Controller('api/v1/reports')
@UsePipes(new ValidationPipe({ errorHttpStatusCode: 422 }))
export class ReportsController {
  constructor(private readonly fileReport: FileReport) {}

  @Post()
  @UseGuards(AccessTokenGuard)
  async create(
    @Body() body: CreateReportDto,
    @User() { sub: userId }: JwtPayload,
  ): Promise<CreateReportResponse> {
    const report = await this.fileReport.execute(body, userId);

    return { id: report.id };
  }
}
