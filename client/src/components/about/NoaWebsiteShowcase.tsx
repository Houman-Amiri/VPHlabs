import { useCallback, useRef, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import Beams from '../backgrounds/Beams';
import { offlineAssetUrl } from '../../lib/offlineAssets';
import './NoaWebsiteShowcase.css';

const NOA_WEBSITE_URL = 'https://noadev.ir/';
const NOA_LOGO_URL = '/noa-logo.png';
const NOA_LOADER_URL = '/noa-loader-alpha-v2.webm';

export function NoaWebsiteShowcase() {
  const { i18n } = useTranslation();
  const isFa = i18n.language.startsWith('fa');
  const videoRef = useRef<HTMLVideoElement>(null);
  const pointerActiveRef = useRef(false);
  const [isPlaying, setIsPlaying] = useState(false);

  const startPreview = useCallback(() => {
    pointerActiveRef.current = true;
    const video = videoRef.current;
    const reduceMotion =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (!video || reduceMotion) return;

    void video
      .play()
      .then(() => {
        if (pointerActiveRef.current) setIsPlaying(true);
      })
      .catch(() => setIsPlaying(false));
  }, []);

  const stopPreview = useCallback(() => {
    pointerActiveRef.current = false;
    const video = videoRef.current;
    if (video) {
      video.pause();
      try {
        video.currentTime = 0;
      } catch {
        // The video may not have loaded metadata yet.
      }
    }
    setIsPlaying(false);
  }, []);

  return (
    <section className="noa-showcase" aria-labelledby="noa-showcase-title">
      <header className="noa-showcase-heading">
        <span className="badge noa-showcase-badge">
          <span className="noa-showcase-badge-dot" aria-hidden="true" />
          {isFa ? 'معرفی ویژه' : 'Featured showcase'}
        </span>
        <h2 id="noa-showcase-title" className="noa-showcase-title">
          {isFa
            ? 'اگر یک وبسایت مثل این نیاز داری روی کادر زیر کلیک کن!'
            : 'Need a website like this? Click the card below!'}
        </h2>
        <p className="noa-showcase-hint">
          {isFa
            ? 'برای تماشای لوگوموشن، نشانگر را روی کادر ببرید.'
            : 'Hover over the card to preview the logo animation.'}
        </p>
      </header>

      <a
        className={`noa-showcase-card${isPlaying ? ' is-playing' : ''}`}
        href={NOA_WEBSITE_URL}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={
          isFa
            ? 'باز کردن وبسایت NoaDev در زبانه جدید'
            : 'Open the NoaDev website in a new tab'
        }
        onPointerEnter={startPreview}
        onPointerLeave={stopPreview}
        onFocus={startPreview}
        onBlur={stopPreview}
      >
        <div className="noa-showcase-beams" aria-hidden="true">
          <Beams
            color="#ffffff"
            beamWidth={160}
            rotation={42}
            speed={1.5}
            glow={0.85}
            waveLength={312}
            depth={1}
            sharpness={0.5}
            twist={0}
            fillLight={0.15}
            brightness={1.65}
            grain={0}
            variation={0}
            mouseInteraction
            mouseStrength={0.65}
            fade={0}
            opacity={1}
            intro
            lightMode={false}
          />
        </div>

        <span className="noa-showcase-vignette" aria-hidden="true" />
        <span className="noa-showcase-scanline" aria-hidden="true" />

        <span className="noa-showcase-logo-stage" aria-hidden="true">
          <img className="noa-showcase-logo" src={offlineAssetUrl(NOA_LOGO_URL)} alt="" />
          <video
            ref={videoRef}
            className="noa-showcase-video"
            src={offlineAssetUrl(NOA_LOADER_URL)}
            poster={offlineAssetUrl(NOA_LOGO_URL)}
            muted
            loop
            playsInline
            preload="metadata"
            tabIndex={-1}
            aria-hidden="true"
          />
        </span>

        <span className="noa-showcase-site-label" aria-hidden="true">
          <span>noadev.ir</span>
          <ExternalLink size={14} strokeWidth={2.2} />
        </span>
      </a>
    </section>
  );
}
