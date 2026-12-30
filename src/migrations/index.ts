import * as contacts from "./20261230_160000";
import * as ramadan from "./20261230_120000";
import * as migration_20260712_195239 from './20260712_195239';
import * as migration_20260828_143656 from './20260828_143656';
import * as migration_20260830_193325 from './20260830_193325';
import * as migration_20261024_090500 from './20261024_090500';

export const migrations = [
  {
    up: migration_20260712_195239.up,
    down: migration_20260712_195239.down,
    name: '20260712_195239',
  },
  {
    up: migration_20260828_143656.up,
    down: migration_20260828_143656.down,
    name: '20260828_143656',
  },
  {
    up: migration_20260830_193325.up,
    down: migration_20260830_193325.down,
    name: '20260830_193325',
  },
  {
    up: migration_20261024_090500.up,
    down: migration_20261024_090500.down,
    name: '20261024_090500',
  },
  { ...ramadan, name: "20261230_120000" },
  { ...contacts, name: "20261230_160000" },
];
