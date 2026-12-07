import React, { useLayoutEffect, useRef } from 'react';
import { Audio, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { draw, SW, SH } from './art';

export const Video: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.imageSmoothingEnabled = false;
    draw(ctx, frame / fps);
  }, [frame, fps]);
  return (
    <div style={{ width: 1080, height: 1920, background: '#1B1A2E' }}>
      <canvas ref={ref} width={SW} height={SH} style={{ width: 1080, height: 1920, imageRendering: 'pixelated' }} />
      <Audio src={staticFile('music.wav')} />
    </div>
  );
};
