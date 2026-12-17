export const world = `
varying vec3 p;
varying vec3 n;
void main(){
 p=(modelMatrix*vec4(position,1.)).xyz;
 n=normal;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`;
export const environment = `
varying vec3 p;
varying vec3 n;
uniform float power;
uniform float floorY;
uniform vec2 footprint;
uniform vec3 tint;
uniform vec3 lamp;
vec3 studio(vec3 o,vec3 d){
 vec3 base=vec3(.034,.052,.082)+vec3(.065,.092,.124)*exp(-6.*abs(d.y+.14));
 if(d.y<-.001){
 vec2 q=(o+d*((floorY-o.y)/d.y)).xz;
 float r=length(q);
 vec2 grid=abs(fract(q/.64+.5)-.5);
 vec2 width=max(fwidth(q/.64),vec2(.001));
 float line=1.-smoothstep(.0,1.1,min(grid.x/width.x,grid.y/width.y));
 base+=vec3(.15,.19,.22)*exp(-.088*r*r);
 base+=vec3(.082,.11,.14)*line*exp(-.045*r*r);
 vec2 b=max(abs(q)-footprint,0.);
 base*=1.-.86*exp(-4.*dot(b,b));
 base+=tint*power*.21*exp(-4.*pow(abs(q.y+footprint.y),2.)-.53*q.x*q.x);
 base+=vec3(.16,.33,.42)*exp(-22.*abs(abs(q.y)-footprint.y-.09)-.25*q.x*q.x);
 }
 return base;
}
vec3 reflectors(vec3 d){
 float h=d.x+.34*d.y;
 float strip=exp(-80.*abs(h+.69))+.42*exp(-10.*abs(h+.70))+.56*exp(-22.*abs(h-.83));
 float top=smoothstep(.34,.36,d.y)*(1.-smoothstep(.37,.73,d.y));
 return vec3(.79,.92,1.)*(strip+top+.1)+power*tint*pow(max(dot(d,lamp),0.),34.);
}
`;
export const glass =
  environment +
  `
uniform float inspect;
uniform bool colored;
uniform sampler2D innerImage,innerDepth;
uniform vec2 viewport;
uniform vec4 planes[20];
uniform int planeCount;
// Second-smallest face distance approximates bevel width.
float edge(vec3 a){
 float lo=99.,hi=99.;
 for(int i=0;i<20;i++){
  if(i>=planeCount)break;
  float gap=planes[i].w-dot(planes[i].xyz,a);
  hi=min(hi,max(lo,gap));lo=min(lo,gap);
 }
 return hi;
}
void main(){
 vec3 d=normalize(p-cameraPosition),N=normalize(n);
 vec3 rd=reflect(d,N),t=refract(d,N,1./1.5);
 float len=99.;
 vec3 normal=N;
 if(planeCount==0){
  len=-2.*dot(p,t);
  normal=normalize(p+t*len);
 }else{
  for(int i=0;i<20;i++){
   if(i>=planeCount)break;
   vec4 plane=planes[i];
   float rate=dot(plane.xyz,t);
   if(rate>0.00001){
    float hit=(plane.w-dot(plane.xyz,p))/rate;
    if(hit<len){len=hit;normal=plane.xyz;}
   }
  }
 }
 vec3 q=p+t*len;
 float side=1.-smoothstep(.69,.79,dot(normal,t));
 vec3 outgoing=refract(t,-normal,1.5);
 vec3 outDir=dot(outgoing,outgoing)<.1?reflect(d,normal):outgoing;
 vec3 bg=studio(q,outDir);
 float f=.048+.84*pow(1.-abs(dot(d,N)),5.);
 float e=max(edge(p),0.),b=max(edge(q),0.);
 if(planeCount==0)e=pow(abs(dot(d,N)),2.);
 vec3 col=bg*exp(-len*vec3(.26,.12,.08))+vec3(.008,.032,.045)*len;
 col=mix(col,vec3(.035,.105,.14)+reflectors(reflect(t,normal))*.32,.67*side);
 // Composite behind the entry face, in front of the rear reflection.
 // Depth is perspective depth from the same camera (near .1, far 100).
 if(colored){
  vec2 uv=gl_FragCoord.xy/viewport;
  vec4 sampleColor=texture2D(innerImage,uv);
  float z=texture2D(innerDepth,uv).r;
  float travel=(10./(100.-99.9*z))/max(.01,-(mat3(viewMatrix)*d).z)-distance(cameraPosition,p);
  float coverage=step(0.,travel)*(1.-inspect);
  float pass=coverage*(1.-f)*smoothstep(.0,.045,e);
  vec3 absorption=exp(-max(0.,travel)*vec3(.125,.078,.038));
  // Normal blending on a transparent target stores premultiplied RGB.
  col=col*(1.-pass*sampleColor.a)+sampleColor.rgb*absorption*pass;
  float band=rd.x+.36*rd.y;
  float sheen=.092*exp(-16.*abs(band+.42))+.052*exp(-8.*abs(band-.49));
  col+=vec3(.67,.87,1.)*sheen*(1.-inspect);
 }
 col+=reflectors(rd)*(f+.065)+vec3(.012,.024,.045);
 vec3 rim=vec3(.62,.88,1.)*(planeCount>=12?.68:1.);
 col+=rim*(.74*exp(-145.*b)+.21*exp(-25.*b)+.28*exp(-220.*abs(b-.035)));
 col+=rim*(.92*exp(-130.*e)+.16*exp(-17.*e)+.25*exp(-320.*abs(e-.036)));
 col+=reflectors(rd)*(1.-smoothstep(.0,.022,e))*.82;
 col+=rim*(.18+.68*pow(abs(sin(p.x*2.+p.y*1.8)),12.))*exp(-220.*abs(e-.018));
 col+=power*tint*.075*exp(-.55*dot(p.xy,p.xy));
 col=mix(col,studio(p,d)+rim*.23*exp(-150.*e),inspect*.78);
 if(colored&&inspect>.5){
  vec4 structure=texture2D(innerImage,gl_FragCoord.xy/viewport);
  col=col*(1.-structure.a)+structure.rgb;
 }
 gl_FragColor=vec4(col,1.);
}`;
export const pointVertex = `
attribute float weight;
attribute vec3 pigment;
uniform bool colored;
varying float opacity;
attribute vec3 surface;
uniform vec3 lamp;
uniform float power,angle,wave,scale,inspect;
uniform vec3 tint;
varying vec3 colorOut;
void main(){
 vec4 v=modelViewMatrix*vec4(position,1.);
 float preferred=position.x*.12+position.y*.08;
 float a=angle-preferred;
 float w=wave-position.y*.26;
 float response=exp(-a*a*1.9-w*w*.55);
 float intensity=mix(.001+power*response,.76,inspect);
 // Surface facing and directional shading help distinguish overlapping layers.
 if(dot(surface,surface)>.5){
  float facing=dot(surface,normalize(cameraPosition-position));
  float light=.72+.55*max(dot(surface,lamp),0.);
  intensity*=mix((.15+.85*smoothstep(-.18,.2,facing))*light,1.,inspect);
 }
 colorOut=mix(tint,vec3(.76,.91,1.),inspect)*intensity*weight;
 opacity=1.;
 if(colored){
  float diffuse=max(dot(surface,lamp),0.);
  float shade=.69+.37*diffuse+.075*surface.y;
  vec3 lightTint=mix(vec3(1.),.25+.75*tint,min(1.,abs(wave)));
  colorOut=mix(pigment*shade*lightTint,vec3(.65,.87,1.),inspect);
  opacity=mix(clamp(power*response*1.12,0.,1.),.85,inspect);
 }
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(scale*(colored?2.05:1.)*(.74+weight*.68)/(-v.z),1.,14.);
}`;
export const pointFragment = `
uniform bool colored;
varying float opacity;
varying vec3 colorOut;
void main(){
 vec2 v=gl_PointCoord-.5;
 float r=dot(v,v);
 if(colored){
  if(r>.25||opacity<.004)discard;
  gl_FragColor=vec4(colorOut*(1.-.32*r),opacity);
  return;
 }
 gl_FragColor=vec4(colorOut*(exp(-r*24.)+.085*exp(-r*10.)),1.);
}`;
