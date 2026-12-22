import React, { useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { useTranslation } from 'react-i18next';
import '../../i18n';
import { useLogout } from '../../data/hooks/useAuthMutations';
import { useClientMeQuery, type ClientMe } from '../../data/hooks/useClientMeQuery';
import { useUnitPreferences } from '../../store/client-preferences.store';
import { weightUnitLabel } from '../../utils/units';
import { useMobileTheme } from '../../theme/theme';
import { InfoButton, StatSquare } from '../../theme/primitives';
import { filterActivePhotos } from '../../screens/client/client-measures.helpers';
import { OverlayBackHeader } from './client-shell.primitives';
import { ProfileAvatarButton, ProfileIdentityFields, ProfileMeasureStat } from './InlineProfileField';
import { ClientProfileNoteSheet } from './ClientProfileNoteSheet';
import { useClientShellStyles } from './client-shell.styles';
import { useUpdateOwnProfileMutation } from './use-client-profile';

type NoteKey = 'allergies' | 'considerations' | 'injuries';

const NOTE_LABEL: Record<NoteKey, string> = {
  allergies: 'mobile.client.profile.allergies',
  considerations: 'mobile.client.profile.considerations',
  injuries: 'mobile.client.profile.injuries',
};

export function ProfilePanel(props: { onClose: () => void; onOpenMeasures: () => void }): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const s = useClientShellStyles();
  const { data: client, isLoading, refetch } = useClientMeQuery();
  const logout = useLogout();
  const saveNote = useUpdateOwnProfileMutation();
  const [note, setNote] = useState<NoteKey | null>(null);
  if (isLoading) {
    return (
      <View style={s.sidePanel}>
        <OverlayBackHeader onClose={props.onClose} />
        <View style={s.centered}>
          <ActivityIndicator color={theme.accent} />
        </View>
      </View>
    );
  }
  if (!client) {
    return (
      <View style={s.sidePanel}>
        <OverlayBackHeader onClose={props.onClose} />
        <View style={[s.centered, { gap: 12 }]}>
          <Text style={s.fieldValue}>{t('mobile.error.title')}</Text>
          <Pressable onPress={() => void refetch()} style={s.logoutBtn}>
            <Text style={s.logoutBtnText}>{t('mobile.error.retry')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }
  return (
    <View style={s.sidePanel}>
      <OverlayBackHeader onClose={props.onClose} />
      <ScrollView contentContainerStyle={s.panelContent} keyboardShouldPersistTaps={'handled'}>
        <ProfileHero client={client} t={t} />
        <ProfileIdentityFields client={client} />
        <View style={s.statGrid}>
          <ProfileMeasureStat
            client={client}
            label={t('mobile.client.profile.waist')}
            measure={'waistCm'}
            variant={'square'}
          />
          <ProfileMeasureStat client={client} label={t('mobile.client.profile.hip')} measure={'hipCm'} variant={'square'} />
          <StatSquare label={'FC Max'} value={client.fcMax} />
          <StatSquare label={'FC Res'} value={client.fcRest} />
        </View>
        <View style={{ flexDirection: 'row', gap: 16, marginTop: 8 }}>
          <View style={{ flex: 1, gap: 16 }}>
            <ObjectivesSection client={client} t={t} />
            <ProgressPhotosSection
              onUpload={props.onOpenMeasures}
              photos={filterActivePhotos(client.progressPhotos ?? [])}
            />
          </View>
          <View style={{ flex: 1, gap: 12 }}>
            {client.fitnessLevel ? (
              <View>
                <Text style={s.sectionLabel}>{t('mobile.client.profile.fitnessLevel')}</Text>
                <View style={[s.fieldCard, { alignItems: 'center', marginTop: 6 }]}>
                  <Text style={s.fieldValue}>{client.fitnessLevel}</Text>
                </View>
              </View>
            ) : null}
            <InfoButton label={t('mobile.client.profile.considerations')} onPress={() => setNote('considerations')} />
            <InfoButton label={t('mobile.client.profile.allergies')} onPress={() => setNote('allergies')} />
            <InfoButton label={t('mobile.client.profile.injuries')} onPress={() => setNote('injuries')} />
          </View>
        </View>
        <MedicalSection client={client} />
        {client.notes ? <NotesSection notes={client.notes} t={t} /> : null}
        <Pressable onPress={logout} style={s.logoutBtn}>
          <Text style={s.logoutBtnText}>{t('mobile.shell.logout')}</Text>
        </Pressable>
      </ScrollView>
      <ClientProfileNoteSheet
        onClose={() => setNote(null)}
        onSave={(value) => saveHealthNote(saveNote.mutateAsync, note, value)}
        title={note ? t(NOTE_LABEL[note]) : ''}
        value={note ? client[note] : null}
        visible={note !== null}
      />
    </View>
  );
}

function ProfileHero(props: { client: ClientMe; t: (k: string) => string }): React.JSX.Element {
  const s = useClientShellStyles();
  const { weightUnit } = useUnitPreferences();
  return (
    <View style={s.profileHero}>
      <ProfileAvatarButton client={props.client} />
      <View style={s.heroInfo}>
        <Text style={s.heroName}>{`${props.client.firstName} ${props.client.lastName}`}</Text>
        <View style={s.heroStatusRow}>
          <View style={s.heroStatusDot} />
          <Text style={s.heroStatusText}>{props.t('mobile.client.profile.active')}</Text>
        </View>
      </View>
      <View style={s.profileStatsRow}>
        <ProfileMeasureStat
          client={props.client}
          label={props.t('mobile.client.profile.height')}
          measure={'heightCm'}
          variant={'hero'}
        />
        <ProfileMeasureStat
          client={props.client}
          label={`${props.t('mobile.client.profile.weight')} (${weightUnitLabel(weightUnit)})`}
          measure={'weightKg'}
          variant={'hero'}
        />
      </View>
    </View>
  );
}

function ObjectivesSection(props: { client: ClientMe; t: (k: string) => string }): React.JSX.Element {
  const s = useClientShellStyles();
  return (
    <View style={s.sectionCard}>
      <Text style={s.sectionLabel}>{props.t('mobile.client.profile.objective')}</Text>
      <View style={s.objectivePill}>
        <Text style={s.objectivePillText}>{props.client.objective ?? '–'}</Text>
      </View>
      {props.client.secondaryObjectives.length > 0 && (
        <View style={s.chipRow}>
          {props.client.secondaryObjectives.map((obj) => (
            <View key={obj} style={s.chip}>
              <Text style={s.chipText}>{obj}</Text>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function ProgressPhotosSection(props: { onUpload: () => void; photos: ClientMe['progressPhotos'] }): React.JSX.Element {
  const { t } = useTranslation();
  const s = useClientShellStyles();
  if (props.photos.length === 0) {
    return (
      <View style={s.photoEmptyCard} testID={'profile-photos-empty'}>
        <Text style={s.sectionLabel}>{t('mobile.client.profile.photos')}</Text>
        <Text style={s.photoEmptyText}>{t('mobile.client.profile.photosEmpty')}</Text>
        <Pressable accessibilityRole={'button'} onPress={props.onUpload} style={s.photoUploadBtn}>
          <Text style={s.photoUploadBtnText}>{t('mobile.client.profile.uploadFirstPhoto')}</Text>
        </Pressable>
      </View>
    );
  }
  return (
    <>
      <Pressable onPress={props.onUpload} style={s.photoBtn}>
        <Text style={{ fontSize: 24 }}>{'🖼️'}</Text>
        <Text style={s.photoBtnText}>{t('mobile.client.profile.photos')}</Text>
      </Pressable>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={s.photosRow}>
        {props.photos.map((photo) => (
          <Image key={photo.id} source={{ uri: photo.imageUrl }} style={s.photoThumb} />
        ))}
      </ScrollView>
    </>
  );
}

function MedicalSection(props: { client: ClientMe }): React.JSX.Element {
  const { t } = useTranslation();
  const { theme } = useMobileTheme();
  const s = useClientShellStyles();
  const hasAny = props.client.injuries || props.client.allergies || props.client.considerations;
  if (!hasAny) return <View />;
  return (
    <View style={s.sectionCard}>
      {props.client.injuries ? (
        <MedicalRow color={theme.red} label={t('mobile.client.profile.injuries')} value={props.client.injuries} />
      ) : null}
      {props.client.allergies ? (
        <MedicalRow color={theme.orange} label={t('mobile.client.profile.allergies')} value={props.client.allergies} />
      ) : null}
      {props.client.considerations ? (
        <MedicalRow
          color={theme.accentText}
          label={t('mobile.client.profile.considerations')}
          value={props.client.considerations}
        />
      ) : null}
    </View>
  );
}

function MedicalRow(props: { color: string; label: string; value: string }): React.JSX.Element {
  const s = useClientShellStyles();
  return (
    <View style={s.medicalRow}>
      <View style={[s.medicalDot, { backgroundColor: props.color }]} />
      <View style={s.medicalInfo}>
        <Text style={s.medicalLabel}>{props.label}</Text>
        <Text style={s.medicalValue}>{props.value}</Text>
      </View>
    </View>
  );
}

function saveHealthNote(
  mutate: ReturnType<typeof useUpdateOwnProfileMutation>['mutateAsync'],
  key: NoteKey | null,
  value: string | null,
): Promise<unknown> {
  if (key === 'allergies') return mutate({ allergies: value });
  if (key === 'considerations') return mutate({ considerations: value });
  if (key === 'injuries') return mutate({ injuries: value });
  return Promise.resolve();
}

function NotesSection(props: { notes: string; t: (k: string) => string }): React.JSX.Element {
  const s = useClientShellStyles();
  return (
    <View style={s.notesCard}>
      <Text style={s.sectionLabel}>{props.t('mobile.client.profile.notes')}</Text>
      <Text style={s.notesText}>{props.notes}</Text>
    </View>
  );
}
