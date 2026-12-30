import { notFound } from "next/navigation";
import { DetailBody, DetailHero, Names, Related, SeriesRow } from "@/components/Detail";
import { AddLine, Lines } from "@/components/Lines";
import { Notes } from "@/components/Notes";
import { Section } from "@/components/Section";
import { isAdmin } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { hoursText } from "@/lib/kinds";
import { getItems } from "@/lib/items";
import { getGameBySlug, getRelated } from "@/lib/queries";

type Props = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: Props) {
  return { title: getGameBySlug((await params).slug)?.game.title ?? "Not found" };
}

export default async function GamePage({ params }: Props) {
  const data = getGameBySlug((await params).slug);
  if (!data) notFound();
  const admin = await isAdmin();
  const { item, game, series, lines, developers, publishers } = data;
  const played = getItems().filter((i) => i.kind === "game" && i.hours).sort((a, b) => b.hours! - a.hours!);
  const rank = played.findIndex((i) => i.id === item.id);
  const samePublisher = publishers.length === developers.length && publishers.every((p) => developers.some((d) => d.slug === p.slug));

  return (
    <article>
      <DetailHero item={item} admin={admin}
        byline={<>{game.year}{developers.length > 0 && <>{game.year ? ", made by " : "Made by "}<Names list={developers} base="/games/companies" /></>}</>}
        when={[hoursText(game.hours), game.finishedOn ? formatDate(game.finishedOn) : `logged ${formatDate(game.createdTime)}`].filter(Boolean).join(", ")} />
      <DetailBody facts={[
          ["Playtime", hoursText(game.hours) && <>{hoursText(game.hours)}{rank > -1 && rank < 3 && <span className="meta block">{["Your most played game", "Your second most played", "Your third most played"][rank]}</span>}</>],
          ["Played on", game.platform],
          ["Published by", publishers.length > 0 && !samePublisher && <Names list={publishers} base="/games/companies" />],
          ["Series", game.series],
                    ["Added to the archive", item.dated && formatDate(game.createdTime)],
        ]}>
        {game.notes && <Section title="Notes" className=""><Notes text={game.notes} /></Section>}
        {game.summary && <Section title="What it is" className=""><p className="max-w-[62ch] text-[1.0625rem] leading-relaxed text-dim">{game.summary}</p></Section>}
        {(lines.length > 0 || admin) && (
          <Section title="Lines" className="">
            {lines.length > 0 && <div className="mb-6"><Lines lines={lines} /></div>}
            <AddLine source={{ kind: "game", slug: item.slug }} />
          </Section>
        )}
      </DetailBody>
      <SeriesRow item={item} series={series} title={game.series ?? ""} />
      <Related items={getRelated(item, 8)} />
    </article>
  );
}
