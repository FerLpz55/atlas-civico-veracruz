import type { CSSProperties } from 'react';
import {
  Add20Regular,
  ArrowLeft20Regular,
  Building20Filled,
  Building20Regular,
  BuildingFactory20Filled,
  BuildingFactory20Regular,
  Calendar20Filled,
  Calendar20Regular,
  Call20Filled,
  Call20Regular,
  Camera20Regular,
  Checkmark20Regular,
  ChevronLeft20Regular,
  ChevronRight20Regular,
  Cloud20Filled,
  Cloud20Regular,
  CompassNorthwest20Regular,
  CursorClick20Regular,
  Dismiss20Regular,
  Drag20Regular,
  Drop20Filled,
  Drop20Regular,
  Flag20Filled,
  Flag20Regular,
  Layer20Regular,
  Location20Filled,
  Location20Regular,
  Map20Filled,
  Map20Regular,
  MountainTrail20Regular,
  MusicNote220Filled,
  MusicNote220Regular,
  MyLocation20Regular,
  Open20Regular,
  QuestionCircle20Regular,
  Road20Filled,
  Road20Regular,
  Search20Regular,
  Share20Regular,
  WeatherSnowflake20Regular,
  Star20Filled,
  Star20Regular,
  Subtract20Regular,
  TreeEvergreen20Filled,
  TreeEvergreen20Regular,
  VehicleCar20Filled,
  VehicleCar20Regular,
  Warning20Filled,
  Warning20Regular,
  WeatherFog20Filled,
  WeatherFog20Regular,
  WeatherRain20Filled,
  WeatherRain20Regular,
  WeatherSunny20Filled,
  WeatherSunny20Regular,
  Wrench20Filled,
  Wrench20Regular,
  type FluentIcon,
} from '@fluentui/react-icons';

const ICON_MAP: Record<string, { line: FluentIcon; fill: FluentIcon }> = {
  search: { line: Search20Regular, fill: Search20Regular },
  arrow_back: { line: ArrowLeft20Regular, fill: ArrowLeft20Regular },
  close: { line: Dismiss20Regular, fill: Dismiss20Regular },
  open_in_new: { line: Open20Regular, fill: Open20Regular },
  chevron_left: { line: ChevronLeft20Regular, fill: ChevronLeft20Regular },
  chevron_right: { line: ChevronRight20Regular, fill: ChevronRight20Regular },
  add: { line: Add20Regular, fill: Add20Regular },
  remove: { line: Subtract20Regular, fill: Subtract20Regular },
  check: { line: Checkmark20Regular, fill: Checkmark20Regular },
  share: { line: Share20Regular, fill: Share20Regular },
  help: { line: QuestionCircle20Regular, fill: QuestionCircle20Regular },
  location_on: { line: Location20Regular, fill: Location20Filled },
  map: { line: Map20Regular, fill: Map20Filled },
  location_city: { line: Building20Regular, fill: Building20Filled },
  construction: { line: Wrench20Regular, fill: Wrench20Filled },
  my_location: { line: MyLocation20Regular, fill: MyLocation20Regular },
  explore: { line: CompassNorthwest20Regular, fill: CompassNorthwest20Regular },
  layers: { line: Layer20Regular, fill: Layer20Regular },
  open_with: { line: Drag20Regular, fill: Drag20Regular },
  touch_app: { line: CursorClick20Regular, fill: CursorClick20Regular },
  photo_camera: { line: Camera20Regular, fill: Camera20Regular },
  terrain: { line: MountainTrail20Regular, fill: MountainTrail20Regular },
  rainy: { line: WeatherRain20Regular, fill: WeatherRain20Filled },
  cloud: { line: Cloud20Regular, fill: Cloud20Filled },
  foggy: { line: WeatherFog20Regular, fill: WeatherFog20Filled },
  wb_sunny: { line: WeatherSunny20Regular, fill: WeatherSunny20Filled },
  water_drop: { line: Drop20Regular, fill: Drop20Filled },
  route: { line: Road20Regular, fill: Road20Filled },
  account_balance: { line: Building20Regular, fill: Building20Filled },
  factory: { line: BuildingFactory20Regular, fill: BuildingFactory20Filled },
  park: { line: TreeEvergreen20Regular, fill: TreeEvergreen20Filled },
  flag: { line: Flag20Regular, fill: Flag20Filled },
  celebration: { line: Star20Regular, fill: Star20Filled },
  calendar_month: { line: Calendar20Regular, fill: Calendar20Filled },
  music_note: { line: MusicNote220Regular, fill: MusicNote220Filled },
  ac_unit: { line: WeatherSnowflake20Regular, fill: WeatherSnowflake20Regular },
  warning: { line: Warning20Regular, fill: Warning20Filled },
  call: { line: Call20Regular, fill: Call20Filled },
  directions_car: { line: VehicleCar20Regular, fill: VehicleCar20Filled },
};

interface IconProps {
  name: string;
  size?: number;
  filled?: boolean;
  className?: string;
  style?: CSSProperties;
  'aria-hidden'?: boolean | 'true' | 'false';
}

export function Icon({
  name,
  size = 18,
  filled = false,
  className = '',
  style,
  'aria-hidden': ariaHidden = true,
}: IconProps) {
  const entry = ICON_MAP[name];
  if (!entry) return null;
  const Comp = filled ? entry.fill : entry.line;
  return (
    <Comp
      aria-hidden={ariaHidden}
      className={`ms-icon ${className}`.trim()}
      style={{ width: size, height: size, ...style }}
    />
  );
}
