"use client";
import type { PlaceGroup } from "@vahro/core/api";
import { useEffect, useState } from "react";
import { post } from "../../lib/api";

/** Lists from Google, Foursquare and Mappls. Shows nothing until one of their keys is set on the server. */
export default function MorePlaces({ lat, lng, kind }: { lat: number; lng: number; kind: "hotel" | "food" }) {
  const [groups, setGroups] = useState<PlaceGroup[]>([]);
  useEffect(() => {
    let live = true;
    setGroups([]);
    post("/api/more-places", { lat, lng, kind }).then((r) => (r.ok ? r.json() : { groups: [] }))
      .then((r) => { if (live) setGroups(r.groups); }).catch(() => { /* our own list is still there */ });
    return () => { live = false; };
  }, [lat, lng, kind]);
  return groups.map((g) => (
    <div className="note" key={g.source}>
      <b>More {kind === "hotel" ? "stays" : "restaurants"} · {g.source}</b>
      <div className="list">
        {g.places.map((p) => (
          <div className="item" key={p.id}>
            <b>{p.name}</b>
            <div className="muted">{p.detail}</div>
            <a href={p.url} target="_blank" rel="noreferrer">View details</a>
          </div>
        ))}
      </div>
    </div>
  ));
}
