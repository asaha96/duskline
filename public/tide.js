import * as T from './three.module.js'

// Displace a dense patch over the harbor. Normals come from the same waves,
// with shorter capillary ripples and a velocity-aligned wake for each swimmer.
export function sea() {
  const wakes = Array.from({ length: 4 }, () => new T.Vector4(999, 999, 0, 0))
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    uniforms: { time: { value: 0 }, wakes: { value: wakes } },
    vertexShader: `
   varying vec3 world;
   varying vec2 slope;
   uniform float time;
   void wave(inout vec3 p,vec2 dir,float k,float a,float speed){
      float phase=dot(dir,p.xz)*k-time*speed;
      p.y+=a*sin(phase);
      slope+=dir*k*a*cos(phase);
   }
   void main(){
     vec3 p=(modelMatrix*vec4(position,1.)).xyz;
     slope=vec2(0.);
     wave(p,vec2(.6,.8),.82,.087,1.7);
     wave(p,vec2(-.8,.6),1.45,.049,2.2);
     wave(p,vec2(.18,-.98),2.9,.027,3.4);
     world=p;
     gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
   }`,
    fragmentShader: `
   varying vec3 world; varying vec2 slope;
   uniform vec4 wakes[4]; uniform float time;
   void main(){
     vec2 p=world.xz;
     vec3 v=normalize(cameraPosition-world);
     float range=length(cameraPosition-world);
     vec2 r=slope+.04*vec2(sin(p.x*7.+sin(p.y*4.+time)+time*3.),cos(9.*p.y+sin(p.x*3.)-time*4.))*exp(-.037*range);
     float foam=0.;
     for(int i=0;i<4;i++){
       vec2 d=p-wakes[i].xy,vel=wakes[i].zw;
       float dist=length(d),sp=length(vel);
       if(dist<8.){
         vec2 dir=vel/max(.01,sp);
         float trail=-dot(d,dir);
         float side=abs(dot(d,vec2(dir.y,-dir.x)));
         float crest=sin(dist*14.-time*6.+sin(d.x*7.+d.y*6.)*.62);
         float arc=exp(-7.*abs(side-.3-.28*trail))*smoothstep(.0,.6,trail)*min(1.,sp*.23)*exp(-trail*.32);
         foam+=arc*(1.+.65*crest)+smoothstep(.63,1.,crest)*exp(-dist*1.7);
         r+=d/max(.1,dist)*(.135*exp(-dist*.7)*crest+arc*.2);
       }
     }
     vec3 n=normalize(vec3(-r.x,1.,-r.y));
     float fresnel=pow(1.-clamp(abs(dot(v,n)),0.,1.),3.);
     vec3 ray=reflect(-v,n);
     vec3 sky=mix(vec3(.21,.68,.76),vec3(.022,.17,.4),smoothstep(0.,.72,ray.y));
     vec3 water=mix(vec3(.004,.078,.14),vec3(.015,.47,.49),.48+1.6*r.y);
     vec3 color=mix(water,sky,.16+.75*fresnel);
     float light=max(0.,dot(ray,normalize(vec3(.42,.39,-1.))));
     color+=vec3(1.,.95,.7)*(pow(light,160.)*1.8+.3*pow(light,30.));
     color=mix(color,vec3(.76,1.,1.),clamp(foam,0.,.95));
     if(!gl_FrontFacing)color=vec3(.02,.22,.3)+.38*color;
     gl_FragColor=vec4(color,clamp(.51+.4*fresnel+foam,.34,.94));
     #include <colorspace_fragment>
   }`,
  })
  const patch = new T.Mesh(new T.PlaneGeometry(136, 136, 196, 196), material)
  patch.rotation.x = -Math.PI / 2
  return patch
}
