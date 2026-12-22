import { Report, ReportTarget } from '../../domain/report/report';

export const REPORT_REPOSITORY = 'REPORT_REPOSITORY';

export default interface ReportRepository {
  exists(reporterId: string, target: ReportTarget): Promise<boolean>;
  store(report: Report): Promise<{ id: string }>;
}
