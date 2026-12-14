import { useState } from 'react';
import App from './App';
import { About } from './components/About';
import { Contact } from './components/Contact';
import { Education } from './components/Education';
import { Experience } from './components/Experience';
import { Hero } from './components/Hero';
import { SelectedWork } from './components/SelectedWork';
import { Skills } from './components/Skills';

export function Portfolio() {
  const [replaySlot, setReplaySlot] = useState<HTMLSpanElement | null>(null);
  return (
    <App scrollStory footerControls={<span className="footer__replay-slot" ref={setReplaySlot} />}>
      <Hero replaySlot={replaySlot} />
      <SelectedWork />
      <About />
      <Skills />
      <Experience />
      <Education />
      <Contact />
    </App>
  );
}
