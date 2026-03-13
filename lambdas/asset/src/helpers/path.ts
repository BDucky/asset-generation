interface PathNode {
  vert: number;
  horiz: number;
}

interface InfoPath {
  preceding: PathNode;
  anchor: PathNode;
  leaving: PathNode;
}

interface InfoDocument {
  width: number;
  height: number;
}

interface PathPosition {
  relX: number;
  relY: number;
  x: number;
  y: number;
}

interface InfoParsePath {
  preceding: PathPosition,
  anchor: PathPosition,
  leaving: PathPosition
}

class Path {
  signed(n: number): number {
    let num = n;
    if (num > 0x8f) {
      num = num - 0xff - 1;
    }
    return num;
  };

  getPathPosition(pathNode: PathNode): {x: number, y: number} {
    const { vert, horiz } = pathNode;
    return {
      x: this.signed(horiz),
      y: this.signed(vert)
    };
  }
  
  parsePath(path: InfoPath, document: InfoDocument): InfoParsePath {
    const {
      preceding,
      anchor,
      leaving
    } = path;
    const  { width, height } =  document;
    const precedingPos = this.getPathPosition(preceding);
    const anchorPos = this.getPathPosition(anchor);
    const leavingPos = this.getPathPosition(leaving);
    // retain the original data in the PSD.
    return {
      preceding: {
        relX: precedingPos.x,
        relY: precedingPos.y,
        x: Math.round(width * precedingPos.x),
        y: Math.round(height * precedingPos.y)
      },
      anchor: {
        relX: anchorPos.x,
        relY: anchorPos.y,
        x: Math.round(width * anchorPos.x),
        y: Math.round(height * anchorPos.y)
      },
      leaving: {
        relX: leavingPos.x,
        relY: leavingPos.y,
        x: Math.round(width * leavingPos.x),
        y: Math.round(height * leavingPos.y)
      }
    };
  }
  
  convertPathsToPixel(node: any, document: InfoDocument): InfoParsePath[] {
    const vectorMask = node.get('vectorMask');
    if (!vectorMask) {
      return [];
    }
    vectorMask.parse();
    const data = vectorMask.export();
    let { paths } = data;
    paths = paths.filter((p: InfoPath) => p.preceding && p.anchor && p.leaving);
    return paths.map((path: InfoPath) => {
      const {
        preceding,
        anchor,
        leaving
      } = this.parsePath(path, document);
      return {
        preceding,
        anchor,
        leaving
      }
    });
  }
  
  toPath(node: any, document: InfoDocument): string {
    let head: InfoParsePath;
    const paths: InfoParsePath[] = this.convertPathsToPixel(node, document);
    const data: string[] = paths.map((path, index) => {
      const { preceding, anchor, leaving } = path;
      if (index < paths.length - 1) {
        if (index > 0) { // Intermediate node
          return `${preceding.x}, ${preceding.y} ${anchor.x}, ${anchor.y} ${leaving.x}, ${leaving.y}`;
        }
        head = path;
        return `M ${anchor.x}, ${anchor.y} C${leaving.x}, ${leaving.y}`;
      }
      return `${preceding.x}, ${preceding.y} ${anchor.x}, ${anchor.y} ${leaving.x}, ${leaving.y} ${head.preceding.x}, ${head.preceding.y} ${head.anchor.x}, ${head.anchor.y} Z`;
    });
    return data.join(' ');
  }
}

export default new Path();