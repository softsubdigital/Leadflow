'use client';
import { useState } from 'react';

export default function PasswordField({ id = 'password', name = 'password', label = 'Password', auto = 'current-password', minLength }: { id?: string; name?: string; label?: string; auto?: string; minLength?: number }) {
  const [show, setShow] = useState(false);
  return (
    <>
      <label htmlFor={id}>{label}</label>
      <input id={id} name={name} type={show ? 'text' : 'password'} required minLength={minLength} autoComplete={auto} />
      <label className="chk small"><input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show password</label>
    </>
  );
}
