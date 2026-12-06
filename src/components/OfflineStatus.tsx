import React, { useEffect, useState } from 'react';

export function OfflineStatus() {
  const [status, setStatus] = useState('Verifica offline in corso…');
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) {
      setStatus('Offline disponibile nella versione installabile');
      return;
    }
    let disposed = false;
    let port: MessagePort | undefined;
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      clearTimeout(timer);
      port?.close();
      if (disposed) return;
      const worker = navigator.serviceWorker.controller;
      timer = setTimeout(() => setStatus('Offline da verificare · riapri con la rete'), 15000);
      if (!worker) return;
      const channel = new MessageChannel();
      port = channel.port1;
      port.onmessage = event => {
        clearTimeout(timer);
        setStatus(event.data === true ? 'Offline pronto · itinerario e guide' : 'Download offline incompleto');
        port?.close();
      };
      worker.postMessage('offline-status', [channel.port2]);
    }
    check();
    navigator.serviceWorker.addEventListener('controllerchange', check);
    return () => {
      disposed = true;
      clearTimeout(timer);
      port?.close();
      navigator.serviceWorker.removeEventListener('controllerchange', check);
    };
  }, []);
  return <p role="status" className="text-xs text-[#5C524D]">{status}</p>;
}
