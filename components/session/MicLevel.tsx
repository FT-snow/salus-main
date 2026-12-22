'use client';

import { useEffect, useRef } from 'react';
import { useLanguage } from '@/components/LanguageProvider';

export function MicLevel({
  stream,
  muted,
}: { stream: MediaStream | null; muted: boolean }) {
  const { t } = useLanguage();
  const barRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const bar = barRef.current;
    if (!bar || muted || !stream?.getAudioTracks().length) return;

    const context = new AudioContext();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 512;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);

    const timer = setInterval(() => {
      analyser.getByteTimeDomainData(samples);
      let sum = 0;
      for (const sample of samples) sum += ((sample - 128) / 128) ** 2;
      const level = Math.min(1, Math.sqrt(sum / samples.length) * 4);
      bar.style.transform = `scaleX(${level})`;
    }, 120);

    return () => {
      clearInterval(timer);
      bar.style.transform = 'scaleX(0)';
      source.disconnect();
      void context.close();
    };
  }, [stream, muted]);

  return (
    <span
      role="img"
      aria-label={t('session.mic')}
      title={t('session.mic')}
      className="block h-1.5 w-16 overflow-hidden rounded-full bg-white/30"
    >
      <span
        ref={barRef}
        className="block h-full origin-left scale-x-0 bg-[#8fe0b4] transition-transform duration-100"
      />
    </span>
  );
}
