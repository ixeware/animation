// The cartoon look: stepped (cel) shading with crisp anti-aliased band edges, a rim light, a toon highlight,
// and ink outlines made with the inverted-hull method at a controlled on-screen width.
import * as THREE from 'three';

export const U = {
  uRes: { value: new THREE.Vector2(1920, 1080) },
  uInkFog: { value: new THREE.Vector4(0.6, 0.6, 0.7, 0.02) },   // rgb fog colour (linear), a = density (exp2)
  uTime: { value: 0 },
  keyDir: new THREE.Vector3(0.3, 0.8, 0.5).normalize(),   // world direction towards the key light of the active location
  // room light (the Fable demo's look): in a location with sunlit windows, surfaces made with toonMat({ room: true }) get the
  // key light only where the way to the sun passes through a window, mullions included; stage.use() fills these.
  uWc: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uWu: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) },
  uWv: { value: Array.from({ length: 12 }, () => new THREE.Vector4()) }, uNW: { value: 0 },
  uRoomFill: { value: 1 },      // sky light on room surfaces (they lose the sun outside the patches; characters keep theirs)
};
// window i: centre uWc.xyz, half axes uWu.xyz (across) and uWv.xyz (up), panes uWc.w x uWu.w; penumbra grows with distance
const ROOM_GLSL = /* glsl */`
  uniform vec4 uWc[ 12 ]; uniform vec4 uWu[ 12 ]; uniform vec4 uWv[ 12 ]; uniform int uNW; uniform vec3 uSunDir; uniform float uRoomFill;
  varying vec3 vWPos;
  float winBars( float d, float b, float soft ) { return ( b / ( b + 2.0 * soft ) ) * ( 1.0 - smoothstep( b * 0.5, b * 0.5 + 2.0 * soft, d ) ); }
  float roomLight( vec3 P ) {
    if ( uNW == 0 ) return 1.0;
    float m = 0.0;
    for ( int i = 0; i < 12; i ++ ) {
      if ( i >= uNW ) break;
      vec3 c = uWc[ i ].xyz, U = uWu[ i ].xyz, Vv = uWv[ i ].xyz, n = cross( U, Vv );
      float dn = dot( uSunDir, n ); if ( abs( dn ) < 1e-6 ) continue;
      float t = dot( c - P, n ) / dn; if ( t <= 0.02 ) continue;
      vec3 Hh = P + uSunDir * t - c;
      float hu = length( U ), hv = length( Vv ), ua = dot( Hh, U ) / hu, va = dot( Hh, Vv ) / hv, soft = 0.012 + t * 0.006;
      float a = smoothstep( hu + soft, hu - soft, abs( ua ) ) * smoothstep( hv + soft, hv - soft, abs( va ) );
      if ( a > 0.0 ) {
        float pw = 2.0 * hu / max( uWc[ i ].w, 1.0 ), ph = 2.0 * hv / max( uWu[ i ].w, 1.0 );
        a *= 1.0 - winBars( pw * 0.5 - abs( fract( ( ua + hu ) / pw ) - 0.5 ) * pw, 0.07, soft );
        a *= 1.0 - winBars( ph * 0.5 - abs( fract( ( va + hv ) / ph ) - 0.5 ) * ph, 0.07, soft );
      }
      m = max( m, a );
    }
    return m;
  }`;
export const INK = '#17121F';

// bands: [t1, t2, mid] — light factor is 0 below t1, `mid` between t1 and t2, 1 above t2 (t1 = t2 gives two tones)
export function toonMat(o = {}) {
  const { bands = [0.1, 0.1, 0], rim = 0, rimColor = '#FFF3DC', spec = 0, specSize = 0.9, patch = null, room = false, bounce = 0.35, ...rest } = o;
  const m = new THREE.MeshToonMaterial(rest);
  const rc = new THREE.Color(rimColor);
  const u = {
    uToon: { value: new THREE.Vector4(bands[0], bands[1], bands[2], 0) },
    uRim: { value: new THREE.Vector4(rc.r, rc.g, rc.b, rim) },
    uSpec: { value: new THREE.Vector2(spec, specSize) },
    uSunDir: { value: U.keyDir },
    ...(room ? { uWc: U.uWc, uWu: U.uWu, uWv: U.uWv, uNW: U.uNW, uRoomFill: U.uRoomFill } : {}),
  };
  m.userData.u = u;
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <gradientmap_pars_fragment>', /* glsl */`
        uniform vec4 uToon; uniform vec4 uRim; uniform vec2 uSpec; uniform vec3 uSunDir;
        vec3 getGradientIrradiance( vec3 normal, vec3 lightDirection ) {
          float d = dot( normal, lightDirection );
          float w = max( fwidth( d ) * 0.9, 0.003 );
          float a = smoothstep( uToon.x - w, uToon.x + w, d );
          float b = smoothstep( uToon.y - w, uToon.y + w, d );
          return vec3( uToon.z * a + ( 1.0 - uToon.z ) * b );
        }`)
      .replace('#include <opaque_fragment>', /* glsl */`
        {
          // The key light's direction is turned into view space here, with the matrix of whichever camera is drawing:
          // the mirror of the wet road has its own, and with the main camera's direction it lit the undersides of things.
          vec3 sunV = normalize( ( viewMatrix * vec4( uSunDir, 0.0 ) ).xyz );
          float ndv = saturate( dot( geometryNormal, geometryViewDir ) );
          float ndl = dot( geometryNormal, sunV );
          float fr = 1.0 - ndv;
          float wr = max( fwidth( fr ) * 0.9, 0.004 );
          float rimMask = smoothstep( 0.66 - wr, 0.66 + wr, fr ) * smoothstep( -0.15, 0.2, ndl );
          outgoingLight += uRim.rgb * uRim.a * rimMask;
          vec3 hv = normalize( sunV + geometryViewDir );
          float sd = dot( geometryNormal, hv );
          float ws = max( fwidth( sd ) * 0.9, 0.002 );
          outgoingLight += vec3( uSpec.x ) * smoothstep( uSpec.y - ws, uSpec.y + ws, sd );
        }
        #include <opaque_fragment>`);
    if (room) {      // room light: the key light only through the windows, a little warm bounce where the sun lands
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWPos;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          #ifdef USE_INSTANCING
            vWPos = ( modelMatrix * instanceMatrix * vec4( transformed, 1.0 ) ).xyz;
          #else
            vWPos = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;
          #endif`);
      sh.fragmentShader = sh.fragmentShader.replace('uniform vec4 uToon; uniform vec4 uRim; uniform vec2 uSpec; uniform vec3 uSunDir;', 'uniform vec4 uToon; uniform vec4 uRim; uniform vec2 uSpec;\n' + ROOM_GLSL)
        .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;',
          `float wl = roomLight( vWPos );
           vec3 outgoingLight = reflectedLight.directDiffuse * wl + reflectedLight.indirectDiffuse * ( uRoomFill + ${bounce.toFixed(2)} * wl ) + totalEmissiveRadiance;`);
    }
    if (patch) patch(sh);
  };
  m.customProgramCacheKey = () => 'toon' + (room ? 'R' + bounce : '') + (patch ? patch.toString().length + ':' + (o.patchKey || '') : '');
  return m;
}

// ---- ink outline -------------------------------------------------------------------------------------------------
// w: width in world units; on screen it is clamped to [min, max] pixels, so lines stay readable in wide shots
// and do not turn into blobs in close-ups
const outlineCache = new Map();
export function outlineMat({ w = 0.011, min = 1.5, max = 5.5, color = INK } = {}) {
  const key = [w, min, max, color].join('|');
  if (outlineCache.has(key)) return outlineCache.get(key);
  const m = new THREE.ShaderMaterial({
    uniforms: { uW: { value: new THREE.Vector3(w, min, max) }, uRes: U.uRes, uColor: { value: new THREE.Color(color) }, uInkFog: U.uInkFog },
    vertexShader: /* glsl */`
      attribute vec3 onormal;
      uniform vec3 uW; uniform vec2 uRes;
      varying float vDepth;
      void main() {
        vec4 p = vec4( position, 1.0 );
        vec3 nn = onormal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p;
          nn = mat3( instanceMatrix ) * nn;
        #endif
        vec4 mv = modelViewMatrix * p;
        vec4 clip = projectionMatrix * mv;
        vec3 n = normalize( normalMatrix * nn );
        vec2 sn = ( projectionMatrix * vec4( n, 0.0 ) ).xy * uRes;
        float l = length( sn );
        sn = l > 1e-5 ? sn / l : vec2( 0.0 );
        float pxPerUnit = projectionMatrix[1][1] * uRes.y * 0.5 / max( clip.w, 1e-4 );
        float px = clamp( uW.x * pxPerUnit, uW.y, uW.z );
        clip.xy += sn * px * 2.0 / uRes * clip.w;
        gl_Position = clip;
        vDepth = -mv.z;
      }`,
    fragmentShader: /* glsl */`
      uniform vec3 uColor; uniform vec4 uInkFog;
      varying float vDepth;
      void main() {
        float f = 1.0 - exp( - uInkFog.a * uInkFog.a * vDepth * vDepth );
        gl_FragColor = vec4( mix( uColor, uInkFog.rgb, clamp( f * 1.15, 0.0, 1.0 ) ), 1.0 );
      }`,
    side: THREE.BackSide,
    // The hull keeps the depth of the surface it grows from, so along every rim, and around a base that stands on the
    // floor, ink and surface would be at the same depth and swap pixels from frame to frame. The ink gives way.
    polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  outlineCache.set(key, m);
  return m;
}

// averaged normals for vertices that share a position, so hard-edged meshes get a closed hull
function smoothNormals(g) {
  const pos = g.getAttribute('position'), nor = g.getAttribute('normal');
  const acc = new Map(), key = i => `${Math.round(pos.getX(i) * 2e4)},${Math.round(pos.getY(i) * 2e4)},${Math.round(pos.getZ(i) * 2e4)}`;
  for (let i = 0; i < pos.count; i++) {
    const k = key(i), a = acc.get(k) || [0, 0, 0];
    a[0] += nor.getX(i); a[1] += nor.getY(i); a[2] += nor.getZ(i); acc.set(k, a);
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const a = acc.get(key(i)), l = Math.hypot(a[0], a[1], a[2]) || 1;
    out[i * 3] = a[0] / l; out[i * 3 + 1] = a[1] / l; out[i * 3 + 2] = a[2] / l;
  }
  return new THREE.BufferAttribute(out, 3);
}

export function addOutline(mesh, o = {}) {
  const g = mesh.geometry;
  if (!g.getAttribute('onormal')) g.setAttribute('onormal', smoothNormals(g));
  const ol = new THREE.Mesh(g, outlineMat(o));
  ol.userData.outline = true; ol.castShadow = false; ol.receiveShadow = false; ol.frustumCulled = false;
  mesh.add(ol);
  return mesh;
}

// mesh with toon material + outline in one call
export function part(geo, mat, { outline = {}, shadow = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = shadow; m.receiveShadow = receive;
  if (outline) addOutline(m, outline);
  return m;
}
