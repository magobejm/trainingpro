import React, { useRef, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useMobileTheme, useThemedStyles, type MobileTheme } from '../../theme/theme';

type Translate = (key: string, options?: Record<string, unknown>) => string;

export const BARCODE_TYPES = ['ean13', 'ean8', 'upc_a', 'upc_e'] as const;
export const BARCODE_PATTERN = /^\d{6,14}$/;

/** Camera barcode scanner with a manual-entry fallback (also used when the camera is unavailable, e.g. web). */
export function BarcodeScannerModal(props: {
  busy: boolean;
  message: string;
  onClose: () => void;
  onCode: (code: string) => void;
  onLabel?: () => void;
  t: Translate;
  visible: boolean;
}): React.JSX.Element {
  const { theme } = useMobileTheme();
  const local = useThemedStyles(createStyles);
  const [permission, requestPermission] = useCameraPermissions();
  const [manual, setManual] = useState('');
  const handled = useRef('');
  const onScanned = (code: string) => {
    if (props.busy || handled.current === code || !BARCODE_PATTERN.test(code)) return;
    handled.current = code;
    props.onCode(code);
  };
  const close = () => {
    handled.current = '';
    props.onClose();
  };
  const submitManual = () => {
    const code = manual.trim();
    if (BARCODE_PATTERN.test(code)) props.onCode(code);
  };
  return (
    <Modal animationType={'slide'} onRequestClose={close} visible={props.visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : Platform.OS === 'android' ? 'height' : undefined}
        style={local.root}
      >
        {permission?.granted ? (
          <CameraView
            barcodeScannerSettings={{ barcodeTypes: [...BARCODE_TYPES] }}
            onBarcodeScanned={(event) => onScanned(event.data)}
            style={local.camera}
          />
        ) : (
          <View style={local.camera}>
            <Text style={local.cameraText}>{props.t('client.nutrition.scanPermission')}</Text>
            <Pressable accessibilityRole="button" onPress={() => void requestPermission()} style={local.button}>
              <Text style={local.buttonText}>{props.t('client.nutrition.scanGrant')}</Text>
            </Pressable>
          </View>
        )}
        <View style={local.panel}>
          <Text style={local.text}>{props.busy ? props.t('client.nutrition.scanLooking') : props.message}</Text>
          <TextInput
            accessibilityLabel={props.t('client.nutrition.scanManual')}
            keyboardType={'number-pad'}
            onChangeText={setManual}
            onSubmitEditing={submitManual}
            placeholder={props.t('client.nutrition.scanManual')}
            placeholderTextColor={theme.textMuted}
            style={local.input}
            value={manual}
          />
          <View style={local.row}>
            <Pressable accessibilityRole="button" disabled={props.busy} onPress={submitManual} style={local.button}>
              <Text style={local.buttonText}>{props.t('client.nutrition.scanSearch')}</Text>
            </Pressable>
            {props.onLabel ? (
              <Pressable accessibilityRole="button" disabled={props.busy} onPress={props.onLabel} style={local.button}>
                <Text style={local.buttonText}>{props.t('client.nutrition.scanLabel')}</Text>
              </Pressable>
            ) : null}
            <Pressable accessibilityRole="button" onPress={close} style={local.button}>
              <Text style={local.buttonText}>{props.t('client.nutrition.scanClose')}</Text>
            </Pressable>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function createStyles(t: MobileTheme) {
  return StyleSheet.create({
    button: { backgroundColor: t.accent, borderRadius: 10, flex: 1, padding: 12 },
    buttonText: { color: t.textOnNavy, fontWeight: '800', textAlign: 'center' },
    camera: { alignItems: 'center', backgroundColor: t.bgNavy, flex: 1, justifyContent: 'center', padding: 16 },
    cameraText: { color: t.textOnNavy, fontWeight: '600', textAlign: 'center' },
    input: {
      backgroundColor: t.bgSoft,
      borderColor: t.borderStrong,
      borderRadius: 10,
      borderWidth: 1,
      color: t.textStrong,
      padding: 10,
    },
    panel: { backgroundColor: t.bgCard, borderTopColor: t.border, borderTopWidth: 1, gap: 10, padding: 16 },
    root: { backgroundColor: t.bgNavy, flex: 1 },
    row: { flexDirection: 'row', gap: 10 },
    text: { color: t.textStrong, fontWeight: '600', textAlign: 'center' },
  });
}
