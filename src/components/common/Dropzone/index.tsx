import { useRef, useState } from 'react';
import { ACCEPTED_EXTENSIONS } from '@/constants';
import * as s from './style.css';

interface Props {
  onSelect: (file: File) => void;
  busy?: boolean;
  status?: string;
  error?: string;
  compact?: boolean;
}

const Dropzone = ({ onSelect, busy, status, error, compact }: Props) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event: React.DragEvent) => {
    event.preventDefault();
    setDragging(false);

    const file = event.dataTransfer.files[0];
    if (file) onSelect(file);
  };

  return (
    <div
      className={[
        compact ? s.zoneCompact : s.zone,
        dragging ? s.dragging : '',
        busy ? s.busy : '',
      ]
        .filter(Boolean)
        .join(' ')}
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        className={s.input}
        accept={ACCEPTED_EXTENSIONS.join(',')}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) onSelect(file);
          // 같은 파일을 다시 골라도 change 가 뜨도록 값을 비운다.
          event.target.value = '';
        }}
      />

      <p className={s.title}>
        {busy ? (status ?? '읽는 중…') : 'PDF나 Word 파일을 여기에 놓으세요'}
      </p>

      {!busy && (
        <button
          type="button"
          className={s.pick}
          onClick={() => inputRef.current?.click()}
        >
          파일 선택
        </button>
      )}

      <p className={error ? s.error : s.hint}>
        {error ?? '.pdf · .docx · 파일은 브라우저 안에서만 처리됩니다'}
      </p>
    </div>
  );
};

export default Dropzone;
