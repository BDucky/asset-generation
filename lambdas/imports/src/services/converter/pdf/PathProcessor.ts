import { fabric } from 'fabric';
import { ObjectPdf, PathGroup, BoundingBox } from './types';
import { GeometryUtils } from './GeometryUtils';
import { ColorUtils } from './ColorUtils';
import { detectBasicShape } from '@imports/services/shapesService';

export class PathProcessor {
  private static readonly MAX_PATHS = 500;
  private static readonly MAX_DISTANCE = 5;
  private static readonly MERGE_DISTANCE = 10;

  /**
   * Convert path array to SVG path string
   */
  static convertPathToString(path: any, ctm?: number[]): string {
    const isCirclePath = GeometryUtils.isCirclePath(path);

    let crds = path.crds;
    if (isCirclePath) {
      const adjustedCrds = [];
      for (let i = 0; i < crds.length; i += 2) {
        adjustedCrds.push(crds[i]);
        adjustedCrds.push(crds[i + 1]);
      }
      crds = adjustedCrds;
    }

    // Apply transformation matrix if provided
    const transformedCrds = ctm ? GeometryUtils.transformCoordinates(crds, ctm) : crds;

    let pathString = '';
    let crdIndex = 0;

    for (let j = 0; j < path.cmds.length; j++) {
      const cmd = path.cmds[j];
      if (cmd === 'M') {
        pathString += `M${GeometryUtils.parseFloat(transformedCrds[crdIndex])},${GeometryUtils.parseFloat(transformedCrds[crdIndex + 1])} `;
        crdIndex += 2;
      } else if (cmd === 'L') {
        pathString += `L${GeometryUtils.parseFloat(transformedCrds[crdIndex])},${GeometryUtils.parseFloat(transformedCrds[crdIndex + 1])} `;
        crdIndex += 2;
      } else if (cmd === 'C') {
        pathString += `C${GeometryUtils.parseFloat(transformedCrds[crdIndex])},${GeometryUtils.parseFloat(transformedCrds[crdIndex + 1])} `;
        pathString += `${GeometryUtils.parseFloat(transformedCrds[crdIndex + 2])},${GeometryUtils.parseFloat(transformedCrds[crdIndex + 3])} `;
        pathString += `${GeometryUtils.parseFloat(transformedCrds[crdIndex + 4])},${GeometryUtils.parseFloat(transformedCrds[crdIndex + 5])} `;
        crdIndex += 6;
      } else if (cmd === 'Z') {
        pathString += 'Z ';
      }
    }

    return pathString.trim();
  }

  /**
   * Create a fabric.Path from PDF path object
   */
  static createFabricPath(
    objectPdf: ObjectPdf,
    pathString: string,
    options: {
      fill?: string | fabric.Gradient;
      stroke?: string;
      strokeWidth?: number;
      strokeDashArray?: number[];
    } = {}
  ): fabric.Path {
    const path = new fabric.Path(pathString);

    // Apply basic properties
    path.set({
      fill: options.fill || ColorUtils.getFillColor(objectPdf),
      stroke: options.stroke,
      strokeWidth: options.strokeWidth || 0,
      strokeDashArray: options.strokeDashArray,
      strokeLineCap: objectPdf.lcap === 0 ? 'butt' : objectPdf.lcap === 1 ? 'round' : 'square',
      strokeLineJoin: objectPdf.ljoin === 0 ? 'miter' : objectPdf.ljoin === 1 ? 'round' : 'bevel',
      strokeMiterLimit: objectPdf.mlimit,
    });

    // Apply transformation matrix
    const angle = GeometryUtils.getAngleFromMatrix(objectPdf.ctm);
    if (angle !== 0) {
      path.angle = angle;
    }

    return path;
  }

  /**
   * Group paths that are connected or very close
   */
  static groupPaths(paths: fabric.Path[]): fabric.Path[][] {
    const components: fabric.Path[][] = [];

    if (paths.length === 0) {
      return components;
    }

    if (paths.length >= this.MAX_PATHS) {
      // Too many paths, return individual paths
      return paths.map(p => [p]);
    }

    // Build adjacency list for path connections
    const adjacencyList = new Map<number, Set<number>>();
    const boxes: BoundingBox[] = [];

    // Calculate bounding boxes
    for (let i = 0; i < paths.length; i++) {
      const path = paths[i];
      const coords = this.extractPathCoordinates(path);
      boxes.push(GeometryUtils.calculateBoundingRectangle(coords));
      adjacencyList.set(i, new Set());
    }

    // Find connected paths
    for (let i = 0; i < paths.length; i++) {
      const box1 = boxes[i];
      for (let j = i + 1; j < paths.length; j++) {
        const box2 = boxes[j];
        const distance = GeometryUtils.calculateBoxDistance(box1, box2);

        if (distance <= this.MAX_DISTANCE) {
          const verticalAlignment = GeometryUtils.areVerticallyAligned(box1, box2);
          const horizontalAlignment = GeometryUtils.areHorizontallyAligned(box1, box2);

          if (verticalAlignment || horizontalAlignment) {
            const listI = adjacencyList.get(i);
            const listJ = adjacencyList.get(j);
            if (listI && listJ) {
              listI.add(j);
              listJ.add(i);
            }
          }
        }
      }
    }

    // Find connected components using DFS
    const visited = new Set<number>();

    const dfs = (index: number, component: fabric.Path[]) => {
      visited.add(index);
      component.push(paths[index]);
      const neighbors = adjacencyList.get(index);
      if (neighbors) {
        for (const neighbor of neighbors) {
          if (!visited.has(neighbor)) {
            dfs(neighbor, component);
          }
        }
      }
    };

    for (let i = 0; i < paths.length; i++) {
      if (!visited.has(i)) {
        const component: fabric.Path[] = [];
        dfs(i, component);
        components.push(component);
      }
    }

    return this.refineGroups(components, boxes);
  }

  /**
   * Refine path groups by merging very close isolated paths
   */
  private static refineGroups(components: fabric.Path[][], boxes: BoundingBox[]): fabric.Path[][] {
    const allGroupedPaths: fabric.Path[][] = [];

    for (const component of components) {
      if (component.length === 1) {
        // Handle isolated paths
        allGroupedPaths.push(component);
      } else {
        // Group connected components
        const subGroups: fabric.Path[][] = [];
        const used = new Set<number>();

        for (let i = 0; i < component.length; i++) {
          if (!used.has(i)) {
            const group = [component[i]];
            used.add(i);

            for (let j = i + 1; j < component.length; j++) {
              if (!used.has(j)) {
                const pathIndex1 = component[i] as any;
                const pathIndex2 = component[j] as any;
                const box1 = boxes[pathIndex1];
                const box2 = boxes[pathIndex2];

                if (GeometryUtils.calculateBoxDistance(box1, box2) <= this.MAX_DISTANCE) {
                  group.push(component[j]);
                  used.add(j);
                }
              }
            }

            subGroups.push(group);
          }
        }

        allGroupedPaths.push(...subGroups);
      }
    }

    return allGroupedPaths;
  }

  /**
   * Merge connected path groups
   */
  static mergeConnectedGroups(pathGroups: PathGroup): PathGroup {
    const mergedGroups: PathGroup = {};
    const groups = Object.values(pathGroups);
    const groupKeys = Object.keys(pathGroups);
    const usedIndices = new Set<number>();

    for (let i = 0; i < groups.length; i++) {
      if (usedIndices.has(i)) continue;

      const currentGroup = groups[i];
      let merged = false;

      if (currentGroup.length <= 2) {
        // Try to merge small groups with larger ones
        let minDistance = this.MERGE_DISTANCE;
        let closestGroupIndex = -1;

        for (let j = 0; j < groups.length; j++) {
          if (i === j || usedIndices.has(j)) continue;
          if (groups[j].length < 3) continue;

          for (const path1 of currentGroup) {
            const box1 = this.getPathBoundingBox(path1);
            for (const path2 of groups[j]) {
              const box2 = this.getPathBoundingBox(path2);
              const distance = GeometryUtils.calculateBoxDistance(box1, box2);
              if (distance < minDistance) {
                minDistance = distance;
                closestGroupIndex = j;
              }
            }
          }
        }

        if (closestGroupIndex !== -1 && minDistance <= this.MERGE_DISTANCE) {
          usedIndices.add(i);
          if (!mergedGroups[groupKeys[closestGroupIndex]]) {
            mergedGroups[groupKeys[closestGroupIndex]] = [...groups[closestGroupIndex]];
          }
          mergedGroups[groupKeys[closestGroupIndex]].push(...currentGroup);
          merged = true;
        }
      }

      if (!merged && !usedIndices.has(i)) {
        mergedGroups[groupKeys[i]] = currentGroup;
      }
    }

    return mergedGroups;
  }

  /**
   * Extract coordinates from a fabric.Path
   */
  private static extractPathCoordinates(path: fabric.Path): number[] {
    const coords: number[] = [];
    const pathData = (path as any).path;

    if (pathData && Array.isArray(pathData)) {
      for (const segment of pathData) {
        if (Array.isArray(segment)) {
          for (let i = 1; i < segment.length; i += 2) {
            if (typeof segment[i] === 'number' && typeof segment[i + 1] === 'number') {
              coords.push(segment[i], segment[i + 1]);
            }
          }
        }
      }
    }

    return coords;
  }

  /**
   * Get bounding box for a fabric.Path
   */
  private static getPathBoundingBox(path: fabric.Path): BoundingBox {
    const coords = this.extractPathCoordinates(path);
    return GeometryUtils.calculateBoundingRectangle(coords);
  }

  /**
   * Convert fabric.Path to SVG string
   */
  static convertFabricPathToSvg(path: fabric.Path): string {
    const pathData = (path as any).path;
    let svgPath = '';

    if (pathData && Array.isArray(pathData)) {
      for (const segment of pathData) {
        if (Array.isArray(segment) && segment.length > 0) {
          svgPath += segment.join(' ') + ' ';
        }
      }
    }

    const fill = path.fill || 'none';
    const stroke = path.stroke || 'none';
    const strokeWidth = path.strokeWidth || 1;

    return `<path d="${svgPath.trim()}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeWidth}"/>`;
  }

  /**
   * Detect if path is a basic shape
   */
  static detectShape(pathString: string): { isShape: boolean; shapeInfo?: any } {
    const shapeInfo = detectBasicShape(pathString);

    if (shapeInfo.confidence > 0.8) {
      return { isShape: true, shapeInfo };
    }

    return { isShape: false };
  }
}