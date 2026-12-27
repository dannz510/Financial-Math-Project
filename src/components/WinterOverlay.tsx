import { WinterThreeScene } from './three/WinterThreeScene.tsx';

export function WinterOverlay() {
  return (
    <div className="winter-overlay">
      <WinterThreeScene active />
    </div>
  );
}
