class JpegImage {
  _decodeTransform = null;
  _colorTransform = -1;
  e = new Uint8Array([0, 1, 8, 16, 9, 2, 3, 10, 17, 24, 32, 25, 18, 11, 4, 5, 12, 19, 26, 33, 40, 48, 41, 34, 27, 20, 13, 6, 7, 14, 21, 28, 35, 42, 49, 56, 57, 50, 43, 36, 29, 22, 15, 23, 30, 37, 44, 51, 58, 59, 52, 45, 38, 31, 39, 46, 53, 60, 61, 54, 47, 55, 62, 63]);
  r = 4017;
  n = 799;
  i = 3406;
  a = 2276;
  s = 1567;
  o = 3784;
  l = 5793;
  h = 2896;
  numComponents = 0;
  components = [];
  adobe = null;
  width = 0;
  height = 0;
  jfif = null;

  _getLinearizedBlockData(e, t, r = false) {
    let n, i, a, s, o, c, l, h, f, u, m;
    let p = this.width / e;
    let d = this.height / t;
    let v = 0;
    let g = this.components.length;
    let b = e * t * g;
    let y = new Uint8ClampedArray(b);
    let x = new Uint32Array(e);
    let w;

    for (l = 0; l < g; l++) {
      i = (n = this.components[l]).scaleX * p;
      a = n.scaleY * d;
      v = l;
      m = n.output;
      s = n.blocksPerLine + 1 << 3;
      
      if (i !== w) {
        for (o = 0; o < e; o++) {
          h = 0 | o * i;
          x[o] = (4294967288 & h) << 3 | 7 & h;
        }
        w = i;
      }

      for (c = 0; c < t; c++) {
        u = s * (4294967288 & (h = 0 | c * a)) | (7 & h) << 3;
        for (o = 0; o < e; o++) {
          y[v] = m[u + x[o]];
          v += g;
        }
      }
    }

    let k = this._decodeTransform;
    if (r || 4 !== g || k || (k = new Int32Array([-256, 255, -256, 255, -256, 255, -256, 255])), k) {
      for (l = 0; l < b;) {
        for (h = 0, f = 0; h < g; h++, l++, f += 2) {
          y[l] = (y[l] * k[f] >> 8) + k[f + 1];
        }
      }
    }
    return y;
  }

  _isColorConversionNeeded() {
    if (this.adobe) {
      return !!this.adobe.transformCode;
    }
    if (this.numComponents === 3) {
      return this._colorTransform !== 0 && 
        (this.components[0].index !== 82 || 
         this.components[1].index !== 71 || 
         this.components[2].index !== 66);
    }
    return this._colorTransform === 1;
  }

  _convertYccToRgb(e) {
    let t, r, n;
    for (let i = 0, a = e.length; i < a; i += 3) {
      t = e[i];
      r = e[i + 1];
      n = e[i + 2];
      e[i] = t - 179.456 + 1.402 * n;
      e[i + 1] = t + 135.459 - .344 * r - .714 * n;
      e[i + 2] = t - 226.816 + 1.772 * r;
    }
    return e;
  }

  _convertYcckToRgb(e) {
    let t, r, n, i, a = 0, s = 0, o = e.length;
    for (; s < o; s += 4) {
      t = e[s];
      r = e[s + 1];
      n = e[s + 2];
      i = e[s + 3];
      e[a++] = r * (-660635669420364e-19 * r + .000437130475926232 * n - 54080610064599e-18 * t + .00048449797120281 * i - .154362151871126) - 122.67195406894 + n * (-.000957964378445773 * n + .000817076911346625 * t - .00477271405408747 * i + 1.53380253221734) + t * (.000961250184130688 * t - .00266257332283933 * i + .48357088451265) + i * (-.000336197177618394 * i + .484791561490776);
      e[a++] = 107.268039397724 + r * (219927104525741e-19 * r - .000640992018297945 * n + .000659397001245577 * t + .000426105652938837 * i - .176491792462875) + n * (-.000778269941513683 * n + .00130872261408275 * t + .000770482631801132 * i - .151051492775562) + t * (.00126935368114843 * t - .00265090189010898 * i + .25802910206845) + i * (-.000318913117588328 * i - .213742400323665);
      e[a++] = r * (-.000570115196973677 * r - 263409051004589e-19 * n + .0020741088115012 * t - .00288260236853442 * i + .814272968359295) - 20.810012546947 + n * (-153496057440975e-19 * n - .000132689043961446 * t + .000560833691242812 * i - .195152027534049) + t * (.00174418132927582 * t - .00255243321439347 * i + .116935020465145) + i * (-.000343531996510555 * i + .24165260232407);
    }
    return e.subarray(0, a);
  }

  _convertYcckToCmyk(e) {
    let t, r, n, i = 0, a = e.length;
    for (; i < a; i += 4) {
      t = e[i];
      r = e[i + 1];
      n = e[i + 2];
      e[i] = 434.456 - t - 1.402 * n;
      e[i + 1] = 119.541 - t + .344 * r + .714 * n;
      e[i + 2] = 481.816 - t - 1.772 * r;
    }
    return e;
  }

  _convertCmykToRgb(e) {
    let t, r, n, i, a = 0, s = 0, o = e.length;
    for (; s < o; s += 4) {
      t = e[s];
      r = e[s + 1];
      n = e[s + 2];
      i = e[s + 3];
      e[a++] = 255 + t * (-6747147073602441e-20 * t + .0008379262121013727 * r + .0002894718188643294 * n + .003264231057537806 * i - 1.1185611867203937) + r * (26374107616089405e-21 * r - 8626949158638572e-20 * n - .0002748769067499491 * i - .02155688794978967) + n * (-3878099212869363e-20 * n - .0003267808279485286 * i + .0686742238595345) - i * (.0003361971776183937 * i + .7430659151342254);
      e[a++] = 255 + t * (.00013596372813588848 * t + .000924537132573585 * r + .00010567359618683593 * n + .0004791864687436512 * i - .3109689587515875) + r * (-.00023545346108370344 * r + .0002702845253534714 * n + .0020200308977307156 * i - .7488052167015494) + n * (6834815998235662e-20 * n + .00015168452363460973 * i - .09751927774728933) - i * (.0003189131175883281 * i + .7364883807733168);
      e[a++] = 255 + t * (13598650411385307e-21 * t + .00012423956175490851 * r + .0004751985097583589 * n - 36729317476630422e-22 * i - .05562186980264034) + r * (.00016141380598724676 * r + .0009692239130725186 * n + .0007782692450036253 * i - .44015232367526463) + n * (5.068882914068769e-7 * n + .0017778369011375071 * i - .7591454649749609) - i * (.0003435319965105553 * i + .7063770186160144);
    }
    return e.subarray(0, a);
  }

  getData({width: e, height: r, forceRGB: n = false, isSourcePDF: i = false}) {
    if (this.numComponents > 4) {
      throw new Error("Unsupported color mode");
    }
    let a = this._getLinearizedBlockData(e, r, i);
    if (1 === this.numComponents && n) {
      let s = a.length;
      let o = new Uint8ClampedArray(3 * s);
      let c = 0;
      for (let l = 0; l < s; l++) {
        let h = a[l];
        o[c++] = h;
        o[c++] = h;
        o[c++] = h;
      }
      return o;
    }
    if (3 === this.numComponents && this._isColorConversionNeeded()) {
      return this._convertYccToRgb(a);
    }
    if (4 === this.numComponents) {
      if (this._isColorConversionNeeded()) {
        return n ? this._convertYcckToRgb(a) : this._convertYcckToCmyk(a);
      }
      if (n) {
        return this._convertCmykToRgb(a);
      }
    }
    return a;
  }

  b(e, t, r=t) {
      const n = e.length - 1;
      var i = r < t ? r : t;
      if (t >= n)
          return null;
      var a = this.c(e, t);
      if (a >= 65472 && a <= 65534)
          return {
              invalid: null,
              marker: a,
              offset: t
          };
      for (var s = this.c(e, i); !(s >= 65472 && s <= 65534); ) {
          if (++i >= n)
              return null;
          s = this.c(e, i)
      }
      return {
          invalid: a.toString(16),
          marker: s,
          offset: i
      }
  }

  c(e, t) {
      return e[t] << 8 | e[t + 1]
  }

  v(e, c, f) {
    var u, m, p, d, v, g, b, y, x, w, k, C, P, I, M, S, T, A = e.quantizationTable, D = e.blockData;
    if (!A) {
      throw new Error("missing required Quantization Table.");
    }
       
    for (var L = 0; L < 64; L += 8)
        x = D[c + L],
        w = D[c + L + 1],
        k = D[c + L + 2],
        C = D[c + L + 3],
        P = D[c + L + 4],
        I = D[c + L + 5],
        M = D[c + L + 6],
        S = D[c + L + 7],
        x *= A[L],
        0 != (w | k | C | P | I | M | S) ? (w *= A[L + 1],
        k *= A[L + 2],
        C *= A[L + 3],
        P *= A[L + 4],
        I *= A[L + 5],
        M *= A[L + 6],
        S *= A[L + 7],
        m = (u = (u = this.l * x + 128 >> 8) + (m = this.l * P + 128 >> 8) + 1 >> 1) - m,
        T = (p = k) * this.o + (d = M) * this.s + 128 >> 8,
        p = p * this.s - d * this.o + 128 >> 8,
        b = (v = (v = this.h * (w - S) + 128 >> 8) + (b = I << 4) + 1 >> 1) - b,
        g = (y = (y = this.h * (w + S) + 128 >> 8) + (g = C << 4) + 1 >> 1) - g,
        d = (u = u + (d = T) + 1 >> 1) - d,
        p = (m = m + p + 1 >> 1) - p,
        T = v * this.a + y * this.i + 2048 >> 12,
        v = v * this.i - y * this.a + 2048 >> 12,
        y = T,
        T = g * this.n + b * this.r + 2048 >> 12,
        g = g * this.r - b * this.n + 2048 >> 12,
        b = T,
        f[L] = u + y,
        f[L + 7] = u - y,
        f[L + 1] = m + b,
        f[L + 6] = m - b,
        f[L + 2] = p + g,
        f[L + 5] = p - g,
        f[L + 3] = d + v,
        f[L + 4] = d - v) : (T = this.l * x + 512 >> 10,
        f[L] = T,
        f[L + 1] = T,
        f[L + 2] = T,
        f[L + 3] = T,
        f[L + 4] = T,
        f[L + 5] = T,
        f[L + 6] = T,
        f[L + 7] = T);
    for (var z = 0; z < 8; ++z)
        x = f[z],
        0 != ((w = f[z + 8]) | (k = f[z + 16]) | (C = f[z + 24]) | (P = f[z + 32]) | (I = f[z + 40]) | (M = f[z + 48]) | (S = f[z + 56])) ? (m = (u = 4112 + ((u = this.l * x + 2048 >> 12) + (m = this.l * P + 2048 >> 12) + 1 >> 1)) - m,
        T = (p = k) * this.o + (d = M) * this.s + 2048 >> 12,
        p = p * this.s - d * this.o + 2048 >> 12,
        d = T,
        b = (v = (v = this.h * (w - S) + 2048 >> 12) + (b = I) + 1 >> 1) - b,
        g = (y = (y = this.h * (w + S) + 2048 >> 12) + (g = C) + 1 >> 1) - g,
        T = v * this.a + y * this.i + 2048 >> 12,
        v = v * this.i - y * this.a + 2048 >> 12,
        y = T,
        T = g * this.n + b * this.r + 2048 >> 12,
        g = g * this.r - b * this.n + 2048 >> 12,
        (x = (u = u + d + 1 >> 1) + y) < 16 ? x = 0 : x >= 4080 ? x = 255 : x >>= 4,
        (w = (m = m + p + 1 >> 1) + (b = T)) < 16 ? w = 0 : w >= 4080 ? w = 255 : w >>= 4,
        (k = (p = m - p) + g) < 16 ? k = 0 : k >= 4080 ? k = 255 : k >>= 4,
        (C = (d = u - d) + v) < 16 ? C = 0 : C >= 4080 ? C = 255 : C >>= 4,
        (P = d - v) < 16 ? P = 0 : P >= 4080 ? P = 255 : P >>= 4,
        (I = p - g) < 16 ? I = 0 : I >= 4080 ? I = 255 : I >>= 4,
        (M = m - b) < 16 ? M = 0 : M >= 4080 ? M = 255 : M >>= 4,
        (S = u - y) < 16 ? S = 0 : S >= 4080 ? S = 255 : S >>= 4,
        D[c + z] = x,
        D[c + z + 8] = w,
        D[c + z + 16] = k,
        D[c + z + 24] = C,
        D[c + z + 32] = P,
        D[c + z + 40] = I,
        D[c + z + 48] = M,
        D[c + z + 56] = S) : (T = (T = this.l * x + 8192 >> 14) < -2040 ? 0 : T >= 2024 ? 255 : T + 2056 >> 4,
        D[c + z] = T,
        D[c + z + 8] = T,
        D[c + z + 16] = T,
        D[c + z + 24] = T,
        D[c + z + 32] = T,
        D[c + z + 40] = T,
        D[c + z + 48] = T,
        D[c + z + 56] = T)
  }
  g(e, t) {
    for (var r = t.blocksPerLine, n = t.blocksPerColumn, i = new Int16Array(64), a = 0; a < n; a++) {
      for (var s = 0; s < r; s++) {
        this.v(t, this.p(t, a, s), i)
      }
    }
    return t.blockData
  }

  _a(e) {
    for (var t = Math.ceil(e.samplesPerLine / 8 / e.maxH), r = Math.ceil(e.scanLines / 8 / e.maxV), n = 0; n < e.components.length; n++) {
        const X = e.components[n];
        const i = Math.ceil(Math.ceil(e.samplesPerLine / 8) * X.h / e.maxH)
          , a = Math.ceil(Math.ceil(e.scanLines / 8) * X.v / e.maxV)
          , s = t * X.h
          , o = 64 * (r * X.v) * (s + 1);
        X.blockData = new Int16Array(o),
        X.blocksPerLine = i,
        X.blocksPerColumn = a
    }
    e.mcusPerLine = t,
    e.mcusPerColumn = r
  }

  d(r, n, i, a, s, o, l, h, f, m=!1) {
    var d = i.mcusPerLine
      , v = i.progressive;
    const g = n;
    let y = 0
      , x = 0;
    const w = () => {
        if (x > 0)
            return y >> --x & 1;
        if (255 === (y = r[n++])) {
            var e = r[n++];
            if (e) {
                if (220 === e && m) {
                    const e = this.c(r, n += 2);
                    if (n += 2,
                    e > 0 && e !== i.scanLines)
                        throw ("Found DNL marker (0xFFDC) while parsing scan data",e)
                } else if (217 === e) {
                    if (m) {
                        const e = 8 * T;
                        if (e > 0 && e < i.scanLines / 10)
                            throw ("Found EOI marker (0xFFD9) while parsing scan data, possibly caused by incorrect `scanLines` parameter",e)
                    }
                    throw ("Found EOI marker (0xFFD9) while parsing scan data")
                }
                throw new Error(`unexpected marker ${(y << 8 | e).toString(16)}`)
            }
        }
        return x = 7,
        y >>> 7
    }
    const k = (e) => {
        for (var r = e; ; ) {
            switch (typeof (r = r[w()])) {
            case "number":
                return r;
            case "object":
                continue
            }
            throw new Error("invalid huffman sequence")
        }
    }
    const C = (e) => {
        for (var t = 0; e > 0; )
            t = t << 1 | w(),
            e--;
        return t
    }
    const P = (e) => {
        if (1 === e)
            return 1 === w() ? 1 : -1;
        var t = C(e);
        return t >= 1 << e - 1 ? t : t + (-1 << e) + 1
    }
    var I = 0;
    var M, S = 0;
    let T = 0;
    const A = (e, t, r, n, i) => {
        var a = r % d;
        T = (r / d | 0) * e.v + n;
        var s = a * e.h + i;
        t(e, this.p(e, T, s))
    }
    const D = (e, t, r) => {
        T = r / e.blocksPerLine | 0;
        var n = r % e.blocksPerLine;
        t(e, this.p(e, T, n))
    }
    var L, z, F, O, B, q, R = a.length;
    q = v ? 0 === o ? 0 === h ? (e, t) => {
        var r = k(e.huffmanTableDC)
          , n = 0 === r ? 0 : P(r) << f;
        e.blockData[t] = e.pred += n
    }
    : (e, t) => {
        e.blockData[t] |= w() << f
    }
    : 0 === h ? (t, r) => {
        if (I > 0)
            I--;
        else
            for (var n = o, i = l; n <= i; ) {
                var a = k(t.huffmanTableAC)
                  , s = 15 & a
                  , c = a >> 4;
                if (0 !== s) {
                    var h = this.e[n += c];
                    t.blockData[r + h] = P(s) * (1 << f),
                    n++
                } else {
                    if (c < 15) {
                        I = C(c) + (1 << c) - 1;
                        break
                    }
                    n += 16
                }
            }
    }
    : (r, n) => {
        for (var i, a, s = o, c = l, h = 0; s <= c; ) {
            const o = n + this.e[s]
              , c = r.blockData[o] < 0 ? -1 : 1;
            switch (S) {
            case 0:
                if (h = (a = k(r.huffmanTableAC)) >> 4,
                0 == (i = 15 & a))
                    h < 15 ? (I = C(h) + (1 << h),
                    S = 4) : (h = 16,
                    S = 1);
                else {
                    if (1 !== i)
                        throw new Error("invalid ACn encoding");
                    M = P(i),
                    S = h ? 2 : 3
                }
                continue;
            case 1:
            case 2:
                r.blockData[o] ? r.blockData[o] += c * (w() << f) : 0 == --h && (S = 2 === S ? 3 : 0);
                break;
            case 3:
                r.blockData[o] ? r.blockData[o] += c * (w() << f) : (r.blockData[o] = M << f,
                S = 0);
                break;
            case 4:
                r.blockData[o] && (r.blockData[o] += c * (w() << f))
            }
            s++
        }
        4 === S && 0 == --I && (S = 0)
    }
    : (t, r) => {
        var n = k(t.huffmanTableDC)
          , i = 0 === n ? 0 : P(n);
        t.blockData[r] = t.pred += i;
        for (var a = 1; a < 64; ) {
            var s = k(t.huffmanTableAC)
              , o = 15 & s
              , c = s >> 4;
            if (0 !== o) {
                var l = this.e[a += c];
                t.blockData[r + l] = P(o),
                a++
            } else {
                if (c < 15)
                    break;
                a += 16
            }
        }
    }
    ;
    var E, U, X, H, J = 0;
    for (U = 1 === R ? a[0].blocksPerLine * a[0].blocksPerColumn : d * i.mcusPerColumn; J <= U; ) {
        var _ = s ? Math.min(U - J, s) : U;
        if (_ > 0) {
            for (z = 0; z < R; z++)
                a[z].pred = 0;
            if (I = 0,
            1 === R)
                for (L = a[0],
                B = 0; B < _; B++)
                    D(L, q, J),
                    J++;
            else
                for (B = 0; B < _; B++) {
                    for (z = 0; z < R; z++)
                        for (X = (L = a[z]).h,
                        H = L.v,
                        F = 0; F < H; F++)
                            for (O = 0; O < X; O++)
                                A(L, q, J, F, O);
                    J++
                }
        }
        if (x = 0,
        !(E = this.b(r, n)))
            break;
        if (E.invalid) {
            console.warn(`decodeScan - ${_ > 0 ? "unexpected" : "excessive"} MCU data, current marker is: ${E.invalid}`),
            n = E.offset
        }
        if (!(E.marker >= 65488 && E.marker <= 65495))
            break;
        n += 2
    }
    return n - g
  }

  m(e, t) {
    for (var r, n, i = 0, a = [], s = 16; s > 0 && !e[s - 1]; )
        s--;
    a.push({
        children: [],
        index: 0
    });
    var o, c = a[0];
    for (r = 0; r < s; r++) {
        for (n = 0; n < e[r]; n++) {
            for ((c = a.pop()).children[c.index] = t[i]; c.index > 0; )
                c = a.pop();
            for (c.index++,
            a.push(c); a.length <= r; )
                a.push(o = {
                    children: [],
                    index: 0
                }),
                c.children[c.index] = o.children,
                c = o;
            i++
        }
        r + 1 < s && (a.push(o = {
            children: [],
            index: 0
        }),
        c.children[c.index] = o.children,
        c = o)
    }
    return a[0].children
  }

  p(e, t, r) {
    return 64 * ((e.blocksPerLine + 1) * t + r)
  }

  parseImageData(r, {dnlScanLines: n=null}={}) {
    const i = () => {
        const e = this.c(r, l);
        let t = (l += 2) + e - 2;
        var n = this.b(r, t, l);
        n && n.invalid && (console.warn("readDataBlock - incorrect length, current marker is: " + n.invalid),
        t = n.offset);
        var i = r.subarray(l, t);
        return l += i.length,
        i
    }
    var s, o, l = 0, h = null, f = null;
    let p = 0;
    var v = []
      , y = []
      , x = [];
    let w = this.c(r, l);
    l += 2;
    if (65496 !== w) {
      throw new Error("SOI not found");
    }
    w = this.c(r, l);
    l += 2;
    e: for (; 65497 !== w; ) {
        var k, C, P;
        switch (w) {
        case 65504:
        case 65505:
        case 65506:
        case 65507:
        case 65508:
        case 65509:
        case 65510:
        case 65511:
        case 65512:
        case 65513:
        case 65514:
        case 65515:
        case 65516:
        case 65517:
        case 65518:
        case 65519:
        case 65534:
            var I = i();
            65504 === w && 74 === I[0] && 70 === I[1] && 73 === I[2] && 70 === I[3] && 0 === I[4] && (h = {
                version: {
                    major: I[5],
                    minor: I[6]
                },
                densityUnits: I[7],
                xDensity: I[8] << 8 | I[9],
                yDensity: I[10] << 8 | I[11],
                thumbWidth: I[12],
                thumbHeight: I[13],
                thumbData: I.subarray(14, 14 + 3 * I[12] * I[13])
            }),
            65518 === w && 65 === I[0] && 100 === I[1] && 111 === I[2] && 98 === I[3] && 101 === I[4] && (f = {
                version: I[5] << 8 | I[6],
                flags0: I[7] << 8 | I[8],
                flags1: I[9] << 8 | I[10],
                transformCode: I[11]
            });
            break;
        case 65499:
            const M = this.c(r, l) + (l += 2) - 2;
            for (l; l < M; ) {
                var S = r[l++]
                  , T = new Uint16Array(64);
                if (S >> 4 == 0)
                    for (C = 0; C < 64; C++)
                        T[this.e[C]] = r[l++];
                else {
                    if (S >> 4 != 1)
                        throw new Error("DQT - invalid table spec");
                    for (C = 0; C < 64; C++)
                        T[this.e[C]] = this.c(r, l),
                        l += 2
                }
                v[15 & S] = T
            }
            break;
        case 65472:
        case 65473:
        case 65474:
            if (s)
                throw new Error("Only single frame JPEGs supported");
            l += 2,
            (s = {}).extended = 65473 === w,
            s.progressive = 65474 === w,
            s.precision = r[l++];
            const g = this.c(r, l);
            l += 2,
            s.scanLines = n || g,
            s.samplesPerLine = this.c(r, l),
            l += 2,
            s.components = [],
            s.componentIds = {};
            var A, D = r[l++], L = 0, z = 0;
            for (k = 0; k < D; k++) {
                A = r[l];
                var F = r[l + 1] >> 4
                  , O = 15 & r[l + 1];
                L < F && (L = F),
                z < O && (z = O);
                var B = r[l + 2];
                P = s.components.push({
                    h: F,
                    v: O,
                    quantizationId: B,
                    quantizationTable: null
                }),
                s.componentIds[A] = P - 1,
                l += 3
            }
            s.maxH = L,
            s.maxV = z,
            this._a(s);
            break;
        case 65476:
            const V = this.c(r, l);
            for (l += 2,
            k = 2; k < V; ) {
                var q = r[l++]
                  , R = new Uint8Array(16)
                  , E = 0;
                for (C = 0; C < 16; C++,
                l++)
                    E += R[C] = r[l];
                var U = new Uint8Array(E);
                for (C = 0; C < E; C++,
                l++)
                    U[C] = r[l];
                k += 17 + E,
                (q >> 4 == 0 ? x : y)[15 & q] = this.m(R, U)
            }
            break;
        case 65501:
            o = this.c(r, l += 2),
            l += 2;
            break;
        case 65498:
            const Z = 1 == ++p && !n;
            l += 2;
            var X, H = r[l++], J = [];
            for (k = 0; k < H; k++) {
                const e = r[l++];
                var _ = s.componentIds[e];
                (X = s.components[_]).index = e;
                var N = r[l++];
                X.huffmanTableDC = x[N >> 4],
                X.huffmanTableAC = y[15 & N],
                J.push(X)
            }
            const Y = r[l++];
            const G = r[l++];
            const W = r[l++];
            const Q = this.d(r, l, s, J, o, Y, G, W >> 4, 15 & W, Z);
            l += Q
            break;
        case 65500:
            l += 4;
            break;
        case 65535:
            255 !== r[l] && l--;
            break;
        default:
            const j = this.b(r, l - 2, l - 3);
            if (j && j.invalid) {
                console.warn("JpegImage.parse - unexpected data, current marker is: " + j.invalid),
                l = j.offset;
                break
            }
            if (l >= r.length - 1) {
                console.warn("JpegImage.parse - reached the end of the image data without finding an EOI marker (0xFFD9).");
                break e
            }
            throw new Error("JpegImage.parse - unknown marker: " + w.toString(16))
        }
        w = this.c(r, l),
        l += 2
    }
    for (this.width = s.samplesPerLine,
    this.height = s.scanLines,
    this.jfif = h,
    this.adobe = f,
    this.components = [],
    k = 0; k < s.components.length; k++) {
        var V = v[(X = s.components[k]).quantizationId];
        V && (X.quantizationTable = V),
        this.components.push({
            index: X.index,
            output: this.g(0, X),
            scaleX: X.h / s.maxH,
            scaleY: X.v / s.maxV,
            blocksPerLine: X.blocksPerLine,
            blocksPerColumn: X.blocksPerColumn
        })
    }
    this.numComponents = this.components.length
  }
}

export { JpegImage };