import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { fitCrop, positionCrop, resizeCrop, type Crop, type ImageInfo } from '../domain/imageCrop';
import { api } from '../utils/editorApi';
import { uploadImage } from '../utils/markdownImages';
import './ImageCropper.scss';

type Editing = { id: string; info: ImageInfo };
type Props = { source: string | File; onSelect: (id: string) => void };

async function load(source: string | File): Promise<Editing> {
  const id = typeof source === 'string' ? source : (await uploadImage(source)).slice('/media/'.length, -'.webp'.length);
  return { id, info: await api<ImageInfo>('imageInfo', { id }) };
}

async function download(id: string) {
  const { data, format } = await api<{ data: string; format: string }>('imageOriginal', { id });
  const bytes = Uint8Array.from(atob(data), character => character.charCodeAt(0));
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/octet-stream' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'original-' + id.slice(0, 12) + '.' + format;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const ratios = { 'Свободно': 0, '1:1': 1, '4:5': 4 / 5, '3:2': 3 / 2, '16:9': 16 / 9 };

export function CropButton({ source, onSelect }: Props) {
  const [request, setRequest] = useState<Promise<Editing>>();
  return <>
    <button type="button" className="crop-button" onClick={() => setRequest(load(source))}>
      {typeof source === 'string' ? 'Кадрировать' : 'Загрузить и кадрировать'}
    </button>
    {request && <ImageCropper request={request} close={() => setRequest(undefined)} onSelect={onSelect} />}
  </>;
}

function ImageCropper({ request, close, onSelect }: Omit<Props, 'source'> & { request: Promise<Editing>; close: () => void }) {
  const modal = useRef<HTMLDialogElement>(null);
  const [editing, setEditing] = useState<Editing>();
  const [error, report] = useState('');
  const [busy, setBusy] = useState(false);
  const [ratio, setRatio] = useState(0);
  const [crop, setCrop] = useState<Crop>();
  const drag = useRef<{ x: number; y: number; crop: Crop }>(null);

  useEffect(() => {
    const dialog = modal.current!;
    dialog.showModal();
    request.then(image => {
      setEditing(image);
      setCrop(image.info.crop);
    }).catch(error => report(error.message));
    return () => dialog.close();
  }, [request]);

  async function perform(action: 'cropImage' | 'imageOriginal') {
    if (!editing || busy) return;
    setBusy(true);
    report('');
    try {
      if (action === 'imageOriginal') await download(editing.id);
      else {
        onSelect(await api<string>(action, { id: editing.id, crop }));
        close();
      }
    } catch (error) {
      report(error instanceof Error ? error.message : 'Не удалось обработать фотографию.');
    } finally { setBusy(false); }
  }

  const info = editing?.info;
  const canDownload = document.documentElement.dataset.role !== 'editor';
  function move(event: PointerEvent<HTMLDivElement>) {
    if (!drag.current || !info || !event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const { x, y, crop } = drag.current;
    const rect = event.currentTarget.getBoundingClientRect();
    setCrop(positionCrop(info, { ...crop,
      left: crop.left + (event.clientX - x) * info.width / rect.width,
      top: crop.top + (event.clientY - y) * info.height / rect.height,
    }));
  }
  const maxWidth = info && ratio ? fitCrop(info, ratio).width : info?.width;

  return <dialog className="image-cropper" aria-label="Кадрирование" ref={modal}
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <div className="crop-heading">
      <h2>Кадрирование</h2>
      <button type="button" disabled={busy} onClick={close}>Закрыть</button>
    </div>
    {error && <p role="alert">{error}</p>}
    {!info && !error && <p role="status">Готовим изображение…</p>}
    {info && crop && <fieldset disabled={busy}>
      <p>{info.original ? 'Оригинал' : 'Только веб-версия'} · {info.width} × {info.height} пикс.
        {info.original && canDownload && <button type="button" onClick={() => perform('imageOriginal')}>Скачать оригинал</button>}
      </p>
      <div className="crop-stage" style={{ aspectRatio: info.width / info.height, width: 'min(100%, ' + 36 * info.width / info.height + 'svh)' }}
        onPointerDown={event => {
          if (event.button !== 0 || !event.isPrimary) return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { x: event.clientX, y: event.clientY, crop };
        }} onPointerMove={move} onLostPointerCapture={() => { drag.current = null; }}>
        <img src={'/admin/media/' + info.preview + '.webp'} alt="Исходная фотография с выбранной областью" draggable={false}
          onError={() => report('Не удалось открыть фото. Закройте окно и повторите попытку.')} />
        <div style={{ left: crop.left / info.width * 100 + '%', top: crop.top / info.height * 100 + '%',
          width: crop.width / info.width * 100 + '%', height: crop.height / info.height * 100 + '%' }} />
      </div>
      <p>Перетащите рамку или настройте кадр ползунками.</p>
      <div className="crop-ratios">
        {Object.entries(ratios).map(([label, value]) => <button type="button" key={label} aria-pressed={ratio === value}
          onClick={() => {
            setRatio(value);
            if (value) setCrop(resizeCrop(info, crop, fitCrop(info, value)));
          }}>{label}</button>)}
        <button type="button" onClick={() => {
          setRatio(0);
          setCrop({ left: 0, top: 0, width: info.width, height: info.height });
        }}>Весь кадр</button>
      </div>
      <div className="crop-sliders">
        <label>Ширина · {crop.width}
          <input type="range" min={1} max={maxWidth} value={crop.width} onChange={event => {
            const width = event.target.valueAsNumber;
            const height = ratio ? Math.min(info.height, Math.max(1, Math.round(width / ratio))) : crop.height;
            setCrop(resizeCrop(info, crop, { width, height }));
          }} />
        </label>
        <label>Высота · {crop.height}
          <input type="range" min={1} max={info.height} value={crop.height} disabled={!!ratio}
            onChange={event => setCrop(resizeCrop(info, crop, { width: crop.width, height: event.target.valueAsNumber }))} />
        </label>
        <label>Слева · {crop.left}
          <input type="range" min={0} max={info.width - crop.width} value={crop.left} disabled={info.width === crop.width}
            onChange={event => setCrop({ ...crop, left: event.target.valueAsNumber })} />
        </label>
        <label>Сверху · {crop.top}
          <input type="range" min={0} max={info.height - crop.height} value={crop.top} disabled={info.height === crop.height}
            onChange={event => setCrop({ ...crop, top: event.target.valueAsNumber })} />
        </label>
      </div>
      <div className="crop-actions">
        <small>Сохранённые статьи останутся без изменений.</small>
        <button type="button" className="primary" onClick={() => perform('cropImage')}>
          {busy ? 'Подождите…' : 'Выбрать кадр'}
        </button>
      </div>
    </fieldset>}
  </dialog>;
}
