/** The synthesis thread (dist/audio-worker.js): makes sounds and music away from the thread that draws the race. */
import { createRenderer, type Request } from './render';

const thread = self as unknown as { onmessage: (event: MessageEvent<Request & { id: number }>) => void; postMessage(message: unknown, transfer?: Transferable[]): void };
const render = createRenderer();
thread.onmessage = ({ data }) => {
  try {
    const channels = render(data);
    thread.postMessage({ id: data.id, channels }, channels.map(channel => channel.buffer));
  } catch (error) {
    thread.postMessage({ id: data.id, error: String(error) });
  }
};
