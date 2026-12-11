'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import MugshotCapture from '@/components/MugshotCapture';
import { savePhoto, finishSignup } from '../actions';

export default function Camera({
  token,
  plate,
  existingUrl,
  photoNoun,
  lineup,
}: {
  token: string;
  plate: string;
  existingUrl: string | null;
  /** The theme's word for a photo: "Mugshot". */
  photoNoun: string;
  /** Dress the frame as a police line-up. */
  lineup: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const upload = useCallback((fd: FormData) => savePhoto(token, fd), [token]);

  const keep = useCallback(async () => {
    setBusy(true);
    await finishSignup(token);
  }, [token]);

  return (
    <>
      <MugshotCapture
        plate={plate}
        existingUrl={existingUrl}
        photoNoun={photoNoun}
        lineup={lineup}
        upload={upload}
        onDone={() => router.push(`/i/${token}/potluck`)}
      />

      {existingUrl ? (
        <button className="btn btn--ghost" type="button" onClick={keep} disabled={busy}>
          {busy ? 'Saving…' : 'Keep this photo & continue'}
        </button>
      ) : (
        <div className="box box--quiet">
          <p style={{ margin: 0, fontSize: 13, color: 'var(--muted-2)' }}>
            A {photoNoun.toLowerCase()} is required &mdash; use the camera or choose a photo above to finish
            signing up.
          </p>
        </div>
      )}
    </>
  );
}
