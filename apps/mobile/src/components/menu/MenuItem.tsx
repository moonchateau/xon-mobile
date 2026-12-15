/** Port of `MenuItem` (screens/player/Profil.jsx) — icon, label, optional sub-label and chevron; the Brand profile reuses it. */
import { ChevronRight } from 'lucide-react-native';
import type { ReactNode } from 'react';

import { Grow, Ic, ListIc, ListItem, Txt, type IconComponent } from '@/components/ui';
import type { ColorName } from '@/theme/tokens';

export function MenuItem({
  icon,
  label,
  sub,
  onPress,
  color = 'ink2',
  bg = 'surface2',
  danger,
  right,
}: {
  icon: IconComponent;
  label: string;
  sub?: ReactNode;
  onPress?: () => void;
  color?: ColorName;
  bg?: ColorName;
  danger?: boolean;
  right?: ReactNode;
}) {
  return (
    <ListItem onPress={onPress}>
      <ListIc icon={icon} iconSize={18} bg={danger ? 'danger50' : bg} color={danger ? 'danger' : color} />
      <Grow>
        <Txt v="small" w={700} color={danger ? 'danger' : undefined}>
          {label}
        </Txt>
        {sub ? (
          <Txt v="xs" color="muted" strut>
            {sub}
          </Txt>
        ) : null}
      </Grow>
      {right ?? (!danger ? <Ic icon={ChevronRight} size={18} color="muted" /> : null)}
    </ListItem>
  );
}
