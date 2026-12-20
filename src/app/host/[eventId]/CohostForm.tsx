'use client';

import { useEffect, useRef } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { addCohost } from './cohostActions';
import type { HostState } from '../actions';

function Submit() {
  const { pending } = useFormStatus();
  return (
    <button className="btn btn--quiet btn--inline" type="submit" disabled={pending}>
      {pending ? 'ADDING…' : 'ADD COHOST'}
    </button>
  );
}

export default function CohostForm({ eventId }: { eventId: string }) {
  const [state, formAction] = useFormState<HostState, FormData>(addCohost.bind(null, eventId), {});
  const nameRef = useRef<HTMLInputElement>(null);

  // Clear only the name that was just added, so a second name typed
  // while the first is in flight isn't wiped. See DoorRegister.
  useEffect(() => {
    if (state.error || !state.added) return;
    const input = nameRef.current;
    if (input && input.value.trim() === state.added.trim()) input.value = '';
  }, [state]);

  return (
    <form action={formAction} className="cohost-form">
      <div className="cohost-form__row">
        <div className="cohost-form__name">
          <label className="field" htmlFor="cohost_name">
            Cohost&rsquo;s name
          </label>
          <input
            ref={nameRef}
            id="cohost_name"
            name="cohost_name"
            type="text"
            maxLength={60}
            autoComplete="off"
            style={{ marginBottom: 0 }}
            required
          />
        </div>
        <Submit />
      </div>
      {state.error ? (
        <p className="error" role="alert" style={{ margin: '12px 0 0' }}>
          {state.error}
        </p>
      ) : state.notice ? (
        <p className="small" role="status" style={{ margin: '12px 0 0' }}>
          {state.notice}
        </p>
      ) : null}
    </form>
  );
}
