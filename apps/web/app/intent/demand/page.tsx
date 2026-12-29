'use client';
import {useEffect} from 'react';
// The per-market demand pages are retired; the country pages took their place.
export default function LegacyRedirect() {
  useEffect(() => {window.location.replace(new URLSearchParams(window.location.search).get('lang') === 'ar' ? '/markets/ar/' : '/markets/');}, []);
  return <main className="buyer-section"/>;
}
