import { useEffect, useRef, useState } from "react";
import { getWrappedYear } from "../../utils/year";

const CELL = 256;
const DEPTH = 30;
const WALL = "#efe3d1";
const TINT = [1, 0.86, 0.62];

const VERT = `attribute vec2 a;
uniform vec2 u_res;
uniform vec2 u_at;
uniform vec2 u_size;
uniform float u_turn;
varying vec2 v_uv;
void main(){
  vec2 p = a * 0.5 * u_size;
  float c = cos(u_turn), s = sin(u_turn);
  p = vec2(p.x * c - p.y * s, p.x * s + p.y * c) + u_at;
  v_uv = a * 0.5 + 0.5;
  gl_Position = vec4(p.x / u_res.x * 2.0 - 1.0, 1.0 - p.y / u_res.y * 2.0, 0.0, 1.0);
}`;

const FRAG = `precision highp float;
const float CELL = 256.0;
varying vec2 v_uv;
uniform sampler2D u_tex;
uniform sampler2D u_soft;
uniform float u_cell;
uniform float u_cells;
uniform float u_turn;
uniform vec2 u_tilt;
uniform vec2 u_lamp;
uniform vec3 u_wall;
uniform vec3 u_tint;

vec3 room(vec3 r){
  float up = r.y;
  vec3 floorNear = u_wall * 1.08 + 0.06;
  vec3 floorFar = u_wall * 0.5;
  vec3 mid = mix(vec3(0.80, 0.79, 0.84), u_wall, 0.18);
  vec3 dark = vec3(0.17, 0.13, 0.19);
  vec3 ceiling = vec3(0.50, 0.49, 0.54);
  vec3 col = mix(floorFar, floorNear, smoothstep(-0.95, -0.28, up));
  col = mix(col, mix(mid, vec3(0.93, 0.93, 0.96), smoothstep(-0.2, 0.1, up)), smoothstep(-0.3, -0.08, up));
  col = mix(col, dark, smoothstep(0.08, 0.2, up));
  col = mix(col, ceiling, smoothstep(0.62, 0.9, up));
  float box = smoothstep(0.26, 0.34, up) * (1.0 - smoothstep(0.66, 0.78, up));
  box *= 1.0 - smoothstep(0.62, 0.78, abs(r.x - u_lamp.x * 0.55));
  col = mix(col, vec3(1.0, 0.99, 0.97), box);
  float strip = (1.0 - smoothstep(0.035, 0.07, abs(abs(r.x + u_lamp.x * 0.2) - 0.74))) * smoothstep(-0.5, -0.2, up) * (1.0 - smoothstep(0.5, 0.7, up));
  col = mix(col, vec3(1.0), strip * 0.9);
  float flag = (1.0 - smoothstep(0.03, 0.09, abs(abs(r.x) - 0.9))) * (1.0 - smoothstep(0.2, 0.6, abs(up)));
  col = mix(col, dark, flag * 0.7);
  return col;
}

vec2 facing(vec2 texel){
  vec4 p = texture2D(u_tex, vec2((texel.x / CELL + u_cell) / u_cells, texel.y / CELL)) * 255.0;
  return vec2(p.r * 256.0 + p.g, p.b * 256.0 + p.a) / 32767.5 - 1.0;
}

void main(){
  vec2 uv = vec2((v_uv.x + u_cell) / u_cells, v_uv.y);
  vec4 t = texture2D(u_soft, uv);
  if (t.g < 0.004) discard;
  vec2 px = clamp(v_uv * CELL - 0.5, 0.0, CELL - 1.001);
  vec2 f = fract(px);
  vec2 i = floor(px) + 0.5;
  vec2 nxy = mix(mix(facing(i), facing(i + vec2(1.0, 0.0)), f.x), mix(facing(i + vec2(0.0, 1.0)), facing(i + vec2(1.0, 1.0)), f.x), f.y);
  float c = cos(u_turn), s = sin(u_turn);
  nxy = vec2(nxy.x * c - nxy.y * s, nxy.x * s + nxy.y * c);
  vec3 n = normalize(vec3(nxy.x + u_tilt.x, -(nxy.y + u_tilt.y), sqrt(max(1.0 - dot(nxy, nxy), 0.02))));
  vec3 r = reflect(vec3(0.0, 0.0, -1.0), n);
  vec3 col = room(r);
  col = mix(col, vec3(1.0), pow(1.0 - n.z, 3.0) * 0.28);
  vec3 lamp = normalize(vec3(u_lamp.x * 0.7, 0.62 + u_lamp.y * 0.3, 0.75));
  float hot = pow(max(dot(n, normalize(lamp + vec3(0.0, 0.0, 1.0))), 0.0), 260.0);
  col += vec3(1.0) * hot * 1.4;
  col *= t.a;
  col *= u_tint;
  gl_FragColor = vec4(col * t.g, t.g);
}`;

/** Three passes of a box blur, which is close to a true soft blur and cheap. */
function soften(src, radius) {
    const n = CELL;
    const a = Float32Array.from(src);
    const b = new Float32Array(n * n);
    const span = radius * 2 + 1;
    for (let pass = 0; pass < 3; pass++) {
        for (let y = 0; y < n; y++) {
            let sum = 0;
            for (let x = -radius; x <= radius; x++)
                sum += a[y * n + Math.min(n - 1, Math.max(0, x))];
            for (let x = 0; x < n; x++) {
                b[y * n + x] = sum / span;
                sum +=
                    a[y * n + Math.min(n - 1, x + radius + 1)] -
                    a[y * n + Math.max(0, x - radius)];
            }
        }
        for (let x = 0; x < n; x++) {
            let sum = 0;
            for (let y = -radius; y <= radius; y++)
                sum += b[Math.min(n - 1, Math.max(0, y)) * n + x];
            for (let y = 0; y < n; y++) {
                a[y * n + x] = sum / span;
                sum +=
                    b[Math.min(n - 1, y + radius + 1) * n + x] -
                    b[Math.max(0, y - radius) * n + x];
            }
        }
    }
    return a;
}

function grain(x, y) {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const h = (i, j) => {
        const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
        return s - Math.floor(s);
    };
    const fx = x - xi;
    const fy = y - yi;
    const u = fx * fx * (3 - 2 * fx);
    const v = fy * fy * (3 - 2 * fy);
    return (
        (h(xi, yi) * (1 - u) + h(xi + 1, yi) * u) * (1 - v) +
        (h(xi, yi + 1) * (1 - u) + h(xi + 1, yi + 1) * u) * v
    );
}

/** Inflate one glyph into a pillowy surface, an outline layer and a soft shadow. */
function inflate(letter, seed) {
    const n = CELL;
    const cv = document.createElement("canvas");
    cv.width = n;
    cv.height = n;
    const c = cv.getContext("2d", { willReadFrequently: true });
    let px = 196;
    const face = (size) =>
        `900 ${size}px "Nunito", "Arial Black", "Segoe UI Black", "Helvetica Neue", Impact, sans-serif`;
    c.font = face(px);
    const first = c.measureText(letter);
    if (first.width > 164) px *= 164 / first.width;
    c.font = face(px);
    const m = c.measureText(letter);
    const rise = m.actualBoundingBoxAscent || px * 0.72;
    const drop = m.actualBoundingBoxDescent || 0;
    c.textAlign = "center";
    c.lineJoin = "round";
    c.lineWidth = 15;
    c.fillStyle = "#fff";
    c.strokeStyle = "#fff";
    c.strokeText(letter, n / 2, n / 2 + (rise - drop) / 2);
    c.fillText(letter, n / 2, n / 2 + (rise - drop) / 2);
    const raw = c.getImageData(0, 0, n, n).data;
    const mask = new Float32Array(n * n);
    for (let i = 0; i < n * n; i++) mask[i] = raw[i * 4 + 3] / 255;

    const tight = soften(mask, 6);
    const wide = soften(mask, 15);
    const broad = soften(mask, 30);
    const round = (v) => Math.sqrt(Math.max(0, 1 - (1 - v) * (1 - v)));
    const height = new Float32Array(n * n);
    for (let y = 1; y < n - 1; y++) {
        for (let x = 1; x < n - 1; x++) {
            const i = y * n + x;
            const body = Math.min(1, Math.max(0, (tight[i] - 0.5) / 0.46));
            const pillow = Math.min(1, Math.max(0, (wide[i] - 0.5) / 0.4));
            let h =
                0.3 * round(body) +
                0.48 * round(pillow) +
                0.22 * Math.min(1, broad[i] * 1.5) * body;
            const gx = wide[i + 1] - wide[i - 1];
            const gy = wide[i + n] - wide[i - n];
            const gl = Math.hypot(gx, gy) + 1e-5;
            const along = (x * -gy + y * gx) / gl;
            const seam = Math.exp(-Math.pow((tight[i] - 0.5) / 0.2, 2));
            const flank = tight[i] > 0.5 ? (1 - h) * (1 - h) : 0;
            const ripple =
                Math.sin(along * 0.3 + grain(x * 0.035 + seed, y * 0.035) * 9) *
                (0.35 + 0.65 * grain(x * 0.07, y * 0.07 + seed));
            h += ripple * (0.009 * seam + 0.034 * flank);
            h += (grain(x * 0.018 + seed * 3, y * 0.018) - 0.5) * 0.12 * body;
            height[i] = h;
        }
    }
    const smooth = soften(height, 1);
    const surface = new Uint8Array(n * n * 4).fill(128);
    const extra = new Uint8Array(n * n * 4);
    for (let y = 1; y < n - 1; y++) {
        for (let x = 1; x < n - 1; x++) {
            const i = y * n + x;
            const dx = (smooth[i + 1] - smooth[i - 1]) * 0.5 * DEPTH;
            const dy = (smooth[i + n] - smooth[i - n]) * 0.5 * DEPTH;
            const len = Math.hypot(dx, dy, 1);
            const fx = Math.round(((-dx / len) * 0.5 + 0.5) * 65535);
            const fy = Math.round(((-dy / len) * 0.5 + 0.5) * 65535);
            surface[i * 4] = fx >> 8;
            surface[i * 4 + 1] = fx & 255;
            surface[i * 4 + 2] = fy >> 8;
            surface[i * 4 + 3] = fy & 255;
            extra[i * 4] = Math.round(Math.min(1, Math.max(0, smooth[i])) * 255);
            const edge = Math.min(1, Math.max(0, (tight[i] - 0.2) / 0.1));
            extra[i * 4 + 1] = Math.round(edge * edge * (3 - 2 * edge) * 255);
            extra[i * 4 + 3] = Math.round(
                (1 - 0.42 * Math.exp(-Math.pow((tight[i] - 0.53) / 0.06, 2))) *
                    255
            );
        }
    }
    const shade = soften(mask, 11);
    for (let i = 0; i < n * n; i++)
        extra[i * 4 + 2] = Math.round(Math.min(1, shade[i] * 1.15) * 255);
    return { surface, extra, width: (m.width + 15) / n };
}

function rgb(hex) {
    const v = parseInt(hex.slice(1), 16);
    return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}

const YearBalloons = ({ year = getWrappedYear(), className = "" }) => {
    const stage = useRef(null);
    const canvas = useRef(null);
    const pointer = useRef({ x: -999, y: -999, vx: 0, vy: 0, at: -1e6 });
    const pumpAt = useRef(-1e6);
    const [live, setLive] = useState(false);
    const text = String(year);

    const track = (e) => {
        const el = stage.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        const p = pointer.current;
        const x = e.clientX - r.left;
        const y = e.clientY - r.top;
        const now = performance.now();
        const dt = Math.max(8, now - p.at) / 1000;
        if (now - p.at < 200) {
            p.vx = p.vx * 0.5 + ((x - p.x) / dt) * 0.5;
            p.vy = p.vy * 0.5 + ((y - p.y) / dt) * 0.5;
        }
        p.x = x;
        p.y = y;
        p.at = now;
        if (e.type === "pointerdown") pumpAt.current = now;
    };

    useEffect(() => {
        const el = stage.current;
        const cv = canvas.current;
        if (!el || !cv) return undefined;

        const letters = [...text];
        const reduce = window.matchMedia?.(
            "(prefers-reduced-motion: reduce)"
        )?.matches;
        let disposed = false;
        let raf = 0;
        let ro;
        let io;
        let cleanupGl;

        const start = () => {
            if (disposed) return;
            const gl = cv.getContext("webgl", {
                antialias: true,
                alpha: true,
                premultipliedAlpha: true,
            });
            if (!gl) return;

            const compile = (type, source) => {
                const shader = gl.createShader(type);
                gl.shaderSource(shader, source);
                gl.compileShader(shader);
                return shader;
            };
            const program = gl.createProgram();
            gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
            gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
            gl.useProgram(program);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(
                gl.ARRAY_BUFFER,
                new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
                gl.STATIC_DRAW
            );
            const at = gl.getAttribLocation(program, "a");
            gl.enableVertexAttribArray(at);
            gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);

            const u = (name) => gl.getUniformLocation(program, name);
            const uni = {
                res: u("u_res"),
                at: u("u_at"),
                size: u("u_size"),
                turn: u("u_turn"),
                cell: u("u_cell"),
                tilt: u("u_tilt"),
                lamp: u("u_lamp"),
            };

            const count = letters.length;
            const baked = letters.map((ch, i) => inflate(ch, i * 7.3 + 1));
            const atlas = new Uint8Array(CELL * count * CELL * 4);
            const soft = new Uint8Array(CELL * count * CELL * 4);
            baked.forEach((b, k) => {
                for (let y = 0; y < CELL; y++) {
                    atlas.set(
                        b.surface.subarray(y * CELL * 4, (y + 1) * CELL * 4),
                        (y * CELL * count + k * CELL) * 4
                    );
                    soft.set(
                        b.extra.subarray(y * CELL * 4, (y + 1) * CELL * 4),
                        (y * CELL * count + k * CELL) * 4
                    );
                }
            });

            const texture = (unit, filter, data) => {
                gl.activeTexture(gl.TEXTURE0 + unit);
                gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
                gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
                gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
                gl.texImage2D(
                    gl.TEXTURE_2D,
                    0,
                    gl.RGBA,
                    CELL * count,
                    CELL,
                    0,
                    gl.RGBA,
                    gl.UNSIGNED_BYTE,
                    data
                );
            };
            texture(0, gl.NEAREST, atlas);
            texture(1, gl.LINEAR, soft);
            gl.uniform1i(u("u_tex"), 0);
            gl.uniform1i(u("u_soft"), 1);
            gl.uniform1f(u("u_cells"), count);
            gl.uniform3fv(u("u_wall"), rgb(WALL));
            gl.uniform3fv(u("u_tint"), TINT);
            gl.enable(gl.BLEND);
            gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

            const bodies = letters.map(() => ({
                hx: 0,
                hy: 0,
                x: 0,
                y: 0,
                vx: 0,
                vy: 0,
                a: 0,
                va: 0,
                w: 0,
                vw: 0,
                size: 100,
            }));
            let W = 0;
            let H = 0;
            let ratio = 1;
            let visible = true;
            let last = 0;
            let started = 0;
            const lamp = { x: 0.15, y: 0 };

            const layout = () => {
                W = el.clientWidth;
                H = el.clientHeight;
                if (!W || !H) return;
                ratio = Math.min(window.devicePixelRatio || 1, 2);
                cv.width = Math.round(W * ratio);
                cv.height = Math.round(H * ratio);
                gl.viewport(0, 0, cv.width, cv.height);
                const total = baked.reduce((sum, b) => sum + b.width, 0);
                const size = Math.min((W * 0.94) / (total * 1.02), H * 1.02, 380);
                let x = (W - total * 1.02 * size) / 2;
                bodies.forEach((b, i) => {
                    const w = baked[i].width * 1.02 * size;
                    b.size = size;
                    b.hx = x + w / 2;
                    b.hy = H * 0.5;
                    x += w;
                });
            };

            const draw = (t) => {
                gl.clearColor(0, 0, 0, 0);
                gl.clear(gl.COLOR_BUFFER_BIT);
                gl.uniform2f(uni.res, cv.width, cv.height);
                gl.uniform2f(uni.lamp, lamp.x, lamp.y);
                const pumpAge = (performance.now() - pumpAt.current) / 1000;
                // Smooth tap pulse: starts at zero, swells gently, then settles
                // back without the abrupt zoom/jump of the old cosine bounce.
                const pump =
                    pumpAge < 1.4
                        ? 0.12 *
                          (1 - Math.exp(-pumpAge * 10)) *
                          Math.exp(-pumpAge * 3.2)
                        : 0;
                bodies.forEach((b, i) => {
                    const s = b.size * ratio;
                    const breath = 1 + 0.042 * Math.sin(t * 1.15 + i * 0.55) + pump;
                    gl.uniform2f(
                        uni.at,
                        (b.hx + b.x) * ratio,
                        (b.hy + b.y) * ratio
                    );
                    gl.uniform2f(
                        uni.size,
                        s * (1 + b.w) * breath,
                        s * (1 - b.w) * breath
                    );
                    gl.uniform1f(uni.turn, b.a);
                    gl.uniform1f(uni.cell, i);
                    gl.uniform2f(
                        uni.tilt,
                        b.vx * 0.0007 + Math.sin(t * 0.7 + i * 1.9) * 0.05,
                        b.vy * 0.0007 + Math.cos(t * 0.55 + i * 1.3) * 0.04
                    );
                    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
                });
            };

            const step = (dt, t, stamp) => {
                const p = pointer.current;
                const idle = stamp - p.at > 2400;
                const camX = idle ? Math.sin(t * 0.35) * 0.5 : (p.x / W) * 2 - 1;
                const camY = idle ? Math.sin(t * 0.27) * 0.3 : 1 - (p.y / H) * 2;
                lamp.x += (camX - lamp.x) * Math.min(1, dt * 4);
                lamp.y += (camY - lamp.y) * Math.min(1, dt * 4);

                bodies.forEach((b, i) => {
                    const cx = b.hx + b.x;
                    const cy = b.hy + b.y;
                    if (!idle) {
                        const dx = cx - p.x;
                        const dy = cy - p.y;
                        const reach = b.size * 0.55;
                        const d = Math.hypot(dx, dy) + 0.001;
                        if (d < reach) {
                            const push = 1 - d / reach;
                            const speed = Math.hypot(p.vx, p.vy);
                            b.vx += ((dx / d) * 1400 * push + p.vx * push * 5) * dt;
                            b.vy += ((dy / d) * 1400 * push + p.vy * push * 5) * dt;
                            b.va +=
                                ((dx * p.vy - dy * p.vx) / (reach * reach)) *
                                push *
                                0.01 *
                                dt *
                                60;
                            b.vw += speed * push * 0.0009 * dt * 60;
                        }
                    }
                    const bob = Math.sin(t * 0.9 + i * 1.7) * b.size * 0.022;
                    b.vx += (-b.x * 34 - b.vx * 2.6) * dt;
                    b.vy += ((bob - b.y) * 34 - b.vy * 2.6) * dt;
                    const lean = Math.sin(t * 0.6 + i * 2.3) * 0.035 + (b.x / b.size) * 0.5;
                    b.va += ((lean - b.a) * 30 - b.va * 2.4) * dt;
                    b.vw += (-b.w * 260 - b.vw * 9) * dt;
                });
                p.vx *= Math.pow(0.02, dt);
                p.vy *= Math.pow(0.02, dt);
                bodies.forEach((b) => {
                    b.x += b.vx * dt;
                    b.y += b.vy * dt;
                    b.a += b.va * dt;
                    b.w = Math.max(-0.16, Math.min(0.16, b.w + b.vw * dt));
                });
            };

            const wake = () => {
                if (reduce) {
                    draw(0);
                    return;
                }
                if (!raf && visible && !document.hidden) {
                    last = 0;
                    raf = requestAnimationFrame(loop);
                }
            };

            const loop = (stamp) => {
                if (!started) started = stamp;
                const t = (stamp - started) / 1000;
                const dt = Math.min(last ? (stamp - last) / 1000 : 0.016, 0.033);
                last = stamp;
                step(dt, t, stamp);
                draw(t);
                raf = visible && !document.hidden ? requestAnimationFrame(loop) : 0;
            };

            ro = new ResizeObserver(() => {
                layout();
                if (reduce) draw(0);
            });
            ro.observe(el);
            io = new IntersectionObserver(([entry]) => {
                visible = entry.isIntersecting;
                wake();
            });
            io.observe(el);
            document.addEventListener("visibilitychange", wake);
            layout();
            draw(0);
            setLive(true);
            if (!reduce) wake();

            cleanupGl = () => {
                cancelAnimationFrame(raf);
                ro?.disconnect();
                io?.disconnect();
                document.removeEventListener("visibilitychange", wake);
                gl.getExtension("WEBGL_lose_context")?.loseContext();
            };
        };

        const fontsReady = document.fonts?.load
            ? document.fonts.load('900 196px "Nunito"')
            : Promise.resolve();
        Promise.all([document.fonts.ready, fontsReady]).then(start).catch(start);

        return () => {
            disposed = true;
            cleanupGl?.();
        };
    }, [text]);

    return (
        <div
            ref={stage}
            role="img"
            aria-label={`Year ${text} in glossy balloon letters`}
            onPointerMove={track}
            onPointerDown={track}
            className={`relative touch-pan-y select-none ${className}`}
        >
            <span
                aria-hidden="true"
                className={`font-clash absolute inset-0 flex items-center justify-center bg-gradient-to-b from-[#fff7e4] via-[#e9b45a] to-[#9a5f18] bg-clip-text text-7xl font-bold tracking-tighter text-transparent transition-opacity duration-500 sm:text-8xl md:text-9xl ${
                    live ? "opacity-0" : "opacity-100"
                }`}
            >
                {text}
            </span>
            <canvas
                ref={canvas}
                aria-hidden="true"
                className={`absolute inset-0 h-full w-full transition-opacity duration-700 ${
                    live ? "opacity-100" : "opacity-0"
                }`}
            />
        </div>
    );
};

export default YearBalloons;
