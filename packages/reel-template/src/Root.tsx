import React from 'react';
import { Composition } from 'remotion';
import { CAROUSEL, Carousel, Edit, carouselSlides } from './Edit';
import { editLayout, type EditProps, type EditSpec } from './edit-spec';
import { Reel } from './Reel';
import { FPS, HEIGHT, SAMPLE_SPEC, WIDTH, sec, type ReelProps } from './spec';

const defaults: ReelProps = { spec: SAMPLE_SPEC, assetBase: 'http://127.0.0.1:0', assets: {}, audio: false };

export const SAMPLE_EDIT: EditSpec = {
  version: 2,
  format: 'montage',
  brand: { name: 'Acme' },
  colors: { primary: '#f2b84b', accent: '#d2402a' },
  bpm: 120,
  type: 'bold',
  segments: [
    { media: 'media-1.jpg', beats: 4, text: 'From idea' },
    { media: 'media-2.jpg', beats: 2 },
    { media: 'media-3.jpg', beats: 2, text: 'to launch.' },
  ],
  end: { title: 'Acme', beats: 4 },
  sound: { hitSegment: 1 },
};
const editDefaults: EditProps = { spec: SAMPLE_EDIT, assetBase: 'http://127.0.0.1:0', assets: {}, audio: false };

/** "Reel" is the keynote format (ReelSpec). "Edit" is the feed formats (EditSpec). */
export const Root: React.FC = () => (
  <>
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
    <Composition
      id="Edit"
      component={Edit}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      durationInFrames={editLayout(SAMPLE_EDIT).totalFrames}
      defaultProps={editDefaults}
      calculateMetadata={({ props }) => ({ durationInFrames: editLayout(props.spec).totalFrames })}
    />
    <Composition
      id="Carousel"
      component={Carousel}
      fps={FPS}
      width={CAROUSEL.W}
      height={CAROUSEL.H}
      durationInFrames={carouselSlides(SAMPLE_EDIT).length + 1}
      defaultProps={editDefaults}
      calculateMetadata={({ props }) => ({ durationInFrames: carouselSlides(props.spec).length + 1, width: props.size?.w ?? CAROUSEL.W, height: props.size?.h ?? CAROUSEL.H })}
    />
  </>
);
