'use client';

import { useFormStatus } from 'react-dom';

export default function JoinButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn--inline" type="submit" disabled={pending}>
      {pending ? 'Saving…' : label}
    </button>
  );
}
