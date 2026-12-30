import { describe, expect, it } from "vitest";
import { buildBookingLinks } from "../src/engine/bookingLinks";

describe("buildBookingLinks", () => {
  it("builds encoded booking URLs with valid dates", () => {
    const links = buildBookingLinks({
      from: "New Delhi",
      to: "Manali, HP",
      startDate: "2026-05-10",
      endDate: "2026-05-15",
    });

    expect(links.flights).toContain("https://www.google.com/travel/flights?q=");
    expect(links.flights).toContain(encodeURIComponent("New Delhi"));
    expect(links.flights).toContain("2026-05-10");

    expect(links.trains).toContain("https://www.ixigo.com/trains?");
    expect(links.trains).toContain("date=10052026");

    expect(links.buses).toContain("https://www.redbus.in/bus-tickets/");
    expect(links.buses).toContain("onward=2026-05-10");

    expect(links.stays).toContain("https://www.booking.com/searchresults.html?");
    expect(links.stays).toContain("checkin=2026-05-10");
    expect(links.stays).toContain("checkout=2026-05-15");
  });

  it("handles missing or invalid dates gracefully", () => {
    const links = buildBookingLinks({
      from: "Mumbai",
      to: "Goa",
      startDate: "not-a-date",
      endDate: null,
    });

    expect(links.flights).not.toContain("not-a-date");
    expect(links.trains).not.toContain("date=");
    expect(links.buses).not.toContain("onward=");
    expect(links.stays).not.toContain("checkin=");
    expect(links.stays).not.toContain("checkout=");
  });
});
