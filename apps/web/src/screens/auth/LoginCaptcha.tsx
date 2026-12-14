import { loginCaptchaRequired, readLoginFailures } from '@trainerpro/shared';
import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { readTurnstileSiteKey } from '../../data/login-captcha';

type TurnstileApi = {
  remove: (id: string) => void;
  render: (element: HTMLElement, options: { callback: (token: string) => void; sitekey: string }) => string;
};

type SolvedCaptcha = { failures: number; token: string };

export type LoginCaptchaState = {
  failures: number;
  required: boolean;
  setToken: (token: string) => void;
  siteKey: string;
  token?: string;
};

export function useLoginCaptcha(email: string, resetSignal = 0, force = false): LoginCaptchaState {
  const normalized = email.trim().toLowerCase();
  const failures = readLoginFailures(normalized);
  const [solved, setSolved] = useState<SolvedCaptcha | null>(null);
  useEffect(() => {
    setSolved(null);
  }, [normalized, resetSignal]);
  const siteKey = readTurnstileSiteKey();
  const required = siteKey.length > 0 && (force || loginCaptchaRequired(failures));
  const token = required && solved?.failures === failures ? solved.token : undefined;
  const setToken = (value: string): void => setSolved({ failures, token: value });
  return { failures, required, setToken, siteKey, token };
}

export function LoginCaptcha(props: { onToken: (token: string) => void; siteKey: string }): React.JSX.Element | null {
  const onToken = useRef(props.onToken);
  onToken.current = props.onToken;
  useEffect(() => {
    let widgetId = '';
    let cancelled = false;
    void loadTurnstile()
      .then(() =>
        mountWidget(
          props.siteKey,
          (token) => onToken.current(token),
          () => cancelled,
        ),
      )
      .then((id) => {
        if (cancelled && id) turnstileApi()?.remove(id);
        else widgetId = id;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (widgetId) turnstileApi()?.remove(widgetId);
    };
  }, [props.siteKey]);
  if (!props.siteKey) return null;
  return <View nativeID={'login-turnstile'} style={{ marginBottom: 12, minHeight: 70 }} />;
}

function turnstileApi(): TurnstileApi | undefined {
  return (window as Window & { turnstile?: TurnstileApi }).turnstile;
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  if (turnstileApi()) return Promise.resolve();
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('captcha_failed'));
    document.head.appendChild(script);
  });
  return scriptPromise;
}

function mountWidget(siteKey: string, onToken: (token: string) => void, cancelled: () => boolean): string {
  const node = document.getElementById('login-turnstile');
  const api = turnstileApi();
  if (cancelled() || !node || !api) return '';
  return api.render(node, { callback: onToken, sitekey: siteKey });
}
