import type { Terrain } from "./destinations";

interface Group { category: string; needs: Terrain[] | "any"; names: string }

/** The submitted list of 100, with its two repeats (Parasailing, Bouldering) merged. */
const GROUPS: Group[] = [
  { category: "Mountain and climbing", needs: ["mountain"], names: "Trekking, Hiking, Mountain Climbing, Rock Climbing, Bouldering, Rappelling, Via Ferrata, Mountaineering, Rock Scrambling, Trail Running, Cliff Camping, Canyoning" },
  { category: "Height and challenge", needs: ["mountain", "forest", "city"], names: "Ziplining, Forest Ziplining, High-Rope Courses, Bungee Jumping, Obstacle Courses, Zorbing, Bumper Zorbing" },
  { category: "Air", needs: ["mountain", "coast", "desert"], names: "Paragliding, Skydiving, Parachuting, Paramotoring, Microlight Flying, Helicopter Tours" },
  { category: "Balloon", needs: ["desert", "mountain", "city"], names: "Hot Air Ballooning, Hot Air Balloon Safari" },
  { category: "Sea", needs: ["coast"], names: "Parasailing, Scuba Diving, Snorkelling, Deep Sea Diving, Surfing, Windsurfing, Kitesurfing, Sailing, Flyboarding, Underwater Walking, Deep-Sea Fishing, Banana Boat Ride, Yacht Cruising, Underwater Scooter Riding, Snorkel Safari" },
  { category: "River and lake", needs: ["river", "lake", "coast"], names: "River Rafting, White Water Rafting, Kayaking, Canoeing, Jet Skiing, Wakeboarding, Water Skiing, Cliff Jumping, Waterfall Rappelling, Fishing, Paddleboarding, Stand-Up Paddleboarding, River Crossing, Water Tubing, Speed Boating" },
  { category: "Desert", needs: ["desert"], names: "Dune Bashing, Sandboarding, Desert Safari, Camel Riding" },
  { category: "Off-road", needs: ["desert", "mountain", "forest"], names: "Quad Biking, ATV Riding, Dirt Biking, Mountain Biking, Off-Road Jeep Safari" },
  { category: "Snow and ice", needs: ["snow"], names: "Snowboarding, Skiing, Ice Climbing, Snow Trekking, Snowmobiling, Glacier Walking, Dog Sledding, Ice Skating, Glacier Trekking" },
  { category: "Camping and wildlife", needs: ["forest", "mountain"], names: "Camping, Wild Camping, Backpacking, Jungle Safari, Wildlife Tracking, Night Safari, Bird Watching, Forest Exploration, Horse Riding, Elephant Safari, Stargazing" },
  { category: "Caves and survival", needs: ["mountain", "forest"], names: "Cave Exploration, Spelunking, Caving, Survival Training, Bushcraft, Orienteering" },
  { category: "Recreation", needs: "any", names: "Paintball, Laser Tag, Go-Karting, Adventure Racing" },
  { category: "Expedition (not available as a normal day activity)", needs: [], names: "Volcano Trekking, Polar Expeditions" },
];

export const ADVENTURES = GROUPS.flatMap((g) => g.names.split(", ").map((name) => ({ name, category: g.category, needs: g.needs })));

export const adventuresFor = (terrain: Terrain[]) =>
  ADVENTURES.filter((a) => a.needs === "any" || a.needs.some((t) => terrain.includes(t)));
