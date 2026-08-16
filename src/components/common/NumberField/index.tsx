import * as s from './style.css';

interface Props {
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  suffix?: string;
  hint?: string;
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const NumberField = ({
  label,
  value,
  min,
  max,
  onChange,
  suffix,
  hint,
}: Props) => {
  const step = (delta: number) => onChange(clamp(value + delta, min, max));

  return (
    <div className={s.field}>
      <span className={s.label}>
        {label}
        {hint && <em className={s.hint}>{hint}</em>}
      </span>

      <div className={s.control}>
        <button
          type="button"
          className={s.step}
          onClick={() => step(-1)}
          disabled={value <= min}
          aria-label={`${label} 줄이기`}
        >
          −
        </button>

        <span className={s.value}>
          {value}
          {suffix && <em className={s.suffix}>{suffix}</em>}
        </span>

        <button
          type="button"
          className={s.step}
          onClick={() => step(1)}
          disabled={value >= max}
          aria-label={`${label} 늘리기`}
        >
          +
        </button>
      </div>
    </div>
  );
};

export default NumberField;
