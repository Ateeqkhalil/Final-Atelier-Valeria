
import { AspectRatio, Option } from './types';

export const IMAGE_COUNTS: number[] = [2, 4, 6, 8];

export const ASPECT_RATIOS: AspectRatio[] = [
    { value: '9:16', label: 'Portrait (9:16)', className: 'aspect-[9/16]' },
    { value: '1:1', label: 'Square (1:1)', className: 'aspect-square' },
    { value: '4:3', label: 'Landscape (4:3)', className: 'aspect-[4/3]' },
    { value: '16:9', label: 'Widescreen (16:9)', className: 'aspect-video' },
];

export const AMBIANCE_PRESETS = [
    { name: "Studio", prompt: "A professional studio with a plain off-white wall." },
    { name: "Paris Cafe", prompt: "A bustling Parisian street cafe during a gentle rain." },
    { name: "Zen Garden", prompt: "A serene, minimalist Japanese garden with soft morning light." },
    { name: "Sailboat", prompt: "On the deck of a sailboat at sunset, with the ocean in the background." },
];

export const LIGHTING_STYLES: Option[] = [
    { value: 'dark_evening', label: 'Soft & Even' },
    { value: 'dramatic_rim', label: 'Dramatic Rim Lighting' },
    { value: 'bright_airy', label: 'Bright & Airy' },
    { value: 'moody_cinematic', label: 'Moody & Cinematic' },
];
