import { BinaryUtils } from './BinaryUtils.js';

// cH
export class ImageMetadataProcessor {
    static eP = {
        "dc:Title": ["", null, "dc:title"],
        "tiff:Artist": ["", 315, "dc:creator"],
        "tiff:ImageDescription": ["", 270, "dc:description"],
        "dc:Keywords": ["", null, "dc:subject"],
        "tiff:Copyright": ["", 33432],
        "tiff:Make": ["", 271],
        "tiff:Model": ["", 272],
        "xmp:Rating": [0, null],
        "xmp:Label": ["", null],
        "exif:ExposureTime": [[1, 200], 33434],
        "exif:FNumber": [[16, 1], 33437],
        "exif:ExposureProgram": [1, 34850],
        "exif:ISOSpeedRatings": [200, 34855],
        "exif:DateTimeOriginal": ["", 36867],
        "exif:ShutterSpeedValue": [[1, 1], 37377],
        "exif:ApertureValue": [[8, 1], 37378],
        "exif:ExposureBiasValue": [[1, 1], 37380],
        "exif:MaxApertureValue": [[1, 1], 37381],
        "exif:MeteringMode": [5, 37383],
        "exif:LightSource": [0, 37384],
        "exif:Flash": [0, 37385],
        "exif:FocalLength": [[60, 1], 37386],
        "exif:UserComment": ["", 37510],
        "exif:PixelXDimension": [1, 40962],
        "exif:PixelYDimension": [1, 40963],
        "exif:FocalPlaneXResolution": [[1, 1], 41486],
        "exif:FocalPlaneYResolution": [[1, 1], 41487],
        "exif:FocalPlaneResolutionUnit": [2, 41488],
        "exif:DigitalZoomRatio": [[100, 100], 41988],
        "exif:FocalLengthIn35mmFilm": [1, 41989],
        "exif:SceneCaptureType": [0, 41990],
        "exif:LensInfo": ["", 42034],
        "exif:Lens": ["", 42036],
        "exif:LensSerialNumber": ["", 42037],
        "exif:SensitivityType": [2, 34864],
        "exif:RecommendedExposureIndex": [100, 34866],
        "exif:GPSVersionID": ["2.3.0.0", 0],
        "exif:GPSLatitude": ["48,35,57.646N", 2],
        "exif:GPSLongitude": ["22,56,42.238E", 4],
        "exif:GPSAltitudeRef": [0, 5],
        "exif:GPSAltitude": [[1, 1], 6],
        "exif:GPSStatus": ["A", 9],
        "exif:GPSMapDatum": ["", 18],
        "Iptc4xmpCore:IntellectualGenre": [""],
        "Iptc4xmpCore:Location": [""],
        "Iptc4xmpCore:CountryCode": [""],
        "photoshop:Instructions": [""],
        "photoshop:AuthorsPosition": [""],
        "photoshop:City": [""],
        "photoshop:State": [""],
        "photoshop:Country": [""],
        "photoshop:TransmissionReference": [""],
        "photoshop:Headline": [""],
        "photoshop:Credit": [""],
        "photoshop:Source": [""],
        "dc:rights": [""],
        "photoshop:CaptionWriter": [""]
    };

    static Qs = {
        "4": "Iptc4xmpCore:IntellectualGenre",
        "5": "dc:Title",
        "40": "photoshop:Instructions",
        "80": "tiff:Artist",
        "85": "photoshop:AuthorsPosition",
        "90": "photoshop:City",
        "92": "Iptc4xmpCore:Location",
        "95": "photoshop:State",
        "100": "Iptc4xmpCore:CountryCode",
        "101": "photoshop:Country",
        "103": "photoshop:TransmissionReference",
        "105": "photoshop:Headline",
        "110": "photoshop:Credit",
        "115": "photoshop:Source",
        "116": "dc:rights",
        "120": "tiff:ImageDescription",
        "122": "photoshop:CaptionWriter"
    };

    static processIPTCData(K, B = {}) {
        const q = ImageMetadataProcessor.Qs;
        const o = [];
        const n = [];
        let s = "";
        
        for (let m = 0; m < K.length; m++) {
            const M = K[m];
            const d = q[M[0] + ""];
            
            if (d && (B[d] == null || B[d] == "")) {
                B[d] = M[1];
            } else if (M[0] == 12) {
                n.push(M[1]);
            } else if (M[0] == 25) {
                o.push(M[1]);
            } else if (M[0] == 55) {
                s = M[1];
            } else if (M[0] == 60) {
                s += ";" + M[1];
            }
        }

        if (s != "" && B["exif:DateTimeOriginal"] == null) {
            B["exif:DateTimeOriginal"] = s;
        }
        if (n.length != 0 && B["Iptc4xmpCore:SubjectCode"] == null) {
            B["Iptc4xmpCore:SubjectCode"] = n.join(";");
        }
        if (o.length != 0 && B["dc:Keywords"] == null) {
            B["dc:Keywords"] = o.join(";");
        }
        return B;
    }

    static convertToIPTCFormat(K) {
        const B = ImageMetadataProcessor.Qs;
        const q = [];
        
        for (const o in B) {
            if (K[B[o]]) {
                q.push([parseInt(o), K[B[o]]]);
            }
        }

        if (K["Iptc4xmpCore:SubjectCode"]) {
            const subjectCodes = K["Iptc4xmpCore:SubjectCode"].split(";");
            for (let m = 0; m < subjectCodes.length; m++) {
                q.push([12, subjectCodes[m].trim()]);
            }
        }

        if (K["dc:Keywords"]) {
            const keywords = K["dc:Keywords"].split(";");
            for (let m = 0; m < keywords.length; m++) {
                q.push([25, keywords[m].trim()]);
            }
        }

        q.sort((s, M) => s[0] - M[0]);
        return q;
    }

    static parseXMPMetadata(K, B = {}) {
        const q = new DOMParser();
        const o = q.parseFromString(K, "image/svg+xml");
        const n = o.getElementsByTagName("rdf:Description")[0];
        
        if (n == null) return B;

        const s = ImageMetadataProcessor.eP;
        for (const M in s) {
            const d = [];
            if (s[M][2]) {
                const z = s[M][2];
                const f = n.getElementsByTagName(z)[0];
                if (f == null) continue;
                
                const X = f.getElementsByTagName("rdf:li");
                for (let m = 0; m < X.length; m++) {
                    d.push(X[m].textContent);
                }
            } else if (n.getAttribute(M)) {
                d.push(n.getAttribute(M));
            } else {
                continue;
            }
            B[M] = d.join("; ");
        }
        return B;
    }

    static generateXMPPacket(K) {
        const B = [
            '<?xpacket begin="\uFEFF" id="W5M0MpCehiHzreSzNTczkc9d"?>',
            '<x:xmpmeta xmlns:x="adobe:ns:meta/" x:xmptk="Adobe XMP Core 5.6-c145 79.163499, 2018/08/13-16:40:22">',
            '<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">',
            '<rdf:Description rdf:about="" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:photoshop="http://ns.adobe.com/photoshop/1.0/" xmlns:tiff="http://ns.adobe.com/tiff/1.0/" xmlns:exif="http://ns.adobe.com/exif/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpMM="http://ns.adobe.com/xap/1.0/mm/" xmlns:stEvt="http://ns.adobe.com/xap/1.0/sType/ResourceEvent#" xmlns:stRef="http://ns.adobe.com/xap/1.0/sType/ResourceRef#"'
        ];
        
        const q = ImageMetadataProcessor.eP;
        let o = "";

        for (const n in q) {
            const s = K[n];
            const M = q[n][2];
            
            if (s == null) continue;

            if (M) {
                let d = "Seq";
                let z = "";
                
                if (M == "dc:title" || M == "dc:description") {
                    d = "Alt";
                    z = ' xml:lang="x-default"';
                }
                if (M == "dc:subject") {
                    d = "Bag";
                }

                B.push("\t<" + M + "><rdf:" + d + ">");
                const f = M == "dc:subject" ? s.split(";").join(",").split(",") : [s];
                
                for (let m = 0; m < f.length; m++) {
                    B.push("\t\t<rdf:li" + z + ">" + f[m].trim() + "</rdf:li>");
                }
                B.push("\t</rdf:" + d + "></" + M + ">");
            } else {
                o += " " + n + '="' + s + '"';
            }
        }

        B[3] += o + ">";
        B.push("</rdf:Description>", "</rdf:RDF>", "</x:xmpmeta>", '<?xpacket end="w"?>');
        return B.join("\n");
    }

    static calculateRatio(K) {
        const B = [];
        for (let m = 0; m < K.length; m++) {
            B[m] = K[m][1] == 0 ? 0 : K[m][0] / K[m][1];
        }
        return B;
    }

    static convertToRational(K) {
        const B = [];
        for (let m = 0; m < K.length; m++) {
            let q = K[m];
            let o = 1;
            if (q != Math.round(q)) {
                o = 1e3;
                q = Math.round(q * o);
            }
            B[m] = [q, o];
        }
        return B;
    }

    static processEXIFData(K, B = {}) {
        const q = ImageMetadataProcessor.eP;
        
        for (const o in q) {
            const n = q[o][1];
            const s = "t" + n;
            
            if (n != null && K[s] != null) {
                let M = K[s];
                
                if (n == 0) {
                    M = M.join(".");
                } else if (n == 2 || n == 4) {
                    let d = K["t" + (n - 1)];
                    if (d == null) {
                        d = [n == 2 ? "N" : "E"];
                    }
                    M = ImageMetadataProcessor.calculateRatio(M).join(",") + d[0];
                } else if (n == 42034) {
                    M = ImageMetadataProcessor.calculateRatio(M).join(" ");
                } else if (n == 270 || n == 315) {
                    if (M instanceof Uint8Array) {
                        M = BinaryUtils.decodeUTF8String(M);
                    } else {
                        const z = M[0];
                        const f = new Uint8Array(z.length);
                        BinaryUtils.writeStringRaw(f, 0, z);
                        M = BinaryUtils.decodeUTF8String(f);
                    }
                } else if (n == 37510 && M instanceof Uint8Array) {
                    const z = BinaryUtils.decodeUTF8String(M);
                    M = z.startsWith("ASCII") ? z.slice(8) : z;
                } else {
                    M = M[0];
                }
                B[o] = M;
            }
        }

        if (K.exifIFD) {
            ImageMetadataProcessor.processEXIFData(K.exifIFD, B);
        }
        if (K.gpsiIFD) {
            ImageMetadataProcessor.processEXIFData(K.gpsiIFD, B);
        }
        return B;
    }

    static prepareEXIFData(K, B = {}, q) {
        const o = ImageMetadataProcessor.eP;
        let s = 0;
        let d = 0;
        
        const n = {};
        const M = {};

        for (const z in o) {
            if (K[z] == null || o[z][1] == null) continue;
            
            const f = o[z][1];
            const X = "t" + f;
            let c = B;

            if (z.startsWith("exif:")) {
                c = n;
                s++;
                if (z.startsWith("exif:GPS")) {
                    c = M;
                    d++;
                }
            }

            let U = K[z];
            
            if (f == 0) {
                U = new Uint8Array(U.split(".").map(parseFloat));
            } else if (f == 2 || f == 4) {
                c["t" + (f - 1)] = [U.slice(U.length - 1)];
                U = ImageMetadataProcessor.convertToRational(U.split(",").map(parseFloat));
            } else if (f == 42034) {
                U = ImageMetadataProcessor.convertToRational(U.split(" ").map(parseFloat));
            } else if (f == 270 || f == 315) {
                const y = BinaryUtils.encodeUTF8String(U);
                U = [BinaryUtils.readStringRaw(y, 0, y.length)];
            } else if (f == 37510) {
                U = BinaryUtils.encodeUTF8String(U);
            } else {
                U = [U];
            }
            c[X] = U;
        }

        if (s != 0) {
            B.exifIFD = n;
            B.t34665 = [0];
        }
        if (d != 0) {
            B.gpsiIFD = M;
            B.t34853 = [0];
        }

        const j = new Date();
        const k = [
            j.getFullYear(),
            j.getMonth() + 1,
            j.getDate(),
            j.getHours(),
            j.getMinutes(),
            j.getSeconds()
        ];

        for (let m = 0; m < 6; m++) {
            k[m] = (k[m] + "").padStart(2, "0");
        }

        B.t305 = ["Photopea Editor (www.photopea.com)"];
        if (q != !0) {
            B.t306 = [k[0] + ":" + k[1] + ":" + k[2] + " " + k[3] + ":" + k[4] + ":" + k[5]];
        }
        return B;
    }
}
