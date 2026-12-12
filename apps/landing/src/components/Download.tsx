import { useEffect, useState } from 'react';
import { apkQrSvg } from 'virtual:apk-qr';
import { config } from '../config';

type Platform = 'android' | 'ios' | 'other';

export function detectPlatform(nav: Pick<Navigator, 'userAgent' | 'platform' | 'maxTouchPoints'> = navigator): Platform {
  const ua = nav.userAgent;
  if (/android/i.test(ua)) return 'android';
  if (/iphone|ipad|ipod/i.test(ua)) return 'ios';
  if (/mac/i.test(nav.platform) && nav.maxTouchPoints > 1) return 'ios';
  return 'other';
}

function ApkQr() {
  if (!apkQrSvg) return null;
  return (
    <div
      aria-label="Código QR para descargar el APK desde el móvil"
      className="qr"
      dangerouslySetInnerHTML={{ __html: apkQrSvg }}
      role="img"
    />
  );
}

export function Download() {
  const [platform, setPlatform] = useState<Platform>('other');
  useEffect(() => setPlatform(detectPlatform()), []);
  const androidFirst = platform !== 'ios';
  const android = (
    <div className={platform === 'android' || platform === 'other' ? 'card hl' : 'card'} key="android">
      <h3>Android</h3>
      <p>
        Instalas la app de TrainerPro: un APK firmado de {config.apkSize}. No está en Google Play, así que Android pide
        permiso para instalar desde este origen.
      </p>
      <p>
        Versión {config.apkVersion} · {config.apkSize}
      </p>
      <div className="dl-row">
        <a className="btn btn-primary" download href={config.apkUrl}>
          <svg aria-hidden="true" height="18" viewBox="0 0 24 24" width="18">
            <path d="M4 17a8 8 0 0 1 16 0z" fill="#fff" />
            <path d="M7.5 9.6 5.8 6.6M16.5 9.6l1.7-3" stroke="#fff" strokeLinecap="round" strokeWidth="1.4" />
            <circle cx="9" cy="13.6" fill="#2563eb" r="1" />
            <circle cx="15" cy="13.6" fill="#2563eb" r="1" />
          </svg>
          Descargar APK
        </a>
        {platform !== 'android' && <ApkQr />}
      </div>
      <ol className="install">
        <li>Descarga el APK firmado.</li>
        <li>Cuando Android lo pida, permite instalar apps de este origen.</li>
        <li>Pulsa Instalar y entra con el correo que te dio tu entrenador.</li>
      </ol>
    </div>
  );
  const web = (
    <div className={platform === 'ios' ? 'card hl' : 'card'} key="web">
      <h3>iPhone y ordenador</h3>
      <p>
        En el iPhone TrainerPro se usa en el navegador: no hay ficha en la App Store y no hace falta instalar nada. Entras
        con tu correo y, si quieres, la añades a la pantalla de inicio. En el ordenador es el mismo acceso.
      </p>
      <a className="btn btn-outline" href={config.mobileWebUrl}>
        Abrir en el navegador
      </a>
    </div>
  );
  return (
    <section className="sec alt" id="descarga">
      <div className="wrap">
        <p className="eyebrow">Descarga la app</p>
        <h2>Instálala y entra con tu correo</h2>
        <p className="lead">Tu entrenador te da acceso; solo tienes que instalarla y entrar con tu correo.</p>
        <div className="dl">{androidFirst ? [android, web] : [web, android]}</div>
      </div>
    </section>
  );
}
