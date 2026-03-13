export const getOutput = /* GraphQL */ `
  query GetOutput($outputId: ID!) {
    getOutput(outputId: $outputId) {
      designId
      outputId
      orderId
      status
      printPageMap {
        pageId
        resultFilePath
      }
      title
      notifyEmail
    }
  }
`;
