
import React, { useState } from 'react';
import { CameraIcon } from './icons/CameraIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface ShotDirectorCardProps {
    shots: string[] | null;
    isLoading: boolean;
}

const SkeletonLoader: React.FC = () => (
    <div className="space-y-3 animate-pulse">
        <div className="h-3 bg-gray-200 rounded-md w-full"></div>
        <div className="h-3 bg-gray-200 rounded-md w-5/6"></div>
        <div className="h-3 bg-gray-200 rounded-md w-full"></div>
        <div className="h-3 bg-gray-200 rounded-md w-4/6"></div>
    </div>
);

export const ShotDirectorCard: React.FC<ShotDirectorCardProps> = ({ shots, isLoading }) => {
    const [isOpen, setIsOpen] = useState(false);
    
    return (
        <div className="bg-gray-50/70 border border-gray-200 rounded-xl">
             <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-4"
                aria-expanded={isOpen}
                aria-controls="shot-director-content"
            >
                <div className="flex items-center gap-2">
                    <CameraIcon className="w-6 h-6 text-gray-700" />
                    <h3 className="text-lg font-semibold text-gray-800">AI Shot Director</h3>
                </div>
                 <ChevronDownIcon
                    className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>
            <div
                id="shot-director-content"
                className={`transition-all duration-500 ease-in-out overflow-hidden ${isOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}`}
            >
                <div className="px-4 pb-4 text-sm">
                    {isLoading && <SkeletonLoader />}
                    {shots && !isLoading && (
                        <ol className="list-decimal list-inside space-y-1.5 text-gray-600">
                            {shots.map((shot, index) => (
                                <li key={index}>{shot}</li>
                            ))}
                        </ol>
                    )}
                </div>
            </div>
        </div>
    );
};
