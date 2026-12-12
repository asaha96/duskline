import * as T from './three.module.js'

// Project two cloud layers onto the sky. The horizon stays independent of camera travel.
export function firmament(scene, d) {
  const colors = [
    [0xffd499, 0xffbb7e, 0x23669d, 0xfff3dc],
    [0xabede5, 0xa8fff4, 0x16377b, 0xacf4f3],
    [0xf7988a, 0xfd8f62, 0x3b306d, 0xffc7aa],
    [0xff9363, 0xff7422, 0x372035, 0xb85239],
    [0x8f8cdb, 0xc584cb, 0x101739, 0x9695d9],
  ][d]
  const mat = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      time: { value: 0 },
      haze: { value: new T.Color(colors[0]) },
      sun: { value: new T.Color(colors[1]) },
      zenith: { value: new T.Color(colors[2]) },
      vapor: { value: new T.Color(colors[3]) },
    },
    vertexShader:
      'varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
   varying vec3 ray;
   uniform float time;
   uniform vec3 haze,sun,zenith,vapor;
   float hash(vec2 p){
     vec3 k=fract(p.xyx*vec3(.1031,.103,.0973));
     k+=dot(k,k.yzx+33.33);
     return fract((k.x+k.y)*k.z);
   }
   float noise(vec2 p){
     vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
     return mix(mix(hash(i),hash(i+vec2(1.,0.)),u.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),u.x),u.y);
   }
   float clouds(vec2 p){
     float sum=0.,scale=.53;
     for(int j=0;j<6;j++){
       sum+=scale*noise(p);
       p=mat2(1.61,1.23,-1.23,1.61)*p+5.7;
       scale*=.496;
     }
     return sum;
   }
   void main(){
    vec3 n=normalize(ray);
    float dist=distance(n,normalize(vec3(.46,.26,-1.)));
    vec3 base=mix(haze,zenith,smoothstep(-.06,.56,n.y));
    base+=sun*.78*exp(-dist*3.9);
    float disc=1.-smoothstep(.082,.084,dist);
    base=mix(base,vec3(1.,.947,.77),disc);
    if(n.y>.005){
      vec2 q=1.87*n.xz/(n.y+.112)+vec2(.011*time,.004*time);
      float a=clouds(q),b=clouds(q*.68+16.);
      float density=smoothstep(.455,.68,a+.18*(b-.5))*smoothstep(.014,.21,n.y);
      float lining=1.-smoothstep(.48,.665,a);
      vec3 puff=mix(vapor*.57,vapor*1.21,clamp(.45+lining*.8+1.6*(b-.5),0.,1.));
      base=mix(base,puff+sun*exp(-dist*3.)*lining,density*.94);
      base+=.22*sun*exp(-10.*dist);
    }
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
   }`,
  })
  const sky = new T.Mesh(new T.SphereGeometry(500, 40, 24), mat)
  sky.renderOrder = -100
  sky.frustumCulled = false
  scene.add(sky)
  return sky
}

// A single vertex-colored draw call for the gardens. Branches, petals and
// grass share the same wind field but bend in proportion to their flexibility.
export function gardens(scene, d, rand) {
  const pos = [],
    tint = [],
    flex = [],
    indices = [],
    { sin, cos, PI } = Math
  const V = (x, y, z) => new T.Vector3(x, y, z)
  const leaves = [
    [0x244741, 0x35745b, 0x86ad62, 0xe69b45, 0xffcb5f],
    [0x16445b, 0x167d7c, 0x60ccc6, 0x86ffde, 0xc1f6ed],
    [0x4c2940, 0xb34048, 0xe96548, 0xff8c41, 0xffc374],
    [0x511921, 0x983423, 0xc4561c, 0xf95517, 0xffbc50],
    [0x212959, 0x63378a, 0x9953aa, 0xff7ca9, 0xfab9da],
  ][d]
  const palette = new Map()
  function point(v, c, k, w) {
    if (!palette.has(c)) palette.set(c, new T.Color(c))
    const a = palette.get(c)
    pos.push(v.x, v.y, v.z)
    tint.push(a.r * k, a.g * k, a.b * k)
    flex.push(w)
  }
  function branch(a, b, r1, r2) {
    const axis = b.clone().sub(a).normalize()
    const right = axis
        .clone()
        .cross(V(0, 0, 1))
        .normalize(),
      up = axis.clone().cross(right)
    const start = flex.length
    for (let i = 0; i < 6; i++) {
      const f = (i * PI) / 3,
        off = right.clone().multiplyScalar(sin(f)).addScaledVector(up, cos(f))
      point(a.clone().addScaledVector(off, r1), 0x382237, 0.75 + sin(f) * 0.31, 0)
      point(b.clone().addScaledVector(off, r2), 0x573636, 0.91 + sin(f) * 0.26, 0)
      const j = start + 2 * i,
        k = start + 2 * ((i + 1) % 6)
      indices.push(j, k, k + 1, j, k + 1, j + 1)
    }
  }
  function spray(v, r, c, tall, wind, light) {
    const a = rand() * 6.28,
      k = flex.length
    const off = V(r * sin(a), 0, r * cos(a)),
      tip = V(-r * cos(a), r * tall, r * sin(a))
    point(v, c, light * 0.5, wind * 0.45)
    point(v.clone().addScaledVector(off, 0.45).addScaledVector(tip, 0.49), c, light, wind)
    point(v.clone().add(tip), c, light * 1.28, wind)
    point(v.clone().addScaledVector(off, -0.38).addScaledVector(tip, 0.5), c, light * 0.93, wind)
    indices.push(k, k + 1, k + 2, k + 2, k + 3, k)
  }
  function tree(x, y, z, size) {
    const base = V(x, y, z)
    const elbow = base.clone().add(V(0.42 * size, 1.65 * size, -0.44 * size))
    branch(base, elbow, 0.29 * size, 0.195 * size)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4,
        reach = (1.05 + rand() * 1.58) * size
      const mid = elbow.clone().add(V(sin(a) * reach * 0.63, (0.45 + rand()) * size, cos(a) * reach * 0.52))
      const crown = elbow.clone().add(V(sin(a) * reach, (1.5 + rand() * 1.8) * size, cos(a) * reach))
      branch(elbow, mid, 0.122 * size, 0.083 * size)
      branch(mid, crown, 0.087 * size, 0.032 * size)
      for (let i = 0; i < 187; i++) {
        const b = rand() * 6.28,
          r = Math.sqrt(rand()) * 1.39 * size
        const lift = rand() - 0.49
        const shade = Math.min(4, Math.floor(rand() * 2.3 + 1.55 + lift * 2.7))
        spray(
          crown.clone().add(V(sin(b) * r, lift * size, cos(b) * r)),
          (0.23 + rand() * 0.56) * size,
          leaves[Math.max(0, shade)],
          0.24 + rand() * 0.87,
          0.19,
          1.18 + lift * 0.92,
        )
      }
    }
  }
  for (let k = 0; k < 4; k++) {
    const a = (k * PI) / 2
    for (let i = -3; i <= 3; i++) {
      const along = i * 16.3 + rand() * 2
      const v = (u, y, r) => V(u * cos(a) - r * sin(a), y, u * sin(a) + r * cos(a))
      if (i % 2 !== 0) {
        const p = v(along, -1, 61)
        tree(p.x, p.y, p.z, 1 + rand() * 0.62)
      }
      for (let j = 0; j < 194; j++) {
        const p = v(along + (rand() - 0.5) * 9, 0.02, 57.46 + rand() * 1.29)
        const height = rand() * 0.59 + 0.13
        for (let l = 0; l < 3; l++) spray(p, 0.11 + rand() * 0.12, leaves[l], height * 4, 0.08, 1.04)
        if (j % 3 === 0) {
          const tip = p.clone().add(V(0, height + 0.08, 0))
          for (let l = 0; l < 5; l++) spray(tip, 0.06 + rand() * 0.1, leaves[3 + (j % 2)], rand(), 0.08, 1.56)
        }
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(tint, 3))
  geo.setAttribute('wind', new T.Float32BufferAttribute(flex, 1))
  geo.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: { ...T.UniformsUtils.clone(T.UniformsLib.fog), time: { value: 0 } },
    side: T.DoubleSide,
    vertexColors: true,
    fog: true,
    vertexShader: `
    #include <fog_pars_vertex>
    varying vec3 shade; uniform float time; attribute float wind;
    void main(){
      vec3 p=position;
      p.x+=wind*(sin(time*2.+p.z*.77)+.47*cos(p.x*1.8+time*3.));
      p.z+=wind*.57*sin(p.z*.82+time);
      shade=color;
      vec4 mvPosition=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
    fragmentShader: `
    #include <fog_pars_fragment>
    varying vec3 shade;
    void main(){
      gl_FragColor=vec4(shade,1.);
      #include <colorspace_fragment>
      #include <fog_fragment>
    }`,
  })
  const garden = new T.Mesh(geo, material)
  scene.add(garden)
  return garden
}
