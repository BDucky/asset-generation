import { Matrix2D } from './Matrix2D.js';
import { Rectangle } from './Rectangle.js';

// T
class BinaryUtils {
    static bf = new Int16Array(1);
    static Fi = new Uint8Array(BinaryUtils.bf.buffer);
    static E6 = new Int32Array(1);
    static amI = new Uint32Array(BinaryUtils.E6.buffer);
    static VC = new Uint8Array(BinaryUtils.E6.buffer);
    static bD = new Float32Array(BinaryUtils.E6.buffer);
    static a71 = typeof TextDecoder !== 'undefined' ? new TextDecoder("utf8") : null;
    static akx = typeof TextEncoder !== 'undefined' ? new TextEncoder("utf8") : null;

    static convertToCharCode(k6) {
        var K = "";
        for (var m = 3; m >= 0; m--)
            K += String.fromCharCode(k6 >> m * 8 & 255);
        return K;
    }

    static convertFromCharCode(K) {
        var k6 = 0;
        for (var m = K.length - 1; m >= 0; m--)
            k6 |= K.charCodeAt(m) << (3 - m) * 8;
        return k6;
    }

    static findIndex(K, B, q, o) {
        if (q == null)
            q = 0;
        if (o == null)
            o = K.length;
        o = Math.min(o, K.length);
        for (var m = q; m < o; m++)
            if (K[m] == B)
                return m;
        return -1;
    }

    static findSubArray(K, B, q) {
        if (q == null)
            q = 0;
        var o = B.length
          , n = K.length - o;
        if (typeof B == "string") {
            var s = [];
            for (var m = 0; m < o; m++)
                s.push(B.charCodeAt(m));
            B = s;
        }
        if (B.length > 0) {
            var M = B[0];
            for (let m = q; m < n; m++)
                if (K[m] == M) {
                    var d = !0;
                    for (var z = 1; z < o; z++)
                        if (B[z] != K[m + z]) {
                            d = !1;
                            break;
                        }
                    if (d)
                        return m;
                }
        }
        return -1;
    }

    static decodeString(K, B, q) {
        var o = []
          , s = "";
        while (B < q) {
            var n = K[B++];
            if (n == "\\".charCodeAt(0))
                o.push(K[B++]);
            else
                o.push(n);
        }
        for (var m = 0; m < o.length; m += 2)
            s += String.fromCharCode(o[m] << 8 | o[m + 1]);
        return s;
    }

    static encodeString(K, B, q) {
        var o = new Uint8Array(2);
        for (var m = 0; m < q.length; m++) {
            BinaryUtils.writeUint16(o, 0, q.charCodeAt(m));
            if (o[0] == ")".charCodeAt(0) || o[0] == "(".charCodeAt(0) || o[0] == "\\".charCodeAt(0)) {
                K[B] = "\\".charCodeAt(0);
                B++;
            }
            K[B] = o[0];
            B++;
            if (o[1] == ")".charCodeAt(0) || o[1] == "(".charCodeAt(0) || o[1] == "\\".charCodeAt(0)) {
                K[B] = "\\".charCodeAt(0);
                B++;
            }
            K[B] = o[1];
            B++;
        }
        return B;
    }

    static writeString(K, B, q) {
        K.at(B, 4 * q.length);
        return BinaryUtils.encodeString(K.data, B, q);
    }

    static readString(K, B, q) {
        var o = "";
        for (var m = 0; m < q; m++) {
            var n = K[B++] | K[B++] << 8;
            o += String.fromCharCode(n);
        }
        return o;
    }

    static readStringBigEndian(K, B, q) {
        var o = "";
        for (var m = 0; m < q; m++) {
            var n = K[B++] << 8 | K[B++];
            o += String.fromCharCode(n);
        }
        return o;
    }

    static readStringBigEndianWithLength(K, B) {
        var q = BinaryUtils.readUint32(K, B)
          , o = BinaryUtils.readStringBigEndian(K, B + 4, q);
        return o;
    }

    static writeStringLittleEndian(K, B, q) {
        for (var m = 0; m < q.length; m++) {
            var o = q.charCodeAt(m);
            BinaryUtils.writeUint16LittleEndian(K, B + 2 * m, o);
        }
    }

    static writeStringBigEndian(K, B, q) {
        for (var m = 0; m < q.length; m++) {
            var o = q.charCodeAt(m);
            BinaryUtils.writeUint16(K, B + 2 * m, o);
        }
    }

    static writeStringWithLength(K, B, q) {
        K.at(B, 2 * q.length);
        BinaryUtils.writeStringBigEndian(K.data, B, q);
    }

    static decodeUTF8(K, m, B) {
        var q = []
          , o = 0
          , n = 0;
        B += m;
        while (m < B) {
            o = K[m++];
            if ((o & 128) == 0)
                n = o;
            else if ((o & 224) == 192) {
                n = (o & 31) << 6;
                o = K[m++];
                n |= o & 63;
            } else if ((o & 240) == 224) {
                n = (o & 15) << 12;
                o = K[m++];
                n |= (o & 63) << 6;
                o = K[m++];
                n |= o & 63;
            } else if ((o & 248) == 240) {
                n = (o & 7) << 18;
                o = K[m++];
                n |= (o & 63) << 12;
                o = K[m++];
                n |= (o & 63) << 6;
                o = K[m++];
                n |= o & 63;
            } else
                throw "e";
            q.push(n);
        }
        return q;
    }

    static decodeUTF8String(K, B, q) {
        if (B == null)
            B = 0;
        if (q == null)
            q = K.length;
        if (BinaryUtils.a71 && B == 0 && q == K.length)
            return BinaryUtils.a71.decode(K);
        var o = BinaryUtils.decodeUTF8(K, B, q)
          , n = o.length;
        for (var m = 0; m < n; m++)
            o[m] = String.fromCharCode(o[m]);
        return o.join("");
    }

    static encodeUTF8String(K) {
        if (BinaryUtils.akx)
            return BinaryUtils.akx.encode(K);
        var B = new Uint8Array(K.length * 4)
          , q = BinaryUtils.encodeUTF8(K, B, 0);
        return B.slice(0, q);
    }

    static encodeUTF8(K, B, q) {
        var o = K.length
          , m = 0;
        for (var n = 0; n < o; n++) {
            var s = K.charCodeAt(n);
            if ((s & 4294967295 - (1 << 7) + 1) == 0) {
                B[q + m] = s;
                m++;
            } else if ((s & 4294967295 - (1 << 11) + 1) == 0) {
                B[q + m] = 192 | s >> 6;
                B[q + m + 1] = 128 | s >> 0 & 63;
                m += 2;
            } else if ((s & 4294967295 - (1 << 16) + 1) == 0) {
                B[q + m] = 224 | s >> 12;
                B[q + m + 1] = 128 | s >> 6 & 63;
                B[q + m + 2] = 128 | s >> 0 & 63;
                m += 3;
            } else if ((s & 4294967295 - (1 << 21) + 1) == 0) {
                B[q + m] = 240 | s >> 18;
                B[q + m + 1] = 128 | s >> 12 & 63;
                B[q + m + 2] = 128 | s >> 6 & 63;
                B[q + m + 3] = 128 | s >> 0 & 63;
                m += 4;
            } else
                throw "e";
        }
        return m;
    }

    static readStringWithLength(K, B) {
        var q = BinaryUtils.readUint32(K, B)
          , o = BinaryUtils.decodeUTF8String(K, B + 4, q - 1);
        return {
            value: o,
            length: 4 + q
        };
    }

    static readStringLittleEndian(K, B) {
        var q = BinaryUtils.readUint32(K, B)
          , o = BinaryUtils.readString(K, B + 4, q);
        return o;
    }

    static readStringBigEndianWithNull(K, B) {
        var q = BinaryUtils.readUint32(K, B)
          , o = BinaryUtils.readStringBigEndian(K, B + 4, q - 1);
        return o;
    }

    static readStringLittleEndianWithNull(K, B) {
        var q = BinaryUtils.readUint32(K, B)
          , o = BinaryUtils.readString(K, B + 4, q - 1);
        return o;
    }

    static writeStringLittleEndianWithLength(K, B, q) {
        BinaryUtils.writeUint32(K, B, q.length);
        B += 4;
        BinaryUtils.writeStringLittleEndian(K, B, q);
    }

    static writeStringBigEndianWithLength(K, B, q) {
        BinaryUtils.writeUint32(K, B, q.length);
        B += 4;
        BinaryUtils.writeStringBigEndian(K, B, q);
    }

    static writeStringWithLengthAndNull(K, B, q) {
        K.at(B, 4 + 2 * q.length);
        BinaryUtils.writeStringBigEndianWithLength(K.data, B, q);
    }

    static writeStringWithLengthAndNullLittleEndian(K, B, q) {
        K.at(B, 4 + 2 * q.length);
        BinaryUtils.writeStringLittleEndianWithLength(K, B, q);
    }

    static readCharArray(K, B, q) {
        var o = [];
        for (var m = 0; m < q; m++)
            o.push(String.fromCharCode(K[B + m]));
        return o;
    }

    static findString(K, B, q) {
        var n = K.length - q.length;
        for (var m = B; m < n; m++) {
            for (var s = 0; s < q.length; s++) {
                if (K[m + s] != q.charCodeAt(s))
                    break;
                if (s == q.length - 1)
                    return m;
            }
        }
    }

    static readStringWithEndian(K, B, q) {
        var o = BinaryUtils.readString(K, B, 4);
        if (q)
            o = o.split("").reverse().join("");
        return o;
    }

    static readStringRaw(K, B, q) {
        var o = "";
        for (var m = 0; m < q; m++)
            o += String.fromCharCode(K[B + m]);
        return o;
    }

    static writeStringRaw(K, B, q) {
        for (var m = 0; m < q.length; m++)
            K[B + m] = q.charCodeAt(m);
    }

    static writeStringRawWithLength(K, B, q) {
        K.at(B, q.length);
        BinaryUtils.writeStringRaw(K.data, B, q);
    }

    static formatBytes(K, B, q) {
        var o = "";
        for (var m = 0; m < q; m++) {
            var n = K[B + m];
            if (n < 10)
                o += "  ";
            else if (n < 100)
                o += " ";
            o += n + ", ";
        }
        return o;
    }

    static readUint16(K, B) {
        return K[B] << 8 | K[B + 1];
    }

    static writeUint16(K, B, k6) {
        K[B] = k6 >> 8 & 255;
        K[B + 1] = k6 & 255;
    }

    static writeUint16WithLength(K, B, k6) {
        K.at(B, 4);
        BinaryUtils.writeUint16(K.data, B, k6);
    }

    static readFixedPoint(K, B) {
        var q = BinaryUtils.readUint16(K, B)
          , o = BinaryUtils.readUint16(K, B + 2);
        return q + o * (1 / 65536);
    }

    static writeFixedPoint(K, B, k6) {
        var q = Math.floor(k6)
          , o = Math.floor((k6 - q) * 65536);
        BinaryUtils.writeUint16(K, B, q);
        BinaryUtils.writeUint16(K, B + 2, o);
    }

    static readUint16LittleEndian(K, B) {
        return K[B + 1] << 8 | K[B];
    }

    static writeUint16LittleEndian(K, B, k6) {
        K[B + 1] = k6 >> 8 & 255;
        K[B] = k6 & 255;
    }

    static writeUint16LittleEndianWithLength(K, B, k6) {
        K.at(B, 4);
        BinaryUtils.writeUint16LittleEndian(K.data, B, k6);
    }

    static readInt16(K, B) {
        BinaryUtils.Fi[0] = K[B + 1];
        BinaryUtils.Fi[1] = K[B];
        return BinaryUtils.bf[0];
    }

    static readInt16LittleEndian(K, B) {
        BinaryUtils.Fi[0] = K[B];
        BinaryUtils.Fi[1] = K[B + 1];
        return BinaryUtils.bf[0];
    }

    static writeUint16LittleEndianAlias(K, B, k6) {
        BinaryUtils.writeUint16LittleEndian(K, B, k6);
    }

    static writeUint16WithLengthAlias(K, B, k6) {
        BinaryUtils.writeUint16WithLength(K, B, k6);
    }

    static readInt32(K, B) {
        BinaryUtils.VC[0] = K[B + 3];
        BinaryUtils.VC[1] = K[B + 2];
        BinaryUtils.VC[2] = K[B + 1];
        BinaryUtils.VC[3] = K[B];
        return BinaryUtils.E6[0];
    }

    static writeInt32(K, B, k6) {
        BinaryUtils.E6[0] = k6;
        K[B + 3] = BinaryUtils.VC[0];
        K[B + 2] = BinaryUtils.VC[1];
        K[B + 1] = BinaryUtils.VC[2];
        K[B + 0] = BinaryUtils.VC[3];
    }

    static writeInt32WithLength(K, B, k6) {
        K.at(B, 4);
        BinaryUtils.writeInt32(K.data, B, k6);
    }

    static copyBytes(K, B, q, o) {
        q[o + 0] = K[B + 0];
        q[o + 1] = K[B + 1];
        q[o + 2] = K[B + 2];
        q[o + 3] = K[B + 3];
    }

    static readUint32(K, B) {
        BinaryUtils.copyBytes(K, B, BinaryUtils.VC, 0);
        return BinaryUtils.amI[0];
    }

    static writeUint32(K, B, k6) {
        BinaryUtils.amI[0] = k6;
        BinaryUtils.copyBytes(BinaryUtils.VC, 0, K, B);
    }

    static writeUint32WithLength(K, B, k6) {
        K.at(B, 4);
        BinaryUtils.writeUint32(K.data, B, k6);
    }

    static readInt32LittleEndian(K, B) {
        BinaryUtils.copyBytes(K, B, BinaryUtils.VC, 0);
        return BinaryUtils.E6[0];
    }

    static writeInt32LittleEndian(K, B, k6) {
        BinaryUtils.E6[0] = k6;
        BinaryUtils.copyBytes(BinaryUtils.VC, 0, K, B);
    }

    static writeInt32LittleEndianWithLength(K, B, k6) {
        K.at(B, 4);
        BinaryUtils.writeInt32LittleEndian(K.data, B, k6);
    }

    static readUint32LittleEndian(K, B) {
        BinaryUtils.copyBytes(K, B, BinaryUtils.VC, 0);
        return BinaryUtils.E6[0];
    }

    static writeUint32LittleEndian(K, B, k6) {
        BinaryUtils.E6[0] = k6;
        BinaryUtils.copyBytes(BinaryUtils.VC, 0, K, B);
    }

    static writeUint32LittleEndianWithLength(K, B, k6) {
        K.at(B, 4);
        BinaryUtils.writeUint32LittleEndian(K.data, B, k6);
    }

    static readFixedPoint24(K, B) {
        var q = BinaryUtils.readInt32(K, B)
          , o = q * (1 / (1 << 24));
        return o;
    }

    static readFixedPoint24LittleEndian(K, B) {
        var q = BinaryUtils.readInt32LittleEndian(K, B)
          , o = q * (1 / (1 << 24));
        return o;
    }

    static writeFixedPoint24(K, B, q) {
        var o = Math.floor(q * (1 << 24));
        BinaryUtils.writeInt32(K, B, o);
    }

    static writeFixedPoint24WithLength(K, B, q) {
        K.at(B, 4);
        BinaryUtils.writeFixedPoint24(K.data, B, q);
    }

    static readStringWithLengthAndNull(K, B) {
        var q = K[B]
          , o = BinaryUtils.readStringRaw(K, B + 1, q);
        q += 1 - q % 2;
        return {
            value: o,
            length: q + 1
        };
    }

    static writeStringWithLengthAndNullRaw(K, B, q) {
        var o = q.length;
        K[B] = o;
        BinaryUtils.writeStringRaw(K, B + 1, q);
        if (o % 2 == 0) {
            K[B + 1 + o] = 0;
            ++o;
        }
        return o + 1;
    }

    static writeStringWithLengthAndNullRawWithLength(K, B, q) {
        K.at(B, q.length + 2);
        return BinaryUtils.writeStringWithLengthAndNullRaw(K.data, B, q);
    }

    static readMatrix2D(K, B, q) {
        var o = q ? BinaryUtils.readDoubleLittleEndian : BinaryUtils.readDoubleBigEndian
          , n = new Matrix2D;
        n.ni = o(K, B + 0 * 8);
        n.X = o(K, B + 1 * 8);
        n.Kw = o(K, B + 2 * 8);
        n.UX = o(K, B + 3 * 8);
        n.Uc = o(K, B + 4 * 8);
        n.SQ = o(K, B + 5 * 8);
        return n;
    }

    static writeMatrix2D(K, B, q) {
        BinaryUtils.writeDouble(K, B + 0 * 8, q.ni);
        BinaryUtils.writeDouble(K, B + 1 * 8, q.X);
        BinaryUtils.writeDouble(K, B + 2 * 8, q.Kw);
        BinaryUtils.writeDouble(K, B + 3 * 8, q.UX);
        BinaryUtils.writeDouble(K, B + 4 * 8, q.Uc);
        BinaryUtils.writeDouble(K, B + 5 * 8, q.SQ);
    }

    static writeMatrix2DWithLength(K, B, q) {
        K.at(B, 48);
        BinaryUtils.writeMatrix2D(K.data, B, q);
    }

    static readRectangle(K, B) {
        var q = BinaryUtils.readFloat(K, B)
          , o = BinaryUtils.readFloat(K, B + 4)
          , n = BinaryUtils.readFloat(K, B + 8)
          , s = BinaryUtils.readFloat(K, B + 12);
        return new Rectangle(q,o,n - q,s - o);
    }

    static writeRectangle(K, B, q) {
        BinaryUtils.writeFloat(K, B, q.x);
        BinaryUtils.writeFloat(K, B + 4, q.y);
        BinaryUtils.writeFloat(K, B + 8, q.x + q.r);
        BinaryUtils.writeFloat(K, B + 12, q.y + q.$);
    }

    static writeRectangleWithLength(K, B, q) {
        K.at(B, 16);
        BinaryUtils.writeRectangle(K.data, B, q);
    }

    static readRectangleWithEndian(K, B, q) {
        var o = q ? BinaryUtils.readInt32LittleEndian : BinaryUtils.readInt32
          , n = o(K, B)
          , s = o(K, B + 4)
          , M = o(K, B + 8)
          , d = o(K, B + 12);
        return new Rectangle(s,n,d - s,M - n);
    }

    static writeRectangleWithEndian(K, B, q) {
        BinaryUtils.writeInt32(K, B, q.y);
        BinaryUtils.writeInt32(K, B + 4, q.x);
        BinaryUtils.writeInt32(K, B + 8, q.y + q.$);
        BinaryUtils.writeInt32(K, B + 12, q.x + q.r);
    }

    static writeRectangleWithEndianAndLength(K, B, q) {
        K.at(B, 16);
        BinaryUtils.writeRectangleWithEndian(K.data, B, q);
    }

    static readBytes(K, B, q) {
        var o = new Uint8Array(q);
        for (var m = 0; m < q; m++)
            o[m] = K[B + m];
        return o;
    }

    static writeBytes(K, B, q) {
        K.set(q, B);
    }

    static writeBytesWithLength(K, B, q) {
        K.at(B, q.length);
        BinaryUtils.writeBytes(K.data, B, q);
    }

    static fillBytes(K, B, q, k6) {
        if (!k6)
            k6 = 1;
        for (var m = 0; m < k6; m++)
            K[B + m] = q;
    }

    static fillBytesWithLength(K, B, q, k6) {
        if (!k6)
            k6 = 1;
        K.at(B, k6);
        BinaryUtils.fillBytes(K.data, B, q, k6);
    }

    static readInt32BigEndian(K, B) {
        const q = K[B] * (256 * 256 * 256) + (K[B + 1] << 16 | K[B + 2] << 8 | K[B + 3]);
        return q
    }
}

export { BinaryUtils };