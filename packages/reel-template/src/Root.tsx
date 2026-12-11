import React from 'react';
import { Composition } from 'remotion';
import { Reel } from './Reel';
import { FPS, HEIGHT, SAMPLE_SPEC, WIDTH, sec, type ReelProps } from './spec';

const defaults: ReelProps = { spec: SAMPLE_SPEC, assetBase: 'http://127.0.0.1:0', assets: {}, audio: false };

export const Root: React.FC = () => (
  <Composition
    id="Reel"
    component={Reel}
    fps={FPS}
    width={WIDTH}
    height={HEIGHT}
    durationInFrames={sec(SAMPLE_SPEC.durationSec)}
    defaultProps={defaults}
    calculateMetadata={({ props }) => ({ durationInFrames: sec(props.spec.durationSec) })}
  />
);
