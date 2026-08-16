import * as s from './style.css';

interface Props {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  description?: string;
}

const Switch = ({ label, checked, onChange, description }: Props) => (
  <label className={s.row} title={description}>
    <input
      type="checkbox"
      className={s.input}
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
    <span className={checked ? s.trackOn : s.track} aria-hidden>
      <span className={checked ? s.thumbOn : s.thumb} />
    </span>
    <span className={s.label}>{label}</span>
  </label>
);

export default Switch;
