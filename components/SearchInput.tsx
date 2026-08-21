export function SearchInput({
  defaultValue,
  placeholder = "Search…",
}: {
  defaultValue?: string;
  placeholder?: string;
}) {
  return (
    <input
      type="text"
      name="q"
      defaultValue={defaultValue}
      placeholder={placeholder}
      className="min-w-[220px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
    />
  );
}
