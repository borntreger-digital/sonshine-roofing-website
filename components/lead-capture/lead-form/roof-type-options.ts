export type RoofTypeValue = 'shingle' | 'metal' | 'tile' | 'flat';

type RoofTypeOption = {
  value: RoofTypeValue;
  label: string;
  imageSrc: string;
};

export const ROOF_TYPE_OPTIONS: RoofTypeOption[] = [
  {
    value: 'shingle',
    label: 'Shingle',
    imageSrc: 'static:dark-shingle-roof-home',
  },
  {
    value: 'metal',
    label: 'Metal',
    imageSrc: 'static:standing-seam-metal-roof-home',
  },
  {
    value: 'tile',
    label: 'Tile',
    imageSrc: 'static:red-tile-roof-home',
  },
  {
    value: 'flat',
    label: 'Flat',
    imageSrc: 'static:light-colored-flat-roof',
  },
];

export function getRoofTypeLabel(value: RoofTypeValue | ''): string | null {
  if (!value) return null;
  const option = ROOF_TYPE_OPTIONS.find((item) => item.value === value);
  return option?.label ?? null;
}
