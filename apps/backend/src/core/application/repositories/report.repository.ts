import { Report, ReportTarget } from '../../domain/report/report';

export const REPORT_REPOSITORY = 'REPORT_REPOSITORY';

export default interface ReportRepository {
  getByReporterAndTarget(
    reporterId: string,
    target: ReportTarget,
  ): Promise<Report | null>;
  store(report: Report): Promise<Report>;
}
