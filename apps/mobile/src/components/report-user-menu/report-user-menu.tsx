import { AdoptionRequestResponse } from '@animavita/types';
import { useState } from 'react';

import { ActionsMenu } from '@/components/actions-menu/actions-menu';
import { ReportSheet } from '@/components/report-sheet/report-sheet';
import useLocale from '@/hooks/use-locale';

type ReportUserMenuProps = {
  user: Pick<AdoptionRequestResponse['adopter'], 'id' | 'deleted'>;
};

export const ReportUserMenu = ({ user }: ReportUserMenuProps) => {
  const { t } = useLocale();
  const [isReporting, setIsReporting] = useState(false);

  if (user.deleted) return null;

  return (
    <>
      <ActionsMenu
        items={[
          { label: t('REPORT.ACTION'), icon: 'flag-outline', onPress: () => setIsReporting(true) },
        ]}
      />
      <ReportSheet
        target={isReporting ? { type: 'user', id: user.id } : null}
        onClose={() => setIsReporting(false)}
      />
    </>
  );
};
