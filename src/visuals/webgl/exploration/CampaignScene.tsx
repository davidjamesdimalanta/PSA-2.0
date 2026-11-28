import { useContext } from "react";
import { ExplorationSceneContext } from "../../../pages/exploration/campaign";
import { SiteFallback } from "../../../pages/exploration/SiteFallback";
import preset from "../config/explorationConfig.json";
import { parseExplorationConfig } from "../config/validateExplorationConfig";
import { JourneyCanvas } from "./JourneyCanvas";
import { journeyStops } from "./journeyPath";
const config = {
  ...parseExplorationConfig(preset),
  fov: 56,
  showPoints: true,
  showWire: true,
  showConnections: true,
  cameras: journeyStops,
};
export default function CampaignScene() {
  const { progress } = useContext(ExplorationSceneContext);
  return (
    <JourneyCanvas
      progress={progress}
      config={config}
      fallback={<SiteFallback progress={progress} />}
    />
  );
}
