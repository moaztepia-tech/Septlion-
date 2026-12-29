'use client';
import {useEffect} from 'react';
// Old request page; the flour's own page took its place (.htaccess redirects first).
export default function LegacyRedirect() {
  useEffect(() => {window.location.replace('/products/bread-flour/en/');}, []);
  return <main className="buyer-section"/>;
}
