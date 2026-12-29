'use client';
import {useEffect} from 'react';
// Old address of the team's requests screen.
export default function LegacyRedirect() {
  useEffect(() => {window.location.replace('/operations');}, []);
  return <main className="buyer-section"/>;
}
