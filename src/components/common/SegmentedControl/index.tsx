import * as s from './style.css';

interface Option<T extends string> {
  value: T;
  label: string;
  title?: string;
}

interface Props<T extends string> {
  options: readonly Option<T>[];
  value: T;
  onChange: (value: T) => void;
  label?: string;
}

const SegmentedControl = <T extends string>({
  options,
  value,
  onChange,
  label,
}: Props<T>) => (
  <div className={s.field}>
    {label && <span className={s.label}>{label}</span>}
    <div className={s.track} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className={option.value === value ? s.itemSelected : s.item}
          aria-pressed={option.value === value}
          title={option.title}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
    </div>
  </div>
);

export default SegmentedControl;
