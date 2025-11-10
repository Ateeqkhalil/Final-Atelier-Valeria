
import { AspectRatio, Option } from './types';

export const IMAGE_COUNTS: number[] = [2, 4, 6, 8];

export const ASPECT_RATIOS: AspectRatio[] = [
    // Portraits
    { value: '9:16', label: 'Portrait (9:16)', className: 'aspect-[9/16]' },
    { value: '2:3', label: 'Portrait (2:3)', className: 'aspect-[2/3]' },
    { value: '3:4', label: 'Portrait (3:4)', className: 'aspect-[3/4]' },
    { value: '4:5', label: 'Portrait (4:5)', className: 'aspect-[4/5]' },
    // Square
    { value: '1:1', label: 'Square (1:1)', className: 'aspect-square' },
    // Landscapes
    { value: '5:4', label: 'Landscape (5:4)', className: 'aspect-[5/4]' },
    { value: '4:3', label: 'Landscape (4:3)', className: 'aspect-[4/3]' },
    { value: '3:2', label: 'Landscape (3:2)', className: 'aspect-[3/2]' },
    { value: '16:9', label: 'Widescreen (16:9)', className: 'aspect-video' },
    { value: '21:9', label: 'Cinematic (21:9)', className: 'aspect-[21/9]' },
];

export const AMBIANCE_PRESETS = [
    { name: "Studio", prompt: "A professional studio with a plain off-white wall." },
    { name: "White Cyclorama", prompt: "Pristine, pure white background and floor, with professional, bright, and even studio lighting. The lighting must create a clear, realistic reflection of the model and outfit on the white floor (white cyclorama style). The wall should be straight — not curved — maintaining a seamless, studio-quality backdrop. The model must always occupy at least three-quarters of the frame, ensuring a clear, detailed view of the outfit. The overall environment must feel clean, bright, and ultra-professional." },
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
