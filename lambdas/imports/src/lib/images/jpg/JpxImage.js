class JpxImage {
  tiles = [];
  width = 0;
  height = 0;
  componentsCount = 0;
  bitsPerComponent = 8;
  failOnCorruptedImage = false;

  static getSubbands() {
    return {
      LL: 0,
      LH: 1,
      HL: 1,
      HH: 2
    };
  }

  static calculateComponentDimensions(component, siz) {
    component.x0 = Math.ceil(siz.XOsiz / component.XRsiz);
    component.x1 = Math.ceil(siz.Xsiz / component.XRsiz);
    component.y0 = Math.ceil(siz.YOsiz / component.YRsiz);
    component.y1 = Math.ceil(siz.Ysiz / component.YRsiz);
    component.width = component.x1 - component.x0;
    component.height = component.y1 - component.y0;
  }

  static createTiles(siz, components) {
    const tiles = [];
    const numXtiles = Math.ceil((siz.Xsiz - siz.XTOsiz) / siz.XTsiz);
    const numYtiles = Math.ceil((siz.Ysiz - siz.YTOsiz) / siz.YTsiz);

    for (let y = 0; y < numYtiles; y++) {
      for (let x = 0; x < numXtiles; x++) {
        const tile = {};
        tile.tx0 = Math.max(siz.XTOsiz + x * siz.XTsiz, siz.XOsiz);
        tile.ty0 = Math.max(siz.YTOsiz + y * siz.YTsiz, siz.YOsiz);
        tile.tx1 = Math.min(siz.XTOsiz + (x + 1) * siz.XTsiz, siz.Xsiz);
        tile.ty1 = Math.min(siz.YTOsiz + (y + 1) * siz.YTsiz, siz.Ysiz);
        tile.width = tile.tx1 - tile.tx0;
        tile.height = tile.ty1 - tile.ty0;
        tile.components = [];
        tiles.push(tile);
      }
    }

    siz.tiles = tiles;

    for (let c = 0; c < siz.Csiz; c++) {
      const component = components[c];
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i];
        const tileComponent = {};
        tileComponent.tcx0 = Math.ceil(tile.tx0 / component.XRsiz);
        tileComponent.tcy0 = Math.ceil(tile.ty0 / component.YRsiz);
        tileComponent.tcx1 = Math.ceil(tile.tx1 / component.XRsiz);
        tileComponent.tcy1 = Math.ceil(tile.ty1 / component.YRsiz);
        tileComponent.width = tileComponent.tcx1 - tileComponent.tcx0;
        tileComponent.height = tileComponent.tcy1 - tileComponent.tcy0;
        tile.components[c] = tileComponent;
      }
    }
  }

  static getPrecinctParameters(level, codingStyleParameters, resolution) {
    const precinctParameters = {};
    if (codingStyleParameters.entropyCoderWithCustomPrecincts) {
      precinctParameters.PPx = codingStyleParameters.precinctsSizes[resolution].PPx;
      precinctParameters.PPy = codingStyleParameters.precinctsSizes[resolution].PPy;
    } else {
      precinctParameters.PPx = 15;
      precinctParameters.PPy = 15;
    }

    precinctParameters.xcb_ = resolution > 0 ? 
      Math.min(codingStyleParameters.xcb, precinctParameters.PPx - 1) : 
      Math.min(codingStyleParameters.xcb, precinctParameters.PPx);
    precinctParameters.ycb_ = resolution > 0 ? 
      Math.min(codingStyleParameters.ycb, precinctParameters.PPy - 1) : 
      Math.min(codingStyleParameters.ycb, precinctParameters.PPy);

    return precinctParameters;
  }

  static buildPrecincts(resolution, subband, precinctParameters) {
    const precinctWidth = 1 << precinctParameters.PPx;
    const precinctHeight = 1 << precinctParameters.PPy;
    const isZeroRes = resolution.resLevel === 0;
    const precinctWidthInSubband = 1 << (precinctParameters.PPx + (isZeroRes ? 0 : -1));
    const precinctHeightInSubband = 1 << (precinctParameters.PPy + (isZeroRes ? 0 : -1));

    const numprecinctswide = subband.trx1 > subband.trx0 ? 
      Math.ceil(subband.trx1 / precinctWidth) - Math.floor(subband.trx0 / precinctWidth) : 0;
    const numprecinctshigh = subband.try1 > subband.try0 ? 
      Math.ceil(subband.try1 / precinctHeight) - Math.floor(subband.try0 / precinctHeight) : 0;
    const numprecincts = numprecinctswide * numprecinctshigh;

    subband.precinctParameters = {
      precinctWidth,
      precinctHeight,
      numprecinctswide,
      numprecinctshigh,
      numprecincts,
      precinctWidthInSubband,
      precinctHeightInSubband
    };
  }

  static buildCodeblocks(subband, resolution, codeblockParameters) {
    const xcb_ = codeblockParameters.xcb_;
    const ycb_ = codeblockParameters.ycb_;
    const codeblockWidth = 1 << xcb_;
    const codeblockHeight = 1 << ycb_;
    const cbx0 = subband.tbx0 >> xcb_;
    const cby0 = subband.tby0 >> ycb_;
    const cbx1 = (subband.tbx1 + codeblockWidth - 1) >> xcb_;
    const cby1 = (subband.tby1 + codeblockHeight - 1) >> ycb_;
    const precinctParameters = resolution.precinctParameters;
    const codeblocks = [];
    const precincts = [];

    for (let cby = cby0; cby < cby1; cby++) {
      for (let cbx = cbx0; cbx < cbx1; cbx++) {
        const codeblock = {
          cbx,
          cby,
          tbx0: codeblockWidth * cbx,
          tby0: codeblockHeight * cby,
          tbx1: codeblockWidth * (cbx + 1),
          tby1: codeblockHeight * (cby + 1)
        };

        codeblock.tbx0_ = Math.max(subband.tbx0, codeblock.tbx0);
        codeblock.tby0_ = Math.max(subband.tby0, codeblock.tby0);
        codeblock.tbx1_ = Math.min(subband.tbx1, codeblock.tbx1);
        codeblock.tby1_ = Math.min(subband.tby1, codeblock.tby1);

        const precinctNumber = Math.floor((codeblock.tbx0_ - subband.tbx0) / precinctParameters.precinctWidthInSubband) +
          Math.floor((codeblock.tby0_ - subband.tby0) / precinctParameters.precinctHeightInSubband) * precinctParameters.numprecinctswide;

        codeblock.precinctNumber = precinctNumber;
        codeblock.subbandType = subband.type;
        codeblock.Lblock = 3;

        if (codeblock.tbx1_ <= codeblock.tbx0_ || codeblock.tby1_ <= codeblock.tby0_) {
          continue;
        }

        codeblocks.push(codeblock);

        let precinct = precincts[precinctNumber];
        if (precinct === undefined) {
          precinct = precincts[precinctNumber] = {
            cbxMin: cbx,
            cbyMin: cby,
            cbxMax: cbx,
            cbyMax: cby
          };
        } else {
          if (cbx < precinct.cbxMin) {
            precinct.cbxMin = cbx;
          } else if (cbx > precinct.cbxMax) {
            precinct.cbxMax = cbx;
          }
          if (cby < precinct.cbyMin) {
            precinct.cbyMin = cby;
          } else if (cby > precinct.cbyMax) {
            precinct.cbyMax = cby;
          }
        }
        codeblock.precinct = precinct;
      }
    }

    subband.codeblockParameters = {
      codeblockWidth: xcb_,
      codeblockHeight: ycb_,
      numcodeblockwide: cbx1 - cbx0 + 1,
      numcodeblockhigh: cby1 - cby0 + 1
    };
    subband.codeblocks = codeblocks;
    subband.precincts = precincts;
  }

  static getPrecinctCodeblocks(subband, precinctNumber, layerNumber) {
    const codeblocks = [];
    const subbands = subband.resolution.subbands;
    for (let i = 0; i < subbands.length; i++) {
      const codeblocksInSubband = subbands[i].codeblocks;
      for (let j = 0; j < codeblocksInSubband.length; j++) {
        const codeblock = codeblocksInSubband[j];
        if (codeblock.precinctNumber === precinctNumber) {
          codeblocks.push(codeblock);
        }
      }
    }
    return {
      layerNumber,
      codeblocks
    };
  }

  parseImageData(data) {
    if (data[0] === 0xFF && data[1] === 0x4F) {
      this.parseCodestream(data, 0, data.length);
    } else {
      let position = 0;
      const length = data.length;
      while (position < length) {
        let size = 8;
        let headerSize = (data[position] << 8) | data[position + 1];
        const headerType = (data[position + 4] << 24) | (data[position + 5] << 16) | (data[position + 6] << 8) | data[position + 7];
        position += size;
        if (headerSize === 1) {
          size = 16;
          headerSize = (data[position] * 4294967296) + ((data[position + 1] << 24) |
            (data[position + 2] << 16) | (data[position + 3] << 8) | data[position + 4]);
          position += 8;
        }

        if (headerSize === 0) {
          headerSize = length - position + size;
        }

        if (headerSize < size) {
          throw new Error('Invalid box field size');
        }

        const dataSize = headerSize - size;
        let skip = true;

        switch (headerType) {
          case 0x6A502020: // 'jP  '
            skip = false;
            break;
          case 0x636F6C72: // 'colr'
            const method = data[position];
            if (method === 1) {
              const colorspace = data[position + 3];
              switch (colorspace) {
                case 16:
                case 17:
                case 18:
                  break;
                default:
                  throw new Error('Unknown colorspace ' + colorspace);
              }
            } else if (method === 2) {
              throw new Error('ICC profile not supported');
            }
            break;
          case 0x6A703263: // 'jp2c'
            this.parseCodestream(data, position, position + dataSize);
            break;
          case 0x6A703268: // 'jp2h'
            if (((data[position] << 24) | (data[position + 1] << 16) |
              (data[position + 2] << 8) | data[position + 3]) !== 0x0D0A870A) {
              throw new Error('Invalid JP2 signature');
            }
            break;
          case 0x66747970: // 'ftyp'
          case 0x72657320: // 'res '
          case 0x6A703269: // 'jp2i'
          case 0x6E6C7363: // 'nlsc'
            break;
          default:
            const headerName = String.fromCharCode(
              (headerType >> 24) & 0xFF,
              (headerType >> 16) & 0xFF,
              (headerType >> 8) & 0xFF,
              headerType & 0xFF
            );
            console.warn('Unsupported header type ' + headerType + ' (' + headerName + ')');
        }

        if (skip) {
          position += dataSize;
        }
      }
    }
  }

  parseImageProperties(stream) {
    let marker;
    while ((marker = stream.getByte()) >= 0) {
      if (marker === 0xFF) {
        marker = stream.getByte();
        if (marker === 0x51) { // SIZ
          stream.skip(4);
          const Xsiz = stream.getInt32() >>> 0;
          const Ysiz = stream.getInt32() >>> 0;
          const XOsiz = stream.getInt32() >>> 0;
          const YOsiz = stream.getInt32() >>> 0;
          stream.skip(16);
          const Csiz = stream.getUint16();

          this.width = Xsiz - XOsiz;
          this.height = Ysiz - YOsiz;
          this.componentsCount = Csiz;
          this.bitsPerComponent = 8;
          return;
        }
      }
    }
    throw new Error('JPX Error: No size marker found in JPX stream');
  }

  parseCodestream(data, start, end) {
    const context = {};
    let position = start;
    let recover = false;

    try {
      while (position + 1 < end) {
        const code = (data[position] << 8) | data[position + 1];
        position += 2;

        let length, header;
        let i;

        switch (code) {
          case 0xFF4F: // SOC - Start of codestream
            context.mainHeader = true;
            break;
          case 0xFFD9: // EOC - End of codestream
            break;
          case 0xFF51: // SIZ - Image and tile size
            length = (data[position] << 8) | data[position + 1];
            header = {};
            header.Xsiz = (data[position + 4] << 24) | (data[position + 5] << 16) |
              (data[position + 6] << 8) | data[position + 7];
            header.Ysiz = (data[position + 8] << 24) | (data[position + 9] << 16) |
              (data[position + 10] << 8) | data[position + 11];
            header.XOsiz = (data[position + 12] << 24) | (data[position + 13] << 16) |
              (data[position + 14] << 8) | data[position + 15];
            header.YOsiz = (data[position + 16] << 24) | (data[position + 17] << 16) |
              (data[position + 18] << 8) | data[position + 19];
            header.XTsiz = (data[position + 20] << 24) | (data[position + 21] << 16) |
              (data[position + 22] << 8) | data[position + 23];
            header.YTsiz = (data[position + 24] << 24) | (data[position + 25] << 16) |
              (data[position + 26] << 8) | data[position + 27];
            header.XTOsiz = (data[position + 28] << 24) | (data[position + 29] << 16) |
              (data[position + 30] << 8) | data[position + 31];
            header.YTOsiz = (data[position + 32] << 24) | (data[position + 33] << 16) |
              (data[position + 34] << 8) | data[position + 35];
            const Csiz = (data[position + 36] << 8) | data[position + 37];
            header.Csiz = Csiz;

            const components = [];
            let offset = position + 38;
            for (i = 0; i < Csiz; i++) {
              const component = {
                precision: (data[offset] & 0x7F) + 1,
                isSigned: !!(data[offset] & 0x80),
                XRsiz: data[offset + 1],
                YRsiz: data[offset + 1]
              };
              JpxImage.calculateComponentDimensions(component, header);
              components.push(component);
            }
            context.SIZ = header;
            context.components = components;
            JpxImage.createTiles(header, components);
            header.QCC = [];
            header.COC = [];
            break;
          case 0xFF5C: // QCD - Quantization default
            length = (data[position] << 8) | data[position + 1];
            header = {};
            switch (data[position + 2] & 0x1F) {
              case 0:
                header.noQuantization = 8;
                header.scalarExpounded = true;
                break;
              case 1:
                header.noQuantization = 16;
                header.scalarExpounded = false;
                break;
              case 2:
                header.noQuantization = 16;
                header.scalarExpounded = true;
                break;
              default:
                throw new Error("Invalid SQcd value " + data[position + 2]);
            }
            header.guardBits = data[position + 2] >> 5;
            header.SPqcds = [];
            let qcdOffset = position + 3;
            while (qcdOffset < position + length) {
              const qcd = {};
              if (header.noQuantization === 8) {
                qcd.epsilon = data[qcdOffset] >> 3;
                qcd.mu = 0;
                qcdOffset++;
              } else {
                qcd.epsilon = data[qcdOffset] >> 3;
                qcd.mu = ((data[qcdOffset] & 0x07) << 8) | data[qcdOffset + 1];
                qcdOffset += 2;
              }
              header.SPqcds.push(qcd);
            }
            if (context.mainHeader) {
              context.QCD = header;
            } else {
              context.currentTile.QCD = header;
              context.currentTile.QCC = [];
            }
            break;
          case 0xFF5D: // QCC - Quantization component
            length = (data[position] << 8) | data[position + 1];
            header = {};
            const compNo = context.SIZ.Csiz < 257 ? data[position + 2] : 
              ((data[position + 2] << 8) | data[position + 3]);
            switch (data[position + 4] & 0x1F) {
              case 0:
                header.noQuantization = 8;
                header.scalarExpounded = true;
                break;
              case 1:
                header.noQuantization = 16;
                header.scalarExpounded = false;
                break;
              case 2:
                header.noQuantization = 16;
                header.scalarExpounded = true;
                break;
              default:
                throw new Error("Invalid SQcd value " + data[position + 4]);
            }
            header.guardBits = data[position + 4] >> 5;
            header.SPqcds = [];
            let qccOffset = position + 5;
            while (qccOffset < position + length) {
              const qcd = {};
              if (header.noQuantization === 8) {
                qcd.epsilon = data[qccOffset] >> 3;
                qcd.mu = 0;
                qccOffset++;
              } else {
                qcd.epsilon = data[qccOffset] >> 3;
                qcd.mu = ((data[qccOffset] & 0x07) << 8) | data[qccOffset + 1];
                qccOffset += 2;
              }
              header.SPqcds.push(qcd);
            }
            if (context.mainHeader) {
              context.QCC[compNo] = header;
            } else {
              context.currentTile.QCC[compNo] = header;
            }
            break;
          case 0xFF52: // COD - Coding style default
            length = (data[position] << 8) | data[position + 1];
            header = {};
            header.entropyCoderWithCustomPrecincts = !!(1 & data[position + 2]);
            header.sopMarkerUsed = !!(2 & data[position + 2]);
            header.ephMarkerUsed = !!(4 & data[position + 2]);
            header.progressionOrder = data[position + 3];
            header.layersCount = (data[position + 4] << 8) | data[position + 5];
            header.multipleComponentTransform = data[position + 6];
            header.decompositionLevelsCount = data[position + 7];
            header.xcb = 2 + (15 & data[position + 8]);
            header.ycb = 2 + (15 & data[position + 9]);
            header.selectiveArithmeticCodingBypass = !!(1 & data[position + 10]);
            header.resetContextProbabilities = !!(2 & data[position + 10]);
            header.terminationOnEachCodingPass = !!(4 & data[position + 10]);
            header.verticalyStripe = !!(8 & data[position + 10]);
            header.predictableTermination = !!(16 & data[position + 10]);
            header.segmentationSymbolUsed = !!(32 & data[position + 10]);
            header.reversibleTransformation = data[position + 11];
            
            if (header.entropyCoderWithCustomPrecincts) {
              header.precinctsSizes = [];
              offset = position + 12;
              while (offset < position + length) {
                header.precinctsSizes.push({
                  PPx: 15 & data[offset],
                  PPy: data[offset] >> 4
                });
                offset++;
              }
            }
            if (context.mainHeader) {
              context.COD = header;
            } else {
              context.currentTile.COD = header;
              context.currentTile.COC = [];
            }
            break;
          case 0xFF90: // SOT - Start of tile
            length = (data[position] << 8) | data[position + 1];
            header = {};
            header.index = (data[position + 2] << 8) | data[position + 3];
            header.length = (data[position + 4] << 24) | (data[position + 5] << 16) |
              (data[position + 6] << 8) | data[position + 7];
            header.dataEnd = header.length + position - 2;
            header.partIndex = data[position + 8];
            header.partsCount = data[position + 9];
            context.mainHeader = false;
            if (header.partIndex === 0) {
              header.COD = context.COD;
              header.COC = context.COC.slice(0);
              header.QCD = context.QCD;
              header.QCC = context.QCC.slice(0);
            }
            context.currentTile = header;
            break;
          case 0xFF93: // SOD - Start of data
            length = (data[position] << 8) | data[position + 1];
            header = context.currentTile;
            if (header.partIndex === 0) {
              this.parseTile(context, header.index);
            }
            this.parseTileData(context, data, position, header.dataEnd - position);
            break;
          case 0xFF53: // COC - Coding style component
          case 0xFF55: // TLM - Tile-part lengths
          case 0xFF57: // PLM - Packet length, main header
          case 0xFF58: // PLT - Packet length, tile-part header
          case 0xFF64: // POC - Progression order change
            length = (data[position] << 8) | data[position + 1];
            break;
          default:
            throw new Error("Unknown codestream code: " + code.toString(16));
        }
        position += length;
      }
    } catch (e) {
      if (!recover && this.failOnCorruptedImage) {
        throw new Error('JPX Error: ' + e.message);
      }
      console.warn('JPX: Trying to recover from: ' + e.message);
    }

    this.tiles = this.parseTiles(context);
    this.width = context.SIZ.Xsiz - context.SIZ.XOsiz;
    this.height = context.SIZ.Ysiz - context.SIZ.YOsiz;
    this.componentsCount = context.SIZ.Csiz;
  }

  parseTiles(context) {
    const siz = context.SIZ;
    const numComponents = siz.Csiz;
    const tiles = [];
    let i, j;

    for (i = 0; i < context.tiles.length; i++) {
      const tile = context.tiles[i];
      const components = [];

      for (j = 0; j < numComponents; j++) {
        components[j] = this.parseTileComponent(context, tile, j);
      }

      const tileComponent = components[0];
      const result = new Uint8Array(tileComponent.items.length * numComponents);
      const tileData = {
        left: tileComponent.left,
        top: tileComponent.top,
        width: tileComponent.width,
        height: tileComponent.height,
        items: result
      };

      if (tile.codingStyleDefaultParameters.multipleComponentTransform) {
        const bitsPerSample = components[0].precision;
        const max = (1 << bitsPerSample) - 1;
        const half = 1 << (bitsPerSample - 1);
        let offset = 128 << (bitsPerSample - 8);
        const delta = -half;

        const component0 = components[0].items;
        const component1 = components[1].items;
        const component2 = components[2].items;
        const component3 = components[3] ? components[3].items : null;

        const bitsToRemove = components[0].precision - 8;
        const transform = components[0].codingStyleParameters.reversibleTransformation;

        const length = component0.length;
        const alpha = numComponents - 3;

        if (transform) {
          for (j = 0; j < length; j++) {
            const y = component0[j] + offset;
            const cb = component1[j];
            const cr = component2[j];
            const t = y - ((cr + cb) >> 2);
            const r = t + cr;
            const g = t + cb;
            const b = t - ((cr + cb) >> 1);

            result[offset++] = r <= 0 ? 0 : r >= max ? 255 : r >> bitsToRemove;
            result[offset++] = g <= 0 ? 0 : g >= max ? 255 : g >> bitsToRemove;
            result[offset++] = b <= 0 ? 0 : b >= max ? 255 : b >> bitsToRemove;
          }
        } else {
          for (j = 0; j < length; j++) {
            const y = component0[j] + offset;
            const cb = component1[j];
            const cr = component2[j];
            const r = y + 1.402 * cr;
            const g = y - 0.34413 * cb - 0.71414 * cr;
            const b = y + 1.772 * cb;

            result[offset++] = r <= 0 ? 0 : r >= max ? 255 : r >> bitsToRemove;
            result[offset++] = g <= 0 ? 0 : g >= max ? 255 : g >> bitsToRemove;
            result[offset++] = b <= 0 ? 0 : b >= max ? 255 : b >> bitsToRemove;
          }
        }

        if (alpha) {
          for (j = 0, offset = 3; j < length; j++, offset += 4) {
            const a = component3[j];
            result[offset] = a <= delta ? 0 : a >= half ? 255 : (a + offset) >> bitsToRemove;
          }
        }
      } else {
        for (j = 0; j < numComponents; j++) {
          const component = components[j].items;
          const bitsToRemove = components[j].precision - 8;
          let offset = 0.5 + (128 << bitsToRemove);
          const max = 127.5 * (1 << bitsToRemove);
          const min = -max;

          offset = j;
          for (i = 0; i < component.length; i++) {
            const value = component[i];
            result[offset] = value <= min ? 0 : value >= max ? 255 : (value + offset) >> bitsToRemove;
            offset += numComponents;
          }
        }
      }
      tiles.push(tileData);
    }
    return tiles;
  }
}

export { JpxImage };