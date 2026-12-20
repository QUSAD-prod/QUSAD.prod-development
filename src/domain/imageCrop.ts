export type ImageSize = { width: number; height: number };
export type Crop = ImageSize & { left: number; top: number };
export type ImageInfo = ImageSize & { preview: string; original: boolean; crop: Crop };

// All coordinates refer to the source after EXIF rotation, in whole pixels.
export function cropWithin(crop: Crop, size: ImageSize): Crop {
  const { left, top, width, height } = crop ?? {};
  if (![left, top, width, height].every(Number.isSafeInteger) ||
      left < 0 || top < 0 || width < 1 || height < 1 ||
      left + width > size.width || top + height > size.height) {
    throw Error('Выберите кадр в пределах фотографии.');
  }
  return { left, top, width, height };
}

export function positionCrop(size: ImageSize, crop: Crop): Crop {
  const left = Math.max(0, Math.min(size.width - crop.width, Math.round(crop.left)));
  const top = Math.max(0, Math.min(size.height - crop.height, Math.round(crop.top)));
  return { ...crop, left, top };
}

export function resizeCrop(size: ImageSize, crop: Crop, { width, height }: ImageSize): Crop {
  return positionCrop(size, {
    width, height, left: crop.left + (crop.width - width) / 2, top: crop.top + (crop.height - height) / 2,
  });
}

export function fitCrop(size: ImageSize, ratio: number): ImageSize {
  return {
    width: Math.max(1, Math.round(Math.min(size.width, size.height * ratio))),
    height: Math.max(1, Math.round(Math.min(size.height, size.width / ratio))),
  };
}
