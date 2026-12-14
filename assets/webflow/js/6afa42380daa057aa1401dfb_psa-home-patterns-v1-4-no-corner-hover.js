var PSA_PATTERNS=(function(Q,wo){"use strict";function xo(e){const t=Object.create(null,{[Symbol.toStringTag]:{value:"Module"}});if(e){for(const c in e)if(c!=="default"){const o=Object.getOwnPropertyDescriptor(e,c);Object.defineProperty(t,c,o.get?o:{enumerable:!0,get:()=>e[c]})}}return t.default=e,Object.freeze(t)}const r=xo(wo);function zo(e,t){const c=window;let i=matchMedia("(max-width:767px)").matches?1:Math.min(devicePixelRatio,1.5),l=0,u=0,x=0,z=0;const h=e.setPixelRatio.bind(e),to=e.render.bind(e);e.setPixelRatio=f=>h(Math.min(f,i));const B=e.setDrawingBufferSize.bind(e);e.setDrawingBufferSize=(f,C,$)=>B(f,C,Math.min($,i)),h(i);const k={host:t.id||t.dataset.psaVisual||"mine",draws:0,cpuMs:0,dpr:i,frameMs:0,disposed:!1};(c.PSA_HOME_METRICS??(c.PSA_HOME_METRICS={renderers:[],errors:[]})).renderers.push(k),e.render=(...f)=>{const C=performance.now(),$=to(...f),A=performance.now();return u+=A-C,l++,k.draws++,k.cpuMs=A-C,x&&(k.frameMs=C-x,k.frameMs>65&&k.frameMs<150&&z++),x=C,l>=90&&((u/l>10||z>50)&&i>.65&&(i=Math.max(.65,i-.2),h(i),t.dispatchEvent(new Event("psa-quality-change")),k.dpr=i),u=0,l=0,z=0),$};const M=e.dispose.bind(e);e.dispose=()=>(k.disposed=!0,M()),t.dataset.quality="adaptive-live"}const ko={kind:"brand-pattern",variant:"radial-isometric-corner",surfaceColor:"#F8FAFC",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#0018F8",warmColor:"#0018F8",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:0,offsetY:0,pointSize:2.6,grain:.035,grainScale:1,radius:1.35,softness:.94,driftSpeed:0,gridColor:"#C7D0D6",gridOpacity:.6,gridSpacing:32,gridWidth:.85,cursorRadius:180,cursorStrength:1,cursorColor:"#0094F8",textBlendMode:"hard-light",textColor:"#BFFFFF",corner:"bottom-right"},Mo={kind:"brand-pattern",variant:"radial-isometric",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#0018F8",warmColor:"#0018F8",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:28,offsetY:-25,pointSize:2.6,grain:.13,grainScale:1,radius:1.18,softness:.94,driftSpeed:.6,gridColor:"#C7D0D6",gridOpacity:1,gridSpacing:32,gridWidth:1,cursorRadius:180,cursorStrength:1,cursorColor:"#FFFFFF",textBlendMode:"hard-light",textColor:"#BFFFFF"},Ro={kind:"brand-pattern",variant:"radial-blue-indigo",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#0018F8",warmColor:"#0018F8",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:28,offsetY:-25,pointSize:2.6,grain:.13,grainScale:1,radius:1.18,softness:.94,driftSpeed:1},Eo={kind:"brand-pattern",variant:"radial-blue-turquoise",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#00F8E0",accentColor:"#00F8E0",warmColor:"#00F8E0",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:-32,offsetY:24,pointSize:2.6,grain:.13,grainScale:1,radius:1.38,softness:.94,driftSpeed:1},Po={kind:"brand-pattern",variant:"radial-blue-orange",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#F86400",accentColor:"#F86400",warmColor:"#F86400",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:25,offsetY:-36,pointSize:2.6,grain:.13,grainScale:1,radius:1.35,softness:.94,driftSpeed:1},Go={kind:"brand-pattern",variant:"radial-blue",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#00F8E0",warmColor:"#F86400",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:-30,offsetY:-28,pointSize:2.6,grain:.13,grainScale:1,radius:1.55,softness:.9},Ao={kind:"brand-pattern",variant:"radial-indigo",surfaceColor:"#EDF1F4",primaryColor:"#0018F8",secondaryColor:"#0018F8",accentColor:"#0094F8",warmColor:"#F86400",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:-15,offsetY:-38,pointSize:2.6,grain:.13,grainScale:1,radius:1.45,softness:.9},Bo={kind:"brand-pattern",variant:"radial-turquoise",surfaceColor:"#EDF1F4",primaryColor:"#00F8E0",secondaryColor:"#0094F8",accentColor:"#00F8E0",warmColor:"#F86400",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:-35,offsetY:-30,pointSize:2.6,grain:.13,grainScale:1,radius:1.6,softness:.9},Oo={kind:"brand-pattern",variant:"radial-spectrum",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#00F8E0",warmColor:"#F86400",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:0,offsetY:-48,pointSize:2.6,grain:.13,grainScale:1,radius:1.5,softness:.9},Yo={kind:"brand-pattern",variant:"contour-current",surfaceColor:"#1B2730",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#00F8E0",warmColor:"#F86400",density:76,zoom:1.15,speed:.65,intensity:1,spread:0,rotation:-12,offsetX:0,offsetY:0,pointSize:2.6},Xo={kind:"brand-pattern",variant:"signal-bloom",surfaceColor:"#1B2730",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#00F8E0",warmColor:"#F86400",density:62,zoom:1.16,speed:.65,intensity:1,spread:0,rotation:-18,offsetX:0,offsetY:0,pointSize:2.6},To={kind:"brand-pattern",variant:"thermal-fold",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#00F8E0",warmColor:"#F86400",density:58,zoom:1,speed:.5,intensity:1,spread:0,rotation:-18,offsetX:0,offsetY:0,pointSize:2.6},qo={kind:"brand-pattern",variant:"measured-assembly",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#00F8E0",warmColor:"#F86400",density:66,zoom:1.15,speed:.6,intensity:1,spread:0,rotation:0,offsetX:0,offsetY:0,pointSize:2.6},ao=["radial-blue-indigo","radial-blue-turquoise","radial-blue-orange","radial-isometric","radial-isometric-corner"],Y=e=>e==="radial-isometric"||e==="radial-isometric-corner",Do=["bottom-right","bottom-left","top-right","top-left"],L=e=>ao.some(t=>t===e),io=["radial-blue","radial-indigo","radial-turquoise","radial-spectrum",...ao],oo=e=>io.includes(e),so={grain:[0,.3],grainScale:[.5,3],radius:[.25,2.5],softness:[.1,1]},Wo=["normal","multiply","screen","overlay","darken","lighten","color-dodge","color-burn","hard-light","soft-light","difference","exclusion","hue","saturation","color","luminosity"],co={textBlendMode:"hard-light",textColor:"#BFFFFF"},F={cursorRadius:180,cursorStrength:1,cursorColor:"#FFFFFF"},lo={gridOpacity:[0,1],gridSpacing:[24,160],gridWidth:[.3,2],cursorRadius:[60,360],cursorStrength:[0,1]},Io=["contour-current","signal-bloom","thermal-fold","measured-assembly",...io],uo={density:[24,100],zoom:[.5,1.8],speed:[0,2],intensity:[.2,1.5],spread:[0,1],rotation:[-180,180],offsetX:[-50,50],offsetY:[-50,50],pointSize:[1,6]},Lo=e=>Io.includes(e),fo=["surfaceColor","primaryColor","secondaryColor","accentColor","warmColor"];function jo(e){if(!e||typeof e!="object"||Array.isArray(e))return[{field:"config",message:"Expected a brand pattern object."}];const t=e,c=[];t.kind!=="brand-pattern"&&c.push({field:"kind",message:"Expected brand-pattern."}),(typeof t.variant!="string"||!Lo(t.variant))&&c.push({field:"variant",message:"Unknown brand pattern."});for(const o of fo)(typeof t[o]!="string"||!/^#[0-9a-f]{6}$/i.test(t[o]))&&c.push({field:o,message:"Use a six-digit hex colour."});for(const[o,[i,l]]of Object.entries(uo)){const u=t[o];(typeof u!="number"||!Number.isFinite(u)||u<i||u>l||o==="density"&&!Number.isInteger(u))&&c.push({field:o,message:`Expected ${i}–${l}${o==="density"?" as an integer":""}.`})}if(typeof t.variant=="string"&&oo(t.variant))for(const[o,[i,l]]of Object.entries(so)){const u=t[o];(typeof u!="number"||!Number.isFinite(u)||u<i||u>l)&&c.push({field:o,message:`Expected ${i}–${l}.`})}if(typeof t.variant=="string"&&L(t.variant)&&t.driftSpeed!==void 0&&(typeof t.driftSpeed!="number"||!Number.isFinite(t.driftSpeed)||t.driftSpeed<0||t.driftSpeed>2)&&c.push({field:"driftSpeed",message:"Expected 0–2."}),typeof t.variant=="string"&&Y(t.variant)){t.backgroundMode!==void 0&&(typeof t.backgroundMode!="string"||!["paired","white-spectrum"].includes(t.backgroundMode))&&c.push({field:"backgroundMode",message:"Choose a supported background mode."}),t.textBlendMode!==void 0&&!Wo.some(o=>o===t.textBlendMode)&&c.push({field:"textBlendMode",message:"Choose a supported mix blend mode."}),t.textColor!==void 0&&(typeof t.textColor!="string"||!/^#[0-9a-f]{6}$/i.test(t.textColor))&&c.push({field:"textColor",message:"Use a six-digit hex colour."}),(typeof t.gridColor!="string"||!/^#[0-9a-f]{6}$/i.test(t.gridColor))&&c.push({field:"gridColor",message:"Use a six-digit hex colour."}),t.cursorColor!==void 0&&(typeof t.cursorColor!="string"||!/^#[0-9a-f]{6}$/i.test(t.cursorColor))&&c.push({field:"cursorColor",message:"Use a six-digit hex colour."});for(const[o,[i,l]]of Object.entries(lo)){const u=t[o]===void 0&&o in F?F[o]:t[o];(typeof u!="number"||!Number.isFinite(u)||u<i||u>l)&&c.push({field:o,message:`Expected ${i}–${l}.`})}}return t.variant==="radial-isometric-corner"&&t.corner!==void 0&&!Do.some(o=>o===t.corner)&&c.push({field:"corner",message:"Choose a supported corner."}),c}function v(e,t){const c=jo(e);if(c.length)throw new Error(c.map(l=>`${l.field}: ${l.message}`).join(" "));const o=e,i=Object.fromEntries(["kind","variant",...fo,...Object.keys(uo),...oo(o.variant)?Object.keys(so):[],...Y(o.variant)?["gridColor","cursorColor","textBlendMode","textColor",...Object.keys(lo)]:[]].map(l=>[l,o[l]]));if(Y(o.variant)&&o.backgroundMode!==void 0&&(i.backgroundMode=o.backgroundMode),L(o.variant)&&(i.driftSpeed=o.driftSpeed??1),typeof o.variant=="string"&&Y(o.variant)){i.textBlendMode=o.textBlendMode??co.textBlendMode,i.textColor=o.textColor??co.textColor,i.cursorRadius=o.cursorRadius??F.cursorRadius;const l=e.cursorLift;i.cursorStrength=o.cursorStrength??(l===0?0:F.cursorStrength),i.cursorColor=o.cursorColor??F.cursorColor}return o.variant==="radial-isometric-corner"&&(i.corner=o.corner??"bottom-right"),i}v(Yo),v(Xo),v(To),v(qo),v(Go),v(Ao),v(Bo),v(Oo),v(Ro),v(Eo),v(Po),v(Mo),v(ko);const _o=`uniform float uTime;
uniform float uIntensity;
uniform float uSpread;
uniform float uPointSize;
uniform float uDpr;
uniform vec2 uPointer;
attribute float aBand;
varying float vBand;
varying float vDepth;
void main() {
  vec3 p = position;
  p.y *= uIntensity;
  float wave = sin(p.x * .64 + p.z * .7 + uTime * .45);
  p.y += wave * .15 * uIntensity;
  p += normalize(position + vec3(.01)) * uSpread * (1. + .18 * sin(aBand * 30. + uTime));
  vec4 view = modelViewMatrix * vec4(p, 1.);
  vec4 projected = projectionMatrix * view;
  vec2 delta = projected.xy / projected.w - uPointer;
  float influence = exp(-dot(delta, delta) * 13.);
  projected.xy += delta * influence * .16 * uIntensity * projected.w;
  gl_Position = projected;
  gl_PointSize = uPointSize * uDpr * (1. + .28 * sin(aBand * 14.));
  vBand = aBand;
  vDepth = clamp((view.z + 30.) / 12., .35, 1.);
}
`,Uo=`uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
uniform float uPoints;
varying float vBand;
varying float vDepth;
void main() {
  float alpha = .78;
  if (uPoints > .5) {
    float d = length(gl_PointCoord - .5);
    alpha = 1. - smoothstep(.34, .5, d);
    if (alpha < .01) discard;
  }
  vec3 colour = mix(uSecondary, uPrimary, smoothstep(.0, .48, vBand));
  colour = mix(colour, uAccent, smoothstep(.48, .85, vBand));
  colour = mix(colour, uWarm, smoothstep(.93, 1., vBand) * .75);
  gl_FragColor = vec4(colour, alpha * vDepth);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,No=`varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
`,Vo=`uniform vec2 uResolution;
uniform vec2 uPointer;
uniform float uTime;
uniform float uZoom;
uniform float uRotation;
uniform vec2 uOffset;
uniform float uIntensity;
uniform float uSpread;
uniform float uDensity;
uniform vec3 uSurface;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p,vec2(127.1,311.7))) * 43758.5453); }
void main() {
  vec2 q = (vUv - .5 - uOffset) / uZoom;
  q.x *= uResolution.x / uResolution.y;
  q = mat2(cos(uRotation), -sin(uRotation), sin(uRotation), cos(uRotation)) * q;
  q += length(uPointer) < 2. ? .025 * uPointer : vec2(0.);
  // Two warped, nested folds, rather than a generic radial gradient.
  vec2 p = q * 2.7;
  p.x += .21 * sin(p.y * 2.3 + uTime * .18);
  p.y += .17 * sin(p.x * 2. + uTime * .14);
  float a = length((p - vec2(.42, .21)) * vec2(.84, 1.15));
  float b = length((p + vec2(.85, .62)) * vec2(1.1, .88));
  float blend = clamp(.5 + .5 * (b - a) / .5, 0., 1.);
  float field = mix(b, a, blend) - .5 * blend * (1. - blend)
    + .08 * sin(p.x * 2.1 + p.y * 1.4 + uTime * .1);
  float fold = .5 + .5 * sin(field * (6.8 + uSpread * 4.) - uTime * .15);
  vec3 colour = mix(uSecondary, uPrimary, smoothstep(.08, .48, fold));
  colour = mix(colour, uAccent, smoothstep(.45, .72, fold));
  colour = mix(colour, uWarm, smoothstep(.72, .95, fold));
  float contour = pow(.5 + .5 * sin(field * uDensity * 2.2), 18.);
  colour *= 1. - contour * .09;
  float grain = hash(gl_FragCoord.xy) - .5;
  colour += grain * .035;
  colour = mix(uSurface, colour, clamp(uIntensity, 0., 1.));
  gl_FragColor = vec4(colour, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
`,Zo=`uniform vec2 uResolution;
uniform float uCornerEnabled;
uniform vec2 uCorner;
uniform vec3 uSurface;
uniform vec2 uOffset;
uniform float uZoom;
uniform float uRotation;
uniform float uRadius;
uniform float uSoftness;
uniform float uGrain;
uniform float uGrainScale;
uniform float uDpr;
uniform float uSpectrum;
uniform float uWhiteSpectrum;
uniform float uPaired;
uniform float uTime;
uniform float uGridEnabled;
uniform float uGridOpacity;
uniform float uGridSpacing;
uniform float uGridWidth;
uniform vec3 uGridColor;
uniform vec2 uGridCursor;
uniform float uGridActivity;
uniform float uGridCursorRadius;
uniform float uGridCursorStrength;
uniform vec3 uGridCursorColor;
uniform vec3 uPrimary;
uniform vec3 uSecondary;
uniform vec3 uAccent;
uniform vec3 uWarm;
varying vec2 vUv;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  vec2 p = vUv - .5;
  p.x *= uResolution.x / uResolution.y;
  float c = cos(uRotation), s = sin(uRotation);
  p = mat2(c, -s, s, c) * p;
  vec2 drift = vec2(0.);
  float radius = uRadius;
  if (uPaired > .5) {
    float phase = uTime * 6.28318530718 / 32.;
    // The landing-page field crosses the copy slowly enough for its blend to read.
    // Other paired gradients retain their original travel and all share the same pace.
    float travel = uGridEnabled > .5 ? 4. : 1.;
    drift = vec2(sin(phase) * .055, (1. - cos(phase)) * .026) * travel;
    radius *= 1. + sin(phase) * .02;
  }
  p = (p - uOffset - drift) / uZoom;
  float d = length(p * vec2(.88, 1.));
  float glow = pow(max(0., 1. - d / uRadius), mix(3.5, .65, uSoftness));
  vec3 colour;
  float cornerField = 1.;
  if (uCornerEnabled > .5) {
    // Anchor to the viewport corner, independent of aspect ratio. Crop controls
    // move the origin in units of the shorter edge; the grid never moves.
    vec2 q = (vUv - uCorner) * uResolution / min(uResolution.x, uResolution.y);
    q = (q - uOffset) / uZoom;
    float reach = uRadius * (1. + sin(uTime * 6.28318530718 / 32.) * .02);
    cornerField = 1. - smoothstep(reach * (1. - uSoftness), reach, length(q));
    vec3 ink = mix(uPrimary, uSecondary, smoothstep(.5, 1., cornerField));
    colour = mix(uSurface, ink, pow(cornerField, 1.6));
  } else if (uWhiteSpectrum > .5) {
    // Four soft colour pools leave the white surface visible between them.
    vec2 q = p;
    float phase = uTime * .18;
    float scale = max(.25, uRadius * mix(.25, .55, uSoftness));
    float blue = exp(-dot(q - vec2(-.48 + sin(phase)*.08, .25), q - vec2(-.48 + sin(phase)*.08, .25)) / (scale*scale));
    float indigo = exp(-dot(q - vec2(.42, .3 + cos(phase)*.06), q - vec2(.42, .3 + cos(phase)*.06)) / (scale*scale));
    float turquoise = exp(-dot(q - vec2(-.32, -.36), q - vec2(-.32, -.36)) / (scale*scale));
    float orange = exp(-dot(q - vec2(.58, -.3), q - vec2(.58, -.3)) / (scale*scale));
    float total = blue + indigo + turquoise + orange;
    vec3 spectrum = (uPrimary*blue + uSecondary*indigo + uAccent*turquoise + uWarm*orange) / max(total, .001);
    colour = mix(vec3(1.), spectrum, clamp(total * .48, 0., .72));
  } else if (uPaired > .5) {
    float blend = 1. - smoothstep(radius * (1. - uSoftness), radius, d);
    colour = mix(uPrimary, uSecondary, blend);
  } else if (uSpectrum > .5) {
    // One broad warm radial field: no periodic bands, contours or distortion.
    vec3 cool = mix(uSecondary, uPrimary, smoothstep(.05, .46, glow));
    float warmth = smoothstep(.38, .95, glow);
    colour = mix(cool, uWarm, warmth);
    float sideLight = exp(-dot(p - vec2(-.7, .4), p - vec2(-.7, .4)) * 3.);
    colour = mix(colour, uAccent, sideLight * .16 * (1. - warmth));
  } else {
    colour = mix(uSecondary * .3, uPrimary, smoothstep(.0, .82, glow));
    colour = mix(colour, uAccent, pow(glow, 2.6) * .5);
  }
  gl_FragColor = vec4(colour, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  // Stationary, monochrome grain in display space keeps shadows and highlights consistent.
  vec2 pixel = floor(gl_FragCoord.xy / (uDpr * uGrainScale));
  float noise = hash(pixel) + hash(pixel + 47.13) - 1.;
  gl_FragColor.rgb = clamp(gl_FragColor.rgb + noise * uGrain * (uCornerEnabled > .5 ? cornerField : 1.), 0., 1.);
  if (uGridEnabled > .5) {
    // Unit normals give equal stroke widths at vertical and exact +/-30 degrees.
    // Their shared period matches the canonical grid's 1 : 2/sqrt(3) spacing.
    vec2 q = (vUv - .5) * uResolution;
    vec2 delta = q - uGridCursor * uResolution * .5;
    float reach = max(1., uGridCursorRadius);
    float influence = 1. - smoothstep(0., reach, length(delta));
    vec3 axes = vec3(q.x, dot(q, vec2(-.5, .86602540378)), dot(q, vec2(.5, .86602540378)));
    vec3 distances = abs(fract(axes / uGridSpacing + .5) - .5) * uGridSpacing;
    float distanceToGrid = min(distances.x, min(distances.y, distances.z));
    float aa = max(fwidth(distanceToGrid), .5);
    // The same damped radial response brightens and widens each centred stroke.
    // Clamp the response so hover never exceeds three times the authored line width.
    float highlight = clamp(influence * uGridActivity * uGridCursorStrength, 0., 1.);
    float width = uGridWidth * (1. + 2. * highlight);
    float line = 1. - smoothstep(width * .5 - aa, width * .5 + aa, distanceToGrid);
    vec3 ink = linearToOutputTexel(vec4(uGridColor, 1.)).rgb;
    vec3 highlightInk = linearToOutputTexel(vec4(uGridCursorColor, 1.)).rgb;
    vec3 strokeFill = mix(ink, highlightInk, highlight);
    float restingOpacity = uGridOpacity * (uCornerEnabled > .5 ? mix(.18, 1., cornerField) : 1.);
    float strokeOpacity = mix(restingOpacity, 1., highlight);
    gl_FragColor.rgb = mix(gl_FragColor.rgb, strokeFill, line * strokeOpacity);
  }
}
`;function Ho(e,t,c=!1){let o=t,i=c,l=!1,u=!0,x=0,z=0,h=0,to=0;const B=oo(o.variant),k=L(o.variant),M=Y(o.variant),f=M?e.closest(".pattern-section")??e:e;let C=!1,$=0;const A=new r.Vector2,X=new r.Vector2,T=matchMedia("(prefers-reduced-motion: reduce)"),y=new r.WebGLRenderer({antialias:!0,alpha:!1,preserveDrawingBuffer:!1});zo(y,e),y.setPixelRatio(Math.min(devicePixelRatio,2)),y.setClearColor(o.surfaceColor),y.outputColorSpace=r.SRGBColorSpace,y.domElement.style.cssText="display:block;width:100%;height:100%",e.append(y.domElement);const j=new r.Scene,q=new r.Group,E=new r.OrthographicCamera(-9,9,6,-6,.1,100);E.position.set(12,9,16),E.lookAt(0,0,0),j.add(q);const _=new r.Vector2(10,10),d={uCornerEnabled:{value:o.variant==="radial-isometric-corner"?1:0},uCorner:{value:new r.Vector2(o.corner?.endsWith("left")?0:1,o.corner?.startsWith("top")?1:0)},uGridCursor:{value:A},uGridActivity:{value:0},uGridCursorRadius:{value:o.cursorRadius??F.cursorRadius},uGridCursorStrength:{value:o.cursorStrength??F.cursorStrength},uGridCursorColor:{value:new r.Color(o.cursorColor??F.cursorColor)},uGridEnabled:{value:Y(o.variant)?1:0},uGridColor:{value:new r.Color(o.gridColor??"#EDF1F4")},uGridOpacity:{value:o.gridOpacity??0},uGridSpacing:{value:o.gridSpacing??64},uGridWidth:{value:o.gridWidth??1},uRadius:{value:o.radius??1.5},uSoftness:{value:o.softness??.9},uGrain:{value:o.grain??.13},uGrainScale:{value:o.grainScale??1},uPaired:{value:L(o.variant)?1:0},uWhiteSpectrum:{value:o.backgroundMode==="white-spectrum"?1:0},uSpectrum:{value:o.variant==="radial-spectrum"?1:0},uTime:{value:0},uIntensity:{value:o.intensity},uSpread:{value:o.spread},uPointSize:{value:o.pointSize},uDpr:{value:y.getPixelRatio()},uPointer:{value:_},uPrimary:{value:new r.Color(o.primaryColor)},uSecondary:{value:new r.Color(o.secondaryColor)},uAccent:{value:new r.Color(o.accentColor)},uWarm:{value:new r.Color(o.warmColor)},uSurface:{value:new r.Color(o.surfaceColor)},uPoints:{value:o.variant==="signal-bloom"?1:0},uResolution:{value:new r.Vector2(1200,800)},uZoom:{value:o.zoom},uRotation:{value:o.rotation*Math.PI/180},uOffset:{value:new r.Vector2(o.offsetX/100,o.offsetY/100)},uDensity:{value:o.density}},D=[],po=[];if(B||o.variant==="thermal-fold"){const n=new r.PlaneGeometry(2,2),s=new r.ShaderMaterial({vertexShader:No,fragmentShader:B?Zo:Vo,uniforms:d,depthTest:!1,depthWrite:!1});D.push(n,s),j.add(new r.Mesh(n,s))}else if(o.variant==="measured-assembly"){const n=Math.round(o.density/6)+4,s=8.4/n,a=new r.BoxGeometry(s*.91,1,s*.91),p=new r.EdgesGeometry(a);D.push(a,p);const P=new r.LineBasicMaterial({color:o.surfaceColor,transparent:!0,opacity:.64});D.push(P);for(let w=0;w<n;w++)for(let R=0;R<n;R++){const S=(w-(n-1)/2)*s,m=(R-(n-1)/2)*s,g=Math.max(Math.abs(S),Math.abs(m));if(g<1.45||g>4.2)continue;const b=(Math.atan2(m,S)/Math.PI+1)/2,G=.5+(1-Math.abs(g-2.8)/2.8)*2.2+.35*Math.sin(b*Math.PI*8),I=new r.Color(o.primaryColor).lerp(new r.Color(o.accentColor),b),K=new r.MeshBasicMaterial({color:I});D.push(K);const J=new r.Mesh(a,K),Fo=new r.LineSegments(p,P);q.add(J,Fo),po.push({mesh:J,edge:Fo,x:S,z:m,height:G,band:b})}}else{const n=[],s=[];if(o.variant==="contour-current"){const P=o.density,w=170,R=(S,m)=>{const g=S*14-7,b=m*6.5-3.25,G=2.7*Math.exp(-((g+1.7)**2/6+(b-.35)**2/3.8)),I=1.8*Math.exp(-((g-3)**2/4.5+(b+.5)**2/2.2));return[g,G+I+.28*Math.sin(g*.9+b*.7)-.9,b]};for(let S=0;S<P;S++)for(let m=0;m<w-1;m++)for(const g of[m,m+1]){const b=g/(w-1),G=S/(P-1);n.push(...R(b,G)),s.push(.12+G*.82)}}else{const P=o.density*4,w=Math.round(o.density*.7);for(let R=0;R<P;R++)for(let S=0;S<w;S++){const m=R/P*Math.PI*2,g=S/(w-1)*Math.PI*2,b=3.1+.5*Math.cos(3*m),G=.68+.15*Math.sin(3*m),I=(b+G*Math.cos(g))*Math.cos(m),K=(b+G*Math.cos(g))*Math.sin(m),J=G*Math.sin(g)+.75*Math.sin(3*m);n.push(I,J,K),s.push((Math.sin(m+g*.4)+1)/2)}E.position.set(8,14,15),E.lookAt(0,0,0)}const a=new r.BufferGeometry;a.setAttribute("position",new r.Float32BufferAttribute(n,3)),a.setAttribute("aBand",new r.Float32BufferAttribute(s,1));const p=new r.ShaderMaterial({vertexShader:_o,fragmentShader:Uo,uniforms:d,transparent:!0,depthWrite:!1});D.push(a,p),q.add(o.variant==="signal-bloom"?new r.Points(a,p):new r.LineSegments(a,p))}function O(){d.uTime.value=z,d.uGridActivity.value=$,M&&(e.dataset.gridActivity=$.toFixed(4)),q.rotation.y=o.rotation*Math.PI/180+(o.variant==="signal-bloom"?z*.045:0);const n=T.matches?1:Math.min(1,z/1.8),s=1-Math.pow(1-n,3);q.scale.setScalar(o.zoom*(o.variant==="measured-assembly"?.8+.2*s:1)),q.position.set(o.offsetX/10,o.offsetY/10,0);for(const a of po){const p=(1-s)*.22,P=o.spread*(1.5+Math.sin(a.band*17)*.6),w=a.height*o.intensity+Math.sin(z*.6+a.band*10)*.12;a.mesh.position.set(a.x*(1+o.spread*.5+p),w/2-1+P+p*Math.sin(a.band*23),a.z*(1+o.spread*.5+p)),a.mesh.scale.set(1,Math.max(.1,w),1),a.edge.position.copy(a.mesh.position),a.edge.scale.copy(a.mesh.scale);const R=a.band>.9?o.warmColor:a.band<.22?o.secondaryColor:o.primaryColor;a.mesh.material.color.set(R).lerp(d.uAccent.value,a.band>.9?0:a.band*.7)}y.render(j,E),e.dataset.ready="true",e.dataset.draws=String(++to),e.dataset.time=z.toFixed(4)}function mo(){return k?o.driftSpeed??1:o.speed}function $o(){return C&&(o.cursorStrength??F.cursorStrength)>0?1:0}function Jo(){return M&&($!==$o()||C&&A.distanceToSquared(X)>1e-8)}function U(){return!l&&u&&!document.hidden&&!i&&!T.matches&&((!B||k)&&mo()>0||Jo())}function Qo(n){if(!M)return;const s=$o();$+=(s-$)*(1-Math.exp(-n*12)),Math.abs(s-$)<1e-4&&($=s),A.lerp(X,1-Math.exp(-n*18)),A.distanceToSquared(X)<1e-8&&A.copy(X)}function go(n){if(x=0,!U()){h=0;return}if(!h||n-h>=32.833333333333336){const s=h?Math.min((n-h)/1e3,.1):.016666666666666666;h&&(z+=s*mo()),Qo(s),h=n,O()}U()?x=requestAnimationFrame(go):h=0}function W(){U()&&!x&&(x=requestAnimationFrame(go))}function N(){x&&cancelAnimationFrame(x),x=0,h=0}function Co(){N(),O(),W()}let no=e.getBoundingClientRect();const V=()=>{no=e.getBoundingClientRect()};f.addEventListener("pointerenter",V),window.addEventListener("scroll",V,{passive:!0});function vo(){no=e.getBoundingClientRect();const{width:n,height:s}=e.getBoundingClientRect();if(!n||!s)return;y.setSize(n,s,!1),d.uResolution.value.set(n,s);const a=n/s,p=a<1?6.5/a:5.6;E.left=-p*a,E.right=p*a,E.top=p,E.bottom=-p,E.updateProjectionMatrix(),O()}function Z(n){if(n.pointerType==="touch"&&n.type==="pointermove"||i||T.matches||!u||document.hidden||B&&!M)return;const s=no,a=(n.clientX-s.left)/s.width*2-1,p=1-(n.clientY-s.top)/s.height*2;if(M){X.set(a,p),$===0&&A.copy(X),C=!0,W();return}_.set(a,p),U()||O()}function ro(){if(M){C=!1,W();return}B||(_.set(10,10),!i&&!T.matches&&O())}function H(n){(n.pointerType!=="mouse"||n.type==="pointercancel")&&ro()}function ho(){document.hidden?(C=!1,$=0,N()):(O(),W())}function yo(){z=0,_.set(10,10),C=!1,$=0,Co()}const So=new ResizeObserver(vo),bo=new IntersectionObserver(([n])=>{u=n.isIntersecting,u?(O(),W()):(C=!1,$=0,N())});return So.observe(e),bo.observe(e),f.addEventListener("pointermove",Z),f.addEventListener("pointerleave",ro),M&&(f.addEventListener("pointerdown",Z),f.addEventListener("pointerup",H),f.addEventListener("pointercancel",H)),document.addEventListener("visibilitychange",ho),T.addEventListener("change",yo),vo(),W(),{configure(n,s){o=n,i=s,y.setClearColor(o.surfaceColor),d.uCorner.value.set(o.corner?.endsWith("left")?0:1,o.corner?.startsWith("top")?1:0),d.uWhiteSpectrum.value=o.backgroundMode==="white-spectrum"?1:0,d.uPrimary.value.set(o.primaryColor),d.uSecondary.value.set(o.secondaryColor),d.uAccent.value.set(o.accentColor),d.uWarm.value.set(o.warmColor),d.uSurface.value.set(o.surfaceColor),d.uIntensity.value=o.intensity,d.uSpread.value=o.spread,d.uPointSize.value=o.pointSize,d.uZoom.value=o.zoom,d.uRotation.value=o.rotation*Math.PI/180,d.uOffset.value.set(o.offsetX/100,o.offsetY/100),d.uRadius.value=o.radius??1.5,d.uSoftness.value=o.softness??.9,d.uGrain.value=o.grain??.13,d.uGrainScale.value=o.grainScale??1,d.uGridColor.value.set(o.gridColor??"#EDF1F4"),d.uGridOpacity.value=o.gridOpacity??0,d.uGridSpacing.value=o.gridSpacing??64,d.uGridWidth.value=o.gridWidth??1,d.uGridCursorRadius.value=o.cursorRadius??F.cursorRadius,d.uGridCursorStrength.value=o.cursorStrength??F.cursorStrength,d.uGridCursorColor.value.set(o.cursorColor??F.cursorColor),Co()},dispose(){l=!0,f.removeEventListener("pointerenter",V),window.removeEventListener("scroll",V),N(),So.disconnect(),bo.disconnect(),f.removeEventListener("pointermove",Z),f.removeEventListener("pointerleave",ro),M&&(f.removeEventListener("pointerdown",Z),f.removeEventListener("pointerup",H),f.removeEventListener("pointercancel",H)),document.removeEventListener("visibilitychange",ho),T.removeEventListener("change",yo);for(const n of D)n.dispose();j.clear(),y.dispose(),y.forceContextLoss(),y.domElement.remove(),delete e.dataset.ready}}}const eo={version:"1.0.0",source:"PSA Studio checked-in presets",artefactOverrides:{},productionScene:"development-mine-site (illustrative placeholder)",hero:{kind:"brand-pattern",variant:"radial-isometric",surfaceColor:"#EDF1F4",primaryColor:"#0094F8",secondaryColor:"#0018F8",accentColor:"#0018F8",warmColor:"#0018F8",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:28,offsetY:-25,pointSize:2.6,grain:.13,grainScale:1,radius:1.18,softness:.94,driftSpeed:.6,gridColor:"#C7D0D6",gridOpacity:1,gridSpacing:32,gridWidth:1,cursorRadius:180,cursorStrength:1,cursorColor:"#FFFFFF",textBlendMode:"hard-light",textColor:"#BFFFFF"},corner:{kind:"brand-pattern",variant:"radial-isometric-corner",surfaceColor:"#F8FAFC",primaryColor:"#0094F8",secondaryColor:"#F86400",accentColor:"#F86400",warmColor:"#F86400",density:58,zoom:1,speed:0,intensity:1,spread:0,rotation:0,offsetX:0,offsetY:0,pointSize:2.6,grain:.035,grainScale:1,radius:1.35,softness:.94,driftSpeed:.35,gridColor:"#C7D0D6",gridOpacity:.6,gridSpacing:32,gridWidth:.85,cursorRadius:180,cursorStrength:1,cursorColor:"#790000",textBlendMode:"hard-light",textColor:"#BFFFFF",corner:"bottom-right"},bento:{kind:"mining-bento",version:1,study:"radial",appearance:"full",cameras:{radial:{wide:{azimuth:45,elevation:44,zoom:.94,target:[-4.364622708814439,7,1.3797559831137423]},compact:{azimuth:45,elevation:44,zoom:1.05,target:[-4.364622708814439,-153,1.3797559831137423]}},terrain:{wide:{azimuth:37,elevation:40,zoom:.98,target:[-9.364622708814439,5,5.379755983113743]},compact:{azimuth:37,elevation:40,zoom:1.05,target:[-9.364622708814439,-155,5.379755983113743]}}}},globe:{kind:"global-support",version:2,rotationSpeed:.035,longitude:-40,latitude:22,dotSize:2.1,markerSize:1,arcOpacity:.65,showArcs:!0,locations:[{id:"alaska",name:"Alaska",latitude:61,longitude:-147},{id:"northern-canada",name:"Northern Canada",latitude:65,longitude:-112},{id:"western-north-america",name:"Western North America",latitude:45,longitude:-116},{id:"gulf-region",name:"Gulf of Mexico region",latitude:23,longitude:-88},{id:"northern-south-america",name:"Northern South America",latitude:8,longitude:-66},{id:"andes",name:"Andean South America",latitude:-27,longitude:-70},{id:"scandinavia",name:"Scandinavia",latitude:61,longitude:15},{id:"central-asia",name:"Central Asia",latitude:56,longitude:90},{id:"east-asia",name:"East Asia",latitude:43,longitude:103},{id:"arabian-peninsula",name:"Arabian Peninsula",latitude:24,longitude:46},{id:"west-africa-coast",name:"Western Africa coast",latitude:20,longitude:-16},{id:"west-africa-inland",name:"Western Africa inland",latitude:19,longitude:-7},{id:"sahel",name:"Sahel",latitude:17,longitude:2},{id:"gulf-of-guinea",name:"Gulf of Guinea",latitude:7,longitude:-14},{id:"central-africa",name:"Central Africa",latitude:5,longitude:8},{id:"congo-region",name:"Congo region",latitude:-7,longitude:16},{id:"east-africa",name:"East Africa",latitude:-6,longitude:29},{id:"southwest-africa",name:"Southwestern Africa",latitude:-19,longitude:19},{id:"southeast-africa",name:"Southeastern Africa",latitude:-18,longitude:30},{id:"southern-africa",name:"Southern Africa",latitude:-29,longitude:25},{id:"madagascar",name:"Madagascar",latitude:-20,longitude:47},{id:"western-australia",name:"Western Australia",latitude:-28,longitude:117},{id:"northeast-australia",name:"Northeastern Australia",latitude:-19,longitude:143},{id:"southeast-australia",name:"Southeastern Australia",latitude:-32,longitude:148},{id:"toronto",name:"Toronto",latitude:43.6532,longitude:-79.3832}]},mine:{kind:"mine-site",name:"Exploration site",backgroundColor:"#F8FAFC",structureColor:"#718591",dotColor:"#718591",terrainColor:"#B4C4CF",activityColor:"#F86400",pointSize:1.25,dotSpacing:.75,lineOpacity:1,terrainOpacity:.7,terrainRelief:1,terrainSpacing:2,showDots:!1,showLines:!0,showTerrain:!0,showVegetation:!0,showRoads:!0,showRoutes:!1,trafficCount:6,trafficSpeed:1,machineSpeed:1,microMotion:1,cameraAzimuth:45,cameraElevation:35.264,cameraZoom:1,focus:"site",objects:{},routes:[{id:"western",name:"Western drilling support",speed:2.8,stops:[{station:"warehouse",duration:5},{station:"western-pad",duration:8},{station:"core",duration:5}]},{id:"central",name:"Central drilling support",speed:2.6,stops:[{station:"fuel",duration:6},{station:"central-pad",duration:9},{station:"warehouse",duration:5}]},{id:"eastern",name:"Eastern drilling support",speed:2.7,stops:[{station:"workshop",duration:6},{station:"eastern-pad",duration:8},{station:"core",duration:5}]}],schemaVersion:5,showFills:!0,surfaceColor:"#E0E7EC",trafficScale:1,artefacts:{},terrainFillMix:1,equipmentLineColor:null,colorTreatment:"source",siteLayout:"original"},desktopBento:{kind:"mining-bento",version:1,study:"terrain",appearance:"full",cameras:{terrain:{wide:{azimuth:-59.19757812500001,elevation:11.9571875,zoom:2.5,target:[-19.16975229275911,35.85559606604428,-23.23209664500339]},compact:{azimuth:37,elevation:40,zoom:1.05,target:[-9.364622708814439,-155,5.379755983113743]}},radial:{wide:{azimuth:45,elevation:44,zoom:.94,target:[-4.364622708814439,7,1.3797559831137423]},compact:{azimuth:45,elevation:44,zoom:1.05,target:[-4.364622708814439,-153,1.3797559831137423]}}}},desktopMinePresets:{exploration:null,development:null},desktopArtefactOverrides:{},terrain:{kind:"isometric-pattern",surfaceColor:"#F8FAFC",lineColor:"#0094F8",accentColor:"#0054B8",density:72,lineOpacity:.2,elevation:1,radius:4.7,speed:1,zoom:1,offsetX:0,offsetY:0,reveal:0,variant:"terrain-reveal"}};function Ko(e,t){const c=t==="mining"?{...eo.hero,surfaceColor:"#F8FAFC",primaryColor:"#40D4FF",secondaryColor:"#0054B8",accentColor:"#0054B8",warmColor:"#0054B8",zoom:1.18,speed:.4,intensity:.9,offsetY:0,gridOpacity:.24,gridSpacing:34,cursorStrength:.75}:t==="corner"?{...eo.corner,cursorStrength:0}:eo[t],o=Ho(e,c,!1);return{dispose:()=>o.dispose()}}return Q.mount=Ko,Object.defineProperty(Q,Symbol.toStringTag,{value:"Module"}),Q})({},PSA_THREE);
