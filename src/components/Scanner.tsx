import { useEffect, useRef, useState } from 'react';
import { BarcodeDetector, prepareZXingModule } from 'barcode-detector/ponyfill';
import wasmUrl from 'zxing-wasm/reader/zxing_reader.wasm?url';

// The QR decoder is served from this site, never from a CDN: the page makes no outside requests.
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith('.wasm') ? wasmUrl : prefix + path) },
});

interface Props {
  onCode: (text: string) => void;
  onClose: () => void;
}

/** Camera view that reports every QR code it reads. Video stays on this device. */
export default function Scanner({ onCode, onClose }: Props) {
  const video = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const onCodeRef = useRef(onCode);
  onCodeRef.current = onCode;

  useEffect(() => {
    let stream: MediaStream | null = null;
    let stopped = false;
    let last = '';
    const detector = new BarcodeDetector({ formats: ['qr_code'] });

    const loop = async () => {
      if (stopped || !video.current) return;
      if (video.current.readyState >= 2) {
        try {
          const codes = await detector.detect(video.current);
          const value = codes[0]?.rawValue;
          if (value && value !== last) {
            last = value;
            onCodeRef.current(value);
          }
        } catch {
          // a frame that could not be read; try the next one
        }
      }
      setTimeout(loop, 180);
    };

    navigator.mediaDevices
      ?.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
      .then((s) => {
        if (stopped) return s.getTracks().forEach((t) => t.stop());
        stream = s;
        if (video.current) {
          video.current.srcObject = s;
          video.current.play().catch(() => {});
          setReady(true);
          loop();
        }
      })
      .catch(() => setError('The camera could not be opened. Allow camera access for this site, or paste the share code instead.'));
    if (!navigator.mediaDevices) setError('This browser cannot use the camera here. Paste the share code instead.');

    return () => {
      stopped = true;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  return (
    <div className="night mt-4 overflow-hidden rounded-2xl">
      {error ? (
        <p className="p-5">{error}</p>
      ) : (
        <div className="relative aspect-[4/3] w-full">
          <video ref={video} className="h-full w-full object-cover" muted playsInline />
          <div className="pointer-events-none absolute inset-[18%] rounded-2xl border-2 border-lamp/80" aria-hidden="true" />
          {!ready && <p className="absolute inset-0 flex items-center justify-center">Starting the camera…</p>}
        </div>
      )}
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-sm text-white/80">
        <span>Hold a share's QR code inside the frame. The video never leaves this device.</span>
        <button type="button" className="btn rounded-full bg-white/10 px-4 py-1.5 text-[#F5F7F6] hover:bg-white/20" onClick={onClose}>
          Close camera
        </button>
      </div>
    </div>
  );
}
