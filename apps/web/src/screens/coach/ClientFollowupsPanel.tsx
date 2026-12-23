import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Button, Card, Field, Modal, TextField, colors, space } from '@trainerpro/ui';
import { createClientFollowupSchema, followupLocalDay } from '@trainerpro/shared';
import { createRequestId } from '../../data/api-client';
import { useClientFollowups, useCompleteClientFollowup } from '../../data/hooks/useClientFollowups';
import { useFormatDate } from '../../i18n/useFormatDate';

const DATE_TYPE = 'date' as const;

export function ClientFollowupsPanel({ clientId }: { clientId: string }) {
  const { t } = useTranslation();
  const { query, create } = useClientFollowups(clientId);
  const complete = useCompleteClientFollowup();
  const format = useFormatDate();
  const [open, setOpen] = useState(false);
  const [id, setId] = useState(createRequestId);
  const [dueDate, setDueDate] = useState(followupLocalDay);
  const [note, setNote] = useState('');
  const input = createClientFollowupSchema.safeParse({ id, dueDate, note });
  const save = () => {
    if (!input.success || create.isPending) return;
    create.mutate(input.data, {
      onSuccess: () => {
        setOpen(false);
        setNote('');
        setId(createRequestId());
      },
    });
  };
  const rows = query.data ?? [];
  const empty = !query.isLoading && !query.isError && rows.length === 0;
  return (
    <Card style={styles.form}>
      <Text style={styles.note}>{t('followups.title')}</Text>
      {empty ? (
        <View style={styles.row}>
          <Text style={styles.body}>{t('followups.empty')}</Text>
          <Button variant="secondary" label={t('followups.schedule')} onPress={() => setOpen(true)} />
        </View>
      ) : (
        <Button label={t('followups.schedule')} onPress={() => setOpen(true)} />
      )}
      {query.isLoading ? <Text>{t('common.loading')}</Text> : null}
      {query.isError ? <Button label={t('followups.retry')} onPress={() => void query.refetch()} /> : null}
      {rows.map((row) => (
        <View key={row.id} style={styles.row}>
          <View style={styles.body}>
            <Text style={styles.note}>{row.note}</Text>
            <Text>{format(`${row.dueDate}T12:00:00`)}</Text>
          </View>
          <Button
            variant="secondary"
            label={t('followups.complete')}
            accessibilityLabel={`${t('followups.complete')}: ${row.note}`}
            disabled={complete.isPending}
            loading={complete.isPending && complete.variables?.id === row.id}
            onPress={() => complete.mutate({ clientId, id: row.id })}
          />
        </View>
      ))}
      <Modal
        visible={open}
        title={t('followups.schedule')}
        closeLabel={t('common.close')}
        onClose={() => {
          if (!create.isPending) setOpen(false);
        }}
        footer={<Button label={t('followups.save')} onPress={save} loading={create.isPending} disabled={!input.success} />}
      >
        <View style={styles.form}>
          <Field label={t('followups.date')} required>
            <input
              type={DATE_TYPE}
              aria-label={t('followups.date')}
              value={dueDate}
              disabled={create.isPending}
              onChange={(event) => {
                setDueDate(event.target.value);
                setId(createRequestId());
              }}
              style={styles.dateInput}
            />
          </Field>
          <TextField
            label={t('followups.note')}
            value={note}
            multiline
            maxLength={500}
            disabled={create.isPending}
            onChangeText={(value) => {
              setNote(value);
              setId(createRequestId());
            }}
          />
        </View>
      </Modal>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm },
  body: { flex: 1, gap: space.xs },
  note: { color: colors.text, fontWeight: '600' },
  form: { gap: space.md },
  dateInput: {
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    backgroundColor: colors.surface,
  },
});
