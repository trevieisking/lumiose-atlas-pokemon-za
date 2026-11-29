// The bundled Flite voice renders public guide text entirely in this worker.
const modelURL = new URL('./assets/atlas/read-aloud/flite-slt.wasm', import.meta.url);
let worker;
let request = 0;
const pending = new Map();

export function synthesizeGuideAudio(text) {
  if (!worker) {
    const instance = new Worker(import.meta.url, { type: 'module' });
    worker = instance;
    instance.onmessage = ({ data }) => {
      const job = pending.get(data.id);
      if (!job) return;
      pending.delete(data.id);
      if (data.error) job.reject(new Error(data.error));
      else job.resolve(data);
    };
    instance.onerror = () => {
      if (worker !== instance) return;
      worker = undefined;
      instance.terminate();
      for (const job of pending.values()) job.reject(new Error('The local voice could not load.'));
      pending.clear();
    };
  }
  return new Promise((resolve, reject) => {
    const id = ++request;
    pending.set(id, { resolve, reject });
    worker.postMessage({ id, text });
  });
}

async function loadVoice() {
  const response = await fetch(modelURL);
  if (!response.ok) throw new Error('The local voice file is unavailable.');

  let engine;
  const badDescriptor = () => 8; // WASI EBADF. The voice has no access to files.
  const imports = {
    wasi_snapshot_preview1: {
      clock_time_get(_clock, _precision, pointer) {
        new DataView(engine.memory.buffer).setBigUint64(pointer, BigInt(Date.now()) * 1000000n, true);
        return 0;
      },
      fd_close: badDescriptor,
      fd_fdstat_get: badDescriptor,
      fd_prestat_get: badDescriptor,
      fd_prestat_dir_name: badDescriptor,
      fd_read: badDescriptor,
      fd_seek: badDescriptor,
      fd_write: badDescriptor,
      proc_exit() { throw new Error('The local voice stopped.'); },
    },
  };
  const { instance } = await WebAssembly.instantiate(await response.arrayBuffer(), imports);
  engine = instance.exports;
  engine._initialize();

  const encoder = new TextEncoder();
  return text => {
    // Normalize only the speech copy. Keep the displayed guide intact.
    const bytes = encoder.encode(text.replace(/Pokémon/gi, 'Pokemon').replace(/(\d)★/g, '$1 star').replace(/–/g, ' to '));
    const address = engine.malloc(bytes.length + 1);
    if (!address) throw new Error('The local voice is out of memory.');
    try {
      const input = new Uint8Array(engine.memory.buffer, address, bytes.length + 1);
      input.set(bytes);
      input[bytes.length] = 0;
      const length = engine.atlas_render(address);
      const sampleRate = engine.atlas_sample_rate();
      if (length <= 0 || sampleRate <= 0) throw new Error('This part could not be read.');
      const samples = new Int16Array(engine.memory.buffer, engine.atlas_samples(), length).slice();
      return { samples, sampleRate };
    } finally {
      engine.atlas_release();
      engine.free(address);
    }
  };
}

if (typeof WorkerGlobalScope !== 'undefined' && globalThis instanceof WorkerGlobalScope) {
  let render;
  globalThis.onmessage = async ({ data: { id, text } }) => {
    try {
      render ||= loadVoice();
      const synthesize = await render;
      const { samples, sampleRate } = synthesize(text);
      globalThis.postMessage({ id, samples, sampleRate }, [samples.buffer]);
    } catch {
      render = undefined;
      globalThis.postMessage({ id, error: 'The local voice could not read this part.' });
    }
  };
}
