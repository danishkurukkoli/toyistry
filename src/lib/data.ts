import { Product, Review } from "./types";

export const products: Product[] = [
  // SOFT TOYS
  {
    id: "st1",
    name: "Cuddle Bear Classic 45cm",
    slug: "cuddle-bear-classic-45cm",
    description: "Super-soft huggable teddy bear with embroidered eyes — safe from birth.",
    longDescription: "Our best-loved teddy, made from ultra-soft recycled plush with a hypoallergenic fibre fill. Eyes and nose are embroidered rather than plastic, so there is nothing to come loose — safe for babies from day one. Machine washable at 30°C and it fluffs right back up.",
    price: 899,
    compareAtPrice: 1299,
    category: "soft-toys",
    images: [
      "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
    ],
    rating: 4.8,
    reviewCount: 412,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["bestseller", "0-2 years", "gift"],
    features: ["Embroidered eyes — no choking hazard", "Hypoallergenic fill", "Machine washable", "Recycled plush fabric", "Safe from birth"],
    colors: ["Honey Brown", "Cream", "Grey"],
  },
  {
    id: "st2",
    name: "Jungle Friends Plush Set (4 pc)",
    slug: "jungle-friends-plush-set",
    description: "Elephant, lion, giraffe and monkey — a whole jungle in one box.",
    longDescription: "Four palm-sized jungle friends with chunky stitching and bright, baby-safe dyes. Perfect for imaginative play, cot decor or as a first gifting set. Each animal is about 18cm tall and light enough for little hands to carry around all day.",
    price: 1199,
    compareAtPrice: 1699,
    category: "soft-toys",
    images: [
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600&h=600&fit=crop",
    ],
    rating: 4.6,
    reviewCount: 218,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["gift", "1-3 years", "set"],
    features: ["Set of 4 animals", "18cm each", "Non-toxic dyes", "Double-stitched seams", "Gift-ready box"],
    colors: ["Multicolour"],
  },

  // BUILDING BLOCKS
  {
    id: "bb1",
    name: "Rainbow Builders 250-Piece Set",
    slug: "rainbow-builders-250-piece-set",
    description: "250 chunky interlocking bricks in 10 colours with a storage tub.",
    longDescription: "A classic open-ended building set that grows with your child. The 250 bricks come in 10 bright colours and 6 shapes, all compatible with standard building blocks. Smooth-moulded edges, BPA-free ABS plastic, and a stackable storage tub with a scoop lid so clean-up takes thirty seconds.",
    price: 1499,
    compareAtPrice: 2199,
    category: "building-blocks",
    images: [
      "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1560961911-ba7ef651a56c?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
    ],
    rating: 4.9,
    reviewCount: 736,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["bestseller", "3-6 years", "creative"],
    features: ["250 pieces, 10 colours", "Compatible with standard bricks", "BPA-free ABS", "Storage tub included", "Idea booklet inside"],
    colors: ["Multicolour"],
  },
  {
    id: "bb2",
    name: "Magnetic Tiles Starter 60-Piece",
    slug: "magnetic-tiles-starter-60",
    description: "Translucent magnetic tiles that click into towers, houses and rockets.",
    longDescription: "Squares, triangles and arches with securely riveted magnets that snap together from any angle. The translucent panels glow beautifully on a light table or a sunny window. Rated for ages 3+, with ultrasonically welded seams that stand up to years of building and knocking down.",
    price: 2299,
    compareAtPrice: 3199,
    category: "building-blocks",
    images: [
      "https://images.unsplash.com/photo-1560961911-ba7ef651a56c?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
    ],
    rating: 4.7,
    reviewCount: 389,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["trending", "3-6 years", "creative"],
    features: ["60 translucent tiles", "Riveted magnets", "Ultrasonic welded seams", "Light-table friendly", "Idea cards included"],
    colors: ["Multicolour"],
  },

  // LEARNING & STEM
  {
    id: "lr1",
    name: "Little Scientist Lab Kit",
    slug: "little-scientist-lab-kit",
    description: "25 safe, mess-friendly experiments with real lab tools.",
    longDescription: "Volcanoes, colour-changing cabbage juice, crystal growing and slime chemistry — 25 experiments a 7-year-old can run at the kitchen table. Includes goggles, test tubes, a stand, pipettes and a 40-page illustrated manual written with a school science teacher. All reagents are food-grade and non-toxic.",
    price: 1799,
    compareAtPrice: 2499,
    category: "learning",
    images: [
      "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
    ],
    rating: 4.7,
    reviewCount: 291,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["bestseller", "6-9 years", "stem"],
    features: ["25 guided experiments", "Real goggles & test tubes", "40-page manual", "Food-grade reagents", "Teacher-reviewed"],
    colors: ["Multicolour"],
  },
  {
    id: "lr2",
    name: "Wooden Alphabet & Number Puzzle",
    slug: "wooden-alphabet-number-puzzle",
    description: "Chunky peg puzzle for early letters, numbers and fine motor skills.",
    longDescription: "Solid rubberwood boards with 26 letters and 10 numbers, each piece cut thick enough for a toddler grip and finished with water-based, saliva-safe paint. A quiet, screen-free way to build letter recognition, pincer grip and patience.",
    price: 749,
    category: "learning",
    images: [
      "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
    ],
    rating: 4.6,
    reviewCount: 184,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["1-3 years", "wooden", "montessori"],
    features: ["Solid rubberwood", "Water-based safe paint", "36 chunky pieces", "Smooth sanded edges", "Screen-free learning"],
    colors: ["Natural"],
  },

  // RIDE-ONS & OUTDOOR
  {
    id: "ro1",
    name: "Balance Bike Explorer 12\"",
    slug: "balance-bike-explorer-12",
    description: "No-pedal balance bike that teaches cycling in a weekend.",
    longDescription: "The fastest, least frightening way to learn to ride. A lightweight steel frame (3.2kg), puncture-proof EVA tyres and a seat that adjusts from 33cm to 42cm, so it fits from about 2 to 5 years. No pedals means kids learn balance first — most move straight to a pedal cycle with no training wheels at all.",
    price: 3499,
    compareAtPrice: 4799,
    category: "ride-ons",
    images: [
      "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&h=600&fit=crop",
    ],
    rating: 4.8,
    reviewCount: 156,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["trending", "2-5 years", "outdoor"],
    features: ["3.2kg lightweight frame", "Puncture-proof tyres", "Adjustable 33–42cm seat", "Sealed bearings", "Tools included"],
    colors: ["Sage Green", "Sky Blue", "Berry Red"],
  },
  {
    id: "ro2",
    name: "Garden Bubble Machine",
    slug: "garden-bubble-machine",
    description: "Thousands of bubbles a minute — instant party in the backyard.",
    longDescription: "Fill, switch on, and the garden disappears behind a wall of bubbles. Runs on batteries or USB power, comes with 500ml of concentrate, and the tray lifts out for rinsing so it doesn't get sticky. Kids from 3 to 10 lose entire afternoons to this one.",
    price: 999,
    compareAtPrice: 1399,
    category: "ride-ons",
    images: [
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
    ],
    rating: 4.4,
    reviewCount: 327,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["3-6 years", "outdoor", "party"],
    features: ["Battery or USB powered", "500ml concentrate included", "Removable tray", "Quiet motor", "Two speed settings"],
    colors: ["Yellow", "Blue"],
  },

  // GAMES & PUZZLES
  {
    id: "gp1",
    name: "Family Game Night Board Game",
    slug: "family-game-night-board-game",
    description: "Fast, funny and rule-light — playable in 20 minutes by ages 6+.",
    longDescription: "A co-operative board game where the family works together to get everyone home before the storm. Rules take three minutes to explain, a round takes twenty, and the difficulty dials up as kids get better. Thick linen-finish board, wooden pawns and a box that actually closes after the first play.",
    price: 1299,
    category: "games-puzzles",
    images: [
      "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1632501641765-e568d28b0015?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1606503153255-59d8b8b82176?w=600&h=600&fit=crop",
    ],
    rating: 4.7,
    reviewCount: 203,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["bestseller", "6-9 years", "family"],
    features: ["2–5 players", "20 minute rounds", "Co-operative play", "Wooden pawns", "Linen-finish board"],
    colors: ["Multicolour"],
  },
  {
    id: "gp2",
    name: "Safari 100-Piece Floor Puzzle",
    slug: "safari-100-piece-floor-puzzle",
    description: "Extra-thick jigsaw pieces that survive enthusiastic hands.",
    longDescription: "A 100-piece floor puzzle that builds into a 60x45cm safari scene packed with animals to spot and name. Pieces are 2mm greyboard — thick enough that they don't bend when a four-year-old presses too hard — printed with soy-based inks and a matte finish that doesn't glare under room lights.",
    price: 649,
    compareAtPrice: 899,
    category: "games-puzzles",
    images: [
      "https://images.unsplash.com/photo-1606503153255-59d8b8b82176?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=600&h=600&fit=crop",
    ],
    rating: 4.5,
    reviewCount: 141,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["3-6 years", "quiet-play"],
    features: ["100 extra-thick pieces", "60x45cm finished size", "Soy-based inks", "Matte anti-glare finish", "Poster included"],
    colors: ["Multicolour"],
  },

  // BABY & TODDLER
  {
    id: "bt1",
    name: "Silicone Stacking Rings",
    slug: "silicone-stacking-rings",
    description: "Food-grade silicone rings — safe to chew, easy to grip, dishwasher friendly.",
    longDescription: "The first toy most babies actually use. Six graded rings in soft food-grade silicone that squish, stack and survive the teething phase. No BPA, no phthalates, no printed coatings to flake off. Rinse them, boil them or run them through the dishwasher.",
    price: 599,
    compareAtPrice: 849,
    category: "baby-toddler",
    images: [
      "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
    ],
    rating: 4.6,
    reviewCount: 268,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["0-2 years", "teething", "gift"],
    features: ["Food-grade silicone", "BPA & phthalate free", "Dishwasher safe", "Boil to sterilise", "Six graded rings"],
    colors: ["Pastel", "Earth Tones"],
  },
  {
    id: "bt2",
    name: "Wooden Pull-Along Duck",
    slug: "wooden-pull-along-duck",
    description: "A first-walker classic with a gentle clack and wobbling feet.",
    longDescription: "Beechwood body, cotton cord and rubber-rimmed wheels that won't mark the floor or wake the house. The feet flap as it rolls, which is exactly the encouragement a new walker needs. Finished in water-based paint, tested to EN71 toy-safety standards.",
    price: 899,
    category: "baby-toddler",
    images: [
      "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
    ],
    rating: 4.5,
    reviewCount: 97,
    inStock: true,
    prepaidOnly: false,
    fullCod: false,
    fullCodCharge: 0,
    tags: ["1-3 years", "wooden", "montessori"],
    features: ["Solid beechwood", "Rubber-rimmed wheels", "Water-based paint", "EN71 tested", "Cotton pull cord"],
    colors: ["Natural"],
  },
];

export const reviews: Review[] = [
  { id: "r1", productId: "st1", author: "Anoop K.", rating: 5, title: "Softer than expected", content: "Bought this for my daughter's first birthday. It is genuinely soft, not the scratchy kind you get in local shops. Washed it once already and it came out fine. Delivered to Malappuram in 2 days.", date: "2026-03-15", verified: true },
  { id: "r2", productId: "st1", author: "Fathima S.", rating: 4, title: "Good size, slightly costly", content: "The bear is big and my son sleeps with it every night now. Stitching is strong even after he drags it everywhere. Only thing is I felt the price is slightly on the higher side, but quality is there.", date: "2026-02-28", verified: true },
  { id: "r3", productId: "bb1", author: "Rijin M.", rating: 5, title: "Kept both kids busy for hours", content: "250 pieces sounds like a lot but they use every one of them. Fits with the blocks we already had at home. The storage tub is the best part honestly, cleanup is not a fight anymore.", date: "2026-01-10", verified: true },
  { id: "r4", productId: "bb2", author: "Ashique P.", rating: 5, title: "Worth every rupee", content: "My 4 year old builds rockets and houses with this daily. Magnets are strong, nothing has come loose in 3 months. Even I sit and play with it sometimes. Delivery to Kozhikode was quick.", date: "2026-03-20", verified: true },
  { id: "r5", productId: "lr1", author: "Neethu R.", rating: 4, title: "Nice kit, needs adult supervision", content: "The experiments are genuinely fun and the manual explains everything simply. My son is 7 so I have to sit with him for most of it. A few chemicals finished fast but refills are easy to get.", date: "2026-02-15", verified: true },
  { id: "r6", productId: "ro1", author: "Sajith V.", rating: 5, title: "She learned to cycle in 4 days", content: "I was doubtful about a bike without pedals but it really works. Within a week she was balancing on her own and now rides a normal cycle without training wheels. Very light, she can lift it herself.", date: "2026-03-18", verified: true },
  { id: "r7", productId: "ro2", author: "Amina N.", rating: 4, title: "Kids love it, batteries drain fast", content: "Bubbles come out non-stop and the whole neighbourhood kids gathered in our yard. Only issue is batteries finish quickly, so I use the USB cable with a power bank now. Works much better that way.", date: "2026-02-22", verified: true },
  { id: "r8", productId: "gp1", author: "Vishnu T.", rating: 4, title: "Good for family time", content: "We play this after dinner most weekends. Rules are simple enough that my 6 year old understood in one round. Box quality is decent. Wish there were a few more levels but overall satisfied.", date: "2026-03-01", verified: true },
  { id: "r9", productId: "bt1", author: "Amal K.", rating: 5, title: "Perfect for teething stage", content: "My baby chews on these constantly and they still look new. No smell, no colour coming off. I just boil them once a week. Bought a second set for my sister's baby also.", date: "2026-01-05", verified: true },
  { id: "r10", productId: "gp2", author: "Shamna P.", rating: 5, title: "Thick pieces, no bending", content: "Ordered because my previous puzzle pieces used to bend and tear. These are properly thick. The picture is bright and my daughter names all the animals while solving. Good buy for the price.", date: "2026-03-10", verified: true },
];

export function getProductBySlug(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function getProductsByCategory(category: string): Product[] {
  return products.filter((p) => p.category === category);
}

export function getReviewsByProductId(productId: string): Review[] {
  return reviews.filter((r) => r.productId === productId);
}

export function getFeaturedProducts(): Product[] {
  return products.filter((p) => p.tags.includes("bestseller"));
}

export function getTrendingProducts(): Product[] {
  return products.filter((p) => p.tags.includes("trending"));
}

export function searchProducts(query: string): Product[] {
  const q = query.toLowerCase();
  return products.filter(
    (p) =>
      p.name.toLowerCase().includes(q) ||
      p.description.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      p.tags.some((t) => t.toLowerCase().includes(q))
  );
}

export const categories = [
  {
    name: "Soft Toys",
    slug: "soft-toys",
    emoji: "\u{1F9F8}",
    description: "Huggable friends, safe from day one",
    image: "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600&h=400&fit=crop",
    count: products.filter((p) => p.category === "soft-toys").length,
  },
  {
    name: "Building Blocks",
    slug: "building-blocks",
    emoji: "\u{1F9F1}",
    description: "Bricks, tiles and endless towers",
    image: "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600&h=400&fit=crop",
    count: products.filter((p) => p.category === "building-blocks").length,
  },
  {
    name: "Learning & STEM",
    slug: "learning",
    emoji: "\u{1F52C}",
    description: "Science, letters and screen-free curiosity",
    image: "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=600&h=400&fit=crop",
    count: products.filter((p) => p.category === "learning").length,
  },
  {
    name: "Ride-Ons & Outdoor",
    slug: "ride-ons",
    emoji: "\u{1F6F4}",
    description: "Balance bikes, bubbles and backyard fun",
    image: "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&h=400&fit=crop",
    count: products.filter((p) => p.category === "ride-ons").length,
  },
  {
    name: "Games & Puzzles",
    slug: "games-puzzles",
    emoji: "\u{1F9E9}",
    description: "Board games and jigsaws for the whole family",
    image: "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=600&h=400&fit=crop",
    count: products.filter((p) => p.category === "games-puzzles").length,
  },
  {
    name: "Baby & Toddler",
    slug: "baby-toddler",
    emoji: "\u{1F37C}",
    description: "First toys, chew-safe and washable",
    image: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&h=400&fit=crop",
    count: products.filter((p) => p.category === "baby-toddler").length,
  },
];

/**
 * Age buckets. `tag` matches the age tag stored on each product, so the age
 * filter on /products and the age links in the nav are the same query.
 */
export const ageGroups = [
  { label: "0\u20132", tag: "0-2 years", blurb: "Grip, chew & cuddle" },
  { label: "1\u20133", tag: "1-3 years", blurb: "First words & wheels" },
  { label: "2\u20135", tag: "2-5 years", blurb: "Balance & pretend play" },
  { label: "3\u20136", tag: "3-6 years", blurb: "Building & sorting" },
  { label: "6\u20139", tag: "6-9 years", blurb: "Science & strategy" },
];

/** Price bands used by the gift finder and the shop filters. */
export const priceBands = [
  { label: "Under \u20B9750", max: 750 },
  { label: "\u20B9750\u2013\u20B91500", min: 750, max: 1500 },
  { label: "\u20B91500\u2013\u20B92500", min: 1500, max: 2500 },
  { label: "\u20B92500+", min: 2500 },
];
