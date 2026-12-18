import { useLanguageCopy } from '../logic/languageContext';

export function NumberRangeError({ id, min, max }: { id: string; min: number; max: number }) {
  const { copy } = useLanguageCopy();
  return (
    <p id={id} role="alert" className="mt-1 text-sm text-[#b91c1c] dark:text-red-300">
      {copy.wholeNumberRange.replace('{min}', String(min)).replace('{max}', String(max))}
    </p>
  );
}
