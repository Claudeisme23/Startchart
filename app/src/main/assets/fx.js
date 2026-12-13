/* Starchart visual FX: pixelated swirling nebula background (WebGL, low-res) with 2D fallback. */
(function () {
  const cv = document.getElementById('sky');
  const SCALE = 5; // one shader pixel = 5 css px for the chunky retro look
  let gl, prog, uT, uR, uA, uB, uC, uS, start = performance.now();
  const palettes = {
    calm: [[0.05, 0.07, 0.20], [0.12, 0.38, 0.52], [0.42, 0.20, 0.62]],
    midnight: [[0.06, 0.04, 0.18], [0.30, 0.16, 0.60], [0.10, 0.45, 0.55]],
    eclipse: [[0.12, 0.02, 0.08], [0.62, 0.10, 0.22], [0.95, 0.45, 0.15]],
    shop: [[0.05, 0.10, 0.14], [0.08, 0.42, 0.36], [0.78, 0.62, 0.22]],
    win: [[0.08, 0.06, 0.02], [0.85, 0.62, 0.15], [0.55, 0.25, 0.75]]
  };
  let cur = palettes.calm.map(a => a.slice()), target = palettes.calm, speed = 1, tSpeed = 1;
  const vs = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fs = `precision mediump float;uniform float t;uniform vec2 r;uniform vec3 a,b,c;uniform float s;
  float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){vec2 uv=(gl_FragCoord.xy-.5*r)/r.y;float d=length(uv);float ang=atan(uv.y,uv.x);
   float sw=ang+ (1.6/(d+.35)) + t*.06*s; vec2 q=vec2(cos(sw),sin(sw))*d*3.;
   float f=n(q*1.3+t*.05)*.6+n(q*2.7-t*.07)*.3+n(q*5.1)*.1;
   float bands=floor(f*6.)/6.;
   vec3 col=mix(a,b,smoothstep(.2,.7,bands)); col=mix(col,c,smoothstep(.62,.9,bands));
   col*=1.-smoothstep(.55,1.25,d)*.55;
   float st=step(.996,h(floor(gl_FragCoord.xy)))*(.5+.5*sin(t*2.+h(floor(gl_FragCoord.xy))*40.));
   col+=st*.8; gl_FragColor=vec4(col,1.);}`;
  function init() {
    try { gl = cv.getContext('webgl', { antialias: false, preserveDrawingBuffer: false }); } catch (e) { gl = null; }
    if (!gl) return false;
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(s); return s; };
    try {
      prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog); gl.useProgram(prog);
    } catch (e) { gl = null; return false; }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'p'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    uT = gl.getUniformLocation(prog, 't'); uR = gl.getUniformLocation(prog, 'r'); uA = gl.getUniformLocation(prog, 'a'); uB = gl.getUniformLocation(prog, 'b'); uC = gl.getUniformLocation(prog, 'c'); uS = gl.getUniformLocation(prog, 's');
    return true;
  }
  function size() { cv.width = Math.ceil(innerWidth / SCALE); cv.height = Math.ceil(innerHeight / SCALE); if (gl) gl.viewport(0, 0, cv.width, cv.height); }
  const ok = init(); size(); addEventListener('resize', size);
  const g2 = ok ? null : cv.getContext('2d');
  let simT = 0, last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) cur[i][j] += (target[i][j] - cur[i][j]) * Math.min(1, dt * 1.5);
    speed += (tSpeed - speed) * Math.min(1, dt * 2); simT += dt * speed;
    if (gl) {
      gl.uniform1f(uT, simT * 4); gl.uniform2f(uR, cv.width, cv.height); gl.uniform3fv(uA, cur[0]); gl.uniform3fv(uB, cur[1]); gl.uniform3fv(uC, cur[2]); gl.uniform1f(uS, 1);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    } else {
      const grd = g2.createLinearGradient(0, 0, 0, cv.height);
      const c = v => `rgb(${v.map(x => Math.round(x * 255)).join(',')})`;
      grd.addColorStop(0, c(cur[0])); grd.addColorStop(.6, c(cur[1])); grd.addColorStop(1, c(cur[2]));
      g2.fillStyle = grd; g2.fillRect(0, 0, cv.width, cv.height);
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  window.FX = {
    mood(name) { target = palettes[name] || palettes[{ map: 'calm', dusk2: 'midnight', endless: 'eclipse' }[name]] || palettes.calm; },
    surge(ms = 900) { tSpeed = 6; clearTimeout(FX._s); FX._s = setTimeout(() => tSpeed = 1, ms); },
    shake(el = document.getElementById('app'), power = 6) {
      el.animate([{ transform: 'translate(0,0)' }, { transform: `translate(${power}px,${-power / 2}px)` }, { transform: `translate(${-power}px,${power / 2}px)` }, { transform: `translate(${power / 2}px,${power}px)` }, { transform: 'translate(0,0)' }], { duration: 260, easing: 'steps(5)' });
    },
    floatText(x, y, text, cls) {
      const d = document.createElement('div'); d.className = 'float ' + (cls || ''); d.textContent = text;
      d.style.left = x + 'px'; d.style.top = y + 'px'; document.body.appendChild(d); setTimeout(() => d.remove(), 900);
    },
    burst(x, y, color = '#ffd36e', n = 14) {
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i'); p.className = 'spark'; p.style.background = color;
        p.style.left = x + 'px'; p.style.top = y + 'px'; document.body.appendChild(p);
        const a = Math.random() * 6.28, r = 30 + Math.random() * 60;
        p.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px)`, opacity: 0 }], { duration: 500 + Math.random() * 300, easing: 'steps(8)' }).onfinish = () => p.remove();
      }
    }
  };
})();
