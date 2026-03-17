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
    title: "8.5x11",
    printInColor: false,
    reverseSheetOrder: false,
    orgId: "GD01HHE0HGV05VPEJ5TGT5BF14CT",
    fitToEdge: true,
    flatten: true,
    durationMbSeconds: 0,
    createdAt: "2026-03-16T04:13:50.919Z",
    resultFileSize: 0,
    designName: "8.5x11",
    outputId: "U01KKTDKA0NPS10MVJPZ0NBX0B9",
    copies: 1,
    hour: "04",
    outputHeight: "3380",
    outputPixelDensityUnit: "inches",
    checksum: "1c6fc4f5ab3fb397321a2339370ccef9",
    outputFormat: "PNG",
    day: "16",
    updatedAt: "2026-03-16T04:13:50.919Z",
    orientation: "PORTRAIT",
    process: "DOWNLOAD",
    outputWidth: "2630",
    pageFormat: "PNG",
    outputPageRows: 1,
    attemptCount: 1,
    outputPageColumns: 1,
    version: 0,
    showTrimMarks: true,
    outputColorProfile: "RGB",
    month: "03",
    creatorOrgId: "GD01HHE0HGV05VPEJ5TGT5BF14CT",
    outputUnit: "inches",
    multiplePerPage: "FALSE",
    scaleToFit: false,
    doubleSided: false,
    designId: "DC01KKTDJ1840MSFRJ5KA2BBM5N6",
    status: "PROCESSING",
    ExecutionResults: [
      {
        pageFilePath:
          "output/org/GD01HHE0HGV05VPEJ5TGT5BF14CT/downloads/DC01KKTDJ1840MSFRJ5KA2BBM5N6/U01KKTDKA0NPS10MVJPZ0NBX0B9/8-5x11-1.png",
        pageId: "1",
      },
    ],
  };
  (await handler(input as any, ConfigService.context(), null as any)) as any;
};

testCorjl2FinalDownload()
  .then(() => console.log('Done'))
  .catch((error) => console.log(error, 'error....'));
