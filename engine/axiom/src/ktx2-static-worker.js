/**
 * Stock KTX2Loader starts its worker from a blob: URL and its transcoder uses `new Function`; the casino
 * CSP blocks both. deploy/build-engine.mjs writes an eval-free copy of that worker to a static same-origin
 * file, and this makes a KTX2Loader start that file instead.
 */
export function useStaticWorker(ktx2, { worker, wasm }) {
  ktx2.init = function init() {
    if (!this.transcoderPending) {
      this.transcoderPending = fetch(wasm).then(async (response) => {
        if (!response.ok) throw Error('basis_transcoder.wasm: HTTP ' + response.status);
        this.transcoderBinary = await response.arrayBuffer();
        this.workerPool.setWorkerCreator(() => {
          const w = new Worker(worker);
          const transcoderBinary = this.transcoderBinary.slice(0);
          w.postMessage({ type: 'init', config: this.workerConfig, transcoderBinary }, [transcoderBinary]);
          return w;
        });
      });
    }
    return this.transcoderPending;
  };
  // Stock dispose() decrements a shared loader count that only its own init() increments.
  const dispose = ktx2.dispose.bind(ktx2);
  ktx2.dispose = () => { if (ktx2.transcoderPending) dispose(); else ktx2.workerPool.dispose(); return ktx2; };
  return ktx2;
}
