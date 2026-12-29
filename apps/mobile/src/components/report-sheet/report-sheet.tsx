import {
  CreateReportRequest,
  REPORT_COMMENT_MAX_LENGTH,
  REPORT_REASONS,
  ReportReasonType,
} from '@animavita/types';
import { reportValidationSchema } from '@animavita/validation-schemas';
import { joiResolver } from '@hookform/resolvers/joi';
import { Actionsheet, Box, Button, FormControl, Radio, Text, VStack } from 'native-base';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';

import { RHFInput } from '@/components/react-hook-form/native-base';
import useLocale from '@/hooks/use-locale';
import { useReport } from '@/hooks/use-report/use-report';

type ReportForm = {
  reason: ReportReasonType;
  comment: string;
};

type ReportTarget = CreateReportRequest['target'];

type ReportSheetProps = {
  target: ReportTarget | null;
  onClose: () => void;
  onReported?: (targetId: string) => void;
};

export const ReportSheet = ({ target, onClose, onReported }: ReportSheetProps) => (
  <Actionsheet isOpen={!!target} onClose={onClose}>
    <Actionsheet.Content>
      {target && <ReportFormContent target={target} onClose={onClose} onReported={onReported} />}
    </Actionsheet.Content>
  </Actionsheet>
);

const ReportFormContent = ({
  target,
  onClose,
  onReported,
}: ReportSheetProps & { target: ReportTarget }) => {
  const { t } = useLocale();
  const form = useForm<ReportForm>({
    resolver: joiResolver(reportValidationSchema),
    mode: 'onChange',
    defaultValues: { comment: '' },
  });
  const { report, isReporting } = useReport({
    onDone: () => {
      onReported?.(target.id);
      onClose();
    },
  });

  const submit = ({ reason, comment }: ReportForm) => {
    report({ target, reason, comment: comment || undefined });
  };

  return (
    <Box width="100%" paddingX={4}>
      <Text fontSize="lg" fontWeight="bold" marginBottom={4}>
        {t(target.type === 'pet' ? 'REPORT.TITLE_PET' : 'REPORT.TITLE_USER')}
      </Text>

      <VStack space={4}>
        <FormControl>
          <FormControl.Label>{t('REPORT.REASON_LABEL')}</FormControl.Label>
          <Controller
            control={form.control}
            name="reason"
            render={({ field }) => (
              <Radio.Group
                name="reason"
                accessibilityLabel={t('REPORT.REASON_LABEL')}
                value={field.value}
                onChange={field.onChange}
              >
                <VStack space={2}>
                  {REPORT_REASONS.map((reason) => (
                    <Radio key={reason} value={reason}>
                      {t(`REPORT.REASONS.${reason.toUpperCase()}`)}
                    </Radio>
                  ))}
                </VStack>
              </Radio.Group>
            )}
          />
        </FormControl>

        <RHFInput
          control={form.control}
          name="comment"
          label={t('REPORT.COMMENT_LABEL')}
          input={{
            accessibilityLabel: t('REPORT.COMMENT_LABEL'),
            placeholder: t('REPORT.COMMENT_PLACEHOLDER'),
            maxLength: REPORT_COMMENT_MAX_LENGTH,
            multiline: true,
            numberOfLines: 3,
          }}
        />

        <Button
          colorScheme="danger"
          size="lg"
          onPress={() => form.handleSubmit(submit)()}
          isLoading={isReporting}
          isDisabled={!form.formState.isValid}
        >
          {t('REPORT.SEND')}
        </Button>
      </VStack>
    </Box>
  );
};
