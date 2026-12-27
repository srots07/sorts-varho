/** One destination on a page of its own, so that it can be found, linked and shared. */
import { notFound } from "next/navigation";
import Link from "next/link";
import Shell from "@/components/explore/Shell";
import styles from "@/components/explore/explore.module.css";
import { Icon } from "@/components/login/marks";
import { guideHref, planHref } from "@/lib/guide";
import { jsonLd, seo } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { adventuresFor } from "@vahro/core/data/adventures";
import { SEASON_NOTE } from "@vahro/core/data/destinations";
import { CIRCUITS, COST_NOTE, GROUPS, guideBySlug, GUIDES, guidesNear, monthsText, ratingIn, RATING_WORDS, slugOf, stay, type Guide } from "@vahro/core/data/explore";
import { ICONS } from "@vahro/core/data/icons";
import { bigPhotoFile, PHOTO_CREDITS, photoFile } from "@vahro/core/data/photoCredits";
import { rulesFor } from "@vahro/core/data/rules";
import { STATES } from "@vahro/core/data/states";
import { mapsLink, MONTHS, rupees, time12 } from "@vahro/core/data/tripView";
import { airportsFor } from "@vahro/core/engine/flight";

type Props = { params: Promise<{ place: string }> };
export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map((g) => ({ place: slugOf(g.name) }));

const has = (g: Guide) => !!g.places?.length;
const alt = (g: Guide) => (g.state === g.name ? `${g.name}, India` : `${g.name}, ${g.state}`);

export async function generateMetadata({ params }: Props) {
  const g = guideBySlug((await params).place);
  if (!g) return {};
  // Search results cut a title at about 60 characters and a description at about 160, so the longest text that fits is used.
  const best = `${g.about} Best months: ${monthsText(g, "G")}.`, cost = `from about ${rupees(g.cost)} a person.`;
  const text = [`${best} Usual stay ${stay(g.days)}, ${cost}`, `${best} Trips ${cost}`, best].find((t) => t.length <= 160) ?? g.about;
  return seo(`${g.name} Trip Guide: ${has(g) ? "Places, " : ""}Best Time & Budget`, text, guideHref(g.name), `/${bigPhotoFile(g.name)}`);
}

/* eslint-disable @next/next/no-img-element */
export default async function PlacePage({ params }: Props) {
  const g = guideBySlug((await params).place);
  if (!g) notFound();
  const good = monthsText(g, "G"), care = monthsText(g, "C"), avoid = monthsText(g, "A");
  const island = g.zone === "island", airports = airportsFor([g.lat, g.lng], 3);
  const rules = [...new Map(MONTHS.flatMap((_, i) => rulesFor([[g.lat, g.lng]], g.state, i + 1)).map((r) => [r.id, r])).values()];
  const activities = [...new Set(adventuresFor(g.terrain).map((a) => a.category))].filter((c) => c !== "Recreation");
  const bus = STATES.find((s) => s.name === g.state), credit = PHOTO_CREDITS.find((c) => c.place === g.name);
  const kinds = Object.entries(GROUPS).filter(([, x]) => x.test(g)), circuits = CIRCUITS.filter((c) => c.stops.includes(g.name));
  const url = SITE_URL + guideHref(g.name), photo = `${SITE_URL}/${bigPhotoFile(g.name)}`, big = bigPhotoFile(g.name)?.replace(".jpg", "");

  return (
    <Shell>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd({ "@graph": [
        { "@type": "BreadcrumbList", itemListElement: [["Home", `${SITE_URL}/`], ["Explore India", `${SITE_URL}/explore`], [g.name, url]].map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) },
        { "@type": "TouristDestination", name: g.name, description: g.about, url, image: photo, geo: { "@type": "GeoCoordinates", latitude: g.lat, longitude: g.lng }, containedInPlace: { "@type": "AdministrativeArea", name: `${g.state}, India` },
          ...(has(g) && { includesAttraction: g.places!.map((p) => ({ "@type": "TouristAttraction", name: p.name, geo: { "@type": "GeoCoordinates", latitude: p.lat, longitude: p.lng } })) }) },
      ] })} />
      <main className={styles.guide}>
        <nav className={styles.path} aria-label="Breadcrumb"><Link href="/">Home</Link> › <Link href="/explore">Explore India</Link> › <span aria-current="page">{g.name}</span></nav>
        <header className={styles.guideTop}>
          <img src={`/${big}.webp`} srcSet={`/${big}-phone.webp 1080w, /${big}.webp 1600w`} sizes="(max-width: 1240px) 100vw, 1200px" width={1600} height={1067} alt={alt(g)} fetchPriority="high" />
          <div><h1>{g.name} trip guide</h1><p>{g.state !== g.name && `${g.state}, `}India</p></div>
        </header>
        <div className={styles.guideBody}>
          <article>
            <p className={styles.lead}>{g.about}</p>
            <ul className={styles.facts}>
              <li><Icon path={ICONS.clock} size={18} /><span>Usual stay<b>{stay(g.days)}</b></span></li>
              <li><Icon path={ICONS.rupee} size={18} /><span>From, per person<b>{rupees(g.cost)}</b></span></li>
              <li><Icon path={ICONS.calendar} size={18} /><span>Good months<b>{good}</b></span></li>
              <li><Icon path={ICONS.pin} size={18} /><span>Nearest big city<b>{g.city.name}{!island && `, about ${g.city.km} km`}</b></span></li>
            </ul>

            <h2>Best time to visit {g.name}</h2>
            <p>The good months for {g.name} are usually {good}. {SEASON_NOTE[g.zone]}{care && ` Travel with caution in ${care}.`}{avoid && ` Consider other dates than ${avoid}.`}</p>
            <ol className={styles.months}>
              {MONTHS.map((m, i) => { const r = ratingIn(g, i + 1); return <li key={m} data-rating={r}>{m}<span className={styles.hide}>: {RATING_WORDS[r]}</span></li>; })}
            </ol>
            <p className={styles.key}><i data-rating="G" /> Good <i data-rating="C" /> With caution <i data-rating="A" /> Consider other dates</p>

            {has(g) && <>
              <h2>Places to visit in and around {g.name}</h2>
              <ul className={styles.sights}>
                {g.places!.map((p) => (
                  <li key={p.name}>
                    <h3>{p.name}</h3>
                    <p>{p.kind}. Allow about {p.minutes} minutes. {p.fee === undefined ? "Entry fee not verified." : p.fee === 0 ? "Free entry." : `Entry about ₹${p.fee}.`}{p.open !== undefined && p.close !== undefined && ` Usually open ${time12(p.open)} to ${time12(p.close)}.`}</p>
                    <a href={mapsLink(p.lat, p.lng)} target="_blank" rel="noreferrer">Directions to {p.name}</a>
                  </li>
                ))}
              </ul>
              <p className="muted">Fees and opening hours are approximate. Confirm them before you go.</p>
            </>}
            {!!g.nearby?.length && <p>With more time, also look at {g.nearby.join(", ")}.</p>}

            <h2>How to reach {g.name}</h2>
            <ul>
              {!island && <li><b>By road:</b> {g.city.name} is the nearest big city, about {g.city.km} km away.{bus && <> The state bus service is {bus.url ? <a href={bus.url} target="_blank" rel="noreferrer">{bus.bus}</a> : bus.bus}.</>}</li>}
              <li><b>By air:</b> {airports.map((a, i) => `${i ? "; " : ""}${a.city} airport (${a.code}), about ${Math.max(1, Math.round(a.km))} km away in a straight line`)}. {airports.length > 1 ? "Check which one has flights on your day." : "Check that it has flights on your day."}</li>
              {island && <li><b>By sea:</b> ships are fewer than flights and depend on the weather. Check the timetable before you plan around one.</li>}
            </ul>

            <h2>Food to try in {g.name}</h2>
            <p>Look for {g.food.join(", ")}.</p>
            {!!activities.length && <><h2>Things to do</h2><p>Activities that suit this area: {activities.join(", ").toLowerCase()}. Use licensed operators, and ask what is open in your month.</p></>}

            <h2>What a trip to {g.name} costs</h2>
            <p>A low-cost trip of {g.days[0]} {g.days[0] === 1 ? "day" : "days"} starts at about {rupees(g.cost)} a person. {COST_NOTE}</p>

            {!!rules.length && <>
              <h2>Permits and rules to know</h2>
              <ul>{rules.map((r) => <li key={r.id}><b>{r.title}.</b> {r.detail}{r.url && <> <a href={r.url} target="_blank" rel="noreferrer">Official site</a></>} <small>(Last checked: {r.checked})</small></li>)}</ul>
            </>}
          </article>

          <aside>
            <section className={styles.planBox}>
              <h2>Plan your {g.name} trip</h2>
              <p>Get the route from your town, a day-by-day plan and the full budget.</p>
              <Link href={planHref(g.name)}>Plan a trip to {g.name}</Link>
            </section>
            <section>
              <h2>{guidesNear(g, 1)[0].km <= 400 ? `Destinations near ${g.name}` : "Other destinations"}</h2>
              <ul className={styles.nearby}>
                {guidesNear(g).filter((n, i) => i < 2 || n.km <= 600).map(({ guide: n, km }) => (
                  <li key={n.name}><Link href={guideHref(n.name)}><img src={`/${photoFile(n.name)}`} alt={alt(n)} loading="lazy" /><span><b>{n.name}</b>{n.state}, about {km} km in a straight line</span></Link></li>
                ))}
              </ul>
            </section>
            <section>
              <h2>More like this</h2>
              <p className={styles.links}>
                {circuits.map((c) => <Link key={c.id} href={`/explore/trending?circuit=${c.id}`}>{c.label} circuit</Link>)}
                {kinds.map(([id, x]) => <Link key={id} href={`/explore/trending?theme=${id}`}>{x.label}</Link>)}
              </p>
            </section>
            {credit && <p className="muted">Photo: <a href={credit.url} target="_blank" rel="noreferrer">{credit.text}</a></p>}
          </aside>
        </div>
      </main>
    </Shell>
  );
}
