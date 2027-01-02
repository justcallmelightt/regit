'use client';

import {useEffect} from 'react';
import {Analytics, type BeforeSendEvent} from '@vercel/analytics/next';

import {withoutQuery} from '@/lib/recap-link';

// Recap addresses carry a GitHub username, which visit counts do not need.
const dropQuery = (event: BeforeSendEvent) => ({...event, url: withoutQuery(event.url)});

export function PageAnalytics() {
  return <Analytics beforeSend={dropQuery}/>;
}

export function VisitorAnalytics() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || navigator.doNotTrack === '1') return;
    const day = new Date().toISOString().slice(0, 10);
    const key = 'regit:visitor';
    let id: string;
    try {
      const saved = localStorage.getItem(key);
      id = saved?.startsWith(day + ':') ? saved.slice(11) : crypto.randomUUID();
      localStorage.setItem(key, day + ':' + id);
    } catch {
      return;
    }
    void fetch('/api/visitors', {
      method:'POST', body:id, keepalive:true, referrerPolicy:'no-referrer',
      credentials:'omit', headers:{'Content-Type':'text/plain'},
    }).catch(() => {});
  }, []);
  return null;
}
