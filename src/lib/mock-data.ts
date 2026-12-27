/**
 * ⚠️ TEMPORARY MOCK DATA — Bechedaw homepage v1.
 *
 * Local placeholder data only. No API is connected yet.
 * TODO: replace with real data fetched from the Bechedaw backend.
 */

export type CategoryIcon =
  | "electronics"
  | "furniture"
  | "vehicles"
  | "fashion"
  | "home"
  | "sports"
  | "books"
  | "gaming";

export type Category = {
  readonly id: string;
  readonly name: string;
  readonly listingCount: number;
  readonly icon: CategoryIcon;
};

export type ListingCondition = "New" | "Like New" | "Good" | "Fair";

export type Listing = {
  readonly id: string;
  readonly title: string;
  readonly price: number;
  readonly condition: ListingCondition;
  readonly category: string;
  readonly location: string;
  readonly postedAt: string;
  readonly sellerName: string;
  readonly sellerInitials: string;
  readonly sellerRating: number;
  readonly icon: CategoryIcon;
  readonly isFeatured?: boolean;
};

export const categories: readonly Category[] = [
  { id: "electronics", name: "Electronics", listingCount: 1284, icon: "electronics" },
  { id: "furniture", name: "Furniture", listingCount: 962, icon: "furniture" },
  { id: "vehicles", name: "Vehicles", listingCount: 731, icon: "vehicles" },
  { id: "fashion", name: "Fashion", listingCount: 1547, icon: "fashion" },
  { id: "home-garden", name: "Home & Garden", listingCount: 1103, icon: "home" },
  { id: "sports-outdoors", name: "Sports & Outdoors", listingCount: 688, icon: "sports" },
  { id: "books-media", name: "Books & Media", listingCount: 845, icon: "books" },
  { id: "gaming", name: "Gaming", listingCount: 594, icon: "gaming" },
];

export const featuredListings: readonly Listing[] = [
  {
    id: "iphone-13-pro",
    title: "iPhone 13 Pro, 128GB — Unlocked",
    price: 479,
    condition: "Like New",
    category: "Electronics",
    location: "Brooklyn, NY",
    postedAt: "2 hours ago",
    sellerName: "Maya R.",
    sellerInitials: "MR",
    sellerRating: 4.9,
    icon: "electronics",
    isFeatured: true,
  },
  {
    id: "walnut-sofa",
    title: "Mid-Century Walnut Sofa",
    price: 340,
    condition: "Good",
    category: "Furniture",
    location: "Austin, TX",
    postedAt: "5 hours ago",
    sellerName: "Daniel K.",
    sellerInitials: "DK",
    sellerRating: 4.8,
    icon: "furniture",
  },
  {
    id: "trek-marlin-7",
    title: "Trek Marlin 7 Mountain Bike",
    price: 425,
    condition: "Good",
    category: "Sports & Outdoors",
    location: "Portland, OR",
    postedAt: "Yesterday",
    sellerName: "Sofia L.",
    sellerInitials: "SL",
    sellerRating: 5.0,
    icon: "sports",
  },
  {
    id: "ps5-disc",
    title: "PlayStation 5 Disc Edition + Extra Controller",
    price: 380,
    condition: "Like New",
    category: "Gaming",
    location: "Chicago, IL",
    postedAt: "1 day ago",
    sellerName: "James T.",
    sellerInitials: "JT",
    sellerRating: 4.7,
    icon: "gaming",
    isFeatured: true,
  },
  {
    id: "mesh-desk-chair",
    title: "Ergonomic Mesh Desk Chair",
    price: 160,
    condition: "Fair",
    category: "Furniture",
    location: "Seattle, WA",
    postedAt: "2 days ago",
    sellerName: "Priya N.",
    sellerInitials: "PN",
    sellerRating: 4.6,
    icon: "furniture",
  },
  {
    id: "canon-rebel-t7",
    title: "Canon EOS Rebel T7 with 18-55mm Lens",
    price: 310,
    condition: "Good",
    category: "Electronics",
    location: "Denver, CO",
    postedAt: "2 days ago",
    sellerName: "Lucas M.",
    sellerInitials: "LM",
    sellerRating: 4.9,
    icon: "electronics",
  },
  {
    id: "denim-jacket",
    title: "Vintage Denim Jacket",
    price: 45,
    condition: "Like New",
    category: "Fashion",
    location: "Nashville, TN",
    postedAt: "3 days ago",
    sellerName: "Emma W.",
    sellerInitials: "EW",
    sellerRating: 4.8,
    icon: "fashion",
  },
  {
    id: "kallax-shelf",
    title: "KALLAX Shelf Unit, White",
    price: 35,
    condition: "Good",
    category: "Home & Garden",
    location: "Boston, MA",
    postedAt: "4 days ago",
    sellerName: "Noah B.",
    sellerInitials: "NB",
    sellerRating: 4.5,
    icon: "home",
  },
];
