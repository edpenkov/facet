export function Button({ children }: { children: React.ReactNode }) {
  return <button className="self-start rounded-full border border-ink px-5 py-2.5 font-medium transition-colors duration-200 hover:bg-ink hover:text-paper">{children}</button>;
}
