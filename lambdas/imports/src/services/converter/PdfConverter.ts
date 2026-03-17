/* eslint-disable @typescript-eslint/ban-ts-comment */
/* eslint-disable @typescript-eslint/no-empty-function */
import { FabricObject, TextObject, TextGroupByStyle } from '@imports/types';
import { detectBasicShape } from '@imports/services/shapesService';
import { Rectangle } from '@imports/utils/rectangle';
import { fabric } from 'fabric';

type ObjectPdf = {
	bmode: string;
	ca: number;
	cpth: any;
	font: {
		Tf: string;
		Tfs: number;
		Tm: number[];
		Tmode: number;
	};
	pth: any;
	SMask: any;
	colr: any;
	lwidth: number;
	CA: number;
	ctm: number[];
	lcap: number;
	ljoin: number;
	mlimit: number;
	dash: number[];
	Tm: number[];
	dashArray: number[];
	COLR: any;
}

type ProcessImageClippingParams = {
	imageObjectPdf: ObjectPdf,
	imageLeft: number,
	imageTop: number,
	imageWidth: number,
	imageHeight: number,
}

type CropInfo = {
	cropX: number,
	cropY: number,
	clipPathLeft: number,
	clipPathTop: number,
	cropWidth: number,
	cropHeight: number,
}

type ClipPathResult = {
	clipPath: fabric.Path | null,
	cropInfo: CropInfo | null,
} | null;

export default class PdfConverter {
	private fontFamilyDefault: string;
	private UDOC: any;
	// private workingDirTmp: string;
	private pageWidth = 0;
	private pageHeight = 0;
	private scaleX = 1;
	private scaleY = 1;
	private viewBox: number[] | null = null;
	private listPathString: string[] = [];
	private pathGroups: { [key: string]: fabric.Path[] } = {};
	private textGroups: { [key: string]: TextObject[] } = {};
	private imagePromises: Promise<fabric.Image>[] = [];
	private indexObject = 0;
	private bgColor: string | fabric.Gradient | undefined | null = null;
	private imageProcess: any;
	private lastTextKeyObject: string | null = null;
	private lastPathGroupKey: string | null = null;

	constructor(fontFamilyDefault: string) {
		this.fontFamilyDefault = fontFamilyDefault;
		const ImageProcess = require('@imports/lib/images/ImageProcess.js').ImageProcess;
		this.UDOC = require('@imports/lib/UDOC.js').UDOC;
		this.imageProcess = new ImageProcess();
	}

	_parseFloat(value: number) {
		// Handle negative zero case
		const result = parseFloat(value.toFixed(2));
		return result === 0 ? 0 : result; // Convert -0 to 0
	}


	_normalizeZero(value: number) {
		// Convert -0 to 0 for any numeric value
		return value === 0 ? 0 : value;
	}

	private _getFill(colr: any, ca: any) {
		if (colr.typ == null) {
			return this._colr(colr, ca);
		}
		
		const grd = colr;
		const crd = grd.crds;
		const mat = grd.mat;
		const scl = this._scale(mat);
		
		// Create a transformation matrix that includes canvas flipping
		// Since we use originY: 'top', we don't need to flip Y coordinates
		const finalMatrix = [1, 0, 0, 1, 0, 0];
		this._concat(finalMatrix, mat);
		
		let gradient;
		if (grd.typ === 'lin') {
			// Transform coordinates using final matrix
			const p0 = this._multPoint(finalMatrix, crd.slice(0, 2));
			const p1 = this._multPoint(finalMatrix, crd.slice(2));
			
			gradient = new fabric.Gradient({
				type: 'linear',
				coords: {
					x1: p0[0],
					y1: p0[1],
					x2: p1[0],
					y2: p1[1]
				},
				colorStops: grd.grad.map((stop: any) => ({
					offset: stop[0],
					color: this._colr(stop[1], ca)
				}))
			});
		} else if (grd.typ === 'rad') {
			// Transform coordinates using final matrix
			const p0 = this._multPoint(finalMatrix, crd.slice(0, 2));
			const p1 = this._multPoint(finalMatrix, crd.slice(3));
			
			// Calculate radius with scale
			const r1 = crd[2] * scl;
			const r2 = crd[5] * scl;
			
			gradient = new fabric.Gradient({
				type: 'radial',
				coords: {
					x1: p0[0],
					y1: p0[1],
					r1: r1,
					x2: p1[0],
					y2: p1[1],
					r2: r2
				},
				colorStops: grd.grad.map((stop: any) => ({
					offset: stop[0],
					color: this._colr(stop[1], ca)
				}))
			});
		}
		
		return gradient;
	}
	
	private _colr(c: any, a: any) {
		return `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
	}
	
	private _scale(m: any) {
		return Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
	}
	
	private _concat(m: any, w: any) {
		const a = m[0], b = m[1], c = m[2], d = m[3], tx = m[4], ty = m[5];
		m[0] = (a * w[0]) + (b * w[2]); m[1] = (a * w[1]) + (b * w[3]);
		m[2] = (c * w[0]) + (d * w[2]); m[3] = (c * w[1]) + (d * w[3]);
		m[4] = (tx * w[0]) + (ty * w[2]) + w[4]; m[5] = (tx * w[1]) + (ty * w[3]) + w[5];
	}
	
	private _multPoint(m: any, p: any) {
		const x = p[0], y = p[1];
		return [
			x * m[0] + y * m[2] + m[4],
			x * m[1] + y * m[3] + m[5]
		];
	}

	_getFontFamily(fontName: string) {
		const fontSplit = fontName.split('+');
		let fontFamily = fontSplit.length > 1 ? fontSplit.slice(1).join('+') : fontSplit[0];
		fontFamily = fontFamily.replace(/-regular/i, '')
		.replace(/regular/i, '')
		.replace(/-bold/i, '')
		.replace(/bold/i, '')
		.replace(/-italic/i, '')
		.replace(/italic/i, '')
		.replace(/-oblique/i, '')
		.replace(/-medium/i, '')
		.replace(/medium/i, '')
		.replace(/-light/i, '')
		.replace(/light/i, '')
		.replace(/-semibold/i, '')
		.replace(/-black/i, '')
		.replace(/-thin/i, '')
		.replace(/-extrabold/i, '');
		return fontFamily;
	}

	_getAngle(matrix: number[]) {
		let angle = this._parseFloat(Math.atan2(matrix[1], matrix[0]) * 180 / Math.PI);
		// Invert angle for canvas coordinate system
		if (angle !== 0) {
			angle = -angle;
		}

		angle = angle < 0 ? 360 + angle : angle;
		return angle;
	}
	
	private _convertPathArrayToPathString(path: any, ctm = null) {
		let svgPath = '';
		let c = 0;
		const crds = path.crds;
		const transformedCrds = [...crds];

		// Apply CTM transformation if provided
		if (ctm) {
			for (let i = 0; i < transformedCrds.length; i += 2) {
				const x = transformedCrds[i];
				const y = transformedCrds[i + 1];
				transformedCrds[i] = ctm[0] * x + ctm[2] * y + ctm[4];
				transformedCrds[i + 1] = ctm[1] * x + ctm[3] * y + ctm[5];
			}
		}

		// Apply page scaling and Y-axis flip
		for (let i = 0; i < transformedCrds.length; i += 2) {
			transformedCrds[i] = this._parseFloat(transformedCrds[i] * this.scaleX);
			transformedCrds[i + 1] = this._parseFloat(this.pageHeight - (transformedCrds[i + 1] * this.scaleY));
		}

		for (let j = 0; j < path.cmds.length; j++) {
			const cmd = path.cmds[j];
			if (cmd === 'M') {
				svgPath += `M ${transformedCrds[c].toFixed(2)} ${transformedCrds[c + 1].toFixed(2)} `;
				c += 2;
			} else if (cmd === 'L') {
				svgPath += `L ${transformedCrds[c].toFixed(2)} ${transformedCrds[c + 1].toFixed(2)} `;
				c += 2;
			} else if (cmd === 'C') {
				svgPath += `C ${transformedCrds[c].toFixed(2)} ${transformedCrds[c + 1].toFixed(2)} ${transformedCrds[c + 2].toFixed(2)} ${transformedCrds[c + 3].toFixed(2)} ${transformedCrds[c + 4].toFixed(2)} ${transformedCrds[c + 5].toFixed(2)} `;
				c += 6;
			} else if (cmd === 'Q') {
				svgPath += `Q ${transformedCrds[c].toFixed(2)} ${transformedCrds[c + 1].toFixed(2)} ${transformedCrds[c + 2].toFixed(2)} ${transformedCrds[c + 3].toFixed(2)} `;
				c += 4;
			} else if (cmd === 'Z') {
				svgPath += 'Z ';
			}
		}
		return svgPath.trim();
	}
	
	_drawPath(pathObjectPdf: ObjectPdf, path: any) {
		const fontName = pathObjectPdf.font.Tf.toLowerCase();
		// Group paths by font and blend mode only, allowing different colors/opacities to group together
		// This is important for complex SVG graphics with multiple colored paths
		const baseKey = `path=${fontName}#bmode=${pathObjectPdf.bmode}`.toLowerCase();

		// Add sequence number to key if the same properties appear after interruption
		// This ensures paths with same properties but separated by text/images are grouped separately
		let keyGroupPath = baseKey;

		// Check if we need to create a new group due to interruption
		// Use separate tracking for path grouping (not shared with stroke handling)
		if (this.lastPathGroupKey !== baseKey) {
			// Different properties or interrupted sequence
			// Check if this baseKey already exists (meaning it was interrupted)
			if (this.pathGroups[baseKey]) {
				// Find the next available sequence number
				let sequenceNum = 1;
				while (this.pathGroups[`${baseKey}#seq${sequenceNum}`]) {
					sequenceNum++;
				}
				keyGroupPath = `${baseKey}#seq${sequenceNum}`;
			}
		} else {
			// Same as last key, continue with the current group
			// Find the most recent group with this base key
			const existingKeys = Object.keys(this.pathGroups).filter(k => k.startsWith(baseKey));
			if (existingKeys.length > 0) {
				keyGroupPath = existingKeys[existingKeys.length - 1];
			}
		}

		this.lastPathGroupKey = baseKey;
		// Keep lastTextKeyObject for stroke handling compatibility
		this.lastTextKeyObject = baseKey;
		if (!this.pathGroups[keyGroupPath]) {
			this.pathGroups[keyGroupPath] = [];
		}

		path.indexObject = this.indexObject;
		this.indexObject += 1;
		this.pathGroups[keyGroupPath].push(path);
	}

	private _calculateBoundingRectangle(points: number[], startIndex: number | null = null, endIndex: number | null = null) {
		if (startIndex == null) {
			startIndex = 0;
		}
			
		if (endIndex == null) {
			endIndex = points.length;
		}
		
		let minX = 99999999999;
		let maxX = -minX;
		let minY = 99999999999;
		let maxY = -minY;
		for (let i = startIndex; i < endIndex; i += 2) {
			const x = points[i];
			const y = points[i + 1];
			minX = Math.min(minX, x);
			minY = Math.min(minY, y);
			maxX = Math.max(maxX, x);
			maxY = Math.max(maxY, y);
		}
		
		return new Rectangle(minX, minY, maxX - minX, maxY - minY);
	}

	_calculatePathDistance(box1: any, box2: any) {	
		// Calculate the minimum distance between edges
		const minDistance = Math.max(
			box1.left - box2.left - box2.width,
			box2.left - box1.left - box1.width,
			box1.top - box2.top - box2.height,
			box2.top - box1.top - box1.height
		);
		
		// If paths overlap, distance is 0
		if (minDistance <= 0) {
			return 0;
		}
		
		// Return the minimum distance between edges, considering stroke width
		return minDistance;
	}
	
	_groupPaths(paths: fabric.Path[]) {
		const MAX_DISTANCE = 2; // Increased tolerance for nearby paths
		const MIN_GROUP_PATHS = 3; // Reduced minimum for grouping
		const MAX_PATHS = 500;
		const PROXIMITY_THRESHOLD = 10; // For detecting patterns like stripes

		// For very large path sets, group everything together for performance
		if (paths.length >= MAX_PATHS) {
			return {
				isolatedPaths: [],
				groupedPaths: paths,
			};
		}

		// Calculate bounding box for all paths to detect patterns
		const allBounds = paths.map((path, index) => {
			const bounds = path.getBoundingRect();
			return { index, bounds, path };
		});

		// Build adjacency list for connected components
		const adjacencyList = new Map();
		for (let i = 0; i < paths.length; i++) {
			adjacencyList.set(i, []);
		}

		// Find all connections between paths (both direct connection and proximity)
		for (let i = 0; i < paths.length; i++) {
			const box1 = allBounds[i].bounds;
			for (let j = i + 1; j < paths.length; j++) {
				const box2 = allBounds[j].bounds;
				const distance = this._calculatePathDistance(box1, box2);

				// Check for direct connection
				if (distance <= MAX_DISTANCE) {
					adjacencyList.get(i).push(j);
					adjacencyList.get(j).push(i);
				}
				// Check for proximity-based grouping (e.g., parallel stripes)
				else if (distance <= PROXIMITY_THRESHOLD) {
					// Additional checks for pattern detection
					const verticalAlignment = Math.abs(box1.left - box2.left) < 5 || Math.abs((box1.left + box1.width) - (box2.left + box2.width)) < 5;
					const horizontalAlignment = Math.abs(box1.top - box2.top) < 5 || Math.abs((box1.top + box1.height) - (box2.top + box2.height)) < 5;

					// If paths are aligned (like stripes), consider them connected
					if (verticalAlignment || horizontalAlignment) {
						adjacencyList.get(i).push(j);
						adjacencyList.get(j).push(i);
					}
				}
			}
		}

		// Find connected components using DFS
		const visited = new Set();
		const components = [];

		const dfs = (index: number, component: number[]) => {
			visited.add(index);
			component.push(index);

			for (const neighbor of adjacencyList.get(index)) {
				if (!visited.has(neighbor)) {
					dfs(neighbor, component);
				}
			}
		};

		// Find all connected components
		for (let i = 0; i < paths.length; i++) {
			if (!visited.has(i)) {
				const component: number[] = [];
				dfs(i, component);
				components.push(component);
			}
		}

		// Separate into isolated paths and grouped paths
		const isolatedPaths = [];
		const allGroupedPaths = [];

		for (const component of components) {
			if (component.length === 1) {
				// Single path - isolated
				isolatedPaths.push(paths[component[0]]);
			} else if (component.length >= MIN_GROUP_PATHS) {
				// Large enough group - create a connected group
				const group = component.map(index => paths[index]);
				allGroupedPaths.push(group);
			} else if (component.length === 2) {
				// Two connected paths - check if they should be grouped
				const path1 = paths[component[0]];
				const path2 = paths[component[1]];
				const box1 = path1.getBoundingRect();
				const box2 = path2.getBoundingRect();

				// Group if they're very close or form a pattern
				if (this._calculatePathDistance(box1, box2) <= MAX_DISTANCE) {
					const group = component.map(index => paths[index]);
					allGroupedPaths.push(group);
				} else {
					// Treat as isolated paths
					for (const index of component) {
						isolatedPaths.push(paths[index]);
					}
				}
			} else {
				// Small group - still group them if they're connected
				const group = component.map(index => paths[index]);
				allGroupedPaths.push(group);
			}
		}

		// Flatten all grouped paths into a single array for compatibility
		const groupedPaths = [];
		for (const group of allGroupedPaths) {
			groupedPaths.push(...group);
		}

		return {
			isolatedPaths,
			groupedPaths,
			connectedGroups: allGroupedPaths // Return the actual connected groups
		};
	}

	_mergeConnectedGroups(pathGroups: { [key: string]: fabric.Path[] }) {
		const MERGE_DISTANCE = 10; // Threshold for merging groups
		const groups = [];
		const groupKeys = [];

		// Convert pathGroups object to array format for easier processing
		for (const key in pathGroups) {
			groups.push(pathGroups[key]);
			groupKeys.push(key);
		}

		console.log(groups.length, JSON.stringify(groupKeys), 'groups.length');
		// Check if any single-path group is close to multi-path groups
		const mergedGroups: { [key: string]: fabric.Path[] } = {};
		const usedIndices = new Set();

		for (let i = 0; i < groups.length; i++) {
			if (usedIndices.has(i)) continue;

			const currentGroup = [...groups[i]];
			let merged = false;

			// Only try to merge single paths or small groups with larger groups
			if (currentGroup.length <= 2) {
				// Find the closest large group
				let closestGroupIndex = -1;
				let minDistance = Infinity;

				for (let j = 0; j < groups.length; j++) {
					if (i === j || usedIndices.has(j)) continue;
					if (groups[j].length < 3) continue; // Only merge with larger groups

					// Check distance between groups
					for (const path1 of currentGroup) {
						const box1 = path1.getBoundingRect();
						for (const path2 of groups[j]) {
							const box2 = path2.getBoundingRect();
							const distance = this._calculatePathDistance(box1, box2);
							if (distance < minDistance) {
								minDistance = distance;
								closestGroupIndex = j;
							}
						}
					}
				}

				// Merge if close enough
				if (closestGroupIndex !== -1 && minDistance <= MERGE_DISTANCE) {

					// Add to the closest group
					if (!mergedGroups[groupKeys[closestGroupIndex]]) {
						mergedGroups[groupKeys[closestGroupIndex]] = [...groups[closestGroupIndex]];
						usedIndices.add(closestGroupIndex);
					}
					mergedGroups[groupKeys[closestGroupIndex]].push(...currentGroup);
					usedIndices.add(i);
					merged = true;
				}
			}

			// If not merged, keep as separate group
			if (!merged && !usedIndices.has(i)) {
				mergedGroups[groupKeys[i]] = currentGroup;
				usedIndices.add(i);
			}
		}

		return mergedGroups;
	}

	StartTGroup() {}
	EndTGroup() {}
	ShowPage() {}
	StartPage(x: number, y: number, w: number, h: number) {
		// console.log('StartPage...');
		this.viewBox = [x, y, w, h];
		const PPI = 300;
		const BrowserDPI = 96;
		const ratioFromPdfToCanvas = 1.3125;
		const ratio = (PPI / BrowserDPI) * (ratioFromPdfToCanvas);
		const pageWidthByRatio = Math.round(w * ratio);
		const pageHeightByRatio = Math.round(h * ratio);
		const pageWidthByInch = Math.round(pageWidthByRatio / PPI);
		const pageHeightByInch = Math.round(pageHeightByRatio / PPI);
		this.pageWidth = pageWidthByInch * PPI;
		this.pageHeight = pageHeightByInch * PPI;

		// Use uniform scale to preserve aspect ratio (circles stay circular)
		// Calculate the scale needed for each dimension
		const scaleXRaw = ratio * (this.pageWidth / pageWidthByRatio);
		const scaleYRaw = ratio * (this.pageHeight / pageHeightByRatio);
		// Use the same scale for both dimensions to preserve aspect ratio
		const uniformScale = Math.min(scaleXRaw, scaleYRaw);
		this.scaleX = uniformScale;
		this.scaleY = uniformScale;

		// Adjust page dimensions to match the uniform scale
		this.pageWidth = Math.round(pageWidthByRatio * uniformScale / ratio);
		this.pageHeight = Math.round(pageHeightByRatio * uniformScale / ratio);
		// console.log(`W: ${pageWidthByInch} => ${this.pageWidth} | H: ${pageHeightByInch} => ${this.pageHeight} | ${this.scaleX} - ${this.scaleY}`);

	}

	Fill(pathObjectPdf: ObjectPdf) {
		if (pathObjectPdf.ca === 0) {
			return;
		}

		// console.log('Fill', pathObjectPdf);
		let pth = pathObjectPdf.pth;
		const cpth = pathObjectPdf.cpth;
		if (pth.cmds.length == 0) {
			return;
		}
			
		if (pth.cmds.length == 2 && JSON.stringify(pth.cmds) == "[\"M\",\"L\"]") {
			return;
		}
		
		let rectPath = this._calculateBoundingRectangle(pth.crds)
		const rectClipPath = this._calculateBoundingRectangle(cpth.crds);
		const isEmpty = rectPath.intersection(rectClipPath).isEmpty();
		if (isEmpty) {
			return;
		}

		const isPthBox = this.UDOC.G.isBox(pth, [
			rectPath.x,
			rectPath.y,
			rectPath.x + rectPath.width,
			rectPath.y + rectPath.height
		]);

		const isCpthBox = this.UDOC.G.isBox(cpth, [
			rectClipPath.x,
			rectClipPath.y,
			rectClipPath.x + rectClipPath.width,
			rectClipPath.y + rectClipPath.height
		]);

		const isPthBigger = isPthBox && isCpthBox && rectPath.getArea() > rectClipPath.getArea() * 2;
		const isPthContainsCpth = isPthBox && rectPath.containsRectangle(rectClipPath);
		if (isPthBigger) {
			console.log('Fill isPthBigger', isPthBigger);
			const intersection = rectPath.intersection(rectClipPath);
			const Y = intersection.x
			const a = intersection.y
			const U = Y + intersection.width
			const h = a + intersection.height;
			pth = {
				cmds: ["M", "L", "L", "L", "Z"],
				crds: [Y, a, U, a, U, h, Y, h]
			};
			rectPath = intersection;
		} else if (!isCpthBox && (isPthBox || isPthContainsCpth)) {
			// Only apply clipping when:
			// 1. Clip path is complex (not a box), AND
			// 2. Either the path is a simple box OR contains the clip
			console.log('Applying complex clipping to shape');
			pth = cpth;
			rectPath = rectClipPath;
		}
		
		// check bg color
		const isRectangle = this.UDOC.G.isBox(pth);
		const isBg = isRectangle && this.UDOC.G.isBox(pth, this.viewBox);
		const pathString = this._convertPathArrayToPathString(pth);
		const fill = this._getFill(pathObjectPdf.colr, pathObjectPdf.ca);
		// console.log('pathString', pathString, fill);

		if (isBg) {
			this.bgColor = fill;
			return;
		}

		if (this.listPathString.includes(pathString)) {
			console.log('pathString already exists', pathString);
			return;
		}

		this.listPathString.push(pathString);
		const opacity = pathObjectPdf.CA > pathObjectPdf.ca ? pathObjectPdf.CA : pathObjectPdf.ca;
		const path = new fabric.Path(pathString, {
			// @ts-ignore
			pathString,
			fill: fill,
			stroke: undefined,
			opacity,
			originX: 'left',
			originY: 'top',
		});

		this._drawPath(pathObjectPdf, path);
	}
	
	PutText(textObjectPdf: ObjectPdf, str: string) {
		const charCode = str.charCodeAt(0);
		if (str.length == 0 || str.length == 1 && (charCode == 0 || charCode == 8203)) {
			return;
		}

		str = str.replace('.normalend', '').replace('T_h', 'Th').replace('c_h', 'ch');
		const fontName = textObjectPdf.font.Tf.toLowerCase();
		let opacity = this._parseFloat(textObjectPdf.ca);
		const isBold = fontName.indexOf('bold') !== -1;
		const isItalic = fontName.indexOf('italic') !== -1 || fontName.indexOf('oblique') !== -1;
		const matrix: number[] = [1, 0, 0, -1, 0, 0];
		this._concat(matrix, textObjectPdf.font.Tm);
		this._concat(matrix, textObjectPdf.ctm);
	
		const fontFamily = this._getFontFamily(textObjectPdf.font.Tf);
		const scaleYByText = this._parseFloat(Math.sqrt(matrix[2] * matrix[2] + matrix[3] * matrix[3]));
		const fontSize = this._parseFloat(textObjectPdf.font.Tfs * scaleYByText * this.scaleY);
		const diff = ((textObjectPdf.font.Tfs * scaleYByText) / 2);
		const top = this._parseFloat(this.pageHeight - (matrix[5] * this.scaleY) - fontSize + diff);
		const left = this._parseFloat(matrix[4] * this.scaleX);
		const angleText = this._getAngle(matrix);
	
		let textColor = this._getFill(textObjectPdf.colr, opacity);
		if (textColor === 'rgba(0,0,0,0)') {
			textColor = '#000000';
			opacity = opacity === 0 ? 1 : opacity;
		}

		const styles = {
			fill: textColor,
			fontSize,
			fontFamily,
			fontWeight: isBold ? 'bold' : 'normal',
			fontStyle: isItalic ? 'italic' : 'normal',
		};

		const { createCanvas } = require('canvas');
		const tempCanvas = createCanvas(100, 100);
		const ctx = tempCanvas.getContext('2d');
		ctx.font = `${styles.fontStyle} ${styles.fontWeight} ${styles.fontSize}px ${this.fontFamilyDefault}`;
		const metrics = ctx.measureText(str);
		const textWidth = metrics.width;
		const textHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
		// console.log(`${str} | ${textWidth}/${textHeight} | ${ ctx.font}`);
		const textObject: TextObject = {
			text: str,
			styles,
			left,
			top,
			angle: angleText,
			opacity,
			indexObject: this.indexObject,
			width: textWidth,
			height: textHeight,
			right: left + metrics.width,
			matrix,	
			stroke: null,
			strokeWidth: null,
			strokeDashArray: null,
		};

		const keyText = `fontFamily=${fontFamily}#opacity=${textObjectPdf.ca}#bmode=${textObjectPdf.bmode}#angleText=${angleText}#fontSize=${fontSize}`.toLowerCase();
		// Reset path grouping key to interrupt path grouping when text appears
		this.lastPathGroupKey = null;
		// Keep lastTextKeyObject for stroke handling
		this.lastTextKeyObject = keyText;
		if (!this.textGroups[keyText]) {
			this.textGroups[keyText] = [];
		} else {
			const textByKeyGroups = this.textGroups[keyText];
			const tolerance = 5;
			let isDuplicate = false;
			textByKeyGroups.forEach((textByKeyGroup, indexTextByKeyGroup) => {
				const { top: existingTop, left: existingLeft, text: existingText } = textByKeyGroup;
				if (existingText !== str) {
					return;
				}
				
				const topDiff = Math.abs(existingTop - top);
				const leftDiff = Math.abs(existingLeft - left);
				if (topDiff <= tolerance && leftDiff <= tolerance) {
					textByKeyGroups[indexTextByKeyGroup] = textObject;
					isDuplicate = true;
				}
			});

			if (isDuplicate) {
				console.log('isDuplicate', JSON.stringify(textObject));
				return;
			}
		}

		this.indexObject += 1;
		this.textGroups[keyText].push(textObject);
	}

	Stroke(strokeObjectPdf: ObjectPdf) {
		const MAX_STROKE_WIDTH = 10 * this.scaleX;
		if (strokeObjectPdf.CA === 0) {
			return;
		}

		const cmds = [...strokeObjectPdf.pth.cmds];
		if (cmds.length <= 1) {
			return;
		}

		const strokeWidthFromPath = Math.round(strokeObjectPdf.lwidth * this._scale(strokeObjectPdf.ctm) * this.scaleX);
		const strokeWidth = strokeWidthFromPath < MAX_STROKE_WIDTH ? strokeWidthFromPath : MAX_STROKE_WIDTH;
		const strokeColor = this._getFill(strokeObjectPdf.COLR, strokeObjectPdf.CA);
		let strokeDashArray = null;
		if (strokeObjectPdf.dash && strokeObjectPdf.dash.length > 0) {
			strokeDashArray = strokeObjectPdf.dash.map(d => Math.round(d * this._scale(strokeObjectPdf.ctm) * this.scaleX));
		}

		const isShape = cmds[cmds.length - 1] === 'Z';
		if (!isShape) {
			const pathString = this._convertPathArrayToPathString(strokeObjectPdf.pth);
			const path = new fabric.Path(pathString, {
				pathString,
				fill: null,
				stroke: strokeColor as string,
				strokeWidth: strokeWidth,
				strokeLineCap: ["butt", "round", "square"][strokeObjectPdf.lcap],
				strokeLineJoin: ["miter", "round", "bevel"][strokeObjectPdf.ljoin],
				strokeMiterLimit: strokeObjectPdf.mlimit * this._scale(strokeObjectPdf.ctm) * this.scaleX,
				opacity: strokeObjectPdf.CA,
				strokeDashArray,
				originX: 'left',
				originY: 'top',
			} as any);
			
			this._drawPath(strokeObjectPdf, path);
			return;
		}

		if (this.lastTextKeyObject && this.textGroups[this.lastTextKeyObject]) {
			const textByKeyGroups = this.textGroups[this.lastTextKeyObject];
			const indexTextByKeyGroups = textByKeyGroups.length - 1;
			if (textByKeyGroups[indexTextByKeyGroups]) {
				textByKeyGroups[indexTextByKeyGroups].stroke = strokeColor as string;
				textByKeyGroups[indexTextByKeyGroups].strokeWidth = strokeWidth;
				textByKeyGroups[indexTextByKeyGroups].strokeDashArray = strokeDashArray as number[];
			}

			this.lastTextKeyObject = null;
			return;
		} else if(this.lastTextKeyObject && this.pathGroups[this.lastTextKeyObject]) {
			const pathByKeyGroups = this.pathGroups[this.lastTextKeyObject];
			const indexPathByKeyGroups = pathByKeyGroups.length - 1;
			const pathFill = pathByKeyGroups[indexPathByKeyGroups].fill;
			if (pathFill === strokeColor || !pathByKeyGroups[indexPathByKeyGroups]) {
				return;
			}

			pathByKeyGroups[indexPathByKeyGroups].stroke = strokeColor as string;
			pathByKeyGroups[indexPathByKeyGroups].strokeWidth = strokeWidth;
			pathByKeyGroups[indexPathByKeyGroups].strokeDashArray = strokeDashArray as number[];
			this.lastTextKeyObject = null;
			return;
		}

		this.lastTextKeyObject = null;
	}

	private processImageClipping({
		imageObjectPdf,
		imageLeft,
		imageTop,
		imageWidth,
		imageHeight,
	}: ProcessImageClippingParams) : ClipPathResult | null {
		const cpth = imageObjectPdf.cpth;
		if (!cpth) {
			return null;
		}

		const pathString = this._convertPathArrayToPathString(cpth);
		const shapeInfo = detectBasicShape(pathString);
		const clipPath = new fabric.Path(pathString, {
			// @ts-ignore
			pathString,
			objectCaching: false,
			originX: 'left',
			originY: 'top',
			absolutePositioned: true,
			selectable: false,
			evented: false,
		});

		const isRectangle = ['Rectangle', 'Square'].includes(shapeInfo.type);
		if (isRectangle) {
			const clipPathWidth = clipPath.width || 0;
			const clipPathHeight = clipPath.height || 0;
			const clipPathLeft = clipPath.left || 0;
			const clipPathTop = clipPath.top || 0;
			const cropX = Math.max(0, clipPathLeft - imageLeft);
			const cropY = Math.max(0, clipPathTop - imageTop);
			if (clipPathWidth > imageWidth || clipPathHeight > imageHeight) {
				return {
					clipPath: null,
					cropInfo: null,
				};
			}

			return {
				clipPath: null,
				cropInfo: {
					cropX,
					cropY,
					clipPathLeft,
					clipPathTop,
					cropWidth: clipPathWidth,
					cropHeight: clipPathHeight,
				},
			};
			// }
		}

		// For non-rectangular shapes, return the clip path
		return {
			clipPath: clipPath,
			cropInfo: null
		};
	}
	
	PutImage(imageObjectPdf: ObjectPdf, inputImageBuff: any, imageWidth: number, imageHeight: number, inputImageMaskBuff: any, c: any, t: any) {
		const tmode = imageObjectPdf.font?.Tmode || 0;
		// Mode 7 is text used as clipping path
		if (tmode == 7) {
			return;
		}

		const indexObject = this.indexObject;
		this.indexObject += 1;
		const ctm = [...imageObjectPdf.ctm];
		const isHasImageMask = inputImageMaskBuff != null;
		const defaultMatrix = [1, 0, 0, 1, 0, 0];
		this._concat(ctm, defaultMatrix);
		
		// Calculate flipX and flipY based on original CTM
		// Normalize -0 to 0 before comparison
		const normalizedCtm0 = this._normalizeZero(ctm[0]);
		const normalizedCtm3 = this._normalizeZero(ctm[3]);
		let flipX = normalizedCtm0 < 0;
		let flipY = normalizedCtm3 < 0;

		const adjustedCtm = [...ctm];
		if (flipX && flipY) {
			flipX = false;
			flipY = false;
		} else if (flipX) {
			adjustedCtm[0] = Math.abs(adjustedCtm[0]);
			adjustedCtm[1] = -adjustedCtm[1];
			adjustedCtm[4] = adjustedCtm[4] - adjustedCtm[0];
			adjustedCtm[5] = adjustedCtm[5] - adjustedCtm[1];
		} else if (flipY) {
			adjustedCtm[3] = Math.abs(adjustedCtm[3]);
			adjustedCtm[2] = -adjustedCtm[2];
			adjustedCtm[4] = adjustedCtm[4] - adjustedCtm[2];
			adjustedCtm[5] = adjustedCtm[5] - adjustedCtm[3];
		}
	
		const imageMatrix = [1 / imageWidth, 0, 0, -1 / imageHeight, 0, 1];
		this._concat(imageMatrix, adjustedCtm);
		const angleImage = this._getAngle(imageMatrix);
		// Calculate scale from adjusted matrix
		const scaleX = this._parseFloat(Math.sqrt(imageMatrix[0] * imageMatrix[0] + imageMatrix[1] * imageMatrix[1]) * this.scaleX);
		const scaleY = this._parseFloat(Math.sqrt(imageMatrix[2] * imageMatrix[2] + imageMatrix[3] * imageMatrix[3]) * this.scaleY);
		this.imagePromises.push(new Promise((resolve) => {
			const imageLeft = this._parseFloat(imageMatrix[4] * this.scaleX);
			const imageTop = this._parseFloat(this.pageHeight - (imageMatrix[5] * this.scaleY));
			let imageBuff = this.imageProcess.processImageData(inputImageBuff, imageWidth, imageHeight, null, false);
			let imageMaskBuff = inputImageMaskBuff;
			if (isHasImageMask) {
				imageBuff = this.imageProcess.processImageBuffer(imageBuff, imageWidth, imageHeight, c, false);
				imageMaskBuff = this.imageProcess.processImageData(inputImageMaskBuff, imageWidth, imageHeight, t, true);
				imageMaskBuff = this.imageProcess.processImageBuffer(imageMaskBuff, imageWidth, imageHeight, t, true);
				const imageMaskBuffArray = this.imageProcess.imageBitConverter.createTypedArray(imageWidth * imageHeight);
				this.imageProcess.imageBitConverter.copyImageChannel(imageMaskBuff, imageMaskBuffArray, 0);
				this.imageProcess.imageBitConverter.writeChannelToRgbaBuffer(imageMaskBuffArray, imageBuff, 3);
				imageBuff = this.imageProcess.processPngImage(imageBuff, imageWidth, imageHeight);
			} else if (imageBuff.length == imageWidth * imageHeight * 4) {
				imageBuff = this.imageProcess.processPngImage(imageBuff, imageWidth, imageHeight);
			}
			
			const images = this.imageProcess.processImage(imageBuff);
			if(images.length === 0) {
				return;
			}
	
			const image = images[0];
			const depth = image.depth
			const imageBuffer = depth == 16 ? new Uint16Array(image.data) : new Uint8Array(image.data);
			const clampedArray = new Uint8ClampedArray(imageBuffer.buffer);
			const { createCanvas, ImageData } = require('canvas');
			const trimResult = this.imageProcess.trimImage(clampedArray, imageWidth, imageHeight);
			let finalImageData, finalWidth, finalHeight, trimOffsetX = 0, trimOffsetY = 0;
			
			if (trimResult.trimmed) {
				finalImageData = new ImageData(trimResult.data, trimResult.width, trimResult.height);
				finalWidth = trimResult.width;
				finalHeight = trimResult.height;
				trimOffsetX = trimResult.offsetX;
				trimOffsetY = trimResult.offsetY;
				// console.log(`Image trimmed from ${imageWidth}x${imageHeight} to ${finalWidth}x${finalHeight}`);
			} else {
				finalImageData = new ImageData(clampedArray, imageWidth, imageHeight);
				finalWidth = imageWidth;
				finalHeight = imageHeight;
			}

			// Adjust position for trimmed offset
			let adjustedLeft = imageLeft + (trimOffsetX * scaleX);
			let adjustedTop = imageTop + (trimOffsetY * scaleY);
			const clippingResult = this.processImageClipping({
				imageObjectPdf,
				imageLeft: adjustedLeft,
				imageTop: adjustedTop,
				imageWidth: finalWidth,
				imageHeight: finalHeight,
			});
			const tempCanvas = createCanvas(imageWidth, imageHeight);
			const tempCtx = tempCanvas.getContext('2d');
			tempCanvas.width = finalWidth;
			tempCanvas.height = finalHeight;
			tempCtx.putImageData(finalImageData, 0, 0);

			const img = new fabric.Image(tempCanvas as any);

			let cropWidth: number | undefined = undefined;
			let cropHeight: number | undefined = undefined;
			let cropX: number | undefined = undefined;
			let cropY: number | undefined = undefined;
			let clipPath: fabric.Path | null = null;
			if (clippingResult) {
				if (clippingResult.cropInfo) {
					cropX = clippingResult.cropInfo.cropX;
					cropY = clippingResult.cropInfo.cropY;
					cropWidth = clippingResult.cropInfo.cropWidth;
					cropHeight = clippingResult.cropInfo.cropHeight;
					adjustedLeft = clippingResult.cropInfo.clipPathLeft;
					adjustedTop = clippingResult.cropInfo.clipPathTop;
				} else if (clippingResult.clipPath) {
					clipPath = clippingResult.clipPath;
				}
			}

			// Set all the properties including width/height
			img.set({
				left: adjustedLeft,
				top: adjustedTop,
				angle: angleImage,
				scaleX,
				scaleY,
				originX: 'left',
				originY: 'top',
				indexObject,
				clipPath,
				width: finalWidth,
				height: finalHeight,
				cropX,
				cropY,
				cropWidth,
				cropHeight,
			} as any);

			// Store the source as data URL for serialization if needed
			console.time(`canvas-to-dataurl-${indexObject}`);
			const dataUrl = tempCanvas.toDataURL('image/png');
			console.timeEnd(`canvas-to-dataurl-${indexObject}`);

			// Directly set the src property without triggering reload
			// This is needed for serialization with toObject()
			(img as any)._element = tempCanvas;
			(img as any).src = dataUrl;

			resolve(img);
		}));

	}

	private convertFabricPathToSvg(path: fabric.Path) {
		const pathString = path.toSVG();
		const xmlns = 'http://www.w3.org/2000/svg';
		const xmlnsXlink = 'http://www.w3.org/1999/xlink';
		const completeSvg = `<svg xmlns="${xmlns}" xmlns:xlink="${xmlnsXlink}" version="1.1" width="${path.width}" height="${path.height}" viewBox="${path.left} ${path.top} ${path.width} ${path.height}">
			${pathString}
		</svg>`;
		return completeSvg;
	}

	private convertGroupToSvg(group: fabric.Group) {
		// Calculate correct viewBox from group
		const groupWidth = (group.width || 0) * (group.scaleX || 1);
		const groupHeight = (group.height || 0) * (group.scaleY || 1);
		const groupLeft = group.left || 0;
		const groupTop = group.top || 0;
		const svgContent = group.toSVG();
		const xmlns = 'http://www.w3.org/2000/svg';
		const xmlnsXlink = 'http://www.w3.org/1999/xlink';
		const completeSvg = `<svg xmlns="${xmlns}" xmlns:xlink="${xmlnsXlink}" version="1.1" width="${groupWidth}" height="${groupHeight}" viewBox="${groupLeft} ${groupTop} ${groupWidth} ${groupHeight}">
			${svgContent}
		</svg>
		`;
		return completeSvg;
	}

	private _addPaths() {
		const pathObjects = [];
		// Merge spatially connected groups across different keys
		const mergedGroups = this._mergeConnectedGroups(this.pathGroups);
		for (const key in mergedGroups) {
			const pathsByKey = mergedGroups[key];
			const allPaths = [];
			for(const path of pathsByKey) {
				allPaths.push(path);
			}

			// Sort paths within group by indexObject
			allPaths.sort((a, b) => (a as unknown as FabricObject).indexObject - (b as unknown as FabricObject).indexObject);
			let isolatedPaths: fabric.Path[] = [];
			if (allPaths.length === 1) {
				isolatedPaths.push(allPaths[0]);
			} else if (allPaths.length > 1) {
				const groupPathResult = this._groupPaths(allPaths);
				isolatedPaths = groupPathResult.isolatedPaths;
				// Handle multiple connected groups
				if (groupPathResult.connectedGroups && groupPathResult.connectedGroups.length > 0) {
					console.log(groupPathResult.connectedGroups.length, 'groupPathResult.connectedGroups.length');
					for (const connectedGroup of groupPathResult.connectedGroups) {
						if (connectedGroup.length > 0) {
							connectedGroup.sort((a, b) => (a as unknown as FabricObject).indexObject - (b as unknown as FabricObject).indexObject);
							const firstPath = connectedGroup[0];
							const group = new fabric.Group(connectedGroup);
							pathObjects.push({
								...group.toObject(),
								type: 'svg',
								svgContent: this.convertGroupToSvg(group),
								objects: [],
								indexObject: (firstPath as unknown as FabricObject).indexObject,
							});
						}
					}
				} else if (groupPathResult.groupedPaths.length > 0) {
					console.log(groupPathResult.groupedPaths.length, 'groupPathResult.groupedPaths.length');
					// Fallback to old behavior if connectedGroups not available
					// Sort grouped paths by indexObject
					groupPathResult.groupedPaths.sort((a, b) => (a as unknown as FabricObject).indexObject - (b as unknown as FabricObject).indexObject);
					const firstPath = groupPathResult.groupedPaths[0];
					const group = new fabric.Group(groupPathResult.groupedPaths) as any;
					pathObjects.push({
						...group.toObject(),
						type: 'svg',
						svgContent: this.convertGroupToSvg(group),
						objects: [],
						indexObject: (firstPath as unknown as FabricObject).indexObject,
					});
				}
			}

			isolatedPaths.sort((a, b) => (a as unknown as FabricObject).indexObject - (b as unknown as FabricObject).indexObject);
			console.log(isolatedPaths.length, 'isolatedPaths.length');
			for (const isolatedPath of isolatedPaths) {
				const pathString = (isolatedPath as unknown as FabricObject).pathString as string;
				const shapeInfo = detectBasicShape(pathString);
				const pathObject = isolatedPath.toObject();
				if (shapeInfo.confidence > 0.8) {
					console.log(`${shapeInfo.type} - ${shapeInfo.confidence} | ${shapeInfo.rotation} | \x1b[34m${pathString}\x1b[0m`);
					pathObject.type = 'shape';
					pathObject.shapeInfo = shapeInfo;
				}

				pathObjects.push({
					...pathObject,
					pathString,
					svgContent: this.convertFabricPathToSvg(isolatedPath),
					indexObject: (isolatedPath as unknown as FabricObject).indexObject,
				});
			}
		}

		return pathObjects;
	}

	_addTexts() {
		const _createTextLines = (textGroupByStyle: TextGroupByStyle) => {
			const textAlign = textGroupByStyle.textAlign;
			const textGroupByTextLines: Array<TextObject[]> = textGroupByStyle.lines;
			const textStyles: Record<string, any> = {};
			const textLines: string[] = [];
			const firstText = textGroupByTextLines[0][0];
			// Count style occurrences
			const styleCounts: Record<string, number> = {};
			textGroupByTextLines.forEach(textByLines => {
				textByLines.forEach(text => {
					const styleKey = JSON.stringify(text.styles);
					styleCounts[styleKey] = (styleCounts[styleKey] || 0) + 1;
				});
			});

			// Find most common style
			let maxCount = 0;
			let commonTextStyle = null;
			for (const [styleKey, count] of Object.entries(styleCounts)) {
				if (count > maxCount) {
					maxCount = count;
					commonTextStyle = JSON.parse(styleKey);
				}
			}
			
			textGroupByTextLines.forEach((textByLines, indexTextLine) => {
				let charIndex = 0;
				textByLines.forEach((text) => {
					const charStyles: Record<string, any> = {};
					for (const styleKey in text.styles) {
						if(commonTextStyle[styleKey] != text.styles[styleKey]) {
							charStyles[styleKey] = text.styles[styleKey];
						}
					}

					if (Object.keys(charStyles).length > 0) {
						if(!textStyles[indexTextLine]) {
							textStyles[indexTextLine] = {};
						}
						textStyles[indexTextLine][charIndex] = charStyles;
					}
					charIndex += text.text.length;
				});

				textLines.push(textByLines.map(text => text.text).join(''));
			});

			const textLinesString = textLines.join('\n');
			const textFabric = new fabric.Text(textLinesString, {
				left: firstText.left,
				top: firstText.top,
				angle: firstText.angle,
				opacity: firstText.opacity,
				...commonTextStyle,
				styles: Object.keys(textStyles).length > 0 ? textStyles : undefined,
				originX: 'left',
				originY: 'top',
				textAlign,
				indexObject: firstText.indexObject,
				stroke: firstText.stroke,
				strokeWidth: firstText.strokeWidth,
				strokeDashArray: firstText.strokeDashArray,
			});

			const { createCanvas } = require('canvas');
			const tempCanvas = createCanvas(1000, 1000);
			const ctx = tempCanvas.getContext('2d');
			ctx.font = `${commonTextStyle.fontStyle} ${commonTextStyle.fontWeight} ${commonTextStyle.fontSize}px ${this.fontFamilyDefault}`;
			const metrics = ctx.measureText(textLinesString);
			const textWidth = metrics.width;
			// const textHeight = metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent;
			// console.log(`textLinesString: ${textLinesString} | ${textWidth}/${textHeight} - ${textFabric.width}/${textFabric.height}`);
	
			return {
				...textFabric.toObject(),
				indexObject: firstText.indexObject,
				width: textWidth,
				height: metrics.actualBoundingBoxAscent + metrics.actualBoundingBoxDescent,
			};
		}

		// console.log(JSON.stringify(this.textGroups, null, 2), 'this.textGroups');
		const textObjects: FabricObject[] = [];
		for (const keyText in this.textGroups) {
			const texts = this.textGroups[keyText];
			const lineHeight = 1.5;
			const heightLargest = texts.reduce((max, text) => Math.max(max, text.height), 0) * lineHeight;
			const textGroupByStyles: TextGroupByStyle[] = [];
			let textLines: TextGroupByStyle = {
				lines: [],
				textAlign: 'left',
			};

			texts.forEach((currentText, indexText) => {
				if (indexText == 0) {
					textLines.lines.push([currentText]);
					return;
				}
				
				const previousText = texts[indexText - 1];
				const previousTextRight = previousText.right;
				const currentTextLeft = currentText.left ?? 0;
				const differenceLeft = Math.abs(currentTextLeft - previousTextRight);
				const baseSpacing = currentText.styles.fontSize * 0.75; // Base spacing is 75% of font size
				const endsWithPunctuation = /[.,!?;:]$/.test(previousText.text);
				const allowableDifference = endsWithPunctuation ? baseSpacing * 2 : baseSpacing;
				const isAdjacentText = differenceLeft <= allowableDifference;
			
				const verticalSpacing = Math.abs(currentText.top - previousText.top);
				const isSameLine = verticalSpacing <= heightLargest;
				if (isSameLine && isAdjacentText) {
					textLines.lines[textLines.lines.length - 1].push(currentText);
					return;
				}

				const isCloseToPrevLine = verticalSpacing < heightLargest;
				if (isCloseToPrevLine) {
					const firstTextLine = textLines.lines[textLines.lines.length - 1][0];
					const marginLeft = Math.abs(firstTextLine.left - currentText.left);
					const isSameBox = marginLeft < (baseSpacing * 2);
					if (isSameBox) {
						if (currentText.left > firstTextLine.left ) {
							const isMarginAlignCenter = (currentText.left - firstTextLine.left) > 10;
							// console.log(isMarginAlignCenter, 'isMarginAlignCenter');
							textLines.lines.push([currentText]);
							textLines.textAlign = isMarginAlignCenter ? 'center' : textLines.textAlign;
							return;
						} else if (previousText.left > currentText.left && isSameBox) {
							textLines.lines.push([currentText]);
							return;
						}
					}
				}
				
				textGroupByStyles.push(textLines);
				textLines = {
					lines: [],
					textAlign: 'left',
				};
				textLines.lines.push([currentText]);
			});

			if (textLines.lines.length > 0) {
				textGroupByStyles.push(textLines);
			}
			
			textGroupByStyles.forEach(textGroupByStyle => {
				const textFabric = _createTextLines(textGroupByStyle);
				textObjects.push(textFabric as unknown as FabricObject);
			});
		}
		return textObjects;
	}

	Done(callback: Function) {
		const pathObjects = this._addPaths();
		console.log('pathObjects', pathObjects.length);
		const textObjects = this._addTexts();
		console.log('textObjects', textObjects.length);
		const allObjects = [...pathObjects, ...textObjects] as FabricObject[];
	
		// Wait for all images to load and add them to allElements
		Promise.all(this.imagePromises).then((images: fabric.Image[]) => {
			images.forEach(img => {
				if (!img) {
					return;
				}

				let clipPath = null;
				if (img.clipPath) {
					const pathString = (img.clipPath as unknown as FabricObject).pathString as string;
					const shapeInfo = detectBasicShape(pathString);
					clipPath = {
						...img.clipPath.toObject(),
						shapeInfo: shapeInfo,
						type: shapeInfo.confidence > 0.8 ? 'shape' : 'path',
						pathString,
						svgContent: this.convertFabricPathToSvg(img.clipPath as fabric.Path),
					}
				}

				// Include cropX and cropY in the serialized object
				const imageObject = img.toObject() as FabricObject;
				allObjects.push({
					...imageObject,
					indexObject: (img as unknown as FabricObject).indexObject,
					clipPath,
					cropX: (img as any).cropX || 0,
					cropY: (img as any).cropY || 0,
					cropWidth: (img as any).cropWidth || 0,
					cropHeight: (img as any).cropHeight || 0,
				});
			});
			// Sort all elements by indexObject
			allObjects.sort((a, b) => a.indexObject - b.indexObject);
			callback({
				pageWidth: this.pageWidth,
				pageHeight: this.pageHeight,
				objects: allObjects,
				backgroundColor: this.bgColor,
			});
		});
	}

}