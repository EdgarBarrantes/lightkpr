import { prepareZXingModule } from 'barcode-detector/ponyfill';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// The QR decoder is served from this site (or inlined in the downloaded copy), never from a CDN:
// the page makes no outside requests.
const overrides = { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) };
prepareZXingModule({ overrides });

/** Fetches and compiles the decoder now, so scanning still works if the network goes away. */
export function warmUp() {
  return prepareZXingModule({ overrides, fireImmediately: true });
}
