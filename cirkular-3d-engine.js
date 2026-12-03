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
      blur: 0.58,
      rack: 0.62,
      dof: 1.20,
      bloom: 1.05,
      sss: 0.94,
      goo: 0.64,
      zdepth: 1.15,
      chroma: 0.55,
      grain: 0.28,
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

      // Bounded elastic gooey pull tendril when dragging the sculpture
      if (uPullStrength > 0.002) {
        float pullLen = length(uPullTip - uPullOrigin);
        float s = clamp(uPullStrength, 0.0, 1.0);
        float rootR = mix(0.064, 0.042, clamp(pullLen * 1.8, 0.0, 1.0)) * s;
        float midR  = mix(0.034, 0.016, clamp(pullLen * 2.1, 0.0, 1.0)) * s;
        float dPull = sdLiquidWeb(p, uPullOrigin, uPullTip, rootR, midR);
        float dTip = sdSphere(p, uPullTip, rootR * 1.12);
        d = smin(d, smin(dPull, dTip, 0.10), 0.16 + uGoo * 0.11);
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
      for (int i = 1; i <= 4; i++) {
        float h = 0.03 + 0.08 * float(i);
        float d = mapSDF(p + n * h);
        occ += (h - d) * sca;
        sca *= 0.65;
      }
      return clamp(1.0 - 2.2 * occ, 0.0, 1.0);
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
      for (int i = 0; i < 72; i++) {
        vec3 p = ro + rd * t;
        float d = mapSDF(p);
        if (d < 0.0014) {
          hit = true;
          break;
        }
        if (t > tMax) break;
        t += d * 0.84;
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

    if (!gl) {
      return createFallback2D(canvas, cfg, mode);
    }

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
    function resize() {
      const rect = canvas.getBoundingClientRect();
      cssW = Math.max(4, rect.width || canvas.clientWidth || window.innerWidth);
      cssH = Math.max(4, rect.height || canvas.clientHeight || window.innerHeight);
      const area = cssW * cssH;
      const autoCap = area > 900000 ? Math.min(cfg.maxDpr, 1.5) : cfg.maxDpr;
      const dpr = Math.min(window.devicePixelRatio || 1, autoCap);
      const w = Math.max(8, Math.floor(cssW * dpr));
      const h = Math.max(8, Math.floor(cssH * dpr));
      if (canvas.width === w && canvas.height === h && fboScene) return;
      canvas.width = w;
      canvas.height = h;

      [fboScene, fboM1A, fboM1B, fboM2A, fboM2B, fboM3A, fboM3B].forEach(destroyFBO);
      fboScene = createFBO(w, h);
      const w1 = Math.max(4, w >> 1), h1 = Math.max(4, h >> 1);
      const w2 = Math.max(4, w >> 2), h2 = Math.max(4, h >> 2);
      const w3 = Math.max(4, w >> 3), h3 = Math.max(4, h >> 3);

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

    // Macro organic growth/retraction spring & cross-lobe web envelopes
    const radioMotion = {
      spread: 1.0,
      spreadVel: 0,
      retractPhase: 0,
      prevKick: 0,
      prevHigh: 0,
      kickCooldown: 0,
      highCooldown: 0,
      budTimer: 0.25,
      lobeCursor: 0,
      crossWebs: [0, 0, 0, 0], // top(TL-TR), bot(BL-BR), left(TL-BL), right(TR-BR)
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
      return (3.05 * narrowPad) / Math.max(0.55, state.zoom);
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
        lerp(cfg.blur, cfg.blur * (0.10 + 1.22 * rackBlurFactor), cfg.rack)
      );

      state.dynamicBloomBoost = 0;
      state.dynamicChromaBoost = 0;

      return {
        corePos, coreR, saddleW, tl, tr, bl, br,
        topR, botR, bridgeTop, bridgeBot,
        rigYaw, rigPitch, globalBlur,
      };
    }

    // Blurred, music-reactive & tactile-spring Cirkular sculpture for 'radio' mode:
    // organically grows, retracts, shoots out extra satellite metaballs & liquid webs
    function evaluateRadioChoreography(sec) {
      const zAmp = cfg.zdepth;
      const kick = Math.min(1.35, audio.kick);
      const bass = Math.min(1.35, audio.bass);
      const mid = Math.min(1.35, audio.mid);
      const high = Math.min(1.35, audio.high);
      const energy = Math.min(1.35, audio.energy);
      const drop = Math.min(1.2, audio.drop);
      const musicAlive = audio.playing && (energy > 0.02 || bass > 0.02 || mid > 0.02 || high > 0.02 || kick > 0.02);

      // Gentle ambient breath when paused; dramatic organic expansion & retraction when music plays
      const idleBreath = Math.sin(sec * 1.1) * 0.022;
      const beatSway = Math.sin(audio.beatCount * Math.PI * 0.5 + sec * 0.68);
      const waveA = Math.sin(sec * 1.85 + audio.beatCount * 0.52) * (0.016 + mid * 0.068 + energy * 0.022);
      const waveB = Math.cos(sec * 1.48 - audio.beatCount * 0.44) * (0.014 + high * 0.056 + bass * 0.020);

      // Spring-driven macro spread: retracts tightly (~0.66) on quiet dips, blooms wide (~1.26) on beats/drops
      const expandScale = radioMotion.spread + idleBreath;
      // Conservation of liquid volume: core swells softly as outer lobes retract inward, plus pumps on bass/kick
      const retractMass = Math.max(0, 1.0 - expandScale) * 0.34;

      const yawAmt = (beatSway * (0.06 + 0.17 * Math.min(1, mid + kick * 0.8)) + Math.sin(sec * 0.58) * 0.095) * zAmp;
      const pitchAmt = (Math.cos(sec * 0.48) * 0.065 - kick * 0.095 + (expandScale - 1.0) * 0.14) * zAmp;
      const zWave = (0.065 + kick * 0.25 + mid * 0.17 + drop * 0.10) * zAmp;

      // Apply elastic 3D spring offsets from user grab/stretch & satellite launch recoil
      const sCore = springs.core;
      const sTL = springs.tl;
      const sTR = springs.tr;
      const sBL = springs.bl;
      const sBR = springs.br;

      const coreLift = Math.max(0, 1.0 - expandScale) * 0.12;
      const corePos = [
        sCore.x,
        HERO.core[1] + coreLift + Math.sin(sec * 1.15) * 0.016 + sCore.y,
        -kick * 0.075 * zAmp + sCore.z,
      ];
      const coreR = HERO.coreR * (1.0 + retractMass + idleBreath * 0.5 + kick * 0.15 + bass * 0.09);
      const saddleW = HERO.saddleW * (0.85 + expandScale * 0.20 + bass * 0.16 + pull.strength * 0.08);

      // Asymmetric lobe expansion & retraction so upper & lower pairs dance independently
      const topSpread = expandScale * (1.0 + mid * 0.065 + high * 0.045);
      const botSpread = expandScale * (1.0 + bass * 0.075 + kick * 0.055);

      const tl = [
        HERO.tl[0] * topSpread - waveB * 0.48 + sTL.x,
        HERO.tl[1] * topSpread + waveA + kick * 0.042 + sTL.y,
        zWave * (0.65 + 0.38 * beatSway) + waveA * 2.2 * zAmp + sTL.z,
      ];
      const tr = [
        HERO.tr[0] * topSpread + waveB * 0.48 + sTR.x,
        HERO.tr[1] * topSpread - waveA + kick * 0.042 + sTR.y,
        zWave * (0.65 - 0.38 * beatSway) - waveA * 2.2 * zAmp + sTR.z,
      ];
      const bl = [
        HERO.bl[0] * botSpread - waveA * 0.46 + sBL.x,
        HERO.bl[1] * botSpread - waveB - kick * 0.032 + sBL.y,
        -zWave * (0.60 - 0.38 * beatSway) - waveB * 2.0 * zAmp + sBL.z,
      ];
      const br = [
        HERO.br[0] * botSpread + waveA * 0.46 + sBR.x,
        HERO.br[1] * botSpread + waveB - kick * 0.032 + sBR.y,
        -zWave * (0.60 + 0.38 * beatSway) + waveB * 2.0 * zAmp + sBR.z,
      ];

      // Lobe radii swell on kicks/bass and slim slightly when retracted tightly
      const lobeRetractFactor = lerp(0.84, 1.0, clamp01((expandScale - 0.58) / 0.42));
      const topR = HERO.topR * lobeRetractFactor * (1.0 + kick * 0.12 + high * 0.075 + mid * 0.045);
      const botR = HERO.botR * lobeRetractFactor * (1.0 + bass * 0.12 + mid * 0.06 + kick * 0.06);

      // Viscous bridges stretch taut as lobes expand and thicken richly when retracting
      const stretchThin = lerp(1.26, 0.72, clamp01((expandScale - 0.68) / 0.58));
      const bridgePulse = stretchThin * (1.0 + bass * 0.14 + pull.strength * 0.16);
      const bridgeTop = HERO.bridgeTop * bridgePulse;
      const bridgeBot = HERO.bridgeBot * bridgePulse;

      // Update live satellite ball positions & liquid web strands attached to the moving lobes
      const nodeMap = { core: corePos, tl, tr, bl, br };
      let satEnergy = 0;
      for (let i = 0; i < MAX_SATELLITES; i++) {
        const sat = satellites[i];
        if (!sat.active) {
          sat.curRadius = 0;
          sat.curWeb = 0;
          continue;
        }
        const anchor = nodeMap[sat.parentKey] || corePos;
        const u = clamp01(sat.life / Math.max(0.1, sat.duration));

        // 0..0.24: elastic bud & shoot out | 0.24..0.68: float/orbit/pulse | 0.68..1.0: smooth retract
        let ext = 0;
        let radEnv = 0;
        if (u < 0.24) {
          const p = u / 0.24;
          ext = easeOutBack(p, 0.75);
          radEnv = smoothstep(0.0, 0.55, p);
        } else if (u < 0.68) {
          const p = (u - 0.24) / 0.44;
          ext = 1.0 + Math.sin(p * Math.PI) * 0.09 + kick * 0.12;
          radEnv = 1.0 + kick * 0.16 + high * 0.08;
        } else {
          const p = (u - 0.68) / 0.32;
          const r = 1.0 - easeInOutCubic(p);
          ext = r;
          radEnv = smoothstep(0.0, 0.45, r);
        }

        // Organic lateral orbital drift perpendicular to shoot direction
        const sway = Math.sin(sat.life * sat.swayFreq + sat.swayPhase) * sat.swayAmp * clamp01(ext);
        const swayZ = Math.cos(sat.life * sat.swayFreq * 0.82 + sat.swayPhase) * sat.swayAmp * 0.9 * clamp01(ext);
        const dist = sat.maxDist * Math.max(0, ext);

        // Tangential vector perpendicular to dir in XY
        const tx = -sat.dir[1];
        const ty = sat.dir[0];
        const tLen = Math.hypot(tx, ty) || 1;

        sat.curAnchor[0] = anchor[0];
        sat.curAnchor[1] = anchor[1];
        sat.curAnchor[2] = anchor[2];

        sat.curPos[0] = anchor[0] + sat.dir[0] * dist + (tx / tLen) * sway;
        sat.curPos[1] = anchor[1] + sat.dir[1] * dist + (ty / tLen) * sway;
        sat.curPos[2] = anchor[2] + sat.dir[2] * dist * zAmp + swayZ * zAmp;

        sat.curRadius = sat.baseRadius * radEnv * (0.88 + 0.18 * energy);
        // Viscous web thins gracefully as the satellite stretches farther out; can briefly kiss zero at peak burst
        const extNorm = clamp01(ext);
        let webScale = lerp(1.15, 0.46, extNorm) * smoothstep(0.05, 0.22, extNorm);
        if (sat.detachPeak && u > 0.34 && u < 0.56) {
          const detachBell = Math.sin(((u - 0.34) / 0.22) * Math.PI);
          webScale *= (1.0 - detachBell * 0.85);
        }
        sat.curWeb = sat.webBase * webScale * (0.9 + bass * 0.22);
        satEnergy += radEnv * 0.18;
      }

      // Keep unmistakably in the dreamy Cirkular blur while subtly breathing with musical motion
      const rackFocusSharpness = clamp01(kick * 0.58 + high * 0.22 + (musicAlive ? 0.10 : 0) + pull.strength * 0.22);
      const rackBlurFactor = 1.0 - rackFocusSharpness;
      const globalBlur = clamp01(
        lerp(cfg.blur, cfg.blur * (0.40 + 0.80 * rackBlurFactor), cfg.rack) - state.dynamicBlurShift
      );

      // Dynamic halo & chromatic shimmer on beats + blooming webs (no ripples)
      state.dynamicBloomBoost = high * 0.26 + kick * 0.28 + Math.min(0.32, satEnergy * 0.35) + pull.strength * 0.14;
      state.dynamicChromaBoost = high * 0.22 + kick * 0.16 + Math.min(0.22, satEnergy * 0.24);

      // Subtle tilt torque toward pulled lobe so stretching feels physical in 3D
      const stretchTorqueYaw = (pull.tip[0] - pull.origin[0]) * pull.strength * 0.22;
      const stretchTorquePitch = -(pull.tip[1] - pull.origin[1]) * pull.strength * 0.18;

      return {
        corePos, coreR, saddleW, tl, tr, bl, br,
        topR, botR, bridgeTop, bridgeBot,
        rigYaw: yawAmt + stretchTorqueYaw,
        rigPitch: pitchAmt + stretchTorquePitch,
        globalBlur,
      };
    }

    function stepPhysics(dt) {
      // Smoothly decay transient blur shift
      state.dynamicBlurShift *= Math.exp(-dt * 4.5);

      const kick = Math.min(1.35, audio.kick);
      const bass = Math.min(1.35, audio.bass);
      const mid = Math.min(1.35, audio.mid);
      const high = Math.min(1.35, audio.high);
      const energy = Math.min(1.35, audio.energy);
      const drop = Math.min(1.2, audio.drop);
      const musicAlive = audio.playing && (energy > 0.025 || bass > 0.03 || mid > 0.03 || high > 0.03 || kick > 0.03);

      // 1) Macro organic growth & retraction spring
      radioMotion.retractPhase += dt * (0.45 + energy * 0.85 + mid * 0.45);
      const phraseWave = Math.sin(radioMotion.retractPhase) * 0.11 + Math.sin(radioMotion.retractPhase * 0.47 + 1.3) * 0.07;

      let targetSpread = 0.98;
      if (musicAlive) {
        // Quiet sections retract tightly (~0.66-0.78); energetic drops & kicks bloom wide (~1.12-1.20)
        const energySpread = lerp(0.66, 1.09, clamp01(energy * 1.12 + bass * 0.32));
        targetSpread = energySpread + phraseWave * (0.50 + mid * 0.55) + kick * 0.16 + drop * 0.06;
        targetSpread = Math.max(0.58, Math.min(1.20, targetSpread));
      } else {
        targetSpread = 0.96 + Math.sin(state.elapsed * 0.85) * 0.03;
      }

      const spreadStiff = 46.0;
      const spreadDamp = 8.4;
      const spreadAcc = (targetSpread - radioMotion.spread) * spreadStiff - radioMotion.spreadVel * spreadDamp;
      radioMotion.spreadVel += spreadAcc * dt;
      radioMotion.spread += radioMotion.spreadVel * dt;

      // 2) Cross-lobe liquid webs (smoothly weave in & out with mids, bass, highs, and drops)
      const cw = radioMotion.crossWebs;
      const sway = Math.sin(audio.beatCount * Math.PI * 0.5 + state.elapsed * 0.9);
      const targetTopWeb = musicAlive ? clamp01((mid * 0.85 + high * 0.45 + drop * 0.35 - 0.16) * 1.35) * 0.026 : 0;
      const targetBotWeb = musicAlive ? clamp01((bass * 0.85 + kick * 0.55 + drop * 0.25 - 0.18) * 1.35) * 0.024 : 0;
      const targetLeftWeb = musicAlive ? clamp01((energy * 0.75 + mid * 0.55 + Math.max(0, sway) * 0.32 - 0.24) * 1.35) * 0.022 : 0;
      const targetRightWeb = musicAlive ? clamp01((energy * 0.75 + high * 0.55 + Math.max(0, -sway) * 0.32 - 0.24) * 1.35) * 0.022 : 0;
      const webLerp = 1 - Math.exp(-dt * 6.5);
      cw[0] += (targetTopWeb - cw[0]) * webLerp;
      cw[1] += (targetBotWeb - cw[1]) * webLerp;
      cw[2] += (targetLeftWeb - cw[2]) * webLerp;
      cw[3] += (targetRightWeb - cw[3]) * webLerp;

      // 3) Advance active satellite metaballs & spawn new ones from live music dynamics
      let activeCount = 0;
      for (let i = 0; i < MAX_SATELLITES; i++) {
        const sat = satellites[i];
        if (!sat.active) continue;
        // Retract faster if music was paused so sculpture settles cleanly
        const speedMult = audio.playing ? 1.0 : 1.85;
        sat.life += dt * speedMult;
        if (sat.life >= sat.duration) {
          sat.active = false;
          sat.curRadius = 0;
          sat.curWeb = 0;
        } else {
          activeCount++;
        }
      }

      radioMotion.kickCooldown = Math.max(0, radioMotion.kickCooldown - dt);
      radioMotion.highCooldown = Math.max(0, radioMotion.highCooldown - dt);
      radioMotion.budTimer -= dt;

      if (musicAlive) {
        // Bold satellite launch on kick/beat hits
        const kickRise = kick - radioMotion.prevKick;
        if (radioMotion.kickCooldown <= 0 && kick > 0.34 && (kickRise > 0.10 || kick > 0.68)) {
          radioMotion.kickCooldown = 0.24;
          const k1 = OUTER_KEYS[radioMotion.lobeCursor++ % OUTER_KEYS.length];
          spawnSatellite(k1, {
            maxDist: 0.30 + kick * 0.14,
            radius: 0.078 + kick * 0.030,
            webBase: 0.026 + bass * 0.009,
            duration: 1.15 + (1 - Math.min(1, energy)) * 0.55,
            detachPeak: kick > 0.78,
            impulse: 0.44 * kick,
          });
          // Heavy kick/drop launches an opposing second ball + web simultaneously!
          if (kick > 0.66 || drop > 0.52) {
            const oppMap = { tl: 'br', tr: 'bl', bl: 'tr', br: 'tl' };
            spawnSatellite(oppMap[k1], {
              maxDist: 0.28 + drop * 0.13,
              radius: 0.070 + bass * 0.026,
              webBase: 0.024 + mid * 0.008,
              duration: 1.05 + Math.random() * 0.45,
              detachPeak: drop > 0.65,
              impulse: 0.34 * kick,
            });
          }
          // Outward elastic bloom punch on the macro spread spring
          radioMotion.spreadVel += 0.52 * kick;
        }

        // Crisp fast peripheral droplet + fine web on hi-hat / snare / high-freq sparkle
        const highRise = high - radioMotion.prevHigh;
        if (radioMotion.highCooldown <= 0 && high > 0.38 && highRise > 0.08) {
          radioMotion.highCooldown = 0.28;
          const hk = OUTER_KEYS[radioMotion.lobeCursor++ % OUTER_KEYS.length];
          spawnSatellite(hk, {
            maxDist: 0.26 + high * 0.16,
            radius: 0.052 + high * 0.024,
            webBase: 0.017 + high * 0.006,
            duration: 0.78 + Math.random() * 0.38,
            detachPeak: high > 0.72,
            impulse: 0.24 * high,
          });
        }

        // Continuous organic budding on sustained swells (keeps drone, jazz, ambient & grooves richly alive!)
        const desiredActive = Math.min(
          MAX_SATELLITES,
          Math.max(1, Math.round(1.0 + energy * 3.0 + drop * 1.8 + mid * 1.2))
        );
        if (radioMotion.budTimer <= 0 && activeCount < desiredActive) {
          radioMotion.budTimer = lerp(0.95, 0.28, clamp01(energy * 0.85 + mid * 0.35));
          const key = Math.random() < 0.16 ? 'core' : OUTER_KEYS[radioMotion.lobeCursor++ % OUTER_KEYS.length];
          spawnSatellite(key, {
            maxDist: 0.25 + energy * 0.18 + Math.random() * 0.08,
            radius: 0.066 + bass * 0.028 + Math.random() * 0.016,
            webBase: 0.023 + mid * 0.009,
            duration: lerp(2.25, 1.15, clamp01(energy)),
            detachPeak: false,
            impulse: 0.20 + energy * 0.20,
          });
        }
      }
      radioMotion.prevKick = kick;
      radioMotion.prevHigh = high;

      // 4) Spring-damper integration on all 5 nodes (firm, responsive elastic gel recoil)
      const stiffness = 152.0;
      const damping = 10.2;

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

      // Smooth pull tendril tip & strength
      const targetStr = pull.active ? 1.0 : 0.0;
      pull.strength += (targetStr - pull.strength) * (1 - Math.exp(-dt * (pull.active ? 18 : 13)));
      if (pull.active) {
        pull.tip[0] += (pull.targetTip[0] - pull.tip[0]) * (1 - Math.exp(-dt * 24));
        pull.tip[1] += (pull.targetTip[1] - pull.tip[1]) * (1 - Math.exp(-dt * 24));
        pull.tip[2] += (pull.targetTip[2] - pull.tip[2]) * (1 - Math.exp(-dt * 24));
      } else {
        pull.tip[0] += (pull.origin[0] - pull.tip[0]) * (1 - Math.exp(-dt * 16));
        pull.tip[1] += (pull.origin[1] - pull.tip[1]) * (1 - Math.exp(-dt * 16));
        pull.tip[2] += (pull.origin[2] - pull.tip[2]) * (1 - Math.exp(-dt * 16));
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

      // PASS 2-4: Cascading 4-level Gaussian Pyramid (resolution-normalized across mobile, widget, & 4K)
      const minDim = Math.min(canvas.width, canvas.height);
      const passes = minDim >= 1500 ? 2 : 1;
      const resFactor = minDim >= 1500
        ? 1.28
        : minDim < 820
          ? Math.max(0.68, minDim / 860)
          : 1.0;
      runGaussianPair(fboScene.tex, fboM1A, fboM1B, 1.15 * resFactor, passes);
      runGaussianPair(fboM1B.tex,   fboM2A, fboM2B, 1.25 * resFactor, passes);
      runGaussianPair(fboM2B.tex,   fboM3A, fboM3B, 1.35 * resFactor, passes);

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
        return { core: 0.54, tl: 0.24, tr: 0.24, bl: 0.26, br: 0.26 };
      }
      const w = { core: 0.22, tl: 0.08, tr: 0.08, bl: 0.08, br: 0.08 };
      w[hitKey] = 0.56;
      if (hitKey === 'tl') w.bl = 0.18;
      if (hitKey === 'bl') w.tl = 0.18;
      if (hitKey === 'tr') w.br = 0.18;
      if (hitKey === 'br') w.tr = 0.18;
      return w;
    }

    function softClampVec(vx, vy, vz, maxMag = 0.30) {
      const mag = Math.hypot(vx, vy, vz);
      if (mag < 1e-5) return [0, 0, 0];
      const clamped = Math.tanh(mag / maxMag) * maxMag;
      const scale = clamped / mag;
      return [vx * scale, vy * scale, vz * scale];
    }

    function getZoomBounds() {
      const narrow = cssW < 640 || (cssW / Math.max(1, cssH)) < 0.72;
      return narrow ? [0.84, 1.16] : [0.76, 1.32];
    }

    function resetView() {
      state.targetYaw = 0;
      state.targetPitch = 0;
      state.targetZoom = cfg.zoom;
      radioMotion.spreadVel += 0.45;
      state.dynamicBlurShift = 0.07;
      triggerHaptic();
    }

    function onPointerDown(e) {
      if (!cfg.interactive) return;
      if (e.button === 2) e.preventDefault();
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
      try { canvas.setPointerCapture(e.pointerId); } catch {}

      if (cfg.onInteract) cfg.onInteract('down', e);

      // Two-finger touch: smooth 3D orbit + tightly bounded pinch zoom
      if (activePointers.size === 2) {
        if (pull.active) endPull(false);
        const pts = Array.from(activePointers.values());
        dragMode = 'pinch';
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

      if (hit && !forceOrbit) {
        const isTouch = e.pointerType === 'touch' || cssW < 640;
        dragMode = 'stretch';
        pull.active = true;
        pull.isTouch = isTouch;
        pull.maxStretch = isTouch ? 0.25 : 0.34;
        pull.dragGain = isTouch ? 0.62 : 0.78;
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

        // Tactile organic press response: subtle bloom shift + gentle spring squish (zero ripples!)
        const sp = springs[hit.key];
        if (sp) sp.vz -= 0.45;
        state.dynamicBlurShift = 0.06;
        canvas.style.cursor = 'grabbing';
        triggerHaptic();
      } else {
        dragMode = 'orbit';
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

      // Two-finger pinch zoom (strictly bounded) + 3D orbit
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
        state.targetYaw += (midX - lastPinchMidX) * 0.008;
        state.targetPitch = Math.max(-1.15, Math.min(1.15, state.targetPitch + (midY - lastPinchMidY) * 0.008));
        lastPinchDist = dist;
        lastPinchMidX = midX;
        lastPinchMidY = midY;
        return;
      }

      if (dragMode === 'stretch' && e.pointerId === dragPointerId && pull.active) {
        const dxTotal = e.clientX - pull.startClientX;
        const dyTotal = e.clientY - pull.startClientY;
        pull.lastMoveX = e.clientX;
        pull.lastMoveY = e.clientY;
        pull.dragDist = Math.hypot(dxTotal, dyTotal);

        const rigDelta = clientDeltaToRigVec(dxTotal, dyTotal, pullRefDepth);
        const rawMag = Math.hypot(rigDelta[0], rigDelta[1], rigDelta[2]);

        // Snap free cleanly if user over-pulls way past the elastic tension limit (prevents infinite mobile stretch!)
        const snapThreshold = pull.maxStretch * (pull.isTouch ? 2.05 : 2.55);
        if (rawMag > snapThreshold) {
          endPull(true, true);
          dragMode = null;
          dragPointerId = null;
          canvas.style.cursor = 'grab';
          return;
        }

        const clamped = softClampVec(
          rigDelta[0] * pull.dragGain,
          rigDelta[1] * pull.dragGain,
          rigDelta[2] * pull.dragGain,
          pull.maxStretch
        );

        // Viewport-safe clamp so stretched lobes never distort off the edges of narrow mobile screens
        const camDist = getCamDist();
        const aspect = cssW / Math.max(1, cssH);
        const halfVisX = camDist * (0.5 * 1.18 / 1.65) * Math.max(1.0, aspect);
        const halfVisY = camDist * (0.5 * 1.18 / 1.65) * Math.max(1.0, 1 / Math.max(0.35, aspect));
        const tx = Math.max(-halfVisX * 0.78, Math.min(halfVisX * 0.78, pull.origin[0] + clamped[0]));
        const ty = Math.max(-halfVisY * 0.76, Math.min(halfVisY * 0.76, pull.origin[1] + clamped[1]));
        const tz = Math.max(-0.55, Math.min(0.55, pull.origin[2] + clamped[2]));
        pull.targetTip = [tx, ty, tz];
        return;
      }

      if (dragMode === 'orbit' && e.pointerId === dragPointerId) {
        const dx = e.clientX - lastOrbitX;
        const dy = e.clientY - lastOrbitY;
        lastOrbitX = e.clientX;
        lastOrbitY = e.clientY;
        state.targetYaw += dx * 0.0085;
        state.targetPitch = Math.max(-1.15, Math.min(1.15, state.targetPitch + dy * 0.0085));
        return;
      }

      // Passive hover feedback on mouse: subtle 3D parallax follow only (no ripples!)
      if (e.pointerType === 'mouse' && activePointers.size === 0) {
        const rect = canvas.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
        const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1;
        state.hoverYaw += (nx * 0.14 - state.hoverYaw) * 0.12;
        state.hoverPitch += (ny * 0.10 - state.hoverPitch) * 0.12;

        const hit = hitTestShape(e.clientX, e.clientY);
        canvas.style.cursor = hit ? 'grab' : 'move';
      }
    }

    function endPull(withFeedback = true, snapped = false) {
      if (!pull.active) return;
      const dx = pull.tip[0] - pull.origin[0];
      const dy = pull.tip[1] - pull.origin[1];
      const dz = pull.tip[2] - pull.origin[2];
      const stretchMag = Math.hypot(dx, dy, dz);

      if (withFeedback) {
        if (stretchMag < 0.045 && pull.dragDist < 14) {
          // Crisp tap on a lobe: bud an organic satellite ball & web outward (zero ripples!)
          spawnSatellite(pull.nodeKey, {
            maxDist: 0.30,
            radius: 0.072,
            webBase: 0.022,
            duration: 1.05,
            impulse: 0.38,
          });
        } else if (snapped && stretchMag > 0.05) {
          // Over-pull snap: release a quick detached plasma droplet along the pull direction that zips back in
          const dir = [dx / stretchMag, dy / stretchMag, dz / stretchMag];
          spawnSatellite(pull.nodeKey, {
            dir,
            maxDist: Math.min(0.32, stretchMag * 1.1),
            radius: 0.062,
            webBase: 0.018,
            duration: 0.78,
            detachPeak: true,
            impulse: -0.45,
          });
          triggerHaptic();
        } else if (stretchMag > 0.04) {
          state.dynamicBlurShift = Math.min(0.10, 0.04 + stretchMag * 0.12);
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

    // Main loop
    function tick(now) {
      if (!state.running || state.destroyed) return;
      const dt = state.lastNow ? Math.min(0.05, Math.max(0.001, (now - state.lastNow) / 1000)) : 1 / 60;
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

      if (!document.hidden) {
        renderFrame(now * 0.001, dt);
      }
      state.rafId = requestAnimationFrame(tick);
    }

    const api = {
      start() {
        if (state.running || state.destroyed) return;
        state.running = true;
        state.lastNow = performance.now();
        resize();
        renderFrame(state.lastNow * 0.001, 1 / 60);
        state.rafId = requestAnimationFrame(tick);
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
        window.removeEventListener('resize', onWindowResize);
        if (cfg.interactive) {
          canvas.removeEventListener('pointerdown', onPointerDown);
          canvas.removeEventListener('pointermove', onPointerMove);
          canvas.removeEventListener('pointerup', onPointerUp);
          canvas.removeEventListener('pointercancel', onPointerUp);
          canvas.removeEventListener('pointerleave', onPointerLeave);
          canvas.removeEventListener('wheel', onWheel);
          canvas.removeEventListener('contextmenu', onContextMenu);
        }
        [fboScene, fboM1A, fboM1B, fboM2A, fboM2B, fboM3A, fboM3B].forEach(destroyFBO);
        gl.deleteProgram(progScene);
        gl.deleteProgram(progGauss);
        gl.deleteProgram(progComp);
        gl.deleteVertexArray(vao);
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
