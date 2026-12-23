import React, { useState } from 'react';
import { Sparkles, X, Loader2, Play, Globe, Feather } from 'lucide-react';
import { loadApiKey, saveApiKey, loadModel, saveModel } from '../utils/apiKey';
import { DEFAULT_MODEL, SUGGESTED_MODELS } from '../services/ai';

interface AIGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (prompt: string, useSearch: boolean, apiKey: string | null, model: string) => Promise<void>;
  isGenerating: boolean;
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({ 
  isOpen, 
  onClose, 
  onGenerate,
  isGenerating 
}) => {
  const [prompt, setPrompt] = useState('');
  const [useSearch, setUseSearch] = useState(true);
  const hosted = window.location.origin === 'https://narrative-graph.songhai.site';
  const [personal, setPersonal] = useState(!hosted);
  const [apiKey, setApiKey] = useState(loadApiKey);
  const [model, setModel] = useState(() => loadModel() || DEFAULT_MODEL);

  if (!isOpen) return null;

  const handlePreset = (type: 'musk_trump') => {
    if (type === 'musk_trump') {
      const p = "Generate a narrative graph comparing Elon Musk and Donald Trump. Focus on INTERACTION: Find events where they met, argued, or collaborated (Merging/Branching). Don't just list separate events. Look for the 2024 Election endorsements, the Twitter reinstatement, and advisory councils. Use 'Entity' as the linking attribute.";
      setPrompt(p);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-neutral-900/40 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="bg-white rounded-xl shadow-2xl border border-neutral-200 w-[600px] max-w-[90vw] max-h-[94dvh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50">
          <div className="flex items-center gap-2.5">
            <div className="bg-neutral-900 p-1.5 rounded-lg text-white">
                <Sparkles className="w-4 h-4" />
            </div>
            <div>
                <h2 className="text-lg font-bold text-neutral-800">AI Graph Generator</h2>
                <p className="text-xs text-neutral-500">{personal ? 'Powered by OpenRouter' : 'OpenAI · No API key needed'}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="text-neutral-400 hover:text-neutral-600 p-1 hover:bg-white/50 rounded-full transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          
          {/* Mode Switcher */}
          <div className="flex bg-neutral-100 p-1 rounded-lg mb-6">
             <button 
                onClick={() => setUseSearch(true)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${useSearch ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
             >
                <Globe className="w-4 h-4" />
                Real News (Search)
             </button>
             <button 
                onClick={() => setUseSearch(false)}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-md text-sm font-medium transition-all ${!useSearch ? 'bg-white text-neutral-900 shadow-sm' : 'text-neutral-500 hover:text-neutral-700'}`}
             >
                <Feather className="w-4 h-4" />
                Creative Fiction
             </button>
          </div>

          <div className="mb-4">
             <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wide mb-2">
                Quick Presets
             </label>
             <div className="flex gap-2">
                <button 
                    onClick={() => handlePreset('musk_trump')}
                    className="flex items-center gap-2 px-3 py-2 bg-neutral-50 hover:bg-neutral-100 border border-neutral-200 hover:border-neutral-300 rounded-lg text-xs font-medium text-neutral-700 hover:text-neutral-900 transition-all text-left"
                >
                    <span>🇺🇸 vs 🚀</span>
                    <span>Elon & Donald (Interactions)</span>
                </button>
             </div>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wide">
                Prompt
            </label>
            <textarea
              maxLength={personal ? undefined : 2000}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={useSearch 
                ? "e.g., Research the key interactions between Apple and Microsoft from 1980 to 2000..." 
                : "e.g., Create a story about three rival houses in a fantasy kingdom forming an alliance..."
              }
              className="w-full h-32 p-3 text-sm border border-neutral-200 rounded-lg focus:outline-none resize-none bg-neutral-50/30"
            />
          </div>

          {hosted && <label className="mt-4 flex items-center gap-2 text-xs text-neutral-600">
            <input type="checkbox" checked={personal} onChange={e => setPersonal(e.target.checked)} />
            Use my own OpenRouter key
          </label>}
          {personal && <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wide">
                  Model
              </label>
              <input
                type="text"
                list="ttng-models"
                value={model}
                onChange={(e) => { setModel(e.target.value); saveModel(e.target.value); }}
                autoComplete="off"
                spellCheck={false}
                placeholder="vendor/model"
                className="w-full p-2.5 text-sm border border-neutral-200 rounded-lg focus:outline-none bg-neutral-50/30"
              />
              <datalist id="ttng-models">
                {SUGGESTED_MODELS.map((id) => <option key={id} value={id} />)}
              </datalist>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wide">
                  Your OpenRouter API key
              </label>
              <input
                type="password"
                value={apiKey}
                onChange={(e) => { setApiKey(e.target.value); saveApiKey(e.target.value); }}
                autoComplete="off"
                placeholder="sk-or-..."
                className="w-full p-2.5 text-sm border border-neutral-200 rounded-lg focus:outline-none bg-neutral-50/30"
              />
            </div>
          </div>
          <p className="mt-1.5 text-[11px] text-neutral-400">
            Any model id from openrouter.ai/models. The key stays in this browser tab and goes only to OpenRouter.
          </p>

          </>}

          <div className="mt-4 bg-blue-50 text-blue-800 text-xs p-3 rounded border border-blue-100 flex items-start gap-2">
            <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
                {useSearch 
                    ? "AI will search for real events. To get branching/merging graphs, ask for 'shared events' or 'interactions'."
                    : "AI will invent a story. It works best if you explicitly ask for characters to 'meet' or 'conflict' across tracks."
                }
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-100 flex justify-end gap-3">
          <button 
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-neutral-600 hover:text-neutral-800 hover:bg-neutral-200/50 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button 
            onClick={() => onGenerate(prompt, useSearch, personal ? apiKey : null, model)}
            disabled={!prompt.trim() || (personal && (!apiKey.trim() || !model.trim())) || isGenerating}
            className="flex items-center gap-2 px-6 py-2 bg-neutral-900 hover:bg-neutral-800 text-white text-sm font-semibold rounded-lg shadow-md  disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            {isGenerating ? (
                <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Generating...
                </>
            ) : (
                <>
                    <Play className="w-4 h-4 fill-current" />
                    Generate Graph
                </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};