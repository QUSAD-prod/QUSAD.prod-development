import { useRef, useState } from 'react';
import type { ImageSize } from '../domain/imageCrop';
import { api } from '../utils/editorApi';
import { uploadImage } from '../utils/markdownImages';
import { CropButton } from './ImageCropper';

type Props = { label: string; select: (image: ImageSize & { src: string }) => void };

function ImageChoice({ id, select, crop }: Pick<Props, 'select'> & { id: string; crop: (id: string) => void }) {
  const [size, setSize] = useState<ImageSize>();
  const src = '/media/' + id + '.webp';
  return <div>
    <button type="button" disabled={!size} onClick={() => size && select({ src, ...size })}>
      <img src={'/admin' + src} alt="" loading="lazy" onLoad={({currentTarget: image}) =>
        setSize({ width: image.naturalWidth, height: image.naturalHeight })}/>
      Выбрать {size && size.width + '×' + size.height}
    </button>
    <CropButton source={id} onSelect={crop}/>
  </div>;
}

export function StudioImagePicker({ label, select }: Props) {
  const panel = useRef<HTMLDetailsElement>(null);
  const [images, list] = useState<string[]>([]);
  const [notice, report] = useState('');
  const [busy, lock] = useState(false);
  function add(id: string) {
    list(items => [id, ...items.filter(item => item !== id)]);
    report('Изображение добавлено в начало списка. Нажмите «Выбрать», чтобы вставить его.');
  }
  async function load(file?: File) {
    lock(true);
    report(file ? 'Загружаем изображение…' : 'Открываем медиатеку…');
    try {
      if (file) {
        const path = await uploadImage(file);
        add(path.slice('/media/'.length, -'.webp'.length));
      } else {
        const items = await api<string[]>('images');
        list(items);
        report(items.length ? '' : 'В медиатеке пока нет изображений.');
      }
    } catch (error) {
      report(error instanceof Error ? error.message : 'Не удалось загрузить изображение.');
    } finally { lock(false); }
  }
  return <details ref={panel} onToggle={e => { if (e.currentTarget.open && !busy) void load(); }}>
    <summary>{label}</summary>
    <fieldset disabled={busy}>
      <label>Загрузить в медиатеку<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e => {
        const file = e.target.files?.[0];
        e.target.value = '';
        if (file) void load(file);
      }}/></label>
      {notice && <p role="status">{notice}</p>}
      <div className="media-grid">{images.map(id => <ImageChoice key={id} id={id} crop={add} select={image => {
        select(image);
        if (panel.current) panel.current.open = false;
      }}/>)}</div>
    </fieldset>
  </details>;
}
