uniform sampler2D uPhoto;
uniform sampler2D uRidge;
uniform sampler2D uGrid;
uniform sampler2D uOutline;
uniform sampler2D uTopRadial;
uniform sampler2D uBottomRadial;
uniform vec3 uSurface;
uniform vec3 uLine;
uniform vec3 uAccent;
uniform vec2 uCrop;
uniform vec2 uOffset;
uniform vec2 uPointer;
uniform float uZoom;
uniform float uRadius;
uniform float uActivity;
uniform float uStrength;
uniform float uPhotoOpacity;
uniform float uTrace;
uniform float uRadialScale;
uniform float uRadialOpacity;
varying vec2 vUv;

float inside(vec2 p) { return step(0.0,p.x)*step(p.x,1.0)*step(0.0,p.y)*step(p.y,1.0); }
void main() {
  vec2 p = (vUv-.5)*uCrop/uZoom + .5 - uOffset;
  float bounds = inside(p);
  vec2 gridUv = vec2((p.x*896.0+.275)/896.413, 1.0-((1.0-p.y)*504.0+.238)/504.476);
  float grid = texture2D(uGrid,gridUv).a;
  float ridge = texture2D(uRidge,p).a * bounds;
  float scale = max(.001,uRadialScale);
  vec2 top = (p-vec2(.5,1.0))/(2.0*scale)+.5;
  vec2 bottom = (p-vec2(.5,0.0))/(2.0*scale)+.5;
  float radial = max(texture2D(uTopRadial,top).a*inside(top),texture2D(uBottomRadial,bottom).a*inside(bottom));
  vec2 delta = (p-uPointer)*vec2(896.0/504.0,1.0);
  float hover = exp(-dot(delta,delta)/(uRadius*uRadius))*uActivity;
  vec3 colour = uSurface;
  float gridAlpha = grid*ridge*clamp((radial*uRadialOpacity + hover*1.4)*uStrength,0.0,1.0);
  colour = mix(colour,mix(uLine,uAccent,hover*.65),gridAlpha);
  float trace = texture2D(uOutline,p).a*step(p.x,uTrace)*bounds;
  colour = mix(colour,mix(uLine,uAccent,.12+hover*.5),trace*clamp((1.1+hover*.7)*uStrength,0.0,1.0));
  vec4 photo = texture2D(uPhoto,p);
  colour = mix(colour,photo.rgb,uPhotoOpacity*bounds);
  gl_FragColor = vec4(colour,1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}
