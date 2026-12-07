(() => {
  'use strict';

  /**
   * CIRKULAR 3D Optical Metaball Engine
   * Shared WebGL2 raymarched SDF + 4-level cascading Gaussian optical pyramid
   * powering:
   *  - 'loader' mode: exact Frosted Plasma 5-beat loop (homepage intro + TV video loader)
   *  - 'radio'  mode: blurred music-reactive 3D sculpture that organically grows,
   *                   retracts, shoots out dynamic metaball buds & liquid webs,
   *                   with bounded elastic stretch and 3D orbit
   */

  const PRESETS = {
    loader: {
      blur: 0.80,
      rack: 0.24,
      dof: 0.62,
      bloom: 0.96,
      sss: 0.88,
      goo: 0.64,
      zdepth: 0.78,
      chroma: 0.28,
      grain: 0.20,
      speed: 4.6,
    },
    radio: {
      blur: 0.80,
      rack: 0.24,
      dof: 0.62,
      bloom: 0.96,
      sss: 0.88,
      goo: 0.64,
      zdepth: 0.78,
      chroma: 0.28,
      grain: 0.20,
      speed: 4.6,
    },
  };

  const HERO = {
    core: [0.0, -0.185, 0.0],
    coreR: 0.172,
    saddleW: 0.062,
    tl: [-0.555, 0.232, 0.0],
    tr: [ 0.555, 0.232, 0.0],
    bl: [-0.565, -0.222, 0.0],
    br: [ 0.565, -0.222, 0.0],
    topR: 0.172,
    botR: 0.156,
    bridgeTop: 0.044,
    bridgeBot: 0.036,
  };

  const ORB = {
    core: [0.0, 0.0, 0.0],
    coreR: 0.265,
    saddleW: 0.0,
    tl: [0.0, 0.0, 0.0],
    tr: [0.0, 0.0, 0.0],
    bl: [0.0, 0.0, 0.0],
    br: [0.0, 0.0, 0.0],
    topR: 0.12,
    botR: 0.12,
    bridgeTop: 0.0,
    bridgeBot: 0.0,
  };

  const VERT_FULLSCREEN = `#version 300 es
    precision highp float;
    out vec2 vUv;
    void main() {
      vec2 pos = vec2(
        float((gl_VertexID << 1) & 2),
        float(gl_VertexID & 2)
      );
      vUv = pos;
      gl_Position = vec4(pos * 2.0 - 1.0, 0.0, 1.0);
    }
  `;

  const FRAG_SCENE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;

    uniform vec2 uRes;
    uniform vec2 uViewOffset;
    uniform float uTime;
    uniform float uCamDist;
    uniform float uBoundRadius;
    uniform vec3 uBgColor;

    uniform vec3 uCorePos;
    uniform float uCoreRadius;
    uniform float uSaddleWidth;

    uniform vec3 uNodeTL;
    uniform vec3 uNodeTR;
    uniform vec3 uNodeBL;
    uniform vec3 uNodeBR;
    uniform float uTopRadius;
    uniform float uBotRadius;

    uniform float uBridgeTop;
    uniform float uBridgeBot;
    uniform float uGoo;
    uniform float uRigYaw;
    uniform float uRigPitch;
    uniform vec2 uCamOrbit;

    uniform float uSss;
    uniform float uDof;
    uniform float uGlobalBlur;

    // Interactive tactile elastic web & dynamic music-reactive satellite balls/webs (radio mode)
    uniform vec3 uPullOrigin;
    uniform vec3 uPullTip;
    uniform float uPullStrength;
    uniform int uExtraCount;
    uniform vec4 uExtraBalls[6];
    uniform vec4 uExtraAnchors[6];
    uniform vec4 uCrossWebs;

    float smin(float a, float b, float k) {
      float h = max(k - abs(a - b), 0.0) / max(k, 0.0001);
      return min(a, b) - h * h * k * 0.25;
    }

    float sdSphere(vec3 p, vec3 c, float r) {
      return length(p - c) - r;
    }

    float sdCapsule(vec3 p, vec3 a, vec3 b, float r) {
      vec3 pa = p - a;
      vec3 ba = b - a;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
      return length(pa - ba * h) - r;
    }

    // Tapered viscous liquid web: flared at both attachment roots, sleek & taut at center
    float sdLiquidWeb(vec3 p, vec3 a, vec3 b, float rEnd, float rMid) {
      vec3 pa = p - a;
      vec3 ba = b - a;
      float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-6), 0.0, 1.0);
      float pinch = 4.0 * h * (1.0 - h);
      float r = mix(rEnd, rMid, pinch);
      return length(pa - ba * h) - r;
    }

    mat2 rot2(float a) {
      float c = cos(a);
      float s = sin(a);
      return mat2(c, -s, s, c);
    }

    float mapSDF(vec3 p) {
      p.xz *= rot2(uRigYaw);
      p.yz *= rot2(uRigPitch);

      vec3 saddleA = uCorePos + vec3(-uSaddleWidth, 0.0, 0.0);
      vec3 saddleB = uCorePos + vec3( uSaddleWidth, 0.0, 0.0);
      float dCore = sdCapsule(p, saddleA, saddleB, uCoreRadius);

      float dTL = sdSphere(p, uNodeTL, uTopRadius);
      float dTR = sdSphere(p, uNodeTR, uTopRadius);
      float dBL = sdSphere(p, uNodeBL, uBotRadius);
      float dBR = sdSphere(p, uNodeBR, uBotRadius);

      float kMain = 0.06 + uGoo * 0.15;

      float d = dCore;
      d = smin(d, dTL, kMain);
      d = smin(d, dTR, kMain);
      d = smin(d, dBL, kMain);
      d = smin(d, dBR, kMain);

      if (uBridgeTop > 0.002) {
        float kBridgeTop = 0.055 + uGoo * 0.145;
        vec3 shoulderL = uCorePos + vec3(-0.11, 0.06, 0.0);
        vec3 shoulderR = uCorePos + vec3( 0.11, 0.06, 0.0);
        vec3 tipL = mix(shoulderL, uNodeTL, 0.88);
        vec3 tipR = mix(shoulderR, uNodeTR, 0.88);
        d = smin(d, sdCapsule(p, shoulderL, tipL, uBridgeTop), kBridgeTop);
        d = smin(d, sdCapsule(p, shoulderR, tipR, uBridgeTop), kBridgeTop);
      }

      if (uBridgeBot > 0.002) {
        float kBridgeBot = 0.045 + uGoo * 0.115;
        vec3 hipL = uCorePos + vec3(-0.12, -0.01, 0.0);
        vec3 hipR = uCorePos + vec3( 0.12, -0.01, 0.0);
        vec3 tipBL = mix(hipL, uNodeBL, 0.88);
        vec3 tipBR = mix(hipR, uNodeBR, 0.88);
        d = smin(d, sdCapsule(p, hipL, tipBL, uBridgeBot), kBridgeBot);
        d = smin(d, sdCapsule(p, hipR, tipBR, uBridgeBot), kBridgeBot);
      }

      // Dynamic cross-lobe liquid webs (radio mode: arches & flanks that weave with the music)
      float kWeb = 0.07 + uGoo * 0.12;
      if (uCrossWebs.x > 0.002) {
        d = smin(d, sdLiquidWeb(p, uNodeTL, uNodeTR, uCrossWebs.x * 1.65, uCrossWebs.x * 0.46), kWeb);
      }
      if (uCrossWebs.y > 0.002) {
        d = smin(d, sdLiquidWeb(p, uNodeBL, uNodeBR, uCrossWebs.y * 1.65, uCrossWebs.y * 0.46), kWeb);
      }
      if (uCrossWebs.z > 0.002) {
        d = smin(d, sdLiquidWeb(p, uNodeTL, uNodeBL, uCrossWebs.z * 1.60, uCrossWebs.z * 0.44), kWeb);
      }
      if (uCrossWebs.w > 0.002) {
        d = smin(d, sdLiquidWeb(p, uNodeTR, uNodeBR, uCrossWebs.w * 1.60, uCrossWebs.w * 0.44), kWeb);
      }

      // Dynamic budding satellite metaballs + shooting liquid web strands (radio mode)
      if (uExtraCount > 0) {
        float kSat = 0.062 + uGoo * 0.128;
        for (int i = 0; i < 6; i++) {
          if (i >= uExtraCount) break;
          float satR = uExtraBalls[i].w;
          if (satR > 0.003) {
            vec3 satPos = uExtraBalls[i].xyz;
            d = smin(d, sdSphere(p, satPos, satR), kSat);
            float webR = uExtraAnchors[i].w;
            if (webR > 0.002) {
              vec3 anc = uExtraAnchors[i].xyz;
              d = smin(d, sdLiquidWeb(p, anc, satPos, webR * 1.75, webR * 0.42), kSat * 0.90);
            }
          }
        }
      }

      // Lush, smooth elastic gel stretch anchored at the grabbed point (rounded liquid taffy, never thin webs)
      if (uPullStrength > 0.002) {
        float pullLen = length(uPullTip - uPullOrigin);
        float s = clamp(uPullStrength, 0.0, 1.0);
        float lenFactor = clamp(pullLen * 1.15, 0.0, 1.0);
        float rootR = mix(0.095, 0.068, lenFactor) * s;
        float midR  = mix(0.062, 0.036, lenFactor) * s;
        float tipR  = mix(0.098, 0.118, lenFactor) * s;
        float dNeck = sdLiquidWeb(p, uPullOrigin, uPullTip, rootR, midR);
        float dTip  = sdSphere(p, uPullTip, tipR);
        d = smin(d, smin(dNeck, dTip, 0.14), 0.19 + uGoo * 0.13);
      }

      return d;
    }

    vec3 calcNormal(vec3 p) {
      const float e = 0.0016;
      vec2 k = vec2(1.0, -1.0);
      return normalize(
        k.xyy * mapSDF(p + k.xyy * e) +
        k.yyx * mapSDF(p + k.yyx * e) +
        k.yxy * mapSDF(p + k.yxy * e) +
        k.xxx * mapSDF(p + k.xxx * e)
      );
    }

    float calcAO(vec3 p, vec3 n) {
      float occ = 0.0;
      float sca = 1.0;
      for (int i = 1; i <= 3; i++) {
        float h = 0.04 + 0.095 * float(i);
        float d = mapSDF(p + n * h);
        occ += (h - d) * sca;
        sca *= 0.65;
      }
      return clamp(1.0 - 2.35 * occ, 0.0, 1.0);
    }

    float calcSSS(vec3 p, vec3 ldir) {
      float sss = 0.0;
      sss += clamp(mapSDF(p + ldir * 0.12) / 0.12, 0.0, 1.0) * 0.55;
      sss += clamp(mapSDF(p + ldir * 0.28) / 0.28, 0.0, 1.0) * 0.45;
      return clamp(sss, 0.0, 1.0);
    }

    void main() {
      vec2 fragOffset = gl_FragCoord.xy - (0.5 + uViewOffset) * uRes;
      vec2 uv = fragOffset / min(uRes.x, uRes.y);

      float camDist = uCamDist;
      vec3 ro = vec3(0.0, 0.0, camDist);
      vec3 rd = normalize(vec3(uv * 1.18, -1.65));

      ro.yz *= rot2(uCamOrbit.y);
      rd.yz *= rot2(uCamOrbit.y);
      ro.xz *= rot2(uCamOrbit.x);
      rd.xz *= rot2(uCamOrbit.x);

      // Fast analytic bounding-sphere rejection (4x-6x GPU speedup on background pixels)
      float bProj = dot(ro, rd);
      float cSph = dot(ro, ro) - uBoundRadius * uBoundRadius;
      float disc = bProj * bProj - cSph;
      if (disc < 0.0) {
        fragColor = vec4(uBgColor, uGlobalBlur);
        return;
      }
      float sqrtDisc = sqrt(disc);
      float tMin = max(0.0, -bProj - sqrtDisc);
      float tMax = min(camDist + uBoundRadius + 0.8, -bProj + sqrtDisc);
      if (tMax <= 0.0) {
        fragColor = vec4(uBgColor, uGlobalBlur);
        return;
      }

      float t = tMin;
      bool hit = false;
      for (int i = 0; i < 54; i++) {
        vec3 p = ro + rd * t;
        float d = mapSDF(p);
        if (d < 0.0022) {
          hit = true;
          break;
        }
        if (t > tMax) break;
        t += d * 0.90;
      }

      if (!hit) {
        fragColor = vec4(uBgColor, uGlobalBlur);
        return;
      }

      vec3 p = ro + rd * t;
      vec3 n = calcNormal(p);
      vec3 v = -rd;

      vec3 keyDir  = normalize(vec3(0.55, 0.72, 0.65));
      vec3 fillDir = normalize(vec3(-0.75, -0.35, 0.55));

      float ndlFill = max(dot(n, fillDir), 0.0);
      float ndv     = max(dot(n, v), 0.0);
      float fresnel = pow(1.0 - ndv, 3.0);

      float wrapKey = clamp((dot(n, keyDir) + 0.45) / 1.45, 0.0, 1.0);
      float ao = calcAO(p, n);
      float sssBack = calcSSS(p, -v);
      float sssLight = calcSSS(p, keyDir);

      float zOffset = abs(t - camDist);
      float depthBlur = clamp(zOffset * 1.35 * uDof, 0.0, 1.0);
      float coc = clamp(max(uGlobalBlur, depthBlur), 0.0, 1.0);

      // Cirkular iconic chartreuse palette (#A3F105 / #ACFF07 acid-lime core)
      vec3 colDeep = vec3(0.20, 0.42, 0.004);
      vec3 colLime = vec3(0.62, 0.945, 0.012);
      vec3 colHot  = vec3(0.76, 1.00, 0.06);

      vec3 baseShade = mix(colDeep, colLime, wrapKey * 0.86 + 0.14);
      baseShade += colLime * ndlFill * 0.22;
      baseShade *= (0.48 + 0.52 * ao);

      vec3 hKey = normalize(keyDir + v);
      float specExp = mix(76.0, 20.0, uSss * 0.75);
      float spec = pow(max(dot(n, hKey), 0.0), specExp);
      float glint = smoothstep(0.955, 0.985, dot(n, hKey)) * (1.0 - uSss * 0.65);

      float coreGlow = pow(ndv, 1.2);
      vec3 plasma = mix(colLime * 0.86, colHot, coreGlow * 0.50 + sssBack * 0.32);
      plasma += colHot * sssLight * 0.14;

      vec3 col = mix(baseShade, plasma, uSss * 0.76);

      col += vec3(0.86, 1.0, 0.38) * spec * mix(0.68, 0.24, uSss);
      col += vec3(0.94, 1.0, 0.62) * glint * 0.48;

      float rimWeight = mix(0.32, 0.42, uSss) * (1.0 - coc * 0.85);
      col += colLime * fresnel * rimWeight;

      float softLimb = mix(1.0, smoothstep(0.0, 0.38, ndv) * 0.28 + 0.72, coc * 0.65);
      col *= softLimb;

      fragColor = vec4(col, coc);
    }
  `;

  const FRAG_GAUSS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;

    uniform sampler2D uTex;
    uniform vec2 uTexelSize;
    uniform vec2 uDir;
    uniform float uSpread;

    void main() {
      const float weights[7] = float[7](
        0.1665, 0.1536, 0.1204, 0.0802, 0.0454, 0.0218, 0.0089
      );

      vec4 acc = texture(uTex, vUv) * weights[0];
      float wSum = weights[0];

      for (int i = 1; i <= 6; i++) {
        vec2 off = uDir * uTexelSize * (float(i) * uSpread);
        float w = weights[i];
        acc += (texture(uTex, vUv + off) + texture(uTex, vUv - off)) * w;
        wSum += 2.0 * w;
      }

      fragColor = acc / wSum;
    }
  `;

  const FRAG_COMPOSITE = `#version 300 es
    precision highp float;
    in vec2 vUv;
    out vec4 fragColor;

    uniform sampler2D uMip0;
    uniform sampler2D uMip1;
    uniform sampler2D uMip2;
    uniform sampler2D uMip3;
    uniform float uBloomStrength;
    uniform float uChroma;
    uniform float uGrain;
    uniform float uTime;
    uniform vec3 uBgColor;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    vec3 sampleChroma(sampler2D tex, vec2 uv, vec2 dir, float amt) {
      if (amt < 0.0001) return texture(tex, uv).rgb;
      float r = texture(tex, uv + dir * amt * 1.1).r;
      float g = texture(tex, uv).g;
      float b = texture(tex, uv - dir * amt * 1.35).b;
      return vec3(r, g, b);
    }

    void main() {
      vec4 m0 = texture(uMip0, vUv);
      vec4 m1 = texture(uMip1, vUv);
      vec4 m2 = texture(uMip2, vUv);
      vec4 m3 = texture(uMip3, vUv);

      float smoothCoc = max(m1.a, max(m2.a * 0.96, m3.a * 0.88));
      float isForegroundSharp = step(0.03, max(m0.r, max(m0.g, m0.b))) * (1.0 - smoothstep(0.05, 0.25, m0.a));
      float coc = mix(smoothCoc, m0.a, isForegroundSharp * 0.82);
      coc = clamp(coc, 0.0, 1.0);

      vec2 fromCenter = vUv - 0.5;
      float cAmt = uChroma * 0.0065 * (0.25 + coc * 0.75);

      vec3 c0 = m0.rgb;
      vec3 c1 = sampleChroma(uMip1, vUv, fromCenter, cAmt * 0.55);
      vec3 c2 = sampleChroma(uMip2, vUv, fromCenter, cAmt * 1.00);
      vec3 c3 = sampleChroma(uMip3, vUv, fromCenter, cAmt * 1.25);

      vec3 base;
      if (coc < 0.30) {
        base = mix(c0, c1, smoothstep(0.0, 0.30, coc));
      } else if (coc < 0.68) {
        base = mix(c1, c2, smoothstep(0.30, 0.68, coc));
      } else {
        base = mix(c2, c3, smoothstep(0.68, 1.00, coc));
      }

      vec3 haloTint = vec3(0.66, 1.02, 0.02);
      vec3 haloSrc = max(m3.rgb - uBgColor, 0.0);
      vec3 col = base + haloSrc * haloTint * uBloomStrength * 0.66;

      col = col / (1.0 + col * 0.25);
      col = pow(max(col, 0.0), vec3(0.97));
      col = max(col, uBgColor);

      if (uGrain > 0.001) {
        float g1 = hash12(gl_FragCoord.xy + fract(uTime * 17.13) * 500.0);
        float g2 = hash12(gl_FragCoord.xy * 0.73 + fract(uTime * 31.7) * 500.0);
        float grain = (g1 + g2 - 1.0) * 0.055 * uGrain;
        float lum = max(col.r, max(col.g, col.b));
        col += grain * (0.22 + smoothstep(0.0, 0.35, lum) * 0.78);
      }

      fragColor = vec4(max(col, 0.0), 1.0);
    }
  `;

  const clamp01 = (x) => Math.max(0, Math.min(1, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const smoothstep = (e0, e1, x) => {
    const t = clamp01((x - e0) / (e1 - e0));
    return t * t * (3 - 2 * t);
  };
  function easeOutBack(x, s = 1.3) {
    const t = clamp01(x);
    const u = t - 1;
    return 1 + (s + 1) * u * u * u + s * u * u;
  }
  function easeInOutCubic(x) {
    const t = clamp01(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  // Matches GLSL `v.ab *= rot2(angle)` (row-vector * column-major mat2(c, -s, s, c))
  function rotPair(a, b, ang) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    return [a * c - b * s, a * s + b * c];
  }

  function rigToWorld(pt, rigYaw, rigPitch) {
    let [x, y, z] = pt;
    [y, z] = rotPair(y, z, -rigPitch);
    [x, z] = rotPair(x, z, -rigYaw);
    return [x, y, z];
  }

  function worldToRig(pt, rigYaw, rigPitch) {
    let [x, y, z] = pt;
    [x, z] = rotPair(x, z, rigYaw);
    [y, z] = rotPair(y, z, rigPitch);
    return [x, y, z];
  }

  function camToWorld(pt, camYaw, camPitch) {
    let [x, y, z] = pt;
    [y, z] = rotPair(y, z, camPitch);
    [x, z] = rotPair(x, z, camYaw);
    return [x, y, z];
  }

  function worldToCam(pt, camYaw, camPitch) {
    let [x, y, z] = pt;
    [x, z] = rotPair(x, z, -camYaw);
    [y, z] = rotPair(y, z, -camPitch);
    return [x, y, z];
  }

  function createCirkular3D(canvas, options = {}) {
    const mode = options.mode === 'radio' ? 'radio' : 'loader';
    const basePreset = PRESETS[mode];
    const cfg = {
      ...basePreset,
      ...(options.preset || {}),
      zoom: options.zoom ?? 1.0,
      bgColor: options.bgColor || [0.0, 0.0, 0.0],
      maxDpr: options.maxDpr ?? 1.75,
      interactive: options.interactive ?? (mode === 'radio'),
      startPhase: options.startPhase ?? 0.0,
      speed: options.speed ?? basePreset.speed,
      onPhase: options.onPhase || null,
      onCycleComplete: options.onCycleComplete || null,
      onInteract: options.onInteract || null,
    };

    const gl = canvas.getContext('webgl2', {
      antialias: false,
      alpha: false,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });

    if (!gl || gl.isContextLost()) {
      return createFallback2D(canvas, cfg, mode);
    }

    const onContextLost = (e) => {
      e.preventDefault();
      state.contextLost = true;
      if (state.rafId) {
        cancelAnimationFrame(state.rafId);
        state.rafId = 0;
      }
    };
    const onContextRestored = () => {
      state.contextLost = false;
      if (state.running && !state.destroyed && !document.hidden && !state.rafId) {
        state.lastNow = 0;
        state.rafId = requestAnimationFrame(tick);
      }
    };
    canvas.addEventListener('webglcontextlost', onContextLost, false);
    canvas.addEventListener('webglcontextrestored', onContextRestored, false);

    function compileShader(type, src) {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const err = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error(err || 'Shader compile failed');
      }
      return sh;
    }

    function createProgram(vsSrc, fsSrc) {
      const prog = gl.createProgram();
      const vs = compileShader(gl.VERTEX_SHADER, vsSrc);
      const fs = compileShader(gl.FRAGMENT_SHADER, fsSrc);
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(prog) || 'Program link failed');
      }
      return prog;
    }

    function getUniforms(prog, names) {
      const map = {};
      for (const n of names) map[n] = gl.getUniformLocation(prog, n);
      return map;
    }

    let progScene, progGauss, progComp;
    try {
      progScene = createProgram(VERT_FULLSCREEN, FRAG_SCENE);
      progGauss = createProgram(VERT_FULLSCREEN, FRAG_GAUSS);
      progComp = createProgram(VERT_FULLSCREEN, FRAG_COMPOSITE);
    } catch (err) {
      console.warn('CIRKULAR 3D WebGL2 init fell back to 2D:', err);
      return createFallback2D(canvas, cfg, mode);
    }

    const uScene = getUniforms(progScene, [
      'uRes', 'uViewOffset', 'uTime', 'uCamDist', 'uBoundRadius', 'uBgColor',
      'uCorePos', 'uCoreRadius', 'uSaddleWidth',
      'uNodeTL', 'uNodeTR', 'uNodeBL', 'uNodeBR', 'uTopRadius', 'uBotRadius',
      'uBridgeTop', 'uBridgeBot', 'uGoo', 'uRigYaw', 'uRigPitch', 'uCamOrbit',
      'uSss', 'uDof', 'uGlobalBlur',
      'uPullOrigin', 'uPullTip', 'uPullStrength',
      'uExtraCount', 'uExtraBalls', 'uExtraAnchors', 'uCrossWebs',
    ]);
    const uGauss = getUniforms(progGauss, ['uTex', 'uTexelSize', 'uDir', 'uSpread']);
    const uComp = getUniforms(progComp, [
      'uMip0', 'uMip1', 'uMip2', 'uMip3', 'uBloomStrength', 'uChroma', 'uGrain', 'uTime', 'uBgColor',
    ]);

    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);

    function createFBO(w, h) {
      const tex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      const fbo = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      return { fbo, tex, w, h };
    }

    let fboScene = null;
    let fboM1A = null, fboM1B = null;
    let fboM2A = null, fboM2B = null;
    let fboM3A = null, fboM3B = null;

    function destroyFBO(f) {
      if (!f) return;
      gl.deleteTexture(f.tex);
      gl.deleteFramebuffer(f.fbo);
    }

    let cssW = 300, cssH = 300;
    function getCompactBoost() {
      const minCss = Math.min(cssW, cssH);
      return clamp01((260 - minCss) / 140);
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(4, rect.width || canvas.clientWidth || window.innerWidth);
      cssH = Math.max(4, rect.height || canvas.clientHeight || window.innerHeight);
      const minCss = Math.max(4, Math.min(cssW, cssH));
      const maxCss = Math.max(cssW, cssH);
      const area = cssW * cssH;
      const autoCap = area > 700000 ? Math.min(cfg.maxDpr, 1.25) : cfg.maxDpr;
      const baseDpr = Math.min(window.devicePixelRatio || 1, autoCap);
      // Keep full optical pyramid resolution & vivid #ACFF07 lime vibrancy even at mini square-pill widget sizes
      const targetMinDim = 560;
      let dpr = baseDpr;
      if (minCss * baseDpr < targetMinDim) {
        const needed = targetMinDim / minCss;
        const maxSafe = 1100 / maxCss;
        dpr = Math.max(baseDpr, Math.min(5.2, needed, maxSafe));
      }
      const w = Math.max(8, Math.floor(cssW * dpr));
      const h = Math.max(8, Math.floor(cssH * dpr));
      if (canvas.width === w && canvas.height === h && fboScene) return;
      canvas.width = w;
      canvas.height = h;

      // Decouple heavy SDF raymarch FBO resolution from display canvas:
      // The optical pyramid applies heavy frosted blur, so capping raymarch long-edge yields
      // an identical lush look with 6x-10x faster GPU frame times and buttery 60-120fps startup.
      const maxSceneDim = mode === 'loader' ? 768 : 920;
      const sceneScale = Math.min(1, maxSceneDim / Math.max(w, h));
      const sw = Math.max(8, Math.floor(w * sceneScale));
      const sh = Math.max(8, Math.floor(h * sceneScale));

      [fboScene, fboM1A, fboM1B, fboM2A, fboM2B, fboM3A, fboM3B].forEach(destroyFBO);
      fboScene = createFBO(sw, sh);
      const w1 = Math.max(4, sw >> 1), h1 = Math.max(4, sh >> 1);
      const w2 = Math.max(4, sw >> 2), h2 = Math.max(4, sh >> 2);
      const w3 = Math.max(4, sw >> 3), h3 = Math.max(4, sh >> 3);

      fboM1A = createFBO(w1, h1); fboM1B = createFBO(w1, h1);
      fboM2A = createFBO(w2, h2); fboM2B = createFBO(w2, h2);
      fboM3A = createFBO(w3, h3); fboM3B = createFBO(w3, h3);
    }

    // Internal simulation state
    const state = {
      running: false,
      destroyed: false,
      rafId: 0,
      lastNow: 0,
      elapsed: 0,
      phase: cfg.startPhase,
      cycleCount: 0,
      camYaw: 0,
      camPitch: 0,
      targetYaw: 0,
      targetPitch: 0,
      yawVel: 0,
      pitchVel: 0,
      hoverYaw: 0,
      hoverPitch: 0,
      zoom: cfg.zoom,
      targetZoom: cfg.zoom,
      dynamicBloomBoost: 0,
      dynamicChromaBoost: 0,
      dynamicBlurShift: 0,
    };

    // Live audio feature input (updated externally in radio mode)
    const audio = {
      bass: 0,
      mid: 0,
      high: 0,
      energy: 0,
      kick: 0,
      drop: 0,
      beatCount: 0,
      playing: false,
    };

    // 5-node 3D elastic spring offsets (for grab/pull/stretch in radio mode)
    const NODE_KEYS = ['core', 'tl', 'tr', 'bl', 'br'];
    const springs = {};
    for (const k of NODE_KEYS) {
      springs[k] = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 };
    }

    // Pull tendril state (in rig space, strictly bounded for tactile elastic feel)
    const pull = {
      active: false,
      nodeKey: 'core',
      weights: { core: 0, tl: 0, tr: 0, bl: 0, br: 0 },
      origin: [0, 0, 0],
      tip: [0, 0, 0],
      targetTip: [0, 0, 0],
      strength: 0,
      startClientX: 0,
      startClientY: 0,
      lastMoveX: 0,
      lastMoveY: 0,
      dragDist: 0,
      maxStretch: 0.32,
      dragGain: 0.72,
      isTouch: false,
    };

    // Dynamic music-reactive satellite balls & liquid web strands (up to 6 simultaneous in radio mode)
    const MAX_SATELLITES = 6;
    const OUTER_KEYS = ['tl', 'tr', 'bl', 'br'];
    const satellites = Array.from({ length: MAX_SATELLITES }, () => ({
      active: false,
      parentKey: 'tl',
      dir: [0, 1, 0],
      maxDist: 0.4,
      baseRadius: 0.085,
      webBase: 0.026,
      life: 0,
      duration: 1.4,
      swayPhase: 0,
      swayFreq: 2.2,
      swayAmp: 0.08,
      curPos: [0, 0, 0],
      curAnchor: [0, 0, 0],
      curRadius: 0,
      curWeb: 0,
      detachPeak: false,
    }));

    // Generative Improvisation Choreography Engine:
    // Invents unique, non-repeating 3D dance genomes every musical phrase — never locked to fixed moves!
    const SYMMETRY_MODES = ['mirror', 'counter', 'diagonal', 'waveLR', 'waveTB', 'torsion', 'soloist', 'orbit'];
    const HARMONIC_RATIOS = [0.5, 0.75, 1.0, 1.25, 1.5, 1.75, 2.0];

    function pickRand(arr) {
      return arr[Math.floor(Math.random() * arr.length)];
    }

    function inventDanceDNA(prevSym = '', musicalBias = null) {
      const symPool = SYMMETRY_MODES.filter(m => m !== prevSym);
      const symmetry = pickRand(symPool);
      const dir = Math.random() < 0.5 ? 1 : -1;
      const bHeavy = musicalBias ? musicalBias.bass > musicalBias.high * 1.15 : Math.random() < 0.5;
      const hiHeavy = musicalBias ? musicalBias.high > musicalBias.bass * 1.15 : Math.random() < 0.5;

      const fx = pickRand(HARMONIC_RATIOS);
      const fy = pickRand(HARMONIC_RATIOS);
      const fz = pickRand(HARMONIC_RATIOS);

      // Unique per-lobe phase offsets & weights shaped by the improvised symmetry topology
      const phase = { core: Math.random() * Math.PI * 2, tl: 0, tr: 0, bl: 0, br: 0 };
      const amp = { core: 0.45 + Math.random() * 0.35, tl: 1, tr: 1, bl: 1, br: 1 };
      const soloKey = pickRand(OUTER_KEYS);

      if (symmetry === 'mirror') {
        phase.tl = 0; phase.tr = 0; phase.bl = Math.PI * 0.65; phase.br = Math.PI * 0.65;
      } else if (symmetry === 'counter') {
        phase.tl = 0; phase.tr = Math.PI; phase.bl = Math.PI * 0.5; phase.br = Math.PI * 1.5;
      } else if (symmetry === 'diagonal') {
        phase.tl = 0; phase.br = 0.25; phase.tr = Math.PI; phase.bl = Math.PI + 0.25;
      } else if (symmetry === 'waveLR') {
        const step = (0.55 + Math.random() * 0.45) * dir;
        phase.tl = 0; phase.bl = step * 0.45; phase.core = step; phase.tr = step * 1.65; phase.br = step * 2.1;
      } else if (symmetry === 'waveTB') {
        const step = (0.75 + Math.random() * 0.55) * dir;
        phase.tl = 0; phase.tr = 0.35 * dir; phase.core = step; phase.bl = step * 1.85; phase.br = step * 2.15;
      } else if (symmetry === 'torsion') {
        phase.tl = 0; phase.tr = Math.PI; phase.bl = Math.PI; phase.br = 0;
      } else if (symmetry === 'soloist') {
        for (const k of OUTER_KEYS) {
          phase[k] = Math.random() * Math.PI * 2;
          amp[k] = k === soloKey ? (1.45 + Math.random() * 0.35) : (0.48 + Math.random() * 0.25);
        }
      } else {
        // 'orbit' — continuous circular / helical 3D swirl
        phase.tl = 0; phase.tr = Math.PI * 0.5; phase.br = Math.PI; phase.bl = Math.PI * 1.5;
      }

      return {
        symmetry,
        dir,
        soloKey,
        fx,
        fy,
        fz,
        phase,
        amp,
        // Expressive organic blend weights (continuously varied, never two identical dances)
        swayX: 0.032 + Math.random() * 0.068,
        liftY: 0.042 + Math.random() * 0.072 + (bHeavy ? 0.02 : 0),
        depthZ: 0.10 + Math.random() * 0.16,
        twistAmt: (symmetry === 'torsion' ? 0.42 : 0.06) + Math.random() * 0.26,
        orbitSpin: (symmetry === 'orbit' ? 0.22 : 0.03) + Math.random() * 0.12,
        bounceAmt: 0.022 + Math.random() * 0.042 + (bHeavy ? 0.018 : 0),
        sparkleAmt: 0.014 + Math.random() * 0.030 + (hiHeavy ? 0.018 : 0),
        yawSwing: (0.12 + Math.random() * 0.24) * dir,
        pitchSwing: (0.06 + Math.random() * 0.13) * (Math.random() < 0.5 ? 1 : -1),
        yawBias: (Math.random() - 0.5) * 0.26,
        pitchBias: (Math.random() - 0.5) * 0.16,
        mirrorX: symmetry === 'mirror' || symmetry === 'torsion' ? -1 : 1,
        mirrorY: symmetry === 'diagonal' || symmetry === 'counter' ? -1 : 1,
      };
    }

    const firstDNA = inventDanceDNA();
    const radioMotion = {
      spread: 1.0,
      spreadVel: 0,
      danceLevel: 0,
      retractPhase: Math.random() * Math.PI * 2,
      subPhase: Math.random() * Math.PI * 2,
      curlPhase: Math.random() * 100.0,
      prevKick: 0,
      prevHigh: 0,
      kickCooldown: 0,
      highCooldown: 0,
      budTimer: 0.25,
      lobeCursor: Math.floor(Math.random() * 4),
      crossWebs: [0, 0, 0, 0],
      prevDNA: firstDNA,
      currDNA: inventDanceDNA(firstDNA.symmetry),
      moveBlend: 1.0,
      moveTimer: 4.0 + Math.random() * 3.0,
      seedOffset: Math.random() * 100.0,
    };

    function pickSatelliteDirection(parentKey) {
      const narrow = cssW / Math.max(1, cssH) < 0.72;
      const xScale = narrow ? 0.68 : 0.92;
      const rand = (a, b) => a + Math.random() * (b - a);
      let dx = 0, dy = 0, dz = 0;
      if (parentKey === 'tl') {
        dx = rand(-0.88, -0.18) * xScale;
        dy = rand(0.24, 0.92);
        dz = rand(-0.58, 0.44);
      } else if (parentKey === 'tr') {
        dx = rand(0.18, 0.88) * xScale;
        dy = rand(0.24, 0.92);
        dz = rand(-0.58, 0.44);
      } else if (parentKey === 'bl') {
        dx = rand(-0.88, -0.18) * xScale;
        dy = rand(-0.92, -0.22);
        dz = rand(-0.58, 0.44);
      } else if (parentKey === 'br') {
        dx = rand(0.18, 0.88) * xScale;
        dy = rand(-0.92, -0.22);
        dz = rand(-0.58, 0.44);
      } else {
        const ang = Math.random() * Math.PI * 2;
        dx = Math.cos(ang) * 0.55 * xScale;
        dy = (Math.random() < 0.65 ? rand(0.50, 0.95) : rand(-0.95, -0.50));
        dz = Math.sin(ang) * 0.48;
      }
      const len = Math.hypot(dx, dy, dz) || 1;
      return [dx / len, dy / len, dz / len];
    }

    function spawnSatellite(parentKey, opts = {}) {
      // Find an inactive slot, or recycle the one closest to finishing its retraction
      let slot = null;
      let bestProgress = -1;
      for (let i = 0; i < MAX_SATELLITES; i++) {
        if (!satellites[i].active) {
          slot = satellites[i];
          break;
        }
        const prog = satellites[i].life / Math.max(0.1, satellites[i].duration);
        if (prog > 0.72 && prog > bestProgress) {
          bestProgress = prog;
          slot = satellites[i];
        }
      }
      if (!slot) return null;

      const narrow = cssW / Math.max(1, cssH) < 0.72;
      const distScale = narrow ? 0.84 : 1.0;
      const key = parentKey || OUTER_KEYS[radioMotion.lobeCursor++ % OUTER_KEYS.length];
      slot.active = true;
      slot.parentKey = key;
      slot.dir = opts.dir || pickSatelliteDirection(key);
      slot.maxDist = (opts.maxDist ?? (0.30 + Math.random() * 0.24)) * distScale;
      slot.baseRadius = opts.radius ?? (0.068 + Math.random() * 0.044);
      slot.webBase = opts.webBase ?? (0.022 + Math.random() * 0.014);
      slot.life = 0;
      slot.duration = opts.duration ?? (1.15 + Math.random() * 0.95);
      slot.swayPhase = Math.random() * Math.PI * 2;
      slot.swayFreq = 1.6 + Math.random() * 1.9;
      slot.swayAmp = 0.045 + Math.random() * 0.055;
      slot.detachPeak = Boolean(opts.detachPeak);
      slot.curRadius = 0;
      slot.curWeb = 0;

      // Subtle launch recoil on the parent lobe so budding feels genuinely physical
      const sp = springs[key];
      if (sp) {
        const kickImp = opts.impulse ?? 0.42;
        sp.vx += slot.dir[0] * kickImp;
        sp.vy += slot.dir[1] * kickImp;
        sp.vz += slot.dir[2] * kickImp * 0.7;
      }
      return slot;
    }

    function triggerHaptic() {
      try { window.webkit?.messageHandlers?.haptic?.postMessage('snap'); } catch {}
      try { navigator.vibrate?.(6); } catch {}
    }

    // Last evaluated choreography (used for accurate 3D hit-testing & unprojection)
    let lastRig = {
      corePos: [...HERO.core],
      tl: [...HERO.tl],
      tr: [...HERO.tr],
      bl: [...HERO.bl],
      br: [...HERO.br],
      rigYaw: 0,
      rigPitch: 0,
    };

    function getCamDist() {
      const aspect = cssW / Math.max(1, cssH);
      // Slightly pull camera back on ultra-narrow viewports so 4 lobes never clip
      const narrowPad = aspect < 0.72 ? lerp(1.16, 1.0, clamp01((aspect - 0.45) / 0.27)) : 1.0;
      const compactZoom = mode === 'radio' ? (1.0 + 0.10 * getCompactBoost()) : 1.0;
      return (3.05 * narrowPad) / Math.max(0.55, state.zoom * compactZoom);
    }

    function projectRigPointToClient(rigPt) {
      const rect = canvas.getBoundingClientRect();
      const w = rect.width || cssW;
      const h = rect.height || cssH;
      const minDim = Math.min(w, h);
      const camDist = getCamDist();

      const worldPt = rigToWorld(rigPt, lastRig.rigYaw, lastRig.rigPitch);
      const camPt = worldToCam(worldPt, state.camYaw + state.hoverYaw, state.camPitch + state.hoverPitch);
      const depth = Math.max(0.35, camDist - camPt[2]);
      const uvX = (camPt[0] / depth) * (1.65 / 1.18);
      const uvY = (camPt[1] / depth) * (1.65 / 1.18);
      return {
        x: rect.left + w * 0.5 + uvX * minDim,
        y: rect.top + h * 0.5 - uvY * minDim,
        depth,
        scalePx: (minDim * (1.65 / 1.18)) / depth,
      };
    }

    function clientDeltaToRigVec(dx, dy, refDepth) {
      const minDim = Math.max(1, Math.min(cssW, cssH));
      const worldPerPx = (refDepth * (1.18 / 1.65)) / minDim;
      const camVec = [dx * worldPerPx, -dy * worldPerPx, 0];
      const worldVec = camToWorld(camVec, state.camYaw + state.hoverYaw, state.camPitch + state.hoverPitch);
      return worldToRig(worldVec, lastRig.rigYaw, lastRig.rigPitch);
    }

    function hitTestShape(clientX, clientY) {
      const nodes = [
        { key: 'core', pt: lastRig.corePos, r: HERO.coreR * 1.42 },
        { key: 'tl', pt: lastRig.tl, r: HERO.topR * 1.52 },
        { key: 'tr', pt: lastRig.tr, r: HERO.topR * 1.52 },
        { key: 'bl', pt: lastRig.bl, r: HERO.botR * 1.52 },
        { key: 'br', pt: lastRig.br, r: HERO.botR * 1.52 },
      ];
      let best = null;
      let bestRatio = Infinity;
      for (const n of nodes) {
        const proj = projectRigPointToClient(n.pt);
        const distPx = Math.hypot(clientX - proj.x, clientY - proj.y);
        const hitPx = Math.max(36, n.r * proj.scalePx);
        const ratio = distPx / hitPx;
        if (ratio < bestRatio) {
          bestRatio = ratio;
          best = { ...n, proj, distPx, hitPx, ratio };
        }
      }
      return best && best.ratio <= 1.12 ? best : null;
    }

    // Exact 5-beat Frosted Plasma choreography for 'loader' mode
    function evaluateLoaderChoreography(phase) {
      const t = ((phase % 1) + 1) % 1;
      const zAmp = cfg.zdepth;
      const tau = Math.PI * 2.0;

      const SPLIT = {
        core: [0.0, 0.0, 0.0],
        coreR: 0.165,
        saddleW: 0.0,
        tl: [-0.66,  0.34,  0.46 * zAmp],
        tr: [ 0.66,  0.34, -0.46 * zAmp],
        bl: [-0.66, -0.34, -0.42 * zAmp],
        br: [ 0.66, -0.34,  0.42 * zAmp],
        topR: 0.158,
        botR: 0.158,
      };

      const driftY = Math.sin(t * tau * 2.0) * 0.016;
      const driftYaw = Math.sin(t * tau) * 0.09 * zAmp;
      const driftPitch = Math.cos(t * tau) * 0.05 * zAmp;

      let corePos = [...ORB.core];
      let coreR = ORB.coreR;
      let saddleW = 0.0;
      let tl = [...ORB.tl];
      let tr = [...ORB.tr];
      let bl = [...ORB.bl];
      let br = [...ORB.br];
      let topR = ORB.topR;
      let botR = ORB.botR;
      let bridgeTop = 0.0;
      let bridgeBot = 0.0;
      let rigYaw = driftYaw;
      let rigPitch = driftPitch;
      let rackBlurFactor = 0.72;

      if (t < 0.11) {
        const u = t / 0.11;
        const pulse = Math.sin(u * Math.PI) * 0.024;
        const antic = smoothstep(0.45, 1.0, u);
        corePos = [0, driftY, 0];
        coreR = ORB.coreR + pulse + antic * 0.018;
        saddleW = antic * 0.055;
        rackBlurFactor = lerp(0.74, 0.22, smoothstep(0.35, 1.0, u));
      } else if (t < 0.35) {
        const u = (t - 0.11) / (0.35 - 0.11);
        const ePos = easeOutBack(u, 1.18);
        const eCore = easeInOutCubic(u);
        const arc = Math.sin(u * Math.PI);

        corePos = [0, lerp(0, HERO.core[1], eCore) + driftY, 0];
        coreR = lerp(ORB.coreR + 0.018, HERO.coreR, eCore);
        saddleW = lerp(0.055, HERO.saddleW, smoothstep(0.12, 0.82, u));

        tl = [lerp(0, HERO.tl[0], ePos), lerp(0, HERO.tl[1], ePos) + arc * 0.07 + driftY,  arc * 0.42 * zAmp];
        tr = [lerp(0, HERO.tr[0], ePos), lerp(0, HERO.tr[1], ePos) + arc * 0.07 + driftY,  arc * 0.42 * zAmp];
        bl = [lerp(0, HERO.bl[0], ePos), lerp(0, HERO.bl[1], ePos) - arc * 0.05 + driftY, -arc * 0.36 * zAmp];
        br = [lerp(0, HERO.br[0], ePos), lerp(0, HERO.br[1], ePos) - arc * 0.05 + driftY, -arc * 0.36 * zAmp];

        topR = lerp(0.145, HERO.topR, smoothstep(0.0, 0.72, u));
        botR = lerp(0.140, HERO.botR, smoothstep(0.0, 0.72, u));

        const bIn = smoothstep(0.15, 0.68, u);
        bridgeTop = HERO.bridgeTop * bIn;
        bridgeBot = HERO.bridgeBot * bIn;

        rigYaw = driftYaw + arc * 0.26 * zAmp;
        rigPitch = driftPitch - arc * 0.16 * zAmp;

        rackBlurFactor = lerp(0.22, 0.0, smoothstep(0.0, 0.35, u));
        rackBlurFactor = lerp(rackBlurFactor, 0.42, smoothstep(0.76, 1.0, u));
      } else if (t < 0.56) {
        const u = (t - 0.35) / (0.56 - 0.35);
        const waveA = Math.sin(u * Math.PI * 2.0) * 0.022;
        const waveB = Math.cos(u * Math.PI * 2.0 - 0.8) * 0.018;
        const breathe = Math.sin(u * Math.PI) * 0.020;

        corePos = [0, HERO.core[1] + driftY - breathe * 0.3, 0];
        coreR = HERO.coreR + breathe * 0.45;
        saddleW = HERO.saddleW + breathe * 0.25;

        tl = [HERO.tl[0] - breathe * 0.6, HERO.tl[1] + waveA + driftY,  waveB * 1.4 * zAmp];
        tr = [HERO.tr[0] + breathe * 0.6, HERO.tr[1] - waveA + driftY, -waveB * 1.4 * zAmp];
        bl = [HERO.bl[0] - breathe * 0.5, HERO.bl[1] - waveB + driftY, -waveA * 1.3 * zAmp];
        br = [HERO.br[0] + breathe * 0.5, HERO.br[1] + waveB + driftY,  waveA * 1.3 * zAmp];

        topR = HERO.topR + breathe * 0.35;
        botR = HERO.botR + breathe * 0.35;
        bridgeTop = HERO.bridgeTop;
        bridgeBot = HERO.bridgeBot;

        rigYaw = driftYaw + Math.sin(u * Math.PI * 2.0) * 0.11 * zAmp;
        rigPitch = driftPitch + Math.sin(u * Math.PI) * 0.06 * zAmp;

        const blurIn = smoothstep(0.0, 0.26, u);
        const blurOut = 1.0 - smoothstep(0.74, 1.0, u);
        rackBlurFactor = lerp(0.42, 1.0, blurIn * blurOut);
      } else if (t < 0.78) {
        const u = (t - 0.56) / (0.78 - 0.56);
        const eSplit = easeOutBack(clamp01(u * 1.35), 1.0);
        const orbitSpin = Math.sin(u * Math.PI) * 0.16;
        const spin = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];

        corePos = [0, lerp(HERO.core[1], SPLIT.core[1], easeInOutCubic(clamp01(u * 1.25))) + driftY, 0];
        coreR = lerp(HERO.coreR, SPLIT.coreR, smoothstep(0.0, 0.5, u));
        saddleW = lerp(HERO.saddleW, 0.0, smoothstep(0.0, 0.4, u));

        const pTL = spin(lerp(HERO.tl[0], SPLIT.tl[0], eSplit), lerp(HERO.tl[1], SPLIT.tl[1], eSplit), orbitSpin);
        const pTR = spin(lerp(HERO.tr[0], SPLIT.tr[0], eSplit), lerp(HERO.tr[1], SPLIT.tr[1], eSplit), orbitSpin);
        const pBL = spin(lerp(HERO.bl[0], SPLIT.bl[0], eSplit), lerp(HERO.bl[1], SPLIT.bl[1], eSplit), orbitSpin);
        const pBR = spin(lerp(HERO.br[0], SPLIT.br[0], eSplit), lerp(HERO.br[1], SPLIT.br[1], eSplit), orbitSpin);

        tl = [pTL[0], pTL[1] + driftY, lerp(0, SPLIT.tl[2], eSplit)];
        tr = [pTR[0], pTR[1] + driftY, lerp(0, SPLIT.tr[2], eSplit)];
        bl = [pBL[0], pBL[1] + driftY, lerp(0, SPLIT.bl[2], eSplit)];
        br = [pBR[0], pBR[1] + driftY, lerp(0, SPLIT.br[2], eSplit)];

        topR = lerp(HERO.topR, SPLIT.topR, smoothstep(0.0, 0.45, u));
        botR = lerp(HERO.botR, SPLIT.botR, smoothstep(0.0, 0.45, u));

        const snap = 1.0 - smoothstep(0.04, 0.34, u);
        bridgeTop = HERO.bridgeTop * snap;
        bridgeBot = HERO.bridgeBot * snap;

        rigYaw = driftYaw - Math.sin(u * Math.PI) * 0.24 * zAmp;
        rigPitch = driftPitch + Math.sin(u * Math.PI) * 0.12 * zAmp;

        rackBlurFactor = lerp(0.42, 0.04, smoothstep(0.0, 0.32, u));
      } else {
        const u = (t - 0.78) / (1.00 - 0.78);
        const eIn = easeInOutCubic(u);
        const swirl = Math.sin(u * Math.PI) * 0.42;
        const rotPt = (pt, ang) => {
          const c = Math.cos(ang);
          const s = Math.sin(ang);
          return [
            (pt[0] * c - pt[1] * s) * (1 - eIn),
            (pt[0] * s + pt[1] * c) * (1 - eIn) + driftY,
            pt[2] * (1 - eIn),
          ];
        };

        tl = rotPt(SPLIT.tl, swirl);
        tr = rotPt(SPLIT.tr, swirl);
        bl = rotPt(SPLIT.bl, swirl);
        br = rotPt(SPLIT.br, swirl);

        const impact = Math.sin(smoothstep(0.55, 1.0, u) * Math.PI) * 0.032;
        corePos = [0, driftY, 0];
        coreR = lerp(SPLIT.coreR, ORB.coreR, smoothstep(0.32, 0.92, u)) + impact;
        saddleW = Math.sin(smoothstep(0.45, 0.92, u) * Math.PI) * 0.05;
        topR = lerp(SPLIT.topR, ORB.topR, eIn);
        botR = lerp(SPLIT.botR, ORB.botR, eIn);

        rigYaw = driftYaw + Math.sin(u * Math.PI) * 0.16 * zAmp;
        rigPitch = driftPitch;

        rackBlurFactor = lerp(0.04, 0.74, smoothstep(0.40, 1.0, u));
      }

      const globalBlur = clamp01(
        lerp(cfg.blur, cfg.blur * (0.58 + 0.58 * rackBlurFactor), cfg.rack)
      );

      state.dynamicBloomBoost = 0;
      state.dynamicChromaBoost = 0;

      return {
        corePos, coreR, saddleW, tl, tr, bl, br,
        topR, botR, bridgeTop, bridgeBot,
        rigYaw, rigPitch, globalBlur,
      };
    }

    // Evaluates any procedurally improvised DanceDNA genome + organic non-repeating curl field
    function sampleDanceDNA(dna, g, sub, curl, sec, vibe, bass, mid, high, kick, zAmp) {
      const a = g * dna.dir;
      const b = sub * dna.dir;
      const dl = radioMotion.danceLevel;
      const v = (0.12 + 0.88 * vibe) * dl;
      const bounce = (Math.sin(a * 2.0) * dna.bounceAmt + kick * 0.045) * vibe * dl;
      const tw = Math.sin(a * 0.85 + dna.phase.core) * dna.twistAmt * v;

      // Smooth incommensurate multi-octave organic curl so no single beat ever traces an identical path
      const curlAt = (idx) => [
        Math.sin(curl * 0.73 + idx * 2.1) * 0.022 * v,
        Math.cos(curl * 0.59 + idx * 1.7) * 0.020 * v,
        Math.sin(curl * 0.47 + idx * 2.9) * 0.045 * v * zAmp,
      ];

      const evalLobe = (key, idx, signX, signY) => {
        const ph = dna.phase[key] || 0;
        const kAmp = dna.amp[key] || 1;
        const mX = signX < 0 ? 1 : dna.mirrorX;
        const mY = signY < 0 ? dna.mirrorY : 1;

        let dx = Math.sin(a * dna.fx + ph) * dna.swayX * v * kAmp * mX;
        let dy = Math.sin(a * dna.fy + ph + 0.45) * dna.liftY * v * kAmp * mY + bounce * (signY > 0 ? 1.0 : 0.45);
        let dz = Math.cos(a * dna.fz + ph) * dna.depthZ * v * kAmp * zAmp;

        // Subtle helical 3D orbital sway & counter-torsion
        const ang = Math.sin(b + ph * 0.5) * dna.orbitSpin * v;
        const cA = Math.cos(ang), sA = Math.sin(ang);
        const rx = dx * cA - dy * sA;
        const ry = dx * sA + dy * cA;
        dx = rx;
        dy = ry;

        // 3D upper/lower twist component
        const twSign = signY > 0 ? 1 : -1;
        dz += Math.sin(tw * twSign) * 0.24 * signX * zAmp;
        dx += (Math.cos(tw) - 1.0) * 0.22 * signX;

        // High-frequency airy sparkle (only while live music is actually playing)
        dy += Math.sin(sec * 2.9 + idx * 1.9 + b) * dna.sparkleAmt * (0.2 + high) * dl;

        const c = curlAt(idx);
        return [dx + c[0], dy + c[1], dz + c[2]];
      };

      const cCurl = curlAt(0);
      const dCore = [
        Math.sin(a * dna.fx + dna.phase.core) * dna.swayX * 0.48 * v * dna.amp.core + cCurl[0] * 0.6,
        bounce * 0.62 + Math.cos(b * 1.15 + dna.phase.core) * dna.liftY * 0.36 * v + cCurl[1] * 0.6,
        -kick * 0.048 * vibe * zAmp + Math.sin(b + dna.phase.core) * 0.04 * v * zAmp,
      ];

      const dTL = evalLobe('tl', 1, -1, 1);
      const dTR = evalLobe('tr', 2, 1, 1);
      const dBL = evalLobe('bl', 3, -1, -1);
      const dBR = evalLobe('br', 4, 1, -1);

      const yaw = (dna.yawBias * v + Math.sin(a * 0.9 + dna.phase.core * 0.4) * dna.yawSwing * v + Math.sin(b * 0.7) * 0.08 * v) * zAmp;
      const pitch = (dna.pitchBias * v + Math.cos(a * 1.15) * dna.pitchSwing * v - kick * 0.095 * vibe) * zAmp;

      return { dCore, dTL, dTR, dBL, dBR, yaw, pitch };
    }

    // Generative, ever-evolving 3D Cirkular dance choreography for 'radio' mode
    function evaluateRadioChoreography(sec) {
      const zAmp = cfg.zdepth;
      const kick = Math.min(1.2, audio.kick);
      const bass = Math.min(1.2, audio.bass);
      const mid = Math.min(1.2, audio.mid);
      const high = Math.min(1.2, audio.high);
      const energy = Math.min(1.2, audio.energy);
      const drop = Math.min(1.0, audio.drop);
      const musicAlive = audio.playing && (energy > 0.02 || bass > 0.02 || mid > 0.02 || high > 0.02 || kick > 0.02);

      const vibe = musicAlive ? clamp01(energy * 0.95 + bass * 0.35 + mid * 0.28) : 0;
      const g = radioMotion.retractPhase;
      const sub = radioMotion.subPhase;
      const curl = radioMotion.curlPhase;
      const dl = radioMotion.danceLevel;
      const idleFloat = Math.sin(sec * 0.92 + radioMotion.seedOffset) * (0.008 + 0.014 * dl);

      // Smoothly crossfade between previous improvised DanceDNA & newly invented DanceDNA
      const mA = sampleDanceDNA(radioMotion.prevDNA, g, sub, curl, sec, vibe, bass, mid, high, kick, zAmp);
      const mB = sampleDanceDNA(radioMotion.currDNA, g, sub, curl, sec, vibe, bass, mid, high, kick, zAmp);
      const w = easeInOutCubic(clamp01(radioMotion.moveBlend));
      const compactBoost = getCompactBoost();
      const motionScale = musicAlive ? (1.0 + 0.14 * compactBoost) : 1.0;
      const mix3 = (a, b) => [
        lerp(a[0], b[0], w) * motionScale,
        lerp(a[1], b[1], w) * motionScale,
        lerp(a[2], b[2], w) * motionScale,
      ];

      const dCore = mix3(mA.dCore, mB.dCore);
      const dTL = mix3(mA.dTL, mB.dTL);
      const dTR = mix3(mA.dTR, mB.dTR);
      const dBL = mix3(mA.dBL, mB.dBL);
      const dBR = mix3(mA.dBR, mB.dBR);
      const yawAmt = (lerp(mA.yaw, mB.yaw, w) + Math.sin(sec * 0.39 + radioMotion.seedOffset) * 0.055 * dl * zAmp) * motionScale;
      const pitchAmt = (lerp(mA.pitch, mB.pitch, w) + Math.cos(sec * 0.47 + radioMotion.seedOffset) * 0.038 * dl * zAmp) * motionScale;

      const expandScale = radioMotion.spread;
      const sCore = springs.core;
      const sTL = springs.tl;
      const sTR = springs.tr;
      const sBL = springs.bl;
      const sBR = springs.br;

      const corePos = [
        dCore[0] + sCore.x,
        HERO.core[1] + idleFloat + dCore[1] + sCore.y,
        dCore[2] + sCore.z,
      ];
      const coreR = HERO.coreR * (1.0 + Math.sin(sec * 1.15) * 0.018 + bass * 0.085 * vibe + kick * 0.07 * vibe);
      const saddleW = HERO.saddleW * (0.96 + expandScale * 0.06 + bass * 0.08 * vibe);

      const topSpread = expandScale * (1.0 + mid * 0.038 + high * 0.026);
      const botSpread = expandScale * (1.0 + bass * 0.044 + kick * 0.032);

      const tl = [
        HERO.tl[0] * topSpread + dTL[0] + sTL.x,
        HERO.tl[1] * topSpread + idleFloat + dTL[1] + sTL.y,
        dTL[2] + sTL.z,
      ];
      const tr = [
        HERO.tr[0] * topSpread + dTR[0] + sTR.x,
        HERO.tr[1] * topSpread + idleFloat + dTR[1] + sTR.y,
        dTR[2] + sTR.z,
      ];
      const bl = [
        HERO.bl[0] * botSpread + dBL[0] + sBL.x,
        HERO.bl[1] * botSpread + idleFloat + dBL[1] + sBL.y,
        dBL[2] + sBL.z,
      ];
      const br = [
        HERO.br[0] * botSpread + dBR[0] + sBR.x,
        HERO.br[1] * botSpread + idleFloat + dBR[1] + sBR.y,
        dBR[2] + sBR.z,
      ];

      const topR = HERO.topR * (1.0 + high * 0.055 * vibe + mid * 0.045 * vibe + kick * 0.045 * vibe);
      const botR = HERO.botR * (1.0 + bass * 0.070 * vibe + kick * 0.055 * vibe);
      const bridgeTop = HERO.bridgeTop * (1.02 + bass * 0.08 * vibe);
      const bridgeBot = HERO.bridgeBot * (1.02 + bass * 0.08 * vibe);

      const rackFocusSharpness = clamp01(kick * 0.32 + high * 0.16 + pull.strength * 0.14);
      const rackBlurFactor = 1.0 - rackFocusSharpness;
      const globalBlur = clamp01(
        lerp(cfg.blur, cfg.blur * (0.58 + 0.58 * rackBlurFactor), cfg.rack)
          - state.dynamicBlurShift
          - compactBoost * 0.08
      );

      state.dynamicBloomBoost = energy * 0.22 + kick * 0.18 + drop * 0.14 + pull.strength * 0.10 + compactBoost * 0.10;
      state.dynamicChromaBoost = high * 0.16 + kick * 0.10;

      const dragTiltYaw = (pull.tip[0] - pull.origin[0]) * pull.strength * 0.24;
      const dragTiltPitch = -(pull.tip[1] - pull.origin[1]) * pull.strength * 0.20;

      return {
        corePos, coreR, saddleW, tl, tr, bl, br,
        topR, botR, bridgeTop, bridgeBot,
        rigYaw: yawAmt + dragTiltYaw,
        rigPitch: pitchAmt + dragTiltPitch,
        globalBlur,
      };
    }

    function stepPhysics(dt) {
      state.dynamicBlurShift *= Math.exp(-dt * 4.0);

      const kick = Math.min(1.2, audio.kick);
      const bass = Math.min(1.2, audio.bass);
      const mid = Math.min(1.2, audio.mid);
      const high = Math.min(1.2, audio.high);
      const energy = Math.min(1.2, audio.energy);
      const drop = Math.min(1.0, audio.drop);
      const musicAlive = audio.playing && (energy > 0.02 || bass > 0.025 || mid > 0.025 || high > 0.025 || kick > 0.025);

      // Smoothly ramp choreography up when music is alive, and calm cleanly to stillness when paused/silent
      const dlTarget = musicAlive ? 1.0 : 0.0;
      const dlTau = musicAlive ? 0.22 : 0.36;
      radioMotion.danceLevel += (dlTarget - radioMotion.danceLevel) * (1 - Math.exp(-dt / dlTau));

      // 1) Incommensurate groove & organic curl clocks — advance only while music is alive
      const grooveSpeed = musicAlive ? (1.20 + energy * 1.65 + bass * 0.65) : (0.18 * radioMotion.danceLevel);
      radioMotion.retractPhase += dt * grooveSpeed;
      radioMotion.subPhase += dt * grooveSpeed * 0.6180339;
      radioMotion.curlPhase += dt * (musicAlive ? (0.48 + energy * 0.85) : (0.12 * radioMotion.danceLevel));

      // Continuously invent a brand-new DanceDNA genome every musical phrase (only while music is alive)
      if (radioMotion.moveBlend < 1.0) {
        radioMotion.moveBlend = Math.min(1.0, radioMotion.moveBlend + dt / 1.45);
      }
      if (musicAlive) {
        radioMotion.moveTimer -= dt * (0.85 + energy * 0.65);
        const bigDropSwitch = drop > 0.60 && kick > 0.62 && radioMotion.moveTimer < 2.2 && radioMotion.moveBlend >= 0.98;
        if ((radioMotion.moveTimer <= 0 || bigDropSwitch) && radioMotion.moveBlend >= 0.98) {
          radioMotion.prevDNA = radioMotion.currDNA;
          radioMotion.currDNA = inventDanceDNA(radioMotion.currDNA.symmetry, { bass, mid, high, energy });
          radioMotion.moveBlend = 0.0;
          radioMotion.moveTimer = 3.6 + Math.random() * 3.4;
        }
      }

      // Playful call-and-response lobe accents on crisp beats/highs (single lobe or opposing diagonal pair)
      radioMotion.kickCooldown = Math.max(0, radioMotion.kickCooldown - dt);
      radioMotion.highCooldown = Math.max(0, radioMotion.highCooldown - dt);
      if (musicAlive && !pull.active) {
        if (radioMotion.kickCooldown <= 0 && kick > 0.40 && (kick - radioMotion.prevKick) > 0.075) {
          radioMotion.kickCooldown = 0.28 + Math.random() * 0.14;
          const k = pickRand(OUTER_KEYS);
          const sp = springs[k];
          if (sp) {
            const ang = Math.random() * Math.PI * 2;
            sp.vx += Math.cos(ang) * 0.24 * kick;
            sp.vy += (k.startsWith('t') ? 0.34 : -0.28) * kick;
            sp.vz += Math.sin(ang) * 0.34 * kick;
          }
          // Occasionally pass a playful counter-accent to the opposite diagonal lobe
          if (kick > 0.64 && Math.random() < 0.45) {
            const opp = { tl: 'br', tr: 'bl', bl: 'tr', br: 'tl' }[k];
            const sp2 = springs[opp];
            if (sp2) {
              sp2.vy += (opp.startsWith('t') ? 0.26 : -0.24) * kick;
              sp2.vz -= 0.26 * kick;
            }
          }
        }
        if (radioMotion.highCooldown <= 0 && high > 0.44 && (high - radioMotion.prevHigh) > 0.085) {
          radioMotion.highCooldown = 0.34 + Math.random() * 0.18;
          const k = pickRand(OUTER_KEYS);
          const sp = springs[k];
          if (sp) {
            sp.vx += (k.endsWith('l') ? -0.28 : 0.28) * high;
            sp.vy += (Math.random() - 0.3) * 0.32 * high;
          }
        }
      }
      radioMotion.prevKick = kick;
      radioMotion.prevHigh = high;

      // Subtle buoyant spread spring (stays sleek 0.94..1.10)
      let targetSpread = 0.98;
      if (musicAlive) {
        targetSpread = 0.96 + energy * 0.065 + bass * 0.04 + kick * 0.05 + drop * 0.03;
        targetSpread = Math.max(0.92, Math.min(1.12, targetSpread));
      } else {
        targetSpread = 0.98 + Math.sin(state.elapsed * 0.9) * 0.02;
      }
      const spreadAcc = (targetSpread - radioMotion.spread) * 32.0 - radioMotion.spreadVel * 7.2;
      radioMotion.spreadVel += spreadAcc * dt;
      radioMotion.spread += radioMotion.spreadVel * dt;

      // 2) Keep all symbiote cross-webs & shooting satellites permanently disabled
      radioMotion.crossWebs[0] = 0;
      radioMotion.crossWebs[1] = 0;
      radioMotion.crossWebs[2] = 0;
      radioMotion.crossWebs[3] = 0;
      for (let i = 0; i < MAX_SATELLITES; i++) {
        satellites[i].active = false;
        satellites[i].curRadius = 0;
        satellites[i].curWeb = 0;
      }

      // 3) Free 3D orbit spin inertia coasting (when user flicks to spin)
      if (dragMode !== 'orbit' && dragMode !== 'pinch') {
        state.targetYaw += state.yawVel * dt;
        state.targetPitch = Math.max(-1.25, Math.min(1.25, state.targetPitch + state.pitchVel * dt));
        const spinDecay = Math.exp(-dt * 2.8);
        state.yawVel *= spinDecay;
        state.pitchVel *= spinDecay;
        if (Math.abs(state.yawVel) < 0.002) state.yawVel = 0;
        if (Math.abs(state.pitchVel) < 0.002) state.pitchVel = 0;
      }

      // 4) Silky, buoyant gel spring-damper on all 5 nodes (easy to pull, juicy bounce back!)
      const stiffness = pull.active ? 72.0 : 58.0;
      const damping = pull.active ? 8.2 : 5.8;

      for (const key of NODE_KEYS) {
        const s = springs[key];
        let tx = 0, ty = 0, tz = 0;
        if (pull.active && pull.weights[key] > 0) {
          const w = pull.weights[key];
          tx = (pull.targetTip[0] - pull.origin[0]) * w;
          ty = (pull.targetTip[1] - pull.origin[1]) * w;
          tz = (pull.targetTip[2] - pull.origin[2]) * w;
        }
        const ax = (tx - s.x) * stiffness - s.vx * damping;
        const ay = (ty - s.y) * stiffness - s.vy * damping;
        const az = (tz - s.z) * stiffness - s.vz * damping;
        s.vx += ax * dt;
        s.vy += ay * dt;
        s.vz += az * dt;
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.z += s.vz * dt;
      }

      // Smooth lush gel stretch following the grabbed point
      const targetStr = pull.active ? 1.0 : 0.0;
      pull.strength += (targetStr - pull.strength) * (1 - Math.exp(-dt * (pull.active ? 16 : 11)));
      if (pull.active) {
        pull.tip[0] += (pull.targetTip[0] - pull.tip[0]) * (1 - Math.exp(-dt * 22));
        pull.tip[1] += (pull.targetTip[1] - pull.tip[1]) * (1 - Math.exp(-dt * 22));
        pull.tip[2] += (pull.targetTip[2] - pull.tip[2]) * (1 - Math.exp(-dt * 22));
      } else {
        pull.tip[0] += (pull.origin[0] - pull.tip[0]) * (1 - Math.exp(-dt * 12));
        pull.tip[1] += (pull.origin[1] - pull.tip[1]) * (1 - Math.exp(-dt * 12));
        pull.tip[2] += (pull.origin[2] - pull.tip[2]) * (1 - Math.exp(-dt * 12));
      }
    }

    function bindTexture(unit, tex) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
    }

    function runGaussianPair(srcTex, fboA, fboB, spread, extraPasses = 1) {
      gl.useProgram(progGauss);
      gl.uniform1i(uGauss.uTex, 0);
      gl.uniform2f(uGauss.uTexelSize, 1 / fboA.w, 1 / fboA.h);
      gl.uniform1f(uGauss.uSpread, spread);

      let inputTex = srcTex;
      for (let p = 0; p < extraPasses; p++) {
        gl.bindFramebuffer(gl.FRAMEBUFFER, fboA.fbo);
        gl.viewport(0, 0, fboA.w, fboA.h);
        bindTexture(0, inputTex);
        gl.uniform2f(uGauss.uDir, 1, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        gl.bindFramebuffer(gl.FRAMEBUFFER, fboB.fbo);
        gl.viewport(0, 0, fboB.w, fboB.h);
        bindTexture(0, fboA.tex);
        gl.uniform2f(uGauss.uDir, 0, 1);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        inputTex = fboB.tex;
      }
    }

    const extraBallBuf = new Float32Array(MAX_SATELLITES * 4);
    const extraAnchorBuf = new Float32Array(MAX_SATELLITES * 4);
    const crossWebBuf = new Float32Array(4);

    function renderFrame(nowSec, dt) {
      if (state.contextLost || gl.isContextLost()) return;
      resize();
      if (!fboScene) return;

      if (mode === 'radio') {
        stepPhysics(dt);
      }

      const c = mode === 'radio'
        ? evaluateRadioChoreography(state.elapsed)
        : evaluateLoaderChoreography(state.phase);

      lastRig = {
        corePos: c.corePos,
        tl: c.tl,
        tr: c.tr,
        bl: c.bl,
        br: c.br,
        rigYaw: c.rigYaw,
        rigPitch: c.rigPitch,
      };

      // Smooth camera orbit & zoom inertia
      const camLerp = 1 - Math.exp(-dt * 9.5);
      state.camYaw += (state.targetYaw - state.camYaw) * camLerp;
      state.camPitch += (state.targetPitch - state.camPitch) * camLerp;
      state.zoom += (state.targetZoom - state.zoom) * camLerp;

      // Pack active satellite metaballs, liquid webs & cross-lobe webs (radio mode only)
      let extraCount = 0;
      let maxR = 1.08;
      if (mode === 'radio') {
        for (let i = 0; i < MAX_SATELLITES; i++) {
          const sat = satellites[i];
          if (sat.active && sat.curRadius > 0.003) {
            const o = extraCount * 4;
            extraBallBuf[o + 0] = sat.curPos[0];
            extraBallBuf[o + 1] = sat.curPos[1];
            extraBallBuf[o + 2] = sat.curPos[2];
            extraBallBuf[o + 3] = sat.curRadius;
            extraAnchorBuf[o + 0] = sat.curAnchor[0];
            extraAnchorBuf[o + 1] = sat.curAnchor[1];
            extraAnchorBuf[o + 2] = sat.curAnchor[2];
            extraAnchorBuf[o + 3] = sat.curWeb;
            const sd = Math.hypot(sat.curPos[0], sat.curPos[1], sat.curPos[2]) + sat.curRadius + 0.24;
            if (sd > maxR) maxR = sd;
            extraCount++;
          }
        }
        crossWebBuf[0] = radioMotion.crossWebs[0];
        crossWebBuf[1] = radioMotion.crossWebs[1];
        crossWebBuf[2] = radioMotion.crossWebs[2];
        crossWebBuf[3] = radioMotion.crossWebs[3];
      } else {
        crossWebBuf[0] = crossWebBuf[1] = crossWebBuf[2] = crossWebBuf[3] = 0;
      }

      // Compute tight conservative bounding sphere radius around all 5 nodes + pull tip + satellites
      const pts = [c.corePos, c.tl, c.tr, c.bl, c.br];
      for (let i = 0; i < pts.length; i++) {
        const p = pts[i];
        const dist = Math.hypot(p[0], p[1], p[2]) + 0.36;
        if (dist > maxR) maxR = dist;
      }
      if (pull.strength > 0.002) {
        const pd = Math.hypot(pull.tip[0], pull.tip[1], pull.tip[2]) + 0.34;
        if (pd > maxR) maxR = pd;
      }

      gl.bindVertexArray(vao);

      // PASS 1: 3D Raymarched SDF -> fboScene
      gl.bindFramebuffer(gl.FRAMEBUFFER, fboScene.fbo);
      gl.viewport(0, 0, fboScene.w, fboScene.h);
      gl.useProgram(progScene);
      gl.uniform2f(uScene.uRes, fboScene.w, fboScene.h);
      gl.uniform2f(uScene.uViewOffset, 0.0, 0.0);
      gl.uniform1f(uScene.uTime, nowSec);
      gl.uniform1f(uScene.uCamDist, getCamDist());
      gl.uniform1f(uScene.uBoundRadius, maxR);
      gl.uniform3fv(uScene.uBgColor, cfg.bgColor);
      gl.uniform3fv(uScene.uCorePos, c.corePos);
      gl.uniform1f(uScene.uCoreRadius, c.coreR);
      gl.uniform1f(uScene.uSaddleWidth, c.saddleW);
      gl.uniform3fv(uScene.uNodeTL, c.tl);
      gl.uniform3fv(uScene.uNodeTR, c.tr);
      gl.uniform3fv(uScene.uNodeBL, c.bl);
      gl.uniform3fv(uScene.uNodeBR, c.br);
      gl.uniform1f(uScene.uTopRadius, c.topR);
      gl.uniform1f(uScene.uBotRadius, c.botR);
      gl.uniform1f(uScene.uBridgeTop, c.bridgeTop);
      gl.uniform1f(uScene.uBridgeBot, c.bridgeBot);
      gl.uniform1f(uScene.uGoo, cfg.goo);
      gl.uniform1f(uScene.uRigYaw, c.rigYaw);
      gl.uniform1f(uScene.uRigPitch, c.rigPitch);
      gl.uniform2f(uScene.uCamOrbit, state.camYaw + state.hoverYaw, state.camPitch + state.hoverPitch);
      gl.uniform1f(uScene.uSss, cfg.sss);
      gl.uniform1f(uScene.uDof, cfg.dof);
      gl.uniform1f(uScene.uGlobalBlur, c.globalBlur);
      gl.uniform3fv(uScene.uPullOrigin, pull.origin);
      gl.uniform3fv(uScene.uPullTip, pull.tip);
      gl.uniform1f(uScene.uPullStrength, pull.strength);
      gl.uniform1i(uScene.uExtraCount, extraCount);
      gl.uniform4fv(uScene.uExtraBalls, extraBallBuf);
      gl.uniform4fv(uScene.uExtraAnchors, extraAnchorBuf);
      gl.uniform4fv(uScene.uCrossWebs, crossWebBuf);
      gl.drawArrays(gl.TRIANGLES, 0, 3);

      // PASS 2-4: Cascading 4-level Gaussian Pyramid (normalized to fboScene resolution)
      const minDim = Math.min(fboScene.w, fboScene.h);
      const resFactor = minDim < 520
        ? Math.max(0.62, minDim / 560)
        : 1.0;
      runGaussianPair(fboScene.tex, fboM1A, fboM1B, 1.15 * resFactor, 1);
      runGaussianPair(fboM1B.tex,   fboM2A, fboM2B, 1.25 * resFactor, 1);
      runGaussianPair(fboM2B.tex,   fboM3A, fboM3B, 1.35 * resFactor, 1);

      // PASS 5: Final Optical Pyramid Composite -> Screen
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(progComp);
      bindTexture(0, fboScene.tex);
      bindTexture(1, fboM1B.tex);
      bindTexture(2, fboM2B.tex);
      bindTexture(3, fboM3B.tex);
      gl.uniform1i(uComp.uMip0, 0);
      gl.uniform1i(uComp.uMip1, 1);
      gl.uniform1i(uComp.uMip2, 2);
      gl.uniform1i(uComp.uMip3, 3);
      gl.uniform1f(uComp.uBloomStrength, cfg.bloom + state.dynamicBloomBoost);
      gl.uniform1f(uComp.uChroma, cfg.chroma + state.dynamicChromaBoost);
      gl.uniform1f(uComp.uGrain, cfg.grain);
      gl.uniform1f(uComp.uTime, nowSec);
      gl.uniform3fv(uComp.uBgColor, cfg.bgColor);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    // =========================================================================
    // INTERACTIVE 3D TOUCH/POINTER PHYSICS (Radio Mode)
    // - Grab on shape: firmly bounded elastic stretch + gooey web + snap-back if over-pulled
    // - Drag around shape (or 2 fingers / right-drag): 360° 3D orbit rotation
    // - Tap on shape: shoots out an organic budding satellite ball & liquid web (zero ripples)
    // - Double-click / double-tap: smooth reset to front view
    // =========================================================================
    const activePointers = new Map();
    let dragMode = null; // 'stretch' | 'orbit' | 'pinch'
    let dragPointerId = null;
    let lastOrbitX = 0;
    let lastOrbitY = 0;
    let pullRefDepth = 3.05;
    let lastPinchDist = 0;
    let lastPinchMidX = 0;
    let lastPinchMidY = 0;
    let lastTapAt = 0;

    function computeStretchWeights(hitKey) {
      if (hitKey === 'core') {
        // Keep the sculpture firmly anchored in the center while stretching elastically out from the center
        return { core: 0.12, tl: 0.06, tr: 0.06, bl: 0.06, br: 0.06 };
      }
      // Keep core & opposite lobes anchored at center while the grabbed lobe stretches freely toward your pointer
      const w = { core: 0.05, tl: 0.02, tr: 0.02, bl: 0.02, br: 0.02 };
      w[hitKey] = 0.92;
      if (hitKey === 'tl') w.bl = 0.07;
      if (hitKey === 'bl') w.tl = 0.07;
      if (hitKey === 'tr') w.br = 0.07;
      if (hitKey === 'br') w.tr = 0.07;
      return w;
    }

    function softClampVec(vx, vy, vz, maxMag = 0.85) {
      const mag = Math.hypot(vx, vy, vz);
      if (mag < 1e-5) return [0, 0, 0];
      const clamped = Math.tanh(mag / maxMag) * maxMag;
      const scale = clamped / mag;
      return [vx * scale, vy * scale, vz * scale];
    }

    function getZoomBounds() {
      const narrow = cssW < 640 || (cssW / Math.max(1, cssH)) < 0.72;
      return narrow ? [0.74, 1.32] : [0.68, 1.48];
    }

    function resetView() {
      state.targetYaw = 0;
      state.targetPitch = 0;
      state.yawVel = 0;
      state.pitchVel = 0;
      state.targetZoom = cfg.zoom;
      radioMotion.spreadVel += 0.28;
      state.dynamicBlurShift = 0.06;
      triggerHaptic();
    }

    let lastPointerMoveTime = 0;
    let lastDragVelRig = [0, 0, 0];

    function onPointerDown(e) {
      if (!cfg.interactive) return;
      if (e.button === 2) e.preventDefault();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      try { canvas.setPointerCapture(e.pointerId); } catch {}

      if (cfg.onInteract) cfg.onInteract('down', e);

      // Two-finger touch: smooth 3D orbit + zoom
      if (activePointers.size === 2) {
        if (pull.active) endPull(false);
        const pts = Array.from(activePointers.values());
        dragMode = 'pinch';
        state.yawVel = 0;
        state.pitchVel = 0;
        lastPinchDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        lastPinchMidX = (pts[0].x + pts[1].x) * 0.5;
        lastPinchMidY = (pts[0].y + pts[1].y) * 0.5;
        return;
      }

      if (activePointers.size > 2) return;

      const now = performance.now();
      const hit = hitTestShape(e.clientX, e.clientY);

      // Double-tap / double-click resets 3D orientation to front view
      if (now - lastTapAt < 320 && (!hit || Math.abs(state.targetYaw) > 0.08 || Math.abs(state.targetPitch) > 0.08)) {
        lastTapAt = 0;
        resetView();
        return;
      }
      lastTapAt = now;

      const forceOrbit = e.button === 2 || e.shiftKey || e.altKey;
      dragPointerId = e.pointerId;
      lastPointerMoveTime = now;
      lastDragVelRig = [0, 0, 0];

      if (hit && !forceOrbit) {
        const isTouch = e.pointerType === 'touch' || cssW < 640;
        dragMode = 'stretch';
        pull.active = true;
        pull.isTouch = isTouch;
        // Generous, smooth elastic stretch anchored at center — NEVER snaps out of your hand!
        pull.maxStretch = isTouch ? 0.78 : 0.96;
        pull.dragGain = 1.08;
        pull.nodeKey = hit.key;
        pull.weights = computeStretchWeights(hit.key);
        pull.origin = [...hit.pt];
        pull.tip = [...hit.pt];
        pull.targetTip = [...hit.pt];
        pull.startClientX = e.clientX;
        pull.startClientY = e.clientY;
        pull.lastMoveX = e.clientX;
        pull.lastMoveY = e.clientY;
        pull.dragDist = 0;
        pullRefDepth = hit.proj.depth;

        // Soft buoyant squish on touch
        const sp = springs[hit.key];
        if (sp) sp.vz -= 0.35;
        state.dynamicBlurShift = 0.05;
        canvas.style.cursor = 'grabbing';
        triggerHaptic();
      } else {
        dragMode = 'orbit';
        state.yawVel = 0;
        state.pitchVel = 0;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        canvas.style.cursor = 'grabbing';
      }
    }

    function onPointerMove(e) {
      if (!cfg.interactive) return;
      if (activePointers.has(e.pointerId)) {
        activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      }

      // Two-finger pinch zoom + 3D orbit
      if (dragMode === 'pinch' && activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const midX = (pts[0].x + pts[1].x) * 0.5;
        const midY = (pts[0].y + pts[1].y) * 0.5;
        if (lastPinchDist > 10) {
          const [minZ, maxZ] = getZoomBounds();
          const scaleRatio = dist / lastPinchDist;
          state.targetZoom = Math.max(minZ, Math.min(maxZ, state.targetZoom * scaleRatio));
        }
        state.targetYaw += (midX - lastPinchMidX) * 0.0095;
        state.targetPitch = Math.max(-1.25, Math.min(1.25, state.targetPitch + (midY - lastPinchMidY) * 0.0095));
        lastPinchDist = dist;
        lastPinchMidX = midX;
        lastPinchMidY = midY;
        return;
      }

      if (dragMode === 'stretch' && e.pointerId === dragPointerId && pull.active) {
        const now = performance.now();
        const stepDt = Math.max(0.008, (now - lastPointerMoveTime) / 1000);
        const stepDx = e.clientX - pull.lastMoveX;
        const stepDy = e.clientY - pull.lastMoveY;
        lastPointerMoveTime = now;

        const dxTotal = e.clientX - pull.startClientX;
        const dyTotal = e.clientY - pull.startClientY;
        pull.lastMoveX = e.clientX;
        pull.lastMoveY = e.clientY;
        pull.dragDist = Math.hypot(dxTotal, dyTotal);

        const stepRig = clientDeltaToRigVec(stepDx, stepDy, pullRefDepth);
        lastDragVelRig = [
          Math.max(-4.5, Math.min(4.5, stepRig[0] / stepDt)),
          Math.max(-4.5, Math.min(4.5, stepRig[1] / stepDt)),
          Math.max(-2.5, Math.min(2.5, stepRig[2] / stepDt)),
        ];

        const rigDelta = clientDeltaToRigVec(dxTotal, dyTotal, pullRefDepth);
        const clamped = softClampVec(
          rigDelta[0] * pull.dragGain,
          rigDelta[1] * pull.dragGain,
          rigDelta[2] * pull.dragGain,
          pull.maxStretch
        );

        // Generous viewport-safe cushion so you can drag & swirl freely across the whole frame
        const camDist = getCamDist();
        const aspect = cssW / Math.max(1, cssH);
        const halfVisX = camDist * (0.5 * 1.18 / 1.65) * Math.max(1.0, aspect);
        const halfVisY = camDist * (0.5 * 1.18 / 1.65) * Math.max(1.0, 1 / Math.max(0.35, aspect));
        const tx = Math.max(-halfVisX * 0.94, Math.min(halfVisX * 0.94, pull.origin[0] + clamped[0]));
        const ty = Math.max(-halfVisY * 0.92, Math.min(halfVisY * 0.92, pull.origin[1] + clamped[1]));
        const tz = Math.max(-0.80, Math.min(0.80, pull.origin[2] + clamped[2]));
        pull.targetTip = [tx, ty, tz];
        return;
      }

      if (dragMode === 'orbit' && e.pointerId === dragPointerId) {
        const now = performance.now();
        const stepDt = Math.max(0.008, (now - lastPointerMoveTime) / 1000);
        lastPointerMoveTime = now;
        const dx = e.clientX - lastOrbitX;
        const dy = e.clientY - lastOrbitY;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        const orbitGain = 0.0105 * Math.max(1.0, 300 / Math.max(80, Math.min(cssW, cssH)));
        const dYaw = dx * orbitGain;
        const dPitch = dy * orbitGain;
        state.targetYaw += dYaw;
        state.targetPitch = Math.max(-1.25, Math.min(1.25, state.targetPitch + dPitch));
        // Store flick velocity for silky free-spinning inertia on release
        state.yawVel = Math.max(-6.0, Math.min(6.0, dYaw / stepDt));
        state.pitchVel = Math.max(-4.5, Math.min(4.5, dPitch / stepDt));
        return;
      }

      // Passive hover feedback on mouse: subtle 3D parallax follow
      if (e.pointerType === 'mouse' && activePointers.size === 0) {
        const rect = canvas.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        state.hoverYaw += (nx * 0.16 - state.hoverYaw) * 0.12;
        state.hoverPitch += (ny * 0.12 - state.hoverPitch) * 0.12;

        const hit = hitTestShape(e.clientX, e.clientY);
        canvas.style.cursor = hit ? 'grab' : 'move';
      }
    }

    function endPull(withFeedback = true) {
      if (!pull.active) return;
      const dx = pull.tip[0] - pull.origin[0];
      const dy = pull.tip[1] - pull.origin[1];
      const dz = pull.tip[2] - pull.origin[2];
      const stretchMag = Math.hypot(dx, dy, dz);

      if (withFeedback) {
        if (stretchMag < 0.045 && pull.dragDist < 14) {
          // Playful tap bounce/wobble on the tapped lobe (zero evil tentacles!)
          const sp = springs[pull.nodeKey];
          if (sp) {
            sp.vy += 0.95;
            sp.vz += 0.75;
          }
          radioMotion.spreadVel += 0.42;
          state.dynamicBlurShift = 0.07;
          triggerHaptic();
        } else {
          // Transfer release throw momentum into the elastic gel springs for a juicy playful boing!
          for (const key of NODE_KEYS) {
            const w = pull.weights[key] || 0;
            if (w > 0) {
              springs[key].vx += lastDragVelRig[0] * w * 0.28;
              springs[key].vy += lastDragVelRig[1] * w * 0.28;
              springs[key].vz += lastDragVelRig[2] * w * 0.22;
            }
          }
          state.dynamicBlurShift = Math.min(0.08, 0.03 + stretchMag * 0.08);
          triggerHaptic();
        }
      }
      pull.active = false;
    }

    function onPointerUp(e) {
      activePointers.delete(e.pointerId);
      if (e.pointerId === dragPointerId) {
        if (dragMode === 'stretch') endPull(true, false);
        dragMode = null;
        dragPointerId = null;
        canvas.style.cursor = 'grab';
      }
      if (activePointers.size < 2 && dragMode === 'pinch') {
        dragMode = null;
      }
    }

    function onPointerLeave() {
      state.hoverYaw = 0;
      state.hoverPitch = 0;
    }

    function onWheel(e) {
      if (!cfg.interactive) return;
      e.preventDefault();
      const [minZ, maxZ] = getZoomBounds();
      const factor = Math.exp(-e.deltaY * 0.0012);
      state.targetZoom = Math.max(minZ, Math.min(maxZ, state.targetZoom * factor));
    }

    function onContextMenu(e) {
      if (cfg.interactive) e.preventDefault();
    }

    if (cfg.interactive) {
      canvas.style.touchAction = 'none';
      canvas.style.cursor = 'grab';
      canvas.addEventListener('pointerdown', onPointerDown);
      canvas.addEventListener('pointermove', onPointerMove);
      canvas.addEventListener('pointerup', onPointerUp);
      canvas.addEventListener('pointercancel', onPointerUp);
      canvas.addEventListener('pointerleave', onPointerLeave);
      canvas.addEventListener('wheel', onWheel, { passive: false });
      canvas.addEventListener('contextmenu', onContextMenu);
    }

    const onWindowResize = () => resize();
    window.addEventListener('resize', onWindowResize);
    const resizeObs = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => resize()) : null;
    resizeObs?.observe(canvas);

    let warmupFrames = 0;

    // Main loop — skips advancing clock during initial GPU pipeline warmup so animation begins silky-smooth
    function tick(now) {
      if (!state.running || state.destroyed || document.hidden) {
        state.rafId = 0;
        return;
      }
      if (warmupFrames > 0) {
        warmupFrames--;
        state.lastNow = now;
        renderFrame(now * 0.001, 1 / 60);
        state.rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = state.lastNow ? Math.min(0.033, Math.max(0.001, (now - state.lastNow) / 1000)) : 1 / 60;
      state.lastNow = now;
      state.elapsed += dt;

      if (mode === 'loader') {
        const prevPhase = state.phase;
        state.phase = (state.phase + dt / cfg.speed) % 1;
        if (cfg.onPhase) cfg.onPhase(state.phase, cfg.speed);
        if (state.phase < prevPhase) {
          state.cycleCount++;
          if (cfg.onCycleComplete) cfg.onCycleComplete(state.cycleCount);
        }
      }

      renderFrame(now * 0.001, dt);
      state.rafId = requestAnimationFrame(tick);
    }

    function onVisibilityChange() {
      if (state.destroyed) return;
      if (document.hidden) {
        if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
      } else if (state.running && !state.rafId) {
        state.lastNow = 0;
        state.rafId = requestAnimationFrame(tick);
      }
    }
    document.addEventListener('visibilitychange', onVisibilityChange);

    const api = {
      start() {
        if (state.running || state.destroyed) return;
        state.running = true;
        state.lastNow = 0;
        warmupFrames = 2;
        resize();
        if (!document.hidden) {
          renderFrame(performance.now() * 0.001, 1 / 60);
          state.rafId = requestAnimationFrame(tick);
        }
      },
      stop() {
        state.running = false;
        if (state.rafId) {
          cancelAnimationFrame(state.rafId);
          state.rafId = 0;
        }
      },
      setPhase(p) {
        state.phase = ((p % 1) + 1) % 1;
        renderFrame(performance.now() * 0.001, 1 / 60);
      },
      setZoom(z) {
        if (!Number.isFinite(z) || z <= 0) return;
        cfg.zoom = z;
        state.zoom = z;
        state.targetZoom = z;
      },
      setAudioFeatures(f) {
        if (!f) return;
        audio.bass = f.bass || 0;
        audio.mid = f.mid || 0;
        audio.high = f.high || 0;
        audio.energy = f.energy || 0;
        audio.kick = f.kick || 0;
        audio.drop = f.drop || 0;
        if (typeof f.beatCount === 'number') audio.beatCount = f.beatCount;
        audio.playing = Boolean(f.playing);
      },
      shootBud(nodeKey, opts) {
        if (mode === 'radio') spawnSatellite(nodeKey, opts);
      },
      pulseRipple() {},
      resetView,
      resize,
      getState: () => state,
      destroy() {
        api.stop();
        state.destroyed = true;
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', onWindowResize);
        canvas.removeEventListener('webglcontextlost', onContextLost, false);
        canvas.removeEventListener('webglcontextrestored', onContextRestored, false);
        resizeObs?.disconnect();
        if (cfg.interactive) {
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          canvas.removeEventListener('pointerleave', onPointerLeave);
          canvas.removeEventListener('wheel', onWheel);
          canvas.removeEventListener('contextmenu', onContextMenu);
        }
        if (!gl.isContextLost()) {
          [fboScene, fboM1A, fboM1B, fboM2A, fboM2B, fboM3A, fboM3B].forEach(destroyFBO);
          gl.deleteProgram(progScene);
          gl.deleteProgram(progGauss);
          gl.deleteProgram(progComp);
          gl.deleteVertexArray(vao);
          // Immediately return this WebGL2 context slot to the browser (prevents Safari 8-context eviction!)
          try { gl.getExtension('WEBGL_lose_context')?.loseContext(); } catch {}
        }
      },
    };

    if (options.autoStart !== false) api.start();
    return api;
  }

  // Graceful 2D blurred metaball fallback if WebGL2 is unavailable
  function createFallback2D(canvas, cfg, mode) {
    const ctx = canvas.getContext('2d');
    let running = false;
    let rafId = 0;
    let t = 0;
    let lastNow = 0;
    let cycleCount = 0;
    let phase = cfg.startPhase || 0;
    const bgHex = cfg.bgColor[0] > 0 ? '#050604' : '#000000';

    function draw(now) {
      if (!running) return;
      const dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 1 / 60;
      lastNow = now;
      t += dt;
      if (mode === 'loader') {
        const prev = phase;
        phase = (phase + dt / cfg.speed) % 1;
        if (cfg.onPhase) cfg.onPhase(phase, cfg.speed);
        if (phase < prev) {
          cycleCount++;
          if (cfg.onCycleComplete) cfg.onCycleComplete(cycleCount);
        }
      }
      const rect = canvas.getBoundingClientRect();
      const w = Math.max(4, rect.width || 300);
      const h = Math.max(4, rect.height || 300);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.fillStyle = bgHex;
        ctx.fillRect(0, 0, w, h);
        const s = Math.min(w, h) * 0.24 * (cfg.zoom || 1);
        const cx = w * 0.5;
        const cy = h * 0.5;
        const breathe = 1 + Math.sin(t * 2.1) * 0.05;
        ctx.save();
        ctx.filter = `blur(${Math.round(s * 0.14)}px)`;
        ctx.fillStyle = '#ACFF07';
        const orbs = [
          [0, 0.18, 0.22],
          [-0.55, -0.23, 0.20],
          [0.55, -0.23, 0.20],
          [-0.56, 0.22, 0.18],
          [0.56, 0.22, 0.18],
        ];
        for (const [ox, oy, r] of orbs) {
          ctx.beginPath();
          ctx.arc(cx + ox * s * breathe, cy + oy * s * breathe, r * s, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
      rafId = requestAnimationFrame(draw);
    }

    const api = {
      start() {
        if (running) return;
        running = true;
        lastNow = performance.now();
        rafId = requestAnimationFrame(draw);
      },
      stop() {
        running = false;
        if (rafId) cancelAnimationFrame(rafId);
      },
      setPhase(p) { phase = ((p % 1) + 1) % 1; },
      setZoom(z) { if (Number.isFinite(z) && z > 0) cfg.zoom = z; },
      setAudioFeatures() {},
      shootBud() {},
      pulseRipple() {},
      resetView() {},
      resize() {},
      getState: () => ({ phase }),
      destroy() { api.stop(); },
    };
    if (cfg.autoStart !== false) api.start();
    return api;
  }

  window.Cirkular3DEngine = {
    create: createCirkular3D,
    PRESETS,
  };
})();
