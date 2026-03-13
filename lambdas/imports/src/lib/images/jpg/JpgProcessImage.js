import { JpegImage } from './JpegImage.js';
import { JpxImage } from './JpxImage.js';
import { BINDB } from './BINDB.js';
import { UTIF } from '../../UTIF.js';
import { Rectangle } from '../../utils/Rectangle.js';
import { BinaryUtils } from '../../utils/BinaryUtils.js';
import { PngProcessImage } from '../png/PngProcessImage.js';
import { ImageBitConverter } from '../../utils/ImageBitConverter.js';
import { ImageMetadataProcessor } from '../../utils/ImageMetadataProcessor.js';
import { RawImageProcessor } from '../../utils/RawImageProcessor.js';
import { eV } from '../../utils/eV.js';
import { jw } from '../../utils/jw.js';

const getWasmBinary = (h) => {
	const j = BINDB[h];
	const g = atob(j[1]);
	const r = g.length;
	const k = new Uint8Array(r);
	for (let y = 0; y < r; y++) {
		k[y] = g.charCodeAt(y);
	}
	return k;
}

const JpgProcessImage = function JpgProcessImage() {
	this.wasmInstance = null;
	this.imageBitConverter = new ImageBitConverter();
	const wasmBinary = getWasmBinary("wasm/jpg").buffer;
	WebAssembly.instantiate(wasmBinary).then((instance) => {
		if (instance.instance.exports.stbi_load_from_memory == null) {
			console.log("stbi_load_from_memory is null");
		}
		this.wasmInstance = instance;
	});
}
JpgProcessImage.prototype.Lm = null;

JpgProcessImage.prototype.isArrayEqual = function(array1, array2, startIndex) {
	if (startIndex == null) {
		startIndex = 0;
	}
			
	for (let i = 0; i < array2.length; i++) {
		if (array2[i] != -1 && array1[startIndex + i] != array2[i]) {
			return false;
		}
	}
	return true;
}

JpgProcessImage.prototype.readInt32 = function(buffer, offset) {
	const value = buffer[offset] * (256 * 256 * 256) + (buffer[offset + 1] << 16 | buffer[offset + 2] << 8 | buffer[offset + 3]);
	return value;
}

JpgProcessImage.prototype.readInt32BigEndian = function(buffer, offset) {
	const value = buffer[offset] * (256 * 256 * 256) + (buffer[offset + 1] << 16 | buffer[offset + 2] << 8 | buffer[offset + 3]);
	return value;
}

JpgProcessImage.prototype.readString = function(buffer, offset, length) {
	let result = "";
	for (let i = 0; i < length; i++) {
		result += String.fromCharCode(buffer[offset + i]);
	}
	return result;
}

JpgProcessImage.prototype.readInt16 = function(buffer, offset) {
	return buffer[offset] << 8 | buffer[offset + 1];
}

JpgProcessImage.prototype.findJpegMarkers = function(buffer) {
	let offset = 0;
	const markers = [];
	const length = buffer.length;
	while (offset < length) {
		while (buffer[offset] != 255 && offset < length) {
			offset++;
		}

		while (buffer[offset] == 255) {
			offset++;
		}

		if (offset == length) {
			break;
		}
		
		const marker = buffer[offset];
		offset++;
		if (markers[marker] == null) {
			markers[marker] = [];
		}
		markers[marker].push(offset - 2);
		if (marker == 216) {
			continue;
		}

		if (marker == 217) {
			break;
		}
		
		if (224 <= marker && marker <= 239 
			|| marker == 218 || marker == 219 
			|| marker == 192 || marker == 193 
			|| marker == 194 || marker == 196 
			|| marker == 221 || marker == 254
		) {
			const size = this.readInt16(buffer, offset);
			offset += size;
			if (marker == 218) {
				while (offset < length && (buffer[offset] != 255 || (buffer[offset + 1] == 0 || 208 <= buffer[offset + 1] && buffer[offset + 1] <= 215))) {
					offset++;
				}
			}
			continue;
		}
		console.log("unknown marker ", marker.toString(16), offset);
		break;
	}

	if (markers[217] == null) {
		console.log("EOI marker missing");
		var endOffset = buffer.length - 2;
		buffer[endOffset] = 255;
		buffer[endOffset + 1] = 217;
		markers[217] = [endOffset];
	}
	return markers;
}

JpgProcessImage.prototype.rotationFlag = 0;

JpgProcessImage.prototype.parseJpegHeader = function(buffer, markers) {
	let offset = (markers[192] ? markers[192] : markers[193] ? markers[193] : markers[194])[0] + 4;
	const header = {};
	header.progressive = markers[194] != null;
	header.precision = buffer[offset];
	offset++;
	header.height = this.readInt16(buffer, offset);
	offset += 2;
	header.width = this.readInt16(buffer, offset);
	offset += 2;
	header.numComponents = buffer[offset];
	offset++;
	if (markers[224]) {
		const jfif = header.jfif = {};
		offset = markers[224][0] + 2 + 2 + 5 + 2;
		jfif.densityUnits = buffer[offset];
		offset++;
		jfif.xDensity = this.readInt16(buffer, offset);
		offset += 2;
		jfif.yDensity = this.readInt16(buffer, offset);
		offset += 2
	}

	if (markers[238]) {
		const adobe = header.adobe = {};
		offset = markers[238][0] + 2 + 2 + 6;
		adobe.version = buffer[offset];
		offset++;
		adobe.flags0 = this.readInt16(buffer, offset);
		offset += 2;
		adobe.flags1 = this.readInt16(buffer, offset);
		offset += 2;
		adobe.transform = buffer[offset];
		offset++
	}
	return header;
}

JpgProcessImage.prototype.growMemory = function(instance, requiredSize) {
	const currentSize = instance.memory.buffer.byteLength;
	const growBy = (requiredSize - currentSize >>> 16) + 1;
	try {
		if (currentSize < requiredSize) {
			instance.memory.grow(growBy);
		}
	} catch (error) {
		return growBy * 65536
	}
	return 0
}

JpgProcessImage.prototype.decodeJpegWithWasm = function(buffer, header) {
	const bufferLength = buffer.byteLength
	const width = header.width
	const height = header.height
	const pixelCount = width * height
	const requiredMemory = 5e6 + 2 * bufferLength + pixelCount * (header.progressive ? Math.max(2, header.numComponents) * 4 + 1 : 8);
	const exports = this.wasmInstance.instance.exports;
	this.growMemory(exports, requiredMemory);
	const memory = new Uint8Array(exports.memory.buffer)
	const bufferPtr = exports.malloc(bufferLength);
	memory.set(new Uint8Array(buffer), bufferPtr);
	const widthPtr = exports.malloc(4)
	const heightPtr = exports.malloc(4)
	const channelsPtr = exports.malloc(4)
	const resultPtr = exports.stbi_load_from_memory(bufferPtr, bufferLength, widthPtr, heightPtr, channelsPtr, 4);
	exports.free(bufferPtr);
	exports.free(widthPtr, heightPtr, channelsPtr);
	exports.free(resultPtr);
	const pixels = memory.slice(resultPtr, resultPtr + pixelCount * 4);
	return pixels;
}

JpgProcessImage.prototype.afJ = function(z) {
	return z + (z % 4 == 0 ? 0 : 4 - z % 4)
}
;

JpgProcessImage.prototype.j = function(z, J) {
	if (J == null) {
		J = 8;
	}
			
	const p = J == 8 ? Uint8Array : J == 16 ? Uint16Array : Float32Array;
	if (J == 8) {
		z = this.afJ(z);
	}

	if (J == 16) {
		z += z & 1;
	}

	let n;
	try {
		n = new p(z)
	} catch (l5) {
		console.error("Not enough RAM! (need " + Math.round(z / (1 << 20)) + " MB)", 7e3);
		throw "low_ram"
	}
	return n
}
;

JpgProcessImage.prototype.arQ = function(h, e, j) {
	const I = this.parseJpegHeader(h, e);
	var g = I.width;
	var r = I.height;
	var k = g * r;
	var F = null;
	var G = 72;
	let H = null;
	var Y;
	var c = null;
	var $ = -1;
	if (j || g * r > 1e7 || $ == 0 || $ == 2 || I.progressive || WebAssembly == null) {
		const U = new JpegImage();
		U.parseImageData(h);
		const C = U.getData({
			width: g,
			height: r,
			forceRGB: true,
			isSourcePDF: j
		});
		F = this.j(k * 4);
		for (let y = 0; y < k; y++) {
			const f = y << 2;
			const t = f - y;
			F[f] = C[t];
			F[f + 1] = C[t + 1];
			F[f + 2] = C[t + 2];
			F[f + 3] = 255
		}
	} else {
		F = this.decodeJpegWithWasm(h.buffer, I)
	}
	// const o = e[225];
	// if (o)
	// 		for (let y = 0; y < o.length; y++)
	// 				this.a0h(h, o[y] + 2, I);
	const P = e[226];
	if (P) {
		for (let y = 0; y < P.length; y++) {
			const l = P[y];
			const i = this.readString(h, l + 4, 11);
			if (I.icc == null && i == "ICC_PROFILE") {
				const d = this.readInt32BigEndian(h, l + 18); // ICC_PROFILE
				I.icc = h.slice(l + 18, l + 18 + d)
			}
		}
	}

	const suffixOffset = e[217][0] + 2;
	if (suffixOffset != h.length) {
		I.suffix = h.slice(suffixOffset);
	}

	let A = [g, r, 1, 0, 0, 0, 1, 0];
	if (I.jfif && I.jfif.densityUnits != 0) {
		G = Math.round([72, 1, 2.54][I.jfif.densityUnits] * I.jfif.xDensity)
	} else if (I.exif && I.exif[0].t282 != null) {
		const T = I.exif[0].t282[0];
		G = T[0] / T[1]
	}

	if (I.exif) {
		const N = I.exif;
		H = ImageMetadataProcessor.f$(N[0]);
		let Q = N[0].t274;
		if (Q) {
			Q = Q[0];
		}

		if (Q != null && Q > 1 && Q < 20) {
			A = RawImageProcessor.arF(Q, g, r)
		}
	}

	if (I.xmp) {
		H = ImageMetadataProcessor.C1(I.xmp, H)
	}

	if (I.icc) {
		Y = I.icc;
	}

	const D = e[237];
	const q = [];
	const x = [];
	if (D) {
		let m = new Uint8Array(65536);
		let M = 0;
		let l = 0;
		for (var y = 0; y < D.length; y++) {
			l = D[y] + 2;
			const R = l + this.readInt16(h, l);
			l += 2;
			while (h[l] != 0) {
				l++;
			}

			l++;
			const O = R - l;
			if (O < 0) {
				break;
			}

			while (M + O > m.length) {
				const v = new Uint8Array(m.length * 2);
				v.set(m);
				m = v
			}

			const w = new Uint8Array(h.buffer,l,O);
			m.set(w, M);
			M += O
		}

		l = 0;
		h = m;
		while (l < M) {
			l += 4;
			const W = this.readInt16(h, l);
			l += 2;
			const E = h[l++];
			const b = this.readString(h, l, E);
			l += E;
			if ((E & 1) == 0) {
				l++;
			}
					
			const X = this.readInt32BigEndian(h, l);
			l += 4;
			const p = l + X + (X & 1);
			if (W == 1028) {
				while (l + 4 < p) {
					var Z = h[l++]
						, _ = h[l++]
						, hK = h[l++]
						, K = this.readInt16(h, l);
					l += 2;
					if (Z == 28 && _ == 2)
							q.push([hK, this.readString(h, l, K)]);
					l += K
				}
			} else if (W == 1032) {
				c = eV.ayI(h, l);
			} else if ((W & 2e3) == 2e3) {
				const L = jw.xo(h, l, X);
				x.push([b, L])
			}

			l = p
		}
		if (q.length != 0) {
			H = ImageMetadataProcessor.processIPTCData(q, H)
		}
	}
	var V = [{
			U7: new Rectangle(0,0,g,r),
			data: F.buffer,
			nX: G,
			XF: H,
			fP: Y,
			QZ: x.length == 0 ? null : x,
			SB: c
	}]
	
	// H = I.xmp_extn;
	// if (H) {
	// 		const ib = new DOMParser
	// 		const _cU = ib.parseFromString(H, "image/svg+xml")
	// 		const cU = _cU.children[0].children[0].children[0]
	// 		const dQ = [cU.getAttribute("GImage:Data"), cU.getAttribute("GDepth:Data")];
	// 		for (let y = 0; y < dQ.length; y++)
	// 				if (dQ[y]) {
	// 						var jq = atob(dQ[y])
	// 							, ad = new Uint8Array(jq.length);
	// 						this.zK(ad, 0, jq);
	// 						ad = ad.buffer;
	// 						var fZ = h7.hm(ad)
	// 							, fJ = h7.sh(fZ).z0(ad);
	// 						V.push(fJ[0])
	// 				}
	// }
	// if (I.suffix) {
	// 		var ho = I.suffix
	// 			, gf = false
	// 			, jW = this.readString(ho, 4, 4);
	// 		if (h7.ak4(ho, [0, 0, 1, 10, 14, 0, 0, 0])) {
	// 				if (gf)
	// 						console.log("Samsung");
	// 				var l = 0;
	// 				while (l != ho.length) {
	// 						var aj = this.Es(ho, l + 2);
	// 						l += 4;
	// 						var hl = {
	// 								2272: 12,
	// 								2320: 21,
	// 								2561: 13,
	// 								2625: 21,
	// 								2721: 3,
	// 								2608: 0
	// 						}[aj];
	// 						if (hl != null) {
	// 							const du = this.Km(ho, l);
	// 							l += 4;
	// 							l += du;
	// 							l += hl;
	// 							if (aj == 2608) {
	// 									var d9 = l
	// 										, bm = this.readInt32BigEndian(ho, l + 24);
	// 									l += bm + 24;
	// 									var g0 = this.readInt32BigEndian(ho, l);
	// 									l += g0;
	// 									var f_ = ho.slice(d9, l);
	// 									h7.sM.aCm(f_)
	// 							}
	// 						} else if (aj == 18502) {
	// 								while (this.readString(ho, l, 4) != "SEFT")
	// 										l += 4;
	// 								l += 4
	// 						} else {
	// 							break;
	// 						}
	// 				}
	// 		} else if (jW == "ftyp") {
	// 				if (gf)
	// 						console.log("MP4 Video");
	// 				h7.sM.aCm(ho)
	// 		} else if (this.readString(ho, 0, 4) == "fixe") {
	// 				if (gf)
	// 						console.log("fixe");
	// 				alert("Unknown data - " + ho.length + " B - at the end of the file", 3e3);
	// 				var l = 4
	// 					, X = this.Km(ho, l);
	// 				l += 4;
	// 				var gC = this.Km(ho, l);
	// 				l += 4;
	// 				var gv = this.Km(ho, l);
	// 				l += 4;
	// 				console.log(X, gC, gv, ho.slice(l, l + 84));
	// 				l += 84;
	// 				l += 32;
	// 				l += 8;
	// 				l += 32
	// 		} else if (this.readString(ho, 8, 13) == "FocusShot_Map") {
	// 				if (gf)
	// 						console.log("FocusShot_Map");
	// 				var K = this.Km(ho, 4)
	// 					, ad = this.j(k * 4)
	// 					, id = this.j(k * 4);
	// 				for (var kf = 0; kf < r; kf++)
	// 						for (var bv = 0; bv < g; bv++) {
	// 								var y = kf * g + bv
	// 									, f = y << 2
	// 									, hb = 8 + 13 + ((kf >>> 1) * g + bv >>> 1)
	// 									, k9 = ho[hb]
	// 									, b0 = ho[hb + (k >>> 2)];
	// 								ad[f] = ad[f + 1] = ad[f + 2] = k9;
	// 								ad[f + 3] = 255;
	// 								id[f] = id[f + 1] = id[f + 2] = b0;
	// 								id[f + 3] = 255
	// 						}
	// 				V.push({
	// 						U7: new Rectangle(0,0,g,r),
	// 						data: ad.buffer
	// 				}, {
	// 						U7: new Rectangle(0,0,g,r),
	// 						data: id.buffer
	// 				})
	// 		} else if (jW == "edof") {
	// 				if (gf)
	// 						console.log("edof");
	// 				var Q = ho[8 + 7];
	// 				console.log(Q.toString(16));
	// 				var l = 8 + 16
	// 					, fC = this.Es(ho, l)
	// 					, fQ = this.Es(ho, l + 2)
	// 					, k = fC * fQ;
	// 				l += 4;
	// 				l += 32 + 16;
	// 				var k5 = this.j(k * 4);
	// 				for (var y = 0; y < k; y++) {
	// 						var f = y << 2;
	// 						k5[f] = k5[f + 1] = k5[f + 2] = ho[l + y];
	// 						k5[f + 3] = 255
	// 				}
	// 				if (Q == 16) {} else if (Q == 19) {
	// 						var bo = k5.slice(0);
	// 						a.F.ct(k5, bo, fC, fQ);
	// 						var ij = fC;
	// 						fC = fQ;
	// 						fQ = ij;
	// 						a.F.Z0(bo, k5, fC, fQ)
	// 				} else
	// 						throw "Unknown orientation of a depth map";
	// 				V.push({
	// 						U7: new Rectangle(0,0,fC,fQ),
	// 						data: k5.buffer
	// 				})
	// 		} else if (this.nO(ho, [0, 0, 0]) != 0 && !(ho[0] == 255 && ho[1] == 129)) {
	// 				if (gf)
	// 						console.log("another JPG at", this.nO(ho, [0, 0, 0]));
	// 				try {
	// 						if (this.nO(ho, [0, 0, 0]) != 0)
	// 								ho = ho.slice(this.nO(ho, [0, 0, 0]));
	// 						V = V.concat(h7.sh("jpg").z0(ho.buffer))
	// 				} catch (fB) {}
	// 		} else if (this.readString(ho, 0, 4) == "PMPD") {
	// 				if (gf)
	// 						console.log("Xiaomi stuff");
	// 				var l = 4
	// 					, el = this.Km(ho, 12)
	// 					, jT = this.Km(ho, 16)
	// 					, fC = this.Km(ho, 1060)
	// 					, fQ = this.Km(ho, 1064)
	// 					, eZ = fC > fQ
	// 					, hX = V[0].U7.r > V[0].U7.p
	// 					, jk = ho.slice(ho.length - fC * fQ - 4)
	// 					, eu = this.j(fC * fQ);
	// 				for (var kf = 0; kf < fQ; kf++)
	// 						for (var bv = 0; bv < fC; bv++)
	// 								eu[kf * fC + bv] = jk[(fQ - kf - 1) * fC + bv];
	// 				var d3 = this.j(fC * fQ * 4);
	// 				d3.fill(255);
	// 				a.qu(eu, d3);
	// 				if (eZ != hX) {
	// 						var bo = d3.slice(0);
	// 						a.F.ct(d3, bo, fC, fQ);
	// 						var ij = fC;
	// 						fC = fQ;
	// 						fQ = ij;
	// 						a.F.Z0(bo, d3, fC, fQ)
	// 				}
	// 				V.push({
	// 						U7: new Rectangle(0,0,fC,fQ),
	// 						data: d3.buffer
	// 				})
	// 		} else
	// 				console.log(this.readString(ho, 0, 4), ho)
	// }
	// if (V.length > 1) {
	// 		var dV = V[0].U7
	// 			, f0 = false
	// 			, l9 = true;
	// 		V[0].FZ = "Main";
	// 		var ii = [false];
	// 		for (let y = 1; y < V.length; y++) {
	// 				ii[y] = h7.sM.atu(new Uint8Array(V[y].data));
	// 				if (ii[y])
	// 						f0 = true;
	// 				if (!V[y].U7._F(V[0].U7))
	// 						l9 = false
	// 		}
	// 		if (!f0 && !l9)
	// 				V = V.slice(0, 1);
	// 		else
	// 				for (var y = 1; y < V.length; y++) {
	// 						V[y].FZ = ii[y] ? "Depth Map" : null;
	// 						var iB = V[y].U7;
	// 						if (!iB._F(dV)) {
	// 								var gh = dV.r / iB.r
	// 									, et = dV.p / iB.p
	// 									, jG = new eH;
	// 								jG.scale(gh, et);
	// 								var g4 = s.xL.Y6([new Uint8Array(V[y].data), iB], 1, a.F.Ex(jG));
	// 								V[y].U7 = g4.S;
	// 								V[y].data = g4.buffer
	// 						}
	// 				}
	// }
	// if (this.RZ == 1)
	// 		if (A[2] != 1 || A[6] != 1)
	// 				for (var y = 0; y < V.length; y++) {
	// 						var j6 = V[y]
	// 							, b2 = new Uint8Array(j6.data)
	// 							, g = j6.U7.r
	// 							, r = j6.U7.p
	// 							, fC = A[0]
	// 							, fQ = A[1]
	// 							, F = this.j(fC * fQ * 4);
	// 						a.F.Um(b2, g, r, F, A);
	// 						j6.U7 = new Rectangle(0,0,fC,fQ);
	// 						j6.data = F.buffer
	// 				}
	return V
}
;

JpgProcessImage.prototype.s0 = function(z, J, p, n, B, c) {
	if (!(z instanceof ArrayBuffer))
			throw "e";
	if (n == null)
			n = "png";
	if (n == "png" && c == true) {
		const pngProcessImage = new PngProcessImage();
		const t = pngProcessImage.D6([[z, 0]], J, p);
		return "data:image/png;base64," + pngProcessImage.Lk(t)
	}
	var u = this.Lm;
	if (u == null) {
		// eslint-disable-next-line no-undef
		const { createCanvas } = require('canvas');
		u = this.Lm = createCanvas("canvas");
	}
			
	if (u.width != J || u.height != p) {
			u.width = J;
			u.height = p
	}
	var v = u.getContext("2d")
		, A = new ImageData(new Uint8ClampedArray(z,0,J * p * 4),J,p);
	v.putImageData(A, 0, 0);
	return u.toDataURL("image/" + n, B)
}
;

JpgProcessImage.prototype.Bv = function(z) {
	var J = atob(z.split(",").pop())
		, p = new Uint8Array(J.length);
	for (var g = 0; g < J.length; g++)
			p[g] = J.charCodeAt(g);
	return p
}
;

JpgProcessImage.prototype.wk = function(z, J, p, n, B) {
	var c = this.s0(z, J, p, n, B)
		, t = this.Bv(c);
	return t.buffer
}
;

JpgProcessImage.prototype.YB = function(K, B, q) {
	const s = {
		bc: BinaryUtils.readStringWithLength(K, B),
		p: B + 8,
		size: BinaryUtils.readUint32(K, B + 4)
	};
	if (q && q[s.size] != null) {
		s.size = q[s.size];
	}
			
	if (s.bc == "RIFF" || s.bc == "LIST") {
		s.QF = BinaryUtils.readStringWithLength(K, B + 8)
	}

	if (s.size < 0 || s.p + s.size > K.length) {
		throw new Error('Invalid size');
	}

	if (s.bc == "RIFF" || s.bc == "LIST" && (s.QF != "cmpr" && s.QF != "stlt")) {
		s.sub = [];
		B += 12;
		const M = s.p + s.size;
		while (B < M) {
			const d = this.YB(K, B, q);
			s.sub.push(d);
			B += 8 + d.size + (d.size & 1)
		}
	}
	return s;
};

JpgProcessImage.prototype.vl = function(K, B) {
	var q = new Uint8Array(K);
	return this.YB(q, 0, B)
}
;

JpgProcessImage.prototype.D6 = function(z, J, p, n) {
	// if (n == null) {
	// 	n = {
	// 		qual: 70,
	// 		mtdt: true,
	// 		rept: 0
	// 	};
	// }
		
	// const B = n.qual / 100;
	// let y = 0;
	// if (z.length == 1) {
	// 		let c = new Uint8Array(this.wk(z[0][0], J, p, "webp", B));
	// 		if (this.yd(c.buffer) != "webp") {
	// 			throw "Your browser cannot export WEBP"
	// 		}

	// 		if (c.length < 2e4) {
	// 				const t = this.vl(c.buffer)
	// 				const u = t.sub;
	// 				for (let g = 0; g < u.length; g++)
	// 						if (u[g].A_ == "ICCP") {
	// 								const v = u[g];
	// 								c = kL.aqe(c, v.p - 8, v.size + 8);
	// 								e.Nx(c, 4, t.size - (v.size + 8));
	// 								break
	// 						}
	// 		}

	// 		if (n.mtdt && z[0][3]) {
	// 				var A = z[0][3]
	// 					, $ = new Uint8Array(UTIF.encode([l0.ql(A)]))
	// 					, X = $
	// 					, U = e.Hu(l0.B_(A))
	// 					, w = 8 + X.length;
	// 				w += w & 1;
	// 				var P = 8 + U.length;
	// 				P += P & 1;
	// 				var k = new Uint8Array(w + P);
	// 				e.CR(k, 0, "EXIF");
	// 				e.Nx(k, 4, X.length);
	// 				k.set(X, 8);
	// 				e.CR(k, w, "XMP ");
	// 				e.Nx(k, w + 4, U.length);
	// 				k.set(U, w + 8);
	// 				var T = new Uint8Array(c.length + k.length)
	// 					, t = cz.yi(c.buffer)
	// 					, u = t.sub;
	// 				T.set(c, 0);
	// 				T.set(k, c.length);
	// 				e.Nx(T, 4, e.gm(T, 4) + k.length);
	// 				c = T;
	// 				var Z = cz.yi(c.buffer)
	// 		}
	// 		return c.buffer
	// }
	// var i = e.fn
	// 	, V = e.v9
	// 	, _ = new fJ;
	// i(_, y, "RIFF    WEBPVP8X");
	// y += 16;
	// V(_, y, 10);
	// y += 4;
	// V(_, y, 18);
	// y += 4;
	// V(_, y, J - 1);
	// y += 3;
	// V(_, y, p - 1);
	// y += 3;
	// i(_, y, "ANIM");
	// y += 4;
	// V(_, y, 6);
	// y += 4;
	// _.FA(y, 4);
	// _.data[y + 3] = 255;
	// e.n5(_, y + 4, n.rept);
	// y += 6;
	// var E = [];
	// for (var g = 0; g < z.length; g++) {
	// 		E.push(z[g][0])
	// }
	// var F = UPNG.compress(E, J, p, B == 1 ? 0 : Math.max(2, Math.floor(B * 500)), [false, true, true, 0, true]).frames;
	// function d(t, O, Y, h) {
	// 		var R = t.p - 8
	// 			, I = t.size + 8;
	// 		Y.FA(h, I);
	// 		for (var g = 0; g < I; g++)
	// 				Y.data[h + g] = O[R + g];
	// 		return h + I
	// }
	// for (let g = 0; g < z.length; g++) {
	// 		i(_, y, "ANMF");
	// 		y += 4;
	// 		var x = y
	// 			, R = 0
	// 			, I = 0;
	// 		y += 4;
	// 		var f = F[g]
	// 			, Q = f.rect
	// 			, m = [Q.x >>> 1, Q.y >>> 1, Q.width - 1, Q.height - 1, z[g][1]];
	// 		for (var H = 0; H < 5; H++)
	// 				V(_, y + 3 * H, m[H]);
	// 		y += 15;
	// 		_.FA(y, 1);
	// 		_.data[y] = 1 - f.blend << 1 | f.dispose;
	// 		y++;
	// 		var S = new Uint8Array(kL.wk(f.img.buffer, Q.width, Q.height, "webp", 1))
	// 			, u = cz.yi(S.buffer).sub
	// 			, D = {};
	// 		for (var G = 0; G < u.length; G++)
	// 				D[u[G].A_] = u[G];
	// 		if (D.VP8L)
	// 				y = d(D.VP8L, S, _, y);
	// 		else
	// 				throw "e";
	// 		var C = y - x - 4;
	// 		V(_, x, C);
	// 		if ((C & 1) == 1) {
	// 				_.FA(y, 1);
	// 				y++
	// 		}
	// }
	// V(_, 4, y - 8);
	// return _.data.slice(0, y).buffer
}


JpgProcessImage.prototype.processJpegWithAlpha = function(inputBuffer) {
	inputBuffer = new Uint8Array(inputBuffer);
	if (inputBuffer[0] != 255) {
		return inputBuffer.buffer;
	}
			
	const markers = this.findJpegMarkers(inputBuffer);
	const header = this.parseJpegHeader(inputBuffer, markers);
	if (header.numComponents != 4) {
		return inputBuffer.buffer;
	}
			
	const width = header.width;
	const height = header.height;
	const processedImages = this.arQ(inputBuffer, markers, true);
	return this.D6([[processedImages[0].data]], width, height, { qual: 85})
}

JpgProcessImage.prototype.processImageChannels = function(inputBuffer, width, height, numChannels, bitDepth, hasAlpha) {
	this.alphaChannels = null;
	const channelBuffers = [];
	const totalPixels = width * height;
	for (let channel = 0; channel < numChannels; channel++) {
		const channelBuffer = this.imageBitConverter.createTypedArray(totalPixels);
		channelBuffers.push(channelBuffer);
		if (bitDepth == 8) {
			for (let pixel = 0; pixel < totalPixels; pixel++) {
				channelBuffer[pixel] = inputBuffer[pixel * numChannels + channel];
			}
		} else if (bitDepth == 16) {
			for (let pixel = 0; pixel < totalPixels; pixel++) {
				channelBuffer[pixel] = Math.round((inputBuffer[(pixel * numChannels + channel) * 2] << 8 | inputBuffer[(pixel * numChannels + channel) * 2 + 1]) * (255 / 65535))
			}
		}
	}

	const rgbaBuffer = this.imageBitConverter.createTypedArray(totalPixels * 4);
	this.imageBitConverter.fillUint32Array(rgbaBuffer, 4278190080);
	if (hasAlpha) {
		this.imageBitConverter.writeChannelToRgbaBuffer(channelBuffers.pop(), rgbaBuffer, 3);
		numChannels--
	}

	if (numChannels == 1) {
		this.imageBitConverter.copyUint32Array(channelBuffers[0], rgbaBuffer);
	} else if(numChannels !== 0) {
			this.imageBitConverter.writeChannelToRgbaBuffer(channelBuffers[0], rgbaBuffer, 0);
			this.imageBitConverter.writeChannelToRgbaBuffer(channelBuffers[1], rgbaBuffer, 1);
			if (numChannels > 2) {
				this.imageBitConverter.writeChannelToRgbaBuffer(channelBuffers[2], rgbaBuffer, 2);
				// if (numChannels > 3) {
				// 	this.alphaChannels = [];
				// 	for (let channel = 3; channel < numChannels; channel++) {
				// 		const alphaChannel = new iF.gc;
				// 		alphaChannel.name = "Alpha " + (channel - 2);
				// 		alphaChannel.S = new jP(0,0,width,height);
				// 		alphaChannel.g = channelBuffers[channel];
				// 		this.alphaChannels.push(alphaChannel)
				// 	}
				// }
			}
	}
	return rgbaBuffer;
}

JpgProcessImage.prototype.processImage = function(inputBuffer) {
  const h = new Uint8Array(inputBuffer);
  if (h[0] == 255) {
		const I = this.findJpegMarkers(h);
		if (I[195] == null) {
			this.RZ++;
			var g = this.arQ(h, I, false);
			this.RZ--;
			return g
		}

		const r = this.readInt16(h, I[195][0] + 5)
		const k = this.readInt16(h, I[195][0] + 7)
		const F = UTIF.LosslessJpegDecode(h)
		const $ = k * r
		const U = this.j($ * 4);
		for (let y = 0; y < $; y++) {
			const C = y << 2
			const f = C - y;
			U[C] = F[f];
			U[C + 1] = F[f + 1];
			U[C + 2] = F[f + 2];
			U[C + 3] = 255
		}

		return [{
			U7: new Rectangle(0,0,k,r),
			data: U.buffer
		}]
  } else if (h[0] == 0 && h[4] == 48 && h[6] == 1) {
		// const t = h
		// const o = new Jbig2Image
		// const P = [];

		// P.push({
		// 	data: t,
		// 	start: 0,
		// 	end: t.length
		// });
		// const F = o.parseChunks(P);
		// for (let y = 0; y < F.length; y++) {
		// 	F[y] = ~F[y];
		// }

		// const k = this.readInt32BigEndian(h, 11)
		// const r = this.readInt32BigEndian(h, 15)
		// const l = Math.ceil(k / 8)
		// const X = this.j(k * r * 4);
		// for (let i = 0; i < r; i++) {
		// 	const d = i * l;
		// 	for (let p = 0; p < k; p++) {
		// 		const C = (i * k + p) * 4
		// 			, G = F[d + (p >>> 3)] >>> 7 - (p & 7) & 1
		// 			, H = G * 255;
		// 		X[C] = H;
		// 		X[C + 1] = H;
		// 		X[C + 2] = H;
		// 		X[C + 3] = 255
		// 	}
		// }
		// return [{
		// 	U7: new Rectangle(0,0,k,r),
		// 	data: X.buffer
		// }]
  } else {
		const o = new JpxImage();
		o.parse(h);
		let k = o.width;
		let r = o.height
		let tiles = o.tiles

		if (tiles.length === 0) {
			return [];
		}

		let Y = o.componentsCount
		let c = new Uint8Array(k * r * 4)
		let T = new Rectangle(0,0,k,r);
		for (let o = 0; o < tiles.length; o++) {
				let N = tiles[o]
				let Q = N.width
				let D = N.height
				let q = Q * D
				let x = N.items
				let m = new Rectangle(N.left,N.top,Q,D)
				let M = new Uint8Array(q * 4);
				if (Y == 1) {
					for (let y = 0; y < q; y++) {
						const R = x[y]
						const C = y * 4;
						M[C] = R;
						M[C + 1] = R;
						M[C + 2] = R;
						M[C + 3] = 255;
					}
				} else if (Y == 3) {
					for (let y = 0; y < q; y++) {
						const f = y * 3;
						const C = y * 4;
						M[C] = x[f];
						M[C + 1] = x[f + 1];
						M[C + 2] = x[f + 2];
						M[C + 3] = 255
					}
				} else if (Y == 4) {
					M.set(x);
				} else {
					console.log("Unknown number of components: " + Y);
					// a.Bt(M, m, c, T)
				}
		}
		return [{
			U7: T,
			data: c.buffer
		}]
  }
}
;

export { JpgProcessImage };