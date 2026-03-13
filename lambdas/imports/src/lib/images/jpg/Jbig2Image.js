// class Jbig2Image {
//   constructor() {
//     this.failOnCorruptedImage = false;
//   }

//   getContexts(contextName) {
//     return contextName in this ? this[contextName] : this[contextName] = new Int8Array(65536);
//   }

//   readInt32(data, start) {
//     return (data[start] << 24) | (data[start + 1] << 16) |
//       (data[start + 2] << 8) | data[start + 3];
//   }

//   readUint16(data, start) {
//     return (data[start] << 8) | data[start + 1];
//   }

//   readInt8(data, start) {
//     return (data[start] << 24) >> 24;
//   }

//   readUint8(data, start) {
//     return data[start];
//   }

//   readBit(contexts, contextId) {
//     const context = contexts[contextId];
//     const bit = this.decoder.readBit(context);
//     return contextId < 256 ? (contextId << 1) | bit : 
//       ((contextId << 1) | bit) & 0x1FF | 0x100;
//   }

//   readInteger(contextName, decoder) {
//     const contexts = this.getContexts(contextName);
//     let contextId = 1;
    
//     function readBits(bits) {
//       let value = 0;
//       for (let i = 0; i < bits; i++) {
//         const bit = this.readBit(contexts, contextId);
//         contextId = contextId < 256 ? (contextId << 1) | bit : 
//           ((contextId << 1) | bit) & 0x1FF | 0x100;
//         value = (value << 1) | bit;
//       }
//       return value >>> 0;
//     }

//     const sign = readBits.call(this, 1);
//     let value;
//     if (readBits.call(this, 1)) {
//       if (readBits.call(this, 1)) {
//         if (readBits.call(this, 1)) {
//           if (readBits.call(this, 1)) {
//             value = readBits.call(this, 32) + 4436;
//           } else {
//             value = readBits.call(this, 12) + 340;
//           }
//         } else {
//           value = readBits.call(this, 8) + 84;
//         }
//       } else {
//         value = readBits.call(this, 6) + 20;
//       }
//     } else {
//       value = readBits.call(this, 2);
//     }

//     return sign === 0 ? value : (value > 0 ? -value : null);
//   }

//   readIAID(contexts, decoder, bits) {
//     const contexts = this.getContexts("IAID");
//     let contextId = 1;
//     for (let i = 0; i < bits; i++) {
//       contextId = (contextId << 1) | decoder.readBit(contexts, contextId);
//     }
//     return bits < 31 ? contextId & ((1 << bits) - 1) : contextId & 0x7FFFFFFF;
//   }

//   buildBitmap(width, height, template, prediction, skip, at, decoder) {
//     if (template && this.failOnCorruptedImage) {
//       throw new Error("JBIG2 error: MMR encoding is not supported");
//     }

//     if (template === 0 && !skip && !prediction && 
//         at.length === 4 && at[0].x === 3 && at[0].y === -1 &&
//         at[1].x === -3 && at[1].y === -1 && at[2].x === 2 && at[2].y === -2 &&
//         at[3].x === -2 && at[3].y === -2) {
//       return this.buildBitmapFast(width, height, decoder);
//     }

//     const usesSkip = !!skip;
//     const templateData = this.templates[template].concat(at);
//     templateData.sort((a, b) => a.y - b.y || a.x - b.x);

//     let xMin = 0, xMax = 0, yMin = 0;
//     const templatePoints = templateData.length;
//     const templateX = new Int8Array(templatePoints);
//     const templateY = new Int8Array(templatePoints);
//     const templateMask = [];
//     let templateMaskLength = 0;

//     for (let i = 0; i < templatePoints; i++) {
//       templateX[i] = templateData[i].x;
//       templateY[i] = templateData[i].y;
//       xMin = Math.min(xMin, templateData[i].x);
//       xMax = Math.max(xMax, templateData[i].x);
//       yMin = Math.min(yMin, templateData[i].y);

//       if (i < templatePoints - 1 && 
//           templateData[i].y === templateData[i + 1].y && 
//           templateData[i].x === templateData[i + 1].x - 1) {
//         templateMaskLength |= 1 << (templatePoints - 1 - i);
//       } else {
//         templateMask.push(i);
//       }
//     }

//     const templateMaskSize = templateMask.length;
//     const templateMaskX = new Int8Array(templateMaskSize);
//     const templateMaskY = new Int8Array(templateMaskSize);
//     const templateMaskBit = new Uint16Array(templateMaskSize);

//     for (let i = 0; i < templateMaskSize; i++) {
//       const point = templateMask[i];
//       templateMaskX[i] = templateData[point].x;
//       templateMaskY[i] = templateData[point].y;
//       templateMaskBit[i] = 1 << (templatePoints - 1 - point);
//     }

//     const bitmap = [];
//     const contexts = decoder.contextCache.getContexts("GB");
//     const baseContextId = this.contexts[template];
//     const decoder = decoder.decoder;

//     let line1 = null, line2 = null, line3 = null;
//     let currentContextId = 0;
//     let lastLine = null;

//     for (let y = 0; y < height; y++) {
//       if (prediction) {
//         const switchLine = decoder.readBit(contexts, baseContextId);
//         if (switchLine) {
//           bitmap.push(lastLine);
//           continue;
//         }
//       }

//       const line = new Uint8Array(width);
//       bitmap.push(line);

//       for (let x = 0; x < width; x++) {
//         if (usesSkip && skip[y][x]) {
//           line[x] = 0;
//           continue;
//         }

//         let currentContextId = 0;
//         if (x >= -xMin && x < width - xMax && y >= -yMin) {
//           currentContextId = (currentContextId << 1) & templateMaskLength;
//           for (let i = 0; i < templateMaskSize; i++) {
//             const pointY = y + templateMaskY[i];
//             const pointX = x + templateMaskX[i];
//             const bit = bitmap[pointY][pointX];
//             if (bit) {
//               currentContextId |= templateMaskBit[i];
//             }
//           }
//         } else {
//           for (let i = 0, j = templatePoints - 1; i < templatePoints; i++, j--) {
//             const pointX = x + templateX[i];
//             if (pointX >= 0 && pointX < width) {
//               const pointY = y + templateY[i];
//               if (pointY >= 0) {
//                 const bit = bitmap[pointY][pointX];
//                 if (bit) {
//                   currentContextId |= 1 << j;
//                 }
//               }
//             }
//           }
//         }

//         const bit = decoder.readBit(contexts, currentContextId);
//         line[x] = bit;
//       }

//       lastLine = line;
//     }

//     return bitmap;
//   }

//   buildBitmapFast(width, height, decoder) {
//     const bitmap = [];
//     const contexts = decoder.contextCache.getContexts("GB");
//     const baseContextId = 0x9B25;

//     for (let y = 0; y < height; y++) {
//       const line = new Uint8Array(width);
//       bitmap.push(line);

//       let currentContextId = 0;
//       for (let x = 0; x < width; x++) {
//         currentContextId = ((currentContextId & 0x7FFF) << 1) | 
//           (x + 3 < width ? line2[x + 3] << 11 : 0) |
//           (x + 4 < width ? line1[x + 4] << 4 : 0) |
//           bit;
//         const bit = decoder.readBit(contexts, currentContextId);
//         line[x] = bit;
//       }

//       line2 = line1;
//       line1 = line;
//     }

//     return bitmap;
//   }

//   buildRefinementRegion(width, height, template, reference, x, y, skip, decoder) {
//     const codingTemplate = this.refinementTemplates[template].coding;
//     if (template === 0) {
//       codingTemplate = codingTemplate.concat([reference[0]]);
//     }

//     const codingTemplateLength = codingTemplate.length;
//     const codingTemplateX = new Int32Array(codingTemplateLength);
//     const codingTemplateY = new Int32Array(codingTemplateLength);

//     for (let i = 0; i < codingTemplateLength; i++) {
//       codingTemplateX[i] = codingTemplate[i].x;
//       codingTemplateY[i] = codingTemplate[i].y;
//     }

//     const referenceTemplate = this.refinementTemplates[template].reference;
//     if (template === 0) {
//       referenceTemplate = referenceTemplate.concat([reference[1]]);
//     }

//     const referenceTemplateLength = referenceTemplate.length;
//     const referenceTemplateX = new Int32Array(referenceTemplateLength);
//     const referenceTemplateY = new Int32Array(referenceTemplateLength);

//     for (let i = 0; i < referenceTemplateLength; i++) {
//       referenceTemplateX[i] = referenceTemplate[i].x;
//       referenceTemplateY[i] = referenceTemplate[i].y;
//     }

//     const referenceWidth = reference[0].length;
//     const referenceHeight = reference.length;
//     const baseContextId = this.refinementContexts[template];
//     const bitmap = [];
//     const contexts = decoder.contextCache.getContexts("GR");
//     const decoder = decoder.decoder;

//     let lastLine = null;
//     let currentContextId = 0;

//     for (let y = 0; y < height; y++) {
//       if (skip) {
//         const switchLine = decoder.readBit(contexts, baseContextId);
//         if (switchLine) {
//           throw new Error("JBIG2 error: prediction is not supported");
//         }
//       }

//       const line = new Uint8Array(width);
//       bitmap.push(line);

//       for (let x = 0; x < width; x++) {
//         let currentContextId = 0;

//         for (let i = 0; i < codingTemplateLength; i++) {
//           const pointY = y + codingTemplateY[i];
//           const pointX = x + codingTemplateX[i];
//           if (pointY < 0 || pointX < 0 || pointX >= width) {
//             currentContextId <<= 1;
//           } else {
//             currentContextId = (currentContextId << 1) | bitmap[pointY][pointX];
//           }
//         }

//         for (let i = 0; i < referenceTemplateLength; i++) {
//           const pointY = y + referenceTemplateY[i] + referenceY;
//           const pointX = x + referenceTemplateX[i] + referenceX;
//           if (pointY < 0 || pointY >= referenceHeight || 
//               pointX < 0 || pointX >= referenceWidth) {
//             currentContextId <<= 1;
//           } else {
//             currentContextId = (currentContextId << 1) | reference[pointY][pointX];
//           }
//         }

//         const bit = decoder.readBit(contexts, currentContextId);
//         line[x] = bit;
//       }

//       lastLine = line;
//     }

//     return bitmap;
//   }

//   buildTextRegion(width, height, defaultPixelValue, numberOfSymbolInstances, 
//                         stripSize, symbols, symbolCodeLength, transposed, 
//                         dsOffset, referenceCorner, combinationOperator, 
//                         refinement, refinementTemplate, refinementAt, decoder) {
//     if (refinement) {
//       throw new Error("JBIG2 error: huffman is not supported");
//     }

//     const bitmap = [];
//     for (let i = 0; i < height; i++) {
//       const line = new Uint8Array(width);
//       if (defaultPixelValue) {
//         for (let j = 0; j < width; j++) {
//           line[j] = defaultPixelValue;
//         }
//       }
//       bitmap.push(line);
//     }

//     const decoder = decoder.decoder;
//     const contexts = decoder.contextCache;
//     let s = -this.readInteger("IADT", decoder);
//     let t = 0;

//     for (let i = 0; i < numberOfSymbolInstances;) {
//       s += this.readInteger("IADT", decoder);
//       for (let j = t += this.readInteger("IAFS", decoder);;) {
//         const symbolId = this.readIAID(contexts, decoder, symbolCodeLength);
//         const symbol = symbols[symbolId];
//         const symbolWidth = symbol[0].length;
//         const symbolHeight = symbol.length;

//         if (refinement) {
//           const refinementWidth = this.readInteger("IARDW", decoder);
//           const refinementHeight = this.readInteger("IARDH", decoder);
//           const refinementX = (refinementWidth >> 1) + this.readInteger("IARDX", decoder);
//           const refinementY = (refinementHeight >> 1) + this.readInteger("IARDY", decoder);
//           symbol = this.buildRefinementRegion(
//             symbolWidth + refinementWidth,
//             symbolHeight + refinementHeight,
//             refinementTemplate,
//             symbol,
//             refinementX,
//             refinementY,
//             false,
//             decoder
//           );
//         }

//         let x, y;
//         if (transposed) {
//           x = s - (combinationOperator & 1 ? 0 : symbolHeight);
//           y = t - (combinationOperator & 2 ? symbolWidth : 0);
//         } else {
//           x = s - (combinationOperator & 1 ? 0 : symbolWidth);
//           y = t - (combinationOperator & 2 ? symbolHeight : 0);
//         }

//         if (transposed) {
//           for (let sy = 0; sy < symbolHeight; sy++) {
//             const line = bitmap[y + sy];
//             if (line) {
//               const symbolLine = symbol[sy];
//               const maxX = Math.min(width - x, symbolWidth);
//               switch (combinationOperator) {
//                 case 0: // OR
//                   for (let sx = 0; sx < maxX; sx++) {
//                     line[x + sx] |= symbolLine[sx];
//                   }
//                   break;
//                 case 2: // XOR
//                   for (let sx = 0; sx < maxX; sx++) {
//                     line[x + sx] ^= symbolLine[sx];
//                   }
//                   break;
//                 default:
//                   throw new Error("JBIG2 error: operator " + combinationOperator + " is not supported");
//               }
//             }
//           }
//           t += symbolHeight - 1;
//         } else {
//           for (let sx = 0; sx < symbolWidth; sx++) {
//             const line = bitmap[x + sx];
//             if (line) {
//               const symbolLine = symbol[sx];
//               switch (combinationOperator) {
//                 case 0: // OR
//                   for (let sy = 0; sy < symbolHeight; sy++) {
//                     line[y + sy] |= symbolLine[sy];
//                   }
//                   break;
//                 case 2: // XOR
//                   for (let sy = 0; sy < symbolHeight; sy++) {
//                     line[y + sy] ^= symbolLine[sy];
//                   }
//                   break;
//                 default:
//                   throw new Error("JBIG2 error: operator " + combinationOperator + " is not supported");
//               }
//             }
//           }
//           t += symbolWidth - 1;
//         }

//         i++;
//         const deltaS = this.readInteger("IADS", decoder);
//         if (deltaS === null) {
//           break;
//         }
//         t += deltaS + stripSize;
//       }
//     }

//     return bitmap;
//   }

//   parseSegmentHeader(data, start) {
//     const header = {};
//     header.number = this.readInt32(data, start);
//     const headerFlags = data[start + 4];
//     const segmentType = headerFlags & 0x3F;
//     if (!this.segmentTypes[segmentType]) {
//       throw new Error("JBIG2 error: invalid segment type: " + segmentType);
//     }
//     header.type = segmentType;
//     header.typeName = this.segmentTypes[segmentType];
//     header.deferredNonRetain = !!(headerFlags & 0x80);
//     const pageAssociation = !!(headerFlags & 0x40);
//     const referredToSegmentCount = (data[start + 5] >> 5) & 0x7;
//     const retainBits = [data[start + 5] & 0x1F];
//     let currentPosition = start + 6;

//     if (data[start + 5] === 0x07) {
//       const count = (this.readInt32(data, currentPosition - 1) & 0x1FFFFFFF) + 7 >> 3;
//       currentPosition += 3;
//       for (let i = 0; i < count; i++) {
//         retainBits.push(data[currentPosition++]);
//       }
//     } else if (data[start + 5] === 0x05 || data[start + 5] === 0x06) {
//       throw new Error("JBIG2 error: invalid referred-to flags");
//     }

//     const referredToSegments = [];
//     const segmentNumberSize = header.number <= 256 ? 1 : header.number <= 65536 ? 2 : 4;
//     for (let i = 0; i < referredToSegmentCount; i++) {
//       let number;
//       if (segmentNumberSize === 1) {
//         number = data[currentPosition];
//       } else if (segmentNumberSize === 2) {
//         number = this.readUint16(data, currentPosition);
//       } else {
//         number = this.readInt32(data, currentPosition);
//       }
//       referredToSegments.push(number);
//       currentPosition += segmentNumberSize;
//     }

//     header.referredTo = referredToSegments;
//     if (pageAssociation) {
//       header.pageAssociation = this.readInt32(data, currentPosition);
//       currentPosition += 4;
//     } else {
//       header.pageAssociation = data[currentPosition++];
//     }

//     header.length = this.readInt32(data, currentPosition);
//     currentPosition += 4;

//     if (header.length === 0xFFFFFFFF) {
//       if (header.type === 38) {
//         const endOfStripe = this.readUint16(data, currentPosition);
//         const endOfPage = !!(data[currentPosition + 2] & 0x01);
//         const endOfPageHeader = new Uint8Array(6);
//         if (!endOfPage) {
//           endOfPageHeader[0] = 0xFF;
//           endOfPageHeader[1] = 0xAC;
//         }
//         endOfPageHeader[2] = (endOfStripe.height >>> 24) & 0xFF;
//         endOfPageHeader[3] = (endOfStripe.height >> 16) & 0xFF;
//         endOfPageHeader[4] = (endOfStripe.height >> 8) & 0xFF;
//         endOfPageHeader[5] = endOfStripe.height & 0xFF;

//         let position = currentPosition;
//         const end = data.length;
//         while (position < end) {
//           let found = 0;
//           while (found < 6 && endOfPageHeader[found] === data[position + found]) {
//             found++;
//           }
//           if (found === 6) {
//             header.length = position + 6;
//             break;
//           }
//           position++;
//         }
//         if (header.length === 0xFFFFFFFF) {
//           throw new Error("JBIG2 error: segment end was not found");
//         }
//       } else {
//         throw new Error("JBIG2 error: invalid unknown segment length");
//       }
//     }

//     header.headerEnd = currentPosition;
//     return header;
//   }

//   parseRegionInfo(data, start) {
//     return {
//       width: this.readInt32(data, start),
//       height: this.readInt32(data, start + 4),
//       x: this.readInt32(data, start + 8),
//       y: this.readInt32(data, start + 12),
//       combinationOperator: data[start + 16] & 0x07
//     };
//   }

//   parseSegment(segment, visitor) {
//     const header = segment.header;
//     const data = segment.data;
//     const start = segment.start;
//     const end = segment.end;

//     let args;
//     switch (header.type) {
//       case 0:
//         const dictionary = {};
//         const dictionaryFlags = this.readUint16(data, start);
//         dictionary.huffman = !!(dictionaryFlags & 0x0001);
//         dictionary.refinement = !!(dictionaryFlags & 0x0002);
//         dictionary.huffmanDHSelector = (dictionaryFlags >> 2) & 0x0003;
//         dictionary.huffmanDWSelector = (dictionaryFlags >> 4) & 0x0003;
//         dictionary.bitmapSizeSelector = (dictionaryFlags >> 6) & 0x0001;
//         dictionary.aggregationInstancesSelector = (dictionaryFlags >> 7) & 0x0001;
//         dictionary.bitmapCodingContextUsed = !!(dictionaryFlags & 0x0100);
//         dictionary.bitmapCodingContextRetained = !!(dictionaryFlags & 0x0200);
//         dictionary.template = (dictionaryFlags >> 10) & 0x0003;
//         dictionary.refinementTemplate = (dictionaryFlags >> 12) & 0x0001;

//         let position = start + 2;
//         if (!dictionary.huffman) {
//           const atLength = dictionary.template === 0 ? 4 : 1;
//           const at = [];
//           for (let i = 0; i < atLength; i++) {
//             at.push({
//               x: this.readInt8(data, position),
//               y: this.readInt8(data, position + 1)
//             });
//             position += 2;
//           }
//           dictionary.at = at;
//         }

//         if (dictionary.refinement && !dictionary.refinementTemplate) {
//           const at = [];
//           for (let i = 0; i < 2; i++) {
//             at.push({
//               x: this.readInt8(data, position),
//               y: this.readInt8(data, position + 1)
//             });
//             position += 2;
//           }
//           dictionary.refinementAt = at;
//         }

//         dictionary.numberOfExportedSymbols = this.readInt32(data, position);
//         position += 4;
//         dictionary.numberOfNewSymbols = this.readInt32(data, position);
//         position += 4;
//         args = [dictionary, header.number, header.referredTo, data, position, end];
//         break;

//       case 6:
//       case 7:
//         const region = {};
//         region.info = this.parseRegionInfo(data, start);
//         position = start + 17;
//         const regionFlags = this.readUint16(data, position);
//         position += 2;
//         region.huffman = !!(regionFlags & 0x0001);
//         region.refinement = !!(regionFlags & 0x0002);
//         region.stripSize = 1 << ((regionFlags >> 2) & 0x0003);
//         region.referenceCorner = (regionFlags >> 4) & 0x0003;
//         region.transposed = !!(regionFlags & 0x0040);
//         region.combinationOperator = (regionFlags >> 7) & 0x0003;
//         region.defaultPixelValue = (regionFlags >> 9) & 0x0001;
//         region.dsOffset = (regionFlags << 17) >> 27;
//         region.refinementTemplate = (regionFlags >> 15) & 0x0001;

//         if (region.huffman) {
//           const huffmanFlags = this.readUint16(data, position);
//           position += 2;
//           region.huffmanFS = huffmanFlags & 0x0003;
//           region.huffmanDS = (huffmanFlags >> 2) & 0x0003;
//           region.huffmanDT = (huffmanFlags >> 4) & 0x0003;
//           region.huffmanRefinementDW = (huffmanFlags >> 6) & 0x0003;
//           region.huffmanRefinementDH = (huffmanFlags >> 8) & 0x0003;
//           region.huffmanRefinementDX = (huffmanFlags >> 10) & 0x0003;
//           region.huffmanRefinementDY = (huffmanFlags >> 12) & 0x0003;
//           region.huffmanRefinementSizeSelector = !!(huffmanFlags & 0x000E);
//         }

//         if (region.refinement && !region.refinementTemplate) {
//           const at = [];
//           for (let i = 0; i < 2; i++) {
//             at.push({
//               x: this.readInt8(data, position),
//               y: this.readInt8(data, position + 1)
//             });
//             position += 2;
//           }
//           region.refinementAt = at;
//         }

//         region.numberOfSymbolInstances = this.readInt32(data, position);
//         position += 4;
//         if (region.huffman) {
//           throw new Error("JBIG2 error: huffman is not supported");
//         }
//         args = [region, header.referredTo, data, position, end];
//         break;

//       case 38:
//       case 39:
//         const genericRegion = {};
//         genericRegion.info = this.parseRegionInfo(data, start);
//         position = start + 17;
//         const genericFlags = data[position++];
//         genericRegion.mmr = !!(genericFlags & 0x01);
//         genericRegion.template = (genericFlags >> 1) & 0x03;
//         genericRegion.prediction = !!(genericFlags & 0x08);
//         if (!genericRegion.mmr) {
//           const atLength = genericRegion.template === 0 ? 4 : 1;
//           const at = [];
//           for (let i = 0; i < atLength; i++) {
//             at.push({
//               x: this.readInt8(data, position),
//               y: this.readInt8(data, position + 1)
//             });
//             position += 2;
//           }
//           genericRegion.at = at;
//         }
//         args = [genericRegion, data, position, end];
//         break;

//       case 48:
//         const pageInfo = {
//           width: this.readInt32(data, start),
//           height: this.readInt32(data, start + 4),
//           resolutionX: this.readInt32(data, start + 8),
//           resolutionY: this.readInt32(data, start + 12)
//         };
//         if (pageInfo.height === 0xFFFFFFFF) {
//           delete pageInfo.height;
//         }
//         const pageFlags = data[start + 16];
//         this.readUint16(data, start + 17);
//         pageInfo.lossless = !!(pageFlags & 0x01);
//         pageInfo.refinement = !!(pageFlags & 0x02);
//         pageInfo.defaultPixelValue = (pageFlags >> 2) & 0x01;
//         pageInfo.combinationOperator = (pageFlags >> 3) & 0x03;
//         pageInfo.requiresBuffer = !!(pageFlags & 0x20);
//         pageInfo.combinationOperatorOverride = !!(pageFlags & 0x40);
//         args = [pageInfo];
//         break;

//       case 49:
//       case 50:
//       case 51:
//       case 62:
//         break;

//       default:
//         throw new Error("JBIG2 error: segment type " + header.typeName + 
//           "(" + header.type + ") is not implemented");
//     }

//     const handlerName = "on" + header.typeName;
//     if (handlerName in visitor) {
//       visitor[handlerName].apply(visitor, args);
//     }
//   }

//   parseSegments(segments, visitor) {
//     for (let i = 0, ii = segments.length; i < ii; i++) {
//       this.parseSegment(segments[i], visitor);
//     }
//   }

//   onPageInformation(pageInfo) {
//     this.currentPageInfo = pageInfo;
//     const width = pageInfo.width + 7 >> 3;
//     const buffer = new Uint8Array(width * pageInfo.height);
//     if (pageInfo.defaultPixelValue) {
//       for (let i = 0, ii = buffer.length; i < ii; i++) {
//         buffer[i] = 255;
//       }
//     }
//     this.buffer = buffer;
//   }

//   drawBitmap(region, bitmap) {
//     const pageInfo = this.currentPageInfo;
//     const width = region.width;
//     const height = region.height;
//     const pageWidth = pageInfo.width + 7 >> 3;
//     const combinationOperator = pageInfo.combinationOperatorOverride ? 
//       region.combinationOperator : pageInfo.combinationOperator;
//     const buffer = this.buffer;
//     const mask = 128 >> (region.x & 7);
//     const offset = region.y * pageWidth + (region.x >> 3);

//     switch (combinationOperator) {
//       case 0: // OR
//         for (let y = 0; y < height; y++) {
//           let currentMask = mask;
//           let currentOffset = offset;
//           for (let x = 0; x < width; x++) {
//             if (bitmap[y][x]) {
//               buffer[currentOffset] |= currentMask;
//             }
//             if ((currentMask >>= 1) === 0) {
//               currentMask = 128;
//               currentOffset++;
//             }
//           }
//           currentOffset += pageWidth;
//         }
//         break;

//       case 2: // XOR
//         for (let y = 0; y < height; y++) {
//           let currentMask = mask;
//           let currentOffset = offset;
//           for (let x = 0; x < width; x++) {
//             if (bitmap[y][x]) {
//               buffer[currentOffset] ^= currentMask;
//             }
//             if ((currentMask >>= 1) === 0) {
//               currentMask = 128;
//               currentOffset++;
//             }
//           }
//           currentOffset += pageWidth;
//         }
//         break;

//       default:
//         throw new Error("JBIG2 error: operator " + combinationOperator + " is not supported");
//     }
//   }

//   onImmediateGenericRegion(region, data, start, end) {
//     const info = region.info;
//     const decoder = new Jbig2Decoder(data, start, end);
//     const bitmap = this.buildBitmap(region.mmr, info.width, info.height, 
//       region.template, region.prediction, null, region.at, decoder);
//     this.drawBitmap(info, bitmap);
//   }

//   onImmediateLosslessGenericRegion() {
//     this.onImmediateGenericRegion.apply(this, arguments);
//   }

//   onSymbolDictionary(dictionary, number, referredTo, data, start, end) {
//     if (dictionary.huffman) {
//       throw new Error("JBIG2 error: huffman is not supported");
//     }

//     const symbols = this.symbols;
//     if (!symbols) {
//       this.symbols = symbols = {};
//     }

//     const newSymbols = [];
//     for (let i = 0, ii = referredTo.length; i < ii; i++) {
//       newSymbols = newSymbols.concat(symbols[referredTo[i]]);
//     }

//     const decoder = new Jbig2Decoder(data, start, end);
//     symbols[number] = this.buildSymbolDictionary(dictionary.huffman, 
//       dictionary.refinement, newSymbols, dictionary.numberOfNewSymbols,
//       dictionary.numberOfExportedSymbols, 0, dictionary.template,
//       dictionary.at, dictionary.refinementTemplate, dictionary.refinementAt,
//       decoder);
//   }

//   onImmediateTextRegion(region, referredTo, data, start, end) {
//     const info = region.info;
//     const symbols = this.symbols;
//     const newSymbols = [];
//     for (let i = 0, ii = referredTo.length; i < ii; i++) {
//       newSymbols = newSymbols.concat(symbols[referredTo[i]]);
//     }

//     const symbolCodeLength = this.log2(newSymbols.length);
//     const decoder = new Jbig2Decoder(data, start, end);
//     const bitmap = this.buildTextRegion(info.width, info.height,
//       region.defaultPixelValue, region.numberOfSymbolInstances,
//       region.stripSize, newSymbols, symbolCodeLength, region.transposed,
//       region.dsOffset, region.referenceCorner, region.combinationOperator,
//       0, region.refinementTemplate, region.refinementAt, decoder);
//     this.drawBitmap(info, bitmap);
//   }

//   onImmediateLosslessTextRegion() {
//     this.onImmediateTextRegion.apply(this, arguments);
//   }
// }

// export { Jbig2Image };