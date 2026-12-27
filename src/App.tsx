import { useEffect } from 'react';
import { AppShell } from './components/AppShell';
import { HomeView } from './components/HomeView';
import { LabWorkspace } from './components/LabWorkspace';
import { MentalModelModal } from './components/MentalModelModal';
import { SearchCommandModal } from './components/SearchCommandModal';
import { getLabById } from './core/registry/labsRegistry';
import { usePlayerStore } from './core/stores/playerStore';
import { useUiStore } from './core/stores/uiStore';

export default function App() {
  const activeLabId = usePlayerStore((s) => s.activeLabId);
  const setActiveLab = usePlayerStore((s) => s.setActiveLab);
  const theme = useUiStore((s) => s.theme);

  // Sync dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  const activeLab = activeLabId ? getLabById(activeLabId) : undefined;

  const handleSelectLab = (labId: string) => {
    setActiveLab(labId, 'what');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleGoHome = () => {
    setActiveLab(null);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  const handleNavigateSection = (sectionId: string) => {
    if (activeLabId) {
      setActiveLab(null);
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <AppShell
      activeLabTitle={activeLab?.lesson.title}
      onGoHome={handleGoHome}
      onNavigateSubjects={() => handleNavigateSection('disciplines')}
      onNavigateModels={() => handleNavigateSection('mental-models')}
    >
      {activeLab ? (
        <LabWorkspace
          lab={activeLab}
          onBack={handleGoHome}
          onSelectLab={handleSelectLab}
        />
      ) : (
        <HomeView onSelectLab={handleSelectLab} />
      )}

      <SearchCommandModal onSelectLab={handleSelectLab} />
      <MentalModelModal onSelectLab={handleSelectLab} />
    </AppShell>
  );
}
