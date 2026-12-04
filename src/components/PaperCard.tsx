import type { ReactNode, CSSProperties } from 'react';

interface Props {
  children: ReactNode;
  tone?: 'cream' | 'lime' | 'pink' | 'forest';
  tape?: 'l' | 'r' | 'c' | 'both' | 'none';
  tilt?: 'l' | 'r';
  className?: string;
  style?: CSSProperties;
  onClick?: () => void;
}

/** A sheet of paper stuck on with masking tape, like the game's scorecard. */
export function PaperCard({ children, tone = 'cream', tape = 'none', tilt, className = '', style, onClick }: Props) {
  const cls = ['paper', tone !== 'cream' && tone, tilt && `tilt-${tilt}`, className].filter(Boolean).join(' ');
  return (
    <div className={cls} style={style} onClick={onClick} role={onClick ? 'button' : undefined}>
      {(tape === 'l' || tape === 'both') && <i className="tape l" />}
      {(tape === 'r' || tape === 'both') && <i className="tape r" />}
      {tape === 'c' && <i className="tape c" />}
      {children}
    </div>
  );
}
