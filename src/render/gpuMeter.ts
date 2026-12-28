/**
 * R294: a meter of the GPU memory the game allocates, the way console racing games keep a budget of their video
 * memory in development builds. Wraps the WebGL calls that allocate (bufferData, texImage2D/3D, texStorage2D/3D,
 * compressedTexImage2D, generateMipmap, renderbufferStorage and its multisample form) and free (deleteBuffer,
 * deleteTexture, deleteRenderbuffer), and keeps the bytes of each live object:
 * - buffers: vertex, index and instance data (the geometry);
 * - textures: images (uploaded from an image, a bitmap or a canvas) apart from targets (allocated empty: render
 *   targets of the post-processing, the shadow map, data textures filled later);
 * - renderbuffers: multisampled targets and depth.
 * The default framebuffer (the canvas) is not a WebGL object and is not counted.
 *
 * Installed only with `?debug&meter` (main.ts passes `meter` to createRaceRenderer), right after the WebGLRenderer is
 * made and before anything is uploaded; the game players get never wraps its context. The sizes are what WebGL is asked for: the driver may pad them (RGB
 * stored as RGBA is counted as 4 bytes a pixel), never less.
 */

export interface GpuMeterReport {
  buffers: number;
  images: number;
  targets: number;
  renderbuffers: number;
  total: number;
  counts: { buffers: number; textures: number; renderbuffers: number };
  peak: number;
  /** R413: the biggest groups of textures and renderbuffers alike: "4 x 2048x2048 0x8058" → bytes. */
  largest: Record<string, number>;
}

export interface GpuMeter {
  report(): GpuMeterReport;
}

type GL = WebGL2RenderingContext;

/** Bytes a texel of an internal format takes (the common ones; anything else counts as 4). */
function texelBytes(gl: GL, internalFormat: number, format?: number, type?: number): number {
  switch (internalFormat) {
    case gl.R8: case gl.ALPHA: case gl.LUMINANCE: case gl.R8UI: case gl.R8I: case gl.STENCIL_INDEX8: return 1;
    case gl.RG8: case gl.LUMINANCE_ALPHA: case gl.R16F: case gl.DEPTH_COMPONENT16: case gl.RGB565: case gl.RGBA4: case gl.RGB5_A1: return 2;
    case gl.RGBA16F: case gl.RGB16F: case gl.RG32F: return 8;
    case gl.RGBA32F: case gl.RGB32F: return 16;
    case gl.RG16F: case gl.R32F: case gl.DEPTH_COMPONENT24: case gl.DEPTH_COMPONENT32F: case gl.DEPTH24_STENCIL8: case gl.DEPTH_STENCIL: return 4;
    case gl.DEPTH32F_STENCIL8: return 8;
    case gl.DEPTH_COMPONENT: return type === gl.UNSIGNED_SHORT ? 2 : 4;
    default: break;
  }
  if (type === gl.FLOAT) return format === gl.RED ? 4 : format === gl.RG ? 8 : 16;
  if (type === gl.HALF_FLOAT) return format === gl.RED ? 2 : format === gl.RG ? 4 : 8;
  return 4;
}

/** Width and height of whatever texImage2D was handed as a source (image, bitmap, canvas, video, ImageData). */
function sourceSize(source: unknown): [number, number] {
  const value = source as { naturalWidth?: number; naturalHeight?: number; videoWidth?: number; videoHeight?: number; width?: number; height?: number; displayWidth?: number; displayHeight?: number };
  const width = value.naturalWidth || value.videoWidth || value.displayWidth || value.width || 0;
  const height = value.naturalHeight || value.videoHeight || value.displayHeight || value.height || 0;
  return [width, height];
}

export function meterContext(gl: GL): GpuMeter {
  const buffers = new Map<WebGLBuffer, number>();
  /** Per texture: bytes of each (face, level), and whether it was uploaded from an image. */
  const textures = new Map<WebGLTexture, { levels: Map<string, number>; image: boolean; size?: string }>();
  const renderbuffers = new Map<WebGLRenderbuffer, number>();
  const renderbufferSizes = new WeakMap<WebGLRenderbuffer, string>();
  const noteSize = (texture: WebGLTexture | null, size: string) => { const entry = texture ? textures.get(texture) : undefined; if (entry) entry.size = size; };
  const hex = (format: number) => `0x${format.toString(16)}`;
  let peak = 0;

  const bindingOf = (target: number): number => {
    switch (target) {
      case gl.TEXTURE_2D: return gl.TEXTURE_BINDING_2D;
      case gl.TEXTURE_3D: return gl.TEXTURE_BINDING_3D;
      case gl.TEXTURE_2D_ARRAY: return gl.TEXTURE_BINDING_2D_ARRAY;
      default: return gl.TEXTURE_BINDING_CUBE_MAP;
    }
  };
  const boundTexture = (target: number) => gl.getParameter(bindingOf(target)) as WebGLTexture | null;
  const bufferBinding = (target: number): number => {
    switch (target) {
      case gl.ELEMENT_ARRAY_BUFFER: return gl.ELEMENT_ARRAY_BUFFER_BINDING;
      case gl.UNIFORM_BUFFER: return gl.UNIFORM_BUFFER_BINDING;
      case gl.COPY_READ_BUFFER: return gl.COPY_READ_BUFFER_BINDING;
      case gl.COPY_WRITE_BUFFER: return gl.COPY_WRITE_BUFFER_BINDING;
      case gl.PIXEL_PACK_BUFFER: return gl.PIXEL_PACK_BUFFER_BINDING;
      case gl.PIXEL_UNPACK_BUFFER: return gl.PIXEL_UNPACK_BUFFER_BINDING;
      case gl.TRANSFORM_FEEDBACK_BUFFER: return gl.TRANSFORM_FEEDBACK_BUFFER_BINDING;
      default: return gl.ARRAY_BUFFER_BINDING;
    }
  };
  const total = () => {
    let sum = 0;
    for (const bytes of buffers.values()) sum += bytes;
    for (const texture of textures.values()) for (const bytes of texture.levels.values()) sum += bytes;
    for (const bytes of renderbuffers.values()) sum += bytes;
    return sum;
  };
  const notePeak = () => { peak = Math.max(peak, total()); };
  const setLevel = (texture: WebGLTexture | null, key: string, bytes: number, image: boolean) => {
    if (!texture) return;
    let entry = textures.get(texture);
    if (!entry) { entry = { levels: new Map(), image }; textures.set(texture, entry); }
    entry.levels.set(key, bytes);
    if (image) entry.image = true;
    notePeak();
  };
  const wrap = <K extends keyof GL>(name: K, after: (args: unknown[]) => void) => {
    const original = (gl[name] as unknown as (...args: unknown[]) => unknown).bind(gl);
    (gl as unknown as Record<string, unknown>)[name] = (...args: unknown[]) => {
      const result = original(...args);
      try { after(args); } catch { /* The meter never breaks a call. */ }
      return result;
    };
  };

  wrap('bufferData', args => {
    const [target, data, , srcOffset, length] = args as [number, number | ArrayBufferView | ArrayBuffer | null, number, number?, number?];
    const buffer = gl.getParameter(bufferBinding(target)) as WebGLBuffer | null;
    if (!buffer) return;
    let bytes = 0;
    if (typeof data === 'number') bytes = data;
    else if (data && ArrayBuffer.isView(data)) {
      const element = (data as unknown as { BYTES_PER_ELEMENT?: number }).BYTES_PER_ELEMENT ?? 1;
      bytes = length ? length * element : data.byteLength - (srcOffset ?? 0) * element;
    } else if (data) bytes = (data as ArrayBuffer).byteLength;
    buffers.set(buffer, bytes);
    notePeak();
  });
  wrap('deleteBuffer', args => { buffers.delete(args[0] as WebGLBuffer); });

  wrap('texImage2D', args => {
    const target = args[0] as number;
    const level = args[1] as number;
    const internalFormat = args[2] as number;
    let width: number; let height: number; let format: number; let type: number; let image: boolean;
    if (args.length >= 8 && typeof args[3] === 'number' && typeof args[4] === 'number' && typeof args[5] === 'number') {
      [width, height] = [args[3] as number, args[4] as number];
      format = args[6] as number; type = args[7] as number;
      image = args[8] != null && typeof args[8] !== 'number';
    } else {
      format = args[3] as number; type = args[4] as number;
      [width, height] = sourceSize(args[5]);
      image = true;
    }
    setLevel(boundTexture(target), `${target}:${level}`, width * height * texelBytes(gl, internalFormat, format, type), image);
    if (level === 0) noteSize(boundTexture(target), `${width}x${height} ${hex(internalFormat)}`);
  });
  wrap('texImage3D', args => {
    const [target, level, internalFormat, width, height, depth, , format, type, source] = args as number[];
    setLevel(boundTexture(target), `${target}:${level}`, width * height * depth * texelBytes(gl, internalFormat, format, type), source != null && typeof source !== 'number');
  });
  wrap('texStorage2D', args => {
    const [target, levels, internalFormat, width, height] = args as number[];
    const faces = target === gl.TEXTURE_CUBE_MAP ? 6 : 1;
    let bytes = 0;
    for (let level = 0; level < levels; level++) bytes += Math.max(1, width >> level) * Math.max(1, height >> level) * texelBytes(gl, internalFormat);
    setLevel(boundTexture(target), 'storage', bytes * faces, false);
    noteSize(boundTexture(target), `${width}x${height}${faces > 1 ? ' cube' : ''} ${hex(internalFormat)}`);
  });
  wrap('texStorage3D', args => {
    const [target, levels, internalFormat, width, height, depth] = args as number[];
    let bytes = 0;
    for (let level = 0; level < levels; level++) bytes += Math.max(1, width >> level) * Math.max(1, height >> level) * depth * texelBytes(gl, internalFormat);
    setLevel(boundTexture(target), 'storage', bytes, false);
    noteSize(boundTexture(target), `${width}x${height}x${depth} ${hex(internalFormat)}`);
  });
  // An upload into storage made by texStorage2D: the texture holds an image from then on.
  wrap('texSubImage2D', args => {
    const texture = boundTexture(args[0] as number);
    const entry = texture ? textures.get(texture) : undefined;
    if (entry) entry.image = true;
  });
  wrap('compressedTexImage2D', args => {
    const [target, level] = args as number[];
    const data = args[6] as ArrayBufferView | null;
    setLevel(boundTexture(target), `${target}:${level}`, data?.byteLength ?? 0, true);
  });
  wrap('generateMipmap', args => {
    const target = args[0] as number;
    const texture = boundTexture(target);
    const entry = texture ? textures.get(texture) : undefined;
    if (!entry) return;
    for (const [key, bytes] of [...entry.levels]) if (key.endsWith(':0')) entry.levels.set(`${key}:mips`, Math.round(bytes / 3));
    notePeak();
  });
  wrap('deleteTexture', args => { textures.delete(args[0] as WebGLTexture); });

  const storeRenderbuffer = (samples: number, internalFormat: number, width: number, height: number) => {
    const renderbuffer = gl.getParameter(gl.RENDERBUFFER_BINDING) as WebGLRenderbuffer | null;
    if (!renderbuffer) return;
    renderbufferSizes.set(renderbuffer, `buffer ${width}x${height} ${hex(internalFormat)} msaa ${samples}`);
    renderbuffers.set(renderbuffer, width * height * texelBytes(gl, internalFormat) * Math.max(1, samples));
    notePeak();
  };
  wrap('renderbufferStorage', args => { const [, internalFormat, width, height] = args as number[]; storeRenderbuffer(1, internalFormat, width, height); });
  wrap('renderbufferStorageMultisample', args => { const [, samples, internalFormat, width, height] = args as number[]; storeRenderbuffer(samples, internalFormat, width, height); });
  wrap('deleteRenderbuffer', args => { renderbuffers.delete(args[0] as WebGLRenderbuffer); });

  return {
    report() {
      let bufferBytes = 0; let images = 0; let targets = 0; let renderbufferBytes = 0;
      for (const bytes of buffers.values()) bufferBytes += bytes;
      for (const texture of textures.values()) {
        let sum = 0;
        for (const bytes of texture.levels.values()) sum += bytes;
        if (texture.image) images += sum; else targets += sum;
      }
      for (const bytes of renderbuffers.values()) renderbufferBytes += bytes;
      const groups = new Map<string, { count: number; bytes: number }>();
      const add = (name: string, bytes: number) => { const group = groups.get(name) ?? { count: 0, bytes: 0 }; group.count++; group.bytes += bytes; groups.set(name, group); };
      for (const texture of textures.values()) add(`${texture.image ? 'image' : 'target'} ${texture.size ?? '?'}`, [...texture.levels.values()].reduce((sum, bytes) => sum + bytes, 0));
      for (const [buffer, bytes] of renderbuffers) add(renderbufferSizes.get(buffer) ?? 'buffer ?', bytes);
      const largest = Object.fromEntries([...groups].sort(([, a], [, b]) => b.bytes - a.bytes).slice(0, 24).map(([name, { count, bytes }]) => [`${count} x ${name}`, bytes]));
      return {
        largest,
        buffers: bufferBytes, images, targets, renderbuffers: renderbufferBytes, total: bufferBytes + images + targets + renderbufferBytes,
        counts: { buffers: buffers.size, textures: textures.size, renderbuffers: renderbuffers.size }, peak,
      };
    },
  };
}
