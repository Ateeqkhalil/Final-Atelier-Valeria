


import React from 'react';
import { AspectRatio, GenerationOptions, Option } from '../types';
import { ChevronDownIcon } from './icons/ChevronDownIcon';
import { SparklesIcon } from './icons/SparklesIcon';

interface AmbiancePreset {
    name: string;
    prompt: string;
}

interface OptionsSelectorProps {
  options: GenerationOptions;
  setOption: <K extends keyof GenerationOptions>(key: K, value: GenerationOptions[K]) => void;
  imageCounts: number[];
  aspectRatios: AspectRatio[];
  ambiancePresets: AmbiancePreset[];
  lightingStyles: Option[];
  aiAmbiancePresets: AmbiancePreset[];
  isGeneratingAmbiance: boolean;
}

export const OptionsSelector: React.FC<OptionsSelectorProps> = ({
  options,
  setOption,
  imageCounts,
  aspectRatios,
  ambiancePresets,
  lightingStyles,
  aiAmbiancePresets,
  isGeneratingAmbiance,
}) => {
  const selectClasses = "appearance-none w-full pl-4 pr-10 py-3 bg-gray-50 hover:bg-gray-100 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl transition-colors duration-200 cursor-pointer";
  const textareaClasses = "w-full pl-4 pr-4 py-3 bg-gray-50 text-gray-900 border border-gray-300 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-gray-500 sm:text-sm rounded-xl transition-colors duration-200";

  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="aspectRatio" className="block text-sm font-medium text-gray-700 mb-2">
          Aspect Ratio
        </label>
        <div className="relative">
            <select
              id="aspectRatio"
              name="aspectRatio"
              value={options.aspectRatio}
              onChange={(e) => setOption('aspectRatio', e.target.value)}
              className={selectClasses}
            >
              {aspectRatios.map((ratio) => (
                <option className="text-gray-900" key={ratio.value} value={ratio.value}>
                  {ratio.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4">
              <ChevronDownIcon className="h-5 w-5 text-gray-400" />
            </div>
        </div>
      </div>
      <div>
        <label htmlFor="ambiancePrompt" className="block text-sm font-medium text-gray-700 mb-2">
          Ambiance / Scene
        </label>
        <textarea
          id="ambiancePrompt"
          rows={3}
          value={options.ambiancePrompt}
          onChange={(e) => setOption('ambiancePrompt', e.target.value)}
          className={textareaClasses}
          placeholder="e.g., A bustling Parisian street cafe..."
        />
         <div className="flex flex-wrap gap-2 mt-2">
            {ambiancePresets.map(preset => (
                <button
                    key={preset.name}
                    onClick={() => setOption('ambiancePrompt', preset.prompt)}
                    className="px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-200/80 rounded-lg hover:bg-gray-300/80 transition-colors"
                >
                    {preset.name}
                </button>
            ))}
        </div>
        <div className="mt-3">
            {(isGeneratingAmbiance || aiAmbiancePresets.length > 0) && (
                <div className="flex items-center gap-2 mb-2">
                    <SparklesIcon className="w-4 h-4 text-gray-600" />
                    <h4 className="text-xs font-semibold text-gray-600 uppercase tracking-wider">AI Suggestions</h4>
                </div>
            )}
            {isGeneratingAmbiance ? (
                <div className="flex flex-wrap gap-2 animate-pulse">
                    <div className="h-[26px] w-24 bg-gray-300/80 rounded-lg"></div>
                    <div className="h-[26px] w-32 bg-gray-300/80 rounded-lg"></div>
                    <div className="h-[26px] w-28 bg-gray-300/80 rounded-lg"></div>
                </div>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {aiAmbiancePresets.map(preset => (
                        <button
                            key={preset.name}
                            onClick={() => setOption('ambiancePrompt', preset.prompt)}
                            title={preset.prompt}
                            className="px-3 py-1.5 text-xs font-medium text-purple-800 bg-purple-100/80 border border-purple-200 rounded-lg hover:bg-purple-200/80 hover:border-purple-300 transition-colors"
                        >
                            {preset.name}
                        </button>
                    ))}
                </div>
            )}
        </div>
      </div>
      <div>
        <label htmlFor="lightingStyle" className="block text-sm font-medium text-gray-700 mb-2">
          Lighting
        </label>
        <div className="relative">
            <select
              id="lightingStyle"
              name="lightingStyle"
              value={options.lightingStyle}
              onChange={(e) => setOption('lightingStyle', e.target.value)}
              className={selectClasses}
            >
              {lightingStyles.map((style) => (
                <option className="text-gray-900" key={style.value} value={style.value}>
                  {style.label}
                </option>
              ))}
            </select>
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4">
              <ChevronDownIcon className="h-5 w-5 text-gray-400" />
            </div>
        </div>
      </div>
       <div>
          <h3 className="text-sm font-medium text-gray-700 mb-2">AI Enhancements</h3>
          <div className="bg-gray-50/70 border border-gray-200 rounded-xl p-4">
             <label className="flex items-center space-x-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={options.useShotDirector}
                  onChange={(e) => setOption('useShotDirector', e.target.checked)}
                  className="h-5 w-5 rounded border-gray-300 text-gray-800 focus:ring-gray-700"
                />
                <span className="text-sm font-medium text-gray-700">
                  Enable AI Shot Director
                </span>
             </label>
             <p className="text-xs text-gray-500 mt-1 pl-8">Let AI suggest creative shot ideas based on your product.</p>
             {!options.useShotDirector && (
                <div className="mt-4">
                    <label htmlFor="customShots" className="block text-sm font-medium text-gray-700 mb-2">
                        Custom Shot Descriptions (one per line)
                    </label>
                    <textarea
                        id="customShots"
                        rows={4}
                        value={options.customShots}
                        onChange={(e) => setOption('customShots', e.target.value)}
                        className={textareaClasses}
                        placeholder={"e.g., A lifestyle shot of the product on a kitchen counter.\nA close-up detail shot of the product's texture."}
                    />
                </div>
            )}
          </div>
        </div>
    </div>
  );
};