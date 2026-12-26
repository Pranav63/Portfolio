'use client';

import { useState } from 'react';
import Image from 'next/image';
import { SOCIAL } from '@/data/portfolio';
import Footer from '@/components/ui/Footer';

const EMAIL = SOCIAL.find((item) => item.icon === 'mail').href.replace('mailto:', '');

export default function Contact() {
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [state, setState] = useState('idle');
  const [error, setError] = useState('');
  const [copyState, setCopyState] = useState('');
  const update = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
    if (state !== 'sending') setState('idle');
  };
  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
      setCopyState('Email copied');
    } catch {
      setCopyState('Select the email address to copy it, or open the email link.');
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setState('sending');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch('/api/sendEmail', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(form), signal: controller.signal });
      if (!response.ok) {
        const message = response.status === 429 ? 'Too many messages. Please try again later or use the email link.' : response.status === 400 ? 'Please check your name, email, and message, then try again.' : 'Your message could not be sent. Please try again or use the email link.';
        throw new Error(message);
      }
      setState('sent');
      setForm({ name: '', email: '', message: '' });
    } catch (err) {
      setError(err.name === 'AbortError' ? 'Sending took too long. Your message is still here; please try again or email directly.' : err.message === 'Failed to fetch' ? 'Connection failed. Your message is still here; please try again or email directly.' : err.message);
      setState('error');
    } finally {
      window.clearTimeout(timeout);
    }
  };

  return (
    <section id="contact" className="contact">
      <div className="shell contact-grid">
        <div className="contact-copy">
          <h2 data-split>Let&apos;s talk applied AI.</h2>
          <p>Have a research question, an engineering challenge, or a collaboration in mind? Tell me a little about it.</p>
          <div className="contact-email">
            <a className="link" href={`mailto:${EMAIL}`}>{EMAIL}</a>
            <button type="button" className="button button--quiet button--small" onClick={copyEmail}>{copyState === 'Email copied' ? 'Copied' : 'Copy'}</button>
          </div>
          <p className="copy-status" role="status">{copyState}</p>
          <a className="contact-person" href="/about">
            <Image src="/pranav-avatar.jpg" alt="" width={480} height={480} sizes="104px" />
            <span><strong>Pranav Arora</strong>Applied AI Scientist, Inception42</span>
          </a>
        </div>

        <form className="contact-form" onSubmit={submit} aria-busy={state === 'sending'}>
          <label><span>Name</span><input required maxLength={120} disabled={state === 'sending'} name="name" autoComplete="name" value={form.name} onChange={update('name')} /></label>
          <label><span>Email</span><input required maxLength={254} disabled={state === 'sending'} type="email" name="email" autoComplete="email" spellCheck={false} value={form.email} onChange={update('email')} placeholder="you@company.com" /></label>
          <label><span>Message</span><textarea required maxLength={5000} disabled={state === 'sending'} rows={5} name="message" value={form.message} onChange={update('message')} placeholder="What are you working on?" /></label>
          <button className="button" type="submit" disabled={state === 'sending'}>{state === 'sending' ? 'Sending…' : 'Send message'}</button>
          {state === 'sent' && <p className="form-state" role="status">Thanks, I&apos;ll get back to you soon.</p>}
          {state === 'error' && <p className="form-state form-state--error" role="alert">{error}</p>}
        </form>
      </div>
      <Footer />
    </section>
  );
}
