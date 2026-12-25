type Props = { title: string; place: string; minutes: number };

export function WalkCard({ title, place, minutes }: Props) {
  return (
    <article className="flex flex-col gap-3 rounded-2xl bg-paper p-6 transition duration-300 ease-out hover:-translate-y-2 hover:shadow-xl">
      <span className="text-sm text-moss">{minutes} min walk</span>
      <h3 className="text-2xl leading-tight font-medium">{title}</h3>
      <p className="leading-relaxed text-moss">{place}</p>
    </article>
  );
}
