import { Product, ProductCategory, ProductVariant } from "@/lib/types";

const domain = process.env.NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN!;
const storefrontToken = process.env.NEXT_PUBLIC_SHOPIFY_STOREFRONT_TOKEN!;
const apiVersion = "2024-01";

const endpoint = `https://${domain}/api/${apiVersion}/graphql.json`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
async function shopifyFetch(query: string, variables?: Record<string, any>) {
  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Shopify-Storefront-Access-Token": storefrontToken,
    },
    body: JSON.stringify({ query, variables }),
  });

  if (!res.ok) {
    const body = await res.text();
    console.error("Shopify API error:", res.status, body);
    throw new Error(`Shopify API error: ${res.status} - ${body}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(json.errors[0]?.message || "Shopify GraphQL error");
  }
  return json.data;
}

// ─── GraphQL Fragments ───

const PRODUCT_VARIANT_FRAGMENT = `
  fragment VariantFields on ProductVariant {
    id
    title
    availableForSale
    price { amount currencyCode }
    compareAtPrice { amount currencyCode }
    selectedOptions { name value }
    image { url altText }
    sku
    barcode
    weight
    quantityAvailable
  }
`;

const PRODUCT_FRAGMENT = `
  ${PRODUCT_VARIANT_FRAGMENT}
  fragment ProductFields on Product {
    id
    title
    handle
    description
    descriptionHtml
    vendor
    productType
    tags
    availableForSale
    priceRange {
      minVariantPrice { amount currencyCode }
      maxVariantPrice { amount currencyCode }
    }
    compareAtPriceRange {
      minVariantPrice { amount currencyCode }
      maxVariantPrice { amount currencyCode }
    }
    images(first: 20) {
      edges { node { url altText } }
    }
    media(first: 10) {
      edges {
        node {
          mediaContentType
          ... on Video {
            sources { url mimeType }
          }
          ... on ExternalVideo {
            embeddedUrl
          }
        }
      }
    }
    variants(first: 50) {
      edges { node { ...VariantFields } }
    }
    options {
      name
      values
    }
    metafield(namespace: "custom", key: "features") {
      value
    }
    collections(first: 5) {
      edges { node { handle title } }
    }
  }
`;

// ─── Normalizers ───

interface ShopifyEdge<T> {
  node: T;
}
interface ShopifyOption {
  name: string;
  values?: string[];
}
interface ShopifySelectedOption {
  name: string;
  value: string;
}
interface ShopifyMediaNode {
  mediaContentType: string;
  sources?: { url: string }[];
  embeddedUrl?: string;
}
interface ShopifyVariantNode {
  id: string;
  selectedOptions?: ShopifySelectedOption[];
  sku?: string;
  price: { amount: string };
  compareAtPrice?: { amount: string } | null;
  quantityAvailable?: number;
  availableForSale: boolean;
  image?: { url: string } | null;
  barcode?: string | null;
  weight?: number | null;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function normalizeShopifyProduct(node: any): Product {
  const images: string[] = node.images.edges.map((e: ShopifyEdge<{ url: string }>) => e.node.url);
  const videos: string[] = [];
  node.media?.edges?.forEach((e: ShopifyEdge<ShopifyMediaNode>) => {
    if (e.node.mediaContentType === "VIDEO" && e.node.sources?.[0]?.url) {
      videos.push(e.node.sources[0].url);
    }
    if (e.node.mediaContentType === "EXTERNAL_VIDEO" && e.node.embeddedUrl) {
      videos.push(e.node.embeddedUrl);
    }
  });

  const colorOption = node.options?.find((o: ShopifyOption) => o.name.toLowerCase() === "color" || o.name.toLowerCase() === "colour");
  const sizeOption = node.options?.find((o: ShopifyOption) => o.name.toLowerCase() === "size");

  const variants: ProductVariant[] = node.variants.edges.map((e: ShopifyEdge<ShopifyVariantNode>) => {
    const v = e.node;
    const color = v.selectedOptions?.find((o: ShopifySelectedOption) => o.name.toLowerCase() === "color" || o.name.toLowerCase() === "colour")?.value;
    const size = v.selectedOptions?.find((o: ShopifySelectedOption) => o.name.toLowerCase() === "size")?.value;
    return {
      _id: v.id,
      color,
      size,
      sku: v.sku || "",
      price: parseFloat(v.price.amount),
      compareAtPrice: v.compareAtPrice ? parseFloat(v.compareAtPrice.amount) : undefined,
      quantity: v.quantityAvailable ?? 0,
      inStock: v.availableForSale,
      images: v.image ? [v.image.url] : [],
      barcode: v.barcode || undefined,
      weight: v.weight || undefined,
    };
  });

  const minPrice = parseFloat(node.priceRange.minVariantPrice.amount);
  const compareAt = node.compareAtPriceRange?.minVariantPrice?.amount
    ? parseFloat(node.compareAtPriceRange.minVariantPrice.amount)
    : undefined;

  // Map Shopify productType / collections to our category
  const category = mapCategory(node.productType, node.collections?.edges || []);

  // Parse features from metafield (JSON array) or tags
  let features: string[] = [];
  if (node.metafield?.value) {
    try {
      features = JSON.parse(node.metafield.value);
    } catch {
      features = [node.metafield.value];
    }
  }

  const isPrepaidOnly = node.tags?.includes("prepaid-only") || false;
  const isFeatured = node.tags?.includes("featured") || false;
  const isTrending = node.tags?.includes("trending") || false;
  const isBestseller = node.tags?.includes("bestseller") || false;

  const tags: string[] = [...(node.tags || [])];
  if (isFeatured && !tags.includes("featured")) tags.push("featured");
  if (isTrending && !tags.includes("trending")) tags.push("trending");
  if (isBestseller && !tags.includes("bestseller")) tags.push("bestseller");

  return {
    id: node.id,
    name: node.title,
    slug: node.handle,
    description: node.description || "",
    longDescription: node.descriptionHtml || node.description || "",
    price: minPrice,
    compareAtPrice: compareAt && compareAt > minPrice ? compareAt : undefined,
    category,
    images,
    videos: videos.length > 0 ? videos : undefined,
    rating: 0,
    reviewCount: 0,
    inStock: node.availableForSale,
    prepaidOnly: isPrepaidOnly,
    fullCod: node.tags?.includes("full-cod") || false,
    fullCodCharge: 0,
    tags,
    features,
    colors: colorOption?.values || [],
    sizes: sizeOption?.values || [],
    variants,
  };
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapCategory(productType: string, collections: any[]): ProductCategory {
  const pt = (productType || "").toLowerCase();
  const collHandles = collections.map((c: ShopifyEdge<{ handle: string }>) => c.node.handle.toLowerCase());
  const haystack = [pt, ...collHandles].join(" ");

  // First keyword match wins; anything unrecognised lands in Soft Toys.
  const rules: [ProductCategory, string[]][] = [
    ["soft-toys", ["soft", "plush", "teddy", "stuffed"]],
    ["building-blocks", ["block", "brick", "tile", "construction", "lego"]],
    ["learning", ["learn", "stem", "science", "educational", "montessori", "puzzle-board"]],
    ["ride-ons", ["ride", "bike", "scooter", "outdoor", "garden"]],
    ["games-puzzles", ["game", "puzzle", "jigsaw", "board"]],
    ["baby-toddler", ["baby", "toddler", "infant", "teether", "rattle"]],
  ];

  for (const [category, keywords] of rules) {
    if (keywords.some((k) => haystack.includes(k))) return category;
  }
  return "soft-toys";
}

// ─── Public API ───

export async function shopifyFetchProducts(params?: {
  category?: string;
  search?: string;
  sort?: string;
  featured?: boolean;
  trending?: boolean;
  first?: number;
}): Promise<Product[]> {
  const first = params?.first || 50;

  let queryFilter = "";
  if (params?.category && params.category !== "all") {
    queryFilter = `product_type:${params.category} OR tag:${params.category}`;
  }
  if (params?.search) {
    queryFilter = params.search;
  }
  if (params?.featured) {
    queryFilter = queryFilter ? `${queryFilter} AND tag:featured` : "tag:featured";
  }
  if (params?.trending) {
    queryFilter = queryFilter ? `${queryFilter} AND tag:trending` : "tag:trending";
  }

  let sortKey = "RELEVANCE";
  let reverse = false;
  if (params?.sort === "price-asc") { sortKey = "PRICE"; reverse = false; }
  if (params?.sort === "price-desc") { sortKey = "PRICE"; reverse = true; }
  if (params?.sort === "newest") { sortKey = "CREATED_AT"; reverse = true; }
  if (params?.sort === "rating") { sortKey = "BEST_SELLING"; reverse = false; }

  const query = `
    ${PRODUCT_FRAGMENT}
    query Products($first: Int!, $query: String, $sortKey: ProductSortKeys, $reverse: Boolean) {
      products(first: $first, query: $query, sortKey: $sortKey, reverse: $reverse) {
        edges {
          node { ...ProductFields }
        }
      }
    }
  `;

  const data = await shopifyFetch(query, {
    first,
    query: queryFilter || null,
    sortKey,
    reverse,
  });

  return data.products.edges.map((e: ShopifyEdge<unknown>) => normalizeShopifyProduct(e.node));
}

export async function shopifyFetchProductByHandle(handle: string): Promise<Product | null> {
  const query = `
    ${PRODUCT_FRAGMENT}
    query ProductByHandle($handle: String!) {
      productByHandle(handle: $handle) { ...ProductFields }
    }
  `;

  const data = await shopifyFetch(query, { handle });
  if (!data.productByHandle) return null;
  return normalizeShopifyProduct(data.productByHandle);
}

// ─── Shopify Cart / Checkout ───

export async function createShopifyCheckout(
  lineItems: { variantId: string; quantity: number }[]
): Promise<string> {
  const query = `
    mutation CartCreate($input: CartInput!) {
      cartCreate(input: $input) {
        cart {
          id
          checkoutUrl
        }
        userErrors { field message }
      }
    }
  `;

  const input = {
    lines: lineItems.map((item) => ({
      merchandiseId: item.variantId,
      quantity: item.quantity,
    })),
  };

  const data = await shopifyFetch(query, { input });

  if (data.cartCreate.userErrors?.length > 0) {
    throw new Error(data.cartCreate.userErrors[0].message);
  }

  return data.cartCreate.cart.checkoutUrl;
}

export async function shopifyFetchCollections(): Promise<
  { name: string; slug: string; description: string; image: string }[]
> {
  const query = `
    query Collections {
      collections(first: 20) {
        edges {
          node {
            handle
            title
            description
            image { url altText }
          }
        }
      }
    }
  `;

  const data = await shopifyFetch(query);
  return data.collections.edges.map(
    (e: ShopifyEdge<{ title: string; handle: string; description?: string; image?: { url: string } }>) => ({
      name: e.node.title,
      slug: e.node.handle,
      description: e.node.description || "",
      image: e.node.image?.url || "",
    })
  );
}
