import { useMutation } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { useToast } from 'native-base';

import useLocale from '@/hooks/use-locale';
import { createReport } from '@/services/reports';

type UseReportProps = {
  onDone?: () => void;
};

export const useReport = ({ onDone }: UseReportProps = {}) => {
  const { t } = useLocale();
  const toast = useToast();

  const notify = (key: string) =>
    toast.show({ title: t(key), placement: 'bottom', duration: 3000 });

  const mutation = useMutation({
    mutationFn: createReport,
    onSuccess: () => {
      notify('REPORT.SENT');
      onDone?.();
    },
    onError: (error) => {
      if (isAxiosError(error) && error.response?.status === 409) {
        notify('REPORT.ALREADY_REPORTED');
        onDone?.();
        return;
      }

      notify('REPORT.ERROR');
    },
    retry: false,
  });

  return {
    report: mutation.mutate,
    isReporting: mutation.isPending,
  };
};
