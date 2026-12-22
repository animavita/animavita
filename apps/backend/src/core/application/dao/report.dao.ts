export const REPORT_DAO = 'REPORT_DAO';

export interface ReportDao {
  getReportedPetIds(reporterId: string): Promise<string[]>;
}
