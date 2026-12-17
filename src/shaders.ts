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
uniform vec3 tint;
uniform vec3 lamp;
vec3 studio(vec3 o,vec3 d){
 vec3 base=vec3(.034,.052,.082)+vec3(.065,.092,.124)*exp(-6.*abs(d.y+.14));
 if(d.y<-.001){
 vec2 q=(o+d*((-1.56-o.y)/d.y)).xz;
 float r=length(q);
 vec2 grid=abs(fract(q/.64+.5)-.5);
 vec2 width=max(fwidth(q/.64),vec2(.001));
 float line=1.-smoothstep(.0,1.1,min(grid.x/width.x,grid.y/width.y));
 base+=vec3(.15,.19,.22)*exp(-.088*r*r);
 base+=vec3(.082,.11,.14)*line*exp(-.045*r*r);
 vec2 b=max(abs(q)-vec2(1.95,.55),0.);
 base*=1.-.86*exp(-4.*dot(b,b));
 base+=tint*power*.21*exp(-4.*pow(abs(q.y+.52),2.)-.53*q.x*q.x);
 base+=vec3(.16,.33,.42)*exp(-22.*abs(abs(q.y)-.64)-.25*q.x*q.x);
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
const vec3 size=vec3(2.,1.5,.6);
float edge(vec3 a){
 vec3 v=size-abs(a);
 return max(min(v.x,v.y),min(max(v.x,v.y),v.z));
}
void main(){
 vec3 d=normalize(p-cameraPosition),N=normalize(n);
 vec3 rd=reflect(d,N),t=refract(d,N,1./1.5);
 vec3 L=(sign(t)*size-p)/(t+1.e-7);
 float len=min(min(L.x,L.y),L.z);
 vec3 q=p+t*len;
 vec3 axis=abs(q)/size;
 vec3 normal=sign(q)*step(max(axis.yzx,axis.zxy),axis);
 float side=1.-abs(dot(normal,N));
 vec3 outDir=mix(d,reflect(d,normal),side);
 vec3 bg=studio(q,outDir);
 float f=.048+.84*pow(1.-abs(dot(d,N)),5.);
 float e=max(edge(p),0.),b=max(edge(q),0.);
 vec3 col=bg*exp(-len*vec3(.26,.12,.08))+vec3(.008,.032,.045)*len;
 col=mix(col,vec3(.035,.105,.14)+reflectors(reflect(t,normal))*.32,.67*side);
 col+=reflectors(rd)*(f+.065)+vec3(.012,.024,.045);
 vec3 rim=vec3(.62,.88,1.);
 col+=rim*(.74*exp(-145.*b)+.21*exp(-25.*b)+.28*exp(-220.*abs(b-.035)));
 col+=rim*(.92*exp(-130.*e)+.16*exp(-17.*e)+.25*exp(-320.*abs(e-.036)));
 col+=reflectors(rd)*(1.-smoothstep(.0,.022,e))*.82;
 col+=rim*(.18+.68*pow(abs(sin(p.x*2.+p.y*1.8)),12.))*exp(-220.*abs(e-.018));
 col+=power*tint*.075*exp(-.55*dot(p.xy,p.xy));
 gl_FragColor=vec4(mix(col,studio(p,d)+rim*.23*exp(-150.*e),inspect*.78),1.);
}`;
export const pointVertex = `
attribute float weight;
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
 colorOut=mix(tint,vec3(.76,.91,1.),inspect)*intensity*weight;
 gl_Position=projectionMatrix*v;
 gl_PointSize=clamp(scale*(.74+weight*.68)/(-v.z),1.,14.);
}`;
export const pointFragment = `
varying vec3 colorOut;
void main(){
 vec2 v=gl_PointCoord-.5;
 float r=dot(v,v);
 gl_FragColor=vec4(colorOut*(exp(-r*24.)+.085*exp(-r*10.)),1.);
}`;
