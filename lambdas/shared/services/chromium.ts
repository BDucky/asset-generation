export default class ChromiumService {
  public static preprocessImagesInSvg() {
    return () => new Promise((resolve, reject) => {
      const timeout = 30 * 1000; // 30 second
      const timeoutFunc = setTimeout(() => {
        console.warn('Timeout: preprocessImagesInSvg exceeded 10 seconds');
        resolve(false);
      }, timeout);

      const drawImageToBase64 = (img: HTMLImageElement): string => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          return img.src;
        }
        ctx.drawImage(img, 0, 0);
        return canvas.toDataURL('image/png');
      };

      const hasRasterImageInSVG = (base64: string): boolean => {
        try {
          const regExpSVG = /^data:image\/svg\+xml(;charset=utf8)?(;base64)?,/i;
          if (!regExpSVG.test(base64)) {
            return false;
          }

          const raw = decodeURIComponent(base64.replace(regExpSVG, ''));
          const svgDocument = new DOMParser().parseFromString(raw, 'image/svg+xml');
          const embeddedImages = svgDocument.querySelectorAll('image');
          for (const image of embeddedImages) {
            const srcImage = image.getAttribute('xlink:href') || image.getAttribute('href') || '';
            if (/^data:image\/png;base64,/i.test(srcImage)) {
              return true;
            }
          }

          return false;
        } catch {
          return false;
        }
      };

      const processImage = (image: HTMLImageElement): Promise<boolean> => {
        return new Promise((resolve) => {
          const srcImage = image.getAttribute('href') || image.getAttribute('xlink:href') || '';

          if (!hasRasterImageInSVG(srcImage)) {
            return resolve(true);
          }

          const img = new Image();
          img.onload = () => {
            const base64 = drawImageToBase64(img);
            const attr = image.hasAttribute('href') ? 'href' : 'xlink:href';
            image.setAttribute(attr, base64);
            resolve(true);
          };
          img.onerror = () => resolve(false);
          img.src = srcImage;
        });
      };

      const images = Array.from(document.querySelectorAll('svg image')) as HTMLImageElement[];
      const tasks = images.map(processImage);
      Promise.all(tasks)
        .then(resolve)
        .catch(reject)
        .finally(() => {
          clearTimeout(timeoutFunc);
        });
    });
  }
}
