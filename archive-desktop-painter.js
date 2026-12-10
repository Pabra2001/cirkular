const FRAME_WIDTH = 1140;
const TILE_WIDTH = 320;
const TILE_HEIGHT = 435;
export const ARCHIVE_TILE_ASPECT = TILE_WIDTH / TILE_HEIGHT;

function makeTexture(gl, image, unit) {
  gl.activeTexture(gl.TEXTURE0 + unit);
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  return texture;
}

function createProgram(gl) {
  const sources = [
    [gl.VERTEX_SHADER, 'attribute vec2 p; attribute vec2 uv; attribute float color; varying vec2 q; varying float blend; void main(){gl_Position=vec4(p,0.,1.); q=uv; blend=color;}'],
    [gl.FRAGMENT_SHADER, 'precision mediump float; uniform sampler2D greenArt; uniform sampler2D colorArt; varying vec2 q; varying float blend; void main(){gl_FragColor=mix(texture2D(greenArt,q),texture2D(colorArt,q),blend);}'],
  ];
  const program = gl.createProgram();
  for (const [type, source] of sources) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
  return program;
}

export function createArchivePainter(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: true });
  if (!gl) return null;
  const program = createProgram(gl);
  gl.useProgram(program);
  const buffer = gl.createBuffer();
  const indicesBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indicesBuffer);
  for (const [name, size, offset] of [['p', 2, 0], ['uv', 2, 8], ['color', 1, 16]]) {
    const attribute = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(attribute);
    gl.vertexAttribPointer(attribute, size, gl.FLOAT, false, 20, offset);
  }
  gl.clearColor(0, 0, 0, 1);
  let textures = [];
  let atlas;
  let vertices = new Float32Array(0);
  let indices = new Uint16Array(0);

  function upload(media) {
    const [w, h] = [TILE_WIDTH, TILE_HEIGHT];
    const cols = 5;
    const rows = Math.ceil(media.length / cols);
    const textureCanvas = document.createElement('canvas');
    textureCanvas.width = w * cols;
    textureCanvas.height = h * rows;
    const ctx = textureCanvas.getContext('2d');
    textures.forEach(texture => gl.deleteTexture(texture));
    textures = ['green', 'color'].map((layer, unit) => {
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, textureCanvas.width, textureCanvas.height);
      media.forEach((card, index) => {
        const image = card[layer]?.naturalWidth ? card[layer] : card.green;
        if (!image?.naturalWidth) return;
        const iw = image.naturalWidth;
        const ih = image.naturalHeight;
        const sw = Math.min(iw, ih * w / h);
        const sh = Math.min(ih, iw * h / w);
        ctx.drawImage(image, (iw - sw) / 2, (ih - sh) / 2, sw, sh,
          index % cols * w, Math.floor(index / cols) * h, w, h);
      });
      gl.uniform1i(gl.getUniformLocation(program, layer + 'Art'), unit);
      return makeTexture(gl, textureCanvas, unit);
    });
    atlas = { w, h, cols, rows };
  }

  function updatePreview(index, {green, color}) {
    const {w, h, cols} = atlas;
    const x = index % cols * w;
    const y = Math.floor(index / cols) * h;
    [green, color].forEach((image, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, textures[unit]);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, x, y, gl.RGBA, gl.UNSIGNED_BYTE, image);
    });
  }

  function draw(cards, viewport) {
    const neededVertices = cards.reduce((total, card) => total + card.columns.length / 3 * 10, 0);
    const neededIndices = cards.reduce((total, card) => total + (card.columns.length / 3 - 1) * 6, 0);
    if (vertices.length < neededVertices) vertices = new Float32Array(neededVertices);
    if (indices.length < neededIndices) indices = new Uint16Array(neededIndices);
    const { left, top, scale, width, height } = viewport;
    const { w, h, cols, rows } = atlas;
    let offset = 0;
    let edge = 0;
    for (const { columns, index, colorMix } of cards) {
      const center = (columns[0] + columns.at(-3)) / 2;
      const turn = .46 * Math.tanh((center - FRAME_WIDTH / 2) / 176);
      const tileX = index % cols;
      const tileY = Math.floor(index / cols);
      const topV = (tileY + .5 / h) / rows;
      const bottomV = (tileY + 1 - .5 / h) / rows;
      const segments = columns.length / 3 - 1;
      for (let col = 0; col <= segments; col++) {
        const n = col * 3;
        const base = offset / 5;
        const x = 2 * (left + columns[n] * scale) / width - 1;
        const upper = 1 - 2 * (top + columns[n + 1] * scale) / height;
        const lower = 1 - 2 * (top + columns[n + 2] * scale) / height;
        const u = (columns[n] - columns[0]) / (columns.at(-3) - columns[0]);
        const texX = (tileX + .5 / w + (u + turn * u * (1 - u)) * (1 - 1 / w)) / cols;
        vertices[offset++] = x; vertices[offset++] = upper; vertices[offset++] = texX; vertices[offset++] = topV; vertices[offset++] = colorMix;
        vertices[offset++] = x; vertices[offset++] = lower; vertices[offset++] = texX; vertices[offset++] = bottomV; vertices[offset++] = colorMix;
        if (col < segments) {
          indices[edge++] = base; indices[edge++] = base + 1; indices[edge++] = base + 2;
          indices[edge++] = base + 1; indices[edge++] = base + 3; indices[edge++] = base + 2;
        }
      }
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, vertices.subarray(0, offset), gl.DYNAMIC_DRAW);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices.subarray(0, edge), gl.DYNAMIC_DRAW);
    gl.drawElements(gl.TRIANGLES, edge, gl.UNSIGNED_SHORT, 0);
  }

  return { upload, updatePreview, draw };
}
