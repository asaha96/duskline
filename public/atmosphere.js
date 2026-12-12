import * as T from './three.module.js'
const PI = Math.PI
// The host supplies water height and the actual hit zones. Rain and waves are cosmetic.
export function atmosphere(group, weather) {
  const pieces = []
  function add(mesh) {
    group.add(mesh)
    pieces.push(mesh)
    return mesh
  }
  let tide, rain
  if (weather === 'flood') {
    tide = add(
      new T.Mesh(
        new T.PlaneGeometry(118, 118),
        new T.ShaderMaterial({
          transparent: true,
          depthWrite: false,
          uniforms: { time: { value: 0 } },
          vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
          fragmentShader: `varying vec2 v;uniform float time;
      void main(){
        float w=sin(1.3*v.y+time*1.7+sin(v.x*.41))+sin(v.x*.54-v.y*1.9+time*2.4)+sin(v.x*.84+time*.7);
        vec3 col=mix(vec3(.01,.14,.24),vec3(.045,.58,.63),.46+w*.14);
        col+=.54*smoothstep(2.12,2.59,w);
        gl_FragColor=vec4(col,.56);
        #include <colorspace_fragment>
      }`,
        }),
      ),
    )
    tide.rotation.x = -PI / 2
  }
  if (weather === 'acid' || weather === 'storm') {
    const a = []
    for (let j = 0; j < 1300; j++) {
      const x = Math.random() * 65 - 32,
        z = Math.random() * 65 - 32,
        y = Math.random() * 26
      a.push(x, y, z, x - 0.096, y + 0.61, z)
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(a, 3))
    rain = add(
      new T.LineSegments(
        geo,
        new T.LineBasicMaterial({
          color: weather === 'acid' ? 0xb9ff62 : 0xb1eeff,
          transparent: true,
          opacity: 0.38,
          depthWrite: false,
        }),
      ),
    )
    rain.frustumCulled = false
  }
  return {
    draw(time, mission, player, dt) {
      if (tide) {
        tide.position.y = mission.water
        tide.visible = mission.water > 0.06
        tide.material.uniforms.time.value = time
      }
      if (rain) {
        rain.position.set(player.x, player.y - 4, player.z)
        const attr = rain.geometry.attributes.position
        for (let i = 0; i < attr.count; i += 2) {
          const y = (attr.getY(i) + 26 - dt * 29) % 26
          attr.setY(i, y)
          attr.setY(i + 1, y + 0.61)
        }
        attr.needsUpdate = true
      }
    },
    dispose() {
      for (const mesh of pieces) {
        mesh.geometry.dispose()
        mesh.material.dispose()
      }
    },
  }
}
const warningGeo = new T.CircleGeometry(1, 80)
export function warning(group, color) {
  const mat = new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color(color) }, fill: { value: 0 } },
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v; uniform float fill;uniform vec3 tint;
    void main(){
      float r=length(v),ang=atan(v.y,v.x);
      float border=smoothstep(.92,.99,r);
      float arc=step(.1,cos(ang*12.+fill*10.))*smoothstep(.79,.82,r)*(1.-smoothstep(.85,.87,r));
      float pulse=exp(-34.*abs(r-fill));
      gl_FragColor=vec4(tint+vec3(.4*pulse),.105+.22*fill+.46*border+.49*arc+.53*pulse);
      #include <colorspace_fragment>
    }`,
  })
  const disc = new T.Mesh(warningGeo, mat)
  disc.rotation.x = -PI / 2
  group.add(disc)
  return mat
}
