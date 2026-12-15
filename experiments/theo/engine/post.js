// Frame finishing: MSAA scene render (linear, half-float) -> sun shafts -> depth of field -> bloom -> grade + vignette -> sRGB.
// Sun shafts (as in the Fable demo): a quarter-resolution ray march through the light that windows let in. A location lists
// its windows (centre, half axes, panes) and the direction to the sun; p.shaft is the strength (0: off).
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { INK, INK_LAYER, inkDepthMat } from './ink.js';
import { U } from './toon.js';

const VS = /* glsl */`varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }`;

export class Post {
  constructor(renderer, w, h) {
    this.r = renderer; this.w = w; this.h = h;
    globalThis.__POST = this;
    const hf = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.sceneRT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: 4, depthBuffer: true });
    this.sceneRT.depthTexture = new THREE.DepthTexture(w, h);
    this.cocRT = new THREE.WebGLRenderTarget(w, h, hf);
    this.dofRT = new THREE.WebGLRenderTarget(w, h, hf);
    this.bloom = new UnrealBloomPass(new THREE.Vector2(w, h), 0.35, 0.6, 0.9);
    // screen-space ink (engine/ink.js): every inked part is drawn once more with its view depth and its id; a pixel of it is
    // "seen" where that depth is the scene's. A pixel gets the line when a seen pixel of ANOTHER part (or of a figure, when the
    // pixel is not on one) lies nearer the camera by more than a depth step, within the line's reach (px, wider for near things).
    // The reach is a true round distance (a separable distance transform: the closest such pixel along the row, then down the
    // column), so the line has one even width and a soft outer edge. Parts of one surface (a shoulder cap on the trunk) share an id.
    const nf = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter };
    this.inkRT = new THREE.WebGLRenderTarget(w, h, { ...nf, depthBuffer: true });
    this.visRT = new THREE.WebGLRenderTarget(w, h, nf); this.inkHRT = new THREE.WebGLRenderTarget(w, h, nf); this.inkVRT = new THREE.WebGLRenderTarget(w, h, nf);
    this.visMat = new THREE.ShaderMaterial({
      uniforms: { tInk: { value: null }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) } },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        #include <packing>
        uniform sampler2D tInk; uniform sampler2D tDepth; uniform vec2 uNF; varying vec2 vUv;
        void main() {
          vec4 s = texture2D( tInk, vUv ); float z = - perspectiveDepthToViewZ( texture2D( tDepth, vUv ).x, uNF.x, uNF.y );
          // (only something NEARER than the inked part hides it: where the scene's depth is farther, that is the resolved MSAA
          // depth of an edge pixel (a part's rim over itself), and the pixel is the part's)
          bool seen = s.a > 0.5 && z > s.r - ( 0.012 * s.r + 0.03 );
          gl_FragColor = seen ? vec4( s.a > 1.5 ? - s.r : s.r, s.g, s.b, 1.0 ) : vec4( 0.0 );   // R depth (< 0: edge always drawn), G part id, B the part it melts into here
        }`,
      depthTest: false, depthWrite: false,
    });
    const INKR = 18;      // the widest line (px) the passes can reach
    const inkHead = /* glsl */`
      #include <packing>
      uniform sampler2D tVis; uniform sampler2D tDepth; uniform vec2 uNF; uniform vec2 uStep; uniform vec3 uW; uniform vec2 uT; varying vec2 vUv;
      float reachOf( float z ) { return clamp( uW.x / max( z, 1e-3 ), uW.y, uW.z ); }
      // the sample (depth zs, < 0 for a part whose edge is always drawn) lies in front of a pixel at depth z
      bool front( float zs, float z ) { float a = abs( zs ); return a < z * ( 1.0 - uT.x ) - uT.y || ( zs < 0.0 && a < z * ( 1.0 + uT.x ) + uT.y ); }
      // two parts draw no line between them where one is near its joint with the other (B: the part it melts into there)
      bool apart( float ida, float ja, float idb, float jb ) { return abs( ida - idb ) > 0.5 && !( ja > 0.5 && abs( ja - idb ) < 0.5 ) && !( jb > 0.5 && abs( jb - ida ) < 0.5 ); }`;
    // along the row: the closest seen pixel of another part that lies in front of this pixel (R offset px, G its depth, B its id)
    this.inkHMat = new THREE.ShaderMaterial({
      uniforms: { tVis: { value: null }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) }, uStep: { value: new THREE.Vector2(1 / w, 0) }, uW: { value: new THREE.Vector3(20, 2, 14) }, uT: { value: new THREE.Vector2(0.004, 0.012) } },
      vertexShader: VS,
      fragmentShader: inkHead + /* glsl */`
        void main() {
          vec4 c = texture2D( tVis, vUv );
          float zc = - perspectiveDepthToViewZ( texture2D( tDepth, vUv ).x, uNF.x, uNF.y );
          float best = 1e4, bg = 0.0, bz = 0.0, bid = 0.0, bj = 0.0;
          for ( int i = 1; i <= ${INKR}; i ++ ) {
            float fi = float( i ); if ( fi - uW.z > best ) break;
            for ( int sg = -1; sg <= 1; sg += 2 ) {
              vec4 s = texture2D( tVis, vUv + uStep * fi * float( sg ) );
              if ( s.g < 0.5 || !front( s.r, zc ) || !apart( s.g, s.b, c.g, c.b ) ) continue;
              float sd = fi - reachOf( abs( s.r ) );
              if ( sd < best ) { best = sd; bg = fi; bz = s.r; bid = s.g; bj = s.b; }
            }
          }
          gl_FragColor = best < 1e3 ? vec4( bg, bz, bid, bj ) : vec4( 0.0 );      // B > 0: found
        }`,
      depthTest: false, depthWrite: false,
    });
    // down the column: the signed distance (px) to the line's outer edge (R, < 0 inside the line) and the depth of its part (G)
    this.inkVMat = new THREE.ShaderMaterial({
      uniforms: { tH: { value: null }, tVis: { value: null }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) }, uStep: { value: new THREE.Vector2(0, 1 / h) }, uW: { value: new THREE.Vector3(20, 2, 14) }, uT: { value: new THREE.Vector2(0.004, 0.012) } },
      vertexShader: VS,
      fragmentShader: inkHead + /* glsl */`
        uniform sampler2D tH;
        void main() {
          vec4 pv = texture2D( tVis, vUv );
          float zp = - perspectiveDepthToViewZ( texture2D( tDepth, vUv ).x, uNF.x, uNF.y );
          float best = 99.0, bz = 0.0;
          for ( int j = -${INKR}; j <= ${INKR}; j ++ ) {
            float fj = float( j ); vec2 uv = vUv + uStep * fj;
            vec4 hh = texture2D( tH, uv );
            if ( hh.b > 0.5 && front( hh.g, zp ) && apart( hh.b, hh.a, pv.g, pv.b ) ) {
              float sd = sqrt( hh.r * hh.r + fj * fj ) - reachOf( abs( hh.g ) );
              if ( sd < best ) { best = sd; bz = abs( hh.g ); }
            }
            vec4 v = texture2D( tVis, uv );       // the pixel straight above or below may itself be the nearer part
            if ( v.g > 0.5 && front( v.r, zp ) && apart( v.g, v.b, pv.g, pv.b ) ) {
              float sd = abs( fj ) - reachOf( abs( v.r ) );
              if ( sd < best ) { best = sd; bz = abs( v.r ); }
            }
          }
          gl_FragColor = vec4( best, bz, 0.0, 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });

    // sun shafts: march each view ray to the depth of the scene; a point is lit when the way from it to the sun passes
    // through a window (mullions included). Dust: value noise drifting in time. Phase: brighter looking towards the sun.
    this.shaftRT = new THREE.WebGLRenderTarget(w / 4, h / 4, hf);
    const NWIN = 12, v4 = () => Array.from({ length: NWIN }, () => new THREE.Vector4());
    this.shaftMat = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) }, uInvProj: { value: new THREE.Matrix4() }, uCamWorld: { value: new THREE.Matrix4() },
        uWc: { value: v4() }, uWu: { value: v4() }, uWv: { value: v4() }, uNW: { value: 0 }, uKey: { value: new THREE.Vector3(0, 1, 0) },
        uShaft: { value: new THREE.Vector4(1, 0.8, 0.55, 0) }, uTime: { value: 0 }, uMaxD: { value: 40 } },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        #include <packing>
        #define NWIN ${NWIN}
        uniform sampler2D tDepth; uniform vec2 uNF; uniform mat4 uInvProj; uniform mat4 uCamWorld;
        uniform vec4 uWc[ NWIN ]; uniform vec4 uWu[ NWIN ]; uniform vec4 uWv[ NWIN ]; uniform int uNW; uniform vec3 uKey;
        uniform vec4 uShaft; uniform float uTime; uniform float uMaxD;
        varying vec2 vUv;
        float h31( vec3 p ) { p = fract( p * 0.3183099 + 0.1 ); p *= 17.0; return fract( p.x * p.y * p.z * ( p.x + p.y + p.z ) ); }
        float vnoise( vec3 x ) {
          vec3 i = floor( x ), f = fract( x ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( mix( h31( i ), h31( i + vec3( 1, 0, 0 ) ), f.x ), mix( h31( i + vec3( 0, 1, 0 ) ), h31( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
                      mix( mix( h31( i + vec3( 0, 0, 1 ) ), h31( i + vec3( 1, 0, 1 ) ), f.x ), mix( h31( i + vec3( 0, 1, 1 ) ), h31( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z );
        }
        // window i: centre uWc.xyz, half axes uWu.xyz (across) and uWv.xyz (up); panes: uWc.w columns, uWu.w rows
        float winLight( vec3 P ) {
          float l = 0.0;
          for ( int i = 0; i < NWIN; i ++ ) {
            if ( i >= uNW ) break;
            vec3 c = uWc[ i ].xyz, U = uWu[ i ].xyz, Vv = uWv[ i ].xyz, n = cross( U, Vv );
            float dn = dot( uKey, n ); if ( abs( dn ) < 1e-6 ) continue;
            float t = dot( c - P, n ) / dn; if ( t <= 0.0 ) continue;
            vec3 Hh = P + uKey * t - c;
            float a = dot( Hh, U ) / dot( U, U ), b = dot( Hh, Vv ) / dot( Vv, Vv );
            if ( abs( a ) > 1.0 || abs( b ) > 1.0 ) continue;
            float e = ( 1.0 - smoothstep( 0.9, 1.0, abs( a ) ) ) * ( 1.0 - smoothstep( 0.9, 1.0, abs( b ) ) );
            float ca = fract( ( a * 0.5 + 0.5 ) * max( uWc[ i ].w, 1.0 ) ), cb = fract( ( b * 0.5 + 0.5 ) * max( uWu[ i ].w, 1.0 ) );
            float bars = smoothstep( 0.0, 0.06, ca ) * smoothstep( 1.0, 0.94, ca ) * smoothstep( 0.0, 0.06, cb ) * smoothstep( 1.0, 0.94, cb );
            l += e * mix( 1.0, bars, step( 1.5, uWc[ i ].w + uWu[ i ].w ) );
          }
          return l;
        }
        void main() {
          vec4 v = uInvProj * vec4( vUv * 2.0 - 1.0, 1.0, 1.0 ); vec3 dv = normalize( v.xyz / v.w );
          vec3 dw = normalize( mat3( uCamWorld ) * dv ), ro = uCamWorld[ 3 ].xyz;
          float z = - perspectiveDepthToViewZ( texture2D( tDepth, vUv ).x, uNF.x, uNF.y );
          float maxD = min( z / max( - dv.z, 1e-3 ), uMaxD );
          const int N = 40;
          float st = maxD / float( N ), jit = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
          float acc = 0.0;
          for ( int i = 0; i < N; i ++ ) {
            vec3 P = ro + dw * ( ( float( i ) + jit ) * st );
            float l = winLight( P );
            if ( l > 0.001 ) acc += l * ( 0.5 + 0.9 * vnoise( P * vec3( 0.9, 1.6, 1.6 ) + vec3( uTime * 0.11, - uTime * 0.05, uTime * 0.07 ) ) ) * st;
          }
          float c = max( dot( dw, uKey ), 0.0 );
          gl_FragColor = vec4( uShaft.rgb * acc * uShaft.a * ( 0.6 + 0.9 * c * c * c * c ), 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });

    // pass 1: colour + signed circle of confusion (pixels) in alpha; monotonic in depth, so it also orders samples
    this.cocMat = new THREE.ShaderMaterial({
      uniforms: { tColor: { value: null }, tDepth: { value: null }, uNF: { value: new THREE.Vector2(0.1, 100) }, uDof: { value: new THREE.Vector4(5, 12, 0.05, 0) },
        tShaft: { value: this.shaftRT.texture }, uShaftOn: { value: 0 },
        tInkV: { value: this.inkVRT.texture }, uInk: { value: new THREE.Vector4(0, 0.035, 0.04, 0) }, uInkCol: { value: new THREE.Color('#1C1820') }, uInkFog: { value: new THREE.Vector4(0, 0, 0, 0) }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) },
        tVis: { value: this.visRT.texture }, uRimI: { value: new THREE.Vector4(0, 8, 0.85, 0) }, uRimCol: { value: new THREE.Color('#EBA868') }, uRimDir: { value: new THREE.Vector2(-0.7, 0.7) },
        uRimO: { value: new THREE.Vector2(0, 0) }, uInkSm: { value: 0 } },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        #include <packing>
        uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uNF; uniform vec4 uDof;   // focus, blur px at infinity, sharp range, near gain
        uniform sampler2D tShaft; uniform float uShaftOn;
        uniform sampler2D tInkV; uniform vec4 uInk; uniform vec3 uInkCol; uniform vec4 uInkFog; uniform vec2 uPx;   // uInk.x on
        uniform sampler2D tVis; uniform vec4 uRimI; uniform vec3 uRimCol; uniform vec2 uRimDir;   // rim: px at 1 m, max px, strength, on; towards the light on screen
        uniform vec2 uRimO; uniform float uInkSm;      // uRimO: the rim is the light's own colour (1) or it lights the surface's (0); the share of its width that fades. uInkSm: the line's edges smoothed
        varying vec2 vUv;
        float inkAt( vec2 uv ) { return clamp( 0.5 - texture2D( tInkV, uv ).r, 0.0, 1.0 ); }
        void main() {
          float z = - perspectiveDepthToViewZ( texture2D( tDepth, vUv ).x, uNF.x, uNF.y );
          float ink = 0.0;
          if ( uInk.x > 0.5 ) {
            vec4 iv = texture2D( tInkV, vUv ); ink = clamp( 0.5 - iv.r, 0.0, 1.0 );
            if ( uInkSm > 0.0 ) {      // a pen's soft edge: the mask through a small tent (the line's inner edge is the part's pixels, stepped)
              vec2 e = uPx;
              float sm = ( ink * 4.0 + 2.0 * ( inkAt( vUv + vec2( e.x, 0.0 ) ) + inkAt( vUv - vec2( e.x, 0.0 ) ) + inkAt( vUv + vec2( 0.0, e.y ) ) + inkAt( vUv - vec2( 0.0, e.y ) ) )
                + inkAt( vUv + e ) + inkAt( vUv - e ) + inkAt( vUv + vec2( e.x, - e.y ) ) + inkAt( vUv + vec2( - e.x, e.y ) ) ) / 16.0;
              ink = mix( ink, sm, uInkSm );
            }
            if ( ink > 0.5 ) z = iv.g;      // the line is as sharp as the figure it outlines
          }
          float s = 1.0 - uDof.x / max( z, 1e-3 );                     // -inf .. 1
          float m = max( abs( s ) - uDof.z, 0.0 ) * sign( s );
          float coc = clamp( m * uDof.y * ( s < 0.0 ? uDof.w : 1.0 ), -uDof.y * 1.6, uDof.y );
          vec3 col = texture2D( tColor, vUv ).rgb + uShaftOn * texture2D( tShaft, vUv ).rgb;
          // drawn rim: a band of the light's colour just inside the outline on the side the light comes from (only where the
          // figure meets the background, not where an arm lies over the chest), the same width in pixels as a drawn one
          if ( uRimI.w > 0.5 ) {
            vec4 pv = texture2D( tVis, vUv );
            if ( pv.g > 0.5 ) {
              float zr = abs( pv.r ), w = clamp( uRimI.x / max( zr, 1e-3 ), 1.0, uRimI.y ), rim = 0.0;
              for ( int i = 1; i <= 14; i ++ ) {
                float d = float( i ); if ( d > w + 1.0 ) break;
                if ( texture2D( tVis, vUv + uRimDir * uPx * d ).g < 0.5 ) { rim = clamp( ( w - d + 1.0 ) / max( 1.0, w * uRimO.y ), 0.0, 1.0 ); break; }
              }
              float f = 1.0 - exp( - uInkFog.a * uInkFog.a * zr * zr );
              vec3 lit = mix( min( col * uRimCol * 2.2, vec3( 0.92 ) ), uRimCol, uRimO.x );      // (kept under the bloom threshold: a glowing rim washes the line out)      // the light's colour on this surface's own colour: orange on skin, a dull glow on a dark jacket
              col = mix( col, mix( lit, uInkFog.rgb, clamp( f * 1.15, 0.0, 1.0 ) ), rim * uRimI.z );
            }
          }
          if ( ink > 0.0 ) { float f = 1.0 - exp( - uInkFog.a * uInkFog.a * z * z ); col = mix( col, mix( uInkCol, uInkFog.rgb, clamp( f * 1.15, 0.0, 1.0 ) ), ink ); }
          gl_FragColor = vec4( col, coc );
        }`,
      depthTest: false, depthWrite: false,
    });
    // pass 2: gather on a golden-angle spiral
    this.dofMat = new THREE.ShaderMaterial({
      uniforms: { tCoc: { value: this.cocRT.texture }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) }, uMax: { value: 12 } },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tCoc; uniform vec2 uPx; uniform float uMax;
        varying vec2 vUv;
        const int N = 44;
        void main() {
          vec4 c0 = texture2D( tCoc, vUv );
          float r0 = abs( c0.a );
          vec3 acc = c0.rgb; float tot = 1.0;
          for ( int i = 1; i < N; i ++ ) {
            float fi = float( i );
            float r = sqrt( fi / float( N ) ) * uMax * 1.6;
            float a = fi * 2.39996323;
            vec4 s = texture2D( tCoc, vUv + vec2( cos( a ), sin( a ) ) * r * uPx );
            float rs = abs( s.a );
            if ( s.a > c0.a ) rs = min( rs, r0 * 2.0 );             // a sample behind the centre must not smear over it
            float m = smoothstep( r - 0.5, r + 0.5, rs );
            acc += mix( acc / tot, s.rgb, m ); tot += 1.0;
          }
          gl_FragColor = vec4( acc / tot, 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });
    // final: exposure, tint, saturation, soft highlight shoulder, contrast, vignette, flash, sRGB
    this.outMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.dofRT.texture }, uGrade: { value: new THREE.Vector4(1, 1.05, 1.08, 0.35) }, uTint: { value: new THREE.Vector3(1, 1, 1) },
        uFlash: { value: new THREE.Vector4(1, 1, 1, 0) }, uShadowTint: { value: new THREE.Vector3(0, 0, 0) },
        // drawn mode (Miko-style inserts): x lines drawn 0..1, y colour laid 0..1, z on, w boil seed; paper, ink, studio background
        uSketch: { value: new THREE.Vector4(0, 0, 0, 0) }, uPaper: { value: new THREE.Vector3(0.97, 0.94, 0.88) }, uInk: { value: new THREE.Vector3(0.1, 0.08, 0.13) },
        uBg: { value: new THREE.Vector3(1, 1, 1) }, uPx: { value: new THREE.Vector2(1 / w, 1 / h) },
      },
      vertexShader: VS,
      fragmentShader: /* glsl */`
        uniform sampler2D tDiffuse; uniform vec4 uGrade; uniform vec3 uTint; uniform vec4 uFlash; uniform vec3 uShadowTint;
        varying vec2 vUv;
        uniform vec4 uSketch; uniform vec3 uPaper; uniform vec3 uInk; uniform vec3 uBg; uniform vec2 uPx;
        float hh( vec2 p ) { return fract( sin( dot( p, vec2( 127.1, 311.7 ) ) ) * 43758.5453 ); }
        float vn( vec2 p ) { vec2 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
          return mix( mix( hh( i ), hh( i + vec2( 1, 0 ) ), f.x ), mix( hh( i + vec2( 0, 1 ) ), hh( i + vec2( 1, 1 ) ), f.x ), f.y ); }
        float lum( vec2 uv ) { return dot( texture2D( tDiffuse, uv ).rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); }
        // the picture as a drawing: ink where the toon render has its outlines or a step in light, paper where the studio
        // background shows, flat colour with a halftone in the shade; lines are drawn on first, then the colour is laid in
        vec3 sketch( vec3 g ) {
          vec2 j = ( vec2( hh( vec2( uSketch.w, 1.7 ) ), hh( vec2( uSketch.w, 9.1 ) ) ) - 0.5 ) * uPx * 2.0;      // line boil
          vec2 uv = vUv + j * ( 0.5 + vn( vUv * 7.0 + uSketch.w ) );
          float e = 0.0;
          for ( int k = 0; k < 4; k ++ ) { vec2 o = vec2( k < 2 ? 1.0 : 0.0, k < 2 ? 0.0 : 1.0 ) * ( k == 1 || k == 3 ? 2.0 : 1.0 ) * uPx;
            e = max( e, abs( lum( uv + o ) - lum( uv - o ) ) / ( 0.06 + lum( uv ) ) ); }
          vec3 raw = texture2D( tDiffuse, uv ).rgb;
          float lr = dot( raw, vec3( 0.2126, 0.7152, 0.0722 ) );
          float ink = max( smoothstep( 0.035, 0.012, lr ), smoothstep( 0.9, 1.8, e ) );
          float subj = smoothstep( 0.02, 0.08, distance( raw, uBg ) );
          float n = vn( vUv * vec2( 7.0, 4.0 ) + 3.1 ) * 0.6 + vn( vUv * vec2( 23.0, 13.0 ) ) * 0.4;
          float d = clamp( 0.55 * ( vUv.x * 0.75 + ( 1.0 - vUv.y ) * 0.25 ) + 0.45 * n, 0.0, 1.0 );
          float lineOn = smoothstep( d - 0.03, d + 0.03, uSketch.x * 1.08 );
          float colOn = smoothstep( d - 0.1, d + 0.06, uSketch.y * 1.18 );
          float grain = vn( vUv / uPx * 0.35 ) * 0.5 + vn( vUv / uPx * 0.07 ) * 0.5;
          vec3 paper = uPaper * ( 0.955 + 0.06 * grain );
          float lg = dot( g, vec3( 0.333 ) );
          vec2 hp = vUv / uPx / 7.0; hp = mat2( 0.707, -0.707, 0.707, 0.707 ) * hp;
          float dots = smoothstep( 0.32, 0.22, length( fract( hp ) - 0.5 ) ) * ( 1.0 - smoothstep( 0.28, 0.5, lg ) );
          vec3 col = g * ( 1.0 - 0.2 * dots ) * ( 0.94 + 0.08 * grain );
          vec3 c = mix( paper, col, colOn * subj );
          return mix( c, uInk, clamp( ink * lineOn * subj, 0.0, 1.0 ) * 0.94 );
        }
        vec3 toSRGB( vec3 c ) { return mix( c * 12.92, 1.055 * pow( max( c, 1e-5 ), vec3( 1.0 / 2.4 ) ) - 0.055, step( 0.0031308, c ) ); }
        void main() {
          vec3 c = texture2D( tDiffuse, vUv ).rgb * uGrade.x * uTint;
          float l = dot( c, vec3( 0.2126, 0.7152, 0.0722 ) );
          c = mix( vec3( l ), c, uGrade.z );
          vec3 x = max( c - 0.78, 0.0 );
          c = min( c, 0.78 ) + 0.22 * ( 1.0 - exp( - x * 3.5 ) );
          vec3 g = toSRGB( c );
          g = ( g - 0.5 ) * uGrade.y + 0.5;
          g += uShadowTint * ( 1.0 - smoothstep( 0.0, 0.5, dot( g, vec3( 0.333 ) ) ) );
          vec2 d = ( vUv - 0.5 ) * vec2( 1.0, 0.72 );
          float v = smoothstep( 0.32, 0.78, length( d ) );
          g *= 1.0 - uGrade.w * v;
          if ( uSketch.z > 0.5 ) g = sketch( g );
          g = mix( g, uFlash.rgb, uFlash.a );
          gl_FragColor = vec4( clamp( g, 0.0, 1.0 ), 1.0 );
        }`,
      depthTest: false, depthWrite: false,
    });
    this.quad = new FullScreenQuad(this.cocMat);
  }

  // p: { focus, blur, range, nearGain, bloom: [strength, radius, threshold], exposure, contrast, sat, vig, tint, flash: [r,g,b,a] }
  render(scene, camera, p = {}) {
    const r = this.r;
    r.setRenderTarget(this.sceneRT); r.setClearColor(0x000000, 1); r.clear();
    r.render(scene, camera);
    const ink = p.ink, cu0 = this.cocMat.uniforms;
    if (ink && INK.roots.size) {
      const mask = camera.layers.mask, ov = scene.overrideMaterial, bg = scene.background, fg = scene.fog, su = r.shadowMap.autoUpdate;
      camera.layers.set(INK_LAYER); scene.overrideMaterial = inkDepthMat; scene.background = null; scene.fog = null; r.shadowMap.autoUpdate = false;
      r.setRenderTarget(this.inkRT); r.setClearColor(0x000000, 0); r.clear(); r.render(scene, camera);
      camera.layers.mask = mask; scene.overrideMaterial = ov; scene.background = bg; scene.fog = fg; r.shadowMap.autoUpdate = su;
      const vu = this.visMat.uniforms; vu.tInk.value = this.inkRT.texture; vu.tDepth.value = this.sceneRT.depthTexture; vu.uNF.value.set(camera.near, camera.far);
      this.quad.material = this.visMat; r.setRenderTarget(this.visRT); this.quad.render(r);
      for (const [mat, src, dst, st] of [[this.inkHMat, null, this.inkHRT, [1 / this.w, 0]], [this.inkVMat, this.inkHRT, this.inkVRT, [0, 1 / this.h]]]) {
        const u = mat.uniforms; u.tVis.value = this.visRT.texture; u.tDepth.value = this.sceneRT.depthTexture; u.uNF.value.set(camera.near, camera.far);
        u.uStep.value.set(...st); u.uW.value.set(ink.K ?? 20, ink.min ?? 2, Math.min(ink.max ?? 14, 18)); u.uT.value.set(ink.thr ?? 0.004, ink.gap ?? 0.012);
        if (src) u.tH.value = src.texture;
        this.quad.material = mat; r.setRenderTarget(dst); this.quad.render(r);
      }
      cu0.uInk.value.set(1, 0, 0, 0); cu0.uInkSm.value = ink.smooth ?? 0; cu0.uInkCol.value.set(ink.color || '#1C1820'); cu0.uInkFog.value.copy(ink.fog || new THREE.Vector4(0, 0, 0, 0));
      // rim: ink.rim = { color, K: px at 1 m, max px, a: strength, dir: [x, y] on screen towards the light (default: the key) }
      const rm = ink.rim;
      if (rm) {
        cu0.uRimI.value.set(rm.K ?? 12, Math.min(rm.max ?? 8, 14), rm.a ?? 0.85, 1); cu0.uRimCol.value.set(rm.color || '#EBA868'); cu0.uRimO.value.set(rm.flat ? 1 : 0, rm.soft ?? 0);
        if (rm.dir) cu0.uRimDir.value.set(...rm.dir).normalize();
        else { const kd = U.keyDir.clone().transformDirection(camera.matrixWorldInverse); cu0.uRimDir.value.set(kd.x, kd.y); if (cu0.uRimDir.value.lengthSq() < 1e-6) cu0.uRimDir.value.set(0, 1); cu0.uRimDir.value.normalize(); }
      } else cu0.uRimI.value.w = 0;
    } else { cu0.uInk.value.x = 0; cu0.uRimI.value.w = 0; }
    // shafts: p.shaft strength, p.win the location's windows, p.sunDir towards the sun, p.shaftColor, p.shaftFar (m)
    const sh = p.shaft ?? 0, cu = this.cocMat.uniforms;
    if (sh > 0 && p.win && p.win.length) {
      const u = this.shaftMat.uniforms, sc = p.shaftColor || [1.0, 0.8, 0.55], n = Math.min(p.win.length, u.uWc.value.length);
      u.tDepth.value = this.sceneRT.depthTexture; u.uNF.value.set(camera.near, camera.far);
      u.uInvProj.value.copy(camera.projectionMatrixInverse); u.uCamWorld.value.copy(camera.matrixWorld);
      for (let i = 0; i < n; i++) { const w = p.win[i]; u.uWc.value[i].set(...w.c, w.cols || 1); u.uWu.value[i].set(...w.u, w.rows || 1); u.uWv.value[i].set(...w.v, 0); }
      u.uNW.value = n; u.uKey.value.copy(p.sunDir).normalize(); u.uShaft.value.set(sc[0], sc[1], sc[2], sh); u.uTime.value = p.time ?? 0; u.uMaxD.value = p.shaftFar ?? 40;
      this.quad.material = this.shaftMat; r.setRenderTarget(this.shaftRT); this.quad.render(r);
      cu.uShaftOn.value = 1;
    } else cu.uShaftOn.value = 0;
    const blur = p.blur ?? 0;
    if (blur > 0.01) {
      const u = this.cocMat.uniforms;
      u.tColor.value = this.sceneRT.texture; u.tDepth.value = this.sceneRT.depthTexture; u.uNF.value.set(camera.near, camera.far);
      u.uDof.value.set(p.focus ?? 5, blur, p.range ?? 0.06, p.nearGain ?? 1);
      this.quad.material = this.cocMat; r.setRenderTarget(this.cocRT); this.quad.render(r);
      this.dofMat.uniforms.uMax.value = blur;
      this.quad.material = this.dofMat; r.setRenderTarget(this.dofRT); this.quad.render(r);
    } else {
      // plain copy through the coc material with zero blur keeps one code path
      const u = this.cocMat.uniforms;
      u.tColor.value = this.sceneRT.texture; u.tDepth.value = this.sceneRT.depthTexture; u.uDof.value.set(5, 0, 1, 1);
      this.quad.material = this.cocMat; r.setRenderTarget(this.dofRT); this.quad.render(r);
    }
    const b = p.bloom || [0.35, 0.6, 0.9];
    if (b[0] > 0) {
      this.bloom.strength = b[0]; this.bloom.radius = b[1]; this.bloom.threshold = b[2];
      this.bloom.render(r, null, this.dofRT, 0, false);
    }
    const o = this.outMat.uniforms;
    o.uGrade.value.set(p.exposure ?? 1, p.contrast ?? 1.06, p.sat ?? 1.1, p.vig ?? 0.3);
    const t = p.tint || [1, 1, 1]; o.uTint.value.set(t[0], t[1], t[2]);
    const f = p.flash || [1, 1, 1, 0]; o.uFlash.value.set(f[0], f[1], f[2], f[3]);
    const st = p.shadowTint || [0, 0, 0]; o.uShadowTint.value.set(st[0], st[1], st[2]);
    // p.sketch: { line, color, seed, paper, ink, bg } (bg: the studio background colour, linear) -> drawn mode
    const sk = p.sketch; o.uSketch.value.set(sk ? sk.line ?? 1 : 0, sk ? sk.color ?? 1 : 0, sk ? 1 : 0, sk ? sk.seed ?? 0 : 0);
    if (sk) { o.uPaper.value.set(...(sk.paper || [0.97, 0.94, 0.88])); o.uInk.value.set(...(sk.ink || [0.1, 0.08, 0.13])); o.uBg.value.set(...(sk.bg || [1, 1, 1])); }
    this.quad.material = this.outMat; r.setRenderTarget(null); this.quad.render(r);
  }
}
