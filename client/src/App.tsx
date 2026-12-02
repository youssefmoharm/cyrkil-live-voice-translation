import { LANGUAGE_LABELS, LanguageSchema } from '@cyrkil/shared';

export function App() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-2xl font-semibold">CYRKIL Live Voice Translation</h1>

      {/* Placeholder: the selection is not used yet. */}
      <label className="flex flex-col gap-2">
        <span className="text-sm text-gray-600">Your language</span>
        <select
          defaultValue="ar-EG"
          className="rounded-lg border border-gray-300 bg-white p-3 text-base"
        >
          {LanguageSchema.options.map((code) => (
            <option key={code} value={code}>
              {LANGUAGE_LABELS[code]}
            </option>
          ))}
        </select>
      </label>
    </main>
  );
}
