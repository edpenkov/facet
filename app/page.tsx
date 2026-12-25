import { Button } from "@/components/Button";
import { Hero } from "@/components/Hero";
import { WalkCard } from "@/components/WalkCard";

const walks = [
  { title: "Harbour before six", place: "Fish market to the old ferry steps", minutes: 24 },
  { title: "Under the viaduct", place: "Trains, pigeons and a brass band", minutes: 18 },
  { title: "Rain on tin roofs", place: "Garden allotments behind the station", minutes: 31 },
];

export default function Page() {
  return (
    <main className="mx-auto max-w-7xl">
      <Hero />
      <section className="flex flex-col gap-8 px-6 pb-24 md:px-16">
        <h2 className="text-3xl font-semibold tracking-tight md:text-4xl">Walks people finished this week</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {walks.map((w) => <WalkCard key={w.title} {...w} />)}
        </div>
        <Button>See all walks</Button>
      </section>
    </main>
  );
}
