import type { ReactNode } from 'react';
import * as s from './style.css';

type Variant = 'primary' | 'secondary' | 'ghost';

interface Props {
  children: ReactNode;
  onClick?: () => void;
  variant?: Variant;
  disabled?: boolean;
  full?: boolean;
  title?: string;
}

const Button = ({
  children,
  onClick,
  variant = 'secondary',
  disabled,
  full,
  title,
}: Props) => (
  <button
    type="button"
    className={`${s.base[variant]} ${full ? s.full : ''}`}
    onClick={onClick}
    disabled={disabled}
    title={title}
  >
    {children}
  </button>
);

export default Button;
