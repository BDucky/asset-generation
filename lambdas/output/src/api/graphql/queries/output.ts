export const getOutput = /* GraphQL */ `
  query GetOutput($outputId: ID!) {
    getOutput(outputId: $outputId) {
      designId
      version
      outputId
      orderId
      orgId
      creatorOrgId
      designName
      source
      process
      outputUrl
      checksum
      thumbnail
      status
      printPageMap {
        pageId
        resultFilePath
        resultFileSize
        pageStatus
        __typename
      }
      presetOptions
      copies
      outputHeight
      outputWidth
      outputUnit
      outputPixelsPerUnit
      outputPixelDensityUnit
      outputPageBleed
      outputPageRows
      outputPageColumns
      multiplePerPage
      flatten
      scaleToFit
      fitToEdge
      showBleed
      showTrimMarks
      doubleSided
      orientation
      reverseSheetOrder
      printInColor
      title
      durationMbSeconds
      resultFileSize
      attemptCount
      pageFormat
      outputFormat
      notifyEmail
      createdAt
      updatedAt
      __typename
    }
  }
`;

export const getOutputNotifyEmail = /* GraphQL */ `
  query GetOutput($outputId: ID!) {
    getOutput(outputId: $outputId) {
      outputId
      notifyEmail
      createdAt
      updatedAt
      __typename
    }
  }
`;

export const getOutputForFinalize = /* GraphQL */ `
  query GetOutput($outputId: ID!) {
    getOutput(outputId: $outputId) {
      outputId
      status
      notifyEmail
      __typename
    }
  }
`;