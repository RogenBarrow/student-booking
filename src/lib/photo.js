const SIZE = 640;

/**
 * Turns any photo the browser can open into a small square JPEG. Phone photos are
 * often 5 MB or more, and drawing a new image also leaves out hidden details, such
 * as the place where the photo was taken. Throws if the file isn't a photo.
 *
 * @param {Blob} file
 * @returns {Promise<Blob>}
 */
export const toSquareJpeg = async (file) => {
    const image = await createImageBitmap(file);
    const side = Math.min(image.width, image.height);
    const left = (image.width - side) / 2;
    // In a tall photo the face is usually above the middle.
    const top = (image.height - side) / 4;

    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = SIZE;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('No canvas');
    // JPEG has no transparency; without this, see-through parts turn black.
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, SIZE, SIZE);
    context.drawImage(image, left, top, side, side, 0, 0, SIZE, SIZE);
    image.close();

    return new Promise((resolve, reject) => {
        canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/jpeg', 0.85);
    });
};
