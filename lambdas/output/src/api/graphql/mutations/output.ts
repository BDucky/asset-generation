export const updateOutput = /* GraphQL */ `
  mutation UpdateOutput(
    $input: UpdateOutputInput!
    $condition: ModelOutputConditionInput
  ) {
    updateOutput(input: $input, condition: $condition) {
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