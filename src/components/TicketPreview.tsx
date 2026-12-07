import React, { useEffect, useRef, useState } from 'react';
import type { TicketAttachment } from '../types/travel';

export function TicketDocument({ file }: { file: TicketAttachment }) {
  const isImage = file.mimeType.startsWith('image/');
  const [pdfUrl, setPdfUrl] = useState<string>();
  useEffect(() => {
    if (isImage) return;
    let active = true;
    let url: string | undefined;
    fetch(file.dataUrl).then(response => response.blob()).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      setPdfUrl(url);
    }).catch(() => setPdfUrl(undefined));
    return () => {
      active = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [file.dataUrl, isImage]);

  return <>
    {isImage && <img className="mx-auto max-h-[58dvh] object-contain" src={file.dataUrl} alt={file.fileName} />}
    <div className="flex flex-wrap gap-4 py-2 text-sm text-primary">
      {pdfUrl && <a className="font-semibold underline" href={pdfUrl} target="_blank" rel="noopener noreferrer">Apri PDF originale</a>}
      <a className="underline" download={file.fileName} href={file.dataUrl}>Scarica</a>
    </div>
    {pdfUrl && <object type="application/pdf" data={pdfUrl} className="w-full h-[54dvh]" aria-label={file.fileName}>
      <p>Tocca «Apri PDF originale» per visualizzare il biglietto.</p>
    </object>}
  </>;
}

export function TicketPreview({ file, label, className }: {
  file: TicketAttachment;
  label: React.ReactNode;
  className: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  useEffect(() => {
    if (opened) dialog.current?.showModal();
  }, [opened]);
  return <>
    <button type="button" className={className} title={file.fileName} onClick={() => setOpened(true)}>{label}</button>
    {opened && <dialog ref={dialog} onClose={() => setOpened(false)} aria-label={file.fileName}
      className="m-auto w-[94vw] max-w-lg max-h-[92dvh] rounded-2xl bg-bg-card p-4 text-ink backdrop:bg-black/50">
      <div className="flex items-center justify-between gap-3">
        <h2 className="min-w-0 break-words font-semibold">{file.fileName}</h2>
        <button type="button" className="touch-target" onClick={() => dialog.current?.close()}>Chiudi</button>
      </div>
      <TicketDocument file={file} />
    </dialog>}
  </>;
}
