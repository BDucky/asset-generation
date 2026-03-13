import ConfigService from "./authConfigs";
import { handler } from "../lambdas/output/src/handlers/page-output-generator-step-function";

const testCorjl2Download = async () => {
  const input = {
    DesignPage: {
      bucket: "corjl-download-requests-dev",
      key: "output/GD01HHE0HGV05VPEJ5TGT5BF14CT/U01KKGC9MAHQ6GMHX05YYK2CWVJ/designPages/1",
      pageId: "1",
    },
    OutputMeta: {
      outputPageBleed: "37.5",
      orderId: "",
      year: "2026",
      backgroundTransparent: false,
      outputPixelsPerUnit: 300,
      source: "CORJL",
      showBleed: false,
      title: "shoes-purple-gold-chip-bag-letter-size-2.pdf-Default Size",
      printInColor: false,
      reverseSheetOrder: false,
      orgId: "GD01HHE0HGV05VPEJ5TGT5BF14CT",
      fitToEdge: false,
      flatten: false,
      durationMbSeconds: 0,
      createdAt: "2026-03-12T06:38:40.913Z",
      resultFileSize: 0,
      designName: "shoes-purple-gold-chip-bag-letter-size-2.pdf",
      outputId: "U01KKGC9MAHQ6GMHX05YYK2CWVJ",
      copies: 1,
      hour: "06",
      outputHeight: "3106",
      outputPixelDensityUnit: "inches",
      checksum: "bd39c7c14a82683ee2971bc653fb3447",
      outputFormat: "PDF",
      day: "12",
      updatedAt: "2026-03-12T06:38:40.913Z",
      orientation: "PORTRAIT",
      process: "DOWNLOAD",
      outputWidth: "2400",
      pageFormat: "PDF",
      outputPageRows: 1,
      attemptCount: 1,
      outputPageColumns: 1,
      version: 0,
      showTrimMarks: false,
      outputColorProfile: "RGB",
      month: "03",
      creatorOrgId: "GD01HHE0HGV05VPEJ5TGT5BF14CT",
      outputUnit: "inches",
      multiplePerPage: "FALSE",
      scaleToFit: false,
      doubleSided: false,
      designId: "DC01KKG4STKK3R1A7PQ608SRJE2C",
      status: "PROCESSING",
    },
  };
  (await handler(input as any, ConfigService.context(), null as any)) as any;
};

try {
  testCorjl2Download();
} catch (error) {
  console.log(error, "error....");
}
