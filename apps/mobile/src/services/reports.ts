import { CreateReportRequest } from '@animavita/types';

import client from './http-client';

export const createReport = (report: CreateReportRequest) => {
  return client.post<{ id: string }>('/reports', report);
};
