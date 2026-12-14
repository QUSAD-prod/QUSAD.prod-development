import { useCallback, useEffect, useRef, useState } from 'react';
import { findProjectEntry } from '../data/derived';
import { clearHash, projectIdFromHash } from '../utils/projectHash';
import { ProjectDialog } from './ProjectDialog';

// Один обработчик прямых ссылок для карточек, опыта и любых будущих страниц.
export function ProjectOverlay() {
  const [openId, setOpenId] = useState<string | null>(() => projectIdFromHash());
  const closing = useRef(false);

  useEffect(() => {
    const onHashChange = () => {
      closing.current = false;
      setOpenId(projectIdFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const closeProject = useCallback(() => {
    if (closing.current) return;

    if (history.state?.openedProject === window.location.hash) {
      closing.current = true;
      history.back();
    } else {
      clearHash();
      setOpenId(null);
    }
  }, []);

  const entry = openId ? findProjectEntry(openId) : undefined;
  return <ProjectDialog entry={entry ?? null} onRequestClose={closeProject} />;
}
