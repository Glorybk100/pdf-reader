import Svg, { Circle, Path } from 'react-native-svg';

import { colors } from '@/theme';

/** Stroke icons from the design canvas (24×24, round caps). */
const paths = {
  home: ['M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z'],
  library: ['M4 4h4v16H4zM10 4h4v16h-4zM16.5 4.5l3.5 1-3.5 14.5-3.5-1z'],
  note: ['M6 3h9l4 4v14H6z', 'M15 3v4h4M9 12h7M9 16h5'],
  settings: [
    'M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  ],
  back: ['M15 5l-7 7 7 7'],
  list: ['M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01'],
  mark: ['M6 3h12v18l-6-4-6 4z'],
  search: ['m20 20-4-4'],
  sun: ['M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5'],
  aa: ['M3 19 8 5l5 14M4.8 14h6.4M15 19v-6a3 3 0 0 1 6 0v6M15 16h6'],
  plus: ['M12 5v14M5 12h14'],
  more: [],
  quote: ['M7 17c-2 0-3-1.5-3-4 0-3 2-6 5-7M17 17c-2 0-3-1.5-3-4 0-3 2-6 5-7'],
  flame: ['M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-7 1.5 1 3 2 3 4'],
  book: ['M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z', 'M4 21V5'],
  copy: [
    'M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3',
    'M10 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2v-8a2 2 0 0 1 2 -2z',
  ],
  pen: ['M4 20h4L19 9l-4-4L4 16z'],
  speak: ['M4 9v6h4l5 4V5L8 9z', 'M16 9a4 4 0 0 1 0 6'],
  grid: [
    'M5 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z',
    'M14 4h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z',
    'M5 13h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z',
    'M14 13h5a1 1 0 0 1 1 1v5a1 1 0 0 1 -1 1h-5a1 1 0 0 1 -1 -1v-5a1 1 0 0 1 1 -1z',
  ],
  right: ['M9 5l7 7-7 7'],
  close: ['M6 6l12 12M18 6 6 18'],
  trash: ['M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3'],
  share: ['M12 3v12M7 8l5-5 5 5M5 14v6h14v-6'],
  reflow: ['M4 6h16M4 10h10M4 14h16M4 18h8'],
  chart: ['M4 20V10M10 20V4M16 20v-7M22 20H2'],
  check: ['M5 12.5 10 17l9-10'],
  page: [
    'M9 8h6M9 12h6M9 16h4',
    'M7 3h10a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2v-14a2 2 0 0 1 2 -2z',
  ],
  heart: ['M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z'],
  clock: ['M12 8v4l3 2'],
} as const;

const circles: Partial<Record<IconName, [number, number, number][]>> = {
  settings: [[12, 12, 3]],
  search: [[11, 11, 7]],
  sun: [[12, 12, 4]],
  more: [
    [5, 12, 1],
    [12, 12, 1],
    [19, 12, 1],
  ],
  clock: [[12, 12, 8]],
};

export type IconName = keyof typeof paths;

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string };

export function Icon({
  name,
  size = 22,
  color = colors.ink,
  strokeWidth = 1.7,
  fill = 'none',
}: Props) {
  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round">
      {circles[name]?.map(([cx, cy, r]) => (
        <Circle key={`${cx}-${cy}`} cx={cx} cy={cy} r={r} />
      ))}
      {(paths[name] as readonly string[]).map((d) => (
        <Path key={d} d={d} />
      ))}
    </Svg>
  );
}
