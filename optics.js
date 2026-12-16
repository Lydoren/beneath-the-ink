// 只渲染教学示意底图。含碳线稿和荧光线索另行叠加，无法从 RGB 照片推算真实的光谱信息。
window.createOptics = function createOptics(image, layers) {
  const width = image.naturalWidth || image.width, height = image.naturalHeight || image.height;
  const sheet = () => typeof document === 'undefined' ? new OffscreenCanvas(width, height) : Object.assign(document.createElement('canvas'), { width, height });
  const infrared = sheet(), uv = sheet();
  const gray = [.28, .30, .16, .22];
  // 每行依次为 R、G、B 权重和偏移。两条渲染路径共享同一组显色参数。
  const passes = [
    [infrared, layers.infrared, [gray, gray, gray]],
    [uv, layers.uv, [[.25, .09, .015, .014], [.018, .21, .14, .005], [.16, .25, .285, .065]]]
  ];

  function renderGL() {
    const surface = sheet();
    const gl = surface.getContext('webgl', { antialias: false, depth: false, alpha: false });
    if (!gl || gl.getParameter(gl.MAX_TEXTURE_SIZE) < Math.max(width, height)) return false;
    const program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `
      attribute vec2 position;
      varying highp vec2 coord;
      void main() {
        gl_Position = vec4(position, 0., 1.);
        coord = .5 + position * vec2(.5, -.5);
      }`);
    attach(gl.FRAGMENT_SHADER, `
      precision highp float;
      varying highp vec2 coord;
      uniform sampler2D source;
      uniform vec4 red, green, blue;
      void main() {
        vec4 c = vec4(texture2D(source, coord).rgb, 1.);
        gl_FragColor = vec4(dot(c, red), dot(c, green), dot(c, blue), 1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      return false;
    }
    gl.useProgram(program);
    const vertices = gl.createBuffer(), texture = gl.createTexture();
    try {
      gl.bindBuffer(gl.ARRAY_BUFFER, vertices);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      const pos = gl.getAttribLocation(program, 'position');
      gl.enableVertexAttribArray(pos);
      gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      const channels = ['red', 'green', 'blue'].map(name => gl.getUniformLocation(program, name));
      for (const [target, , rows] of passes) {
        channels.forEach((location, i) => gl.uniform4fv(location, rows[i]));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
        if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) return false;
        target.getContext('2d').drawImage(surface, 0, 0);
      }
      return true;
    } finally {
      gl.deleteTexture(texture);
      gl.deleteBuffer(vertices);
      gl.deleteProgram(program);
    }
  }

  function render2D(target, rows) {
    const ctx = target.getContext('2d');
    ctx.drawImage(image, 0, 0);
    const pixels = ctx.getImageData(0, 0, width, height), data = pixels.data;
    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      for (let c = 0; c < 3; c++) {
        const row = rows[c];
        data[i + c] = r * row[0] + g * row[1] + b * row[2] + 255 * row[3];
      }
    }
    ctx.putImageData(pixels, 0, 0);
  }

  let gpu = false;
  try { gpu = renderGL(); } catch { /* 部分设备会拒绝建立上下文或上传纹理。 */ }
  for (const [target, overlay, rows] of passes) {
    if (!gpu) render2D(target, rows);
    target.getContext('2d').drawImage(overlay, 0, 0);
  }
  return { visible: image, infrared, uv, backend: gpu ? 'WebGL' : 'Canvas 2D' };
};

// 画卷第一次打开时一次性计算图层。将画位图转交给后台线程，之后直接复用结果。
window.preparePlates = async function preparePlates(image) {
  if (window.Worker && window.OffscreenCanvas && window.createImageBitmap) {
    const source = [
      window.pigments.toString(), window.createOptics.toString(),
      `self.onmessage = ({ data }) => {
        try {
          const layers = pigments(data);
          const {infrared, uv, backend} = createOptics(data, layers);
          const tiles = [infrared, uv, layers.damage].map(c => c.transferToImageBitmap());
          self.postMessage({tiles, backend}, tiles);
        } catch { self.postMessage(null); }
      };`
    ].join('\n');
    const url = URL.createObjectURL(new Blob([source], {type:'text/javascript'}));
    let worker, timeout;
    try {
      worker = new Worker(url);
      const copy = await createImageBitmap(image);
      const {tiles, backend} = await new Promise((resolve,reject) => {
        timeout = setTimeout(reject, 5000);
        worker.onmessage = e => e.data ? resolve(e.data) : reject();
        worker.onerror = e => { e.preventDefault(); reject(); };
        worker.postMessage(copy, [copy]);
      });
      return { visible:image, infrared:tiles[0], uv:tiles[1], damage:tiles[2], backend:backend+' · Worker' };
    } catch { /* 老浏览器、受限页面或驱动不支持后台画布时在当前线程中计算。 */ }
    finally {
      clearTimeout(timeout);
      worker?.terminate();
      URL.revokeObjectURL(url);
    }
  }
  const layers = window.pigments(image);
  return {...window.createOptics(image, layers), damage:layers.damage};
};
