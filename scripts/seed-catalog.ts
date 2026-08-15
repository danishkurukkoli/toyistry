/* eslint-disable @typescript-eslint/no-require-imports */
/**
 * Seed the Toyistry storefront with a starter toy catalogue and reviews.
 *
 * Safe to re-run: products are matched by slug and upserted, and each product's
 * reviews are cleared before its seed reviews are re-inserted, so you never end
 * up with duplicates. It does not touch products you added yourself in admin.
 *
 * Run: npx tsx scripts/seed-catalog.ts
 */

const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

// Load .env.local manually
const envPath = path.resolve(__dirname, "../.env.local");
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, "utf-8");
  for (const line of envContent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

const MONGODB_URI = process.env.MONGODB_URI;
if (!MONGODB_URI) {
  console.error("MONGODB_URI not set");
  process.exit(1);
}

const ReviewSchema = new mongoose.Schema(
  {
    productId: { type: String, required: true },
    author: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 5 },
    title: { type: String, required: true },
    content: { type: String, required: true },
    verified: { type: Boolean, default: true },
  },
  { timestamps: true }
);

// Deliberately loose — the app's own Product model owns the real shape; this
// script only needs to write the storefront fields.
const ProductSchema = new mongoose.Schema({}, { strict: false, timestamps: true });

const Review = mongoose.models.Review || mongoose.model("Review", ReviewSchema);
const Product = mongoose.models.Product || mongoose.model("Product", ProductSchema);

type SeedProduct = {
  name: string;
  slug: string;
  description: string;
  longDescription: string;
  price: number;
  compareAtPrice?: number;
  category: string;
  images: string[];
  tags: string[];
  features: string[];
  colors: string[];
};

const seedProducts: SeedProduct[] = [
  {
    name: "Cuddle Bear Classic 45cm",
    slug: "cuddle-bear-classic-45cm",
    description: "Super-soft huggable teddy bear with embroidered eyes — safe from birth.",
    longDescription:
      "Our best-loved teddy, made from ultra-soft recycled plush with a hypoallergenic fibre fill. Eyes and nose are embroidered rather than plastic, so there is nothing to come loose — safe for babies from day one. Machine washable at 30°C and it fluffs right back up.",
    price: 899,
    compareAtPrice: 1299,
    category: "soft-toys",
    images: [
      "https://images.unsplash.com/photo-1559454403-b8fb88521f11?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&h=600&fit=crop",
    ],
    tags: ["bestseller", "0-2 years", "gift"],
    features: ["Embroidered eyes — no choking hazard", "Hypoallergenic fill", "Machine washable", "Recycled plush fabric", "Safe from birth"],
    colors: ["Honey Brown", "Cream", "Grey"],
  },
  {
    name: "Jungle Friends Plush Set (4 pc)",
    slug: "jungle-friends-plush-set",
    description: "Elephant, lion, giraffe and monkey — a whole jungle in one box.",
    longDescription:
      "Four palm-sized jungle friends with chunky stitching and bright, baby-safe dyes. Perfect for imaginative play, cot decor or as a first gifting set. Each animal is about 18cm tall and light enough for little hands to carry around all day.",
    price: 1199,
    compareAtPrice: 1699,
    category: "soft-toys",
    images: [
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
    ],
    tags: ["gift", "1-3 years", "set"],
    features: ["Set of 4 animals", "18cm each", "Non-toxic dyes", "Double-stitched seams", "Gift-ready box"],
    colors: ["Multicolour"],
  },
  {
    name: "Rainbow Builders 250-Piece Set",
    slug: "rainbow-builders-250-piece-set",
    description: "250 chunky interlocking bricks in 10 colours with a storage tub.",
    longDescription:
      "A classic open-ended building set that grows with your child. The 250 bricks come in 10 bright colours and 6 shapes, all compatible with standard building blocks. Smooth-moulded edges, BPA-free ABS plastic, and a stackable storage tub with a scoop lid so clean-up takes thirty seconds.",
    price: 1499,
    compareAtPrice: 2199,
    category: "building-blocks",
    images: [
      "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1560961911-ba7ef651a56c?w=600&h=600&fit=crop",
    ],
    tags: ["bestseller", "3-6 years", "creative"],
    features: ["250 pieces, 10 colours", "Compatible with standard bricks", "BPA-free ABS", "Storage tub included", "Idea booklet inside"],
    colors: ["Multicolour"],
  },
  {
    name: "Magnetic Tiles Starter 60-Piece",
    slug: "magnetic-tiles-starter-60",
    description: "Translucent magnetic tiles that click into towers, houses and rockets.",
    longDescription:
      "Squares, triangles and arches with securely riveted magnets that snap together from any angle. The translucent panels glow beautifully on a light table or a sunny window. Rated for ages 3+, with ultrasonically welded seams that stand up to years of building and knocking down.",
    price: 2299,
    compareAtPrice: 3199,
    category: "building-blocks",
    images: [
      "https://images.unsplash.com/photo-1560961911-ba7ef651a56c?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1587654780291-39c9404d746b?w=600&h=600&fit=crop",
    ],
    tags: ["trending", "3-6 years", "creative"],
    features: ["60 translucent tiles", "Riveted magnets", "Ultrasonic welded seams", "Light-table friendly", "Idea cards included"],
    colors: ["Multicolour"],
  },
  {
    name: "Little Scientist Lab Kit",
    slug: "little-scientist-lab-kit",
    description: "25 safe, mess-friendly experiments with real lab tools.",
    longDescription:
      "Volcanoes, colour-changing cabbage juice, crystal growing and slime chemistry — 25 experiments a 7-year-old can run at the kitchen table. Includes goggles, test tubes, a stand, pipettes and a 40-page illustrated manual written with a school science teacher. All reagents are food-grade and non-toxic.",
    price: 1799,
    compareAtPrice: 2499,
    category: "learning",
    images: [
      "https://images.unsplash.com/photo-1554475901-4538ddfbccc2?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=600&h=600&fit=crop",
    ],
    tags: ["bestseller", "6-9 years", "stem"],
    features: ["25 guided experiments", "Real goggles & test tubes", "40-page manual", "Food-grade reagents", "Teacher-reviewed"],
    colors: ["Multicolour"],
  },
  {
    name: "Wooden Alphabet & Number Puzzle",
    slug: "wooden-alphabet-number-puzzle",
    description: "Chunky peg puzzle for early letters, numbers and fine motor skills.",
    longDescription:
      "Solid rubberwood boards with 26 letters and 10 numbers, each piece cut thick enough for a toddler grip and finished with water-based, saliva-safe paint. A quiet, screen-free way to build letter recognition, pincer grip and patience.",
    price: 749,
    category: "learning",
    images: [
      "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1545558014-8692077e9b5c?w=600&h=600&fit=crop",
    ],
    tags: ["1-3 years", "wooden", "montessori"],
    features: ["Solid rubberwood", "Water-based safe paint", "36 chunky pieces", "Smooth sanded edges", "Screen-free learning"],
    colors: ["Natural"],
  },
  {
    name: 'Balance Bike Explorer 12"',
    slug: "balance-bike-explorer-12",
    description: "No-pedal balance bike that teaches cycling in a weekend.",
    longDescription:
      "The fastest, least frightening way to learn to ride. A lightweight steel frame (3.2kg), puncture-proof EVA tyres and a seat that adjusts from 33cm to 42cm, so it fits from about 2 to 5 years. No pedals means kids learn balance first — most move straight to a pedal cycle with no training wheels at all.",
    price: 3499,
    compareAtPrice: 4799,
    category: "ride-ons",
    images: [
      "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
    ],
    tags: ["trending", "2-5 years", "outdoor"],
    features: ["3.2kg lightweight frame", "Puncture-proof tyres", "Adjustable 33–42cm seat", "Sealed bearings", "Tools included"],
    colors: ["Sage Green", "Sky Blue", "Berry Red"],
  },
  {
    name: "Garden Bubble Machine",
    slug: "garden-bubble-machine",
    description: "Thousands of bubbles a minute — instant party in the backyard.",
    longDescription:
      "Fill, switch on, and the garden disappears behind a wall of bubbles. Runs on batteries or USB power, comes with 500ml of concentrate, and the tray lifts out for rinsing so it doesn't get sticky. Kids from 3 to 10 lose entire afternoons to this one.",
    price: 999,
    compareAtPrice: 1399,
    category: "ride-ons",
    images: [
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1502086223501-7ea6ecd79368?w=600&h=600&fit=crop",
    ],
    tags: ["3-6 years", "outdoor", "party"],
    features: ["Battery or USB powered", "500ml concentrate included", "Removable tray", "Quiet motor", "Two speed settings"],
    colors: ["Yellow", "Blue"],
  },
  {
    name: "Family Game Night Board Game",
    slug: "family-game-night-board-game",
    description: "Fast, funny and rule-light — playable in 20 minutes by ages 6+.",
    longDescription:
      "A co-operative board game where the family works together to get everyone home before the storm. Rules take three minutes to explain, a round takes twenty, and the difficulty dials up as kids get better. Thick linen-finish board, wooden pawns and a box that actually closes after the first play.",
    price: 1299,
    category: "games-puzzles",
    images: [
      "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1632501641765-e568d28b0015?w=600&h=600&fit=crop",
    ],
    tags: ["bestseller", "6-9 years", "family"],
    features: ["2–5 players", "20 minute rounds", "Co-operative play", "Wooden pawns", "Linen-finish board"],
    colors: ["Multicolour"],
  },
  {
    name: "Safari 100-Piece Floor Puzzle",
    slug: "safari-100-piece-floor-puzzle",
    description: "Extra-thick jigsaw pieces that survive enthusiastic hands.",
    longDescription:
      "A 100-piece floor puzzle that builds into a 60x45cm safari scene packed with animals to spot and name. Pieces are 2mm greyboard — thick enough that they don't bend when a four-year-old presses too hard — printed with soy-based inks and a matte finish that doesn't glare under room lights.",
    price: 649,
    compareAtPrice: 899,
    category: "games-puzzles",
    images: [
      "https://images.unsplash.com/photo-1606503153255-59d8b8b82176?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1611996575749-79a3a250f948?w=600&h=600&fit=crop",
    ],
    tags: ["3-6 years", "quiet-play"],
    features: ["100 extra-thick pieces", "60x45cm finished size", "Soy-based inks", "Matte anti-glare finish", "Poster included"],
    colors: ["Multicolour"],
  },
  {
    name: "Silicone Stacking Rings",
    slug: "silicone-stacking-rings",
    description: "Food-grade silicone rings — safe to chew, easy to grip, dishwasher friendly.",
    longDescription:
      "The first toy most babies actually use. Six graded rings in soft food-grade silicone that squish, stack and survive the teething phase. No BPA, no phthalates, no printed coatings to flake off. Rinse them, boil them or run them through the dishwasher.",
    price: 599,
    compareAtPrice: 849,
    category: "baby-toddler",
    images: [
      "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1519689680058-324335c77eba?w=600&h=600&fit=crop",
    ],
    tags: ["0-2 years", "teething", "gift"],
    features: ["Food-grade silicone", "BPA & phthalate free", "Dishwasher safe", "Boil to sterilise", "Six graded rings"],
    colors: ["Pastel", "Earth Tones"],
  },
  {
    name: "Wooden Pull-Along Duck",
    slug: "wooden-pull-along-duck",
    description: "A first-walker classic with a gentle clack and wobbling feet.",
    longDescription:
      "Beechwood body, cotton cord and rubber-rimmed wheels that won't mark the floor or wake the house. The feet flap as it rolls, which is exactly the encouragement a new walker needs. Finished in water-based paint, tested to EN71 toy-safety standards.",
    price: 899,
    category: "baby-toddler",
    images: [
      "https://images.unsplash.com/photo-1596461404969-9ae70f2830c1?w=600&h=600&fit=crop",
      "https://images.unsplash.com/photo-1516627145497-ae6968895b74?w=600&h=600&fit=crop",
    ],
    tags: ["1-3 years", "wooden", "montessori"],
    features: ["Solid beechwood", "Rubber-rimmed wheels", "Water-based paint", "EN71 tested", "Cotton pull cord"],
    colors: ["Natural"],
  },
];

// Reviews with Kerala names — grouped per product slug
const toyReviews: Record<string, { author: string; rating: number; title: string; content: string }[]> = {
  "cuddle-bear-classic-45cm": [
    { author: "Anoop Krishnan", rating: 5, title: "Softer than expected", content: "Bought this for my daughter's first birthday. It is genuinely soft, not the scratchy kind you get in local shops. Washed it once already and it came out fine." },
    { author: "Fathima Shirin", rating: 4, title: "Good size, slightly costly", content: "The bear is big and my son sleeps with it every night now. Stitching is strong even after he drags it everywhere. Only thing is the price felt slightly high." },
    { author: "Deepa Menon", rating: 5, title: "Perfect gift", content: "Gifted this at a baby shower and everyone asked where I got it from. No plastic eyes, which was the main thing I was checking for. Packing was neat." },
  ],
  "jungle-friends-plush-set": [
    { author: "Reshma Thomas", rating: 5, title: "All four are cute", content: "My twins fight over the elephant but otherwise a lovely set. Size is small so they carry them everywhere. Colours have not faded after two washes." },
    { author: "Nikhil Varma", rating: 4, title: "Good value for four toys", content: "Works out cheap per toy compared to buying singles. The monkey's stitching came slightly loose but support offered a replacement immediately." },
  ],
  "rainbow-builders-250-piece-set": [
    { author: "Rijin Mathew", rating: 5, title: "Kept both kids busy for hours", content: "250 pieces sounds like a lot but they use every one of them. Fits with the blocks we already had at home. The storage tub is the best part honestly." },
    { author: "Sneha Pillai", rating: 5, title: "No sharp edges anywhere", content: "I checked every piece before giving it to my 3 year old. Smooth mould, no flash marks, no smell. Very happy with the quality for this price." },
    { author: "Basheer Ali", rating: 4, title: "Great set, wish it had more wheels", content: "Excellent bricks and bright colours. My son wanted to build cars so I had to order wheel pieces separately. Otherwise nothing to complain about." },
  ],
  "magnetic-tiles-starter-60": [
    { author: "Ashique Rahman", rating: 5, title: "Worth every rupee", content: "My 4 year old builds rockets and houses with this daily. Magnets are strong, nothing has come loose in 3 months. Even I sit and play with it sometimes." },
    { author: "Divya Nair", rating: 5, title: "Best toy we bought this year", content: "Screen time has genuinely reduced since this arrived. She holds them up to the window to see the colours. Very well made, seams are solid." },
  ],
  "little-scientist-lab-kit": [
    { author: "Neethu Raj", rating: 4, title: "Nice kit, needs adult supervision", content: "The experiments are genuinely fun and the manual explains everything simply. My son is 7 so I have to sit with him for most of it. A few chemicals finished fast." },
    { author: "Sarath Chandran", rating: 5, title: "Manual is excellent", content: "The instructions are written clearly with pictures for each step. My daughter did the volcano and the crystal one on her own after I showed her once." },
  ],
  "wooden-alphabet-number-puzzle": [
    { author: "Meera Suresh", rating: 5, title: "Solid wood, no smell", content: "Proper heavy wood, not the light cheap kind. Paint has no smell at all which was my main worry since my daughter puts everything in her mouth." },
    { author: "Jithin George", rating: 4, title: "Learning letters faster", content: "He recognises about half the alphabet now after a month. Pegs are easy for small fingers to hold. Board corners could be a bit more rounded." },
  ],
  "balance-bike-explorer-12": [
    { author: "Sajith Varghese", rating: 5, title: "She learned to cycle in 4 days", content: "I was doubtful about a bike without pedals but it really works. Within a week she was balancing on her own and now rides a normal cycle without training wheels." },
    { author: "Anjali Menon", rating: 5, title: "Very light, she lifts it herself", content: "Assembly took ten minutes with the tools in the box. Seat adjusts easily as she grows. Tyres do not need any air which is a relief." },
    { author: "Rahul Nambiar", rating: 4, title: "Good bike, paint chips easily", content: "Performance is excellent and my son loves it. Only issue is the paint chipped where he drops it on the concrete. Does not affect anything though." },
  ],
  "garden-bubble-machine": [
    { author: "Amina Nasrin", rating: 4, title: "Kids love it, batteries drain fast", content: "Bubbles come out non-stop and the whole neighbourhood kids gathered in our yard. Only issue is batteries finish quickly, so I use the USB cable now." },
    { author: "Vipin Das", rating: 5, title: "Instant birthday party", content: "Used this at my daughter's birthday and it was the highlight. Very quiet motor, so it does not drown out the music. Easy to clean afterwards." },
  ],
  "family-game-night-board-game": [
    { author: "Vishnu Thampi", rating: 4, title: "Good for family time", content: "We play this after dinner most weekends. Rules are simple enough that my 6 year old understood in one round. Wish there were a few more levels." },
    { author: "Lakshmi Pillai", rating: 5, title: "Everyone actually plays together", content: "Because it is co-operative there are no tantrums about losing, which was the whole problem with our old games. Board and pieces feel sturdy." },
  ],
  "safari-100-piece-floor-puzzle": [
    { author: "Shamna Parveen", rating: 5, title: "Thick pieces, no bending", content: "Ordered because my previous puzzle pieces used to bend and tear. These are properly thick. The picture is bright and she names all the animals while solving." },
    { author: "Tom Joseph", rating: 4, title: "Bigger than I expected", content: "Takes up half the living room floor when finished, which the kids love. Print quality is sharp and there is no glare under the tube light." },
  ],
  "silicone-stacking-rings": [
    { author: "Amal Krishna", rating: 5, title: "Perfect for teething stage", content: "My baby chews on these constantly and they still look new. No smell, no colour coming off. I just boil them once a week. Bought a second set for my sister." },
    { author: "Haritha Menon", rating: 5, title: "Easy to clean", content: "Goes straight in the dishwasher which is a huge help. Soft enough that it does not hurt when she throws it, and the colours are lovely and muted." },
  ],
  "wooden-pull-along-duck": [
    { author: "Praveen Kumar", rating: 4, title: "Classic toy, well made", content: "Reminds me of the toys we had growing up. Wheels have rubber rims so no scratches on the floor and it is not too loud. Cord length is good." },
    { author: "Sruthi Balan", rating: 5, title: "Encouraged him to walk", content: "He wanted to pull it around so much that he started walking properly within two weeks. Paint is smooth and there is no splintering anywhere." },
  ],
};

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log("Connected to MongoDB");

  let created = 0;
  let updated = 0;
  let reviewsAdded = 0;

  for (const seedProduct of seedProducts) {
    const existing = await Product.findOne({ slug: seedProduct.slug });

    const doc = {
      ...seedProduct,
      videos: [],
      inStock: true,
      hidden: false,
      prepaidOnly: false,
      fullCod: false,
      fullCodCharge: 0,
      codAdvance: 50,
      sizes: [],
      variants: [],
      packOptionsEnabled: false,
      packTiers: [],
      sku: seedProduct.slug.toUpperCase().replace(/-/g, "").slice(0, 12),
      quantity: 25,
      lowStockThreshold: 5,
      trackInventory: true,
      weightUnit: "kg",
      status: "active",
      vendor: "Toyistry",
      productType: seedProduct.category,
    };

    const product = await Product.findOneAndUpdate(
      { slug: seedProduct.slug },
      { $set: doc },
      { upsert: true, new: true }
    );
    if (existing) {
      updated++;
      console.log(`  Updated "${seedProduct.name}"`);
    } else {
      created++;
      console.log(`  Created "${seedProduct.name}"`);
    }

    const pid = String(product._id);
    const reviews = toyReviews[seedProduct.slug] || [];
    if (reviews.length === 0) continue;

    // Clear this product's existing reviews so re-runs don't duplicate them.
    await Review.deleteMany({ productId: pid });

    const docs = reviews.map((r, idx) => ({
      productId: pid,
      author: r.author,
      rating: r.rating,
      title: r.title,
      content: r.content,
      verified: true,
      createdAt: new Date(Date.now() - (idx + 1) * 3 * 24 * 60 * 60 * 1000),
    }));
    await Review.insertMany(docs);
    reviewsAdded += docs.length;

    const count = docs.length;
    const avg = docs.reduce((s: number, r: { rating: number }) => s + r.rating, 0) / count;
    await Product.findByIdAndUpdate(product._id, {
      rating: Math.round(avg * 10) / 10,
      reviewCount: count,
    });
    console.log(`    + ${count} reviews`);
  }

  console.log(`\nDone. ${created} products created, ${updated} updated, ${reviewsAdded} reviews seeded.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
