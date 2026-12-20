import { useRef, useState } from 'react';
import { ImagePlus, MapPin, Play, Save, Trash2, UploadCloud } from 'lucide-react';
import {
  PROBLEM_CATEGORIES,
  type ProblemCategory,
  type ProblemRecord,
  type UploadedImage,
} from '../types/actionflow';
import { generateId } from '../utils/storage';

interface ReportProblemViewProps {
  defaultCategory: ProblemCategory;
  onCreateProblem: (problem: ProblemRecord, runAgentsNow: boolean) => void;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB input cap

async function processImageFile(file: File): Promise<UploadedImage> {
  if (!ALLOWED_TYPES.includes(file.type)) {
    throw new Error('Only JPEG, PNG, or WebP images are supported.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Image must be 5 MB or smaller.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  // Resize down gently if dimensions exceed 1280px so LocalStorage stays healthy
  const compressed = await new Promise<{ dataUrl: string; mimeType: string; sizeBytes: number }>(
    (resolve) => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        let { width, height } = img;
        if (width <= maxDim && height <= maxDim && file.size <= 900_000) {
          resolve({ dataUrl: rawDataUrl, mimeType: file.type, sizeBytes: file.size });
          return;
        }
        const scale = Math.min(1, maxDim / Math.max(width, height));
        width = Math.round(width * scale);
        height = Math.round(height * scale);
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ dataUrl: rawDataUrl, mimeType: file.type, sizeBytes: file.size });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outputMime = file.type === 'image/png' && file.size <= 600_000 ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outputMime, 0.82);
        const approxBytes = Math.round((dataUrl.length * 3) / 4);
        resolve({ dataUrl, mimeType: outputMime, sizeBytes: approxBytes });
      };
      img.onerror = () => resolve({ dataUrl: rawDataUrl, mimeType: file.type, sizeBytes: file.size });
      img.src = rawDataUrl;
    }
  );

  return {
    dataUrl: compressed.dataUrl,
    mimeType: compressed.mimeType,
    fileName: file.name,
    sizeBytes: compressed.sizeBytes,
  };
}

export default function ReportProblemView({
  defaultCategory,
  onCreateProblem,
}: ReportProblemViewProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProblemCategory>(defaultCategory);
  const [location, setLocation] = useState('');
  const [image, setImage] = useState<UploadedImage | undefined>();
  const [imageError, setImageError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [errors, setErrors] = useState<{ title?: string; description?: string; category?: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validate = () => {
    const next: { title?: string; description?: string; category?: string } = {};
    const trimmedTitle = title.trim();
    const trimmedDesc = description.trim();

    if (trimmedTitle.length < 5) {
      next.title = 'Enter a clear problem title (at least 5 characters).';
    } else if (trimmedTitle.length > 160) {
      next.title = 'Title must be 160 characters or fewer.';
    }

    if (trimmedDesc.length < 20) {
      next.description = 'Provide a detailed description (at least 20 characters) so the AI agents have enough context.';
    } else if (trimmedDesc.length > 5000) {
      next.description = 'Description must be 5,000 characters or fewer.';
    }

    if (!PROBLEM_CATEGORIES.includes(category)) {
      next.category = 'Select a valid category.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setImageError('');
    try {
      const processed = await processImageFile(file);
      setImage(processed);
    } catch (err) {
      setImageError(err instanceof Error ? err.message : 'Unable to attach image.');
    }
  };

  const submit = (runAgentsNow: boolean) => {
    if (!validate()) return;
    const now = new Date().toISOString();
    const record: ProblemRecord = {
      id: generateId('AF').toUpperCase(),
      title: title.trim(),
      description: description.trim(),
      category,
      location: location.trim() || undefined,
      image,
      priority: 'Medium',
      status: 'Open',
      createdAt: now,
      updatedAt: now,
    };

    onCreateProblem(record, runAgentsNow);
    setTitle('');
    setDescription('');
    setLocation('');
    setImage(undefined);
    setErrors({});
    setImageError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    submit(true);
  };

  return (
    <div className="animate-fade-in max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-400">Intake & triage</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-50">
          Report a Problem
        </h1>
        <p className="mt-1.5 text-sm text-slate-400">
          Describe the real-world issue below. Submitting launches four Gemini specialist stages
          to diagnose root causes, design solutions, assign resources, and review execution risks.
        </p>
      </div>

      <form
        onSubmit={handleFormSubmit}
        className="rounded-xl border border-slate-800/80 bg-[#0F1629] p-6 sm:p-8 space-y-6"
        noValidate
      >
        {/* Title */}
        <div>
          <label htmlFor="problem-title" className="block text-sm font-medium text-slate-200">
            Problem Title <span className="text-rose-400">*</span>
          </label>
          <input
            id="problem-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
            placeholder="e.g. Warehouse HVAC unit overheating on Floor 2 during afternoon shifts"
            maxLength={160}
            className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            {errors.title ? (
              <p className="text-xs text-rose-400" role="alert">
                {errors.title}
              </p>
            ) : (
              <p className="text-xs text-slate-500">Summarize the issue in one crisp line.</p>
            )}
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {title.length}/160
            </span>
          </div>
        </div>

        {/* Category & Location */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="problem-category" className="block text-sm font-medium text-slate-200">
              Category <span className="text-rose-400">*</span>
            </label>
            <select
              id="problem-category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value as ProblemCategory);
                if (errors.category) setErrors((prev) => ({ ...prev, category: undefined }));
              }}
              className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-4 py-2.5 text-sm text-slate-100 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
            >
              {PROBLEM_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {errors.category && (
              <p className="mt-1.5 text-xs text-rose-400" role="alert">
                {errors.category}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="problem-location" className="block text-sm font-medium text-slate-200">
              Location <span className="text-slate-500 font-normal">(optional)</span>
            </label>
            <div className="relative mt-2">
              <MapPin
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500"
                aria-hidden="true"
              />
              <input
                id="problem-location"
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Building B, Production Region EU-West"
                maxLength={180}
                className="w-full rounded-lg border border-slate-700/90 bg-[#090E1A] pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
              />
            </div>
          </div>
        </div>

        {/* Description */}
        <div>
          <label htmlFor="problem-description" className="block text-sm font-medium text-slate-200">
            Detailed Description <span className="text-rose-400">*</span>
          </label>
          <textarea
            id="problem-description"
            rows={5}
            value={description}
            onChange={(e) => {
              setDescription(e.target.value);
              if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
            }}
            placeholder="Describe what happened, when it started, how often it occurs, who or what is affected, and any steps already tried..."
            maxLength={5000}
            className="mt-2 w-full rounded-lg border border-slate-700/90 bg-[#090E1A] px-4 py-3 text-sm leading-relaxed text-slate-100 placeholder-slate-500 transition-colors focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/25"
          />
          <div className="mt-1.5 flex items-center justify-between gap-2">
            {errors.description ? (
              <p className="text-xs text-rose-400" role="alert">
                {errors.description}
              </p>
            ) : (
              <p className="text-xs text-slate-500">
                Include frequency, symptoms, and constraints for sharper action plans.
              </p>
            )}
            <span className="font-mono text-[11px] text-slate-500 tabular-nums">
              {description.length}/5000
            </span>
          </div>
        </div>

        {/* Optional Image Upload */}
        <div>
          <span className="block text-sm font-medium text-slate-200">
            Visual Evidence <span className="text-slate-500 font-normal">(optional image)</span>
          </span>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={(e) => {
              void handleFileSelected(e.target.files?.[0]);
            }}
          />

          {!image ? (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDragging(false);
                void handleFileSelected(e.dataTransfer.files?.[0]);
              }}
              className={`mt-2 flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
                isDragging
                  ? 'border-indigo-400 bg-indigo-500/10'
                  : 'border-slate-700 bg-[#090E1A]/60 hover:border-slate-600'
              }`}
            >
              <UploadCloud className="h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="mt-2 text-sm text-slate-300">
                Drag an image here or{' '}
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="font-medium text-indigo-400 hover:text-indigo-300 underline-offset-2 hover:underline"
                >
                  browse files
                </button>
              </p>
              <p className="mt-1 text-xs text-slate-500">
                JPEG, PNG, or WebP up to 5 MB. Sent securely to Gemini during Analysis.
              </p>
            </div>
          ) : (
            <div className="mt-2 flex flex-col gap-4 rounded-xl border border-slate-700/80 bg-[#090E1A] p-4 sm:flex-row sm:items-center">
              <div className="h-24 w-36 shrink-0 overflow-hidden rounded-lg border border-slate-800 bg-slate-900">
                <img
                  src={image.dataUrl}
                  alt={image.fileName}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-200">{image.fileName}</p>
                <p className="mt-0.5 text-xs text-slate-400 tabular-nums">
                  {image.mimeType.replace('image/', '').toUpperCase()} ·{' '}
                  {Math.max(1, Math.round(image.sizeBytes / 1024))} KB
                </p>
                <div className="mt-3 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300"
                  >
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Replace
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setImage(undefined);
                      if (fileInputRef.current) fileInputRef.current.value = '';
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-400 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </button>
                </div>
              </div>
            </div>
          )}

          {imageError && (
            <p className="mt-2 text-xs text-rose-400" role="alert">
              {imageError}
            </p>
          )}
        </div>

        {/* Actions */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => submit(false)}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-700 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-slate-800 whitespace-nowrap"
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            <span>Save Without AI</span>
          </button>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-indigo-500 whitespace-nowrap"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Submit & Run AI Workflow</span>
          </button>
        </div>
      </form>
    </div>
  );
}
