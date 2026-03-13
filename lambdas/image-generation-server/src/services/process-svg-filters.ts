import { JSDOM } from 'jsdom';
import {
  getContentByTag,
  getElemAttributesByImage,
  getSVGSectionTags,
} from '@image-generation-server/utils-svg';


export type FileGeneratorInput = {
  pageWidth: number;
  pageHeight: number;
  sectionWidth: number;
  sectionHeight: number;
  pageBleed: number;
  pixelsPerInch: number;
  flatten: boolean;
  showBleed?: boolean;
  showTrimMarks?: boolean;
};

class ExportSVGFilterService {
  private svgContent: string;
  private configs: FileGeneratorInput;
  private svgContentBySections: string[];

  constructor(input: FileGeneratorInput, svgContent: string) {
    this.configs = input;
    this.svgContent = svgContent;
    this.svgContentBySections = [];
    this.preHandler();
  }

  preHandler() {
    const rows = Math.floor(this.configs.pageHeight / this.configs.sectionHeight);
    const cols = Math.floor(this.configs.pageWidth / this.configs.sectionWidth);
    const sections = rows * cols;
    for (let index = 0; index < sections; index++) {
      const svgContentBySection = getSVGSectionTags(this.svgContent, index) as string;
      this.svgContentBySections.push(svgContentBySection);
    }
    this.svgContentBySections.forEach((svgContentBySection, index) => {
      this.svgContent = this.svgContent.replace(svgContentBySection, `##svgContentBySection_${index}##`);
    });
  }

  getBleedSize() {
    const bleedSize = this.configs.showBleed ? (this.configs.pageBleed || 0) : 0;
    return bleedSize;
  }

  isDownloadPDFUnflattened() {
    return !this.configs.flatten;
  }

  hasFilter(elementHtml: string) {
    const regex = /filter\s*=\s*['"]([^'"]+)['"]/i;
    const flag = regex.test(elementHtml);
    return flag;
  }

  hasPatternTag(elementHtml: string) {
    const regex = /<pattern\b[^>]*>/i;
    const flag = regex.test(elementHtml);
    return flag;
  }

  /**
   * FIX: Inkscape cannot export blend modes correctly when mix-blend-mode and clip-path
   * are on the SAME element. This method restructures the SVG to separate them:
   * 
   * BEFORE (broken):
   *   <g style="mix-blend-mode: overlay;" clip-path="url(#id)">content</g>
   * 
   * AFTER (works):
   *   <g style="mix-blend-mode: overlay;"><g clip-path="url(#id)">content</g></g>
   * 
   * Uses DOM manipulation for reliable nested element handling.
   */
  fixBlendModeClipPathConflict(svgContent: string): string {
    console.log('>>> fixBlendModeClipPathConflict: Starting to process SVG content...');
    const { window } = new JSDOM(svgContent);
    const doc = window.document;
    
    // Find all <g> elements
    const allGroups = doc.querySelectorAll('g');
    let fixCount = 0;
    
    // Convert to array first to avoid issues with live NodeList during DOM modifications
    const groupsArray = Array.from(allGroups);
    
    for (const group of groupsArray) {
      const style = group.getAttribute('style') || '';
      const clipPath = group.getAttribute('clip-path');
      
      // Check if this element has BOTH mix-blend-mode and clip-path
      const blendModeMatch = style.match(/mix-blend-mode\s*:\s*([^;]+)/i);
      
      if (blendModeMatch && clipPath) {
        const blendMode = blendModeMatch[1].trim();
        console.log(`>>> Found element with BOTH blend-mode "${blendMode}" and clip-path - restructuring for Inkscape`);
        
        // Remove blend mode from original style
        const newStyle = style.replace(/mix-blend-mode\s*:\s*[^;]+;?\s*/gi, '').trim();
        
        // Update original element: keep clip-path, update style without blend-mode
        if (newStyle) {
          group.setAttribute('style', newStyle);
        } else {
          group.removeAttribute('style');
        }
        
        // Create new outer wrapper with ONLY blend mode
        const wrapper = doc.createElementNS('http://www.w3.org/2000/svg', 'g');
        wrapper.setAttribute('style', `mix-blend-mode: ${blendMode};`);
        
        // Insert wrapper before the original element
        group.parentNode?.insertBefore(wrapper, group);
        
        // Move original element inside wrapper
        wrapper.appendChild(group);
        
        fixCount++;
        console.log(`>>> Restructured: blend-mode "${blendMode}" moved to outer wrapper`);
      }
    }
    
    if (fixCount > 0) {
      console.log(`>>> Fixed ${fixCount} blend-mode/clip-path conflicts`);
    }
    
    // Return the modified content - check for SVG element first, then fall back to body content
    const svgElement = doc.body.querySelector('svg');
    if (svgElement) {
      return svgElement.outerHTML;
    }
    // If no SVG root, return the first child's outerHTML (for section content)
    const firstChild = doc.body.children[0];
    return firstChild ? firstChild.outerHTML : svgContent;
  }

  convertSvgToPng(file: string) {
    const { Resvg } = require('@resvg/resvg-js');
    return new Promise(async (resolve) => {
      const resvg = new Resvg(file, {});
      const pngData = resvg.render();
      const pngBuffer = pngData.asPng();
      const pngDataUrl = `data:image/png;base64,${pngBuffer.toString('base64')}`;
      resolve(pngDataUrl);
    });
  }

  convertImageFilterForUnflattenCase(elementTag: string) {
    return new Promise(async (resolve) => {
      const imageElements = getContentByTag(elementTag, 'svg', 'all');
      const svgImages = [];
      for (const imageElement of imageElements) {
        const imageStyles = getElemAttributesByImage(imageElement);
        const base64ImageContent = await this.convertSvgToPng(imageElement);
        const imageContent = `
          <image
            xmlns:xlink="http://www.w3.org/1999/xlink"
            xlink:href="${base64ImageContent}"
            width="${imageStyles.width}"
            height="${imageStyles.height}"
            x="${imageStyles.x}"
            y="${imageStyles.y}"
          />
        `;
        svgImages.push({ imageElement: imageElement.replace(/\s+/g, ' '), imageContent });
      }
      resolve({
        elementTag,
        path: '',
        type: 'IMAGE',
        svgImages,
      });
    });
  }

  /**
   * Apply ONLY the blend-mode/clip-path fix without other processing.
   * This can be called independently for any SVG-to-PDF conversion.
   */
  applyBlendModeClipPathFix(): string {
    console.log('>>> applyBlendModeClipPathFix: Applying fix to SVG content...');
    this.svgContent = this.fixBlendModeClipPathConflict(this.svgContent);
    return this.svgContent;
  }

  async export() {
    console.log('>>> export: Starting export with', this.svgContentBySections.length, 'sections');
    let newSvgContentBySection = '';
    for (const [index, svgContentBySection] of this.svgContentBySections.entries()) {
      newSvgContentBySection = svgContentBySection;
      const { window } = new JSDOM(newSvgContentBySection);
      // Format content from "<[tag_name] />" to "<[tag_name]></[tag_name]>"
      newSvgContentBySection = window.document.body.children[0].outerHTML;

      const elements = [...window.document.getElementsByClassName('not-select')];
      const elementsResult = await Promise.all(
        elements.map((element) => {
          const { innerHTML } = element;
          if (this.hasFilter(innerHTML) || this.hasPatternTag(innerHTML)) {
            console.log('>>> hasFilter 9999');
            return this.convertImageFilterForUnflattenCase(innerHTML);
          }
          return undefined;
        }).filter((result) => Boolean(result))
      );

      for (const element of elementsResult) {
        if (!element) {
          continue;
        }
        for (const item of (element as any).svgImages || []) {
          newSvgContentBySection = newSvgContentBySection.replace(/\s+/g, ' ');
          newSvgContentBySection = newSvgContentBySection.replace(item.imageElement, item.imageContent);
        }
      }
      
      this.svgContent = this.svgContent.replace(`##svgContentBySection_${index}##`, newSvgContentBySection);
    }
    
    // FIX: Apply blend-mode/clip-path fix to the ENTIRE SVG content
    // Inkscape cannot handle mix-blend-mode and clip-path on the same element
    // This restructures: <g style="mix-blend-mode:X" clip-path="...">
    // To: <g style="mix-blend-mode:X"><g clip-path="...">
    this.svgContent = this.fixBlendModeClipPathConflict(this.svgContent);
    
    return this.svgContent;
  }
}

export default ExportSVGFilterService;