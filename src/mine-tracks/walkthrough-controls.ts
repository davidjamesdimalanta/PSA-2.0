import type { ResponsiveCompositions } from '../studio/mineResponsive'
import type motionDefaults from './walkthrough-motion.json'

/** Optional live inputs. Webflow instances use the bundled route and motion defaults. */
export type WalkthroughControls = {
  responsive?: ResponsiveCompositions
  motion?: typeof motionDefaults
}
