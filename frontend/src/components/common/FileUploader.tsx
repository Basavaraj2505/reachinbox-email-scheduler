import React, { useState, useRef } from 'react';
import { UploadCloud, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { parseEmailList, ParseResult } from '../../utils/csvParser';

interface FileUploaderProps {
  onEmailsParsed: (emails: string[]) => void;
}

export const FileUploader: React.FC<FileUploaderProps> = ({ onEmailsParsed }) => {
  const [dragActive, setDragActive] = useState(false);
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ParseResult | null>(null);
  const [rawText, setRawText] = useState('');
  const [tab, setTab] = useState<'upload' | 'manual'>('upload');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const processContent = (content: string, name?: string) => {
    const result = parseEmailList(content);
    setParseResult(result);
    if (name) setFileName(name);
    onEmailsParsed(result.validEmails);
  };

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];

    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      processContent(text, file.name);
    };
    reader.readAsText(file);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else if (e.type === 'dragleave') {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFiles(e.dataTransfer.files);
    }
  };

  const handleManualChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const val = e.target.value;
    setRawText(val);
    processContent(val);
  };

  return (
    <div className="space-y-3">
      {/* Upload mode tabs */}
      <div className="flex items-center justify-between">
        <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300">
          Recipients List
        </label>
        <div className="flex items-center space-x-1 p-0.5 rounded-lg bg-slate-900 border border-slate-800 text-xs">
          <button
            type="button"
            onClick={() => setTab('upload')}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              tab === 'upload'
                ? 'bg-indigo-600 text-white font-medium shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Upload File
          </button>
          <button
            type="button"
            onClick={() => setTab('manual')}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              tab === 'manual'
                ? 'bg-indigo-600 text-white font-medium shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Paste Text
          </button>
        </div>
      </div>

      {tab === 'upload' ? (
        <div
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
          onClick={() => fileInputRef.current?.click()}
          className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all duration-200 ${
            dragActive
              ? 'border-indigo-500 bg-indigo-950/30 ring-4 ring-indigo-500/10'
              : 'border-slate-700/80 bg-slate-950/40 hover:border-slate-600 hover:bg-slate-900/40'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,.txt"
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />

          <div className="flex flex-col items-center justify-center space-y-2">
            <div className="p-3 rounded-full bg-indigo-500/10 text-indigo-400">
              <UploadCloud className="w-6 h-6" />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-200">
                {fileName ? (
                  <span className="flex items-center gap-1.5 text-indigo-400">
                    <FileText className="w-4 h-4" /> {fileName}
                  </span>
                ) : (
                  <>
                    <span className="text-indigo-400 underline underline-offset-2">Click to upload</span> or drag and drop
                  </>
                )}
              </p>
              <p className="text-xs text-slate-400 mt-1">Supports CSV, TXT with comma or newline emails</p>
            </div>
          </div>
        </div>
      ) : (
        <div>
          <textarea
            rows={4}
            value={rawText}
            onChange={handleManualChange}
            placeholder="alice@example.com, bob@example.com&#10;carol@company.com"
            className="w-full bg-slate-950/60 border border-slate-700/60 rounded-xl text-slate-100 placeholder-slate-500 text-sm p-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
          />
        </div>
      )}

      {/* Parse Feedback Badge & Detection Summary */}
      {parseResult && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold shadow-sm">
              <CheckCircle className="w-4 h-4" />
              <span>Detected {parseResult.validEmails.length} valid email address(es)</span>
            </div>

            {parseResult.duplicateCount > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{parseResult.duplicateCount} duplicate(s) removed</span>
              </div>
            )}

            {parseResult.invalidEntries.length > 0 && (
              <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>{parseResult.invalidEntries.length} invalid entry skipped</span>
              </div>
            )}
          </div>

          {/* Email preview pill tags */}
          {parseResult.validEmails.length > 0 && (
            <div className="max-h-24 overflow-y-auto p-2 rounded-xl bg-slate-950/80 border border-slate-800/80 flex flex-wrap gap-1.5">
              {parseResult.validEmails.slice(0, 15).map((email, idx) => (
                <span
                  key={idx}
                  className="px-2 py-0.5 rounded-lg bg-slate-800 text-slate-300 text-xs font-mono"
                >
                  {email}
                </span>
              ))}
              {parseResult.validEmails.length > 15 && (
                <span className="px-2 py-0.5 rounded-lg bg-indigo-950/60 text-indigo-300 text-xs font-medium">
                  +{parseResult.validEmails.length - 15} more
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
