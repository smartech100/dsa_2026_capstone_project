// Sample events in The Gambia. Prices use whole bututs (100 bututs = GMD 1).
function tier(id, name, priceCents, capacity, sold) {
  return { id, name, priceCents, capacity, sold, seatsLeft: capacity - sold };
}

export const mockEvents = [
  {
    id: 'evt-banjul-tech',
    title: 'Banjul Tech Meetup',
    city: 'Banjul',
    venue: 'Arch 22',
    startsAt: '2026-12-05T17:00:00+00:00',
    status: 'published',
    tiers: [
      tier('tier-banjul-general', 'General', 250000, 100, 40),
      tier('tier-banjul-vip', 'VIP', 750000, 10, 10),
    ],
  },
  {
    id: 'evt-serrekunda-jazz',
    title: 'Serrekunda Jazz Night',
    city: 'Serrekunda',
    venue: 'Independence Stadium',
    startsAt: '2026-12-12T19:00:00+00:00',
    status: 'published',
    tiers: [
      tier('tier-jazz-standard', 'Standard', 400000, 200, 150),
      tier('tier-jazz-table', 'Table for four', 2000000, 20, 3),
    ],
  },
  {
    id: 'evt-brikama-food',
    title: 'Brikama Food and Culture Fair',
    city: 'Brikama',
    venue: 'Brikama Cultural Centre',
    startsAt: '2026-12-19T10:00:00+00:00',
    status: 'published',
    tiers: [tier('tier-food-entry', 'Entry', 125000, 500, 120)],
  },
  {
    id: 'evt-bakau-comedy',
    title: 'Bakau Comedy Night',
    city: 'Bakau',
    venue: 'Kachikally Crocodile Pool',
    startsAt: '2026-12-26T18:30:00+00:00',
    status: 'published',
    tiers: [
      tier('tier-comedy-regular', 'Regular', 500000, 2, 0),
      tier('tier-comedy-front', 'Front row', 1250000, 5, 3),
    ],
  },
  {
    id: 'evt-farafenni-sold-out',
    title: 'Farafenni Live Concert',
    city: 'Farafenni',
    venue: 'Farafenni Community Centre',
    startsAt: '2027-01-09T20:00:00+00:00',
    status: 'published',
    tiers: [tier('tier-concert-ga', 'General admission', 600000, 50, 50)],
  },
];
