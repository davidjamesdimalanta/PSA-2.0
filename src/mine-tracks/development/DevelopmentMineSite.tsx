import React from 'react'
import {NativeMineWalkthrough} from '../NativeMineWalkthrough'
import type {WalkthroughControls} from '../walkthrough-controls'

const prepareScene: typeof import('./sceneRuntime').prepareDevelopment = async (...args) => {
 const {prepareDevelopment} = await import('./sceneRuntime')
 return prepareDevelopment(...args)
}

export function DevelopmentMineSite({controls}: {controls?: WalkthroughControls} = {}){
 return <NativeMineWalkthrough controls={controls} prepareScene={prepareScene} pageName="Development & Construction" heroId="development-hero"/>
}
