import { Txt } from './Txt';

/** `.logo` — "XON" in Silkscreen bold, yellow. */
export function Logo({ size = 28 }: { size?: number }) {
  return (
    <Txt v="logo" size={size} color="primary">
      XON
    </Txt>
  );
}
