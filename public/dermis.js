import * as T from './three.module.js'

// One repeatable field for all complexions. Mipmaps integrate the pores into
// smoother shading at game distance. Nothing here needs a canvas or a file.
function dermalField() {
  const n = 512,
    data = new Uint8Array(n * n * 4)
  let seed = 237
  function random() {
    seed = (seed * 48271) % 2147483647
    return seed / 2147483647
  }
  const height = new Float32Array(n * n)
  function pit(radius, channel) {
    const x = random() * n,
      y = random() * n,
      k = random()
    for (let j = Math.floor(y - radius); j <= y + radius; j++) {
      for (let i = Math.floor(x - radius); i <= x + radius; i++) {
        const r = ((i - x) ** 2 + (j - y) ** 2) / (radius * radius)
        if (r >= 1) continue
        const index = (i & 511) + n * (j & 511)
        if (channel === 0) height[index] -= (1 - r) ** 2 * (0.45 + k)
        else
          data[4 * index + channel] = Math.max(
            data[4 * index + channel],
            Math.round(245 * (1 - r) ** 1.4 * k),
          )
      }
    }
  }
  for (let i = 0; i < 17500; i++) pit(0.77 + random() * 1.6, 0)
  for (let i = 0; i < 690; i++) pit(3 + random() * 18, 2)
  for (let i = 0; i < 305; i++) pit(0.9 + random() ** 3 * 6, 3)
  for (let i = 0; i < height.length; i++) {
    data[4 * i] = 128 + Math.round(69 * (height[(i + 1) % height.length] - height[i]))
    data[4 * i + 1] = 128 + Math.round(69 * (height[(i + n) % height.length] - height[i]))
  }
  const field = new T.DataTexture(data, n, n)
  field.wrapS = field.wrapT = T.RepeatWrapping
  field.magFilter = T.LinearFilter
  field.minFilter = T.LinearMipmapLinearFilter
  field.generateMipmaps = true
  field.needsUpdate = true
  return field
}
const field = dermalField()
export const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.61, side: T.DoubleSide })
skin.onBeforeCompile = (shader) => {
  shader.uniforms.field = { value: field }
  shader.vertexShader =
    'varying vec3 localPos;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nlocalPos=position;')
  shader.fragmentShader =
    'varying vec3 localPos; uniform sampler2D field;\n' +
    shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
    #include <color_fragment>
    vec2 uvSkin=(localPos.xy+localPos.z*vec2(.24,-.17))*12.8;
    vec4 cell=texture2D(field,uvSkin);
    vec4 blood=texture2D(field,uvSkin*.48+vec2(.017,.361));
    vec2 plane=vec2(abs(localPos.x),localPos.y);
    vec2 cheek=(plane-vec2(.044,.042))*vec2(34.,71.);
    float blush=exp(-dot(cheek,cheek));
    float oil=exp(-plane.x*plane.x*3600.)+.47*smoothstep(.09,.14,plane.y);
    float bridge=exp(-dot((plane-vec2(.015,.045))*vec2(42.,65.),(plane-vec2(.015,.045))*vec2(42.,65.)));
    float speck=(blush+.62*bridge)*blood.a;
    vec4 fine=texture2D(field,uvSkin*1.81);
    float zone=exp(-pow(abs(plane.y-.051)*39.,2.));
    float sunspot=smoothstep(.17,.56,fine.a)*zone;
    float jaw=smoothstep(.018,.055,-plane.y);
    diffuseColor.rgb*=vec3(1.,.985,.972)-vec3(.25,.38,.42)*sunspot;
    diffuseColor.rgb*=1.+.042*(fine.b-.39)-.13*jaw;
    diffuseColor.rgb+=vec3(.007,.002,.001)*blush;
    diffuseColor.rgb*=vec3(1.0,.98,.975)+(cell.b-.39)*vec3(.081,-.029,-.053);
    diffuseColor.rgb*=1.-.11*(blood.b-.4)-.64*speck-.15*cell.a;
  `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
    #include <roughnessmap_fragment>
    roughnessFactor=clamp(.565-.082*oil+.082*cell.b-.023*blush,.46,.69);
  `,
      )
      .replace(
        '#include <normal_fragment_maps>',
        `
    #include <normal_fragment_maps>
    vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
    vec2 du=dFdx(uvSkin),dv=dFdy(uvSkin);
    vec3 tx=dx*dv.y-dy*du.y, ty=dy*du.x-dx*dv.x;
    vec2 slope=cell.rg-vec2(.502)+.42*(fine.rg-vec2(.502));
    float scale=sign(du.x*dv.y-du.y*dv.x)*inversesqrt(max(1.e-24,max(dot(tx,tx),dot(ty,ty))));
    normal=normalize(normal+scale*.27*(tx*slope.x+ty*slope.y));
  `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
    float facing=saturate(dot(normal,normalize(vViewPosition)));
    float edge=pow(1.-facing,2.);
    vec3 wrap=vec3(.087,.033,.028)+edge*vec3(.27,.107,.072);
    float scatter=pow(1.-abs(dot(normal,normalize(vec3(.72,.47,.48)))),3.);
    outgoingLight+=diffuseColor.rgb*vec3(.145,.051,.025)*scatter;
    outgoingLight*=1.-.11*smoothstep(.053,.083,plane.x);
    outgoingLight+=diffuseColor.rgb*(wrap+vec3(.037,.004,.002)*blush);
    outgoingLight+=vec3(.095,.062,.045)*edge*edge;
    #include <opaque_fragment>
  `,
      )
}
