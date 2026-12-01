import QRCode from 'qrcode';
import { useEffect, useState } from 'react';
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
  const [svg, setSvg] = useState('');
  useEffect(() => {
    QRCode.toString(config.apkUrl, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }).then(setSvg, () => setSvg(''));
  }, []);
  if (!svg) return null;
  return (
    <div
      aria-label="Código QR para descargar el APK desde el móvil"
      className="qr"
      dangerouslySetInnerHTML={{ __html: svg }}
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
        Versión {config.apkVersion} · {config.apkSize}
      </p>
      <div className="dl-row">
        <a className="btn btn-primary" download href={config.apkUrl}>
          <svg aria-hidden="true" height="18" viewBox="0 0 24 24" width="18">
            <path d="M4 17a8 8 0 0 1 16 0z" fill="#fff" />
            <path d="M7.5 9.6 5.8 6.6M16.5 9.6l1.7-3" stroke="#fff" strokeLinecap="round" strokeWidth="1.4" />
            <circle cx="9" cy="13.6" fill="#3355FF" r="1" />
            <circle cx="15" cy="13.6" fill="#3355FF" r="1" />
          </svg>
          Descargar APK
        </a>
        {platform !== 'android' && <ApkQr />}
      </div>
      <ol className="install">
        <li>Abre el archivo descargado.</li>
        <li>Permite instalar apps de este origen.</li>
        <li>Pulsa Instalar y entra con tu correo.</li>
      </ol>
    </div>
  );
  const web = (
    <div className={platform === 'ios' ? 'card hl' : 'card'} key="web">
      <h3>iPhone y ordenador</h3>
      <p>Usa la app desde el navegador, sin instalar nada. En iPhone puedes añadirla a la pantalla de inicio.</p>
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
