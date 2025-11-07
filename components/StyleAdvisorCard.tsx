
import React, { useState } from 'react';
import { SparklesIcon } from './icons/SparklesIcon';
import { ChevronDownIcon } from './icons/ChevronDownIcon';

interface ProductInsightsCardProps {
    insights: string | null;
    isLoading: boolean;
}

const SkeletonLoader: React.FC = () => (
    <div className="space-y-3 animate-pulse">
        <div className="h-4 bg-gray-200 rounded-md w-1/3"></div>
        <div className="h-3 bg-gray-200 rounded-md w-full"></div>
        <div className="h-3 bg-gray-200 rounded-md w-5/6"></div>
        <div className="h-4 bg-gray-200 rounded-md w-1/4 mt-4"></div>
        <div className="h-3 bg-gray-200 rounded-md w-full"></div>
        <div className="h-3 bg-gray-200 rounded-md w-4/6"></div>
    </div>
);

export const ProductInsightsCard: React.FC<ProductInsightsCardProps> = ({ insights, isLoading }) => {
    const [isOpen, setIsOpen] = useState(false);

    const renderMarkdown = (text: string) => {
        return text.split('\n').map((line, i) => {
            if (line.trim() === '') return null;
            
            if (line.startsWith('### ')) {
                return <h3 key={i} className="text-md font-semibold text-gray-800 mt-3 mb-1">{line.substring(4)}</h3>;
            }

            const parts = line.split(/(\*\*.*?\*\*)/g).filter(Boolean); // Split by bold tags

            return (
                <p key={i} className="text-gray-600 leading-relaxed">
                    {parts.map((part, j) => {
                       if (part.startsWith('**') && part.endsWith('**')) {
                         return <strong key={j} className="font-semibold text-gray-700">{part.slice(2, -2)}</strong>;
                       }
                       return part;
                    })}
                </p>
            );
        }).filter(Boolean);
    };

    return (
        <div className="bg-gray-50/70 border border-gray-200 rounded-xl">
             <button
                onClick={() => setIsOpen(!isOpen)}
                className="w-full flex justify-between items-center p-4"
                aria-expanded={isOpen}
                aria-controls="product-insights-content"
            >
                <div className="flex items-center gap-2">
                    <SparklesIcon className="w-6 h-6 text-gray-700" />
                    <h3 className="text-lg font-semibold text-gray-800">AI Product Insights</h3>
                </div>
                <ChevronDownIcon
                    className={`w-5 h-5 text-gray-500 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}
                />
            </button>
            <div
                id="product-insights-content"
                className={`transition-all duration-500 ease-in-out overflow-hidden ${isOpen ? 'max-h-[1000px] opacity-100' : 'max-h-0 opacity-0'}`}
            >
                <div className="px-4 pb-4 text-sm">
                    {isLoading && <SkeletonLoader />}
                    {insights && !isLoading && <div>{renderMarkdown(insights)}</div>}
                </div>
            </div>
        </div>
    );
};
