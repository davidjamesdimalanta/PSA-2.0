import React from 'react'
import {NativeMineWalkthrough} from '../NativeMineWalkthrough'
import {milestoneDistance} from '../../studio/mineWebsite'
import type {WalkthroughControls} from '../walkthrough-controls'

const prepareScene: typeof import('./sceneRuntime').prepareProduction = async (...args) => {
 const {prepareProduction} = await import('./sceneRuntime')
 return prepareProduction(...args)
}

export function ProductionMineSite({controls}: {controls?: WalkthroughControls} = {}){
 return <NativeMineWalkthrough controls={controls} prepareScene={prepareScene} pageName="Production" heroId="production-hero" milestoneDistance={milestoneDistance}/>
}
