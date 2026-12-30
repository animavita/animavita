import { CreateReportRequest } from '@animavita/types';
import { IsOptional, IsString } from 'class-validator';

export class CreateReportDto implements CreateReportRequest {
  target: CreateReportRequest['target'];

  reason: CreateReportRequest['reason'];

  @IsOptional()
  @IsString()
  comment?: string;
}
