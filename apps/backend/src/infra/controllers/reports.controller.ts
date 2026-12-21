import { CreateReportRequest } from '@animavita/types';
import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtPayload } from '../../auth/strategies/accessToken.strategy';
import { User } from '../../decorators/user.decorator';
import { AccessTokenGuard } from '../../guards/accessToken.guard';
import FileReport from '../../core/application/usecases/common/file-report/file-report';

@Controller('api/v1/reports')
export class ReportsController {
  constructor(private readonly fileReport: FileReport) {}

  @Post()
  @UseGuards(AccessTokenGuard)
  async create(
    @Body() { target, reason, comment }: CreateReportRequest,
    @User() { sub: userId }: JwtPayload,
  ) {
    return await this.fileReport.execute({ target, reason, comment }, userId);
  }
}
