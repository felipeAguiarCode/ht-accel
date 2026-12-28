/**
 * The game's side of the synthesis thread (R425). Effects and music each have a thread, so a race's effects never wait
 * behind a song; an idle thread is closed and its memory freed. Without threads the same code runs here.
 */
import type { Samples } from './dsp';
import type { Request } from './render';

interface Lane { worker: Worker | null; waiting: Map<number, { request: Request; done(channels: Samples[]): void; failed(error: Error): void }>; idle: ReturnType<typeof setTimeout> | undefined }

/** An unused thread closes after this long (ms). */
const IDLE = { sound: 8000, piece: 45000 } as const;
const lanes: Record<Request['kind'], Lane> = {
  sound: { worker: null, waiting: new Map(), idle: undefined },
  piece: { worker: null, waiting: new Map(), idle: undefined },
};
let serial = 0;
let threads = typeof Worker === 'function' && typeof document !== 'undefined';
let local: Promise<(request: Request) => Samples[]> | undefined;

const here = (request: Request) => (local ??= import('./render').then(module => module.createRenderer())).then(render => render(request));

/** The worker of this build: it carries the same `?v=` as the game script. */
function workerUrl(): URL {
  const script = document.querySelector<HTMLScriptElement>('script[src*="game.js"]');
  return new URL(`audio-worker.js${script ? new URL(script.src).search : ''}`, document.baseURI);
}

function close(lane: Lane): void {
  clearTimeout(lane.idle);
  lane.worker?.terminate();
  lane.worker = null;
}

function open(lane: Lane, kind: Request['kind']): Worker {
  const worker = new Worker(workerUrl(), { type: 'module' });
  const settle = (id: number) => {
    const job = lane.waiting.get(id);
    lane.waiting.delete(id);
    if (!lane.waiting.size) lane.idle = setTimeout(() => close(lane), IDLE[kind]);
    return job;
  };
  worker.onmessage = ({ data }: MessageEvent<{ id: number; channels?: Samples[]; error?: string }>) => {
    const job = settle(data.id);
    if (data.channels) job?.done(data.channels); else job?.failed(new Error(data.error));
  };
  worker.onerror = event => {
    // The thread could not start: the rest is made on this one.
    event.preventDefault();
    threads = false;
    const jobs = [...lane.waiting.values()];
    lane.waiting.clear();
    close(lane);
    for (const job of jobs) here(job.request).then(job.done, job.failed);
  };
  return worker;
}

export function synthesize(request: Request): Promise<Samples[]> {
  if (!threads) return here(request);
  const lane = lanes[request.kind], id = ++serial;
  clearTimeout(lane.idle);
  return new Promise((done, failed) => {
    lane.waiting.set(id, { request, done, failed });
    (lane.worker ??= open(lane, request.kind)).postMessage({ ...request, id });
  });
}

/** The samples as something the audio graph can play. */
export async function synthesizeBuffer(context: BaseAudioContext, request: Request): Promise<AudioBuffer> {
  const channels = await synthesize(request), buffer = context.createBuffer(channels.length, channels[0].length, 44100);
  channels.forEach((channel, index) => buffer.copyToChannel(channel, index));
  return buffer;
}
