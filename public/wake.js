import * as T from './three.module.js'

// Two camera-facing strips with fixed history. Resample in world space so a turn
// or landing leaves a continuous arc instead of detached, frame-sized streaks.
export function wake(parent, color) {
  const count = 25,
    pos = new T.Vector3(),
    side = new T.Vector3(),
    dir = new T.Vector3(),
    eye = new T.Vector3()
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { tint: { value: new T.Color(color) }, opacity: { value: 0 } },
    vertexShader:
      'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `
   varying vec2 v;uniform vec3 tint;uniform float opacity;
   void main(){
    float distanceFromCenter=abs(v.x*2.-1.);
    float core=exp(-260.*distanceFromCenter*distanceFromCenter);
    float glow=pow(1.-distanceFromCenter,3.);
    gl_FragColor=vec4(mix(tint,vec3(1.),core),opacity*(.57*glow+core)*(1.-v.y));
    #include <colorspace_fragment>
   }`,
  })
  const trails = [-1, 1].map((s) => {
    const geo = new T.PlaneGeometry(1, 1, 1, count - 1)
    const mesh = new T.Mesh(geo, material)
    mesh.frustumCulled = false
    parent.add(mesh)
    return { mesh, s, points: Array.from({ length: count }, () => new T.Vector3()) }
  })
  let power = 0,
    fresh = true
  return {
    draw(v, a, camera, dt) {
      const boost = a.rope || a.sliding || a.buff.wind || a.buff.train || a.buff.dash || a.buff.hover
      const target = a.hp <= 0 ? 0 : boost ? 1 : T.MathUtils.smoothstep(Math.hypot(a.vx, a.vz), 10, 19)
      power += (target - power) * (1 - Math.exp(-dt * 14))
      material.uniforms.opacity.value = power
      for (const { s, points, mesh } of trails) {
        mesh.visible = power > 0.018
        if (!mesh.visible) continue
        const attr = mesh.geometry.attributes.position
        pos.set(
          v.x + Math.cos(a.yaw) * s * 0.23,
          v.y + (a.sliding ? 0.27 : 1.24),
          v.z + Math.sin(a.yaw) * s * 0.23,
        )
        if (fresh || pos.distanceToSquared(points[0]) > 30) points.forEach((p) => p.copy(pos))
        const amount = Math.min(1, dt * 70)
        for (let j = count - 1; j > 0; j--) points[j].lerp(points[j - 1], amount)
        points[0].copy(pos)
        for (let j = 0; j < count; j++) {
          const p = points[j]
          dir.subVectors(points[Math.min(j + 1, count - 1)], points[Math.max(0, j - 1)])
          eye.subVectors(camera.position, p)
          side
            .crossVectors(dir, eye)
            .normalize()
            .multiplyScalar(0.225 * (1 - j / count))
          attr.setXYZ(2 * j, p.x - side.x, p.y - side.y, p.z - side.z)
          attr.setXYZ(2 * j + 1, p.x + side.x, p.y + side.y, p.z + side.z)
        }
        attr.needsUpdate = true
      }
      fresh = power <= 0.018
    },
    dispose() {
      for (const { mesh } of trails) {
        parent.remove(mesh)
        mesh.geometry.dispose()
      }
      material.dispose()
    },
  }
}
