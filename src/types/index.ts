export type Step = 'welcome' | 'camera' | 'spatial-studio' | 'auto-results' | 'review' | 'filter' | 'frame' | 'stickers' | 'export' | 'keeps';

export type ShotCount = 1 | 2 | 3 | 4 | 6;
export type CountdownDuration = 1 | 3 | 5 | 10;

export interface PhotoCrop {
  zoom: number; // 1 = fill the frame, higher zooms in
  offsetX: number; // -1 left to 1 right
  offsetY: number; // -1 top to 1 bottom
}

export interface CapturedPhoto {
  id: string;
  originalDataUrl: string;
  filteredDataUrl?: string;
  filterId: string;
  filterIntensity: number; // 0 to 100
  timestamp: number;
  motionFrames?: string[]; // ~1.2s pre-shutter frames for Living 4-Cut Strip
  crop?: PhotoCrop;
}

export interface DoodleStroke {
  id: string;
  color: string;
  width: number;
  points: { x: number; y: number }[]; // normalized 0-100 percentage coordinates
}

export type FilterCategory = 'soft' | 'retro' | 'modern' | 'premium';

export interface FilterDefinition {
  id: string;
  name: string;
  category: FilterCategory;
  description: string;
  cssFilter: (intensity: number) => string;
  overlay?:
    | 'grain'
    | 'vhs'
    | 'date-stamp'
    | 'vignette'
    | 'light-leak'
    | 'grain-vignette'
    | 'chrome-flash'
    | 'dreamy-bloom'
    | 'coquette-blush'
    | 'angel-halation'
    | 'soft-milk'
    | 'sparkle-dust'
    | 'soft-focus'
    | 'porcelain'
    | 'champagne'
    | 'rose-film'
    | 'film-400';
  tintColor?: string;
  contrast?: number;
  brightness?: number;
  saturate?: number;
  sepia?: number;
  hueRotate?: number;
}

export type LayoutId = 
  | 'classic-strip'      // Vertical strip (1, 3 or 4)
  | 'six-shot-strip'     // 2 columns or 6 vertical
  | 'polaroid-stack'     // Instant polaroid cards
  | 'scrapbook'          // Tilted photos with tape & stickers
  | 'minimal-grid'       // Clean modern grid
  | 'contact-sheet'      // Retro film sheet with frame numbers
  | 'y2k-collage'        // Playful chunky border
  | 'modern-editorial'   // Editorial spacing & typography
  | 'film-roll'          // Realistic 35mm film with sprockets
  | 'journal-page'       // Diary page with tape and handwriting
  | 'ribbon-frame'       // Coquette ribbon album card
  | 'album-spread'       // Open photo-album spread
  | 'postcard'           // Vintage travel postcard
  | 'ticket-stub'        // Concert / day-out ticket
  | 'love-letter'        // Envelope and handwritten letter
  | 'clothesline'        // Photos clipped on a string
  | 'locket'             // Heart locket keepsake
  | 'pressed-flowers'    // Botanical memory page
  | 'calendar-page'      // Marked calendar day
  | 'cassette'           // Mixtape cassette label
  | 'vinyl-sleeve'       // Record sleeve
  | 'boarding-pass'      // Trip memory pass
  | 'yearbook'           // Yearbook page
  | 'magazine-cover'     // Soft magazine cover
  | 'memory-box'         // Open keepsake box
  | 'stamp-sheet'        // Postage stamp collection
  | 'picnic-blanket'     // Picnic cloth collage
  | 'window-pane'        // Rainy window frame
  | 'birthday-card'      // Folded birthday card
  | 'heart-collage'      // Heart-shaped photo collage
  | 'museum-label'       // Gallery plaque and print
  | 'matchbook'          // Tiny matchbook souvenir
  | 'photocard'          // K-pop style photocard
  | 'oval-cameo'         // Oval portrait cameo
  | 'circle-keep'        // Round keepsake crop
  | 'instant-note'       // Instant photo with a handwritten note
  | 'booth-grid'         // 2x2 photo booth grid
  | 'washi-polaroid'     // Polaroid with washi corners
  | 'story-page'         // Tall story card
  | 'duo-split'          // Two photos side by side
  | 'ribbon-polaroid'    // Polaroid with a satin bow
  | 'heart-polaroid';    // Polaroid with a heart window

export type PaperTexture = 'plain' | 'cream-grain' | 'gingham' | 'lace' | 'polka';

export interface FrameConfig {
  layoutId: LayoutId;
  backgroundColor: string;
  borderColor: string;
  borderWidth: number; // in px
  borderRadius: number; // in px
  photoGap: number; // in px
  aspectRatio: 'strip' | 'square' | 'portrait';
  paperTexture?: PaperTexture;
  title: string;
  subtitle: string;
  seriesLabel?: string;
  showDateStamp: boolean;
  dateStampText: string;
  dateStampColor: string;
  dateStampFont: 'retro' | 'hand' | 'clean';
  note?: string;
}

export interface PlacedSticker {
  id: string;
  emoji?: string;
  svgType?: string;
  x: number; // Percentage 0 - 100
  y: number; // Percentage 0 - 100
  scale: number;
  rotation: number; // In degrees
}

export interface PlacedCaption {
  id: string;
  text: string;
  x: number; // Percentage 0 - 100
  y: number; // Percentage 0 - 100
  fontSize: number; // in pt
  fontFamily: 'Caveat' | 'Space Grotesk' | 'Fraunces' | 'VT323';
  color: string;
  backgroundColor?: string;
  rotation: number;
}

export interface BrandingConfig {
  productName: string;
  recipientName: string;
  tagline: string;
  welcomeMessage: string;
  showRecipientName: boolean;
  accentTheme: 'butter' | 'blush' | 'lilac' | 'sage' | 'peach';
}

export type AutoDesignId =
  | 'coquette-ribbon'
  | 'soft-milk'
  | 'og-film'
  | 'y2k-flash'
  | 'dreamy-pastel'
  | 'meme-fun'
  | 'editorial'
  | 'postcard-memory'
  | 'locket-keep'
  | 'custom-frame';

export interface GeneratedDesign {
  id: AutoDesignId;
  name: string;
  badge: string;
  description: string;
  frameConfig: FrameConfig;
  photos: CapturedPhoto[];
  stickers: PlacedSticker[];
  captions: PlacedCaption[];
}
