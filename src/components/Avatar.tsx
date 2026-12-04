import type { TeamMember } from '../types';

export function Avatar({ m, size = 34 }: { m?: TeamMember; size?: number }) {
  return (
    <span className="avatar" style={{ background: m?.color ?? '#ccc', width: size, height: size, fontSize: size * 0.48 }}>
      {m?.display_name?.[0] ?? '?'}
    </span>
  );
}
