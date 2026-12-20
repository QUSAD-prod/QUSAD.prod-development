import { useEffect, useRef } from 'react';
import type { Attachment } from '../utils/markdownImages';
import { CropButton } from './ImageCropper';

function Thumbnail({ file }: { file: File }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const node = canvas.current;
    let active = true;
    createImageBitmap(file).then(image => {
      if (active && node) {
        const scale = Math.min(node.width / image.width, node.height / image.height);
        const w = image.width * scale, h = image.height * scale;
        node.getContext('2d')?.drawImage(image, (node.width - w) / 2, (node.height - h) / 2, w, h);
      }
      image.close();
    }).catch(() => { /* Server validates formats independently. */ });
    return () => { active = false; };
  }, [file]);
  return <canvas aria-hidden="true" ref={canvas} width="120" height="100" />;
}

type Props = {
  files: Attachment[];
  change: (files: Attachment[]) => void;
  insert: (files: Attachment[]) => void;
  notice: (message: string) => void;
};

export function PhotoQueue({ files, change, insert, notice }: Props) {
  const nextId = useRef(0);
  return <div className="upload">
    <label>Добавить фотографии · PNG, JPEG, WebP до 10 МБ каждая
      <input type="file" multiple accept="image/png,image/jpeg,image/webp" onChange={event => {
        const selected = Array.from(event.target.files ?? []);
        event.target.value = '';
        const accepted = selected.filter(file => file.size <= 10 * 1024 * 1024 && /^(image\/(png|jpeg|webp))$/.test(file.type));
        const skipped = selected.filter(file => !accepted.includes(file));
        change([...files, ...accepted.map(file => ({ id: nextId.current++, file, alt: '' }))]);
        notice(skipped.length ? 'Проверьте размер и формат файлов — ' + skipped.map(file => file.name).join(', ') : '');
      }} />
    </label>
    {files.length > 0 && <>
      <small>Поставьте курсор в тексте. Вставьте все фото в порядке выбора или каждое отдельно.</small>
      <ol>{files.map((item, index) => <li key={item.id}>
        {item.path ? <img src={'/admin'+item.path} width={60} alt="" /> : <Thumbnail file={item.file} />}
        <div>
          <label>{index + 1}. {item.file.name}
            <input aria-label={`Описание фото ${index + 1}`} value={item.alt} maxLength={400} placeholder="Описание для читателей"
              onChange={event => change(files.map(photo => photo === item ? { ...photo, alt: event.target.value } : photo))} />
          </label>
          {item.error && <p role="alert">{item.error}</p>}
          <button onClick={() => insert([item])}>Вставить</button>
          <CropButton source={item.path?.slice('/media/'.length, -'.webp'.length) ?? item.file}
            onSelect={id => change(files.map(photo => photo === item ?
              { ...photo, path: '/media/' + id + '.webp', error: undefined } : photo))} />
          <button onClick={() => change(files.filter(photo => photo !== item))}>Убрать</button>
        </div>
      </li>)}</ol>
      {files.length > 1 && <button className="primary" onClick={() => insert(files)}>Вставить все ({files.length})</button>}
    </>}
  </div>;
}
