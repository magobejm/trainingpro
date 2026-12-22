import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Image, Pressable, Text, View } from 'react-native';
import { Button, Modal, TextField, useToast } from '@trainerpro/ui';
import { useUserSettings } from '../data/hooks/useUserSettings';
import { adminSidebarIdentity } from './sidebar-identity';
import { SIDEBAR_SETTINGS_LABEL_KEY } from './sidebar-footer';
import { styles } from './SidebarUserPanel.styles';
import { AppearanceSettings } from './AppearanceSettings';
import { OnboardingUserEntry } from '../components/OnboardingGuide';
import { PasswordChangeForm } from '../screens/auth/PasswordChangeForm';
import { useRefreshOnboardingAfterMutation } from '../data/hooks/useOnboarding';

const GEAR_GLYPH = '\u2699\uFE0F';
const VARIANT_SECONDARY = 'secondary' as const;
const SIZE_SMALL = 'sm' as const;

type Props = {
  /** Solo el avatar (barra lateral de tablet); al pulsarlo se abre el mismo perfil. */
  compact?: boolean;
  email: string;
  fallbackName: string;
  /** Rol visible cuando el administrador aún no ha guardado nombre y apellidos. */
  roleLabel?: string;
  t: (key: string) => string;
};

export function SidebarUserPanel(props: Props): React.JSX.Element {
  useRefreshOnboardingAfterMutation();
  const vm = useSidebarUserPanelModel(props.email, props.fallbackName, props.roleLabel);
  return <SidebarUserPanelView {...vm} compact={props.compact} t={props.t} />;
}

function useSidebarUserPanelModel(email: string, fallbackName: string, roleLabel?: string) {
  const profile = useUserSettings(email);
  const toast = useToast();
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [form, setForm] = useState(profile.settings);
  const onOpen = () => {
    setForm(profile.settings);
    setIsOpen(true);
  };
  const onSave = async () => {
    await profile.saveSettings(form);
    setIsOpen(false);
    toast.success(t('app.user.modal.saved'));
  };
  const identity = roleLabel
    ? adminSidebarIdentity({
        firstName: profile.settings.firstName,
        lastName: profile.settings.lastName,
        roleLabel,
      })
    : null;
  return {
    avatarUrl: profile.avatarUrl,
    displayName: identity?.name ?? (profile.displayName.trim() || fallbackName),
    showEmail: identity?.emailVisible ?? true,
    form,
    isOpen,
    onClose: () => setIsOpen(false),
    onOpen,
    onSave,
    setForm,
  };
}

type ViewModel = ReturnType<typeof useSidebarUserPanelModel> & { compact?: boolean; t: (key: string) => string };

function SidebarUserPanelView(props: ViewModel): React.JSX.Element {
  if (props.compact) {
    return (
      <>
        <Pressable
          accessibilityLabel={props.t(SIDEBAR_SETTINGS_LABEL_KEY)}
          accessibilityRole="button"
          onPress={props.onOpen}
          style={styles.compactAvatar}
        >
          <View style={styles.avatarWrap}>
            <Image source={{ uri: props.avatarUrl }} style={styles.avatar} />
          </View>
        </Pressable>
        <EditProfileModal {...props} />
      </>
    );
  }
  return (
    <>
      <View style={styles.card}>
        <View style={styles.userTop}>
          <View style={styles.avatarWrap}>
            <Image source={{ uri: props.avatarUrl }} style={styles.avatar} />
          </View>
          <View style={styles.info}>
            <Text numberOfLines={1} style={styles.name}>
              {props.displayName}
            </Text>
            {props.showEmail ? <Text style={styles.email}>{props.form.email}</Text> : null}
          </View>
          <Pressable
            accessibilityLabel={props.t(SIDEBAR_SETTINGS_LABEL_KEY)}
            accessibilityRole="button"
            onPress={props.onOpen}
            style={styles.settingsButton}
          >
            <Text style={styles.gearIcon}>{GEAR_GLYPH}</Text>
            <Text style={styles.settingsLabel}>{props.t(SIDEBAR_SETTINGS_LABEL_KEY)}</Text>
          </Pressable>
        </View>
      </View>
      <EditProfileModal {...props} />
    </>
  );
}

function EditProfileModal(props: ViewModel): React.JSX.Element {
  const [passwordOpen, setPasswordOpen] = useState(false);
  return (
    <Modal
      closeLabel={props.t('common.close')}
      footer={
        <>
          <Button label={props.t('app.user.modal.cancel')} onPress={props.onClose} variant={VARIANT_SECONDARY} />
          <Button label={props.t('app.user.modal.save')} onPress={() => void props.onSave()} />
        </>
      }
      onClose={props.onClose}
      size="sm"
      title={props.t('app.user.modal.title')}
      visible={props.isOpen}
    >
      <View style={styles.modalBody}>
        <AvatarEditor {...props} />
        <ProfileFields {...props} />
        <Button
          label={props.t('auth.password.title')}
          onPress={() => setPasswordOpen((open) => !open)}
          variant={VARIANT_SECONDARY}
        />
        {passwordOpen ? <PasswordChangeForm /> : null}
        <AppearanceSettings />
        <OnboardingUserEntry onNavigate={props.onClose} />
      </View>
    </Modal>
  );
}

function AvatarEditor(props: ViewModel): React.JSX.Element {
  return (
    <View style={styles.avatarEditor}>
      <Image source={{ uri: props.form.avatarUrl ?? props.avatarUrl }} style={styles.avatarLarge} />
      <Button
        label={props.t('app.user.modal.avatar')}
        onPress={() => void pickAvatar(props)}
        size={SIZE_SMALL}
        variant={VARIANT_SECONDARY}
      />
    </View>
  );
}

async function pickAvatar(props: ViewModel): Promise<void> {
  const file = await pickImageFile();
  if (!file) {
    return;
  }
  const dataUrl = await readFileAsDataUrl(file);
  props.setForm((prev) => ({ ...prev, avatarUrl: dataUrl }));
}

function ProfileFields(props: ViewModel): React.JSX.Element {
  return (
    <View style={styles.fields}>
      <Field
        label={props.t('app.user.modal.email')}
        editable={false}
        onChange={(value) => props.setForm((prev) => ({ ...prev, email: value }))}
        value={props.form.email}
      />
      <Field
        label={props.t('app.user.modal.firstName')}
        onChange={(value) => props.setForm((prev) => ({ ...prev, firstName: value }))}
        value={props.form.firstName}
      />
      <Field
        label={props.t('app.user.modal.lastName')}
        onChange={(value) => props.setForm((prev) => ({ ...prev, lastName: value }))}
        value={props.form.lastName}
      />
    </View>
  );
}

function Field(props: { editable?: boolean; label: string; onChange: (value: string) => void; value: string }) {
  return (
    <TextField disabled={props.editable === false} label={props.label} onChangeText={props.onChange} value={props.value} />
  );
}

function pickImageFile(): Promise<File | null> {
  if (typeof document === 'undefined') {
    return Promise.resolve(null);
  }
  const input = document.createElement('input');
  input.accept = 'image/png,image/jpeg,image/webp';
  input.type = 'file';
  return new Promise((resolve) => {
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.click();
  });
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('avatar-read-error'));
    reader.readAsDataURL(file);
  });
}
