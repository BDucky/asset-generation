import ConfigService from './authConfigs';
import { handler } from '../lambdas/output/src/handlers/finalize-output';

const testCorjl2FinalDownload = async () => {
  const input = {
    outputPageBleed: "37.5",
    orderId: "",
    year: "2026",
    backgroundTransparent: false,
    outputPixelsPerUnit: 300,
    source: "CORJL",
    showBleed: false,
    title: "6x4 inches",
    printInColor: false,
    reverseSheetOrder: false,
    orgId: "GD01HHE0HGV05VPEJ5TGT5BF14CT",
    fitToEdge: true,
    flatten: true,
    durationMbSeconds: 0,
    createdAt: "2026-03-13T03:21:07.362Z",
    resultFileSize: 0,
    designName: "6x4 inches",
    outputId: "U01KKJKCKK0EB8ZN2J972BNV2KV",
    copies: 1,
    hour: "03",
    outputHeight: "1200",
    outputPixelDensityUnit: "inches",
    checksum: "bf4bf5ad2f3be2de3ecaac9f0304b440",
    outputFormat: "SVG",
    day: "13",
    updatedAt: "2026-03-13T03:21:07.362Z",
    orientation: "LANDSCAPE",
    process: "DOWNLOAD",
    outputWidth: "1800.0000000000002",
    pageFormat: "SVG",
    outputPageRows: 1,
    attemptCount: 1,
    outputPageColumns: 1,
    version: 2,
    showTrimMarks: false,
    outputColorProfile: "RGB",
    month: "03",
    creatorOrgId: "GD01HHE0HGV05VPEJ5TGT5BF14CT",
    outputUnit: "millimeters",
    multiplePerPage: "FALSE",
    scaleToFit: false,
    doubleSided: false,
    designId: "DC01KKBMDD4YWFFFT1GV1EZB8JNW",
    status: "PROCESSING",
    ExecutionResults: [
      {
        pageFilePath:
          "output/org/GD01HHE0HGV05VPEJ5TGT5BF14CT/downloads/DC01KKBMDD4YWFFFT1GV1EZB8JNW/U01KKJKCKK0EB8ZN2J972BNV2KV/6x4-inches-3.svg",
        pageId: "3",
      },
    ],
  };
  (await handler(input as any, ConfigService.context(), null as any)) as any;
};

testCorjl2FinalDownload()
  .then(() => console.log('Done'))
  .catch((error) => console.log(error, 'error....'));
