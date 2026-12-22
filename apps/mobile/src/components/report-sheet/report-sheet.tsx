import {
  REPORT_COMMENT_MAX_LENGTH,
  ReportReason,
  ReportReasonType,
  ReportTargetType,
} from '@animavita/types';
import { reportValidationSchema } from '@animavita/validation-schemas';
import { joiResolver } from '@hookform/resolvers/joi';
import { Actionsheet, Box, Button, FormControl, Radio, Text, VStack } from 'native-base';
import React, { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';

import { RHFInput } from '@/components/react-hook-form/native-base';
import useLocale from '@/hooks/use-locale';
import { useReport } from '@/hooks/use-report/use-report';

type ReportForm = {
  reason: ReportReasonType | '';
  comment: string;
};

type ReportSheetProps = {
  target: { type: ReportTargetType; id: string } | null;
  onClose: () => void;
  onReported?: (targetId: string) => void;
};

const REASONS = Object.values(ReportReason);

export const ReportSheet = ({ target, onClose, onReported }: ReportSheetProps) => {
  const { t } = useLocale();
  const form = useForm<ReportForm>({
    resolver: joiResolver(reportValidationSchema),
    mode: 'onChange',
    defaultValues: { reason: '', comment: '' },
  });
  const { report, isReporting } = useReport({
    onDone: () => {
      if (target) onReported?.(target.id);
      onClose();
    },
  });

  useEffect(() => {
    if (target) form.reset();
  }, [target, form]);

  const submit = ({ reason, comment }: ReportForm) => {
    if (!target || !reason) return;
    report({ target, reason, comment: comment.trim() || undefined });
  };

  return (
    <Actionsheet isOpen={!!target} onClose={onClose}>
      <Actionsheet.Content>
        <Box width="100%" paddingX={4}>
          <Text fontSize="lg" fontWeight="bold" marginBottom={4}>
            {t(target?.type === 'pet' ? 'REPORT.TITLE_PET' : 'REPORT.TITLE_USER')}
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
                      {REASONS.map((reason) => (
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
      </Actionsheet.Content>
    </Actionsheet>
  );
};
