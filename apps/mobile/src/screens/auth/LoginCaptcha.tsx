import { loginCaptchaRequired, readLoginFailures } from '@trainerpro/shared';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { readTurnstileSiteKey } from '../../data/login-captcha';
import { MOBILE_WEB_RESET_URL } from '../../data/password-reset-redirect';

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
  if (!props.siteKey || !isSiteKey(props.siteKey)) return null;
  if (Platform.OS === 'web') return <WebTurnstile onToken={props.onToken} siteKey={props.siteKey} />;
  return (
    <View style={{ height: 80, marginBottom: 12 }}>
      <WebView
        onMessage={(event) => props.onToken(event.nativeEvent.data)}
        originWhitelist={['*']}
        source={{ baseUrl: MOBILE_WEB_RESET_URL, html: turnstileHtml(props.siteKey) }}
      />
    </View>
  );
}

function isSiteKey(value: string): boolean {
  return /^[A-Za-z0-9_-]+$/.test(value);
}

type TurnstileApi = {
  remove: (id: string) => void;
  render: (element: object, options: { callback: (token: string) => void; sitekey: string }) => string;
};

type BrowserScope = {
  document?: {
    createElement: (tag: string) => ScriptNode;
    getElementById: (id: string) => object | null;
    head: { appendChild: (node: ScriptNode) => void };
  };
  turnstile?: TurnstileApi;
};

type ScriptNode = {
  async: boolean;
  onerror: (() => void) | null;
  onload: (() => void) | null;
  src: string;
};

function browserScope(): BrowserScope {
  return globalThis as unknown as BrowserScope;
}

function WebTurnstile(props: { onToken: (token: string) => void; siteKey: string }): React.JSX.Element {
  const onToken = useRef(props.onToken);
  onToken.current = props.onToken;
  useEffect(() => {
    let widgetId = '';
    let cancelled = false;
    void loadTurnstile()
      .then(() =>
        mountTurnstile(
          props.siteKey,
          (token) => onToken.current(token),
          () => cancelled,
        ),
      )
      .then((id) => {
        if (cancelled && id) browserScope().turnstile?.remove(id);
        else widgetId = id;
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
      if (widgetId) browserScope().turnstile?.remove(widgetId);
    };
  }, [props.siteKey]);
  return <View nativeID={'login-turnstile'} style={{ marginBottom: 12, minHeight: 70 }} />;
}

let scriptPromise: Promise<void> | null = null;

function loadTurnstile(): Promise<void> {
  const scope = browserScope();
  if (scope.turnstile) return Promise.resolve();
  const documentRef = scope.document;
  if (!documentRef) return Promise.reject(new Error('captcha_failed'));
  scriptPromise ??= new Promise((resolve, reject) => {
    const script = documentRef.createElement('script');
    script.async = true;
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('captcha_failed'));
    documentRef.head.appendChild(script);
  });
  return scriptPromise;
}

function mountTurnstile(siteKey: string, onToken: (token: string) => void, cancelled: () => boolean): string {
  const scope = browserScope();
  const node = scope.document?.getElementById('login-turnstile');
  if (cancelled() || !node || !scope.turnstile) return '';
  return scope.turnstile.render(node, { callback: onToken, sitekey: siteKey });
}

function turnstileHtml(siteKey: string): string {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width, initial-scale=1">
<script src="https://challenges.cloudflare.com/turnstile/v0/api.js" async defer></script></head>
<body style="margin:0"><div class="cf-turnstile" data-sitekey="${siteKey}" data-callback="onToken"></div>
<script>function onToken(token){window.ReactNativeWebView.postMessage(token)}</script></body></html>`;
}
