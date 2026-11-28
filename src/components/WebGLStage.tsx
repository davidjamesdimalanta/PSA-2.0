import { Suspense, lazy, useEffect, useState } from 'react';

export type StageSceneId =
  | 'hero'
  | 'mine-exploration'
  | 'mine-development'
  | 'mine-production'
  | 'waterfall'
  | 'convergence'
  | 'globe'
  | 'ridges'
  | 'competencies'
  | 'api'
  | 'cloud'
  | 'cognos'
  | 'mobile';

const HeroDotCurrent = lazy(() => import('../visuals/webgl/scenes/HeroDotCurrent'));
const MineSite = lazy(() => import('../visuals/webgl/scenes/MineSite'));
const DevelopmentMineSite = lazy(() => import('../visuals/webgl/scenes/DevelopmentMineSite'));
const ProductionMineSite = lazy(() => import('../visuals/webgl/scenes/ProductionMineSite'));
const WaterfallChart = lazy(() => import('../visuals/webgl/scenes/WaterfallChart'));
const ProntoConvergence = lazy(() => import('../visuals/webgl/scenes/ProntoConvergence'));
const GlobalSupportGlobe = lazy(() => import('../visuals/global-support/GlobalSupportGlobe'));
const PatternScene = lazy(() => import('../visuals/patterns/PatternScene'));
const CompetenciesWaveField = lazy(() => import('../visuals/webgl/scenes/CompetenciesWaveField'));
const ApiWaveField = lazy(() => import('../visuals/webgl/scenes/ApiWaveField'));
const CloudCardField = lazy(() => import('../visuals/webgl/scenes/CloudCardField'));
const IbmCognosWaveField = lazy(() => import('../visuals/webgl/scenes/IbmCognosWaveField'));
const MobileWaveField = lazy(() => import('../visuals/webgl/scenes/MobileWaveField'));

interface WebGLStageProps {
  scene: StageSceneId;
  ariaLabel?: string;
  showPauseControl?: boolean;
  inverseControl?: boolean;
  className?: string;
}

export default function WebGLStage({
  scene,
  ariaLabel = 'Interactive PSA mining visual',
  showPauseControl = true,
  inverseControl = false,
  className = '',
}: WebGLStageProps) {
  const [paused, setPaused] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const renderScene = () => {
    switch (scene) {
      case 'hero':
        return <HeroDotCurrent paused={paused} />;
      case 'mine-exploration':
        return <MineSite paused={paused} cameraEnabled={false} />;
      case 'mine-development':
        return <DevelopmentMineSite />;
      case 'mine-production':
        return <ProductionMineSite />;
      case 'waterfall':
        return <WaterfallChart paused={paused} framing="hero" />;
      case 'convergence':
        return <ProntoConvergence paused={paused} />;
      case 'globe':
        return <GlobalSupportGlobe paused={paused} playbackControl={false} />;
      case 'ridges':
        return <PatternScene id="quiet-grid-ridges" paused={paused} />;
      case 'competencies':
        return <CompetenciesWaveField />;
      case 'api':
        return <ApiWaveField />;
      case 'cloud':
        return <CloudCardField />;
      case 'cognos':
        return <IbmCognosWaveField />;
      case 'mobile':
        return <MobileWaveField />;
    }
  };

  const supportsPause =
    scene === 'hero' ||
    scene === 'mine-exploration' ||
    scene === 'waterfall' ||
    scene === 'convergence' ||
    scene === 'globe' ||
    scene === 'ridges';

  return (
    <div className={`webgl-stage ${className}`} role="region" aria-label={ariaLabel}>
      <div className="webgl-stage-canvas">
        {mounted && (
          <Suspense fallback={<div style={{ width: '100%', height: '100%' }} aria-hidden="true" />}>
            {renderScene()}
          </Suspense>
        )}
      </div>
      {showPauseControl && supportsPause && (
        <div className="hero-controls-bar">
          <button
            type="button"
            className={`motion-toggle${inverseControl ? ' motion-toggle--inverse' : ''}`}
            onClick={() => setPaused((v) => !v)}
          >
            <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor" aria-hidden="true">
              {paused ? (
                <path d="M2.5 1.5L10.5 6L2.5 10.5V1.5Z" />
              ) : (
                <>
                  <rect x="2" y="1.5" width="3" height="9" />
                  <rect x="7" y="1.5" width="3" height="9" />
                </>
              )}
            </svg>
            <span>{paused ? 'Play animation' : 'Pause animation'}</span>
          </button>
        </div>
      )}
    </div>
  );
}
