import { CapturedPhoto, BrandingConfig, GeneratedDesign, FrameConfig, PlacedSticker, PlacedCaption, LayoutId } from '../types';
import { filmDateStamp, softMemoryTitle } from './memoryTitle';
import { getFilter } from './filters';

export interface AutoMemoriesOptions {
  seriesNumber?: number;
  showDateStamp?: boolean;
}

export function generateAutoMemories(
  capturedPhotos: CapturedPhoto[],
  branding: BrandingConfig,
  memoryTitle?: string,
  options: AutoMemoriesOptions = {}
): GeneratedDesign[] {
  const count = capturedPhotos.length;
  const dateStr = filmDateStamp();
  const memoryLine = memoryTitle?.trim() || softMemoryTitle();
  const seriesNum = Math.max(1, options.seriesNumber ?? 1);
  const seriesLabel = `Series ${String(seriesNum).padStart(2, '0')}`;
  const showDate = options.showDateStamp ?? true;

  const withMemory = (frame: FrameConfig): FrameConfig => ({
    ...frame,
    subtitle: memoryLine || frame.subtitle,
    seriesLabel,
    showDateStamp: showDate,
  });

  const chosenFilterId = capturedPhotos[0]?.filterId || 'soft-milk';
  const chosenFilter = getFilter(chosenFilterId);

  const displayName = branding.productName;
  const friendName = branding.showRecipientName && branding.recipientName.trim().length > 0
    ? branding.recipientName.trim()
    : null;

  // -------------------------------------------------------------------------
  // 1. Coquette Ribbon — Rosy blush, lace border, satin bow & heart stickers
  // -------------------------------------------------------------------------
  const coquetteLayout: LayoutId = count === 1 ? 'polaroid-stack' : 'ribbon-frame';
  const coquetteFrame: FrameConfig = {
    layoutId: coquetteLayout,
    backgroundColor: '#FFF1F2',
    borderColor: '#FB7185',
    borderWidth: 2,
    borderRadius: 14,
    photoGap: count === 1 ? 0 : 16,
    aspectRatio: 'strip',
    paperTexture: 'lace',
    title: friendName ? `${friendName}'s diary` : displayName.toLowerCase(),
    subtitle: memoryLine,
    showDateStamp: true,
    dateStampText: dateStr,
    dateStampColor: '#E11D48',
    dateStampFont: 'hand',
  };

  const coquettePhotos: CapturedPhoto[] = capturedPhotos.map((p) => ({
    ...p,
    filterId: 'coquette-blush',
    filterIntensity: 85,
  }));

  const coquetteStickers: PlacedSticker[] = [
    { id: 'coq_st_1', svgType: 'satin-bow', x: 16, y: count === 1 ? 12 : 9, scale: 1.05, rotation: -12 },
    { id: 'coq_st_2', svgType: 'pearl-sparkle', x: 85, y: count === 1 ? 15 : 13, scale: 0.9, rotation: 8 },
    { id: 'coq_st_3', svgType: 'lace-heart', x: 82, y: count === 1 ? 85 : 90, scale: 0.95, rotation: 10 },
  ];

  // -------------------------------------------------------------------------
  // 2. Soft Milk 4-Cut — Korean photobooth creamy glow & clean minimal strip
  // -------------------------------------------------------------------------
  const milkLayout: LayoutId = count === 1 ? 'polaroid-stack' : 'journal-page';
  const milkFrame: FrameConfig = {
    layoutId: milkLayout,
    backgroundColor: '#FDFBF7',
    borderColor: '#1F1D1D',
    borderWidth: 0,
    borderRadius: 8,
    photoGap: count === 1 ? 0 : 14,
    aspectRatio: 'strip',
    paperTexture: 'cream-grain',
    title: displayName,
    subtitle: friendName ? `for ${friendName} ♡` : memoryLine,
    showDateStamp: true,
    dateStampText: dateStr,
    dateStampColor: '#71717A',
    dateStampFont: 'clean',
  };

  const milkPhotos: CapturedPhoto[] = capturedPhotos.map((p) => ({
    ...p,
    filterId: 'soft-milk',
    filterIntensity: 85,
  }));

  const milkStickers: PlacedSticker[] = [
    { id: 'mlk_st_1', svgType: 'stamp-keep', x: 78, y: count === 1 ? 86 : 92, scale: 0.9, rotation: -4 },
  ];

  // -------------------------------------------------------------------------
  // 3. OG Dispo '04 — Authentic disposable warmth, grain & orange date
  // -------------------------------------------------------------------------
  const ogLayout: LayoutId = count === 1 ? 'polaroid-stack' : 'film-roll';
  const ogFrame: FrameConfig = {
    layoutId: ogLayout,
    backgroundColor: '#F7F4EC',
    borderColor: '#1F1D1D',
    borderWidth: 0,
    borderRadius: 4,
    photoGap: count === 1 ? 0 : 14,
    aspectRatio: 'strip',
    paperTexture: 'cream-grain',
    title: displayName.toUpperCase(),
    subtitle: friendName ? `For ${friendName} • 35mm` : 'Disposable 35mm',
    showDateStamp: true,
    dateStampText: dateStr,
    dateStampColor: '#F59E0B',
    dateStampFont: 'retro',
  };

  const ogPhotos: CapturedPhoto[] = capturedPhotos.map((p) => ({
    ...p,
    filterId: 'disposable-camera',
    filterIntensity: 85,
  }));

  // -------------------------------------------------------------------------
  // 4. Y2K Digicam — Direct flash pop, cyber lilac & chrome stars
  // -------------------------------------------------------------------------
  const y2kLayout: LayoutId = count === 1 ? 'y2k-collage' : count <= 4 ? 'y2k-collage' : 'six-shot-strip';
  const y2kFrame: FrameConfig = {
    layoutId: y2kLayout,
    backgroundColor: '#EDE9FE',
    borderColor: '#1F1D1D',
    borderWidth: 2,
    borderRadius: 16,
    photoGap: 16,
    aspectRatio: 'strip',
    paperTexture: 'polka',
    title: `${displayName.toUpperCase()} • Y2K`,
    subtitle: friendName ? `main character: ${friendName}` : '2000s digicam flash',
    showDateStamp: true,
    dateStampText: dateStr,
    dateStampColor: '#C026D3',
    dateStampFont: 'retro',
  };

  const y2kPhotos: CapturedPhoto[] = capturedPhotos.map((p) => ({
    ...p,
    filterId: 'y2k-flash',
    filterIntensity: 85,
  }));

  const y2kStickers: PlacedSticker[] = [
    { id: 'y2k_st_1', svgType: 'star-doodle', x: 16, y: count === 1 ? 14 : 10, scale: 0.95, rotation: -14 },
    { id: 'y2k_st_2', svgType: 'stamp-main', x: 78, y: count === 1 ? 85 : 91, scale: 0.95, rotation: -3 },
  ];

  // -------------------------------------------------------------------------
  // 5. Scrapbook Chaos — Gingham butter yellow, washi tape & playful tilts
  // -------------------------------------------------------------------------
  const funFrame: FrameConfig = {
    layoutId: 'scrapbook',
    backgroundColor: '#FEF9C3',
    borderColor: '#1F1D1D',
    borderWidth: 1,
    borderRadius: 12,
    photoGap: 20,
    aspectRatio: 'strip',
    paperTexture: 'gingham',
    title: displayName.toLowerCase(),
    subtitle: friendName ? `${friendName}'s chaos club` : 'unserious core memories',
    showDateStamp: true,
    dateStampText: dateStr,
    dateStampColor: '#E11D48',
    dateStampFont: 'hand',
  };

  const funPhotos: CapturedPhoto[] = capturedPhotos.map((p, idx) => ({
    ...p,
    filterId: idx % 2 === 0 ? 'peach-soda' : 'kodak-gold',
    filterIntensity: 85,
  }));

  const funStickers: PlacedSticker[] = [
    { id: 'fun_st_1', svgType: 'washi-pink', x: 18, y: count === 1 ? 14 : 11, scale: 1.0, rotation: -16 },
    { id: 'fun_st_2', svgType: 'cherry-doodle', x: 84, y: count === 1 ? 16 : 14, scale: 0.9, rotation: 10 },
    { id: 'fun_st_3', svgType: 'stamp-unserious', x: 76, y: count === 1 ? 86 : 91, scale: 0.95, rotation: 4 },
  ];

  const funCaptions: PlacedCaption[] = [];

  // -------------------------------------------------------------------------
  // 6. Editorial Diary — Warm linen, clean museum lines & angel glow
  // -------------------------------------------------------------------------
  const editorialLayout: LayoutId = count === 1 ? 'modern-editorial' : 'album-spread';
  const editorialFrame: FrameConfig = {
    layoutId: editorialLayout,
    backgroundColor: '#F5EFEB',
    borderColor: '#1F1D1D',
    borderWidth: 1,
    borderRadius: 4,
    photoGap: 16,
    aspectRatio: 'portrait',
    paperTexture: 'cream-grain',
    title: `${displayName.toUpperCase()} • ARCHIVE`,
    subtitle: friendName ? `FEATURING ${friendName.toUpperCase()}` : 'PRIVATE DIARY • ISSUE 01',
    showDateStamp: true,
    dateStampText: dateStr,
    dateStampColor: '#1F1D1D',
    dateStampFont: 'clean',
  };

  const editorialPhotos: CapturedPhoto[] = capturedPhotos.map((p) => ({
    ...p,
    filterId: 'porcelain',
    filterIntensity: 80,
  }));

  // -------------------------------------------------------------------------
  // 0. Your Chosen Look — Honest match to what you previewed in the booth
  // -------------------------------------------------------------------------
  const chosenLayout: LayoutId = count === 1 ? 'polaroid-stack' : 'journal-page';
  const chosenFrame: FrameConfig = {
    layoutId: chosenLayout,
    backgroundColor: '#FDFBF7',
    borderColor: '#1F1D1D',
    borderWidth: 0,
    borderRadius: 10,
    photoGap: count === 1 ? 0 : 14,
    aspectRatio: 'strip',
    paperTexture: 'cream-grain',
    title: friendName ? `${friendName}'s keepsake` : displayName,
    subtitle: memoryLine,
    seriesLabel,
    showDateStamp: showDate,
    dateStampText: dateStr,
    dateStampColor: '#E11D48',
    dateStampFont: 'hand',
  };

  const chosenPhotos: CapturedPhoto[] = capturedPhotos.map((p) => ({
    ...p,
    filterId: p.filterId || chosenFilterId,
    filterIntensity: p.filterIntensity ?? 85,
  }));

  const chosenStickers: PlacedSticker[] = [
    { id: 'chs_st_1', svgType: 'stamp-keep', x: 78, y: count === 1 ? 86 : 92, scale: 0.9, rotation: -4 },
  ];

  return [
    {
      id: 'dreamy-pastel',
      name: `${chosenFilter.name} Page`,
      badge: 'Your Look',
      description: `A diary page developed with the exact "${chosenFilter.name}" look you chose.`,
      frameConfig: withMemory(chosenFrame),
      photos: chosenPhotos,
      stickers: chosenStickers,
      captions: [],
    },
    {
      id: 'coquette-ribbon',
      name: 'Coquette Ribbon',
      badge: 'Soft & Sweet',
      description: 'Satin ribbon, lace paper, rosy glow, and a keepsake album card.',
      frameConfig: withMemory(coquetteFrame),
      photos: coquettePhotos,
      stickers: coquetteStickers,
      captions: [],
    },
    {
      id: 'soft-milk',
      name: 'Soft Milk Journal',
      badge: 'Diary Page',
      description: 'Creamy milk tones on lined journal paper with washi tape.',
      frameConfig: withMemory(milkFrame),
      photos: milkPhotos,
      stickers: milkStickers,
      captions: [],
    },
    {
      id: 'og-film',
      name: "OG Dispo '04",
      badge: '35mm Film',
      description: 'A realistic film roll with sprocket holes, grain, and an orange date.',
      frameConfig: withMemory(ogFrame),
      photos: ogPhotos,
      stickers: [],
      captions: [],
    },
    {
      id: 'y2k-flash',
      name: 'Y2K Digicam',
      badge: 'Direct Flash',
      description: 'Punchy flash highlights, cyber lilac polka frame, and doodle stars.',
      frameConfig: withMemory(y2kFrame),
      photos: y2kPhotos,
      stickers: y2kStickers,
      captions: [],
    },
    {
      id: 'meme-fun',
      name: 'Scrapbook Chaos',
      badge: 'Gingham & Tape',
      description: 'Gingham picnic paper, washi tape, cherry doodles, and playful tilts.',
      frameConfig: withMemory(funFrame),
      photos: funPhotos,
      stickers: funStickers,
      captions: funCaptions,
    },
    {
      id: 'editorial',
      name: 'Album Spread',
      badge: 'Open Album',
      description: 'An open photo-album spread with porcelain glow and quiet captions.',
      frameConfig: withMemory(editorialFrame),
      photos: editorialPhotos,
      stickers: [],
      captions: [],
    },
    {
      id: 'postcard-memory',
      name: 'Wish You Were Here',
      badge: 'Postcard',
      description: 'A vintage postcard with your photos on the front and a handwritten note.',
      frameConfig: withMemory({
        layoutId: 'postcard',
        backgroundColor: '#F7EFE2',
        borderColor: '#7C4A2D',
        borderWidth: 0,
        borderRadius: 6,
        photoGap: 16,
        aspectRatio: 'portrait',
        paperTexture: 'cream-grain',
        title: displayName,
        subtitle: memoryLine,
        showDateStamp: showDate,
        dateStampText: dateStr,
        dateStampColor: '#7C4A2D',
        dateStampFont: 'hand',
      }),
      photos: capturedPhotos.map((p) => ({ ...p, filterId: 'rose-film', filterIntensity: 82 })),
      stickers: [],
      captions: [],
    },
    {
      id: 'locket-keep',
      name: 'Heart Locket',
      badge: 'Keepsake',
      description: 'A heart locket with your favorite shot, kept close.',
      frameConfig: withMemory({
        layoutId: 'locket',
        backgroundColor: '#F8EDE4',
        borderColor: '#C9A27A',
        borderWidth: 0,
        borderRadius: 12,
        photoGap: 14,
        aspectRatio: 'portrait',
        paperTexture: 'plain',
        title: friendName ? `${friendName}'s locket` : 'kept close',
        subtitle: memoryLine,
        showDateStamp: showDate,
        dateStampText: dateStr,
        dateStampColor: '#9F1239',
        dateStampFont: 'hand',
      }),
      photos: capturedPhotos.map((p) => ({ ...p, filterId: 'porcelain', filterIntensity: 84 })),
      stickers: [],
      captions: [],
    },
  ];
}
