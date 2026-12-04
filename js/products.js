// Product catalogue for Loop of Love.
// When the backend server is running, products come from the database (/api/catalog).
// If the server is not reachable (for example in the live preview), the built-in list below is used.
const SIZES = ["Small", "Medium", "Large"];
const COLORS = [
  { name: "Red", hex: "#d64545" },
  { name: "Green", hex: "#3a9d6c" },
  { name: "Blue", hex: "#2b6cb0" }
];

const DEFAULT_CATEGORIES = [
  { id: "cardigans", label: "Cardigans" },
  { id: "bags", label: "Bags" },
  { id: "flowers", label: "Flowers" },
  { id: "keychains", label: "Key Chains" }
];

const DEFAULT_PRODUCTS = [
  {
    id: 1, name: "Oat Chunky Cardigan", category: "cardigans", emoji: "🧥",
    price: 89.0, background: "#dbeeff",
    image: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&w=800&q=80",
    description: "Oversized chunky crochet cardigan with wooden buttons. Warm and cozy."
  },
  {
    id: 2, name: "Lavender Button Cardigan", category: "cardigans", emoji: "🧶",
    price: 76.0, background: "#d8f0e2",
    image: "https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80",
    description: "Lightweight crochet cardigan, ideal for spring evenings."
  },
  {
    id: 3, name: "Forest Granny Cardigan", category: "cardigans", emoji: "🌲",
    price: 95.0, background: "#cfe6f7",
    image: "https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=80",
    description: "Classic granny-square crochet cardigan in soft green and blue tones."
  },
  {
    id: 4, name: "Sunset Market Tote", category: "bags", emoji: "👜",
    price: 38.0, background: "#d8f0e2",
    image: "https://images.unsplash.com/photo-1591561954557-26941169b49e?auto=format&fit=crop&w=800&q=80",
    description: "Roomy crochet tote with leather handles."
  },
  {
    id: 5, name: "Mint Crossbody Bag", category: "bags", emoji: "👛",
    price: 32.5, background: "#dbeeff",
    image: "https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80",
    description: "Small crochet crossbody with a magnetic clasp for everyday errands."
  },
  {
    id: 6, name: "Shell Stitch Clutch", category: "bags", emoji: "🧺",
    price: 27.0, background: "#cfe6f7",
    image: "https://images.unsplash.com/photo-1614179689702-355944cd0918?auto=format&fit=crop&w=800&q=80",
    description: "Shell-stitch crochet clutch with a soft satin lining."
  },
  {
    id: 7, name: "Crochet Daisy Bouquet", category: "flowers", emoji: "🌼",
    price: 18.0, background: "#e2f5ea",
    image: "https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=800&q=80",
    description: "A bundle of five crochet daisies with a rustic wire stem."
  },
  {
    id: 8, name: "Blue Crochet Rose", category: "flowers", emoji: "🌹",
    price: 12.5, background: "#dbeeff",
    image: "https://images.unsplash.com/photo-1487530811176-3780de880c2d?auto=format&fit=crop&w=800&q=80",
    description: "Single hand-crocheted rose that never wilts."
  },
  {
    id: 9, name: "Sunflower Bloom", category: "flowers", emoji: "🌻",
    price: 14.0, background: "#e2f5ea",
    image: "https://images.unsplash.com/photo-1508610048659-a06b669e3321?auto=format&fit=crop&w=800&q=80",
    description: "Cheerful crochet sunflower, great as a gift or room decor."
  },
  {
    id: 10, name: "Wool Ball Key Chain", category: "keychains", emoji: "🧶",
    price: 7.5, background: "#cfe6f7",
    image: "https://images.unsplash.com/photo-1584346133934-a3afd2a33c4c?auto=format&fit=crop&w=800&q=80",
    description: "Tiny crochet wool-ball key chain with a sturdy metal ring."
  },
  {
    id: 11, name: "Heart Key Charm", category: "keychains", emoji: "💙",
    price: 8.0, background: "#d8f0e2",
    image: "https://images.unsplash.com/photo-1611085583191-a3b181a88401?auto=format&fit=crop&w=800&q=80",
    description: "Soft crochet heart charm for keys or bags."
  },
  {
    id: 12, name: "Cactus Key Chain", category: "keychains", emoji: "🌵",
    price: 9.0, background: "#dbeeff",
    image: "https://images.unsplash.com/photo-1459411552884-841db9b3cc2a?auto=format&fit=crop&w=800&q=80",
    description: "Cute crochet cactus key chain in fresh green."
  }
];

// Mutable catalogue used by the shop. Filled from the API or the defaults.
let CATEGORIES = DEFAULT_CATEGORIES;
let PRODUCTS = DEFAULT_PRODUCTS;

// Try to load the catalogue from the backend. Resolves true if it worked.
async function loadCatalog() {
  try {
    const res = await fetch("/api/catalog", { credentials: "same-origin" });
    if (!res.ok) return false;
    const data = await res.json();
    if (Array.isArray(data.products) && data.products.length) {
      PRODUCTS = data.products;
      CATEGORIES = data.categories;
      return true;
    }
  } catch (err) { /* server not running: keep defaults */ }
  return false;
}