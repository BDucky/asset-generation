/* eslint-disable no-undef */
/* eslint-disable no-self-assign */
/* eslint-disable no-empty */
/* eslint-disable no-constant-condition */
/* eslint-disable no-redeclare */
/* eslint-disable @typescript-eslint/no-empty-function */
import pako from 'pako';
import { UDOC } from './UDOC';

const FromPS = function FromPS() {};
FromPS.Parse = function(p, a) {
    p = new Uint8Array(p);
    var V = 0
      , k = null
      , J = null
      , z = !0;
    while (!(p[V] == 37 && p[V + 1] == 33))
        V++;
    var R = FromPS.B.readASCII(p, V, p.length - V)
      , d = R.split(/[\n\r]+/);
    for (var n = 0; n < d.length; n++) {
        var W = d[n].trim();
        if (W.charAt(0) == "%") {
            W = W.slice(1);
            while (W.charAt(0) == "%")
                W = W.slice(1);
            var m = W.split(":");
            if (m[0] == "BoundingBox") {
                k = m[1].trim().split(/[ ]+/).map(parseFloat)
            }
            if (W.indexOf("!PS-Adobe-3.0 EPSF-3.0") != -1)
                J = W;
            if (W.indexOf("!PS-Adobe-2.0 EPSF-1.2") != -1)
                J = W
        }
    }
    if (J == null || k == null)
        k = [0, 0, 595, 842];
    var L = []
      , S = FromPS._getDictStack([], {})
      , f = [{
        typ: "file",
        val: {
            buff: p,
            off: V
        }
    }]
      , q = []
      , o = FromPS._getEnv(k)
      , E = Date.now();
    while (z)
        z = FromPS.step(L, S, f, q, o, a);
    if (o.pgOpen)
        a.ShowPage();
    a.Done();
    console.log(Date.now() - E)
}
;
FromPS._getDictStack = function(p, a) {
    var V = "def undef known begin end currentfile currentdict currentpacking setpacking currentoverprint setoverprint currentglobal setglobal gcheck currentsystemparams setsystemparams currentuserparams setuserparams currentpagedevice setpagedevice currentflat currentlinewidth currentdash currentpoint currentscreen setscreen currenthalftone currentblackgeneration currentundercolorremoval currentcolortransfer internaldict dict string readstring readhexstring readline getinterval putinterval token array aload astore length maxlength matrix count mark counttomark cleartomark dictstack countdictstack makepattern makefont scalefont stringwidth setfont currentcolorspace setcolorspace setcolor _setHSB_ currentgray currentrgbcolor currentcmykcolor setlinewidth setstrokeadjust setflat setlinecap setlinejoin setmiterlimit setdash clip eoclip clippath pathbbox newpath stroke fill eofill shfill closepath flattenpath showpage print _drawRect_ moveto lineto curveto arc arcn show ashow xshow yshow xyshow widthshow awidthshow charpath cshow rmoveto rlineto rcurveto translate rotate scale concat concatmatrix invertmatrix currentmatrix defaultmatrix setmatrix limitcheck save restore clipsave cliprestore gsave grestore grestorePDF grestoreall usertime readtime flush flushfile readonly executeonly findresource resourcestatus defineresource undefineresource resourceforall image imagemask colorimage xcheck status cachestatus setcachelimit type if ifelse exec stopped stop dup exch copy roll index anchorsearch pop put get load where store repeat for forall pathforall loop exit bind cvi cvr cvs cvx cvn cvlit add sub mul div idiv bitshift mod exp atan neg abs floor ceiling round truncate sqrt ln sin cos srand rand == transform itransform dtransform idtransform eq ge gt le lt ne and or not filter begincmap endcmap begincodespacerange endcodespacerange beginbfrange endbfrange beginbfchar endbfchar".split(" ").concat(p)
      , R = "image colorimage repeat for forall loop".split(" ");
    for (var d = 0; d < R.length; d++)
        V.push(R[d] + "---");
    FromPS._myOps = FromPS.makeProcs({
        CIDSystemInfo: "/CIDSystemInfo",
        findfont: "/Font findresource",
        definefont: "/Font defineresource",
        undefinefont: "/Font undefineresource",
        selectfont: "exch findfont exch scalefont setfont",
        rectfill: "gsave newpath _drawRect_  fill   grestore",
        rectstroke: "gsave newpath _drawRect_  stroke grestore",
        rectclip: "newpath _drawRect_  clip newpath",
        setgray: "/DeviceGray setcolorspace setcolor",
        setrgbcolor: "/DeviceRGB  setcolorspace setcolor",
        sethsbcolor: "/DeviceRGB  setcolorspace _setHSB_",
        setcmykcolor: "/DeviceCMYK setcolorspace setcolor",
        setpattern: "/Pattern    setcolorspace setcolor"
    });
    for (var k in FromPS._myOps)
        V.push(k);
    var J = a
      , n = {}
      , m = {}
      , L = {}
      , S = {};
    n.systemdict = {
        typ: "dict",
        val: n
    };
    n.globaldict = {
        typ: "dict",
        val: m
    };
    n.userdict = {
        typ: "dict",
        val: L
    };
    n.statusdict = {
        typ: "dict",
        val: S
    };
    n.GlobalFontDirectory = n.SharedFontDirectory = {
        typ: "dict",
        val: {}
    };
    n.FontDirectory = {
        typ: "dict",
        val: {}
    };
    n.$error = {
        typ: "dict",
        val: {}
    };
    n.errordict = {
        typ: "dict",
        val: FromPS.makeProcs({
            handleerror: ""
        })
    };
    n.null = {
        typ: "null",
        val: null
    };
    n.true = {
        typ: "boolean",
        val: !0
    };
    n.false = {
        typ: "boolean",
        val: !1
    };
    n.product = {
        typ: "string",
        val: FromPS.makeStr("Photopea")
    };
    n.version = {
        typ: "string",
        val: [51]
    };
    n.languagelevel = {
        typ: "integer",
        val: 3
    };
    for (var d = 0; d < V.length; d++)
        n[V[d]] = {
            typ: "operator",
            val: V[d]
        };
    for (var f in J)
        n[f] = J[f];
    return [n, m, L]
}
;
FromPS._getEnv = function(p) {
    var a = {
        bb: p,
        gst: UDOC.getState(p),
        packing: !1,
        overprint: !1,
        global: !1,
        systemparams: {
            MaxPatternCache: {
                type: "integer",
                val: 5e3
            }
        },
        userparams: {},
        pagedevice: {
            PageSize: {
                typ: "array",
                val: [{
                    typ: "real",
                    val: p[2]
                }, {
                    typ: "real",
                    val: p[3]
                }]
            }
        },
        cmnum: 0,
        fnt: null,
        res: {},
        pgOpen: !1,
        funs: FromPS.makeProcs({
            blackgeneration: "",
            undercolorremoval: "pop 0"
        })
    }, V;
    V = "Font CIDFont CMap FontSet Form Pattern ProcSet Halftone ColorRendering IdiomSet InkParams TrapParams OutputDevice ControlLanguage Localization PDL HWOptions".split(" ");
    for (var R = 0; R < V.length; R++)
        a.res[V[R]] = {
            typ: "dict",
            val: {},
            maxl: 1e3
        };
    V = ["Encoding", "ColorSpace"];
    for (var R = 0; R < V.length; R++)
        a.res[V[R]] = {
            typ: "array",
            val: []
        };
    a.res.Category = {
        typ: "dict",
        val: a.res
    };
    a.res.ColorSpace.val = [{
        typ: "array",
        val: [{
            typ: "name",
            val: "/DeviceRGB"
        }]
    }, {
        typ: "array",
        val: [{
            typ: "name",
            val: "/DeviceCMYK"
        }]
    }, {
        typ: "array",
        val: [{
            typ: "name",
            val: "/DeviceGray"
        }]
    }];
    for (var R = 0; R < V.length; R++)
        a.res[V[R]] = {
            typ: "dict",
            val: {},
            maxl: 1e3
        };
    return a
}
;
FromPS.makeProcs = function(p) {
    var a = {};
    for (var V in p) {
        var R = p[V].replace(/  +/g, " ").split(" ");
        a[V] = {
            typ: "procedure",
            val: []
        };
        for (var d = 0; d < R.length; d++)
            a[V].val.push({
                typ: "name",
                val: R[d]
            })
    }
    return a
}
;
FromPS.addProc = function(p, a) {
    if (p.val.length == 0)
        return;
    if (p.typ != "procedure") {
        console.log(p);
        throw p.typ
    }
    a.push({
        typ: "procedure",
        val: p.val,
        off: 0
    })
}
;
FromPS.stepC = 0;
FromPS._f32 = new Float32Array(1);
FromPS.step = function(p, a, V, R, d, k, J, n) {
    var W = Date.now()
      , m = FromPS._f32
      , L = FromPS.getToken
      , S = d.gst
      , f = L(V, a)
      , E = !1;
    if (f == null)
        return !1;
    if (n && f.typ == "string" && FromPS.readStr(f.val) == "def")
        f = {
            typ: "operator",
            val: "def"
        };
    var q = f.typ
      , o = f.val;
    if (o == "NaN" || o == "INF")
        q = "integer";
    if (isNaN(S.cpos[0]))
        throw "e";
    if (E)
        console.log(f, p.slice(0));
    if ("integer real dict boolean string array procedure null file".split(" ").indexOf(q) != -1) {
        p.push(f);
        return !0
    }
    if (q != "name" && q != "operator")
        throw "e";
    if (o.charAt(0) == "/") {
        p.push(f)
    } else if (o == "undefined")
        return !0;
    else if (o.startsWith("II*"))
        return !1;
    else if (o == "{") {
        var z = []
          , $ = {
            typ: "procedure",
            val: []
        }
          , Q = L(V, a);
        while (!0) {
            if (Q.val == "{") {
                var H = {
                    typ: "procedure",
                    val: []
                };
                $.val.push(H);
                z.push($);
                $ = H
            } else if (Q.val == "}") {
                if (z.length == 0)
                    break;
                $ = z.pop()
            } else
                $.val.push(Q);
            Q = L(V, a)
        }
        p.push($)
    } else if (o == "[" || o == "<<")
        p.push({
            typ: "mark"
        });
    else if (o == "]" || o == ">>") {
        var K = [];
        while (p.length != 0) {
            var h = p.pop();
            if (h.typ == "mark")
                break;
            K.push(h)
        }
        K.reverse();
        if (o == "]")
            p.push({
                typ: "array",
                val: K
            });
        else {
            var r = {};
            for (var A = 0; A < K.length; A += 2)
                r[K[A].val.slice(1)] = K[A + 1];
            p.push({
                typ: "dict",
                val: r,
                maxl: 1e3
            })
        }
    } else {
        var Y = FromPS.getFromStacks(o, a);
        if (E)
            console.log("---", Y);
        if (Y == null) {
            if (n || o == "endstream")
                return !1;
            else {
                console.log("unknown operator", o, p, a);
                throw "e"
            }
        } else if (Y.typ == "procedure")
            FromPS.addProc(Y, V);
        else if ("array string dict null integer real boolean state name file".split(" ").indexOf(Y.typ) != -1)
            p.push(Y);
        else if (Y.typ == "operator") {
            var i = Y.val
              , N = "known if ifelse currentpacking setpacking dict dup begin end put bind def undef where pop get exec ge stop stopped cvr string not and".split(" ");
            if (FromPS._myOps[i]) {
                FromPS.addProc(FromPS._myOps[i], V)
            } else if (i == "flattenpath" || i == "limitcheck") {} else if (i == "def") {
                var O = p.pop()
                  , x = p.pop();
                if (x == null && n)
                    return !1;
                x = FromPS.getDKey(x);
                a[a.length - 1][x] = O
            } else if (i == "undef" || i == "known") {
                var l = FromPS.getDKey(p.pop())
                  , I = p.pop()
                  , w = I.val;
                if (i == "undef")
                    delete w[l];
                else
                    p.push({
                        typ: "boolean",
                        val: I.typ != "null" && w[l] != null
                    })
            } else if (i == "internaldict") {
                var _ = p.pop().val;
                p.push({
                    typ: "dict",
                    val: {},
                    maxl: 1e3
                })
            } else if (i == "dict") {
                var _ = p.pop().val;
                p.push({
                    typ: "dict",
                    val: {},
                    maxl: _
                })
            } else if (i == "string") {
                var _ = p.pop().val;
                p.push({
                    typ: "string",
                    val: new Array(_)
                })
            } else if (i == "readstring" || i == "readhexstring") {
                var j = p.pop()
                  , _ = j.val.length
                  , M = p.pop()
                  , B = FromPS.GetFile(M).val;
                if (i == "readstring") {
                    for (var A = 0; A < _; A++)
                        j.val[A] = B.buff[B.off + A];
                    B.off += _
                } else
                    FromPS.readHex(B, _, j.val);
                p.push(j, {
                    typ: "boolean",
                    val: !0
                })
            } else if (i == "readline") {
                var j = p.pop()
                  , B = FromPS.GetFile(p.pop()).val
                  , A = 0;
                if (FromPS.isEOL(B.buff[B.off]))
                    B.off++;
                while (A < j.val.length) {
                    var y = B.buff[B.off];
                    B.off++;
                    if (y == null)
                        throw "e";
                    if (FromPS.isEOL(y)) {
                        if (B.buff[B.off] == 10)
                            B.off++;
                        break
                    }
                    j.val[A] = y;
                    A++
                }
                p.push({
                    typ: "string",
                    val: j.val.slice(0, A)
                });
                p.push({
                    typ: "boolean",
                    val: !0
                })
            } else if (i == "getinterval") {
                var ci = p.pop().val
                  , a$ = p.pop().val
                  , a4 = p.pop()
                  , U = [];
                if (a4.typ == "string" || a4.typ == "array")
                    for (var A = 0; A < ci; A++)
                        U.push(a4.val[a$ + A]);
                else
                    throw "e";
                p.push({
                    typ: a4.typ,
                    val: U
                })
            } else if (i == "putinterval") {
                var a4 = p.pop()
                  , a$ = p.pop().val
                  , aE = p.pop();
                if (a$ + a4.val.length >= aE.val.length) {} else if (a4.typ == "string")
                    for (var A = 0; A < a4.val.length; A++)
                        aE.val[a$ + A] = a4.val[A];
                else
                    throw "e"
            } else if (i == "token") {
                var a4 = p.pop();
                if (a4.typ != "string")
                    throw "e";
                var K = [];
                for (var A = 0; A < a4.val.length; A++) {
                    var ah = a4.val[A];
                    if (ah == null)
                        break;
                    K.push(ah)
                }
                var a0 = {
                    buff: new Uint8Array(K),
                    off: 0
                }
                  , f = L([{
                    typ: "file",
                    val: a0
                }], a)
                  , c8 = [];
                for (var A = a0.off; A < K.length; A++)
                    c8.push(K[A]);
                p.push({
                    typ: "string",
                    val: c8
                }, f, {
                    typ: "boolean",
                    val: !0
                })
            } else if (i == "array") {
                var _ = p.pop().val;
                p.push({
                    typ: "array",
                    val: new Array(_)
                })
            } else if (i == "aload") {
                var h = p.pop()
                  , K = h.val;
                for (var A = 0; A < K.length; A++)
                    p.push(K[A]);
                p.push(h)
            } else if (i == "astore") {
                var h = p.pop()
                  , K = h.val;
                for (var A = 0; A < K.length; A++)
                    K[K.length - 1 - A] = p.pop();
                p.push(h)
            } else if (i == "length") {
                var h = p.pop()
                  , q = h.typ
                  , _ = 0;
                if (q == "array")
                    _ = h.val.length;
                else if (q == "procedure")
                    _ = h.val.length;
                else if (q == "dict")
                    _ = Object.keys(h.val).length;
                else if (q == "string")
                    _ = h.val.length;
                else {
                    console.log(h);
                    throw "e"
                }
                p.push({
                    typ: "integer",
                    val: _
                })
            } else if (i == "maxlength") {
                var bA = p.pop();
                p.push({
                    typ: "integer",
                    val: bA.maxl
                })
            } else if (i == "matrix") {
                p.push({
                    typ: "array",
                    val: FromPS.makeArr([1, 0, 0, 1, 0, 0], "real")
                })
            } else if (i == "count") {
                p.push({
                    typ: "integer",
                    val: p.length
                })
            } else if (i == "mark") {
                p.push({
                    typ: "mark"
                })
            } else if (i == "counttomark" || i == "cleartomark") {
                var bH = 0;
                while (bH < p.length && p[p.length - 1 - bH].typ != "mark")
                    bH++;
                if (i == "cleartomark")
                    for (var A = 0; A < bH + 1; A++)
                        p.pop();
                else
                    p.push({
                        typ: "integer",
                        val: bH
                    })
            } else if (i == "dictstack") {
                var K = p.pop();
                for (var A = 0; A < a.length; A++)
                    K.val[A] = {
                        typ: "dict",
                        val: a[A],
                        maxl: 1e3
                    };
                p.push(K)
            } else if (i == "countdictstack") {
                var aA = 0;
                for (var A = 0; A < p.length; A++)
                    if (p[A].typ == "dict")
                        aA++;
                p.push({
                    typ: "integer",
                    val: aA
                })
            } else if (i == "begin") {
                var h = p.pop()
                  , w = h.val;
                if (w == null || h.typ != "dict") {
                    console.log(h, a);
                    throw "e"
                }
                a.push(w)
            } else if (i == "end") {
                a.pop();
                if (a.length == 3 && n)
                    return !1
            } else if (i == "currentfile") {
                var bl;
                for (var A = V.length - 1; A >= 0; A--)
                    if (V[A].typ == "file") {
                        bl = V[A];
                        break
                    }
                p.push({
                    typ: "file",
                    val: bl.val
                })
            } else if (i == "currentdict") {
                var w = a[a.length - 1];
                p.push({
                    typ: "dict",
                    val: w,
                    maxl: 1e3
                })
            } else if ("currentpacking currentoverprint currentglobal currentsystemparams currentuserparams currentpagedevice".split(" ").indexOf(i) != -1) {
                var O = d[i.slice(7)];
                p.push({
                    typ: typeof O == "boolean" ? "boolean" : "dict",
                    val: O
                })
            } else if (i == "gcheck") {
                var c2 = p.pop();
                p.push({
                    typ: "boolean",
                    val: !1
                })
            } else if ("setpacking setoverprint setglobal setsystemparams setuserparams setpagedevice".split(" ").indexOf(i) != -1) {
                d[i.slice(3)] = p.pop().val
            } else if (i == "currentflat") {
                p.push({
                    typ: "real",
                    val: 1
                })
            } else if (i == "currentlinewidth") {
                p.push({
                    typ: "real",
                    val: S.lwidth
                })
            } else if (i == "currentdash") {
                p.push({
                    typ: "array",
                    val: FromPS.makeArr(S.dash, "integer")
                }, {
                    typ: "real",
                    val: S.doff
                })
            } else if (i == "currentpoint") {
                var aG = S.ctm.slice(0);
                UDOC.M.invert(aG);
                var aF = UDOC.M.multPoint(aG, S.cpos);
                p.push({
                    typ: "real",
                    val: aF[0]
                }, {
                    typ: "real",
                    val: aF[1]
                })
            } else if (i == "currentscreen") {
                p.push({
                    typ: "int",
                    val: 60
                }, {
                    typ: "real",
                    val: 0
                }, {
                    typ: "real",
                    val: 0
                })
            } else if (i == "setscreen") {
                p.pop();
                p.pop();
                p.pop()
            } else if (i == "currenthalftone") {
                p.push({
                    typ: "dict",
                    val: {},
                    maxl: 1e3
                })
            } else if (i == "currentblackgeneration" || i == "currentundercolorremoval") {
                p.push(d.funs[i.slice(7)])
            } else if (i == "currentcolortransfer") {
                for (var A = 0; A < 4; A++)
                    p.push(d.funs.blackgeneration)
            } else if (i == "findresource") {
                var cB = p.pop().val.slice(1), bM = p.pop(), l = bM.val.slice(1), cs;
                if (cB == "Font") {
                    d.res[cB].val[l] = {
                        typ: "dict",
                        val: {
                            FontType: {
                                typ: "integer",
                                val: 1
                            },
                            FontMatrix: {
                                typ: "array",
                                val: FromPS.makeArr([1, 0, 0, 1, 0, 0], "real")
                            },
                            FontName: bM,
                            FID: {
                                typ: "fontID",
                                val: Math.floor(Math.random() * 16777215)
                            },
                            Encoding: {
                                typ: "array",
                                val: []
                            },
                            FontBBox: {
                                typ: "array",
                                val: FromPS.makeArr([0, 0, 1, 1], "real")
                            },
                            PaintType: {
                                typ: "integer",
                                val: 0
                            }
                        }
                    }
                }
                if (cB == "Category" && l == "Generic")
                    cs = {
                        typ: "dict",
                        val: {},
                        maxl: 1e3
                    };
                else if ((cB == "ProcSet" || cB == "Procset") && l == "CIDInit")
                    cs = {
                        typ: "dict",
                        val: {},
                        maxl: 1e3
                    };
                else
                    cs = d.res[cB].val[l];
                if (cs == null)
                    throw "e";
                p.push(cs)
            } else if (i == "resourcestatus") {
                var cB = p.pop().val.slice(1)
                  , l = p.pop().val.slice(1)
                  , cs = d.res[cB].val[l];
                if (cs) {
                    p.push({
                        typ: "integer",
                        val: 1
                    });
                    p.push({
                        typ: "integer",
                        val: Object.keys(cs.val).length
                    })
                }
                p.push({
                    typ: "boolean",
                    val: cs != null
                })
            } else if (i == "defineresource") {
                var cB = p.pop().val.slice(1)
                  , cc = p.pop();
                if (p.length == 0)
                    return;
                var l = p.pop().val.slice(1);
                d.res[cB].val[l] = cc;
                p.push(cc)
            } else if (i == "undefineresource") {
                var cB = p.pop().val.slice(1)
                  , l = p.pop().val.slice(1);
                delete d.res[cB].val[l]
            } else if (i == "resourceforall") {
                var cB = p.pop().val.slice(1)
                  , aa = p.pop().val
                  , ch = p.pop()
                  , b7 = p.pop().val;
                if (b7.length != 1 || b7[0] != 42)
                    throw "e";
                var aB = d.res[cB].val;
                for (var l in aB) {
                    var j = aa.slice(0);
                    for (var A = 0; A < l.length; A++)
                        j[A] = l[A];
                    FromPS.addProc(ch, V);
                    FromPS.addProc({
                        typ: "procedure",
                        val: [{
                            typ: "string",
                            val: j
                        }]
                    }, V)
                }
            } else if (i == "image" || i == "colorimage") {
                var bq, a_, b$, ae, bh = 1, cy = !1, cd = [], top = p.pop();
                p.push(top);
                if (i == "image" && top.typ == "dict") {
                    var bW = p.pop().val;
                    bq = bW.Width.val;
                    a_ = bW.Height.val;
                    b$ = bW.BitsPerComponent.val;
                    ae = FromPS.readArr(bW.ImageMatrix.val);
                    bh = bW.NComponents ? bW.NComponents.val : 1;
                    cy = bW.MultipleDataSources ? bW.MultipleDataSources.val : !1;
                    cd = bW.DataSource.val;
                    if (bW.DataSource.typ == "file")
                        cd = [bW.DataSource]
                } else {
                    if (i == "colorimage") {
                        bh = p.pop().val;
                        cy = p.pop().val
                    }
                    if (cy) {
                        cd[2] = p.pop();
                        cd[1] = p.pop();
                        cd[0] = p.pop()
                    } else
                        cd = [p.pop()];
                    var ae = FromPS.readArr(p.pop().val)
                      , b$ = p.pop().val
                      , a_ = p.pop().val
                      , bq = p.pop().val
                }
                if (bh != 1 && bh != 3 && bh != 4)
                    throw "unsupported number of channels " + bh;
                if (b$ != 8)
                    throw "unsupported bits per channel: " + b$;
                var cw = new Uint8Array(bq * a_ * 4);
                for (var A = 0; A < cw.length; A++)
                    cw[A] = 255;
                V.push({
                    typ: "name",
                    val: i + "---",
                    ctx: [bq, a_, b$, ae, bh, cy, cw, 0, cd]
                });
                if (cd[0].typ == "procedure")
                    for (var A = 0; A < cd.length; A++)
                        FromPS.addProc(cd[A], V)
            } else if (i == "image---" || i == "colorimage---") {
                var aV = f.ctx
                  , bq = aV[0]
                  , a_ = aV[1]
                  , b$ = aV[2]
                  , ae = aV[3]
                  , bh = aV[4]
                  , cy = aV[5]
                  , cw = aV[6]
                  , ct = aV[7]
                  , cd = aV[8]
                  , bV = 0;
                if (cy) {
                    for (A = 0; A < bh; A++) {
                        var aR = cd[A];
                        if (aR.typ == "procedure")
                            aR = p.pop().val;
                        else
                            aR = aR.val;
                        bV = aR.length;
                        if (bh == 4)
                            for (var aX = 0; aX < bV; aX++)
                                cw[(ct + aX) * 4 + 3 - A] = aR[aX];
                        if (bh == 3)
                            for (var aX = 0; aX < bV; aX++)
                                cw[(ct + aX) * 4 + 2 - A] = aR[aX]
                    }
                } else {
                    var aR;
                    if (cd[0].typ == "file")
                        aR = FromPS.GetFile(cd[0]).val.buff;
                    else
                        aR = p.pop().val;
                    bV = Math.floor(aR.length / 3);
                    for (var aX = 0; aX < bV; aX++) {
                        var au = aX * 3
                          , aH = (ct + aX) * 4;
                        cw[aH + 0] = aR[au + 0];
                        cw[aH + 1] = aR[au + 1];
                        cw[aH + 2] = aR[au + 2]
                    }
                }
                ct += bV;
                FromPS.checkPageStarted(d, k);
                if (ct == bq * a_) {
                    var bd = 1 / 255;
                    if (S.space == "/DeviceCMYK")
                        for (var A = 0; A < cw.length; A += 4) {
                            var ab = [cw[A] * bd, cw[A + 1] * bd, cw[A + 2] * bd, cw[A + 3] * bd]
                              , cg = UDOC.C.cmykToRgb(ab);
                            cw[A] = cg[0] * 255;
                            cw[A + 1] = cg[1] * 255;
                            cw[A + 2] = cg[2] * 255;
                            cw[A + 3] = 255
                        }
                    var b8 = S.ctm.slice()
                      , aT = ae.slice(0);
                    UDOC.M.invert(aT);
                    var bp = [bq, 0, 0, -a_, 0, a_];
                    UDOC.M.concat(bp, aT);
                    UDOC.M.concat(S.ctm, bp);
                    k.PutImage(S, cw, bq, a_);
                    S.ctm = b8
                } else {
                    aV[7] = ct;
                    V.push(f);
                    if (cd[0].typ == "procedure")
                        for (var A = 0; A < cd.length; A++)
                            FromPS.addProc(cd[A], V)
                }
            } else if (i == "makepattern") {
                var s = p.pop().val
                  , bA = p.pop().val;
                p.push({
                    typ: "array",
                    val: [bA, JSON.parse(JSON.stringify(s))]
                })
            } else if (i == "makefont" || i == "scalefont") {
                var c6 = i == "makefont"
                  , aV = p.pop().val;
                if (c6)
                    aV = FromPS.readArr(aV);
                var af = JSON.parse(JSON.stringify(p.pop()))
                  , b6 = FromPS.readArr(af.val.FontMatrix.val);
                if (c6)
                    UDOC.M.concat(b6, aV);
                else
                    UDOC.M.scale(b6, aV, aV);
                af.val.FontMatrix.val = FromPS.makeArr(b6);
                p.push(af)
            } else if (i == "stringwidth" || i == "charpath") {
                if (i == "charpath")
                    p.pop();
                var bj = p.pop().val
                  , j = FromPS.readStr(bj)
                  , bY = UDOC.M.getScale(S.font.Tm) / UDOC.M.getScale(S.ctm)
                  , av = .55 * bY * j.length;
                if (i == "stringwidth")
                    p.push({
                        typ: "real",
                        val: av
                    }, {
                        typ: "real",
                        val: 0
                    });
                else
                    UDOC.G.drawRect(S, 0, 0, av, bY)
            } else if (i == "setfont") {
                var af = p.pop().val;
                S.font.Tf = af.FontName.val.slice(1);
                S.font.Tm = FromPS.readArr(af.FontMatrix.val)
            } else if (i == "setlinewidth")
                S.lwidth = p.pop().val;
            else if (i == "setstrokeadjust")
                S.SA = p.pop().val;
            else if (i == "setlinecap")
                S.lcap = p.pop().val;
            else if (i == "setlinejoin")
                S.ljoin = p.pop().val;
            else if (i == "setmiterlimit")
                S.mlimit = p.pop().val;
            else if (i == "setflat")
                S.dd.flat = p.pop();
            else if (i == "setdash") {
                S.doff = p.pop().val;
                S.dash = FromPS.readArr(p.pop().val)
            } else if (i == "show" || i == "ashow" || i == "xshow" || i == "yshow" || i == "xyshow" || i == "widthshow" || i == "awidthshow") {
                if (i == "xshow" || i == "xyshow" || i == "yshow")
                    p.pop();
                var bj = p.pop().val
                  , j = FromPS.readStr(bj);
                if (i == "awidthshow") {
                    p.pop();
                    p.pop();
                    p.pop();
                    p.pop()
                }
                if (i == "widthshow") {
                    p.pop();
                    p.pop();
                    p.pop()
                }
                if (i == "ashow") {
                    p.pop();
                    p.pop()
                }
                var bP = S.ctm;
                S.ctm = bP.slice(0);
                S.ctm[4] = S.cpos[0];
                S.ctm[5] = S.cpos[1];
                FromPS.checkPageStarted(d, k);
                k.PutText(S, j, j.length * .55);
                S.cpos[0] += j.length * UDOC.M.getScale(bP) * UDOC.M.getScale(S.font.Tm) * .55;
                S.ctm = bP
            } else if (i == "cshow") {
                p.pop();
                p.pop()
            } else if (i == "currentcolorspace") {
                p.push({
                    typ: "array",
                    val: [{
                        typ: "name",
                        val: S.space
                    }]
                })
            } else if (i == "setcolorspace") {
                var c0 = p.pop();
                S.space = c0.val;
                if (c0.typ == "array")
                    S.space = c0.val[0].val;
                else if (c0.typ == "name")
                    S.space = c0.val;
                else {
                    console.log(c0);
                    throw "e"
                }
            } else if (i == "setcolor" || i == "_setHSB_") {
                var bS;
                if (S.space == "/Pattern") {
                    var ab = p.pop();
                    if (ab.typ != "array")
                        throw "e";
                    var aF = ab.val
                      , s = FromPS.readArr(aF[1]);
                    UDOC.M.concat(s, S.ctm);
                    bS = FromPS.getPSShadingFill(aF[0].Shading, s)
                } else if (S.space == "/DeviceGray") {
                    var aw = FromPS.nrm(p.pop().val);
                    bS = [aw, aw, aw]
                } else if (i == "_setHSB_") {
                    var c2 = p.pop().val, bn = p.pop().val, a_ = p.pop().val, at, aw, a3, A, bu, aF, cb, bB;
                    A = Math.floor(a_ * 6);
                    bu = a_ * 6 - A;
                    aF = c2 * (1 - bn);
                    cb = c2 * (1 - bu * bn);
                    bB = c2 * (1 - (1 - bu) * bn);
                    switch (A % 6) {
                    case 0:
                        at = c2,
                        aw = bB,
                        a3 = aF;
                        break;
                    case 1:
                        at = cb,
                        aw = c2,
                        a3 = aF;
                        break;
                    case 2:
                        at = aF,
                        aw = c2,
                        a3 = bB;
                        break;
                    case 3:
                        at = aF,
                        aw = cb,
                        a3 = c2;
                        break;
                    case 4:
                        at = bB,
                        aw = aF,
                        a3 = c2;
                        break;
                    case 5:
                        at = c2,
                        aw = aF,
                        a3 = cb;
                        break
                    }
                    bS = [FromPS.nrm(at), FromPS.nrm(aw), FromPS.nrm(a3)]
                } else if (S.space == "/DeviceRGB") {
                    var a3 = p.pop().val
                      , aw = p.pop().val
                      , at = p.pop().val;
                    bS = [FromPS.nrm(at), FromPS.nrm(aw), FromPS.nrm(a3)]
                } else if (S.space == "/DeviceCMYK") {
                    var aS = p.pop().val
                      , a6 = p.pop().val
                      , s = p.pop().val
                      , a1 = p.pop().val;
                    bS = UDOC.C.cmykToRgb([a1, s, a6, aS])
                } else
                    throw S.space;
                if (bS)
                    S.colr = S.COLR = bS
            } else if (i == "currentrgbcolor") {
                for (var A = 0; A < 3; A++)
                    p.push({
                        typ: "real",
                        val: S.colr[A]
                    })
            } else if (i == "currentcmykcolor") {
                for (var A = 0; A < 3; A++)
                    p.push({
                        typ: "real",
                        val: 1 - S.colr[A]
                    });
                p.push({
                    typ: "real",
                    val: 0
                })
            } else if (i == "currentgray") {
                p.push({
                    typ: "real",
                    val: (S.colr[0] + S.colr[1] + S.colr[2]) / 3
                })
            } else if (i == "clip" || i == "eoclip") {
                var bR = UDOC.G.getBB(S.pth.crds)
                  , by = UDOC.G.getBB(S.cpth.crds);
                if (UDOC.G.isBox(S.pth, bR) && UDOC.G.insideBox(by, bR)) {} else if (UDOC.G.isBox(S.cpth, by) && UDOC.G.insideBox(bR, by)) {
                    S.cpth = JSON.parse(JSON.stringify(S.pth))
                } else if (UDOC.G.isBox(S.pth, bR) && UDOC.G.isBox(S.cpth, by)) {
                    var aW = Math.min(bR[0], by[0])
                      , aN = Math.min(bR[1], by[1])
                      , bU = Math.min(bR[2], by[2])
                      , aM = Math.min(bR[3], by[3]);
                    S.cpth = {
                        cmds: ["M", "L", "L", "L", "Z"],
                        crds: [aW, aN, bU, aN, bU, aM, aW, aM]
                    }
                } else {
                    S.cpth = JSON.parse(JSON.stringify(S.pth.crds.length > S.cpth.crds.length ? S.pth : S.cpth))
                }
            } else if (i == "clippath") {
                S.pth = JSON.parse(JSON.stringify(S.cpth))
            } else if (i == "pathbbox") {
                var cq = S.pth.crds
                  , ac = UDOC.G.getBB(cq);
                cq = [ac[0], ac[1], ac[2], ac[1], ac[0], ac[3], ac[2], ac[3]];
                var aG = S.ctm.slice(0);
                UDOC.M.invert(aG);
                UDOC.M.multArray(aG, cq);
                ac = UDOC.G.getBB(cq);
                m[0] = ac[0];
                ac[0] = m[0];
                m[0] = ac[1];
                ac[1] = m[0];
                m[0] = ac[2];
                ac[2] = m[0];
                m[0] = ac[3];
                ac[3] = m[0];
                ac = FromPS.makeArr(ac, "real");
                p.push(ac[0], ac[1], ac[2], ac[3])
            } else if (i == "newpath")
                UDOC.G.newPath(S);
            else if (i == "stroke") {
                FromPS.checkPageStarted(d, k);
                k.Stroke(S);
                UDOC.G.newPath(S)
            } else if (i == "shfill") {
                var bQ = S.colr
                  , b5 = S.pth
                  , aF = p.pop().val
                  , s = S.ctm.slice(0);
                S.colr = FromPS.getPSShadingFill({
                    typ: "dict",
                    val: aF,
                    maxl: 1e3
                }, s);
                FromPS.checkPageStarted(d, k);
                S.pth = S.cpth;
                S.cpth = UDOC.G.rectToPath(d.bb);
                k.Fill(S);
                S.colr = bQ;
                S.pth = b5
            } else if (i == "fill" || i == "eofill") {
                FromPS.checkPageStarted(d, k);
                k.Fill(S, i == "eofill");
                UDOC.G.newPath(S)
            } else if (i == "showpage") {
                FromPS.checkPageStarted(d, k);
                k.ShowPage();
                var ag = S.font;
                S = d.gst = UDOC.getState(d.bb);
                S.font = ag;
                d.pgOpen = !1
            } else if (i == "print") {
                var bj = p.pop().val
                  , j = FromPS.readStr(bj);
                k.Print(j)
            } else if (i == "_drawRect_") {
                var a_ = p.pop();
                if (a_.typ != "real" && a_.typ != "integer")
                    throw "e";
                a_ = a_.val;
                var bq = p.pop().val
                  , a6 = p.pop().val
                  , bO = p.pop().val;
                UDOC.G.drawRect(S, bO, a6, bq, a_)
            } else if (i == "closepath")
                UDOC.G.closePath(S);
            else if (i == "moveto" || i == "lineto") {
                var a6 = p.pop().val
                  , bO = p.pop().val;
                if (i == "moveto")
                    UDOC.G.moveTo(S, bO, a6);
                else
                    UDOC.G.lineTo(S, bO, a6)
            } else if (i == "rmoveto" || i == "rlineto") {
                var a6 = p.pop().val
                  , bO = p.pop().val
                  , aG = S.ctm.slice(0);
                UDOC.M.invert(aG);
                var aF = UDOC.M.multPoint(aG, S.cpos);
                a6 += aF[1];
                bO += aF[0];
                if (i == "rmoveto")
                    UDOC.G.moveTo(S, bO, a6);
                else
                    UDOC.G.lineTo(S, bO, a6)
            } else if (i == "curveto") {
                var bG = p.pop().val
                  , bF = p.pop().val
                  , ai = p.pop().val
                  , bK = p.pop().val
                  , aM = p.pop().val
                  , bU = p.length == 0 ? 0 : p.pop().val;
                UDOC.G.curveTo(S, bU, aM, bK, ai, bF, bG)
            } else if (i == "arc" || i == "arcn") {
                var c5 = p.pop().val
                  , az = p.pop().val
                  , at = p.pop().val
                  , a6 = p.pop().val
                  , bO = p.pop().val;
                UDOC.G.arc(S, bO, a6, at, az * Math.PI / 180, c5 * Math.PI / 180, i == "arcn")
            } else if (i == "concat") {
                var s = FromPS.readArr(p.pop().val);
                UDOC.M.concat(s, S.ctm);
                S.ctm = s
            } else if (["translate", "scale", "rotate"].indexOf(i) != -1) {
                var c2 = p.pop(), s, bO, a6;
                if (c2.typ == "array") {
                    s = FromPS.readArr(c2.val);
                    a6 = p.pop().val
                } else {
                    s = [1, 0, 0, 1, 0, 0];
                    a6 = c2.val
                }
                if (i != "rotate")
                    bO = p.pop().val;
                if (i == "translate")
                    UDOC.M.translate(s, bO, a6);
                if (i == "scale")
                    UDOC.M.scale(s, bO, a6);
                if (i == "rotate")
                    UDOC.M.rotate(s, -a6 * Math.PI / 180);
                if (c2.typ == "array")
                    p.push({
                        typ: "array",
                        val: FromPS.makeArr(s, "real")
                    });
                else {
                    UDOC.M.concat(s, S.ctm);
                    S.ctm = s
                }
            } else if (i == "concatmatrix") {
                var cf = FromPS.readArr
                  , bD = cf(p.pop().val)
                  , cm = cf(p.pop().val)
                  , bm = cf(p.pop().val)
                  , s = bm.slice(0);
                UDOC.M.concat(s, cm);
                s = FromPS.makeArr(s, "real");
                p.push({
                    typ: "array",
                    val: s
                })
            } else if (i == "invertmatrix") {
                var cf = FromPS.readArr
                  , cm = cf(p.pop().val)
                  , bm = cf(p.pop().val)
                  , s = bm.slice(0);
                UDOC.M.invert(s);
                s = FromPS.makeArr(s, "real");
                p.push({
                    typ: "array",
                    val: s
                })
            } else if (i == "currentmatrix" || i == "defaultmatrix") {
                var s = p.pop()
                  , bk = FromPS.makeArr(i == "currentmatrix" ? S.ctm : [1, 0, 0, 1, 0, 0], "real");
                for (var A = 0; A < 6; A++)
                    s.val[A] = bk[A];
                p.push(s)
            } else if (i == "setmatrix") {
                S.ctm = FromPS.readArr(p.pop().val)
            } else if (i == "cvi") {
                var h = p.pop()
                  , c2 = h.val
                  , U = 0;
                if (h.typ == "real")
                    U = Math.round(c2);
                else if (h.typ == "integer")
                    U = c2;
                else
                    throw "unknown type " + h.typ;
                p.push({
                    typ: "integer",
                    val: U
                })
            } else if (i == "cvr") {
                var h = p.pop()
                  , c2 = h.val
                  , U = 0;
                if (h.typ == "real")
                    U = c2;
                else if (h.typ == "integer")
                    U = c2;
                else if (h.typ == "string")
                    U = parseFloat(FromPS.readStr(c2));
                else
                    throw "unknown type " + h.typ;
                p.push({
                    typ: "real",
                    val: U
                })
            } else if (i == "cvs") {
                var j = p.pop()
                  , bb = p.pop()
                  , O = "";
                j.val = [];
                p.push(j);
                if (bb.typ == "real" || bb.typ == "integer") {
                    if (Math.abs(Math.round(bb.val) - bb.val) < 1e-6)
                        O = Math.round(bb.val) + ".0";
                    else
                        O = (Math.round(bb.val * 1e6) / 1e6).toString()
                } else if (bb.typ == "name")
                    O = bb.val;
                else
                    throw "unknown var type: " + bb.typ;
                for (var A = 0; A < O.length; A++)
                    j.val[A] = O.charCodeAt(A)
            } else if (i == "cvx") {
                var h = p.pop(), ad;
                if (h.typ == "array")
                    ad = {
                        typ: "procedure",
                        val: h.val
                    };
                else if (h.typ == "name")
                    ad = {
                        typ: "name",
                        val: h.val.slice(1)
                    };
                else if (h.typ == "string") {
                    ad = {
                        typ: "file",
                        val: {
                            off: 0,
                            buff: new Uint8Array(h.val)
                        }
                    }
                } else {
                    console.log(h);
                    throw h.typ
                }
                p.push(ad)
            } else if (i == "cvlit") {
                var Y = p.pop();
                if (Y.typ == "procedure")
                    p.push({
                        typ: "array",
                        val: Y.val
                    });
                else
                    p.push(Y)
            } else if (i == "cvn") {
                p.push({
                    typ: "name",
                    val: FromPS.readStr(p.pop().val)
                })
            } else if ("add sub mul div idiv bitshift mod exp atan".split(" ").indexOf(i) != -1) {
                var ao = p.pop()
                  , bJ = p.pop()
                  , v = bJ.val
                  , aj = ao.val
                  , U = 0
                  , D = "";
                if (i == "add" || i == "sub" || i == "mul")
                    D = bJ.typ == "real" || ao.typ == "real" ? "real" : "integer";
                else if (i == "div" || i == "atan" || i == "exp")
                    D = "real";
                else if (i == "mod" || i == "idiv" || i == "bitshift")
                    D = "integer";
                if (bJ.typ == "real") {
                    m[0] = v;
                    v = m[0]
                }
                if (ao.typ == "real") {
                    m[0] = aj;
                    aj = m[0]
                }
                if (i == "add")
                    U = v + aj;
                if (i == "sub")
                    U = v - aj;
                if (i == "mul")
                    U = v * aj;
                if (i == "div")
                    U = v / aj;
                if (i == "idiv")
                    U = ~~(v / aj);
                if (i == "bitshift")
                    U = aj > 0 ? v << aj : v >>> -aj;
                if (i == "mod")
                    U = v % aj;
                if (i == "exp")
                    U = Math.pow(v, aj);
                if (i == "atan")
                    U = Math.atan2(v, aj) * 180 / Math.PI;
                if (D == "real") {
                    m[0] = U;
                    U = m[0]
                }
                p.push({
                    typ: D,
                    val: U
                })
            } else if ("neg abs floor ceiling round truncate sqrt ln sin cos".split(" ").indexOf(i) != -1) {
                var bJ = p.pop()
                  , v = bJ.val
                  , U = 0
                  , D = "";
                if (i == "neg" || i == "abs" || i == "truncate" || i == "floor" || i == "ceiling" || i == "round")
                    D = bJ.typ;
                else if (i == "sqrt" || i == "sin" || i == "cos" || i == "ln")
                    D = "real";
                if (bJ.typ == "real") {
                    m[0] = v;
                    v = m[0]
                }
                if (i == "neg")
                    U = -v;
                if (i == "abs")
                    U = Math.abs(v);
                if (i == "floor")
                    U = Math.floor(v);
                if (i == "ceiling")
                    U = Math.ceil(v);
                if (i == "round")
                    U = Math.round(v);
                if (i == "truncate")
                    U = Math.trunc(v);
                if (i == "sqrt")
                    U = Math.sqrt(v);
                if (i == "ln")
                    U = Math.log(v);
                if (i == "sin")
                    U = Math.sin(v * Math.PI / 180);
                if (i == "cos")
                    U = Math.cos(v * Math.PI / 180);
                if (i == "ln" && v <= 0)
                    throw "e";
                if (D == "real") {
                    m[0] = U;
                    U = m[0]
                }
                p.push({
                    typ: D,
                    val: U
                })
            } else if ("eq ge gt le lt ne".split(" ").indexOf(i) != -1) {
                var ao = p.pop()
                  , bJ = p.pop()
                  , G = bJ.typ
                  , aP = ao.typ
                  , v = bJ.val
                  , aj = ao.val
                  , U = !1;
                if (i == "eq" || i == "ne") {
                    var cu = bJ.typ == ao.typ;
                    if (cu && ["integer", "real", "name", "null", "dict"].indexOf(G) != -1)
                        U = v == aj;
                    else if (G == "real" && aP == "integer" || aP == "real" && G == "integer")
                        U = v == aj;
                    else if (!cu && (bJ.typ == "null" || ao.typ == "null"))
                        U = !1;
                    else if (cu && bJ.typ == "string") {
                        if (v.length != aj.length)
                            U = !1;
                        else {
                            U = !0;
                            for (var A = 0; A < v.length; A++)
                                if (v[A] != aj[A])
                                    U = !1
                        }
                    } else {
                        console.log(i, bJ, ao, bJ.val == ao.val);
                        throw "e"
                    }
                    if (i == "ne")
                        U = !U
                } else if (i == "ge")
                    U = v >= aj;
                else if (i == "gt")
                    U = v > aj;
                else if (i == "le")
                    U = v <= aj;
                else if (i == "lt")
                    U = v < aj;
                p.push({
                    typ: "boolean",
                    val: U
                })
            } else if (["and", "or"].indexOf(i) != -1) {
                var t = p.pop(), C = p.pop(), aj = C.val, u = t.val, b = C.typ == "integer", U;
                if (i == "and")
                    U = b ? aj & u : aj && u;
                if (i == "or")
                    U = b ? aj | u : aj || u;
                p.push({
                    typ: b ? "integer" : "boolean",
                    val: U
                })
            } else if (i == "not") {
                var a3 = p.pop()
                  , c2 = a3.val
                  , b = a3.typ == "integer"
                  , U = b ? ~c2 : !c2;
                p.push({
                    typ: b ? "integer" : "boolean",
                    val: U
                })
            } else if (i == "if") {
                var ch = p.pop()
                  , Z = p.pop().val;
                if (Z)
                    FromPS.addProc(ch, V)
            } else if (i == "ifelse") {
                var cv = p.pop()
                  , aZ = p.pop()
                  , Z = p.pop().val;
                FromPS.addProc(Z ? aZ : cv, V)
            } else if (i == "exec" || i == "stopped") {
                var Y = p.pop();
                if (i == "stopped")
                    FromPS.addProc({
                        typ: "procedure",
                        val: [{
                            typ: "boolean",
                            val: !1
                        }]
                    }, V);
                if (Y.typ == "procedure")
                    FromPS.addProc(Y, V);
                else if (Y.typ == "name" || Y.typ == "operator" || Y.typ == "integer" || Y.typ == "real" || Y.typ == "array")
                    FromPS.addProc({
                        typ: "procedure",
                        val: [Y]
                    }, V);
                else {
                    console.log(Y);
                    throw "unknown executable type: " + Y.typ
                }
            } else if (i == "stop") {
                var g = V[V.length - 1];
                if (g.typ == "procedure" && g.off != 0)
                    V.pop()
            } else if (i == "dup") {
                var c2 = p.pop();
                p.push(c2, c2)
            } else if (i == "exch") {
                p.push(p.pop(), p.pop())
            } else if (i == "copy") {
                var aA = p.pop();
                if (aA.typ == "integer") {
                    var ar = [];
                    for (var A = 0; A < aA.val; A++)
                        ar[aA.val - 1 - A] = p.pop();
                    for (var A = 0; A < aA.val; A++)
                        p.push(ar[A]);
                    for (var A = 0; A < aA.val; A++)
                        p.push(ar[A])
                } else if (aA.typ == "array") {
                    var s = p.pop().val;
                    for (var A = 0; A < s.length; A++) {
                        aA.val[A] = s[A];
                        if (s[A].val == null) {
                            console.log(a);
                            throw "e"
                        }
                    }
                    p.push(aA)
                } else if (aA.typ == "dict") {
                    var s = p.pop().val;
                    for (var P in s) {
                        aA.val[P] = s[P]
                    }
                    p.push(aA)
                } else
                    throw "e"
            } else if (i == "roll") {
                var aX = p.pop().val
                  , aA = p.pop().val
                  , ar = [];
                for (var A = 0; A < aA; A++)
                    ar.push(p.pop());
                ar.reverse();
                aX = (aA + aX) % aA;
                for (var A = 0; A < aX; A++)
                    ar.unshift(ar.pop());
                for (var A = 0; A < aA; A++)
                    p.push(ar[A])
            } else if (i == "index") {
                var aA = p.pop().val;
                p.push(p[p.length - 1 - aA])
            } else if (i == "anchorsearch") {
                var X = p.pop()
                  , an = p.pop()
                  , bX = X.val
                  , j = an.val
                  , bZ = !0;
                if (bX.length <= j.length) {
                    for (var A = 0; A < bX.length; A++)
                        if (bX[A] != j[A])
                            bZ = !1
                } else
                    bZ = !1;
                if (bZ)
                    p.push({
                        typ: "string",
                        val: j.slice(bX.length)
                    }, X);
                else
                    p.push(an);
                p.push({
                    typ: "boolean",
                    val: bZ
                })
            } else if (i == "transform" || i == "itransform" || i == "dtransform" || i == "idtransform") {
                var s = p.pop()
                  , a6 = 0
                  , bO = 0;
                if (s.typ == "array") {
                    s = FromPS.readArr(s.val);
                    a6 = p.pop().val
                } else {
                    a6 = s.val;
                    s = S.ctm.slice(0)
                }
                if (i == "itransform" || i == "idtransform") {
                    UDOC.M.invert(s)
                }
                bO = p.pop().val;
                if (i.endsWith("dtransform")) {
                    s[4] = 0;
                    s[5] = 0
                }
                var aY = UDOC.M.multPoint(s, [bO, a6]);
                p.push({
                    typ: "real",
                    val: aY[0]
                }, {
                    typ: "real",
                    val: aY[1]
                })
            } else if (i == "pop" || i == "srand" || i == "==") {
                p.pop()
            } else if (i == "rand") {
                p.push({
                    typ: "integer",
                    val: Math.floor(Math.random() * 2147483647)
                })
            } else if (i == "put") {
                var o = p.pop()
                  , h = p.pop()
                  , Y = p.pop()
                  , D = Y.typ;
                if (D == "array") {
                    if (h.typ != "integer")
                        throw "e";
                    Y.val[h.val] = o
                } else if (D == "dict") {
                    var x = FromPS.getDKey(h);
                    Y.val[x] = o
                } else if (D == "string")
                    Y.val[h.val] = o.val;
                else
                    throw D + " e"
            } else if (i == "get") {
                var h = p.pop()
                  , Y = p.pop()
                  , D = Y.typ;
                if (D == "string")
                    p.push({
                        typ: "integer",
                        val: Y.val[h.val]
                    });
                else if (D == "array") {
                    var O = Y.val[h.val];
                    if (O == null)
                        throw "e";
                    p.push(O)
                } else if (D == "dict") {
                    var aS = FromPS.getDKey(h)
                      , c2 = Y.val[aS];
                    if (c2 == null) {
                        throw "e"
                    } else
                        p.push(c2)
                } else
                    throw "getting from unknown type " + Y.typ
            } else if (i == "load") {
                var l = p.pop().val.slice(1)
                  , o = FromPS.getFromStacks(l, a);
                if (o == null) {
                    console.log(l, a);
                    throw "e"
                }
                p.push(o)
            } else if (i == "where") {
                var l = p.pop().val.slice(1)
                  , w = FromPS.where(l, a);
                if (w != null)
                    p.push({
                        typ: "dict",
                        val: w,
                        maxl: 1e3
                    });
                p.push({
                    typ: "boolean",
                    val: w != null
                })
            } else if (i == "store") {
                var o = p.pop()
                  , l = p.pop().val.slice(1)
                  , w = FromPS.where(l, a);
                if (w == null)
                    w = a[a.length - 1];
                w[l] = o
            } else if (i == "repeat") {
                var ch = p.pop()
                  , bc = p.pop().val;
                V.push({
                    typ: "name",
                    val: i + "---",
                    ctx: {
                        proc: ch,
                        cur: 0,
                        cnt: bc
                    }
                })
            } else if (i == "repeat---") {
                var e = f.ctx;
                if (e.cur < e.cnt) {
                    V.push(f);
                    FromPS.addProc(e.proc, V);
                    e.cur++
                }
            } else if (i == "for") {
                var ch = p.pop()
                  , cj = p.pop()
                  , bL = p.pop()
                  , ax = p.pop();
                V.push({
                    typ: "name",
                    val: i + "---",
                    ctx: {
                        proc: ch,
                        isInt: ax.typ == "integer" && bL.typ == "integer",
                        init: ax.val,
                        inc: bL.val,
                        limit: cj.val
                    }
                })
            } else if (i == "for---") {
                var e = f.ctx;
                if (e.isInt) {
                    if (e.inc > 0 && e.init <= e.limit || e.inc < 0 && e.init >= e.limit) {
                        V.push(f);
                        FromPS.addProc(e.proc, V);
                        p.push({
                            typ: "integer",
                            val: e.init
                        });
                        e.init += e.inc
                    }
                } else {
                    var T = new Float32Array(1);
                    T[0] = e.limit;
                    e.limit = T[0];
                    T[0] = e.inc;
                    e.inc = T[0];
                    T[0] = e.init;
                    if (e.inc > 0 && T[0] <= e.limit || e.inc < 0 && T[0] >= e.limit) {
                        V.push(f);
                        FromPS.addProc(e.proc, V);
                        p.push({
                            typ: "real",
                            val: T[0]
                        });
                        T[0] += e.inc;
                        e.init = T[0]
                    }
                }
            } else if (i == "loop") {
                var ch = p.pop();
                V.push({
                    typ: "name",
                    val: i + "---",
                    ctx: {
                        proc: ch
                    }
                })
            } else if (i == "loop---") {
                var e = f.ctx;
                V.push(f);
                FromPS.addProc(e.proc, V)
            } else if (i == "pathforall") {
                var c = p.pop()
                  , aI = p.pop()
                  , bE = p.pop()
                  , as = p.pop()
            } else if (i == "forall") {
                var ch = p.pop()
                  , Y = p.pop()
                  , e = [ch, Y, 0];
                V.push({
                    typ: "name",
                    val: i + "---",
                    ctx: e
                })
            } else if (i == "forall---") {
                var e = f.ctx
                  , ch = e[0]
                  , Y = e[1]
                  , A = e[2];
                if (Y.typ == "dict") {
                    var bo = Object.keys(Y.val);
                    if (A < bo.length) {
                        V.push(f);
                        FromPS.addProc(ch, V);
                        p.push({
                            typ: "name",
                            val: "/" + bo[A]
                        });
                        var O = Y.val[bo[A]];
                        if (O == null)
                            throw "e";
                        p.push(O == null ? {
                            typ: "null",
                            val: null
                        } : O);
                        e[2]++
                    }
                } else if (Y.typ == "procedure" || Y.typ == "array") {
                    if (A < Y.val.length) {
                        V.push(f);
                        FromPS.addProc(ch, V);
                        var aC = Y.val[A];
                        p.push(aC == null ? {
                            typ: "null",
                            val: null
                        } : aC);
                        e[2]++
                    }
                } else {
                    console.log(ch, Y);
                    throw "forall: unknown type: " + Y.typ
                }
            } else if (i == "exit") {
                var A = V.length - 1;
                while (A != 0 && (V[A].typ != "name" || !V[A].val.endsWith("---")))
                    A--;
                if (A != 0)
                    while (V.length > A)
                        V.pop()
            } else if (i == "bind") {} else if (i == "xcheck") {
                var Y = p.pop()
                  , q = Y.typ;
                p.push({
                    typ: "boolean",
                    val: q == "procedure"
                })
            } else if (i == "status") {
                var j = p.pop();
                p.push({
                    typ: "boolean",
                    val: !1
                })
            } else if (i == "cachestatus") {
                for (var A = 0; A < 7; A++)
                    p.push({
                        typ: "integer",
                        val: 5e3
                    })
            } else if (i == "setcachelimit") {
                p.pop()
            } else if (i == "type") {
                var h = p.pop()
                  , aq = {
                    name: "nametype",
                    dict: "dicttype",
                    boolean: "booleantype",
                    procedure: "operatortype",
                    string: "stringtype",
                    null: "nulltype",
                    integer: "integertype",
                    array: "arraytype",
                    operator: "operatortype",
                    real: "realtype"
                };
                if (aq[h.typ] == null) {
                    console.log(h);
                    throw h.typ
                }
                p.push({
                    typ: "name",
                    val: "/" + aq[h.typ]
                })
            } else if (i == "save") {
                p.push({
                    typ: "state",
                    val: JSON.parse(JSON.stringify(S))
                })
            } else if (i == "restore") {
                S = d.gst = p.pop().val
            } else if (i == "clipsave") {
                S.cpstack.push(JSON.parse(JSON.stringify(S.cpth)))
            } else if (i == "cliprestore") {
                S.cpath = S.cpstack.pop()
            } else if (i == "gsave") {
                R.push(JSON.parse(JSON.stringify(S)))
            } else if (i == "grestore" || i == "grestorePDF") {
                var bN = S.pth;
                if (R.length != 0)
                    S = d.gst = R.pop();
                else
                    S = UDOC.getState();
                if (i == "grestorePDF")
                    S.pth = bN
            } else if (i == "grestoreall") {
                while (R.length != 0)
                    S = d.gst = R.pop()
            } else if (i == "usertime" || i == "realtime")
                p.push({
                    typ: "integer",
                    val: i == "usertime" ? Date.now() - W : Date.now()
                });
            else if (i == "flush" || i == "readonly" || i == "executeonly") {} else if (i == "flushfile") {
                FromPS.GetFile(p.pop())
            } else if (i == "filter") {
                var aO = p.pop().val, bw;
                if (aO == "/SubFileDecode") {
                    var j = p.pop();
                    if (j.typ != "string")
                        throw "e";
                    var ci = p.pop().val;
                    j = j.val;
                    bw = [aO, j, ci]
                } else
                    bw = [aO];
                var ay = p.pop();
                p.push({
                    typ: "file",
                    val: {
                        buff: new Uint8Array,
                        off: 0
                    },
                    _flt: bw,
                    _src: ay
                })
            } else if (i == "begincmap" || i == "endcmap") {} else if (i == "begincodespacerange" || i == "beginbfrange" || i == "beginbfchar") {
                d.cmnum = p.pop().val
            } else if (i == "endcodespacerange" || i == "endbfrange" || i == "endbfchar") {
                var c = i == "endbfrange" ? 3 : 2
                  , a7 = i.slice(3)
                  , w = a[a.length - 1]
                  , b$ = 0;
                if (w[a7] == null)
                    w[a7] = [];
                for (var A = 0; A < d.cmnum; A++) {
                    var ak = [];
                    for (var aX = c - 1; aX >= 0; aX--) {
                        var bx = p.pop(), O;
                        if (bx == null && n)
                            return !1;
                        var c4 = bx.val;
                        if (bx.typ == "string") {
                            O = FromPS.strToInt(c4);
                            if (aX == 0)
                                b$ = c4.length
                        } else {
                            O = [];
                            for (var aS = 0; aS < c4.length; aS++)
                                O.push(FromPS.strToInt(c4[aS].val))
                        }
                        ak[aX] = O
                    }
                    w[a7] = w[a7].concat(ak)
                }
                if (i != "endcodespacerange")
                    w.bpc = b$
            } else if (J)
                J(i, p, a, V, R, d, k);
            else {
                console.log(o, i);
                console.log(a, p);
                throw "e"
            }
        } else
            throw Y.typ
    }
    return !0
}
;
FromPS.strToInt = function(p) {
    var a = 0;
    for (var V = 0; V < p.length; V++)
        a = a << 8 | p[V];
    return a
}
;
FromPS.getDKey = function(p) {
    if (p.typ == "name")
        return p.val.slice(1);
    if (p.typ == "string")
        return FromPS.readStr(p.val);
    return p.val
}
;
FromPS.GetFile = function(p) {
    if (p._flt == null || p.val.off < p.val.buff.length)
        return p;
    FromPS.GetFile(p._src);
    var a = p._src.val, V = p._flt, R = V[0], d;
    if (R == "/ASCII85Decode")
        d = FromPS.F.ASCII85Decode(a);
    else if (R == "/RunLengthDecode")
        d = FromPS.F.RunLengthDecode(a);
    else if (R == "/FlateDecode")
        d = FromPS.F.FlateDecode(a);
    else if (R == "/LZWDecode")
        d = FromPS.F.LZWDecode(a);
    else if (R == "/SubFileDecode") {
        var J = V[1]
          , n = V[2]
          , W = a.off
          , m = 0;
        while (W < a.buff.length) {
            var L = 0;
            while (L < J.length && a.buff[W + L] == J[L])
                L++;
            if (L == J.length) {
                if (m == n)
                    break;
                m++
            }
            W++
        }
        d = a.buff.slice(a.off, W);
        a.off = W
    } else
        throw R;
    p.val = {
        buff: d,
        off: 0
    };
    return p
}
;
FromPS.checkPageStarted = function(p, a) {
    if (!p.pgOpen) {
        a.StartPage(p.bb[0], p.bb[1], p.bb[2], p.bb[3]);
        p.pgOpen = !0
    }
}
;
FromPS.getPSShadingFill = function(p, a) {
    function V(d) {
        var k, J = d.typ, n = d.val;
        if (J == "dict") {
            k = {};
            for (var W in n)
                k["/" + W] = V(n[W])
        } else if (J == "array") {
            k = [];
            for (var m = 0; m < n.length; m++)
                k.push(V(n[m]))
        } else if (J == "string") {
            k = "";
            for (var m = 0; m < n.length; m++)
                k += String.fromCharCode(n[m])
        } else if (["boolean", "integer", "real", "name"].indexOf(J) != -1)
            k = n;
        else if (J == "procedure") {
            var L = "";
            for (var m = 0; m < n.length; m++)
                L += n[m].val + " ";
            L = "{ " + L + "}";
            var S = new Uint8Array(L.length);
            for (var m = 0; m < L.length; m++)
                S[m] = L.charCodeAt(m);
            k = {
                "/FunctionType": 4,
                "/Domain": [0, 1],
                "/Range": [0, 1, 0, 1, 0, 1, 0, 1],
                "/Length": L.length,
                stream: S
            }
        } else {
            console.log(d);
            throw "e"
        }
        return k
    }
    var R = V(p);
    return FromPS.getShadingFill(R, a)
}
;
FromPS.F = {
    HexDecode: function(p) {
        var a = [];
        FromPS.readHex(p, 1e9, a);
        return new Uint8Array(a)
    },
    ASCII85Decode: function(p) {
        var a = [85 * 85 * 85 * 85, 85 * 85 * 85, 85 * 85, 85, 1]
          , V = []
          , R = 0
          , d = 0
          , k = 0
          , J = p.off
          , n = p.buff
          , m = n.length;
        while (!0) {
            var L = n[J++];
            if (FromPS.isWhite(L)) {} else if (L == 126) {
                if (d != 0) {
                    for (var S = d; S < 5; S++)
                        k += 84 * a[d];
                    for (var S = 1; S < d; S++)
                        V.push(k >>> 32 - S * 8 & 255)
                }
                p.off = J + 1;
                return new Uint8Array(V)
            } else if (L == 122) {
                V.push(0);
                V.push(0);
                V.push(0);
                V.push(0)
            } else {
                k += (L - 33) * a[d];
                d++;
                if (d == 5) {
                    V.push(k >>> 24 & 255);
                    V.push(k >>> 16 & 255);
                    V.push(k >>> 8 & 255);
                    V.push(k >>> 0 & 255);
                    d = 0;
                    k = 0
                }
            }
        }
    },
    RunLengthDecode: function(p) {
        var a = []
          , V = p.off
          , R = p.buff.length;
        while (V < R) {
            var d = p.buff[V];
            V++;
            if (d == 128) {
                break
            }
            if (d < 128) {
                for (var k = 0; k < d + 1; k++)
                    a.push(p.buff[V + k]);
                V += d + 1
            } else {
                for (var k = 0; k < 257 - d; k++)
                    a.push(p.buff[V]);
                V++
            }
        }
        p.off = V;
        return new Uint8Array(a)
    },
    FlateDecode: function(p) {
        var a = p.buff;
        if (a.length == 0)
            return a;
        var V = new Uint8Array(a.buffer,a.byteOffset + p.off + 2,a.length - 2)
          , R = pako.inflateRaw(V);
        return R
    },
    LZWDecode: function(p) {
        var a = new Uint8Array((p.buff.length - p.off) * 20)
          , V = UTIF.decode._decodeLZW(p.buff, p.off, p.buff.length - p.off, a, 0, 8);
        return a.slice(0, V)
    },
    _myLZW: function() {
        var p = {}
          , a = function(R, d, k, J, n) {
            for (var m = 0; m < n; m += 4) {
                k[J + m] = R[d + m];
                k[J + m + 1] = R[d + m + 1];
                k[J + m + 2] = R[d + m + 2];
                k[J + m + 3] = R[d + m + 3]
            }
        }
          , V = function(R, d, k, J) {
            if (!p.c) {
                var n = new Uint32Array(65535)
                  , m = new Uint16Array(65535)
                  , L = new Uint8Array(2e6);
                for (var S = 0; S < 256; S++) {
                    L[S << 2] = S;
                    n[S] = S << 2;
                    m[S] = 1
                }
                p.c = [n, m, L]
            }
            var f = p.c[0]
              , q = p.c[1]
              , L = p.c[2]
              , E = 258
              , z = 258 << 2
              , $ = 9
              , Q = d << 3
              , H = 256
              , K = 257
              , h = 0
              , r = 0
              , N = 0;
            while (!0) {
                h = R[Q >>> 3] << 16 | R[Q + 8 >>> 3] << 8 | R[Q + 16 >>> 3];
                r = h >> 24 - (Q & 7) - $ & (1 << $) - 1;
                Q += $;
                if (r == K)
                    break;
                if (r == H) {
                    $ = 9;
                    E = 258;
                    z = 258 << 2;
                    h = R[Q >>> 3] << 16 | R[Q + 8 >>> 3] << 8 | R[Q + 16 >>> 3];
                    r = h >> 24 - (Q & 7) - $ & (1 << $) - 1;
                    Q += $;
                    if (r == K)
                        break;
                    k[J] = r;
                    J++
                } else if (r < E) {
                    var l = f[r]
                      , I = q[r];
                    a(L, l, k, J, I);
                    J += I;
                    if (N >= E) {
                        f[E] = z;
                        L[f[E]] = l[0];
                        q[E] = 1;
                        z = z + 1 + 3 & ~3;
                        E++
                    } else {
                        f[E] = z;
                        var _ = f[N]
                          , j = q[N];
                        a(L, _, L, z, j);
                        L[z + j] = L[l];
                        j++;
                        q[E] = j;
                        E++;
                        z = z + j + 3 & ~3
                    }
                    if (E + 1 == 1 << $)
                        $++
                } else {
                    if (N >= E) {
                        f[E] = z;
                        q[E] = 0;
                        E++
                    } else {
                        f[E] = z;
                        var _ = f[N]
                          , j = q[N];
                        a(L, _, L, z, j);
                        L[z + j] = L[z];
                        j++;
                        q[E] = j;
                        E++;
                        a(L, z, k, J, j);
                        J += j;
                        z = z + j + 3 & ~3
                    }
                    if (E + 1 == 1 << $)
                        $++
                }
                N = r
            }
            return J
        };
        return V
    }()
};
FromPS.B = {
    readUshort: function(p, a) {
        return p[a] << 8 | p[a + 1]
    },
    readUint: function(p, a) {
        return p[a] * (256 * 256 * 256) + (p[a + 1] << 16 | p[a + 2] << 8 | p[a + 3])
    },
    readASCII: function(p, a, V) {
        var R = "";
        for (var d = 0; d < V; d++)
            R += String.fromCharCode(p[a + d]);
        return R
    }
};
FromPS.nrm = function(p) {
    return Math.max(0, Math.min(1, p))
}
;
FromPS.makeArr = function(p, a) {
    var V = [];
    for (var R = 0; R < p.length; R++)
        V.push({
            typ: a,
            val: p[R]
        });
    return V
}
;
FromPS.readArr = function(p) {
    var a = [];
    for (var V = 0; V < p.length; V++)
        a.push(p[V].val);
    return a
}
;
FromPS.makeStr = function(p) {
    var a = [];
    for (var V = 0; V < p.length; V++)
        a.push(p.charCodeAt(V));
    return a
}
;
FromPS.readStr = function(p) {
    var a = "";
    for (var V = 0; V < p.length; V++)
        a += String.fromCharCode(p[V]);
    return a
}
;
FromPS.getFromStacks = function(p, a) {
    var V = a.length - 1;
    while (V >= 0) {
        if (a[V][p] != null)
            return a[V][p];
        V--
    }
    return null
}
;
FromPS.where = function(p, a) {
    var V = a.length - 1;
    while (V >= 0) {
        if (a[V][p] != null)
            return a[V];
        V--
    }
    return null
}
;
FromPS.skipWhite = function(p) {
    var a = p.off
      , V = p.buff
      , R = FromPS.isWhite;
    while (R(V[a]) || V[a] == 37) {
        while (R(V[a]))
            a++;
        if (V[a] == 37) {
            while (a < V.length && !FromPS.isEOL(V[a]))
                a++;
            a++
        }
    }
    p.off = a
}
;
FromPS.getToken = function(p, a) {
    if (p.length == 0)
        return null;
    var V = p[p.length - 1];
    if (V.typ == "procedure") {
        var R = V.val[V.off];
        V.off++;
        if (V.off == V.val.length)
            p.pop();
        return R
    }
    if (V.typ == "name") {
        p.pop();
        return V
    }
    var d = FromPS.getFToken(V.val, a);
    while (d == null && p.length > 1) {
        p.pop();
        if (p.length != 0)
            d = FromPS.getFToken(p[p.length - 1].val, a)
    }
    return d
}
;
FromPS.getFToken = function(p, a) {
    FromPS.skipWhite(p);
    var V = FromPS.isWhite
      , R = FromPS.isSpecl
      , d = p.off
      , k = p.buff
      , J = null;
    if (d >= k.length)
        return null;
    var n = k[d]
      , m = String.fromCharCode(n);
    d++;
    if (m == "(") {
        var L = 0
          , S = d;
        while (!(k[S] == 41 && L == 0)) {
            var f = k[S];
            if (f == 40)
                L++;
            else if (f == 41)
                L--;
            else if (f == 92)
                S++;
            S++
        }
        var q = [];
        for (var o = 0; o < S - d; o++)
            q.push(k[d + o]);
        d = S + 1;
        q = FromPS.getString(q);
        J = {
            typ: "string",
            val: q
        }
    } else if (m == "{" || m == "}" || m == "[" || m == "]") {
        J = {
            typ: "name",
            val: m
        }
    } else if (m == "<" && k[d] == 60 || m == ">" && k[d] == 62) {
        J = {
            typ: "name",
            val: m == "<" ? "<<" : ">>"
        };
        d++
    } else if (m == "<") {
        var q;
        if (k[d] == "~".charCodeAt(0)) {
            p.off = d + 1;
            var E = FromPS.F.ASCII85Decode(p);
            q = [];
            for (var o = 0; o < E.length; o++)
                q.push(E[o]);
            d = p.off
        } else {
            var S = d;
            while (k[S] != 62)
                S++;
            var q = [];
            FromPS.readHex({
                buff: k,
                off: d
            }, 1e9, q);
            d = S + 1
        }
        J = {
            typ: "string",
            val: q
        }
    } else {
        var S = d;
        while (S < k.length && !V(k[S]) && (!R(k[S]) || k[S] == 47 && k[S - 1] == 47 && S == d && a))
            S++;
        var z = FromPS.B.readASCII(k, d - 1, S - d + 1);
        d = S;
        var $ = parseFloat(z);
        if (!1) {} else if (z == "true" || z == "false")
            J = {
                typ: "boolean",
                val: z == "true"
            };
        else if (!isNaN($)) {
            var Q = new Float32Array(1);
            Q[0] = $;
            $ = Q[0];
            J = {
                typ: z.indexOf(".") == -1 ? "integer" : "real",
                val: $
            }
        } else {
            if (z.slice(0, 2) == "//" && a) {
                var H = z.slice(2)
                  , K = FromPS.getFromStacks(H, a);
                if (K != null)
                    J = K;
                else
                    J = {
                        typ: "name",
                        val: z
                    }
            } else
                J = {
                    typ: "name",
                    val: z
                }
        }
    }
    p.off = d;
    return J
}
;
FromPS.isSpecl = function(p) {
    return [40, 41, 60, 62, 91, 93, 123, 125, 37, 47].indexOf(p) != -1
}
;
FromPS.isWhite = function(p) {
    return p == 0 || p == 9 || p == 10 || p == 12 || p == 13 || p == 32
}
;
FromPS.isEOL = function(p) {
    return p == 10 || p == 13
}
;
FromPS.getString = function(p) {
    var a = []
      , V = "n,r,t,b,f,\\,(,), ,/".split(",")
      , R = ["\n", "\r", "\t", "\b", "\f", "\\", "(", ")", " ", "/"];
    for (var d = 0; d < p.length; d++) {
        var k = p[d]
          , J = String.fromCharCode(k);
        if (J == "\\") {
            var n = String.fromCharCode(p[d + 1]);
            d++;
            if (n == "\r" || n == "\n")
                continue;
            var m = V.indexOf(n);
            if (m != -1)
                a.push(R[m].charCodeAt(0));
            else {
                var L = n + String.fromCharCode(p[d + 1]) + String.fromCharCode(p[d + 2]);
                d += 2;
                a.push(parseInt(L, 8))
            }
        } else
            a.push(k)
    }
    return a
}
;
FromPS.makeString = function(p) {
    var a = "n r t b f \\ ( )".split(" ")
      , V = ["\n", "\r", "\t", "\b", "\f", "\\", "(", ")"]
      , R = [];
    for (var d = 0; d < p.length; d++) {
        var k = p[d]
          , J = V.indexOf(String.fromCharCode(k));
        if (J == -1)
            R.push(k);
        else
            R.push(92, a[J].charCodeAt(0))
    }
    return R
}
;
FromPS.readHex = function(p, a, V) {
    var R = 0
      , d = -1
      , k = p.off
      , J = p.buff.length;
    while (R != a && k < J) {
        var n = p.buff[k]
          , L = 0;
        k++;
        if (47 < n && n < 58)
            L = n - 48;
        else if (96 < n && n < 103)
            L = 10 + n - 97;
        else if (64 < n && n < 71)
            L = 10 + n - 65;
        else if (n == 62)
            break;
        else if (FromPS.isWhite(n))
            continue;
        else
            throw "e";
        if (d == -1)
            d = L;
        else {
            V[R] = d << 4 | L;
            d = -1;
            R++
        }
    }
    p.off = k
}
;
FromPS.getShadingFill = function(p, a, V) {
    var R = p["/ShadingType"], d = p["/ColorSpace"], k = p["/Extend"], J = p["/Coords"] ? p["/Coords"].slice(0) : null, n = "", L;
    if (k == null)
        k = [!1, !1];
    if (R == 2)
        n = "lin";
    else if (R == 3)
        n = "rad";
    else {
        console.log("Unknown shading type", R);
        return
    }
    var W = p["/Function"]
      , m = V ? V["/Function"] : null;
    if (W instanceof Array) {
        var S = W.length, f;
        for (var o = 0; o < S; o++) {
            var E = FromPS.getGrad(W[o], "/DeviceGray");
            if (o == 0)
                f = E;
            else {
                var z = f.length;
                for (var $ = 0; $ < z; $++)
                    f[$][1][o] = E[$][1][0]
            }
        }
        if (d == "/DeviceCMYK")
            for (var o = 0; o < f.length; o++)
                f[o][1] = UDOC.C.cmykToRgb(f[o][1]);
        L = f
    } else
        L = FromPS.getGrad(W, d, m);
    if (n == "rad" && J[2] > J[5]) {
        J = J.slice(3).concat(J.slice(0, 3));
        k.reverse();
        L.reverse();
        for (var o = 0; o < L.length; o++)
            L[o][0] = 1 - L[o][0]
    }
    if (!k[0] && n != "rad") {
        var Q = L[0];
        Q[0] += .002;
        L.unshift([.001, Q[1].slice(), 0, .5])
    }
    if (!k[1]) {
        var Q = L[L.length - 1];
        Q[0] -= .002;
        L.push([.999, Q[1].slice(), 0, .5])
    }
    var H = {
        typ: n,
        mat: a,
        grad: L,
        crds: J
    };
    return H
}
;
FromPS.getGrad = function(p, a, V) {
    var R = FromPS._normColor, d = p["/Functions"], k = p["/FunctionType"], J = p["/Bounds"], n = p["/Encode"], W = V ? V["/Functions"] : null, m;
    if (k == 0) {
        m = [];
        var L = Math.min(4, p["/Size"][0]);
        for (var S = 0; S <= L; S++)
            m.push([S / L, R(p, [S / L], a), 1, .5])
    } else if (k == 2)
        m = [[0, R(p, [0], a), 1, .5], [1, R(p, [1], a), 1, .5]];
    else if (k == 3) {
        var f = [];
        if (J.length == 0 || J[0] > 0)
            f.push([0, 0, n[0]]);
        for (var S = 0; S < J.length; S++)
            f.push([J[S], S, n[2 * S + 1]]);
        if (J.length == 0 || J[J.length - 1] < 1)
            f.push([1, d.length - 1, n[n.length - 1]]);
        m = [];
        for (var S = 0; S < f.length; S++) {
            var o = f[S]
              , E = d[o[1]]
              , z = .5
              , $ = E["/N"];
            if ($ != null) {
                z = Math.pow(.5, 1 / $);
                if (o[2] == 0)
                    z = 1 - z
            }
            m.push([o[0], R(E, [o[2]], a), W ? R(W[o[1]], [o[2]], "/DeviceGray")[0] : 1, z])
        }
        for (var S = 1; S < m.length; S++)
            m[S - 1][3] = m[S][3]
    } else if (k == 4) {
        m = [];
        for (var S = 0; S < 5; S++)
            m.push([S / 5, R(p, [S / 5], a), 1, .5])
    }
    return m
}
;
FromPS._normColor = function(p, a, V) {
    var R = "/DeviceCMYK", d = "/DeviceRGB", k, J = p ? FromPS.Func(p, a) : a;
    if (V[3] && V[3]["/Length"]) {
        J = FromPS.Func(V[3], J);
        if (V[2] == R || J.length == 4)
            k = R;
        else if (V[2] == d)
            k = d;
        else if (V[2] && V[2][0] == "/Lab")
            k = "/Lab";
        else if (V[2] && V[2][1] && V[2][1]["/Alternate"] && V[2][1]["/Alternate"][0] == "/Lab")
            k = "/Lab";
        else if (V[2] && V[2][1] && V[2][1]["/Alternate"] && V[2][1]["/Alternate"] == d)
            k = d;
        else if (V[2] && V[2][1] && V[2][1]["/N"] && V[2][1]["/N"] == 3)
            k = d;
        else {
            console.log(J, V);
            throw "unknown color profile"
        }
    } else if (V[0] == "/ICCBased" && V[1]) {
        var n = V[1]["/N"];
        if (n == 4)
            k = R;
        else if (n == 3)
            k = d;
        else
            throw n
    } else if (V[0] == "/Separation") {
        J = FromPS._readSeparation(V, J[0]);
        k = d
    } else if (V.length == 1)
        k = V[0];
    else if (V[0] == "/Lab")
        k = "/Lab";
    else if (V[2] == R)
        k = R;
    else
        k = V;
    if (k == d)
        J = J;
    else if (k == R)
        J = UDOC.C.cmykToRgb(J);
    else if (k == "/DeviceGray")
        J = [J[0], J[0], J[0]];
    else if (k == "/Lab")
        J = UDOC.C.labToRgb(J);
    else
        throw "Unknown color space " + k;
    return J
}
;
FromPS._readSeparation = function(p, a) {
    var V = FromPS.Func(p[3], [a]), R;
    if (p && p[2] == "/DeviceCMYK")
        R = UDOC.C.cmykToRgb(V);
    else if (p && p[2] == "/DeviceGray")
        R = [V[0], V[0], V[0]];
    else if (p && p[2] && p[2][0] && p[2][0] == "/Lab")
        R = UDOC.C.labToRgb(V);
    else {
        R = V
    }
    return R
}
;
FromPS.Func = function(p, a) {
    var V = FromPS.intp
      , R = p["/Domain"]
      , d = p["/Range"]
      , J = p["/FunctionType"]
      , n = [];
    for (var W = 0; W < a.length; W++)
        a[W] = Math.max(R[2 * W], Math.min(R[2 * W + 1], a[W]));
    if (J == 0) {
        var m = p["/Encode"]
          , L = p["/Size"]
          , S = p["/Decode"]
          , f = d.length / 2;
        if (m == null)
            m = [0, L[0] - 1];
        if (S == null)
            S = d;
        for (var W = 0; W < a.length; W++) {
            var o = V(a[W], R[2 * W], R[2 * W + 1], m[2 * W], m[2 * W + 1]);
            a[W] = Math.max(0, Math.min(L[W] - 1, o))
        }
        var E = p["/DataSource"];
        for (var z = 0; z < f; z++) {
            var $ = Math.round(a[0]), Q;
            if (E)
                Q = E.charCodeAt(f * $ + z);
            else
                Q = FromPS.GS(p)[f * $ + z];
            Q = V(Q, 0, 255, S[2 * z], S[2 * z + 1]);
            n.push(Q)
        }
    } else if (J == 2) {
        var H = p["/C0"]
          , K = p["/C1"]
          , h = p["/N"];
        if (H == null)
            H = [0];
        if (K == null)
            K = [1];
        var $ = a[0];
        for (var W = 0; W < H.length; W++)
            n[W] = H[W] + Math.pow($, h) * (K[W] - H[W])
    } else if (J == 4) {
        var r = FromPS._getEnv([0, 0, 0, 0])
          , O = !0;
        r.pgOpen = !0;
        var Y = []
          , i = []
          , E = FromPS._getDictStack([], {})
          , N = [];
        N.push({
            typ: "file",
            val: {
                buff: FromPS.GS(p),
                off: 0
            }
        });
        while (O)
            O = FromPS.step(i, E, N, Y, r, {}, FromPS.operator);
        var x = i.pop();
        x.off = 0;
        N.push(x);
        for (var W = 0; W < a.length; W++)
            i.push({
                typ: "real",
                val: a[W]
            });
        O = !0;
        while (O)
            O = FromPS.step(i, E, N, Y, r, {}, FromPS.operator);
        for (var W = 0; W < i.length; W++)
            n.push(i[W].val)
    }
    if (d)
        for (var W = 0; W < n.length; W++)
            n[W] = Math.max(d[2 * W], Math.min(d[2 * W + 1], n[W]));
    return n
}
;
FromPS.intp = function(p, a, V, R, d) {
    return R + (p - a) * (d - R) / (V - a)
}
;
FromPS.GS = function(p) {
    if (p.stream == null) {
        var a = p.buff;
        delete p.buff;
        var V = p["/Filter"]
          , R = p["/DecodeParms"];
        if (V != null) {
            var d = typeof V == "string" ? [V] : V
              , k = !1;
            for (var J = 0; J < d.length; J++) {
                var n = d[J]
                  , m = {
                    buff: a,
                    off: 0
                };
                if (n == "/Fl" || n == "/FlateDecode") {
                    a = FromPS.F.FlateDecode(m)
                } else if (n == "/RL" || n == "/RunLengthDecode") {
                    a = FromPS.F.RunLengthDecode(m)
                } else if (n == "/LZW" || n == "/LZWDecode") {
                    a = FromPS.F.LZWDecode(m)
                } else if (n == "/AHx" || n == "/ASCIIHexDecode") {
                    a = FromPS.F.HexDecode(m)
                } else if (n == "/A85" || n == "/ASCII85Decode") {
                    a = FromPS.F.ASCII85Decode(m)
                } else if (n == "/DCTDecode" || n == "/CCITTFaxDecode" || n == "/JPXDecode" || n == "/JBIG2Decode" || n == "/DCT" || n == "/CCF") {
                    k = !0
                } else {
                    console.log(n, a);
                    throw "e"
                }
            }
            if (!k)
                delete p["/Filter"]
        }
        if (R != null) {
            if (R instanceof Array)
                R = R[0];
            var L = R["/Predictor"];
            if (R && L != null && L != 1) {
                var S = R["/Columns"]
                  , f = R["/Colors"] ? R["/Colors"] : 1
                  , q = f * S
                  , E = a.length / (q + (L == 2 ? 0 : 1));
                if (L == 2) {
                    if (f != 1)
                        throw "e";
                    for (var z = 0; z < E; z++)
                        for (var $ = 1; $ < S; $++)
                            a[z * S + $] += a[z * S + $ - 1]
                } else {
                    FromPS._filterZero(a, 0, S, E, f);
                    a = a.slice(0, E * q)
                }
            }
        }
        p.stream = a
    }
    return p.stream
}
;
FromPS._filterZero = function(p, a, V, R, d) {
    var k = d * V
      , J = FromPS._paeth;
    for (var W = 0; W < R; W++) {
        var m = a + W * k
          , L = m + W + 1
          , S = p[L - 1];
        if (S == 0)
            for (var f = 0; f < k; f++)
                p[m + f] = p[L + f];
        else if (S == 1) {
            for (var f = 0; f < d; f++)
                p[m + f] = p[L + f];
            for (var f = d; f < k; f++)
                p[m + f] = p[L + f] + p[m + f - d] & 255
        } else if (W == 0) {
            for (var f = 0; f < d; f++)
                p[m + f] = p[L + f];
            if (S == 2)
                for (var f = d; f < k; f++)
                    p[m + f] = p[L + f] & 255;
            if (S == 3)
                for (var f = d; f < k; f++)
                    p[m + f] = p[L + f] + (p[m + f - d] >> 1) & 255;
            if (S == 4)
                for (var f = d; f < k; f++)
                    p[m + f] = p[L + f] + J(p[m + f - d], 0, 0) & 255
        } else {
            if (S == 2) {
                for (var f = 0; f < k; f++)
                    p[m + f] = p[L + f] + p[m + f - k] & 255
            }
            if (S == 3) {
                for (var f = 0; f < d; f++)
                    p[m + f] = p[L + f] + (p[m + f - k] >> 1) & 255;
                for (var f = d; f < k; f++)
                    p[m + f] = p[L + f] + (p[m + f - k] + p[m + f - d] >> 1) & 255
            }
            if (S == 4) {
                for (var f = 0; f < d; f++)
                    p[m + f] = p[L + f] + J(0, p[m + f - k], 0) & 255;
                for (var f = d; f < k; f++)
                    p[m + f] = p[L + f] + J(p[m + f - d], p[m + f - k], p[m + f - d - k]) & 255
            }
        }
    }
    return p
}
;
FromPS._paeth = function(p, a, V) {
    var R = p + a - V
      , d = Math.abs(R - p)
      , k = Math.abs(R - a)
      , J = Math.abs(R - V);
    if (d <= k && d <= J)
        return p;
    else if (k <= J)
        return a;
    return V
};

export { FromPS };
