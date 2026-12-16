import { useState } from 'react';
import { Directions, StudioBlocks } from './components/StudioBlocks';
import App from './App';
import { Contact } from './components/Contact';
import { Hero } from './components/Hero';
import { SelectedWork } from './components/SelectedWork';

export function Portfolio() {
  const [replaySlot, setReplaySlot] = useState<HTMLSpanElement | null>(null);
  return (
    <App scrollStory footerControls={<span className="footer__replay-slot" ref={setReplaySlot} />}>
      <Hero replaySlot={replaySlot} />
      <Directions />
      <SelectedWork />
      <StudioBlocks />
      <Contact />
    </App>
  );
}
