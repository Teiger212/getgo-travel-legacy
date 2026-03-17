export interface TourItineraryDay {
  dayNumber: number
  title: string
  description?: string
  meals?: string
  accommodation?: string
}

export interface Tour {
  name: string
  slug: string
  duration: string
  durationDays: number
  price: number
  priceNote: string
  rating: number
  reviewCount: number
  description: string
  badge?: string
  featured: boolean
  destinations: string[]
  countries: string[]
  tourType: string
  groupSize: string
  highlights: string[]
  includes: string[]
  excludes: string[]
  itinerary: TourItineraryDay[]
  imageUrl: string
}

export const tours: Tour[] = [
  // ──────────────────────────────────────────────
  // Tour 1: Best Of Vietnam and Cambodia 15 Day
  // ──────────────────────────────────────────────
  {
    name: "Best of Vietnam & Cambodia 15 Days",
    slug: "best-of-vietnam-and-cambodia-15-day",
    duration: "15 days / 14 nights",
    durationDays: 15,
    price: 998,
    priceNote: "per person",
    rating: 4.9,
    reviewCount: 128,
    description:
      "Travel the full length of Vietnam — from Hanoi's Old Quarter to the Mekong Delta — then cross into Cambodia for the temples of Angkor Wat. You'll cruise Ha Long Bay, wander Hoi An's lantern-lit streets, and explore Phnom Penh along the way.",
    badge: "Best Seller",
    featured: true,
    destinations: [
      "Hanoi",
      "Ninh Binh",
      "Ha Long Bay",
      "Hoi An",
      "Ho Chi Minh City",
      "Mekong Delta",
      "Phnom Penh",
      "Siem Reap",
    ],
    countries: ["Vietnam", "Cambodia"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Explore Hanoi's rich culture on a full-day city tour",
      "Discover ancient architecture and lush nature in Ninh Binh province",
      "Cruise Ha Long Bay for 2 days with kayaking, swimming, and cave exploration",
      "Wander the UNESCO-recognised streets of Hoi An and try hands-on farming",
      "Learn wartime history at the Cu Chi Tunnels and tour Ho Chi Minh City",
      "Experience the Mekong Delta by boat, bicycle, and rickshaw",
      "Visit Phnom Penh and uncover Cambodia's powerful history",
      "Explore the magnificent Angkor Wat temple complex",
    ],
    includes: [
      "Vietnam visa arrival letter",
      "Accommodation (double or twin rooms) with daily breakfast",
      "Meals as listed in the itinerary",
      "All transport with air conditioning, including airport transfers",
      "1-night Ha Long Bay cruise",
      "Mekong Delta boat trip",
      "English-speaking guides on all tours",
      "Bottled water (2 per person per tour day)",
      "Entrance fees as listed in the itinerary",
    ],
    excludes: [
      "Domestic flights: Hanoi–Da Nang, Da Nang–Ho Chi Minh City",
      "International flight: Ho Chi Minh City–Phnom Penh",
      "Vietnam visa stamp fees",
      "Activities or meals during free time",
      "International flights to/from Vietnam",
      "Meals or drinks not in the itinerary",
      "Early check-in / late check-out surcharges",
      "Travel insurance",
      "Personal expenses",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Hanoi Arrival",
        description:
          "Arrive at Hanoi airport, meet your driver, and transfer to your hotel in the Old Quarter for free time.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Hanoi City Tour",
        description:
          "Full-day tour of Hanoi including the Ho Chi Minh Complex, Temple of Literature, and a museum of your choice, finishing with a stroll through the Old Quarter.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Hanoi – Tam Coc & Hoa Lu Day Tour",
        description:
          "Drive to Ninh Binh for a sampan boat ride through the caves and rice paddies of Tam Coc, then visit the ancient capital of Hoa Lu.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Hanoi – Ha Long Bay & Lan Ha Bay Cruise",
        description:
          "Transfer to Ha Long Bay and board your cruise through the stunning limestone karsts of Lan Ha Bay, with kayaking and swimming.",
        meals: "Breakfast, Lunch, Dinner",
      },
      {
        dayNumber: 5,
        title: "Lan Ha Bay – Hanoi – Fly to Da Nang & Hoi An",
        description:
          "Complete your cruise with a morning on the bay, then transfer to Hanoi airport for your flight to Da Nang and onward to Hoi An.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 6,
        title: "Hoi An – Half-Day Eco Tour",
        description:
          "Join a hands-on farming and fishing experience in the rice paddies outside Hoi An, then enjoy free time in the ancient town.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 7,
        title: "Hoi An – Free Day",
        description:
          "A full day at your leisure to explore Hoi An's tailors, cafes, beaches, or cooking classes at your own pace.",
        meals: "Breakfast",
      },
      {
        dayNumber: 8,
        title: "Hoi An – Da Nang – Fly to Ho Chi Minh City",
        description:
          "Transfer to Da Nang airport and fly south to Ho Chi Minh City, with free time to explore on arrival.",
        meals: "Breakfast",
      },
      {
        dayNumber: 9,
        title: "Cu Chi Tunnels & Ho Chi Minh City Tour",
        description:
          "Visit the remarkable Cu Chi Tunnels to learn about wartime history, then tour Ho Chi Minh City's key sites including Ben Thanh Market.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 10,
        title: "Full-Day Mekong Delta Boat Trip",
        description:
          "Cruise through the lush Mekong Delta, visiting tropical islands, local workshops, and enjoying the vibrant river life by boat and bicycle.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 11,
        title: "Fly to Phnom Penh – Half-Day City Tour",
        description:
          "Fly to Cambodia's capital and explore Phnom Penh with visits to the Royal Palace, Silver Pagoda, and the sobering Killing Fields.",
        meals: "Breakfast",
      },
      {
        dayNumber: 12,
        title: "Phnom Penh – Drive to Siem Reap",
        description:
          "Continue exploring Phnom Penh in the morning, then take the scenic drive to Siem Reap, gateway to Angkor Wat.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 13,
        title: "Siem Reap – Remote Temples Tour",
        description:
          "Discover Cambodia's lesser-visited temples including Banteay Srei and Beng Mealea, away from the main Angkor complex.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 14,
        title: "Siem Reap – Angkor Wat Tour",
        description:
          "Full-day exploration of the Angkor Wat complex including Ta Prohm, Bayon Temple, and the main Angkor Wat temple with its iconic towers.",
        meals: "Breakfast",
      },
      {
        dayNumber: 15,
        title: "Siem Reap – Departure",
        description:
          "Enjoy your last morning before transferring to Siem Reap airport for your onward journey.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/best-of-vietnam-and-cambodia-15-day-zvCL.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 2: Highlight Of Vietnam and Cambodia 17 Day
  // ──────────────────────────────────────────────
  {
    name: "Highlights of Vietnam & Cambodia 17 Days",
    slug: "highlight-of-vietnam-and-cambodia-17-day",
    duration: "17 days / 16 nights",
    durationDays: 17,
    price: 1181,
    priceNote: "per person",
    rating: 4.8,
    reviewCount: 94,
    description:
      "Our most comprehensive journey — from Sapa's mountain villages to the Mekong Delta's floating markets, with a Ha Long Bay cruise, Hue's imperial citadel, and Angkor Wat woven in between. If you want to see it all, this is your trip.",
    badge: "Most Complete",
    featured: true,
    destinations: [
      "Hanoi",
      "Ninh Binh",
      "Sapa",
      "Ha Long Bay",
      "Hue",
      "Hoi An",
      "Ho Chi Minh City",
      "Mekong Delta",
      "Siem Reap",
    ],
    countries: ["Vietnam", "Cambodia"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Explore Hanoi's culture with a full-day city tour",
      "Discover the ancient architecture and nature of Ninh Binh province",
      "Trek through Sapa's mountain villages and enjoy stunning highland scenery",
      "Cruise Ha Long Bay for 2 days with kayaking, swimming, and cave exploration",
      "Tour Hue's Imperial Citadel and learn about Vietnam's royal history",
      "Wander UNESCO-recognised Hoi An and try hands-on farming in the rice paddies",
      "Explore the Cu Chi Tunnels and experience the Mekong Delta by boat",
      "Discover the magnificent Angkor Wat temple complex in Siem Reap",
    ],
    includes: [
      "Vietnam visa arrival letter",
      "Accommodation (double or twin rooms) with daily breakfast",
      "Meals as listed in the itinerary",
      "All transport with air conditioning, including airport transfers",
      "1-night Ha Long Bay cruise",
      "Mekong Delta boat trip",
      "English-speaking guides on all tours",
      "Bottled water (2 per person per tour day)",
      "Entrance fees as listed in the itinerary",
    ],
    excludes: [
      "Domestic flights: Hanoi–Hue, Da Nang–Ho Chi Minh City",
      "International flight: Ho Chi Minh City–Siem Reap",
      "Vietnam visa stamp fees",
      "Activities or meals during free time",
      "International flights to/from Vietnam",
      "Meals or drinks not in the itinerary",
      "Early check-in / late check-out surcharges",
      "Travel insurance",
      "Personal expenses",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Hanoi Arrival",
        description:
          "Arrive at Hanoi airport, meet your driver, and transfer to your hotel in the Old Quarter for free time.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Hanoi City Tour",
        description:
          "Full-day tour including the Ho Chi Minh Complex, Temple of Literature, and a museum, finishing with a walk through the Old Quarter.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Hanoi – Tam Coc & Hoa Lu Day Tour",
        description:
          "Drive to Ninh Binh for a sampan ride through Tam Coc's caves and rice paddies, then visit the ancient capital of Hoa Lu.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Hanoi – Sapa & Village Trekking",
        description:
          "Take a limousine bus to Sapa, then trek to Lao Chai and Ta Van villages to meet local H'mong and Dzay people in the highlands.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 5,
        title: "Sapa – Fansipan Peak – Return to Hanoi",
        description:
          "Free day to explore Sapa town or ride the cable car to Fansipan Peak, then take the evening bus back to Hanoi.",
        meals: "Breakfast",
      },
      {
        dayNumber: 6,
        title: "Hanoi – Ha Long Bay & Lan Ha Bay Cruise",
        description:
          "Transfer to Ha Long Bay and board your overnight cruise through the limestone karsts of Lan Ha Bay.",
        meals: "Breakfast, Lunch, Dinner",
      },
      {
        dayNumber: 7,
        title: "Lan Ha Bay – Hanoi – Fly to Hue",
        description:
          "Finish your cruise with a morning on the bay, transfer to Hanoi airport, and fly to the imperial city of Hue.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 8,
        title: "Hue City Tour",
        description:
          "Explore Hue's Imperial Citadel, royal tombs, and Thien Mu Pagoda on a full-day tour of Vietnam's former capital.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 9,
        title: "Hue – Hai Van Pass – Hoi An",
        description:
          "Drive the spectacular Hai Van Pass with coastal views, stopping at Lang Co Beach, before arriving in charming Hoi An.",
        meals: "Breakfast",
      },
      {
        dayNumber: 10,
        title: "Hoi An – Half-Day Eco Tour",
        description:
          "Join a hands-on farming and fishing experience in the rice paddies outside Hoi An, then enjoy free time in the ancient town.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 11,
        title: "Hoi An – Free Day",
        description:
          "A full day to explore Hoi An at your own pace — visit tailors, cooking classes, the beach, or simply wander the lantern-lit streets.",
        meals: "Breakfast",
      },
      {
        dayNumber: 12,
        title: "Hoi An – Da Nang – Fly to Ho Chi Minh City",
        description:
          "Transfer to Da Nang airport and fly south to Ho Chi Minh City, with free time to explore on arrival.",
        meals: "Breakfast",
      },
      {
        dayNumber: 13,
        title: "Cu Chi Tunnels & Ho Chi Minh City Tour",
        description:
          "Visit the Cu Chi Tunnels for a look at wartime history, then tour Ho Chi Minh City's landmarks and bustling markets.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 14,
        title: "Full-Day Mekong Delta Boat Trip",
        description:
          "Cruise through the Mekong Delta visiting tropical islands, local workshops, and experiencing vibrant river life.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 15,
        title: "Ho Chi Minh City – Fly to Siem Reap",
        description:
          "Enjoy a free morning in Ho Chi Minh City before transferring to the airport for your flight to Siem Reap, Cambodia.",
        meals: "Breakfast",
      },
      {
        dayNumber: 16,
        title: "Siem Reap – Remote Temples Tour",
        description:
          "Discover Cambodia's lesser-visited temples including Banteay Srei and other remote sacred sites outside the main complex.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 17,
        title: "Angkor Wat Tour – Departure",
        description:
          "Full-day exploration of Angkor Wat, Ta Prohm, and Angkor Thom before transferring to the airport for departure.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/highlight-of-vietnam-and-cambodia-17-day-Nghy.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 3: Best Vietnam and Cambodia 16 Day
  // ──────────────────────────────────────────────
  {
    name: "Best of Vietnam & Cambodia 16 Days",
    slug: "best-vietnam-and-cambodia-16-day",
    duration: "16 days / 15 nights",
    durationDays: 16,
    price: 995,
    priceNote: "per person",
    rating: 4.9,
    reviewCount: 138,
    description:
      "Journey from Hanoi to Siem Reap with stops at Ha Long Bay, Hue's imperial citadel, Hoi An, the Cu Chi Tunnels, and the Mekong Delta. This tour adds central Vietnam's royal heritage to the classic north-to-south route.",
    badge: "Popular",
    featured: true,
    destinations: [
      "Hanoi",
      "Ninh Binh",
      "Ha Long Bay",
      "Hue",
      "Hoi An",
      "Ho Chi Minh City",
      "Mekong Delta",
      "Siem Reap",
    ],
    countries: ["Vietnam", "Cambodia"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Explore Hanoi's culture with a full-day city tour",
      "Discover the ancient architecture and nature of Ninh Binh province",
      "Cruise Ha Long Bay for 2 days with kayaking, swimming, and cave exploration",
      "Tour Hue's Imperial Citadel and learn about Vietnam's royal history",
      "Wander UNESCO-recognised Hoi An and try hands-on farming in the rice paddies",
      "Learn wartime history at the Cu Chi Tunnels and tour Ho Chi Minh City",
      "Experience the Mekong Delta by boat, bicycle, and rickshaw",
      "Explore the magnificent Angkor Wat temple complex in Siem Reap",
    ],
    includes: [
      "Vietnam visa arrival letter",
      "Accommodation (double or twin rooms) with daily breakfast",
      "Meals as listed in the itinerary",
      "All transport with air conditioning, including airport transfers",
      "1-night Ha Long Bay cruise",
      "Mekong Delta boat trip",
      "English-speaking guides on all tours",
      "Bottled water (2 per person per tour day)",
      "Entrance fees as listed in the itinerary",
    ],
    excludes: [
      "Domestic flights: Hanoi–Hue, Da Nang–Ho Chi Minh City",
      "International flight: Ho Chi Minh City–Siem Reap",
      "Vietnam visa stamp fees",
      "Activities or meals during free time",
      "International flights to/from Vietnam",
      "Meals or drinks not in the itinerary",
      "Early check-in / late check-out surcharges",
      "Travel insurance",
      "Personal expenses",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Hanoi Arrival",
        description:
          "Arrive at Hanoi airport, meet your driver, and transfer to your hotel in the Old Quarter for free time.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Full-Day Hanoi City Tour",
        description:
          "Tour Hanoi's Ho Chi Minh Complex, a museum of your choice, the Temple of Literature, and the historic Old Quarter.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Hanoi – Tam Coc & Hoa Lu Day Tour",
        description:
          "Drive to Ninh Binh for a sampan ride through Tam Coc's caves and paddies, then visit the ancient capital of Hoa Lu.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Hanoi – Ha Long Bay & Lan Ha Bay Cruise",
        description:
          "Transfer to Ha Long Bay and board your overnight cruise through the limestone karsts of Lan Ha Bay.",
        meals: "Breakfast, Lunch, Dinner",
      },
      {
        dayNumber: 5,
        title: "Lan Ha Bay – Hanoi – Fly to Hue",
        description:
          "Complete your cruise, transfer to Hanoi airport, and fly to the imperial city of Hue.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 6,
        title: "Hue City Tour",
        description:
          "Explore Hue's Imperial Citadel, royal tombs, and Thien Mu Pagoda on a full-day tour of the former capital.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 7,
        title: "Hue – Hai Van Pass – Hoi An",
        description:
          "Drive the spectacular Hai Van Pass with panoramic coastal views before arriving in charming Hoi An.",
        meals: "Breakfast",
      },
      {
        dayNumber: 8,
        title: "Hoi An – Half-Day Eco Tour",
        description:
          "Join a hands-on farming and fishing experience in the surrounding rice paddies, then enjoy free time in Hoi An.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 9,
        title: "Hoi An – Free Day",
        description:
          "A full day at your leisure to explore Hoi An's tailors, cafes, beaches, and lantern-lit streets.",
        meals: "Breakfast",
      },
      {
        dayNumber: 10,
        title: "Hoi An – Da Nang – Fly to Ho Chi Minh City",
        description:
          "Transfer to Da Nang airport and fly south to Ho Chi Minh City, with free time on arrival.",
        meals: "Breakfast",
      },
      {
        dayNumber: 11,
        title: "Cu Chi Tunnels & Ho Chi Minh City Tour",
        description:
          "Visit the Cu Chi Tunnels for wartime history, then tour Ho Chi Minh City's key sites and markets.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 12,
        title: "Full-Day Mekong Delta Boat Trip",
        description:
          "Cruise through the Mekong Delta visiting tropical islands, local workshops, and experiencing river life.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 13,
        title: "Ho Chi Minh City – Fly to Siem Reap",
        description:
          "Free morning in Ho Chi Minh City, then fly to Siem Reap, Cambodia — gateway to Angkor Wat.",
        meals: "Breakfast",
      },
      {
        dayNumber: 14,
        title: "Siem Reap – Remote Temples Tour",
        description:
          "Discover lesser-visited temples including Banteay Srei and other sacred sites outside the main Angkor complex.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 15,
        title: "Siem Reap – Angkor Wat Tour",
        description:
          "Full-day exploration of Angkor Wat, Ta Prohm, Bayon Temple, and Angkor Thom.",
        meals: "Breakfast",
      },
      {
        dayNumber: 16,
        title: "Siem Reap – Departure",
        description:
          "Enjoy your final morning before transferring to Siem Reap airport for your onward journey.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/best-vietnam-and-cambodia-16-day-ZV8H.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 4: Vietnam & Cambodia Heritage 6 Day Tour
  // ──────────────────────────────────────────────
  {
    name: "Vietnam & Cambodia Heritage 6 Days",
    slug: "vietnam-cambodia-heritage-6-day-tour",
    duration: "6 days / 5 nights",
    durationDays: 6,
    price: 649,
    priceNote: "per person",
    rating: 4.8,
    reviewCount: 67,
    description:
      "Two UNESCO World Heritage sites in six days — explore Angkor Wat's ancient temples, cruise Tonle Sap Lake, then fly to Hanoi for a city tour and an overnight Ha Long Bay cruise. Perfect if you're short on time but big on bucket-list moments.",
    badge: "Short & Sweet",
    featured: false,
    destinations: [
      "Siem Reap",
      "Angkor Wat",
      "Tonle Sap Lake",
      "Hanoi",
      "Ha Long Bay",
    ],
    countries: ["Cambodia", "Vietnam"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Soak in the lively buzz of Siem Reap, Cambodia's top destination",
      "Discover the resplendent Angkor Wat and ancient Angkor Kingdom relics",
      "Visit a Cambodian village and see daily life for local farming communities",
      "Cruise Tonle Sap Lake and meet residents of a floating village",
      "Explore Hanoi's rich history and culture on a full-day city tour",
      "Cruise Ha Long Bay overnight and relax among the limestone karsts",
      "Gain a deeper understanding of both countries with knowledgeable local guides",
    ],
    includes: [
      "Vietnam visa letter on arrival",
      "Accommodation (double, twin, or triple rooms) with daily breakfast",
      "Entrance fees as listed in the itinerary",
      "International flight: Siem Reap–Hanoi",
      "All transport with air conditioning, including airport transfers",
      "English-speaking guides on all tours",
      "Meals as listed in the itinerary",
      "Bottled water (2 per person per tour day)",
    ],
    excludes: [
      "Visa stamp fees for Cambodia and Vietnam",
      "International flights to Cambodia or from Vietnam",
      "Travel insurance",
      "Personal expenses",
      "Early check-in / late check-out surcharges",
      "Meals and drinks not in the itinerary",
      "Compulsory hotel dinner during Christmas and New Year",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Arrival in Siem Reap",
        description:
          "Arrive at Siem Reap airport, meet your driver, and transfer to your hotel for free time to explore the city.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Siem Reap – Angkor Wat",
        description:
          "Full-day tour of Angkor Wat including Ta Prohm, the main temple, and Angkor Thom with its Bayon Temple and terraces.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Rural Village – Tonle Sap Lake – Fly to Hanoi",
        description:
          "Visit a countryside village by ox cart, cruise Tonle Sap Lake to Me Chrey floating village, then fly to Hanoi.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Hanoi City Tour",
        description:
          "Full-day tour of Hanoi including the Ho Chi Minh Complex, Temple of Literature, and walking the Old Quarter.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 5,
        title: "Hanoi – Ha Long Bay Cruise",
        description:
          "Transfer to Ha Long Bay and board your overnight cruise through the karst landscape with activities on the water.",
        meals: "Breakfast, Lunch, Dinner",
      },
      {
        dayNumber: 6,
        title: "Ha Long Bay – Departure from Hanoi",
        description:
          "Finish your morning cruise, then transfer directly to Hanoi airport for your departure flight.",
        meals: "Breakfast, Lunch",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/vietnam-cambodia-heritage-6-day-tour-Imgo.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 5: Central Vietnam to Angkor Wat 7 Day
  // ──────────────────────────────────────────────
  {
    name: "Central Vietnam to Angkor Wat 7 Days",
    slug: "central-vietnam-to-angkor-wat-7-day",
    duration: "7 days / 6 nights",
    durationDays: 7,
    price: 602,
    priceNote: "per person",
    rating: 4.7,
    reviewCount: 52,
    description:
      "Split your week between Hoi An and Siem Reap — two of Southeast Asia's most atmospheric towns. You'll cycle through rice paddies, explore ancient My Son ruins, cruise Tonle Sap Lake, and spend a full day at Angkor Wat.",
    badge: undefined,
    featured: false,
    destinations: [
      "Da Nang",
      "Hoi An",
      "My Son Sanctuary",
      "Siem Reap",
      "Angkor Wat",
      "Tonle Sap Lake",
    ],
    countries: ["Vietnam", "Cambodia"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Spend 3 nights in enchanting Hoi An soaking up its architecture and atmosphere",
      "Learn about maritime history and visit the Hindu ruins of My Son Sanctuary",
      "Cycle through Hoi An's rural outskirts past rice paddies and palm forests",
      "See how locals create handicrafts and learn traditional farming techniques",
      "Explore Siem Reap's energetic streets over 3 nights",
      "Discover the magnificent temples of Angkor Wat on a full-day tour",
      "Cruise Tonle Sap Lake and visit the floating village of Me Chrey",
      "Enjoy free time throughout the tour to explore at your own pace",
    ],
    includes: [
      "Vietnam visa letter on arrival",
      "Accommodation (double, twin, or triple rooms) with daily breakfast",
      "Entrance fees as listed in the itinerary",
      "All transport with air conditioning, including airport transfers",
      "International flight: Da Nang–Siem Reap",
      "English-speaking guides on all tours",
      "Meals as listed in the itinerary",
      "Bottled water (2 per person per tour day)",
    ],
    excludes: [
      "Visa stamp fees for Vietnam and Cambodia",
      "Activities or accommodation during free time",
      "Travel insurance",
      "Personal expenses",
      "Early check-in / late check-out surcharges",
      "Meals and drinks not in the itinerary",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Arrival in Da Nang – Drive to Hoi An",
        description:
          "Arrive in Da Nang, transfer to your hotel in Hoi An, and enjoy free time to explore this charming port town.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Hoi An Walking Tour & My Son Sanctuary",
        description:
          "Explore Hoi An's ancient town and its cultural sites, then visit the 1,000-year-old Hindu ruins of My Son Sanctuary.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Hoi An Rural Cycling Tour",
        description:
          "Cycle through carpentry and mat-weaving villages, learn farming techniques, and enjoy a home-cooked lunch.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Hoi An – Da Nang – Fly to Siem Reap",
        description:
          "Free morning in Hoi An, then transfer to Da Nang airport for your flight to Siem Reap, Cambodia.",
        meals: "Breakfast",
      },
      {
        dayNumber: 5,
        title: "Discovering Angkor Wat",
        description:
          "Full-day tour of Angkor Wat including Ta Prohm, the main temple, Angkor Thom, Bayon, and the royal terraces.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 6,
        title: "Tonle Sap Lake & Me Chrey Village",
        description:
          "Cruise Tonle Sap Lake and visit the floating village of Me Chrey, then enjoy free time back in Siem Reap.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 7,
        title: "Siem Reap – Departure",
        description:
          "Enjoy your last morning before transferring to Siem Reap airport for your onward flight.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/central-vietnam-to-angkor-wat-7-day-ZFxQ.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 6: Vietnam & Cambodia Family 9 Day Tour
  // ──────────────────────────────────────────────
  {
    name: "Vietnam & Cambodia Family 9 Days",
    slug: "vietnam-cambodia-family-9-day-tour",
    duration: "9 days / 8 nights",
    durationDays: 9,
    price: 796,
    priceNote: "per person",
    rating: 4.9,
    reviewCount: 83,
    description:
      "Designed with families in mind — this trip balances guided tours with plenty of downtime. You'll explore Phnom Penh, discover Angkor Wat, cruise Tonle Sap Lake, tour Hanoi by cyclo, and sail Ha Long Bay overnight.",
    badge: "Family Friendly",
    featured: true,
    destinations: [
      "Phnom Penh",
      "Siem Reap",
      "Angkor Wat",
      "Tonle Sap Lake",
      "Hanoi",
      "Ha Long Bay",
    ],
    countries: ["Cambodia", "Vietnam"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Explore the ancient wonders and modern history of Phnom Penh",
      "Enjoy Siem Reap with a walking and tuk-tuk tour of the town",
      "Discover the ancient temples and jungle surrounds of Angkor Wat",
      "Visit a countryside village and cruise Tonle Sap Lake",
      "Marvel at Hanoi's culture and history on a walking tour and cyclo ride",
      "Cruise Ha Long Bay overnight among the limestone islands and mountains",
      "Family-friendly activities and professional guides throughout all nine days",
    ],
    includes: [
      "Vietnam visa on arrival letter",
      "Accommodation with daily breakfast",
      "Meals as listed in the itinerary",
      "Entrance fees as listed in the itinerary",
      "All transport with air conditioning, including airport transfers",
      "International flight: Siem Reap–Hanoi",
      "1-night Ha Long Bay cruise",
      "English-speaking guides on all tours",
      "Bottled water (2 per person per tour day)",
    ],
    excludes: [
      "Visa stamp fees for Cambodia and Vietnam",
      "International flights to Cambodia and from Vietnam",
      "Meals or drinks not in the itinerary",
      "Early check-in / late check-out surcharges",
      "Travel insurance",
      "Compulsory hotel dinner during Christmas or New Year",
      "Personal expenses",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Arrival in Phnom Penh",
        description:
          "Arrive at Phnom Penh airport, meet your driver, and transfer to your hotel for free time.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Phnom Penh – Half-Day City Tour",
        description:
          "Visit the Royal Palace, Silver Pagoda, and Wat Ounalom, with lunch at a local restaurant.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Phnom Penh – Fly to Siem Reap",
        description:
          "Free morning in Phnom Penh before your flight to Siem Reap, with the afternoon to explore at leisure.",
        meals: "Breakfast",
      },
      {
        dayNumber: 4,
        title: "Siem Reap – Angkor Wat Temples",
        description:
          "Full-day exploration of Angkor Wat's temples including Ta Prohm, Bayon, and the main temple, followed by an evening tuk-tuk tour of Siem Reap.",
        meals: "Breakfast, Dinner",
      },
      {
        dayNumber: 5,
        title: "Countryside Village – Tonle Sap Lake – Fly to Hanoi",
        description:
          "Ride an ox cart through a countryside village, cruise Tonle Sap Lake to a floating village, then fly to Hanoi.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 6,
        title: "Hanoi City Tour",
        description:
          "Full-day tour of Hanoi including the Ho Chi Minh Complex, Temple of Literature, and a cyclo ride through the Old Quarter.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 7,
        title: "Hanoi – Ha Long Bay Cruise",
        description:
          "Transfer to Ha Long Bay and board your overnight cruise with activities like kayaking, swimming, and cave exploration.",
        meals: "Breakfast, Lunch, Dinner",
      },
      {
        dayNumber: 8,
        title: "Ha Long Bay Cruise – Hanoi",
        description:
          "Enjoy a final morning on the bay with tai chi and brunch, then transfer back to Hanoi.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 9,
        title: "Departure from Hanoi",
        description:
          "Transfer to Hanoi airport for your departure flight. End of your family adventure.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/vietnam-cambodia-family-9-day-tour-xcjw.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 7: Vietnam & Cambodia Tropics 9 Day Tour
  // ──────────────────────────────────────────────
  {
    name: "Vietnam & Cambodia Tropics 9 Days",
    slug: "vietnam-cambodia-tropics-9-day-tour",
    duration: "9 days / 8 nights",
    durationDays: 9,
    price: 618,
    priceNote: "per person",
    rating: 4.8,
    reviewCount: 61,
    description:
      "Start in Ho Chi Minh City and wind your way through the Mekong Delta's floating markets, cross into Cambodia by speedboat, explore Phnom Penh, and finish with Angkor Wat and Tonle Sap Lake. A tropical southern route with real river adventure.",
    badge: undefined,
    featured: false,
    destinations: [
      "Ho Chi Minh City",
      "Cu Chi Tunnels",
      "Mekong Delta",
      "Can Tho",
      "Chau Doc",
      "Phnom Penh",
      "Siem Reap",
      "Angkor Wat",
      "Tonle Sap Lake",
    ],
    countries: ["Vietnam", "Cambodia"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Dive into Ho Chi Minh City's lively buzz and modern energy",
      "Explore the Cu Chi Tunnels for a taste of ancient and modern history",
      "Visit two floating markets in the Mekong Delta and its tropical islands",
      "Arrive in Phnom Penh by speedboat and explore its ornate architecture",
      "Spend three nights in Siem Reap, Cambodia's action-packed hub",
      "Take a full-day tour of the breathtaking Angkor Wat UNESCO site",
      "Cruise Tonle Sap Lake and marvel at the natural beauty stretching to the horizon",
      "Enjoy insightful tours from local guides with free time throughout",
    ],
    includes: [
      "All transport with air conditioning, including airport transfers",
      "Accommodation (double, twin, or triple rooms)",
      "Daily breakfast at the hotel",
      "English-speaking guides on all tours",
      "Meals as listed in the itinerary",
      "All entrance fees and permits",
      "Bottled water (2 per person per tour day)",
    ],
    excludes: [
      "Vietnam and Cambodia visa stamp fees",
      "International flights and airport tax",
      "Activities or services during free time",
      "Services not mentioned in the itinerary",
      "Early check-in / late check-out surcharges",
      "Travel insurance",
      "Personal expenses",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Ho Chi Minh City Arrival",
        description:
          "Arrive in Ho Chi Minh City, meet your driver, and transfer to your hotel for free time to adjust.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Cu Chi Tunnels & Saigon City Tour",
        description:
          "Visit the Cu Chi Tunnels to explore the wartime underground network, then tour Ho Chi Minh City's pagodas, Chinatown, and Ben Thanh Market.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Cai Be Floating Market & Mekong Islands",
        description:
          "Boat through Cai Be floating market, then explore Tan Phong and An Binh islands for local crafts and tropical scenery before transferring to Can Tho.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Cai Rang Floating Market – Chau Doc",
        description:
          "Cruise through the bustling Cai Rang floating market early morning, then transfer to the border town of Chau Doc for free time.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 5,
        title: "Chau Doc – Speedboat to Phnom Penh",
        description:
          "Take an exciting speedboat across the border into Cambodia, arriving in Phnom Penh for free time in the capital.",
        meals: "Breakfast",
      },
      {
        dayNumber: 6,
        title: "Phnom Penh City Tour – Drive to Siem Reap",
        description:
          "Tour Phnom Penh's Royal Palace and key sites in the morning, then take the scenic drive to Siem Reap.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 7,
        title: "Ta Prohm – Angkor Wat – Angkor Thom",
        description:
          "Full day exploring the world wonder of Angkor Wat — from the jungle-wrapped Ta Prohm to the towering main temple and the ancient capital of Angkor Thom.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 8,
        title: "Tonle Sap Lake & Me Chrey Village",
        description:
          "Cruise Tonle Sap Lake and visit the floating Me Chrey village, then return to Siem Reap for your final free evening.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 9,
        title: "Departure from Siem Reap",
        description:
          "Transfer to Siem Reap airport for your onward flight. End of your tropical adventure.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/vietnam-cambodia-tropics-9-day-tour-WnGh.jpg",
  },

  // ──────────────────────────────────────────────
  // Tour 8: Highlight Of Vietnam And Cambodia 16 Day
  // ──────────────────────────────────────────────
  {
    name: "Highlights of Vietnam & Cambodia 16 Days",
    slug: "highlight-of-vietnam-and-cambodia-16-day",
    duration: "16 days / 15 nights",
    durationDays: 16,
    price: 1120,
    priceNote: "per person",
    rating: 4.9,
    reviewCount: 112,
    description:
      "A grand tour from Sapa's highlands to Angkor Wat's ancient temples. You'll trek mountain villages, cruise Ha Long Bay, drive the Hai Van Pass, wander Hoi An, float through the Mekong Delta, and explore Cambodia — all in 16 days.",
    badge: "Popular",
    featured: true,
    destinations: [
      "Hanoi",
      "Ninh Binh",
      "Sapa",
      "Ha Long Bay",
      "Hue",
      "Hoi An",
      "Ho Chi Minh City",
      "Mekong Delta",
      "Siem Reap",
    ],
    countries: ["Vietnam", "Cambodia"],
    tourType: "Vietnam & Cambodia",
    groupSize: "2–15 travelers",
    highlights: [
      "Take in the cultural atmosphere and historic sites of Hanoi",
      "Discover ancient architecture and nature in Ninh Binh province",
      "Trek through Sapa's mountain villages and enjoy stunning highland scenery",
      "Cruise Ha Long Bay for 2 days with kayaking, swimming, and cave exploration",
      "Tour Hue's Imperial Citadel and learn about Vietnam's royal history",
      "Wander UNESCO-recognised Hoi An and try hands-on farming in the rice paddies",
      "Explore the Cu Chi Tunnels and cruise the Mekong Delta",
      "Discover the beauty and hidden history of Angkor Wat in Siem Reap",
    ],
    includes: [
      "Accommodation (double or twin rooms) with daily breakfast",
      "Meals as listed in the itinerary",
      "All transport with air conditioning, including airport transfers",
      "1-night Ha Long Bay cruise",
      "Mekong Delta boat trip",
      "Tam Coc boat trip",
      "English-speaking guides on all tours",
      "Bottled water (2 per person per tour day)",
      "Entrance fees as listed in the itinerary",
    ],
    excludes: [
      "Domestic flights: Hanoi–Hue, Da Nang–Ho Chi Minh City",
      "International flight: Ho Chi Minh City–Siem Reap",
      "Vietnam visa stamp fees",
      "Activities or meals during free time",
      "International flights to/from Vietnam",
      "Meals or drinks not in the itinerary",
      "Early check-in / late check-out surcharges",
      "Travel insurance",
      "Personal expenses",
      "Tips for guides and drivers",
    ],
    itinerary: [
      {
        dayNumber: 1,
        title: "Hanoi Arrival",
        description:
          "Arrive at Hanoi airport, meet your driver, and transfer to your hotel in the Old Quarter for free time.",
        meals: "None",
      },
      {
        dayNumber: 2,
        title: "Hanoi – Tam Coc & Hoa Lu Day Tour",
        description:
          "Drive to Ninh Binh for a sampan ride through Tam Coc's caves and paddies, then visit the ancient capital of Hoa Lu.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 3,
        title: "Hanoi – Sapa & Village Trekking",
        description:
          "Take a limousine bus to Sapa, then trek to Lao Chai and Ta Van villages to meet local highland communities.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 4,
        title: "Sapa – Fansipan Peak – Return to Hanoi",
        description:
          "Free day to explore Sapa town or ride the cable car to Fansipan Peak, then take the evening bus back to Hanoi.",
        meals: "Breakfast",
      },
      {
        dayNumber: 5,
        title: "Hanoi – Ha Long Bay & Lan Ha Bay Cruise",
        description:
          "Transfer to Ha Long Bay and board your overnight cruise through the limestone karsts of Lan Ha Bay.",
        meals: "Breakfast, Lunch, Dinner",
      },
      {
        dayNumber: 6,
        title: "Lan Ha Bay – Hanoi – Fly to Hue",
        description:
          "Finish your cruise with a morning on the bay, transfer to Hanoi airport, and fly to the imperial city of Hue.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 7,
        title: "Hue City Tour",
        description:
          "Explore Hue's Imperial Citadel, royal tombs, and Thien Mu Pagoda on a full-day tour of the former capital.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 8,
        title: "Hue – Hai Van Pass – Hoi An",
        description:
          "Drive the spectacular Hai Van Pass with panoramic coastal views before arriving in charming Hoi An.",
        meals: "Breakfast",
      },
      {
        dayNumber: 9,
        title: "Hoi An – Half-Day Eco Tour",
        description:
          "Join a hands-on farming and fishing experience in the surrounding rice paddies, then enjoy free time in Hoi An.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 10,
        title: "Hoi An – Free Day",
        description:
          "A full day at your leisure to explore Hoi An's tailors, cafes, beaches, and lantern-lit streets.",
        meals: "Breakfast",
      },
      {
        dayNumber: 11,
        title: "Hoi An – Da Nang – Fly to Ho Chi Minh City",
        description:
          "Transfer to Da Nang airport and fly south to Ho Chi Minh City, with free time on arrival.",
        meals: "Breakfast",
      },
      {
        dayNumber: 12,
        title: "Cu Chi Tunnels & Ho Chi Minh City Tour",
        description:
          "Visit the Cu Chi Tunnels for wartime history, then tour Ho Chi Minh City's key sites and markets.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 13,
        title: "Full-Day Mekong Delta Boat Trip",
        description:
          "Cruise through the Mekong Delta visiting tropical islands, local workshops, and experiencing river life.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 14,
        title: "Ho Chi Minh City – Fly to Siem Reap",
        description:
          "Free morning in Ho Chi Minh City, then fly to Siem Reap, Cambodia — gateway to Angkor Wat.",
        meals: "Breakfast",
      },
      {
        dayNumber: 15,
        title: "Siem Reap – Remote Temples Tour",
        description:
          "Discover lesser-visited temples including Banteay Srei and other sacred sites outside the main Angkor complex.",
        meals: "Breakfast, Lunch",
      },
      {
        dayNumber: 16,
        title: "Angkor Wat Tour – Departure",
        description:
          "Full-day exploration of Angkor Wat, Ta Prohm, and Angkor Thom before transferring to the airport for departure.",
        meals: "Breakfast",
      },
    ],
    imageUrl:
      "https://www.vietnamescapetours.com/uploads/tours/images/thumb_img/highlight-of-vietnam-and-cambodia-16-day-XCgF.jpg",
  },
]
