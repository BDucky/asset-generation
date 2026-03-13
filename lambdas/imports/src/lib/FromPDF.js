/* eslint-disable no-empty */
/* eslint-disable no-constant-condition */
/* eslint-disable no-redeclare */
/* eslint-disable @typescript-eslint/no-empty-function */
import { UDOC } from './UDOC';
import { FromPS } from './FromPS';

const FromPDF = function FromPDF() {};

FromPDF.indexOfXref = function(p) {
    var a = p.length - 3;
    while (FromPS.B.readASCII(p, a, 3) != "%%E")
        a--;
    while (p[a - 1] == 37)
        a--;
    var V = a;
    a--;
    while (FromPS.isEOL(p[a]) || p[a] == 32)
        a--;
    while (!FromPS.isEOL(p[a]) && p[a] != 32)
        a--;
    a++;
    var R = parseInt(FromPS.B.readASCII(p, a, V - a));
    if (isNaN(R))
        throw "no xref";
    return R
};
FromPDF.Parse = function(p, a, callback) {
    p = new Uint8Array(p);
    var V = 0;
    while (p[V] == 32)
        V++;
    if (V != 0)
        p = new Uint8Array(p.buffer,p.byteOffset + V,p.length - V);
    var R = FromPDF.indexOfXref(p)
      , d = []
      , k = FromPDF.readXrefTrail(p, R, d)
      , J = -1;
    for (var n = 0; n < d.length; n++)
        if (d[n] == null)
            J = n;
    if (k == null || J != -1 || typeof k["/Root"] != "object") {
        console.error("PDF is broken, trying to rebuild");
        while (d.length != 0)
            d.pop();
        k = FromPDF.brokenXrefTrail(p, d)
    }
    if (k["/Encrypt"]) {
        console.error("Encrypted PDFs are not supported yet.");
        return
    }
    var m = {
        buff: p,
        off: 0
    }
      , L = k["/Root"];
    if (L.typ == "ref")
        k["/Root"] = FromPDF.getIndirect(L.ind, L.gen, m, d);
    var S = k["/Root"]["/Pages"];
    if (S && S.typ == "ref")
        k["/Root"]["/Pages"] = FromPDF.getIndirect(S.ind, S.gen, m, d);
    if (k["/Root"]["/Type"] == "/Pages")
        k["/Root"] = {
            "/Pages": k["/Root"]
        };
    var f = [k["/Root"]["/Pages"]];
    while (f.length != 0) {
        var q = f.pop();
        if (q["/Kids"]) {
            var o = q["/Kids"];
            for (var n = 0; n < o.length; n++) {
                if (o[n].typ == "ref")
                    o[n] = FromPDF.getIndirect(o[n].ind, o[n].gen, m, d);
                FromPDF.solveIndirects(o[n], m, d, 0);
                f.push(o[n])
            }
        }
    }
    var E = Date.now();
    FromPDF.render(k["/Root"], a, k);
    a.Done(callback)
};
FromPDF.solveIndirects = function(p, a, V, R) {
    if (R > 50)
        return;
    if (typeof p == "object")
        for (var d in p)
            if (d.startsWith("/")) {
                if (p[d] && p[d].typ == "ref" && V[p[d].ind])
                    p[d] = FromPDF.getIndirect(p[d].ind, p[d].gen, a, V);
                FromPDF.solveIndirects(p[d], a, V, R + 1)
            }
};
FromPDF.render = function(p, a, V) {
    var R = "CS cs SCN scn SC sc sh Do gs ID EI cm y v B B* BT ET ETQ Tj TJ Tf Tm Td T* Tc Tw Tz TL Tr Ts MP DP BMC BDC EMC BX EX ri TRGR trgr _reset_".split(" ")
      , d = {
        J: "setlinecap",
        j: "setlinejoin",
        w: "setlinewidth",
        d: "setdash",
        M: "setmiterlimit",
        i: "setflat",
        q: "gsave",
        Q: "grestorePDF",
        m: "moveto",
        l: "lineto",
        c: "curveto",
        h: "closepath",
        re: "_drawRect_",
        W: "clip",
        "W*": "eoclip",
        f: "fill",
        F: "fill",
        "f*": "eofill",
        S: "stroke",
        b: "h B",
        "b*": "h B*",
        n: "newpath",
        RG: "/DeviceRGB  CS SCN",
        rg: "/DeviceRGB  cs scn",
        G: "/DeviceGray CS SCN",
        g: "/DeviceGray cs scn",
        K: "/DeviceCMYK CS SCN",
        k: "/DeviceCMYK cs scn",
        TD: "dup neg TL Td",
        "\"": "exch Tc exch Tw '",
        "'": "T* Tj",
        s: "h S",
        BI: "/BI"
    }
      , J = 0;
    d = FromPS.makeProcs(d);
    var k = [p["/Pages"]];
    while (k.length != 0) {
        var n = k.pop();
        if (n["/Kids"]) {
            var W = n["/Kids"];
            for (var m = W.length - 1; m >= 0; m--)
                k.push(W[m]);
            continue
        }
        var L = n["/MediaBox"];
        if (L == null)
            L = p["/Pages"]["/MediaBox"];
        if (L == null)
            L = n["/Parent"]["/MediaBox"];
        J += (L[2] - L[0]) * (L[3] - L[1])
    }
    var k = [p["/Pages"]]
      , S = -1
      , f = [-1e9, 1e9];
    while (k.length != 0) {
        var n = k.pop();
        if (n["/Kids"]) {
            var W = n["/Kids"];
            for (var m = W.length - 1; m >= 0; m--)
                k.push(W[m]);
            continue
        }
        S++;
        if (S < f[0])
            continue;
        if (n["/Resources"] == null)
            n["/Resources"] = p["/Pages"]["/Resources"];
        if (n["/Resources"] == null)
            n["/Resources"] = n["/Parent"]["/Resources"];
        var q = n["/Contents"];
        if (q == null)
            continue;
        if (q.length == null)
            q = [q];
        var o = p["/Pages"]["/Rotate"];
        if (o == null)
            o = n["/Rotate"];
        var E = o != null && (o + 36e3) % 360 == 90
          , L = n["/MediaBox"];
        if (L == null)
            L = p["/Pages"]["/MediaBox"];
        if (L == null)
            L = n["/Parent"]["/MediaBox"];
        if (E)
            L = [L[0], L[1], L[3], L[2]];
        var z = FromPS._getEnv(L);
        z.pgOpen = !0;
        var $ = []
          , Q = []
          , H = FromPS._getDictStack(R, d)
          , K = [];
        if (E) {
            UDOC.M.rotate(z.gst.ctm, Math.PI / 2);
            UDOC.M.translate(z.gst.ctm, 0, L[3])
        }
        a.StartPage(L[0], L[1], L[2], L[3], J);
        if (V["/Encrypt"]) {
            if (k.length == 0)
                console.error("Encrypted PDF is not supported yet.")
        } else
            for (var h = 0; h < q.length; h++) {
                if (q[h].buff == null || q[h]["/Length"] == 0)
                    continue;
                if (q[h]["/Type"] == "/XObject" && q[h]["/Subtype"] == "/Image") {
                    var r = q[h]
                      , A = z.gst
                      , Y = A.ctm;
                    A.ctm = [r["/Width"] / 3, 0, 0, r["/Height"] / 3, 0, 0];
                    FromPDF.putImage(r, A, a);
                    A.ctm = Y;
                    continue
                }
                var i = FromPS.GS(q[h])
                  , N = i.length - 1
                  , O = !0;
                while (i[N] == 0)
                    N--;
                i = new Uint8Array(i.buffer,i.byteOffset,N + 1);
                K.push({
                    typ: "file",
                    val: {
                        buff: i,
                        off: 0,
                        extra: n
                    }
                });
                while (O) {
                    O = FromPS.step(Q, H, K, $, z, a, FromPDF.operator)
                }
            }
        a.ShowPage();
        if (S >= f[1])
            break
    }
};
FromPDF.addCmd = function(p, a, V) {
    var R = p.length
      , d = new Uint8Array(R);
    for (var k = 0; k < R; k++)
        d[k] = p.charCodeAt(k);
    a.push({
        typ: "file",
        val: {
            buff: d,
            off: 0,
            extra: V
        }
    })
};
FromPDF._pushForm = function(p, a, V, R) {
    var d = FromPS.GS(a);
    if (d == null)
        return;
    var k = a["/Matrix"];
    if (V)
        FromPDF.addCmd("Q TRGR", p, a);
    if (R)
        FromPDF.addCmd("Q", p, a);
    if (k) {
        var J = k.slice(0);
        UDOC.M.invert(J);
        FromPDF.addCmd(J.join(" ") + " cm", p, a)
    }
    p.push({
        typ: "file",
        val: {
            buff: d,
            off: 0,
            extra: a
        }
    });
    if (k)
        FromPDF.addCmd(k.join(" ") + " cm", p, a);
    if (R)
        FromPDF.addCmd("q", p, a);
    if (V)
        FromPDF.addCmd("trgr q _reset_", p, a)
};
FromPDF.operator = function(p, a, V, R, d, k, J) {
    var n = k.gst
      , W = R.length - 1;
    while (R[W].typ != "file")
        W--;
    var m = R[W].val
      , L = m.extra["/Resources"];
    if (p == "Do") {
        var S = a.pop().val;
        if (L["/XObject"][S] == null)
            S = S.replace("_", "#5F");
        var f = L["/XObject"][S]
          , q = f["/Subtype"];
        if (q == "/Form") {
            var o = f["/Group"]
              , E = o && o["/S"] == "/Transparency" && (n.ca != 1 || n.bmode != "/Normal");
            if (f["/Resources"] == null)
                f["/Resources"] = L;
            FromPDF._pushForm(R, f, E)
        } else if (q == "/Image") {
            FromPDF.putImage(f, n, J)
        } else
            console.log("Unknown XObject", q)
    } else if (p == "trgr") {
        J.StartTGroup(n)
    } else if (p == "TRGR")
        J.EndTGroup();
    else if (p == "_reset_") {
        n.ca = n.CA = 1;
        n.bmode = "/Normal"
    } else if (p == "gs") {
        if (a.length == 0)
            return;
        var z = a.pop().val
          , $ = L["/ExtGState"][z];
        for (var Q in $) {
            var H = $[Q];
            if (Q == "/Type")
                continue;
            else if (Q == "/CA")
                n.CA = H;
            else if (Q == "/ca")
                n.ca = H;
            else if (Q == "/BM")
                n.bmode = H;
            else if (Q == "/LC")
                n.lcap = H;
            else if (Q == "/LJ")
                n.ljoin = H;
            else if (Q == "/LW")
                n.lwidth = H;
            else if (Q == "/ML")
                n.mlimit = H;
            else if (Q == "/SA")
                n.SA = H;
            else if (Q == "/OPM")
                n.OPM = H;
            else if (Q == "/AIS")
                n.AIS = H;
            else if (Q == "/OP")
                n.OP = H;
            else if (Q == "/op")
                n.op = H;
            else if (Q == "/SMask") {
                if (typeof H == "string")
                    n.SMask = H;
                else if (H["/G"]) {
                    var K = H["/G"]["/Resources"];
                    if (K) {
                        var r = K["/Shading"];
                        for (var A in r) {
                            r = r[A];
                            break
                        }
                        n.SMask = r
                    }
                } else
                    throw "e"
            } else if (Q == "/SM")
                n.SM = H;
            else if (Q == "/HT" || Q == "/TR") {} else
                console.log("Unknown gstate property: ", Q, H)
        }
    } else if (p == "ID") {
        var Y = {};
        while (!0) {
            var H = a.pop().val;
            if (H == "/BI")
                break;
            Y[a.pop().val] = H
        }
        m.off++;
        var i = Y["/W"]
          , N = Y["/H"]
          , O = Y["/F"]
          , x = i * N
          , l = new Uint8Array(x * 4)
          , I = Y["/CS"]
          , w = Y["/BPC"];
        if (I == null)
            I = "/G";
        var _ = m.off
          , j = m.buff;
        while (!FromPS.isWhite(j[_]) || j[_ + 1] != 69 || j[_ + 2] != 73 || !FromPS.isWhite(j[_ + 3]))
            _++;
        var M = j.slice(m.off, _);
        m.off += M.length;
        if (O && O != "/CCF") {
            var B = [];
            if (typeof O == "string")
                B = [O];
            else
                for (var y = 0; y < O.length; y++)
                    B.push(O[y].val);
            var ci = {
                buff: M,
                "/Filter": B
            };
            if (Y["/DP"]) {
                var a$ = ci["/DecodeParms"] = {}
                  , a4 = ["Predictor", "Columns", "Colors"];
                for (var y = 0; y < 3; y++)
                    if (Y["/DP"][a4[y]])
                        a$["/" + a4[y]] = Y["/DP"][a4[y]].val
            }
            M = FromPS.GS(ci);
            delete Y["/F"];
            delete Y["/DP"]
        }
        if (I == "/G") {
            var U = [0, 0, 0, 255, 255, 255]
              , aE = new Uint8Array(x * 4);
            if (Y["/ImageMask"] == !0)
                U.reverse();
            FromPDF.plteImage(M, 0, l, w == 1 ? U : null, i, N, w)
        } else if (I == "/RGB" && M.length == i * N * 3) {
            for (var y = 0; y < x; y++) {
                var ah = y * 3
                  , a0 = y * 4;
                l[a0] = M[ah];
                l[a0 + 1] = M[ah + 1];
                l[a0 + 2] = M[ah + 2];
                l[a0 + 3] = 255
            }
        } else if (I && I[0].typ != null) {
            FromPDF.plteImage(M, 0, l, I[3].val, i, N, w)
        } else
            l = M;
        J.PutImage(n, l, i, N)
    } else if (p == "n" || p == "BT" || p == "EI") {} else if (p == "ET" || p == "ETQ") {
        n.font.Tm = [1, 0, 0, 1, 0, 0];
        n.font.Tlm = n.font.Tm.slice(0)
    } else if (p == "y" || p == "v") {
        var c8 = n.ctm.slice(0);
        UDOC.M.invert(c8);
        var Q = UDOC.M.multPoint(c8, n.cpos)
          , bA = a.pop().val
          , bH = a.pop().val
          , aA = a.pop().val
          , bl = a.pop().val;
        if (p == "y")
            UDOC.G.curveTo(n, bl, aA, bH, bA, bH, bA);
        else
            UDOC.G.curveTo(n, Q[0], Q[1], bl, aA, bH, bA)
    } else if (p == "B" || p == "B*") {
        J.Fill(n, p == "B*");
        J.Stroke(n);
        UDOC.G.newPath(n)
    } else if (p == "cm" || p == "Tm") {
        var c2 = [];
        for (var y = 0; y < 6; y++)
            c2.push(a.pop().val);
        c2.reverse();
        if (p == "cm") {
            UDOC.M.concat(c2, n.ctm);
            n.ctm = c2
        } else {
            n.font.Tm = c2;
            n.font.Tlm = c2.slice(0)
        }
    } else if (p == "Td" || p == "T*") {
        var aG = 0
          , aF = 0;
        if (p == "T*") {
            aG = 0;
            aF = -n.font.Tl
        } else {
            aF = a.pop().val;
            aG = a.pop().val
        }
        var cB = [1, 0, 0, 1, aG, aF];
        UDOC.M.concat(cB, n.font.Tlm);
        n.font.Tm = cB;
        n.font.Tlm = cB.slice(0)
    } else if (p == "Tf") {
        var bM = a.pop().val
          , cs = a.pop().val;
        n.font.Tf = cs;
        n.font.Tfs = bM
    } else if (p == "Tj" || p == "TJ") {
        var cc = a.pop();
        if (cc.typ == "string")
            cc = [cc];
        else
            cc = cc.val;
        var aa = n.font.Tf
          , cs = L["/Font"][aa];
        if (cs == null)
            cs = L["/Font"][aa.replace("_", "#5F")];
        var ch = R[0].val.extra["/Resources"]["/Font"];
        if (cs == null && ch)
            cs = ch[aa];
        if (cs == null && ch)
            for (var b7 in ch) {
                cs = ch[b7];
                break
            }
        if (cs == null || cs == "null")
            return;
        var aB = n.font.Tfs / 1e3
          , bq = function(cg, b8) {
            var aT = [1, 0, 0, 1, b8, 0];
            UDOC.M.concat(aT, cg.Tm);
            cg.Tm = aT
        };
        for (var y = 0; y < cc.length; y++) {
            if (cc[y].typ != "string") {
                if (y == 0)
                    bq(n.font, -aB * cc[y].val);
                continue
            }
            var a_ = FromPDF.getString(cc[y].val, cs);
            if (cc[y + 1] && cc[y + 1].typ != "string") {
                var b$ = cc[y + 1].val;
                a_[1] += -b$;
                if (-900 < b$ && b$ < -100)
                    a_[0] += " "
            }
            n.font.Tf = a_[2];
            J.PutText(n, a_[0], a_[1] / 1e3);
            n.font.Tf = aa;
            bq(n.font, aB * a_[1])
        }
    } else if (p == "Tc")
        n.font.Tc = a.pop().val;
    else if (p == "Tw")
        n.font.Tw = a.pop().val;
    else if (p == "Tz")
        n.font.Th = a.pop().val;
    else if (p == "TL")
        n.font.Tl = a.pop().val;
    else if (p == "Tr")
        n.font.Tmode = a.pop().val;
    else if (p == "Ts")
        n.font.Trise = a.pop().val;
    else if (p == "CS" || p == "cs") {
        var I = a.pop().val;
        if (p == "CS")
            n.sspace = I;
        else
            n.space = I
    } else if (p == "SCN" || p == "scn" || p == "SC" || p == "sc") {
        var ae = p == "SCN" || p == "SC", bh = ae ? n.sspace : n.space, I, cy = null, cd = L ? L["/ColorSpace"] : null;
        if (cd != null && cd[bh] != null) {
            if (cd[bh][1] && cd[bh][1]["/Alternate"])
                I = cd[bh][1]["/Alternate"];
            else
                I = typeof cd[bh] == "string" ? cd[bh] : cd[bh][0]
        } else
            I = bh;
        if (I == "/DeviceN") {
            var bW = cd[bh]
              , cw = bW[1].length;
            for (var y = 0; y < cw; y++)
                a.pop();
            cy = [1, 0, 0]
        } else if (I == "/Lab" || I == "/DeviceRGB" || I == "/CalRGB" || I == "/ICCBased" && cd[bh][1]["/N"] == 3) {
            cy = [a.pop().val, a.pop().val, a.pop().val];
            cy.reverse()
        } else if (I == "/DeviceCMYK" || I == "/ICCBased" && cd[bh][1]["/N"] == 4) {
            var aV = [a.pop().val, a.pop().val, a.pop().val, a.pop().val];
            aV.reverse();
            cy = UDOC.C.cmykToRgb(aV)
        } else if (I == "/DeviceGray" || I == "/CalGray" || I == "/ICCBased" && cd[bh][1]["/N"] == 1) {
            var ct = FromPS.nrm(a.pop().val);
            cy = [ct, ct, ct]
        } else if (I == "/Separation") {
            cy = FromPS._readSeparation(cd[bh], a.pop().val)
        } else if (I == "/Indexed") {
            var U = FromPDF.getPalette(cd[bh])
              , bV = a.pop().val * 3;
            cy = [U[bV] / 255, U[bV + 1] / 255, U[bV + 2] / 255]
        } else if (I == "/Pattern") {
            var aR = L["/Pattern"][a.pop().val]
              , aX = aR["/PatternType"];
            if (aX == 1) {
                // console.log("tile pattern");
                FromPDF._pushForm(R, aR, !1, !0);
                return
            }
            var au = aR["/Matrix"];
            if (au == null)
                au = [1, 0, 0, 1, 0, 0];
            var aH = n.SMask == "/None" ? null : n.SMask;
            cy = FromPS.getShadingFill(aR["/Shading"], au, aH);
            if (cy == null)
                cy = [0, 0, 0]
        } else {
            // console.log(bh, I, cd, L);
            cy = [1, 1, 1]
        }
        if (ae)
            n.COLR = cy;
        else
            n.colr = cy
    } else if (p == "sh") {
        var r = L["/Shading"][a.pop().val]
          , aH = n.SMask == "/None" ? null : n.SMask
          , bd = n.colr
          , ab = n.pth;
        n.pth = n.cpth;
        n.cpth = UDOC.G.rectToPath(k.bb);
        n.colr = r ? FromPS.getShadingFill(r, n.ctm.slice(0), aH) : null;
        if (n.colr == null)
            n.colr = [0, 0, 0];
        J.Fill(n);
        n.colr = bd;
        n.pth = ab
    } else if (p == "MP" || p == "BMC" || p == "ri") {
        a.pop()
    } else if (p == "DP" || p == "BDC") {
        a.pop();
        a.pop()
    } else if (p == "EMC" || p == "BX" || p == "EX") {} else
        throw "Unknown operator",
        p
};
FromPDF.putImage = function(p, a, V) {
    var R = p["/Width"], d = p["/Height"], k = p["/ColorSpace"], J = p["/SMask"], W = FromPDF.getImage(p), m = FromPDF.getJBIG2Glob(p), L, S;
    if (J && J["/Width"]) {
        var f = J["/Width"]
          , q = J["/Height"]
          , o = new Uint32Array(W.buffer.slice(W.byteOffset, W.byteOffset + 8));
        if ((f != R || q != d) && o[0] == o[1]) {
            var E = new Uint32Array(f * q);
            E.fill(o[0]);
            R = f;
            d = q;
            W = new Uint8Array(E.buffer)
        }
        if (f == R && q == d) {
            L = FromPDF.getImage(p["/SMask"]);
            S = FromPDF.getJBIG2Glob(p["/SMask"]);
            var z = J["/Decode"];
            if (z && z[0] == 1)
                for (var $ = 0; $ < L.length; $++)
                    L[$] = 255 - L[$]
        }
    }
    if (p["/ImageMask"] == !0) {
        L = W;
        S = m;
        W = new Uint8Array(R * d * 4);
        m = null;
        var Q = a.colr[0] * 255
          , H = a.colr[1] * 255
          , K = a.colr[2] * 255;
        for (var $ = 0; $ < R * d * 4; $ += 4) {
            W[$] = Q;
            W[$ + 1] = H;
            W[$ + 2] = K;
            W[$ + 3] = 255
        }
    }
    if (W && W.byteOffset != 0)
        W = W.slice(0);
    if (L && L.byteOffset != 0)
        L = L.slice(0);
    V.PutImage(a, W, R, d, L, m, S)
};
FromPDF.getJBIG2Glob = function(p) {
    var a = p;
    a = a["/DecodeParms"];
    if (a == null)
        return null;
    if (a.length != null)
        a = a[0];
    if (a == null)
        return null;
    a = a["/JBIG2Globals"];
    if (a == null)
        return null;
    return FromPS.GS(a)
};
FromPDF.getImage = function(p) {
    var a = p["/Width"]
      , V = p["/Height"]
      , R = a * V
      , d = FromPS.GS(p)
      , k = p["/Filter"]
      , J = p["/ColorSpace"]
      , W = p["/BitsPerComponent"]
      , m = p["/Matte"]
      , L = p.image;
    if (L == null) {
        var S = p["/Mask"];
        if (J && J[0] == "/Indexed") {
            var f = FromPDF.getPalette(J)
              , q = new Uint8Array(R * 4);
            FromPDF.plteImage(d, 0, q, f, a, V, W, S);
            L = q
        } else if (k == null && (J == null || J == "/DeviceGray")) {
            var f = [0, 0, 0, 255, 255, 255]
              , q = new Uint8Array(R * 4);
            if (p["/Decode"] && p["/Decode"][0] == 1) {
                f.reverse()
            }
            if (p["/ImageMask"] == !0)
                f.reverse();
            FromPDF.plteImage(d, 0, q, W == 1 ? f : null, a, V, W, S);
            L = q
        } else if (k == null && J && (J == "/DeviceCMYK" || J[0] == "/ICCBased" && J[1] && J[1]["/N"] == 4)) {
            var q = new Uint8Array(R * 4)
              , o = [0, 0, 0, 0];
            for (var E = 0; E < R; E++) {
                var z = E * 4;
                o[0] = d[z] * (1 / 255);
                o[1] = d[z + 1] * (1 / 255);
                o[2] = d[z + 2] * (1 / 255);
                o[3] = d[z + 3] * (1 / 255);
                var $ = UDOC.C.cmykToRgb(o);
                q[z] = ~~($[0] * 255 + .5);
                q[z + 1] = ~~($[1] * 255 + .5);
                q[z + 2] = ~~($[2] * 255 + .5);
                q[z + 3] = 255
            }
            L = q
        } else if (k == null) {
            var Q = Math.round(255 / ((1 << W) - 1))
              , H = Math.ceil(a * 3 * W / 8)
              , q = new Uint8Array(R * 4);
            q.fill(255);
            var Q = Math.round(255 / ((1 << W) - 1));
            for (var K = 0; K < V; K++) {
                var h = H * K;
                for (var A = 0; A < a; A++) {
                    var z = (K * a + A) * 4
                      , i = 3 * A;
                    q[z] = FromPDF.getBitNum(d, h, i, W) * Q;
                    q[z + 1] = FromPDF.getBitNum(d, h, i + 1, W) * Q;
                    q[z + 2] = FromPDF.getBitNum(d, h, i + 2, W) * Q
                }
            }
            L = q
        } else {
            L = d
        }
        if (m && m.join("") != "000") {
            var N = Math.round(m[0] * 255)
              , O = Math.round(m[1] * 255)
              , x = Math.round(m[2] * 255);
            for (var E = 0; E < L.length; E += 4) {
                L[E] = Math.max(L[E], N);
                L[E + 1] = Math.max(L[E + 1], O);
                L[E + 2] = Math.max(L[E + 2], x)
            }
        }
        p.image = L
    }
    return L
};
FromPDF.getPalette = function(p) {
    var a;
    if (p[3].length != null) {
        var V = p[3];
        a = new Uint8Array(256 * 3);
        for (var R = 0; R < V.length; R++)
            a[R] = V.charCodeAt(R)
    } else
        a = FromPS.GS(p[3]);
    if (p[1] == "/DeviceCMYK" || p[1] && p[1][1] && p[1][1]["/N"] == 4) {
        var d = a
          , a = new Uint8Array(256 * 3);
        for (var R = 0; R < 256; R++) {
            var k = R << 2
              , J = k - R
              , n = UDOC.C.cmykToRgb([d[k] / 255, d[k + 1] / 255, d[k + 2] / 255, d[k + 3] / 255]);
            a[J] = n[0] * 255;
            a[J + 1] = n[1] * 255;
            a[J + 2] = n[2] * 255
        }
    }
    return a
};
FromPDF.plteImage = function(p, a, V, R, d, k, J, W) {
    var m = Math.round(255 / ((1 << J) - 1))
      , L = Math.ceil(d * J / 8);
    for (var S = 0; S < k; S++) {
        var f = a + L * S;
        for (var q = 0; q < d; q++) {
            var o = FromPDF.getBitNum(p, f, q, J)
              , E = S * d + q << 2;
            if (R) {
                var z = o * 3;
                V[E] = R[z];
                V[E + 1] = R[z + 1];
                V[E + 2] = R[z + 2]
            } else {
                var $ = o * m;
                V[E] = $;
                V[E + 1] = $;
                V[E + 2] = $
            }
            V[E + 3] = 255;
            if (W && W[0] <= o && o <= W[1])
                V[E + 3] = 0
        }
    }
};
FromPDF.getBitNum = function(p, a, V, R) {
    var d = 0;
    if (R == 8)
        d = p[a + V];
    else if (R == 4)
        d = p[a + (V >> 1)] >> (1 - (V & 1) << 2) & 15;
    else if (R == 2)
        d = p[a + (V >> 2)] >> (3 - (V & 3) << 1) & 3;
    else if (R == 1)
        d = p[a + (V >> 3)] >> (7 - (V & 7) << 0) & 1;
    return d
};
FromPDF.getString = function(p, a) {
    function V(M, B) {
        // console.log("approximating word widths");
        var y = 0
          , ci = .4;
        for (var H = 0; H < M.length; H++) {
            var l = M.charCodeAt(H);
            if (64 <= l && l <= 90)
                y += 1.3;
            else
                y++
        }
        if (B.indexOf("Courier") != -1)
            ci = .59;
        if (B == "Helvetica" || B == "Helvetica-Oblique")
            ci = .44;
        if (B == "Helvetica-Bold")
            ci = .46;
        return y * 1e3 * ci
    }
    var R = a["/Subtype"], d = "", k = 0, J = null, n = a["/ToUnicode"], W = a["/Encoding"], m = a, i;
    if (n != null && typeof n != "object")
        n = null;
    if (R == "/Type0")
        m = a["/DescendantFonts"][0];
    if (n != null)
        d = FromPDF.toUnicode(p, n);
    else if (W == "/WinAnsiEncoding")
        d = FromPDF.encFromMap(p, FromPDF._win1252);
    else if (W == "/MacRomanEncoding")
        d = FromPDF.encFromMap(p, FromPDF._macRoman);
    else if (R == "/Type0") {
        var L = 0
          , S = m["/CIDSystemInfo"]["/Ordering"];
        if (S == "Identity")
            L = 0;
        else if (S == "Japan1")
            L = 31;
        else if (S == "GB1")
            L = 31;
        else if (S == "CNS1")
            L = 31;
        else if (S == "Korea1")
            L = 31;
        else {
            console.log("unknown ordering", S);
            L = 0
        }
        for (var q = 0; q < p.length; q += 2) {
            var o = p[q] << 8 | p[q + 1];
            d += String.fromCharCode(o + L)
        }
    } else if (W != null && W["/Type"] == "/Encoding") {
        var E = W["/Differences"]
          , z = W["/BaseEncoding"]
          , $ = null
          , d = "";
        if (z == "/WinAnsiEncoding")
            $ = FromPDF._win1252;
        if (z == "/MacRomanEncoding")
            $ = FromPDF._macRoman;
        for (var H = 0; H < p.length; H++) {
            var K = p[H]
              , h = -5
              , r = !1;
            if (E)
                for (var q = 0; q < E.length; q++) {
                    if (typeof E[q] == "string") {
                        if (K == h) {
                            d += FromPDF.fromCName(E[q].slice(1));
                            r = !0;
                            break
                        }
                        h++
                    } else
                        h = E[q]
                }
            if (!r && $ != null) {
                var A = $.indexOf(K);
                if (A != -1)
                    K = String.fromCharCode($[A + 1]);
                d += String.fromCharCode(K)
            } else if (!r)
                d += String.fromCharCode(K)
        }
    } else {
        d = FromPS.readStr(p)
    }
    var Y = m["/FontDescriptor"]
      , N = ["", "2", "3"];
    for (var H = 0; H < 3; H++)
        if (Y && Y["/FontFile" + N[H]])
            i = "/FontFile" + N[H];
    if (Y) {
        if (Y.psName)
            J = Y.psName;
        else if (i) {
            var O = FromPS.GS(Y[i]);
            if (i != null && O && FromPS.B.readUint(O, 0) == 65536)
                J = Y.psName = FromPDF._psName(O)
        }
    }
    if (J == null && a["/BaseFont"])
        J = a["/BaseFont"].slice(1);
    if (J == null || J == "")
        J = "DejaVuSans";
    if (R == "/Type0") {
        var x = m["/W"];
        if (x && x.length == 0)
            x = null;
        if (x == null) {
            k = V(d, J)
        } else
            for (var H = 0; H < p.length; H += 2) {
                var l = p[H] << 8 | p[H + 1]
                  , I = !1;
                for (var q = 0; q < x.length; q += 2) {
                    var w = x[q]
                      , _ = x[q + 1];
                    if (_.length) {
                        if (0 <= l - w && l - w < _.length) {
                            k += _[l - w];
                            I = !0
                        }
                    } else {
                        if (w <= l && l <= _) {
                            k += x[q + 2];
                            I = !0
                        }
                        q++
                    }
                }
                if (!I)
                    k += x[1].length ? x[1][0] : x[2]
            }
    } else if (R == "/Type1" || R == "/Type3" || R == "/TrueType" || R == "/MMType1") {
        var j = a["/FirstChar"]
          , x = a["/Widths"];
        if (x)
            for (var H = 0; H < p.length; H++)
                k += x[p[H] - j];
        else {
            k = V(d, J)
        }
    } else
        throw "unknown font type";
    return [d, k, J]
};
FromPDF._psName = function(p) {
    var a = FromPS.B.readUshort
      , V = a(p, 4)
      , R = 0;
    for (var d = 0; d < V; d++) {
        var k = FromPS.B.readASCII(p, 12 + d * 16, 4)
          , J = FromPS.B.readUint(p, 12 + d * 16 + 8);
        if (k == "name") {
            R = J;
            break
        }
    }
    if (R == 0)
        return null;
    var n = a(p, R + 2)
      , m = R + 6
      , L = R + 6;
    for (var d = 0; d < n; d++) {
        var S = a(p, L), f = a(p, L + 2), q = a(p, L + 4), o = a(p, L + 6), E = a(p, L + 8), z = a(p, L + 10), $;
        L += 12;
        var H = m + n * 12 + z;
        if (f == 1 || f == 10 || f == 3 || S == 3 && f == 0) {
            $ = "";
            for (var K = 1; K < E; K += 2)
                $ += String.fromCharCode(p[H + K])
        } else if (f == 0 || f == 2)
            $ = FromPS.B.readASCII(p, H, E);
        if (o == 6 && $ != null && $.slice(0, 3) != "OTS")
            return $.replace(/\s/g, "")
    }
    return null
};
FromPDF.encFromMap = function(p, a) {
    var V = "";
    for (var R = 0; R < p.length; R++) {
        var d = p[R]
          , k = a.indexOf(d);
        if (k != -1)
            d = a[k + 1];
        V += String.fromCharCode(d)
    }
    return V
};
FromPDF._win1252 = [128, 8364, 130, 8218, 131, 402, 132, 8222, 133, 8230, 134, 8224, 135, 8225, 136, 710, 137, 8240, 138, 352, 139, 8249, 140, 338, 142, 381, 145, 8216, 146, 8217, 147, 8220, 148, 8221, 149, 8226, 150, 8211, 151, 8212, 152, 732, 153, 8482, 154, 353, 155, 8250, 156, 339, 158, 382, 159, 376];
FromPDF._macRoman = [128, 196, 129, 197, 130, 199, 131, 201, 132, 209, 133, 214, 134, 220, 135, 225, 136, 224, 137, 226, 138, 228, 139, 227, 140, 229, 141, 231, 142, 233, 143, 232, 144, 234, 145, 235, 146, 237, 147, 236, 148, 238, 149, 239, 150, 241, 151, 243, 152, 242, 153, 244, 154, 246, 155, 245, 156, 250, 157, 249, 158, 251, 159, 252, 160, 8224, 161, 176, 162, 162, 163, 163, 164, 167, 165, 8226, 166, 182, 167, 223, 168, 174, 169, 169, 170, 8482, 171, 180, 172, 168, 173, 9824, 174, 198, 175, 216, 176, 8734, 177, 177, 178, 8804, 179, 8805, 180, 165, 181, 181, 182, 8706, 183, 8721, 184, 8719, 185, 960, 186, 8747, 187, 170, 188, 186, 189, 937, 190, 230, 191, 248, 192, 191, 193, 161, 194, 172, 195, 8730, 196, 402, 197, 8776, 198, 8710, 199, 171, 200, 187, 201, 8230, 202, 160, 203, 192, 204, 195, 205, 213, 206, 338, 207, 339, 208, 8211, 209, 8212, 210, 8220, 211, 8221, 212, 8216, 213, 8217, 214, 247, 215, 9674, 216, 255, 217, 376, 218, 8260, 219, 8364, 220, 8249, 221, 8250, 222, 64257, 223, 64258, 224, 8225, 225, 183, 226, 8218, 227, 8222, 228, 8240, 229, 194, 230, 202, 231, 193, 232, 203, 233, 200, 234, 205, 235, 206, 236, 207, 237, 204, 238, 211, 239, 212, 240, 63743, 241, 210, 242, 218, 243, 219, 244, 217, 245, 305, 246, 710, 247, 732, 248, 175, 249, 728, 250, 729, 251, 730, 252, 184, 253, 733, 254, 731, 255, 711];
FromPDF.fromCName = function(p) {
    if (p == "f_f_i")
        return "ffi";
    if (p.length == 1)
        return p;
    if (p.slice(0, 3) == "uni")
        return String.fromCharCode(parseInt(p.slice(3), 16));
    var a = {
        space: 32,
        exclam: 33,
        quotedbl: 34,
        numbersign: 35,
        dollar: 36,
        percent: 37,
        ampersand: 38,
        quotesingle: 39,
        parenleft: 40,
        parenright: 41,
        asterisk: 42,
        plus: 43,
        comma: 44,
        hyphen: 45,
        period: 46,
        slash: 47,
        zero: 48,
        one: 49,
        two: 50,
        three: 51,
        four: 52,
        five: 53,
        six: 54,
        seven: 55,
        eight: 56,
        nine: 57,
        colon: 58,
        semicolon: 59,
        less: 60,
        equal: 61,
        at: 64,
        bracketleft: 91,
        bracketright: 93,
        underscore: 95,
        braceleft: 123,
        braceright: 125,
        dieresis: 168,
        circlecopyrt: 169,
        copyright: 169,
        registered: 174,
        degree: 176,
        plusminus: 177,
        mu: 181,
        periodcentered: 183,
        Eacute: 201,
        Adieresis: 196,
        adieresis: 228,
        Udieresis: 220,
        germandbls: 223,
        udieresis: 252,
        Odieresis: 214,
        agrave: 224,
        ntilde: 241,
        odieresis: 246,
        Cacute: 262,
        cacute: 263,
        Ccaron: 268,
        ccaron: 269,
        Dcroat: 272,
        dcroat: 273,
        Ecaron: 283,
        ecaron: 283,
        dotlessi: 305,
        Scaron: 352,
        scaron: 353,
        Tcaron: 356,
        tcaron: 357,
        Zcaron: 381,
        zcaron: 382,
        alpha: 945,
        phi: 966,
        endash: 8211,
        emdash: 8212,
        asteriskmath: 8727,
        quoteright: 8217,
        quotedblbase: 8222,
        ellipsis: 8230,
        quotedblleft: 8220,
        quotedblright: 8221,
        bullet: 8226,
        minus: 8706,
        fi: 64257,
        fl: 64258
    }
      , V = a[p];
    if (V == null) {
        if (p.charAt(0) != "g")
            console.log("unknown character " + p);
        return p
    }
    return String.fromCharCode(V)
};
FromPDF.toUnicode = function(p, a) {
    var V = a.cmap, R = "", d;
    if (V == null) {
        var k = {
            buff: FromPS.GS(a),
            off: 0
        }
          , J = []
          , n = FromPS._getDictStack({})
          , W = [{
            typ: "file",
            val: k
        }]
          , m = []
          , L = FromPS._getEnv([0, 0, 1, 1])
          , S = !0;
        L.pgOpen = !0;
        while (S)
            S = FromPS.step(J, n, W, m, L, null, FromPS.operator, !0);
        V = L.res.CMap.val;
        a.cmap = V
    }
    for (var f in V) {
        V = V[f].val;
        break
    }
    var q = V.bfrange
      , o = V.bfchar
      , z = V.bpc;
    for (var $ = 0; $ < p.length; $ += z) {
        var H = p[$]
          , K = !1;
        if (z == 2)
            H = H << 8 | p[$ + 1];
        if (!K && q)
            for (var h = 0; h < q.length; h += 3) {
                var r = q[h]
                  , A = q[h + 1]
                  , Y = q[h + 2];
                if (r <= H && H <= A) {
                    if (r == A && Y == 0) {} else if (Y.length == null)
                        H += Y - r;
                    else
                        H = Y[H - r];
                    K = !0;
                    break
                }
            }
        if (!K && o)
            for (var h = 0; h < o.length; h += 2)
                if (o[h] == H) {
                    H = o[h + 1];
                    K = !0;
                    break
                }
        if (H > 65535)
            R += String.fromCharCode(H >>> 16);
        R += String.fromCharCode(H)
    }
    return R
};
FromPDF.brokenXrefTrail = function(p, a) {
    function V(q, o) {
        var E = o;
        while (48 <= q[o] && q[o] <= 57)
            o++;
        return FromPS.B.readASCII(q, E, o - E)
    }
    var R, d = p.length;
    for (var k = 0; k < d; k++) {
        if (FromPS.isEOL(p[k])) {
            var J = k;
            while (FromPS.isWhite(p[J]))
                J++;
            var n = V(p, J);
            if (n != "") {
                J += n.length;
                while (FromPS.isWhite(p[J]))
                    J++;
                var m = V(p, J);
                if (m != "") {
                    J += m.length;
                    while (FromPS.isWhite(p[J]))
                        J++;
                    if (FromPS.B.readASCII(p, J, 3) == "obj") {
                        var L = parseInt(n)
                          , S = parseInt(m);
                        a[L] = {
                            off: k + 1,
                            gen: S,
                            chr: "n"
                        };
                        k = J
                    }
                }
            } else if (p[J] == 116 && p[J + 1] == 114 && FromPS.B.readASCII(p, J, 7) == "trailer") {
                if (R == null)
                    R = FromPDF._readTrailer(p, J + 7, a)
            } else if (p[J] == 115 && p[J + 1] == 116 && FromPS.B.readASCII(p, J, 9) == "startxref") {
                J += 10;
                while (FromPS.isWhite(p[J]))
                    J++;
                var f = parseInt(V(p, J));
                if (f != 0 && R == null)
                    R = FromPDF.readXrefTrail(p, f, a)
            }
        }
    }
    return R
};
FromPDF._readTrailer = function(p, a, V) {
    var R = {
        buff: p,
        off: a
    }
      , d = FromPDF.readObject(R, R, V);
    if (d["/Prev"])
        FromPDF.readXrefTrail(p, d["/Prev"], V);
    return d
};
FromPDF.readXrefTrail = function(p, a, V) {
    var R = FromPS.B.readASCII(p, a, 4);
    if (R == "xref") {
        var d = a + 4;
        if (p[d] == 13)
            d++;
        if (p[d] == 10)
            d++;
        while (!0) {
            if (FromPS.B.readASCII(p, d, 7) == "trailer") {
                d += 7;
                if (p[d] == 13)
                    d++;
                if (p[d] == 10)
                    d++;
                break
            }
            var k = d;
            while (!FromPS.isEOL(p[d]))
                d++;
            var J = FromPS.B.readASCII(p, k, d - k);
            J = J.split(" ");
            var n = parseInt(J[0])
              , W = parseInt(J[1]);
            if (p[d] == 13)
                d++;
            if (p[d] == 10)
                d++;
            for (var m = 0; m < W; m++) {
                var L = n + m;
                if (V[L] == null)
                    V[L] = {
                        off: parseInt(FromPS.B.readASCII(p, d, 10)),
                        gen: parseInt(FromPS.B.readASCII(p, d + 11, 5)),
                        chr: FromPS.B.readASCII(p, d + 17, 1),
                        val: null,
                        opn: !1
                    };
                if (p[d + 16] != 32)
                    return null;
                d += 20
            }
        }
        return FromPDF._readTrailer(p, d, V)
    } else {
        var d = a
          , S = d + 32;
        while (d < S && FromPS.B.readASCII(p, d, 2) != "<<")
            d++;
        if (FromPS.B.readASCII(p, d, 2) == "<<") {
            var f = {
                buff: p,
                off: d
            }
              , o = FromPDF.readObject(f, f, null, !0)
              , E = 0
              , z = FromPS.GS(o)
              , $ = o["/W"]
              , Q = o["/Index"]
              , H = []
              , m = 0;
            if (z == null)
                return null;
            if (Q) {
                for (m = 0; m < Q.length; m += 2) {
                    for (var K = 0; K < Q[m + 1]; K++)
                        H.push(Q[m] + K)
                }
            }
            m = 0;
            while (E < z.length) {
                var h = FromPDF.getInt(z, E, $[0])
                  , d = 0
                  , i = 0
                  , N = "n";
                E += $[0];
                var A = FromPDF.getInt(z, E, $[1]);
                E += $[1];
                var Y = FromPDF.getInt(z, E, $[2]);
                E += $[2];
                if (h == 0) {
                    d = A;
                    i = Y;
                    N = "f"
                }
                if (h == 1) {
                    d = A;
                    i = Y;
                    N = "n"
                }
                if (h == 2) {
                    d = A;
                    i = Y;
                    N = "s"
                }
                V[Q ? H[m] : m] = {
                    off: d,
                    gen: i,
                    chr: N,
                    val: null,
                    opn: !1
                };
                m++
            }
            if (o["/Prev"])
                FromPDF.readXrefTrail(p, o["/Prev"], V);
            if (o["/Encrypt"])
                return o;
            var O = {
                buff: p,
                off: 0
            }
              , x = ["/Root", "/Info"];
            for (m = 0; m < x.length; m++) {
                var l = x[m]
                  , I = o[l];
                if (I && I.typ == "ref")
                    o[l] = FromPDF.getIndirect(I.ind, I.gen, O, V)
            }
            return o
        } else
            return null
    }
};
FromPDF.getInt = function(p, V, R) {
    if (R == 0)
        return 0;
    if (R == 1)
        return p[V];
    if (R == 2)
        return p[V] << 8 | p[V + 1];
    if (R == 3)
        return p[V] << 16 | p[V + 1] << 8 | p[V + 2];
    if (R == 4)
        return p[V] << 24 | p[V + 1] << 16 | p[V + 2] << 8 | p[V + 3];
    while (R > 4) {
        R--;
        V++
    }
    return p[V] << 24 | p[V + 1] << 16 | p[V + 2] << 8 | p[V + 3]
};
FromPDF.getIndirect = function(p, a, V, R) {
    var d = R[p], n;
    if (d.chr == "f")
        return null;
    if (d.val != null)
        return d.val;
    if (d.opn)
        return {
            typ: "ref",
            ind: p,
            gen: a
        };
    d.opn = !0;
    var k = V.off;
    if (d.chr == "s") {
        var m = FromPDF.getIndirect(d.off, d.gen, V, R)
          , L = {
            buff: FromPS.GS(m),
            off: 0
        }
          , S = 0
          , f = 0;
        while (S != p) {
            S = FromPS.getFToken(L).val;
            f = FromPS.getFToken(L).val
        }
        L.off = f + m["/First"];
        n = FromPDF.readObject(L, V, R)
    } else {
        V.off = d.off;
        var q = FromPS.getFToken(V);
        if (q.val != "<<") {
            var o = FromPS.getFToken(V)
              , E = FromPS.getFToken(V)
        } else
            V.off -= 2;
        n = FromPDF.readObject(V, V, R, !0)
    }
    d.val = n;
    V.off = k;
    d.opn = !1;
    return n
};
FromPDF.readObject = function(p, a, V, R) {
    var d = FromPS.getFToken(p);
    if (d.typ == "integer") {
        var k = p.off
          , J = FromPS.getFToken(p);
        if (J && J.typ == "integer") {
            FromPS.skipWhite(p);
            if (p.buff[p.off] == 82) {
                p.off++;
                if (V && V[d.val])
                    return FromPDF.getIndirect(d.val, J.val, a, V);
                else
                    return {
                        typ: "ref",
                        ind: d.val,
                        gen: J.val
                    }
            }
        }
        p.off = k
    }
    if (d.val == "<<")
        return FromPDF.readDict(p, a, V, R);
    if (d.val == "[")
        return FromPDF.readArra(p, a, V);
    if (d.typ == "string") {
        var n = "";
        for (var W = 0; W < d.val.length; W++)
            n += String.fromCharCode(d.val[W]);
        return n
    }
    if (d.typ == "name" && d.val == ">>") {
        // console.log(JSON.stringify(PUtils.readASCII(p.buff, p.off - 32, 128)));
        // console.log(p.off);
        throw "e"
    }
    return d.val
};
FromPDF.readDict = function(p, a, V, R) {
    var d = {};
    while (!0) {
        var k = p.off
          , J = FromPS.getFToken(p);
        if (J.typ == "name" && J.val == ">>")
            break;
        p.off = k;
        var n = FromPDF.readObject(p, a, V)
          , W = FromPDF.readObject(p, a, V);
        d[n] = W
    }
    if (d["/Length"] != null && R) {
        var m = d["/Length"]
          , L = d["/Filter"];
        if (m.typ && m.typ == "ref")
            throw "e";
        var f = FromPS.getFToken(p);
        if (p.buff[p.off] == 32)
            p.off++;
        if (p.buff[p.off] == 13)
            p.off++;
        if (p.buff[p.off] == 10)
            p.off++;
        if (p.off + m > p.buff.length) {
            console.log("too big /Length of a stream", m, p.buff.length - p.off, p.off);
            m = p.buff.length - p.off
        }
        if (L) {
            L = typeof L == "string" ? [L] : L;
            if (L[0] == "/ASCII85Decode")
                while (p.buff[p.off + m - 2] != 126 || p.buff[p.off + m - 1] != 62)
                    m++
        }
        for (var q = 0; q < 32; q++) {
            var E = p.off + m - q;
            if (p.buff[E] != 101)
                continue;
            var z = FromPS.B.readASCII(p.buff, E, 9);
            if (z == "endstream") {
                m -= q;
                break
            }
        }
        d.buff = new Uint8Array(p.buff.buffer,p.buff.byteOffset + p.off,m);
        p.off += m;
        FromPS.getFToken(p)
    }
    return d
};
FromPDF.readArra = function(p, a, V) {
    var R = [];
    while (!0) {
        var d = p.off
          , k = FromPS.getFToken(p);
        if (k.typ == "name" && k.val == "]")
            return R;
        p.off = d;
        var J = FromPDF.readObject(p, a, V);
        R.push(J)
    }
};

export { FromPDF };
