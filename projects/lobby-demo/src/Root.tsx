import { Composition, continueRender, delayRender, staticFile } from 'remotion';
import { Reel } from './Reel';
import { FPS, TOTAL } from './theme';

const fonts: [string, string, FontFaceDescriptors][] = [
  ['Schibsted Grotesk', 'fonts/SchibstedGrotesk.ttf', { weight: '400 900' }],
  ['Schibsted Grotesk', 'fonts/SchibstedGrotesk-Italic.ttf', { weight: '400 900', style: 'italic' }],
  ['Instrument Serif', 'fonts/InstrumentSerif-Italic.ttf', { style: 'italic' }],
  ['Instrument Serif', 'fonts/InstrumentSerif-Regular.ttf', { style: 'normal' }],
];
const handle = delayRender('fonts');
Promise.all(
  fonts.map(([family, file, desc]) =>
    new FontFace(family, `url('${staticFile(file)}')`, desc).load().then((ff) => document.fonts.add(ff)),
  ),
).then(() => continueRender(handle));

export const Root = () => (
  <>
    <Composition id="Reel" component={Reel} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{ music: true, lang: 'en' as const }} />
    <Composition id="ReelES" component={Reel} durationInFrames={TOTAL} fps={FPS} width={1080} height={1920} defaultProps={{ music: true, lang: 'es' as const }} />
  </>
);
