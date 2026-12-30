import { CreateReportRequest, CreateReportResponse } from '@animavita/types';

import client from './http-client';

export const createReport = (report: CreateReportRequest) => {
  return client.post<CreateReportResponse>('/reports', report);
};
